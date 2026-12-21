// Contact form (src/contact.njk). There is no form service: the form writes an email in the
// visitor's own mail app, addressed to us, and nothing leaves the page until they press send there.
// Without JavaScript the browser does the same from the form's mailto action (fields as name=value
// lines). With it, the email reads as a note. Nothing is stored: no cookies, no browser storage.
(function () {
  var form = document.getElementById("contact-form");
  if (!form) return;
  var status = document.getElementById("cf-status");
  var to = form.getAttribute("action").replace(/^mailto:/, "").split("?")[0];
  var errorFor = null;

  function say(text, kind) {
    // cleared first, so the same message said twice is still announced
    status.textContent = "";
    status.className = "w11-form-status" + (kind ? " is-" + kind : "");
    setTimeout(function () { status.textContent = text; }, 50);
  }
  function linkError(field) {
    // the status line describes the field it's about, alongside the field's own hint
    unlinkError();
    var ids = (field.getAttribute("aria-describedby") || "").split(" ").filter(Boolean);
    field.setAttribute("aria-describedby", ids.concat("cf-status").join(" "));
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
      var bad = !fields[i].value.trim();
      fields[i].setAttribute("aria-invalid", bad ? "true" : "false");
      if (bad && !first) first = fields[i];
    }
    return first;
  }
  function label(f) {
    var l = form.querySelector('label[for="' + f.id + '"]');
    return l ? l.textContent.replace(/\s+/g, " ").trim() : "This field";
  }
  function value(name) {
    var f = form.elements[name];
    return f ? String(f.value || "").trim() : "";
  }

  form.addEventListener("submit", function (e) {
    e.preventDefault();
    var problem = problems();
    if (problem) { linkError(problem); say(label(problem) + " is needed.", "error"); problem.focus(); return; }
    unlinkError();
    var name = value("name"), company = value("company"), interest = value("interest"), message = value("message");
    var subject = "One task" + (company ? ", " + company : "") + (interest && interest !== "Not sure" ? " (" + interest + ")" : "");
    var body = message + "\n\n" + name + (company ? "\n" + company : "") + "\nInterested in: " + interest + "\n";
    // mail apps expect CRLF line breaks in a mailto body (RFC 6068)
    window.location.href = "mailto:" + to + "?subject=" + encodeURIComponent(subject) + "&body=" + encodeURIComponent(body).replace(/%0A/g, "%0D%0A");
    say("Your mail app should open with the note ready to send. If it didn't, copy the address below and paste your note into an email.", "done");
  });
})();
