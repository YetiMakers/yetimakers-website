// YetiMakers contact details. Fill these in once and every page picks them up.
// Leave a value empty ("") to hide that contact option.
var YETIMAKERS_CONTACT = {
  email: "madhu.kunwar.2060@gmail.com",
  phone: "+977 984-0041794",
  whatsapp: "9779840041794",  // digits only, with country code
};

(function () {
  // Mobile menu
  var btn = document.querySelector(".menu-btn");
  var nav = document.querySelector("nav.main");
  if (btn && nav) {
    btn.addEventListener("click", function () {
      var open = nav.classList.toggle("open");
      btn.setAttribute("aria-expanded", open ? "true" : "false");
    });
    nav.addEventListener("click", function (e) {
      if (e.target.tagName === "A") nav.classList.remove("open");
    });
  }

  // Contact links
  var c = YETIMAKERS_CONTACT;
  var list = document.getElementById("contact-list");
  if (list) {
    var items = [];
    if (c.email) items.push('<li>✉️ <a href="mailto:' + c.email + '">' + c.email + "</a></li>");
    if (c.phone) items.push('<li>📞 <a href="tel:' + c.phone.replace(/[\s-]/g, "") + '">' + c.phone + "</a></li>");
    if (c.whatsapp) items.push('<li>💬 <a href="https://wa.me/' + c.whatsapp + '">Message us on WhatsApp</a></li>');
    items.push("<li>📍 Koteshwor, Kathmandu</li>");
    if (items.length) list.innerHTML = items.join("");
  }

  // Contact form: GitHub Pages has no server, so the form opens the visitor's
  // email app with the message filled in.
  var form = document.getElementById("contact-form");
  if (form) {
    form.addEventListener("submit", function (e) {
      e.preventDefault();
      var f = form.elements;
      var body =
        "Name: " + f.name.value + "\n" +
        "Business: " + f.business.value + "\n" +
        "Phone or email: " + f.reply.value + "\n" +
        "Interested in: " + f.package.value + "\n\n" +
        f.message.value;
      var status = document.getElementById("form-status");
      if (!c.email) {
        status.textContent = "Our email is being set up. Please check back shortly.";
        return;
      }
      window.location.href =
        "mailto:" + c.email +
        "?subject=" + encodeURIComponent("Website enquiry from " + (f.business.value || f.name.value)) +
        "&body=" + encodeURIComponent(body);
      status.textContent = "Opening your email app…";
    });
  }

  var y = document.getElementById("year");
  if (y) y.textContent = new Date().getFullYear();
})();
