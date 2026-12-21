// Contact form (src/contact.njk). Without JavaScript the form posts straight to the form
// provider, which shows its own thank-you page. With it, the note is sent in the background and
// the answer is shown here. Nothing is stored in the browser: no cookies, no local storage.
// A preview build (data-preview) never sends anything.
(function () {
  var form = document.getElementById("contact-form");
  if (!form || !window.fetch || !window.FormData) return;
  var status = document.getElementById("cf-status"), send = document.getElementById("cf-send");
  var mail = document.getElementById("contact-mail");
  var address = mail ? mail.textContent.trim() : "";

  function say(text, kind) {
    status.textContent = text;
    status.className = "w11-form-status" + (kind ? " is-" + kind : "");
  }
  function firstProblem() {
    var fields = form.querySelectorAll("input[required], textarea[required]");
    for (var i = 0; i < fields.length; i++) {
      var f = fields[i];
      var bad = !f.value.trim() || (f.type === "email" && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(f.value.trim()));
      f.setAttribute("aria-invalid", bad ? "true" : "false");
      if (bad) return f;
    }
    return null;
  }
  function label(f) {
    var l = form.querySelector('label[for="' + f.id + '"]');
    return l ? l.textContent.replace(/\s+/g, " ").trim() : "This field";
  }

  form.addEventListener("submit", function (e) {
    e.preventDefault();
    var problem = firstProblem();
    if (problem) {
      say(problem.type === "email" && problem.value.trim() ? "Check the email address." : label(problem) + " is needed.", "error");
      problem.focus();
      return;
    }
    if (form.getAttribute("data-preview") === "true") {
      say("Preview only: nothing was sent.", "done");
      return;
    }
    send.disabled = true;
    say("Sending…");
    fetch(form.action, { method: "POST", body: new FormData(form), headers: { Accept: "application/json" } })
      .then(function (r) {
        if (!r.ok) throw new Error("status " + r.status);
        form.reset();
        say("Thanks. Your note is on its way to us.", "done");
      })
      .catch(function () {
        say("That didn't go through. You can email " + (address || "us") + " instead.", "error");
      })
      .then(function () { send.disabled = false; });
  });
})();
