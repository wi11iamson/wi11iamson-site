// Contact form (src/contact.njk). It posts to our own receiver (services/contact), which emails it
// to us and keeps nothing. Without JavaScript the form posts normally and the receiver sends the
// visitor to /contact/thanks/. With it, the note is sent in the background and the answer is shown
// here (a form-encoded post, so the browser needs no extra permission check first). Nothing is stored in the browser: no cookies, no local storage.
// A preview build (data-preview) has no action and a disabled button in its HTML, so it can't
// send even without this script; here its button is switched on and a press only says so.
(function () {
  var form = document.getElementById("contact-form");
  if (!form) return;
  var status = document.getElementById("cf-status"), send = document.getElementById("cf-send");
  var preview = form.getAttribute("data-preview") === "true";
  if (preview) send.disabled = false;
  if (!preview && (!window.fetch || !window.FormData)) return; // the plain post still works
  var mail = document.getElementById("contact-mail");
  var address = mail ? mail.textContent.trim() : "";
  var sending = false, errorFor = null;

  function say(text, kind) {
    // cleared first, so the same message said twice is still announced
    status.textContent = "";
    status.className = "w11-form-status" + (kind ? " is-" + kind : "");
    setTimeout(function () { status.textContent = text; }, 50);
  }
  function linkError(field) {
    // the status line describes the field it's about, alongside the field's own hint
    if (errorFor && errorFor !== field) unlinkError();
    if (!field) return;
    var ids = (field.getAttribute("aria-describedby") || "").split(" ").filter(Boolean);
    if (ids.indexOf("cf-status") < 0) field.setAttribute("aria-describedby", ids.concat("cf-status").join(" "));
    errorFor = field;
  }
  function unlinkError() {
    if (!errorFor) return;
    var ids = (errorFor.getAttribute("aria-describedby") || "").split(" ").filter(function (i) { return i && i !== "cf-status"; });
    if (ids.length) errorFor.setAttribute("aria-describedby", ids.join(" ")); else errorFor.removeAttribute("aria-describedby");
    errorFor = null;
  }
  function problems() {
    // every field is marked, so one fixed since the last try loses its mark
    var fields = form.querySelectorAll("input[required], textarea[required]"), first = null;
    for (var i = 0; i < fields.length; i++) {
      var f = fields[i], v = f.value.trim();
      var bad = !v || (f.type === "email" && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v));
      f.setAttribute("aria-invalid", bad ? "true" : "false");
      if (bad && !first) first = f;
    }
    return first;
  }
  function label(f) {
    var l = form.querySelector('label[for="' + f.id + '"]');
    return l ? l.textContent.replace(/\s+/g, " ").trim() : "This field";
  }

  form.addEventListener("submit", function (e) {
    e.preventDefault();
    if (sending) return;
    var problem = problems();
    if (problem) {
      linkError(problem);
      say(problem.type === "email" && problem.value.trim() ? "Check the email address." : label(problem) + " is needed.", "error");
      problem.focus();
      return;
    }
    unlinkError();
    if (preview) { say("Preview only: nothing was sent.", "done"); return; }
    sending = true;
    send.setAttribute("aria-disabled", "true");
    say("Sending…");
    fetch(form.action, { method: "POST", body: new URLSearchParams(new FormData(form)), headers: { Accept: "application/json" } })
      .then(function (r) {
        if (r.ok) { form.reset(); say("Thanks. Your note is on its way to us.", "done"); return; }
        if (r.status === 429) { say("We've had several notes from you just now. Try again in a few minutes, or email " + address + ".", "error"); return; }
        if (r.status === 422) {
          return r.json().then(function (j) {
            var f = j && j.fields && j.fields.indexOf("email") >= 0 ? document.getElementById("cf-email") : null;
            if (f) { f.setAttribute("aria-invalid", "true"); linkError(f); f.focus(); }
            say(f ? "Check the email address." : "Check the form and try again.", "error");
          });
        }
        throw new Error("status " + r.status);
      })
      .catch(function () {
        say("That didn't go through. You can email " + (address || "us") + " instead.", "error");
      })
      .then(function () { sending = false; send.removeAttribute("aria-disabled"); });
  });
})();
