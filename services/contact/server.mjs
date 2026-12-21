// wi11iamson contact receiver. Takes the contact form from wi11iamson.ai, emails it to hello@,
// and keeps nothing: no database, no files, and no form contents in its logs.
// No dependencies. Runs as a container on Azure Container Apps (see README.md).
//
// POST /contact   form-encoded (the page without JavaScript) or JSON (the page's script)
// GET  /healthz   "ok"
import { createServer } from "node:http";
import { pathToFileURL } from "node:url";

export const INTERESTS = ["Advisory", "A workshop", "Products", "Not sure"];
const LIMITS = { name: 120, email: 200, company: 160, interest: 40, message: 3000 };
const MAX_BODY = 40_000; // bytes; a 3,000-character note in any script, form-encoded, fits
const EMAIL = /^[^\s@<>"]+@[^\s@<>"]+\.[^\s@<>"]+$/;

export function config(env = process.env) {
  return {
    allowedOrigins: (env.ALLOWED_ORIGINS || "https://wi11iamson.ai").split(",").map((s) => s.trim()).filter(Boolean),
    site: env.SITE_URL || "https://wi11iamson.ai",
    mailTo: env.MAIL_TO || "hello@wi11iamson.ai",
    mailFrom: env.MAIL_FROM || "",               // a sender on the domain verified in Azure Communication Services
    acsEndpoint: env.ACS_ENDPOINT || "",          // https://<name>.communication.azure.com
    rateLimit: Number(env.RATE_LIMIT || 5),       // messages per address per window
    rateWindowMs: Number(env.RATE_WINDOW_MS || 10 * 60 * 1000),
  };
}

// one line of plain text, or a message with its line breaks; no control characters
const text = (v) => (typeof v === "string" ? v : ""); // anything but text (objects, arrays) counts as empty
const oneLine = (v) => text(v).replace(/[\u0000-\u001f\u007f-\u009f\u2028\u2029]/g, " ").replace(/\s+/g, " ").trim();
const multiLine = (v) => text(v).replace(/\r\n?/g, "\n").replace(/[\u0000-\u0009\u000b-\u001f\u007f-\u009f\u2028\u2029]/g, " ").trim();

export function validate(input) {
  const f = {
    name: oneLine(input.name), email: oneLine(input.email), company: oneLine(input.company),
    interest: oneLine(input.interest) || "Not sure", message: multiLine(input.message),
  };
  const errors = [];
  if (!f.name) errors.push("name");
  if (!EMAIL.test(f.email)) errors.push("email");
  if (!f.message) errors.push("message");
  if (!INTERESTS.includes(f.interest)) errors.push("interest");
  for (const [k, max] of Object.entries(LIMITS)) if (f[k].length > max) errors.push(k);
  return { fields: f, errors: [...new Set(errors)] };
}

export function composeEmail(f, cfg) {
  const subject = `wi11iamson.ai: one task from ${f.name}${f.company ? `, ${f.company}` : ""}`.slice(0, 200);
  const body = [
    f.message, "",
    `From: ${f.name} <${f.email}>`,
    f.company ? `Company: ${f.company}` : null,
    `Interested in: ${f.interest}`, "",
    "Sent from the contact form on wi11iamson.ai. Reply to this email to answer them.",
  ].filter((l) => l !== null).join("\n");
  return { from: cfg.mailFrom, to: cfg.mailTo, replyTo: f.email, replyToName: f.name, subject, body };
}

// Azure Communication Services Email, signed in with the container's managed identity (no keys).
export async function acsSend(mail, cfg, env = process.env, fetchImpl = fetch) {
  if (!cfg.acsEndpoint || !cfg.mailFrom) throw new Error("mail not configured");
  const tokenUrl = `${env.IDENTITY_ENDPOINT}?resource=${encodeURIComponent("https://communication.azure.com")}&api-version=2019-08-01`;
  const t = await fetchImpl(tokenUrl, { headers: { "X-IDENTITY-HEADER": env.IDENTITY_HEADER || "" } });
  if (!t.ok) throw new Error(`token ${t.status}`);
  const { access_token } = await t.json();
  const r = await fetchImpl(`${cfg.acsEndpoint.replace(/\/$/, "")}/emails:send?api-version=2023-03-31`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${access_token}` },
    body: JSON.stringify({
      senderAddress: mail.from,
      recipients: { to: [{ address: mail.to }] },
      replyTo: [{ address: mail.replyTo, displayName: mail.replyToName }],
      content: { subject: mail.subject, plainText: mail.body },
    }),
  });
  if (r.status !== 202) throw new Error(`send ${r.status}`);
}

export function createLimiter(limit, windowMs, now = () => Date.now()) {
  const hits = new Map();
  return (key) => {
    const t = now(), list = (hits.get(key) || []).filter((x) => t - x < windowMs);
    if (list.length >= limit) { hits.set(key, list); return false; }
    list.push(t); hits.set(key, list);
    if (hits.size > 10_000) {
      // a flood of new addresses: drop the expired ones, then the oldest, never everyone's limits
      for (const [k, v] of hits) if (!v.some((x) => t - x < windowMs)) hits.delete(k);
      for (const k of hits.keys()) { if (hits.size <= 10_000) break; hits.delete(k); }
    }
    return true;
  };
}

const page = (cfg, title, text) => `<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="robots" content="noindex"><title>${title} · wi11iamson</title></head><body style="font:16px/1.5 system-ui,sans-serif;max-width:36rem;margin:4rem auto;padding:0 1rem"><h1 style="font-weight:500">${title}</h1><p>${text}</p><p><a href="${cfg.site}/contact/">Back to wi11iamson</a></p></body></html>`;

export function createHandler({ cfg = config(), send = (m) => acsSend(m, cfg), log = (...a) => console.log(...a), limiter } = {}) {
  const allow = limiter || createLimiter(cfg.rateLimit, cfg.rateWindowMs);
  return async function handle(req, res) {
    try { await route(req, res); } catch (e) {
      // nothing a request sends may stop the process; answer and carry on
      log(`contact: error (${e && e.name})`);
      if (!res.headersSent) { try { res.writeHead(500, { "Content-Type": "text/plain" }); res.end("error"); } catch { /* socket gone */ } }
    }
  };
  async function route(req, res) {
    const origin = req.headers.origin || "";
    const okOrigin = cfg.allowedOrigins.includes(origin);
    const cors = okOrigin ? { "Access-Control-Allow-Origin": origin, Vary: "Origin" } : {};
    const reply = (status, headers, body) => { res.writeHead(status, { "X-Content-Type-Options": "nosniff", "Cache-Control": "no-store", ...cors, ...headers }); res.end(body); };
    const path = String(req.url || "/").split("?")[0];

    if (req.method === "GET" && path === "/healthz") return reply(200, { "Content-Type": "text/plain" }, "ok");
    if (path !== "/contact") return reply(404, { "Content-Type": "text/plain" }, "not found");
    if (req.method === "OPTIONS") {
      if (!okOrigin) return reply(403, {}, "");
      return reply(204, { "Access-Control-Allow-Methods": "POST", "Access-Control-Allow-Headers": "Content-Type, Accept", "Access-Control-Max-Age": "600" }, "");
    }
    if (req.method !== "POST") return reply(405, { Allow: "POST, OPTIONS" }, "");
    // a browser always sends Origin on a cross-site POST; anything else didn't come from our page
    if (!okOrigin) { log("contact: refused origin"); return reply(403, { "Content-Type": "text/plain" }, "forbidden"); }

    const wantsJson = /application\/json/.test(req.headers.accept || "");
    const answer = (ok, status, code) => wantsJson
      ? reply(status, { "Content-Type": "application/json" }, JSON.stringify(ok ? { ok: true } : { ok: false, error: code }))
      : ok ? reply(303, { Location: `${cfg.site}/contact/thanks/` }, "")
        : reply(status, { "Content-Type": "text/html; charset=utf-8" }, page(cfg, "That didn't go through", `Please go back and check the form, or email <a href="mailto:${cfg.mailTo}">${cfg.mailTo}</a>.`));

    // read bytes, decode once (no character split across chunks); past the limit, keep draining
    // so the 413 reaches the browser instead of a dropped connection
    const chunks = []; let size = 0;
    try {
      for await (const chunk of req) { size += chunk.length; if (size <= MAX_BODY) chunks.push(Buffer.from(chunk)); }
    } catch { return answer(false, 400, "bad_request"); }
    if (size > MAX_BODY) return answer(false, 413, "too_large");
    const raw = Buffer.concat(chunks).toString("utf8");
    let input;
    try {
      const type = req.headers["content-type"] || "";
      input = /application\/json/.test(type) ? JSON.parse(raw) : Object.fromEntries(new URLSearchParams(raw));
      if (!input || typeof input !== "object") throw new Error("shape");
    } catch { return answer(false, 400, "bad_request"); }

    // the spam trap: people never see this field, so a filled one is a bot. It's told "sent".
    if (oneLine(input._gotcha)) { log("contact: trap"); return answer(true, 200); }

    // the ingress adds the real address last; earlier entries can be typed by the sender
    const ip = String(req.headers["x-forwarded-for"] || req.socket?.remoteAddress || "").split(",").pop().trim();
    if (!allow(ip)) { log("contact: rate limited"); return answer(false, 429, "slow_down"); }

    const { fields, errors } = validate(input);
    if (errors.length) { log(`contact: invalid ${errors.join(",")}`); return wantsJson ? reply(422, { "Content-Type": "application/json" }, JSON.stringify({ ok: false, error: "invalid", fields: errors })) : answer(false, 422, "invalid"); }

    try { await send(composeEmail(fields, cfg)); } catch (e) { log(`contact: send failed (${e.message})`); return answer(false, 502, "send_failed"); }
    log("contact: sent");
    return answer(true, 200);
  }
}

if (import.meta.url === pathToFileURL(process.argv[1] || "").href) {
  const port = Number(process.env.PORT || 8080);
  createServer(createHandler()).listen(port, () => console.log(`contact receiver on :${port}`));
}
