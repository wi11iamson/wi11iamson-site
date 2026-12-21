// The receiver's promises, each shown with a test: only our page can post, bots and floods are
// turned away, what's sent is checked and plain, it goes to hello@ with a reply-to the visitor,
// and nothing typed in the form reaches the logs.
import { test } from "node:test";
import assert from "node:assert/strict";
import { Readable } from "node:stream";
import { createHandler, createLimiter, validate, composeEmail, acsSend, config } from "../server.mjs";

const cfg = { ...config({}), mailFrom: "DoNotReply@mail.wi11iamson.ai", acsEndpoint: "https://x.communication.azure.com" };
const good = { name: "Pat Lee", email: "pat@example.com", company: "Acme", interest: "Products", message: "We quote jobs\nfrom a spreadsheet." };

function call(handler, { method = "POST", path = "/contact", origin = "https://wi11iamson.ai", body = good, json = true, ip = "1.2.3.4", type } = {}) {
  const raw = typeof body === "string" ? body : json ? JSON.stringify(body) : new URLSearchParams(body).toString();
  const req = Readable.from(method === "POST" ? [raw] : []);
  Object.assign(req, { method, url: path, headers: { origin, accept: json ? "application/json" : "text/html", "content-type": type || (json ? "application/json" : "application/x-www-form-urlencoded"), "x-forwarded-for": ip } });
  return new Promise((resolve) => {
    const res = { headers: {}, writeHead(s, h) { this.status = s; this.headers = h; }, end(b) { resolve({ status: this.status, headers: this.headers, body: String(b ?? "") }); } };
    handler(req, res);
  });
}
function setup(extra = {}) {
  const sent = [], logs = [];
  const handler = createHandler({ cfg, send: async (m) => { sent.push(m); }, log: (...a) => logs.push(a.join(" ")), ...extra });
  return { handler, sent, logs };
}

test("a good note is emailed to hello@ with a reply-to the visitor", async () => {
  const { handler, sent } = setup();
  const r = await call(handler);
  assert.equal(r.status, 200); assert.deepEqual(JSON.parse(r.body), { ok: true });
  assert.equal(sent.length, 1);
  assert.equal(sent[0].to, "hello@wi11iamson.ai"); assert.equal(sent[0].replyTo, "pat@example.com");
  assert.match(sent[0].body, /We quote jobs\nfrom a spreadsheet\./); assert.match(sent[0].body, /Interested in: Products/);
  assert.equal(r.headers["Access-Control-Allow-Origin"], "https://wi11iamson.ai");
});
test("without JavaScript a good note redirects to the thanks page", async () => {
  const { handler, sent } = setup();
  const r = await call(handler, { json: false });
  assert.equal(r.status, 303); assert.equal(r.headers.Location, "https://wi11iamson.ai/contact/thanks/"); assert.equal(sent.length, 1);
});
test("a post from another site is refused and nothing is sent", async () => {
  const { handler, sent } = setup();
  assert.equal((await call(handler, { origin: "https://evil.example" })).status, 403);
  assert.equal((await call(handler, { origin: "" })).status, 403);
  assert.equal(sent.length, 0);
});
test("the preflight answers our site only", async () => {
  const { handler } = setup();
  assert.equal((await call(handler, { method: "OPTIONS" })).status, 204);
  assert.equal((await call(handler, { method: "OPTIONS", origin: "https://evil.example" })).status, 403);
});
test("a filled spam trap is told it worked and nothing is sent", async () => {
  const { handler, sent } = setup();
  const r = await call(handler, { body: { ...good, _gotcha: "http://spam" } });
  assert.equal(r.status, 200); assert.equal(sent.length, 0);
});
test("a sixth note from one address in ten minutes is refused", async () => {
  const { handler, sent } = setup();
  for (let i = 0; i < 5; i++) assert.equal((await call(handler)).status, 200);
  assert.equal((await call(handler)).status, 429);
  assert.equal((await call(handler, { ip: "5.6.7.8" })).status, 200);
  assert.equal(sent.length, 6);
});
test("a made-up forwarded address can't dodge the limit", async () => {
  const { handler } = setup();
  for (let i = 0; i < 5; i++) await call(handler, { ip: `9.9.9.${i}, 1.2.3.4` });
  assert.equal((await call(handler, { ip: "8.8.8.8, 1.2.3.4" })).status, 429);
});
test("the limiter frees an address after its window", () => {
  let t = 0; const allow = createLimiter(1, 1000, () => t);
  assert.ok(allow("a")); assert.ok(!allow("a")); t = 1001; assert.ok(allow("a"));
});
test("missing or bad fields are named and nothing is sent", async () => {
  const { handler, sent } = setup();
  const r = await call(handler, { body: { ...good, email: "not-an-email", message: " " } });
  assert.equal(r.status, 422); assert.deepEqual(JSON.parse(r.body).fields.sort(), ["email", "message"]);
  assert.equal(sent.length, 0);
});
test("an interest that isn't on the form is refused", () => assert.deepEqual(validate({ ...good, interest: "Products beta" }).errors, ["interest"]));
test("an over-long message is refused", () => assert.ok(validate({ ...good, message: "x".repeat(3001) }).errors.includes("message")));
test("a huge body is cut off", async () => {
  const { handler, sent } = setup();
  assert.equal((await call(handler, { body: JSON.stringify({ ...good, message: "x".repeat(45000) }) })).status, 413);
  assert.equal(sent.length, 0);
});
test("broken JSON is a bad request", async () => {
  const { handler } = setup();
  assert.equal((await call(handler, { body: "{nope" })).status, 400);
});
test("line breaks can't sneak into the subject or the from line", () => {
  const m = composeEmail(validate({ ...good, name: "Pat\r\nBcc: x@evil.example", company: "A\nB" }).fields, cfg);
  assert.ok(!/[\r\n]/.test(m.subject)); assert.ok(!/\nBcc:/.test(m.body.split("\n\n")[1] || ""));
});
test("nothing typed in the form reaches the logs", async () => {
  const { handler, logs } = setup({ send: async () => { throw new Error("boom"); } });
  await call(handler);
  await call(handler, { body: { ...good, email: "bad" } });
  const all = logs.join("\n");
  for (const v of ["Pat", "pat@example.com", "Acme", "spreadsheet"]) assert.ok(!all.includes(v), `log holds ${v}`);
});
test("a send failure is reported, not hidden", async () => {
  const { handler } = setup({ send: async () => { throw new Error("down"); } });
  const r = await call(handler);
  assert.equal(r.status, 502); assert.equal(JSON.parse(r.body).error, "send_failed");
});
test("the error page shows nothing the visitor typed", async () => {
  const { handler } = setup();
  const r = await call(handler, { json: false, body: { ...good, email: "<script>x</script>" } });
  assert.equal(r.status, 422); assert.ok(!r.body.includes("<script>x"));
});
test("mail goes through Azure Communication Services with the managed identity, no keys", async () => {
  const calls = [];
  const fake = async (url, opts = {}) => {
    calls.push({ url, opts });
    if (url.includes("IDENTITY")) return { ok: true, json: async () => ({ access_token: "tok" }) };
    return { status: 202 };
  };
  await acsSend(composeEmail(validate(good).fields, cfg), cfg, { IDENTITY_ENDPOINT: "http://IDENTITY", IDENTITY_HEADER: "h" }, fake);
  assert.match(calls[0].url, /resource=https%3A%2F%2Fcommunication\.azure\.com/);
  assert.equal(calls[1].opts.headers.Authorization, "Bearer tok");
  const sent = JSON.parse(calls[1].opts.body);
  assert.equal(sent.recipients.to[0].address, "hello@wi11iamson.ai"); assert.equal(sent.replyTo[0].address, "pat@example.com");
});
test("unknown paths and methods are refused", async () => {
  const { handler } = setup();
  assert.equal((await call(handler, { path: "/admin" })).status, 404);
  assert.equal((await call(handler, { method: "GET" })).status, 405);
  assert.equal((await call(handler, { method: "GET", path: "/healthz" })).body, "ok");
});

// review findings: each of these crashed the process or turned away a real visitor
test("a field that isn't text can't crash it", async () => {
  const { handler, sent } = setup();
  const r = await call(handler, { body: JSON.stringify({ ...good, name: { toString: 1 }, _gotcha: ["x"] }) });
  assert.equal(r.status, 422); assert.deepEqual(JSON.parse(r.body).fields, ["name"]); assert.equal(sent.length, 0);
});
test("an odd path like // can't crash it", async () => {
  const { handler } = setup();
  assert.equal((await call(handler, { path: "//" })).status, 404);
});
test("a long note in another script is accepted", async () => {
  const { handler, sent } = setup();
  const r = await call(handler, { json: false, body: { ...good, message: "日本語".repeat(1000) } });
  assert.equal(r.status, 303); assert.equal(sent.length, 1); assert.ok(sent[0].body.includes("日本語日本語"));
});
test("a body over the limit gets a 413 answer, not a dropped connection", async () => {
  const { handler } = setup();
  const r = await call(handler, { body: "x".repeat(50000) });
  assert.equal(r.status, 413);
});
test("a flood of new addresses doesn't wipe everyone's limits", () => {
  let t = 0; const allow = createLimiter(1, 1000, () => t);
  for (let i = 0; i < 10500; i++) allow(`a${i}`);
  // the table stayed bounded by dropping the oldest, and recent addresses are still limited
  assert.ok(!allow("a10499")); assert.ok(!allow("a6000"));
});
