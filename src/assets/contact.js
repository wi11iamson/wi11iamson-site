// Contact page (src/contact.njk). Two small touches; the plain email link works without them.
// 1. A task handed over from the home page finder (/contact/?task=...&tool=...) is shown as text
//    and added to the email link's subject and body. Read from the address only: nothing is stored
//    or sent anywhere. Values are set with textContent, never parsed as HTML.
// 2. A "Copy address" button for people without a mail app.
// 3. With the contact form on, the handed-over task also starts the form's message.
// Each control is shown here by its own hidden attribute and .is-ready class, never by the head
// script's .w11-js timer, so a slow phone still gets them.
(function () {
  var MAX = 120;
  function clean(v) {
    // one line of plain text: no control characters, no runs of spaces, a sane length
    return String(v || "").replace(/[\u0000-\u001f\u007f-\u009f\u2028\u2029]/g, " ").replace(/\s+/g, " ").trim().slice(0, MAX);
  }
  var params;
  try { params = new URLSearchParams(window.location.search); } catch (e) { params = null; }
  var task = params ? clean(params.get("task")) : "", tool = params ? clean(params.get("tool")) : "";
  var mail = document.getElementById("contact-mail");
  if ((task || tool) && mail) {
    var box = document.getElementById("contact-task"), taskText = document.getElementById("contact-task-text");
    var toolLine = document.getElementById("contact-tool-line"), toolText = document.getElementById("contact-tool-text");
    if (task) taskText.textContent = task; else taskText.parentNode.hidden = true;
    if (tool) { toolText.textContent = tool; toolLine.hidden = false; }
    box.hidden = false; box.classList.add("is-ready");
    var address = mail.getAttribute("href").replace(/^mailto:/, "").split("?")[0];
    var subject = task ? "One task: " + task : "One task, with " + tool;
    var body = (task ? "Task: " + task + "\n" : "") + (tool ? "Tool: " + tool + "\n" : "") + "\nWho does it today:\n\nWhere the information lives:\n";
    // mail apps expect CRLF line breaks in a mailto body (RFC 6068), so each \n is sent as %0D%0A
    mail.setAttribute("href", "mailto:" + address + "?subject=" + encodeURIComponent(subject) + "&body=" + encodeURIComponent(body).replace(/%0A/g, "%0D%0A"));
    // the same task, as the start of the form's message (a value, never HTML); left alone if typed in
    var field = document.getElementById("cf-task");
    if (field && !field.value) field.value = (task ? "Task: " + task + "\n" : "") + (tool ? "Tool: " + tool + "\n" : "") + "\nWho does it today: \nWhere the information lives: ";
  }

  var row = document.getElementById("contact-copy-row"), btn = document.getElementById("contact-copy"), status = document.getElementById("contact-copy-status");
  if (!row || !btn || !mail) return;
  row.hidden = false; row.classList.add("is-ready");
  var addr = btn.getAttribute("data-address");
  function done(text) { status.textContent = text; setTimeout(function () { status.textContent = ""; }, 4000); }
  function selectAddress() {
    var range = document.createRange(); range.selectNodeContents(mail);
    var sel = window.getSelection(); sel.removeAllRanges(); sel.addRange(range);
    done("Address selected. Copy it with your keyboard.");
  }
  btn.addEventListener("click", function () {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(addr).then(function () { done("Copied."); }, selectAddress);
    } else selectAddress();
  });
})();
