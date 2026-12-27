/* BLEAZ Job Board — FINAL mashup, live from the CRM public jobs feed. */
(() => {
  "use strict";
  const API_URL = "https://bleaz-tracker.vercel.app/api/apply";
  const WA = "972559817733";
  const CAT_ORDER = ["מכירות", "שירות לקוחות", "בק אופיס", "כספים וביטוח", "ניהול מוקד"];
  const SALARY_STEPS = [6000, 7000, 8000, 10000, 12000];

  const state = {
    jobs: [], cats: new Set(), cities: new Set(), salary: 0,
    selectedId: null, filtered: [], open: null, drawerOpen: false, loaded: false, error: false
  };

  const $ = (id) => document.getElementById(id);
  const esc = (s) => String(s == null ? "" : s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const num = (n) => Number(n).toLocaleString("en-US");
  const ltr = (t) => "\u2066" + t + "\u2069";
  const formatSalary = (v) => { const n = Number(v); return Number.isFinite(n) && n > 0 ? num(n) + " ₪" : ""; };
  const glueShekel = (t) => String(t || "").replace(/(\d)\s+₪/g, "$1\u00A0₪");
  const snippet = (d) => glueShekel((String(d || "").split(/\n\s*\n/)[0] || "").replace(/\n+/g, " ").trim());
  const isMobile = () => window.matchMedia("(max-width: 960px)").matches;
  const countJobs = (n) => (n === 1 ? "משרה אחת" : n + " משרות");
  const foundJobs = (n) => (n === 0 ? "לא נמצאו משרות" : n === 1 ? "נמצאה משרה אחת" : "נמצאו " + n + " משרות");
  const cityTokens = (city) => String(city || "").split(",").map((s) => s.trim()).filter(Boolean);

  function showToast(msg) {
    const t = $("toast");
    t.textContent = msg;
    t.classList.add("show");
    clearTimeout(showToast._t);
    showToast._t = setTimeout(() => t.classList.remove("show"), 2600);
  }

  /* ---------- filtering ---------- */
  function matches(j, s) {
    if (s.cats.size && !s.cats.has(j.category)) return false;
    if (s.cities.size) {
      const toks = cityTokens(j.city);
      if (!toks.some((c) => s.cities.has(c))) return false;
    }
    if (s.salary && !(Number(j.salary) >= s.salary)) return false;
    return true;
  }
  const filteredOf = (s) => state.jobs.filter((j) => matches(j, s));
  const activeCount = () => state.cats.size + state.cities.size + (state.salary ? 1 : 0);

  function allCategories() {
    const set = [...new Set(state.jobs.map((j) => j.category).filter(Boolean))];
    return set.sort((a, b) => {
      const ia = CAT_ORDER.indexOf(a), ib = CAT_ORDER.indexOf(b);
      return (ia < 0 ? 99 : ia) - (ib < 0 ? 99 : ib) || a.localeCompare(b, "he");
    });
  }
  function allCities() {
    const counts = new Map();
    state.jobs.forEach((j) => cityTokens(j.city).forEach((c) => counts.set(c, (counts.get(c) || 0) + 1)));
    return [...counts.keys()].sort((a, b) => counts.get(b) - counts.get(a) || a.localeCompare(b, "he"));
  }

  /* facet counts: each facet ignores its own selection so counts stay meaningful */
  function facetCount(kind, value) {
    const s = { cats: new Set(state.cats), cities: new Set(state.cities), salary: state.salary };
    if (kind === "cat") { s.cats = new Set([value]); }
    if (kind === "city") { s.cities = new Set([value]); }
    if (kind === "salary") { s.salary = Number(value); }
    return filteredOf(s).length;
  }

  /* ---------- labels ---------- */
  function joinList(set, allLabel) {
    const a = [...set];
    if (!a.length) return allLabel;
    if (a.length <= 2) return a.join(", ");
    return a[0] + " +" + (a.length - 1);
  }
  const catLabel = () => joinList(state.cats, "כל התחומים");
  const cityLabel = () => joinList(state.cities, "כל הערים");
  const salaryLabel = () => (state.salary ? ltr(num(state.salary) + "+ ₪") : "כל שכר");

  /* ---------- popover content ---------- */
  function checkRow(kind, value, checked) {
    const c = facetCount(kind, value);
    return '<label class="pop-row' + (checked ? " on" : "") + (!c && !checked ? " zero" : "") + '">' +
      '<input type="checkbox" data-kind="' + kind + '" value="' + esc(value) + '"' + (checked ? " checked" : "") + '>' +
      '<span class="pop-box" aria-hidden="true"><svg viewBox="0 0 16 16" width="12" height="12"><path d="M3 8.5 6.5 12 13 4.5" fill="none" stroke="#fff" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg></span>' +
      '<span class="pop-label">' + esc(value) + '</span>' +
      '<span class="pop-count" aria-label="' + esc(countJobs(c)) + '">' + c + '</span>' +
    '</label>';
  }
  function popContent(kind) {
    let title = "", body = "";
    if (kind === "cat") {
      title = "תחום / תפקיד";
      body = '<div class="pop-list">' + allCategories().map((c) => checkRow("cat", c, state.cats.has(c))).join("") + "</div>";
    } else if (kind === "city") {
      title = "עיר";
      body = '<div class="pop-list pop-list-2">' + allCities().map((c) => checkRow("city", c, state.cities.has(c))).join("") + "</div>";
    } else {
      title = "שכר מינימלי";
      const tier = (v, label) => {
        const on = state.salary === v;
        const c = v ? facetCount("salary", v) : filteredOf({ cats: state.cats, cities: state.cities, salary: 0 }).length;
        return '<button type="button" class="sal-tier' + (on ? " on" : "") + '" data-salary="' + v + '" role="radio" aria-checked="' + on + '"><span>' + label + '</span><span class="pop-count">' + c + '</span></button>';
      };
      body = '<div class="sal-list" role="radiogroup" aria-label="שכר מינימלי">' + tier(0, "כל שכר") +
        SALARY_STEPS.map((s) => tier(s, ltr(num(s) + "+ ₪"))).join("") + "</div>";
    }
    const n = state.filtered.length;
    return '<div class="pop-head"><span class="pop-title">' + title + '</span><span class="pop-hint">' + (kind === "salary" ? "בחירה אחת" : "אפשר לבחור כמה") + '</span></div>' +
      body +
      '<div class="pop-foot"><button type="button" class="pop-clear" data-clear="' + kind + '">נקה</button>' +
      '<button type="button" class="pop-done" data-close-pop>' + (n ? "הצגת " + countJobs(n) : "אין משרות תואמות") + '</button></div>';
  }

  /* ---------- job rendering ---------- */
  function renderList() {
    const list = $("jobsList");
    if (!state.loaded) {
      list.innerHTML = '<div class="skel"></div><div class="skel"></div><div class="skel"></div>';
      return;
    }
    if (state.error) {
      list.innerHTML = '<div class="error-state">לא הצלחנו לטעון את המשרות כרגע. אפשר לנסות לרענן את העמוד או לפנות אלינו בוואטסאפ 055-981-7733.</div>';
      return;
    }
    if (!state.filtered.length) {
      list.innerHTML = '<div class="empty-state"><h3>לא נמצאו משרות תואמות</h3><p>נסו להסיר אחד מהסינונים.</p><button type="button" class="btn-primary" data-clear-all>נקה הכל</button></div>';
      return;
    }
    list.innerHTML = state.filtered.map((j) => {
      const sel = j.id === state.selectedId;
      const sal = formatSalary(j.salary);
      return '<button type="button" role="listitem" class="job-card' + (sel ? " selected" : "") + '" data-id="' + esc(j.id) + '" aria-pressed="' + sel + '">' +
        '<div class="card-top"><h3 class="card-title">' + esc(j.title) + '</h3>' + (sal ? '<span class="card-salary">' + esc(sal) + '</span>' : "") + '</div>' +
        '<div class="card-meta">' + esc(j.city) + ' · ' + esc(j.category) + '</div>' +
        '<p class="card-snippet">' + esc(snippet(j.description)) + '</p></button>';
    }).join("");
  }

  function waUrlFor(job) {
    return "https://wa.me/" + WA + "?text=" + encodeURIComponent("היי, ראיתי באתר BLEAZ את המשרה: " + job.title + " (" + job.city + ") ואשמח לשמוע פרטים");
  }

  function buildApplyForm(job, prefix) {
    const waUrl = waUrlFor(job);
    return '<section class="apply-card" id="' + prefix + '-apply">' +
      '<h3 class="apply-heading">הגשת מועמדות מהירה</h3>' +
      '<p class="apply-sub">ללא הרשמה · חזרה אישית מצוות הגיוס של BLEAZ</p>' +
      '<form class="apply-form" data-job-id="' + esc(job.id) + '" data-job-title="' + esc(job.title) + '" novalidate>' +
        '<input class="hp-field" type="text" name="website" tabindex="-1" autocomplete="off" aria-hidden="true">' +
        '<div class="form-grid">' +
          '<div class="field"><label for="' + prefix + '-name">שם מלא *</label>' +
            '<input id="' + prefix + '-name" name="name" type="text" required autocomplete="name" placeholder="ישראל ישראלי">' +
            '<span class="field-err" data-err="name"></span></div>' +
          '<div class="field"><label for="' + prefix + '-phone">טלפון נייד *</label>' +
            '<input id="' + prefix + '-phone" name="phone" type="tel" dir="ltr" required autocomplete="tel" placeholder="050-0000000">' +
            '<span class="field-err" data-err="phone"></span></div>' +
        '</div>' +
        '<div class="field"><label for="' + prefix + '-city">עיר מגורים *</label>' +
          '<input id="' + prefix + '-city" name="city" type="text" required placeholder="עיר מגורים">' +
          '<span class="field-err" data-err="city"></span></div>' +
        '<label class="dropzone" for="' + prefix + '-cv">' +
          '<svg width="18" height="18" aria-hidden="true"><use href="#i-upload"/></svg>' +
          '<span>צירוף קורות חיים (PDF / DOCX — אופציונלי)</span>' +
          '<input id="' + prefix + '-cv" class="sr-only" type="file" accept=".pdf,.doc,.docx,application/pdf,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document">' +
        '</label>' +
        '<div class="dropzone-file" hidden><span class="file-name"></span><button type="button" class="dropzone-remove" aria-label="הסרת קובץ">×</button></div>' +
        '<button type="submit" class="btn-primary apply-submit">שליחת מועמדות</button>' +
        '<div class="form-status" role="status" aria-live="polite"></div>' +
      '</form>' +
      '<div class="apply-wa-note">מעדיפים לדבר ישירות? <a href="' + waUrl + '" target="_blank" rel="noopener">שלחו הודעה בוואטסאפ (055-981-7733)</a></div>' +
    '</section>';
  }

  function buildDetailMarkup(job, mode) {
    const sal = formatSalary(job.salary);
    const waUrl = waUrlFor(job);
    const headerHtml = mode === "desk"
      ? '<div class="detail-header">' +
          '<div class="detail-kicker">' + esc(job.category) + '</div>' +
          '<h2 class="detail-title">' + esc(job.title) + '</h2>' +
          '<div class="detail-meta-row"><span>' + esc(job.city) + '</span>' + (sal ? '<span class="detail-salary">' + esc(sal) + '</span>' : "") + '</div>' +
          '<div class="detail-actions">' +
            '<button type="button" class="btn-primary" data-jump-apply>הגשת מועמדות מהירה</button>' +
            '<a class="btn-outline btn-wa" href="' + waUrl + '" target="_blank" rel="noopener"><svg width="17" height="17" aria-hidden="true"><use href="#i-wa"/></svg><span>וואטסאפ · 055-981-7733</span></a>' +
            '<a class="btn-outline btn-fullpage" href="/jobs/p/' + encodeURIComponent(job.id) + '/">עמוד המשרה המלא ↗</a>' +
            '<button type="button" class="btn-icon" data-share-job="' + esc(job.id) + '" aria-label="העתקת קישור למשרה"><svg width="17" height="17" aria-hidden="true"><use href="#i-share"/></svg></button>' +
          '</div></div>'
      : '<div class="detail-actions" style="margin:0 0 18px">' +
          '<a class="btn-outline btn-wa" href="' + waUrl + '" target="_blank" rel="noopener"><svg width="17" height="17" aria-hidden="true"><use href="#i-wa"/></svg><span>וואטסאפ · 055-981-7733</span></a>' +
          '<a class="btn-outline btn-fullpage" href="/jobs/p/' + encodeURIComponent(job.id) + '/">עמוד המשרה המלא ↗</a>' +
        '</div>';
    return headerHtml +
      '<div class="detail-body"><div class="desc-text">' + esc(glueShekel(job.description)) + '</div></div>' +
      buildApplyForm(job, mode);
  }

  function wireDetailInteractions(root) {
    const jumpBtn = root.querySelector("[data-jump-apply]");
    if (jumpBtn) jumpBtn.addEventListener("click", () => {
      const target = root.querySelector(".apply-card");
      if (target) {
        target.scrollIntoView({ behavior: "smooth", block: "start" });
        const input = target.querySelector('input[name="name"]');
        if (input) setTimeout(() => input.focus({ preventScroll: true }), 300);
      }
    });
    const shareBtn = root.querySelector("[data-share-job]");
    if (shareBtn) shareBtn.addEventListener("click", async () => {
      const shareUrl = window.location.origin + "/jobs/p/" + encodeURIComponent(shareBtn.dataset.shareJob) + "/";
      try { await navigator.clipboard.writeText(shareUrl); showToast("הקישור למשרה הועתק"); }
      catch (_) { showToast("אפשר להעתיק את כתובת העמוד"); }
    });

    const form = root.querySelector(".apply-form");
    if (!form) return;
    const dropzone = form.querySelector(".dropzone");
    const fileInput = form.querySelector('input[type="file"]');
    const fileChip = form.querySelector(".dropzone-file");
    const fileNameEl = form.querySelector(".file-name");
    const removeFileBtn = form.querySelector(".dropzone-remove");
    const statusBox = form.querySelector(".form-status");
    const submitBtn = form.querySelector(".apply-submit");
    let attachedFile = null;

    function setFile(f) {
      if (!f) { attachedFile = null; fileInput.value = ""; fileChip.hidden = true; dropzone.hidden = false; return; }
      const okType = /\.(pdf|docx?)$/i.test(f.name);
      if (!okType) { showToast("אפשר לצרף קובץ PDF או DOCX בלבד"); fileInput.value = ""; return; }
      if (f.size > 5 * 1024 * 1024) { showToast("הקובץ גדול מ-5MB"); fileInput.value = ""; return; }
      attachedFile = f;
      fileNameEl.textContent = f.name;
      fileChip.hidden = false;
      dropzone.hidden = true;
    }
    fileInput.addEventListener("change", () => setFile(fileInput.files[0] || null));
    removeFileBtn.addEventListener("click", () => setFile(null));
    dropzone.addEventListener("dragover", (e) => { e.preventDefault(); dropzone.classList.add("drag"); });
    dropzone.addEventListener("dragleave", () => dropzone.classList.remove("drag"));
    dropzone.addEventListener("drop", (e) => { e.preventDefault(); dropzone.classList.remove("drag"); if (e.dataTransfer.files[0]) setFile(e.dataTransfer.files[0]); });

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
      fd.append("website", honeyInput.value || "");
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

  function renderDetail() {
    const pane = $("detailPane");
    if (!state.loaded) { pane.innerHTML = '<div class="loading-state">טוען משרות...</div>'; return; }
    const job = state.filtered.find((j) => j.id === state.selectedId);
    if (!job) { pane.innerHTML = '<div class="empty-state" style="box-shadow:none"><h3>בחרו משרה מהרשימה</h3><p>פרטי המשרה המלאים וטופס ההגשה יוצגו כאן.</p></div>'; return; }
    if (pane.dataset.job === job.id && pane.dataset.mode === "desk") return;
    pane.innerHTML = buildDetailMarkup(job, "desk");
    pane.dataset.job = job.id;
    pane.dataset.mode = "desk";
    wireDetailInteractions(pane);
  }

  /* mobile drawer */
  function openMobileDrawer(job) {
    const d = $("mobileDrawer");
    $("drawerTitle").textContent = job.title;
    const sal = formatSalary(job.salary);
    $("drawerSub").innerHTML = esc(job.city) + " · " + esc(job.category) + (sal ? ' · <span class="drawer-salary">' + esc(sal) + "</span>" : "");
    $("drawerContent").innerHTML = buildDetailMarkup(job, "mob");
    wireDetailInteractions($("drawerContent"));
    d.hidden = false;
    state.drawerOpen = true;
    document.body.style.overflow = "hidden";
    d.querySelector(".drawer-body").scrollTop = 0;
  }
  function closeMobileDrawer() {
    $("mobileDrawer").hidden = true;
    state.drawerOpen = false;
    if (!state.open) document.body.style.overflow = "";
  }

  /* ---------- controls ---------- */
  function renderControls() {
    document.querySelectorAll("[data-val]").forEach((el) => {
      const k = el.dataset.val;
      el.textContent = k === "cat" ? catLabel() : k === "city" ? cityLabel() : salaryLabel();
    });
    document.querySelectorAll("[data-trigger]").forEach((t) => {
      const k = t.dataset.trigger;
      const on = k === "cat" ? state.cats.size > 0 : k === "city" ? state.cities.size > 0 : !!state.salary;
      t.classList.toggle("has-value", on);
      t.classList.toggle("is-open", state.open === k);
      t.setAttribute("aria-expanded", String(state.open === k));
    });
    const rc = $("resultsCount");
    if (rc) rc.textContent = state.loaded && !state.error ? countJobs(state.jobs.length) : "";

    const bar = $("activeBar");
    const chips = [];
    state.cats.forEach((c) => chips.push(["cat", c, c]));
    state.cities.forEach((c) => chips.push(["city", c, c]));
    if (state.salary) chips.push(["salary", String(state.salary), ltr(num(state.salary) + "+ ₪")]);
    bar.hidden = chips.length === 0;
    if (chips.length) {
      $("activeCount").textContent = foundJobs(state.filtered.length);
      $("chipsStrip").innerHTML = '<span class="chips-label">מסונן לפי:</span>' + chips.map(([k, v, l]) =>
        '<button type="button" class="chip" data-remove="' + k + '" data-value="' + esc(v) + '" aria-label="הסרת ' + esc(l) + '">' + esc(l) + '<svg width="12" height="12" aria-hidden="true"><use href="#i-x"/></svg></button>').join("");
    }
  }

  function apply() {
    state.filtered = filteredOf(state);
    if (!state.filtered.some((j) => j.id === state.selectedId)) state.selectedId = state.filtered[0] ? state.filtered[0].id : null;
    renderList();
    renderDetail();
    renderControls();
    refreshOpenPopover();
    updateSchema();
  }

  function updateSchema() {
    const graph = state.jobs.map((j) => {
      const item = {
        "@type": "JobPosting", title: j.title, description: j.description,
        datePosted: (j.updatedAt || "").slice(0, 10) || undefined,
        hiringOrganization: { "@type": "Organization", name: "BLEAZ", sameAs: "https://bleaz-jobs.co.il" },
        jobLocation: { "@type": "Place", address: { "@type": "PostalAddress", addressLocality: j.city, addressCountry: "IL" } },
        directApply: true
      };
      if (Number(j.salary) > 0) item.baseSalary = { "@type": "MonetaryAmount", currency: "ILS", value: { "@type": "QuantitativeValue", value: Number(j.salary), unitText: "MONTH" } };
      return item;
    });
    $("job-posting-ld").textContent = JSON.stringify({ "@context": "https://schema.org", "@graph": graph });
  }

  /* ---------- popover open/close ---------- */
  let closeTimer = null;
  let popPinned = false;
  const pop = () => $("filterPop");
  const sheet = () => $("filterSheet");

  function positionPop(kind) {
    const t = document.querySelector('[data-trigger="' + kind + '"]');
    const p = pop();
    if (!t || !p) return;
    const r = t.getBoundingClientRect();
    p.style.top = Math.round(r.bottom + 12) + "px";
    const w = p.offsetWidth;
    let right = window.innerWidth - r.right;
    const feed = document.querySelector(".feed-col");
    if (feed) {
      const fl = feed.getBoundingClientRect().left;
      // keep the popover off the job list: float it over the detail pane instead
      if (window.innerWidth - right > fl - 24) right = window.innerWidth - fl + 20;
    }
    right = Math.max(16, Math.min(right, window.innerWidth - w - 16));
    p.style.right = Math.round(right) + "px";
    const arrow = window.innerWidth - right - (r.left + r.width / 2) - 7;
    p.classList.toggle("no-arrow", !(arrow >= 14 && arrow <= w - 28));
    p.style.setProperty("--arrow", Math.round(arrow) + "px");
  }

  function openPop(kind) {
    clearTimeout(closeTimer);
    if (isMobile()) { openSheet(kind); return; }
    state.open = kind;
    const p = pop();
    p.innerHTML = popContent(kind);
    p.hidden = false;
    p.dataset.kind = kind;
    positionPop(kind);
    renderControls();
  }
  function refreshOpenPopover() {
    if (!state.open) return;
    if (isMobile()) {
      if (!sheet().hidden) {
        const body = $("sheetBody");
        const top = body.scrollTop;
        body.innerHTML = popContent(state.open);
        body.scrollTop = top;
      }
      return;
    }
    const p = pop();
    if (p && !p.hidden) { p.innerHTML = popContent(state.open); positionPop(state.open); }
  }
  function closePop() {
    clearTimeout(closeTimer);
    state.open = null;
    pop().hidden = true;
    if (!sheet().hidden) { sheet().hidden = true; if (!state.drawerOpen) document.body.style.overflow = ""; }
    renderControls();
  }
  function scheduleClose() {
    clearTimeout(closeTimer);
    closeTimer = setTimeout(() => { if (!popPinned) closePop(); }, 200);
  }
  function openSheet(kind) {
    state.open = kind;
    $("sheetTitle").textContent = kind === "cat" ? "תחום / תפקיד" : kind === "city" ? "עיר" : "שכר מינימלי";
    $("sheetBody").innerHTML = popContent(kind);
    sheet().hidden = false;
    document.body.style.overflow = "hidden";
    renderControls();
  }

  /* ---------- events ---------- */
  function onChange(e) {
    const inp = e.target.closest('input[type="checkbox"][data-kind]');
    if (!inp) return;
    const set = inp.dataset.kind === "cat" ? state.cats : state.cities;
    if (inp.checked) set.add(inp.value); else set.delete(inp.value);
    apply();
  }
  function clearAll() {
    state.cats.clear(); state.cities.clear(); state.salary = 0;
    apply();
  }
  function onClick(e) {
    const step = e.target.closest("[data-salary]");
    if (step) { state.salary = Number(step.dataset.salary); apply(); return; }
    const clr = e.target.closest("[data-clear]");
    if (clr) {
      const k = clr.dataset.clear;
      if (k === "cat") state.cats.clear(); else if (k === "city") state.cities.clear(); else state.salary = 0;
      apply(); return;
    }
    if (e.target.closest("[data-close-pop]")) { popPinned = false; closePop(); return; }
    if (e.target.closest("[data-clear-all]")) { clearAll(); return; }
    const rm = e.target.closest("[data-remove]");
    if (rm) {
      const k = rm.dataset.remove;
      if (k === "cat") state.cats.delete(rm.dataset.value); else if (k === "city") state.cities.delete(rm.dataset.value); else state.salary = 0;
      apply(); return;
    }
    const card = e.target.closest(".job-card");
    if (card) {
      state.selectedId = card.dataset.id;
      renderList(); renderDetail();
      if (isMobile()) {
        const job = state.jobs.find((j) => j.id === card.dataset.id);
        if (job) openMobileDrawer(job);
      }
      return;
    }
    const trig = e.target.closest("[data-trigger]");
    if (trig) {
      const k = trig.dataset.trigger;
      if (state.open === k && (popPinned || isMobile())) { popPinned = false; closePop(); }
      else { popPinned = true; openPop(k); }
      return;
    }
    if (e.target.closest("[data-search-go]")) { popPinned = false; closePop(); $("main").scrollIntoView({ behavior: "smooth", block: "start" }); return; }
    if (e.target.closest("#drawerClose") || e.target === $("mobileDrawer")) { closeMobileDrawer(); return; }
    if (e.target === sheet()) { popPinned = false; closePop(); return; }
    if (state.open && !e.target.closest("#filterPop") && !e.target.closest("#filterSheet .sheet-card")) { popPinned = false; closePop(); }
  }

  function bindHover() {
    if (!window.matchMedia("(hover: hover)").matches) return;
    document.querySelectorAll("[data-trigger]").forEach((t) => {
      t.addEventListener("mouseenter", () => { if (isMobile() || popPinned) return; openPop(t.dataset.trigger); });
      t.addEventListener("mouseleave", () => { if (!popPinned) scheduleClose(); });
    });
    pop().addEventListener("mouseenter", () => clearTimeout(closeTimer));
    pop().addEventListener("mouseleave", () => { if (!popPinned) scheduleClose(); });
  }

  function bindA11y() {
    const toggle = $("a11yToggle"), menu = $("a11yMenu");
    toggle.addEventListener("click", () => {
      const open = menu.classList.toggle("open");
      toggle.setAttribute("aria-expanded", String(open));
    });
    menu.addEventListener("click", (e) => {
      const btn = e.target.closest("[data-a11y]");
      if (!btn) return;
      const mode = btn.dataset.a11y;
      const root = document.documentElement;
      if (mode === "reset") {
        root.classList.remove("a11y-lg", "a11y-contrast", "a11y-links");
        menu.querySelectorAll("[data-a11y]").forEach((b) => b.setAttribute("aria-pressed", "false"));
        return;
      }
      const cls = mode === "font-lg" ? "a11y-lg" : mode === "contrast" ? "a11y-contrast" : "a11y-links";
      const active = root.classList.toggle(cls);
      btn.setAttribute("aria-pressed", String(active));
    });
  }

  async function loadJobs() {
    try {
      const ctrl = new AbortController();
      const timer = setTimeout(() => ctrl.abort(), 8000);
      const res = await fetch(API_URL + "?jobs=1", { signal: ctrl.signal, headers: { Accept: "application/json" } });
      clearTimeout(timer);
      if (!res.ok) throw new Error("HTTP " + res.status);
      const data = await res.json();
      const raw = Array.isArray(data) ? data : (data.jobs || []);
      state.jobs = raw.map((j) => ({
        id: String(j.id), title: String(j.title || "").trim(), city: String(j.city || "").trim(),
        category: String(j.category || "").trim(), description: String(j.description || "").trim(),
        salary: Number(j.salary) > 0 ? Number(j.salary) : null, updatedAt: j.updatedAt || ""
      })).filter((j) => j.title)
        .sort((a, b) => (Date.parse(b.updatedAt) || 0) - (Date.parse(a.updatedAt) || 0)); // newest first
      state.error = state.jobs.length === 0;
    } catch (err) {
      state.error = true;
      console.warn("jobs feed unavailable", err && err.message);
    }
    state.loaded = true;
  }

  async function init() {
    document.addEventListener("click", onClick);
    document.addEventListener("change", onChange);
    document.addEventListener("keydown", (e) => {
      if (e.key !== "Escape") return;
      if (state.drawerOpen) closeMobileDrawer();
      popPinned = false; closePop();
    });
    window.addEventListener("resize", () => { if (state.open && !isMobile()) positionPop(state.open); });
    bindHover();
    bindA11y();
    renderList(); renderDetail();

    await loadJobs();
    const params = new URLSearchParams(location.search);
    (params.get("cities") || "").split(",").map((s) => s.trim()).filter(Boolean).forEach((c) => state.cities.add(c));
    (params.get("cats") || "").split(",").map((s) => s.trim()).filter(Boolean).forEach((c) => state.cats.add(c));
    if (params.get("salary")) state.salary = Number(params.get("salary")) || 0;
    const urlJob = params.get("job");
    if (urlJob && state.jobs.some((j) => j.id === urlJob)) state.selectedId = urlJob;
    apply();
    const open = params.get("open");
    if (open) { popPinned = true; openPop(open); }
    if (params.get("drawer") && isMobile() && state.filtered[0]) openMobileDrawer(state.filtered[0]);
    document.documentElement.dataset.ready = "1";
  }
  init();
})();
