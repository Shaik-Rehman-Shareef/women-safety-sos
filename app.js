/* Mukku — Women Safety SOS. Plain JS, no framework. Data stays on-device. */
(function () {
  "use strict";

  // ---------- storage keys ----------
  var LS_CONTACTS = "mukku.contacts";
  var LS_COUNTRY = "mukku.country";

  // ---------- element refs ----------
  var $ = function (id) { return document.getElementById(id); };

  var sosBtn = $("sosBtn");
  var sosStatus = $("sosStatus");
  var sosFill = sosBtn ? sosBtn.querySelector(".sos-fill") : null;

  var contactForm = $("contactForm");
  var contactList = $("contactList");
  var contactEmpty = $("contactEmpty");
  var cName = $("cName");
  var cPhone = $("cPhone");

  var countrySelect = $("countrySelect");
  var helplineGrid = $("helplineGrid");
  var quickEmergency = $("quickEmergency");
  var quickEmergencyNum = $("quickEmergencyNum");
  var quickWomen = $("quickWomen");
  var quickWomenNum = $("quickWomenNum");

  var shareLocBtn = $("shareLocBtn");

  var sendSheet = $("sendSheet");
  var sheetLoc = $("sheetLoc");
  var sheetMsg = $("sheetMsg");
  var sheetContacts = $("sheetContacts");
  var sendSms = $("sendSms");
  var copyAlert = $("copyAlert");
  var closeSheet = $("closeSheet");

  // ---------- helpers ----------
  function load(key, fallback) {
    try {
      var raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch (e) { return fallback; }
  }
  function save(key, val) {
    try { localStorage.setItem(key, JSON.stringify(val)); } catch (e) {}
  }
  function esc(s) {
    return String(s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  function telHref(num) {
    return "tel:" + String(num).replace(/[^+0-9]/g, "");
  }
  function findCountry(code) {
    for (var i = 0; i < COUNTRIES.length; i++) {
      if (COUNTRIES[i].code === code) return COUNTRIES[i];
    }
    return null;
  }

  // ========================================================
  //  COUNTRY DETECTION + HELPLINES
  // ========================================================
  function detectCountry() {
    // 1. saved preference
    var saved = load(LS_COUNTRY, null);
    if (saved && findCountry(saved)) return saved;

    // 2. timezone map
    try {
      var tz = Intl.DateTimeFormat().resolvedOptions().timeZone;
      if (tz && TZ_TO_COUNTRY[tz]) return TZ_TO_COUNTRY[tz];
    } catch (e) {}

    // 3. locale region subtag (e.g. en-GB -> GB)
    try {
      var langs = navigator.languages || [navigator.language || ""];
      for (var i = 0; i < langs.length; i++) {
        var m = /[-_]([A-Za-z]{2})$/.exec(langs[i] || "");
        if (m) {
          var code = m[1].toUpperCase();
          if (findCountry(code)) return code;
        }
      }
    } catch (e) {}

    return null; // unknown -> universal fallback
  }

  function buildCountryOptions(selectedCode) {
    var sorted = COUNTRIES.slice().sort(function (a, b) {
      return a.name.localeCompare(b.name);
    });
    var html = "";
    if (!selectedCode) {
      html += '<option value="XX" selected>🌍 International (112 / 911)</option>';
    }
    for (var i = 0; i < sorted.length; i++) {
      var c = sorted[i];
      var sel = c.code === selectedCode ? " selected" : "";
      html += '<option value="' + c.code + '"' + sel + ">" + c.flag + " " + esc(c.name) + "</option>";
    }
    countrySelect.innerHTML = html;
  }

  function renderHelplines(code) {
    var c = findCountry(code) || UNIVERSAL;

    var rows = [
      { num: c.emergency, name: "Emergency", cls: "" },
      { num: c.police, name: "Police", cls: "" },
      { num: c.ambulance, name: "Ambulance", cls: "" }
    ];
    if (c.women) rows.push({ num: c.women, name: "Women Helpline", cls: "women" });

    var html = "";
    for (var i = 0; i < rows.length; i++) {
      var r = rows[i];
      if (!r.num) continue;
      html += '<li><a class="' + r.cls + '" href="' + telHref(r.num) + '">' +
        '<span class="hl-num">' + esc(r.num) + "</span>" +
        '<span class="hl-name">' + esc(r.name) + "</span></a></li>";
    }
    helplineGrid.innerHTML = html;

    // quick-action cards
    if (quickEmergency && quickEmergencyNum) {
      quickEmergency.setAttribute("href", telHref(c.emergency));
      quickEmergencyNum.textContent = "Call " + c.emergency;
    }
    if (quickWomen && quickWomenNum) {
      if (c.women) {
        quickWomen.setAttribute("href", telHref(c.women));
        quickWomenNum.textContent = "Women: " + c.women;
        quickWomen.querySelector("small").textContent = c.name;
      } else {
        quickWomen.setAttribute("href", "#helplines");
        quickWomenNum.textContent = "Women helpline";
        quickWomen.querySelector("small").textContent = "See helplines";
      }
    }
  }

  function initCountry() {
    var code = detectCountry();
    buildCountryOptions(code);
    renderHelplines(code || "XX");

    countrySelect.addEventListener("change", function () {
      var val = countrySelect.value;
      save(LS_COUNTRY, val);
      renderHelplines(val);
    });
  }

  // ========================================================
  //  CONTACTS
  // ========================================================
  function getContacts() { return load(LS_CONTACTS, []); }

  function renderContacts() {
    var contacts = getContacts();
    contactEmpty.hidden = contacts.length > 0;

    var html = "";
    for (var i = 0; i < contacts.length; i++) {
      var c = contacts[i];
      html += '<li><span class="c-info">' +
        '<span class="c-name">' + esc(c.name) + "</span>" +
        '<span class="c-phone">' + esc(c.phone) + "</span></span>" +
        '<button class="contact-remove" type="button" data-i="' + i + '" ' +
        'aria-label="Remove ' + esc(c.name) + '">Remove</button></li>';
    }
    contactList.innerHTML = html;
  }

  function addContact(name, phone) {
    var contacts = getContacts();
    contacts.push({ name: name.trim(), phone: phone.trim() });
    save(LS_CONTACTS, contacts);
    renderContacts();
  }

  function removeContact(index) {
    var contacts = getContacts();
    contacts.splice(index, 1);
    save(LS_CONTACTS, contacts);
    renderContacts();
  }

  if (contactForm) {
    contactForm.addEventListener("submit", function (e) {
      e.preventDefault();
      if (!cName.value.trim() || !cPhone.value.trim()) return;
      addContact(cName.value, cPhone.value);
      contactForm.reset();
      cName.focus();
    });
  }
  if (contactList) {
    contactList.addEventListener("click", function (e) {
      var btn = e.target.closest(".contact-remove");
      if (btn) removeContact(parseInt(btn.getAttribute("data-i"), 10));
    });
  }

  // ========================================================
  //  GEOLOCATION + SOS
  // ========================================================
  function getLocation() {
    return new Promise(function (resolve) {
      if (!navigator.geolocation) { resolve(null); return; }
      navigator.geolocation.getCurrentPosition(
        function (pos) {
          resolve({ lat: pos.coords.latitude, lng: pos.coords.longitude });
        },
        function () { resolve(null); },
        { enableHighAccuracy: true, timeout: 10000, maximumAge: 30000 }
      );
    });
  }

  function buildMessage(loc) {
    var msg = "SOS — I need help. Please reach me now.";
    if (loc) {
      msg += " My location: https://maps.google.com/?q=" +
        loc.lat.toFixed(6) + "," + loc.lng.toFixed(6);
    } else {
      msg += " (Location unavailable — I could not share my exact position.)";
    }
    return msg;
  }

  function openSheet(loc, msg) {
    var contacts = getContacts();

    sheetMsg.value = msg;
    if (loc) {
      sheetLoc.textContent = "📍 Location ready — included in your message.";
      sheetLoc.className = "sheet-loc ready";
    } else {
      sheetLoc.textContent = "⚠️ Couldn't get your location. Sending alert without it.";
      sheetLoc.className = "sheet-loc";
    }

    // per-contact WhatsApp links (wa.me supports one chat per link)
    var enc = encodeURIComponent(msg);
    if (contacts.length) {
      var wa = "";
      for (var i = 0; i < contacts.length; i++) {
        var num = contacts[i].phone.replace(/[^0-9]/g, "");
        wa += '<a href="https://wa.me/' + num + "?text=" + enc +
          '" target="_blank" rel="noopener">' +
          "<span>WhatsApp " + esc(contacts[i].name) + "</span><span>➤</span></a>";
      }
      sheetContacts.innerHTML = wa;
    } else {
      sheetContacts.innerHTML = '<p class="none">No saved contacts. Add contacts above, ' +
        "or copy the message and send it manually.</p>";
    }

    // SMS to all contacts
    var nums = contacts.map(function (c) { return c.phone.replace(/[^+0-9]/g, ""); }).join(",");
    sendSms.setAttribute("href", "sms:" + nums + "?body=" + enc);

    sendSheet.hidden = false;
  }

  function closeSendSheet() { sendSheet.hidden = true; }

  function setStatus(text, kind) {
    sosStatus.textContent = text;
    sosStatus.className = "sos-status" + (kind ? " " + kind : "");
  }

  async function triggerSOS() {
    setStatus("Getting your location…", "");
    var loc = await getLocation();
    var msg = buildMessage(loc);
    openSheet(loc, msg);
    setStatus(
      loc ? "Alert ready — choose how to send it." : "Alert ready (no location) — choose how to send.",
      loc ? "ok" : "err"
    );
  }

  // ---- press & hold (2s) on SOS ----
  var HOLD_MS = 2000;
  var holdTimer = null;
  var holdRaf = null;
  var holdStart = 0;

  function beginHold(e) {
    if (e.type === "mousedown" && e.button !== 0) return;
    e.preventDefault();
    sosBtn.classList.add("holding");
    holdStart = Date.now();
    setStatus("Keep holding…", "");

    function frame() {
      var pct = Math.min(100, ((Date.now() - holdStart) / HOLD_MS) * 100);
      if (sosFill) sosFill.style.setProperty("--hold", pct.toFixed(0));
      if (pct < 100) holdRaf = requestAnimationFrame(frame);
    }
    holdRaf = requestAnimationFrame(frame);

    holdTimer = setTimeout(function () {
      cancelHold();
      triggerSOS();
    }, HOLD_MS);
  }

  function cancelHold() {
    sosBtn.classList.remove("holding");
    if (holdTimer) { clearTimeout(holdTimer); holdTimer = null; }
    if (holdRaf) { cancelAnimationFrame(holdRaf); holdRaf = null; }
    if (sosFill) sosFill.style.setProperty("--hold", 0);
  }

  function abortHold() {
    if (holdTimer) {
      cancelHold();
      setStatus("Cancelled — hold the full 2 seconds to send.", "");
    }
  }

  if (sosBtn) {
    sosBtn.addEventListener("mousedown", beginHold);
    sosBtn.addEventListener("touchstart", beginHold, { passive: false });
    ["mouseup", "mouseleave", "touchend", "touchcancel"].forEach(function (ev) {
      sosBtn.addEventListener(ev, abortHold);
    });
    // keyboard: Enter/Space triggers immediately (accessibility)
    sosBtn.addEventListener("keydown", function (e) {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        triggerSOS();
      }
    });
  }

  // ---- sheet controls ----
  if (closeSheet) closeSheet.addEventListener("click", closeSendSheet);
  if (sendSheet) {
    sendSheet.addEventListener("click", function (e) {
      if (e.target === sendSheet) closeSendSheet();
    });
  }
  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape" && sendSheet && !sendSheet.hidden) closeSendSheet();
  });

  if (copyAlert) {
    copyAlert.addEventListener("click", function () {
      var text = sheetMsg.value;
      function done() {
        copyAlert.textContent = "Copied ✓";
        setTimeout(function () { copyAlert.textContent = "Copy message"; }, 1800);
      }
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(text).then(done, function () {
          sheetMsg.select(); document.execCommand("copy"); done();
        });
      } else {
        sheetMsg.select(); document.execCommand("copy"); done();
      }
    });
  }

  // ---- "Share location" quick action ----
  if (shareLocBtn) {
    shareLocBtn.addEventListener("click", async function () {
      shareLocBtn.querySelector("small").textContent = "Locating…";
      var loc = await getLocation();
      if (!loc) {
        shareLocBtn.querySelector("small").textContent = "Location unavailable";
        return;
      }
      var link = "https://maps.google.com/?q=" + loc.lat.toFixed(6) + "," + loc.lng.toFixed(6);
      var text = "My current location: " + link;

      if (navigator.share) {
        navigator.share({ title: "My location", text: text, url: link }).catch(function () {});
        shareLocBtn.querySelector("small").textContent = "Copy a maps link";
      } else if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(link).then(function () {
          shareLocBtn.querySelector("small").textContent = "Link copied ✓";
          setTimeout(function () { shareLocBtn.querySelector("small").textContent = "Copy a maps link"; }, 2000);
        });
      } else {
        window.prompt("Copy your location link:", link);
        shareLocBtn.querySelector("small").textContent = "Copy a maps link";
      }
    });
  }

  // ========================================================
  //  INIT
  // ========================================================
  initCountry();
  renderContacts();
})();
