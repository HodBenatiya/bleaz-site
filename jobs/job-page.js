/* BLEAZ Individual Job & Hub Pages — Apply form, Share, IS 5568 Accessibility */
(function () {
  "use strict";
  const API_URL = "https://bleaz-tracker.vercel.app/api/apply";
  const $ = (id) => document.getElementById(id);

  let toastTimer = null;
  function showToast(msg) {
    const t = $("toast");
    if (!t) return;
    t.textContent = msg;
    t.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => t.classList.remove("show"), 2600);
  }

  // Jump to apply form
  document.querySelectorAll("[data-jump-apply]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const target = document.querySelector(".apply-card");
      if (!target) return;
      target.scrollIntoView({ behavior: "smooth", block: "start" });
      const input = target.querySelector('input[name="name"]');
      if (input) setTimeout(() => input.focus({ preventScroll: true }), 300);
    });
  });

  // Share canonical URL
  document.querySelectorAll("[data-share-url]").forEach((btn) => {
    btn.addEventListener("click", async () => {
      const url = btn.getAttribute("data-share-url") || window.location.href;
      try {
        if (navigator.share) {
          await navigator.share({ title: document.title, url });
          return;
        }
        await navigator.clipboard.writeText(url);
        showToast("הקישור למשרה הועתק");
      } catch (_) {
        try {
          await navigator.clipboard.writeText(url);
          showToast("הקישור למשרה הועתק");
        } catch (__) {
          showToast("אפשר להעתיק את כתובת העמוד");
        }
      }
    });
  });

  // Quick-apply form
  const form = document.querySelector(".apply-form");
  if (form) {
    const dropzone = form.querySelector(".dropzone");
    const fileInput = form.querySelector('input[type="file"]');
    const fileChip = form.querySelector(".dropzone-file");
    const fileNameEl = form.querySelector(".file-name");
    const removeFileBtn = form.querySelector(".dropzone-remove");
    const statusBox = form.querySelector(".form-status");
    const submitBtn = form.querySelector(".apply-submit");
    let attachedFile = null;

    function setFile(f) {
      if (!f) {
        attachedFile = null;
        if (fileInput) fileInput.value = "";
        if (fileChip) fileChip.hidden = true;
        if (dropzone) dropzone.hidden = false;
        return;
      }
      if (!/\.(pdf|docx?)$/i.test(f.name)) {
        showToast("אפשר לצרף קובץ PDF או DOCX בלבד");
        fileInput.value = "";
        return;
      }
      if (f.size > 5 * 1024 * 1024) {
        showToast("הקובץ גדול מ-5MB");
        fileInput.value = "";
        return;
      }
      attachedFile = f;
      fileNameEl.textContent = f.name;
      fileChip.hidden = false;
      dropzone.hidden = true;
    }

    if (fileInput) fileInput.addEventListener("change", () => setFile(fileInput.files[0] || null));
    if (removeFileBtn) removeFileBtn.addEventListener("click", () => setFile(null));
    if (dropzone) {
      dropzone.addEventListener("dragover", (e) => { e.preventDefault(); dropzone.classList.add("drag"); });
      dropzone.addEventListener("dragleave", () => dropzone.classList.remove("drag"));
      dropzone.addEventListener("drop", (e) => {
        e.preventDefault();
        dropzone.classList.remove("drag");
        if (e.dataTransfer.files[0]) setFile(e.dataTransfer.files[0]);
      });
    }

    form.addEventListener("submit", async (e) => {
      e.preventDefault();
      const nameInput = form.querySelector('input[name="name"]');
      const phoneInput = form.querySelector('input[name="phone"]');
      const cityInput = form.querySelector('input[name="city"]');
      const honeyInput = form.querySelector('input[name="website"]');
      form.querySelectorAll(".field-err").forEach((el) => { el.textContent = ""; });
      [nameInput, phoneInput, cityInput].forEach((i) => i.classList.remove("invalid"));

      const name = nameInput.value.trim();
      const rawPhone = phoneInput.value.replace(/\D/g, "");
      const city = cityInput.value.trim();
      let valid = true;
      if (name.length < 2) { nameInput.classList.add("invalid"); form.querySelector('[data-err="name"]').textContent = "נא להזין שם מלא."; valid = false; }
      if (!/^(05\d{8}|9725\d{8})$/.test(rawPhone)) { phoneInput.classList.add("invalid"); form.querySelector('[data-err="phone"]').textContent = "נא להזין מספר נייד תקין."; valid = false; }
      if (city.length < 2) { cityInput.classList.add("invalid"); form.querySelector('[data-err="city"]').textContent = "נא להזין עיר מגורים."; valid = false; }
      if (!valid) return;

      const origText = submitBtn.textContent;
      submitBtn.disabled = true;
      submitBtn.textContent = "שולח מועמדות...";
      const fd = new FormData();
      fd.append("name", name);
      fd.append("phone", rawPhone.startsWith("972") ? "0" + rawPhone.slice(3) : rawPhone);
      fd.append("city", city);
      fd.append("positionId", form.dataset.jobId);
      fd.append("positionTitle", form.dataset.jobTitle);
      fd.append("source", "bleaz-jobs.co.il");
      fd.append("website", honeyInput ? honeyInput.value || "" : "");
      if (attachedFile) fd.append("cv", attachedFile);
      try {
        const res = await fetch(API_URL, { method: "POST", body: fd });
        if (!res.ok) throw new Error("HTTP " + res.status);
        statusBox.textContent = "המועמדות התקבלה בהצלחה! צוות הגיוס של BLEAZ יעבור על הפרטים ויחזור אליכם בהקדם.";
        statusBox.className = "form-status show ok";
        form.reset();
        setFile(null);
      } catch (_) {
        statusBox.textContent = "אירעה תקלה זמנית בשליחה. אפשר לנסות שוב או לפנות אלינו בוואטסאפ 055-981-7733.";
        statusBox.className = "form-status show err";
      } finally {
        submitBtn.disabled = false;
        submitBtn.textContent = origText;
      }
    });
  }

  // IS 5568 Accessibility Widget
  const A11Y_KEY = "bleaz_a11y";
  function applyA11y(prefs) {
    document.documentElement.classList.toggle("a11y-lg", !!prefs.lg);
    document.body.classList.toggle("a11y-contrast", !!prefs.contrast);
    document.body.classList.toggle("a11y-links", !!prefs.links);
    document.querySelectorAll("[data-a11y]").forEach((b) => {
      const k = b.dataset.a11y;
      if (k === "font-lg") b.setAttribute("aria-pressed", String(!!prefs.lg));
      if (k === "contrast") b.setAttribute("aria-pressed", String(!!prefs.contrast));
      if (k === "links") b.setAttribute("aria-pressed", String(!!prefs.links));
    });
  }
  let a11y = {};
  try { a11y = JSON.parse(localStorage.getItem(A11Y_KEY) || "{}"); } catch (_) {}
  applyA11y(a11y);

  const a11yToggle = $("a11yToggle");
  const a11yMenu = $("a11yMenu");
  if (a11yToggle && a11yMenu) {
    a11yToggle.addEventListener("click", () => {
      const open = a11yMenu.classList.toggle("open");
      a11yToggle.setAttribute("aria-expanded", String(open));
    });
    a11yMenu.addEventListener("click", (e) => {
      const btn = e.target.closest("[data-a11y]");
      if (!btn) return;
      const k = btn.dataset.a11y;
      if (k === "reset") a11y = {};
      else if (k === "font-lg") a11y.lg = !a11y.lg;
      else if (k === "contrast") a11y.contrast = !a11y.contrast;
      else if (k === "links") a11y.links = !a11y.links;
      try { localStorage.setItem(A11Y_KEY, JSON.stringify(a11y)); } catch (_) {}
      applyA11y(a11y);
    });
    document.addEventListener("click", (e) => {
      if (!e.target.closest(".a11y-wrap") && a11yMenu.classList.contains("open")) {
        a11yMenu.classList.remove("open");
        a11yToggle.setAttribute("aria-expanded", "false");
      }
    });
  }
})();
