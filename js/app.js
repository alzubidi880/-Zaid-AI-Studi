// روائع زيد الزبيدي — لوحة إدارة القناة
const STORE_KEY = "rawaea-zaid-v1";

const SURAH_STATUS = {
  none:      { label: "غير مسجلة", cls: "st-none" },
  recorded:  { label: "مسجلة",     cls: "st-rec" },
  edited:    { label: "جاهزة/مرفوعة", cls: "st-edit" },
  scheduled: { label: "مجدولة",    cls: "st-sched" },
  published: { label: "منشورة",    cls: "st-pub" }
};
const SHORT_STATUS = {
  planned:   { label: "مخطط",  cls: "st-none" },
  recorded:  { label: "مسجل",  cls: "st-rec" },
  scheduled: { label: "مجدول", cls: "st-sched" },
  published: { label: "منشور", cls: "st-pub" }
};

const DEFAULT_SETTINGS = {
  channelName: "روائع زيد الزبيدي",
  reciter: "زيد الزبيدي",
  reciterLatin: "Zaid Alzubaidi",
  titleName: "Masterpieces of Recitation",
  newChannelUrl: "https://youtube.com/@z_alzubidi2026",
  mainChannelUrl: "",
  instagramUrl: "",
  tiktokUrl: "",
  extraHashtags: "",
  descriptionFooter: "© جميع الحقوق محفوظة لقناة روائع زيد الزبيدي — يُسمح بالمشاركة مع ذكر المصدر.",
  clientId: "946068039348-t4fol8mqoqv91uhlnuro6sv4c7cq6uio.apps.googleusercontent.com",
  categoryId: "22",
  defaultTime: "20:00",
  photo: "",
  banner: ""
};

let state = load();
let view = "dashboard";
let surahFilter = "all", surahSearch = "", shortFilter = "all";
let calMonth = (() => { const d = new Date(); return new Date(d.getFullYear(), d.getMonth(), 1); })();

function load() {
  let s = {};
  try { s = JSON.parse(localStorage.getItem(STORE_KEY)) || {}; } catch {}
  s.settings = { ...DEFAULT_SETTINGS, ...(s.settings || {}) };
  if (!s.settings.newChannelUrl) s.settings.newChannelUrl = DEFAULT_SETTINGS.newChannelUrl;
  if (!s.settings.clientId) s.settings.clientId = DEFAULT_SETTINGS.clientId;
  s.surahs = s.surahs || {};
  SURAHS.forEach(x => { s.surahs[x.n] = { status: "none", date: "", videoId: "", titleOverride: "", descOverride: "", notes: "", shorts: [], ...(s.surahs[x.n] || {}) }; });
  s.lives = s.lives || [];
  return s;
}
function save() {
  try { localStorage.setItem(STORE_KEY, JSON.stringify(state)); }
  catch { toast("مساحة التخزين ممتلئة — احذف بعض معاينات الصور المصغرة", "err"); }
}

const $ = (sel, root = document) => root.querySelector(sel);
const esc = t => String(t ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const uid = () => Math.random().toString(36).slice(2, 10);
const fmtDate = d => d ? new Date(d).toLocaleString("ar", { weekday: "short", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }) : "—";
const ymd = d => { const x = new Date(d); return `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, "0")}-${String(x.getDate()).padStart(2, "0")}`; };

function toast(msg, type = "") {
  const t = document.createElement("div");
  t.className = "toast " + type; t.textContent = msg;
  $("#toasts").appendChild(t);
  setTimeout(() => t.remove(), 4200);
}
async function copy(text, what = "النص") {
  try { await navigator.clipboard.writeText(text); toast("تم نسخ " + what + " ✓", "ok"); }
  catch { toast("تعذّر النسخ", "err"); }
}

// ---------- الإحصاءات ----------
function stats() {
  const list = SURAHS.map(s => state.surahs[s.n]);
  const shorts = list.flatMap(x => x.shorts);
  const now = new Date();
  return {
    recorded: list.filter(x => x.status !== "none").length,
    unrecorded: list.filter(x => x.status === "none").length,
    scheduled: list.filter(x => x.status === "scheduled").length,
    published: list.filter(x => x.status === "published").length,
    shortsPub: shorts.filter(x => x.status === "published").length,
    shortsUnpub: shorts.filter(x => x.status !== "published").length,
    shortsRec: shorts.filter(x => x.status !== "planned").length,
    livesUpcoming: state.lives.filter(l => l.status !== "done" && new Date(l.date) > now).length
  };
}

function allEvents() {
  const ev = [];
  SURAHS.forEach(s => {
    const d = state.surahs[s.n];
    if (d.date) ev.push({ date: d.date, kind: "surah", n: s.n, label: `${s.icon} سورة ${s.name}`, status: d.status });
    d.shorts.forEach(sh => sh.date && ev.push({ date: sh.date, kind: "short", n: s.n, id: sh.id, label: `📱 شورت: ${s.name}${sh.from ? ` ${sh.from}–${sh.to}` : ""}`, status: sh.status }));
  });
  state.lives.forEach(l => l.date && ev.push({ date: l.date, kind: "live", id: l.id, label: `🔴 ${l.title}`, status: l.status }));
  return ev.sort((a, b) => new Date(a.date) - new Date(b.date));
}

// ---------- العرض ----------
function render() {
  document.querySelectorAll(".nav button").forEach(b => b.classList.toggle("active", b.dataset.view === view));
  const act = document.querySelector(".nav .active"), nv = act?.parentElement;
  if (act && nv.scrollWidth > nv.clientWidth) { const a = act.getBoundingClientRect(), r = nv.getBoundingClientRect(); if (a.left < r.left || a.right > r.right) nv.scrollLeft += a.left < r.left ? a.left - r.left - 8 : a.right - r.right + 8; }
  $("#ytState").innerHTML = YT.connected() ? `<span class="dot on"></span> متصل بيوتيوب` : `<span class="dot"></span> غير متصل`;
  const fn = { dashboard: renderDashboard, surahs: renderSurahs, shorts: renderShorts, lives: renderLives, calendar: renderCalendar, designs: renderDesigns, analysis: renderAnalysis, settings: renderSettings }[view];
  $("#main").innerHTML = fn();
  bindView();
}

function kpi(label, value, sub, cls = "") {
  return `<div class="kpi ${cls}"><div class="kpi-v">${value}</div><div class="kpi-l">${label}</div>${sub ? `<div class="kpi-s">${sub}</div>` : ""}</div>`;
}

function renderDashboard() {
  const st = stats();
  const pct = Math.round(st.published / 114 * 100);
  const recPct = Math.round(st.recorded / 114 * 100);
  const upcoming = allEvents().filter(e => new Date(e.date) >= new Date(new Date().toDateString())).slice(0, 8);
  const nextToRecord = SURAHS.filter(s => state.surahs[s.n].status === "none" && s.n > 1).slice(0, 5);
  return `
  <section class="hero">
    <div>
      <h1>${esc(state.settings.channelName)}</h1>
      <p class="muted">ختمة كاملة من سورة البقرة إلى سورة الناس — أين وصلت اليوم؟</p>
    </div>
    <div class="ring" style="--p:${pct}"><span>${pct}%</span><small>منشور</small></div>
  </section>
  <div class="bar-wrap"><div class="bar-label">التسجيل: ${st.recorded} / 114</div><div class="bar"><i style="width:${recPct}%"></i></div></div>
  <div class="bar-wrap"><div class="bar-label">النشر: ${st.published} / 114</div><div class="bar gold"><i style="width:${pct}%"></i></div></div>
  <div class="kpis">
    ${kpi("سور مسجلة", st.recorded, "", "k-rec")}
    ${kpi("سور غير مسجلة", st.unrecorded, "", "k-none")}
    ${kpi("سور مجدولة", st.scheduled, "", "k-sched")}
    ${kpi("سور منشورة", st.published, "", "k-pub")}
    ${kpi("شورتات منشورة", st.shortsPub, "", "k-pub")}
    ${kpi("شورتات غير منشورة", st.shortsUnpub, `منها ${st.shortsRec} مسجلة`, "k-none")}
    ${kpi("بثوث قادمة", st.livesUpcoming, "", "k-live")}
  </div>
  <div class="cols">
    <div class="card">
      <h3>📅 القادم في الجدول</h3>
      ${upcoming.length ? `<ul class="list">${upcoming.map(e => `<li data-open="${e.kind}:${e.n || ""}:${e.id || ""}"><span>${esc(e.label)}</span><span class="muted">${fmtDate(e.date)}</span></li>`).join("")}</ul>` : `<p class="muted">لا يوجد شيء مجدول بعد. استخدم «الجدول» لتوليد خطة نشر تلقائية.</p>`}
    </div>
    <div class="card">
      <h3>🎙️ التالي للتسجيل</h3>
      ${nextToRecord.length ? `<ul class="list">${nextToRecord.map(s => `<li data-open="surah:${s.n}:"><span>${s.icon} سورة ${s.name}</span><span class="muted">${s.ayahs} آية</span></li>`).join("")}</ul>` : `<p class="muted">ما شاء الله، كل السور مسجلة 🤍</p>`}
    </div>
  </div>`;
}

function renderSurahs() {
  const chips = [["all", "الكل"], ...Object.entries(SURAH_STATUS).map(([k, v]) => [k, v.label])];
  const q = normalizeAr(surahSearch.trim());
  const list = SURAHS.filter(s => (surahFilter === "all" || state.surahs[s.n].status === surahFilter) && (!q || normalizeAr(s.name).includes(q) || String(s.n) === q));
  return `
  <div class="toolbar">
    <div class="chips">${chips.map(([k, l]) => `<button class="chip ${surahFilter === k ? "on" : ""}" data-sf="${k}">${l} <b>${k === "all" ? 114 : SURAHS.filter(s => state.surahs[s.n].status === k).length}</b></button>`).join("")}</div>
    <input id="sq" class="search" placeholder="ابحث باسم السورة أو رقمها…" value="${esc(surahSearch)}">
  </div>
  <div class="grid">
    ${list.map(s => { const d = state.surahs[s.n]; const st = SURAH_STATUS[d.status];
      const sp = d.shorts.filter(x => x.status === "published").length;
      return `<button class="scard" data-open="surah:${s.n}:">
        <div class="scard-top"><span class="an-n">${s.n}</span><span class="badge ${st.cls}">${st.label}</span></div>
        <div class="sname">${s.icon} ${s.name}</div>
        <div class="muted small">${s.type} · ${s.ayahs} آية · الجزء ${s.juz}</div>
        <div class="small scard-foot"><span>📱 ${sp}/${d.shorts.length} شورت</span>${d.date ? `<span>📅 ${fmtDate(d.date)}</span>` : ""}</div>
      </button>`; }).join("") || `<p class="muted">لا نتائج.</p>`}
  </div>`;
}

function renderShorts() {
  const rows = SURAHS.flatMap(s => state.surahs[s.n].shorts.map(sh => ({ s, sh })))
    .filter(({ sh }) => shortFilter === "all" || (shortFilter === "published" ? sh.status === "published" : sh.status !== "published"));
  const st = stats();
  return `
  <div class="kpis">${kpi("شورتات منشورة", st.shortsPub, "", "k-pub")}${kpi("شورتات غير منشورة", st.shortsUnpub, `منها ${st.shortsRec} مسجلة`, "k-none")}${kpi("الإجمالي", st.shortsPub + st.shortsUnpub)}</div>
  <div class="toolbar">
    <div class="chips">
      <button class="chip ${shortFilter === "all" ? "on" : ""}" data-shf="all">الكل</button>
      <button class="chip ${shortFilter === "published" ? "on" : ""}" data-shf="published">منشورة</button>
      <button class="chip ${shortFilter === "unpublished" ? "on" : ""}" data-shf="unpublished">غير منشورة</button>
    </div>
    <div class="row">
      <select id="newShortSurah">${SURAHS.map(s => `<option value="${s.n}">${s.n}. ${s.name}</option>`).join("")}</select>
      <button class="btn" id="addShortGlobal">＋ شورت جديد</button>
    </div>
  </div>
  <div class="table">
    <div class="tr th"><span>السورة</span><span>الآيات</span><span>الحالة</span><span>الموعد</span><span></span></div>
    ${rows.map(({ s, sh }) => `<div class="tr">
      <span>${s.icon} ${s.name}</span><span>${sh.from ? `${sh.from}–${sh.to}` : "—"}</span>
      <span><span class="badge ${SHORT_STATUS[sh.status].cls}">${SHORT_STATUS[sh.status].label}</span></span>
      <span class="muted">${fmtDate(sh.date)}</span>
      <span><button class="btn ghost sm" data-open="short:${s.n}:${sh.id}">فتح</button></span>
    </div>`).join("") || `<p class="muted pad">لا توجد شورتات بعد. أضف شورتًا من هنا أو من صفحة أي سورة.</p>`}
  </div>`;
}

function renderLives() {
  const lives = [...state.lives].sort((a, b) => new Date(a.date) - new Date(b.date));
  return `
  <div class="card">
    <h3>🔴 جدولة بث مباشر جديد</h3>
    <div class="form">
      <label>عنوان البث<input id="lvTitle" value="🔴 بث مباشر | تلاوات خاشعة بصوت ${esc(state.settings.reciter)} 🤍"></label>
      <label>الموعد<input id="lvDate" type="datetime-local"></label>
      <label>السور (اختياري)<input id="lvSurahs" placeholder="مثال: الملك، يس، الواقعة"></label>
      <label>الخصوصية<select id="lvPrivacy"><option value="public">عام</option><option value="unlisted">غير مدرج</option><option value="private">خاص</option></select></label>
    </div>
    <div class="row"><button class="btn" id="lvAdd">حفظ في الخطة</button><button class="btn gold" id="lvAddYT">حفظ + جدولة على يوتيوب</button></div>
  </div>
  <div class="table">
    <div class="tr th"><span>البث</span><span>الموعد</span><span>الحالة</span><span>يوتيوب</span><span></span></div>
    ${lives.map(l => `<div class="tr">
      <span>${esc(l.title)}${l.surahs ? `<div class="muted small">${esc(l.surahs)}</div>` : ""}</span>
      <span class="muted">${fmtDate(l.date)}</span>
      <span><select data-lvstatus="${l.id}"><option value="planned" ${l.status === "planned" ? "selected" : ""}>مخطط</option><option value="scheduled" ${l.status === "scheduled" ? "selected" : ""}>مجدول</option><option value="done" ${l.status === "done" ? "selected" : ""}>تم</option></select></span>
      <span>${l.broadcastId ? `<a target="_blank" href="https://youtube.com/watch?v=${esc(l.broadcastId)}">فتح ↗</a>` : `<button class="btn ghost sm" data-lvyt="${l.id}">جدولة</button>`}</span>
      <span><button class="btn ghost sm" data-lvcopy="${l.id}">نسخ الوصف</button> <button class="btn ghost sm danger" data-lvdel="${l.id}">حذف</button></span>
    </div>`).join("") || `<p class="muted pad">لا توجد بثوث مخططة.</p>`}
  </div>`;
}

function renderCalendar() {
  const y = calMonth.getFullYear(), m = calMonth.getMonth();
  const first = new Date(y, m, 1), days = new Date(y, m + 1, 0).getDate();
  const offset = (first.getDay() + 1) % 7; // الأسبوع يبدأ السبت
  const byDay = {};
  allEvents().forEach(e => { const k = ymd(e.date); (byDay[k] = byDay[k] || []).push(e); });
  const cells = [];
  for (let i = 0; i < offset; i++) cells.push(`<div class="cell empty"></div>`);
  for (let d = 1; d <= days; d++) {
    const k = ymd(new Date(y, m, d)), today = k === ymd(new Date());
    cells.push(`<div class="cell ${today ? "today" : ""}"><div class="dnum">${d}</div>${(byDay[k] || []).map(e => `<div class="ev ev-${e.kind} ${e.status === "published" || e.status === "done" ? "done" : ""}" data-open="${e.kind}:${e.n || ""}:${e.id || ""}">${esc(e.label)}</div>`).join("")}</div>`);
  }
  const tomorrow = ymd(new Date(Date.now() + 864e5));
  return `
  <div class="card">
    <h3>⚙️ توليد خطة نشر تلقائية</h3>
    <p class="muted small">يوزّع السور غير المنشورة وغير المجدولة على مواعيد منتظمة بالترتيب الذي تختاره. لن يغيّر أي سورة لها موعد مسبقًا.</p>
    <div class="form">
      <label>تاريخ البداية<input id="plStart" type="date" value="${tomorrow}"></label>
      <label>الوقت<input id="plTime" type="time" value="${state.settings.defaultTime}"></label>
      <label>سورة كل<select id="plEvery"><option value="1">يوم</option><option value="2">يومين</option><option value="3">3 أيام</option><option value="7">أسبوع</option></select></label>
      <label>الترتيب<select id="plOrder"><option value="mushaf">من البقرة إلى الناس</option><option value="reverse">من الناس إلى البقرة</option></select></label>
      <label>عدد السور<input id="plCount" type="number" min="1" max="114" value="30"></label>
      <label>تضمين الفاتحة<select id="plFatiha"><option value="0">لا (نبدأ بالبقرة)</option><option value="1">نعم</option></select></label>
    </div>
    <div class="row"><button class="btn gold" id="plGen">توليد الخطة</button><button class="btn ghost danger" id="plClear">مسح المواعيد غير المنشورة</button></div>
  </div>
  <div class="cal-head">
    <button class="btn ghost" id="calPrev">→</button>
    <h3>${calMonth.toLocaleDateString("ar", { month: "long", year: "numeric" })}</h3>
    <button class="btn ghost" id="calNext">←</button>
  </div>
  <div class="cal">
    ${["السبت", "الأحد", "الإثنين", "الثلاثاء", "الأربعاء", "الخميس", "الجمعة"].map(d => `<div class="cell head">${d}</div>`).join("")}
    ${cells.join("")}
  </div>
  <div class="legend"><span class="ev ev-surah">سورة</span><span class="ev ev-short">شورت</span><span class="ev ev-live">بث</span></div>`;
}

function renderSettings() {
  const s = state.settings;
  const field = (k, label, ph = "", type = "text") => `<label>${label}<input data-set="${k}" type="${type}" value="${esc(s[k])}" placeholder="${esc(ph)}"></label>`;
  const origin = location.origin.startsWith("http") ? location.origin : "(افتح الموقع من رابط http/https)";
  return `
  <div class="card">
    <h3>🎙️ بيانات القناة</h3>
    <div class="form">
      ${field("channelName", "اسم القناة الجديدة")}
      ${field("reciter", "اسم القارئ")}
      ${field("reciterLatin", "الاسم بالإنجليزية")}
      ${field("titleName", "الاسم في العناوين")}
      ${field("newChannelUrl", "رابط القناة الجديدة", "https://youtube.com/@...")}
      ${field("mainChannelUrl", "رابط القناة الرئيسية", "https://youtube.com/@...")}
      ${field("instagramUrl", "إنستغرام", "https://instagram.com/...")}
      ${field("tiktokUrl", "تيك توك", "https://tiktok.com/@...")}
      ${field("extraHashtags", "هاشتاجات إضافية", "#تلاوات #راحة_نفسية")}
      ${field("defaultTime", "وقت النشر الافتراضي", "", "time")}
      <label>تصنيف يوتيوب<select data-set="categoryId">${[["22", "أشخاص ومدونات"], ["27", "تعليم"], ["29", "منظمات غير ربحية"], ["10", "موسيقى"]].map(([v, l]) => `<option value="${v}" ${s.categoryId === v ? "selected" : ""}>${l}</option>`).join("")}</select></label>
    </div>
    <label class="full">تذييل الوصف<textarea data-set="descriptionFooter" rows="2">${esc(s.descriptionFooter)}</textarea></label>
  </div>
  <div class="card">
    <h3>▶️ ربط قناة يوتيوب</h3>
    <div class="form">${field("clientId", "OAuth Client ID", "xxxxx.apps.googleusercontent.com")}</div>
    <div class="row">
      ${YT.connected() ? `<button class="btn" id="ytSync">🔄 مزامنة الفيديوهات من القناة</button><button class="btn ghost" id="ytOff">قطع الاتصال</button>` : `<button class="btn gold" id="ytOn">ربط القناة</button>`}
    </div>
    <div id="ytInfo" class="muted small"></div>
    <details class="guide">
      <summary>طريقة الحصول على Client ID (مرة واحدة، 10 دقائق)</summary>
      <ol>
        <li>افتح <a href="https://console.cloud.google.com/" target="_blank">Google Cloud Console</a> وأنشئ مشروعًا جديدًا باسم «روائع زيد الزبيدي».</li>
        <li>من «APIs & Services ← Library» فعّل <b>YouTube Data API v3</b>.</li>
        <li>من «OAuth consent screen» اختر External، واملأ الاسم والبريد، وأضف بريد حساب القناة في <b>Test users</b>.</li>
        <li>من «Credentials ← Create credentials ← OAuth client ID» اختر <b>Web application</b>.</li>
        <li>في «Authorized JavaScript origins» أضف عنوان الموقع هذا بالضبط: <code>${esc(origin)}</code></li>
        <li>انسخ الـ Client ID والصقه في الحقل أعلاه، ثم اضغط «ربط القناة» واختر حساب قناة «${esc(s.channelName)}».</li>
      </ol>
      <p><b>ملاحظة مهمة:</b> مشاريع Google غير الموثّقة تجعل الفيديوهات المرفوعة <i>عبر الـ API</i> خاصة فقط. لذلك الطريقة المضمونة: ارفع الفيديو من YouTube Studio كـ«خاص»، ثم الصق رابطه في صفحة السورة هنا واضغط «تطبيق البيانات + الجدولة» — سيُكتب العنوان والوصف والوسوم ويُجدول النشر تلقائيًا. (لرفع مباشر عام من الموقع اطلب توثيق المشروع من Google.)</p>
    </details>
  </div>
  <div class="card">
    <h3>🖼️ هوية القناة (للمعاينة)</h3>
    <p class="muted small">ارفع شعار القناة والبانر من تصميمك ليظهرا في تبويب «التصاميم».</p>
    <div class="row">
      ${s.photo ? `<img class="pv-photo" src="${s.photo}" alt="">` : ""}
      <label class="btn">${s.photo ? "تغيير الشعار" : "إضافة الشعار"}<input type="file" id="photoIn" accept="image/*" hidden></label>
      ${s.photo ? `<button class="btn ghost danger" id="photoDel">إزالة</button>` : ""}
    </div>
    <div class="row" style="margin-top:10px">
      ${s.banner ? `<img class="pv-banner" src="${s.banner}" alt="">` : ""}
      <label class="btn">${s.banner ? "تغيير البانر" : "إضافة البانر"}<input type="file" id="bannerIn" accept="image/*" hidden></label>
      ${s.banner ? `<button class="btn ghost danger" id="bannerDel">إزالة</button>` : ""}
    </div>
  </div>
  <div class="card">
    <h3>💾 النسخ الاحتياطي</h3>
    <p class="muted small">البيانات محفوظة في هذا المتصفح. خذ نسخة احتياطية دوريًا، وانقلها لجهاز آخر بالاستيراد.</p>
    <div class="row">
      <button class="btn" id="bkExport">تصدير نسخة احتياطية</button>
      <label class="btn ghost">استيراد نسخة<input type="file" id="bkImport" accept=".json" hidden></label>
      <button class="btn ghost" id="csvExport">تصدير العناوين والأوصاف CSV</button>
    </div>
  </div>`;
}

// ---------- تحليل قناة ----------
const AN_KEY = "rawaea-analysis-v1";
let analysis = (() => { try { return JSON.parse(localStorage.getItem(AN_KEY) || "null"); } catch { return null; } })();
const nf = n => Number(n || 0).toLocaleString("en-US");
const nfc = n => Number(n || 0).toLocaleString("en-US", { notation: "compact", maximumFractionDigits: 1 });
const median = a => { if (!a.length) return 0; const b = [...a].sort((x, y) => x - y), m = b.length >> 1; return b.length % 2 ? b[m] : Math.round((b[m - 1] + b[m]) / 2); };
const sum = a => a.reduce((x, y) => x + y, 0);
const fmtDur = s => s >= 3600 ? `${Math.floor(s / 3600)}:${String(Math.floor(s % 3600 / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}` : `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;

async function runAnalysis(handle) {
  const prog = t => { const el = $("#anProg"); if (el) el.textContent = t; };
  prog("جارٍ البحث عن القناة…");
  const ch = await YT.channelByHandle(handle);
  const vids = await YT.publicVideos(ch.contentDetails.relatedPlaylists.uploads, prog);
  analysis = {
    at: new Date().toISOString(), handle,
    ch: { id: ch.id, title: ch.snippet.title, created: ch.snippet.publishedAt, subs: +ch.statistics.subscriberCount || 0, hidden: ch.statistics.hiddenSubscriberCount, views: +ch.statistics.viewCount || 0, count: +ch.statistics.videoCount || 0 },
    rows: vids.map(v => ({ id: v.id, t: v.snippet.title, d: v.snippet.publishedAt, s: isoDurationSec(v.contentDetails.duration), v: +v.statistics.viewCount || 0, l: +v.statistics.likeCount || 0, c: +v.statistics.commentCount || 0, live: v.snippet.liveBroadcastContent !== "none" || !!v.liveStreamingDetails }))
  };
  try { localStorage.setItem(AN_KEY, JSON.stringify(analysis)); } catch {}
  prog("");
}

function analysisStats(A) {
  const rows = A.rows.filter(r => r.s > 0);
  const shorts = rows.filter(r => r.s <= 180), longs = rows.filter(r => r.s > 180);
  const now = Date.now(), day = 864e5;
  const last = rows.reduce((m, r) => r.d > m ? r.d : m, "");
  const grp = (list, keyFn) => { const g = {}; list.forEach(r => (g[keyFn(r)] ||= []).push(r)); return g; };
  const years = Object.entries(grp(rows, r => r.d.slice(0, 4))).sort((a, b) => b[0].localeCompare(a[0]))
    .map(([y, l]) => ({ y, n: l.length, sh: l.filter(r => r.s <= 180).length, views: sum(l.map(r => r.v)), med: median(l.map(r => r.v)) }));
  const buckets = [["أقل من 5 د", 0, 300], ["5–15 د", 300, 900], ["15–30 د", 900, 1800], ["30–60 د", 1800, 3600], ["أكثر من ساعة", 3600, 1e9]]
    .map(([k, a, b]) => { const l = longs.filter(r => r.s > a && r.s <= b); return { k, n: l.length, med: median(l.map(r => r.v)) }; }).filter(b => b.n);
  const sur = {};
  rows.forEach(r => { const n = matchSurah(r.t); if (n) { (sur[n] ||= { n, cnt: 0, views: 0, sh: 0 }); sur[n].cnt++; sur[n].views += r.v; if (r.s <= 180) sur[n].sh++; } });
  const surahs = Object.values(sur).sort((a, b) => b.views - a.views);
  const eng = rows.filter(r => r.v >= 1000).map(r => ({ ...r, e: (r.l + r.c) / r.v })).sort((a, b) => b.e - a.e);
  // «حيّة»: معدل المشاهدات اليومي منذ النشر
  const vel = rows.filter(r => now - new Date(r.d) > 30 * day).map(r => ({ ...r, pd: r.v / ((now - new Date(r.d)) / day) })).sort((a, b) => b.pd - a.pd);
  const wd = ["الأحد", "الإثنين", "الثلاثاء", "الأربعاء", "الخميس", "الجمعة", "السبت"];
  const days = Object.entries(grp(rows, r => new Date(r.d).getDay())).map(([k, l]) => ({ k: wd[k], n: l.length, med: median(l.map(r => r.v)) })).sort((a, b) => b.med - a.med);
  return { rows, shorts, longs, last, daysSince: last ? Math.floor((now - new Date(last)) / day) : null, years, buckets, surahs, eng, vel, days,
    top: [...rows].sort((a, b) => b.v - a.v),
    shTop: [...shorts].sort((a, b) => b.v - a.v), lgTop: [...longs].sort((a, b) => b.v - a.v) };
}

function vidRow(r, extra = "") {
  return `<tr><td><a href="https://youtu.be/${esc(r.id)}" target="_blank"><img loading="lazy" src="https://i.ytimg.com/vi/${esc(r.id)}/mqdefault.jpg" alt=""></a></td>
    <td><a href="https://youtu.be/${esc(r.id)}" target="_blank">${esc(r.t)}</a><div class="muted small">${r.s <= 180 ? "شورت" : "فيديو"} · ${fmtDur(r.s)} · ${fmtDate(r.d)}</div></td>
    <td class="an-n">${nf(r.v)}</td>${extra}</tr>`;
}

let anTab = "top";
function renderAnalysis() {
  const def = analysis?.handle || "@z_alzubidi";
  const head = `
  <div class="card">
    <h3>🔎 تحليل قناة يوتيوب</h3>
    <p class="muted small">يقرأ البيانات العامة لأي قناة (المشاهدات، الإعجابات، التعليقات، المدة، التاريخ) عبر اتصالك بيوتيوب. لا يعدّل أي شيء في القناة.</p>
    <div class="row"><input id="anHandle" value="${esc(def)}" dir="ltr" style="max-width:280px"><button class="btn gold" id="anRun">${analysis ? "إعادة التحليل" : "حلّل القناة"}</button>${analysis ? `<button class="btn ghost" id="anCsv">تنزيل البيانات CSV</button>` : ""}<span class="muted small" id="anProg"></span></div>
  </div>`;
  if (!analysis) return head;
  const A = analysis, S = analysisStats(A);
  const shV = sum(S.shorts.map(r => r.v)), lgV = sum(S.longs.map(r => r.v));
  const tabs = [["top", "الأعلى مشاهدة"], ["long", "أفضل الفيديوهات"], ["short", "أفضل الشورتس"], ["alive", "ما زالت حيّة"], ["eng", "الأعلى تفاعلًا"], ["surahs", "السور"], ["time", "الزمن والتوقيت"]];
  const list = { top: S.top, long: S.lgTop, short: S.shTop, alive: S.vel, eng: S.eng }[anTab];
  const extraH = anTab === "alive" ? "<th>مشاهدة/يوم</th>" : anTab === "eng" ? "<th>التفاعل</th>" : "<th>إعجاب</th>";
  const extra = r => anTab === "alive" ? `<td class="an-n">${nf(Math.round(r.pd))}</td>` : anTab === "eng" ? `<td class="an-n">${(r.e * 100).toFixed(1)}%</td>` : `<td class="an-n">${nf(r.l)}</td>`;
  let body = "";
  if (list) body = `<div class="tbl-wrap"><table class="an-tbl"><tr><th></th><th>العنوان</th><th>المشاهدات</th>${extraH}</tr>${list.slice(0, 25).map(r => vidRow(r, extra(r))).join("")}</table></div>`;
  else if (anTab === "surahs") body = S.surahs.length ? `<div class="tbl-wrap"><table class="an-tbl"><tr><th>السورة</th><th>المقاطع</th><th>منها شورتس</th><th>مجموع المشاهدات</th><th>متوسط المقطع</th></tr>${S.surahs.map(x => `<tr><td>${SURAHS[x.n - 1].icon} ${SURAHS[x.n - 1].name}</td><td class="an-n">${x.cnt}</td><td class="an-n">${x.sh}</td><td class="an-n">${nf(x.views)}</td><td class="an-n">${nf(Math.round(x.views / x.cnt))}</td></tr>`).join("")}</table></div>` : `<p class="muted">لم تُذكر أسماء سور في العناوين.</p>`;
  else body = `<div class="grid2">
    <div><b>حسب سنة النشر</b><div class="tbl-wrap"><table class="an-tbl"><tr><th>السنة</th><th>المنشور</th><th>شورتس</th><th>المشاهدات</th><th>الوسيط</th></tr>${S.years.map(y => `<tr><td>${y.y}</td><td class="an-n">${y.n}</td><td class="an-n">${y.sh}</td><td class="an-n">${nf(y.views)}</td><td class="an-n">${nf(y.med)}</td></tr>`).join("")}</table></div></div>
    <div><b>طول الفيديو (غير الشورتس)</b><div class="tbl-wrap"><table class="an-tbl"><tr><th>المدة</th><th>العدد</th><th>وسيط المشاهدات</th></tr>${S.buckets.map(b => `<tr><td>${b.k}</td><td class="an-n">${b.n}</td><td class="an-n">${nf(b.med)}</td></tr>`).join("")}</table></div>
    <b style="display:block;margin-top:16px">يوم النشر</b><div class="tbl-wrap"><table class="an-tbl"><tr><th>اليوم</th><th>المنشور</th><th>وسيط المشاهدات</th></tr>${S.days.map(b => `<tr><td>${b.k}</td><td class="an-n">${b.n}</td><td class="an-n">${nf(b.med)}</td></tr>`).join("")}</table></div></div>
  </div>`;
  return head + `
  <div class="kpis">
    ${kpi("المشتركون", A.ch.hidden ? "مخفي" : nfc(A.ch.subs), "")}
    ${kpi("إجمالي المشاهدات", nfc(A.ch.views), nf(A.ch.views))}
    ${kpi("الفيديوهات", nf(S.longs.length), "وسيط " + nf(median(S.longs.map(r => r.v))))}
    ${kpi("الشورتس", nf(S.shorts.length), "وسيط " + nf(median(S.shorts.map(r => r.v))))}
    ${kpi("منذ آخر نشر", S.daysSince === null ? "—" : `${nf(S.daysSince)} يوم`, S.last ? fmtDate(S.last) : "")}
  </div>
  <p class="muted small">${esc(A.ch.title)} · حُلّلت في ${fmtDate(A.at)} · حصة المشاهدات: الفيديوهات ${lgV + shV ? Math.round(lgV / (lgV + shV) * 100) : 0}% والشورتس ${lgV + shV ? Math.round(shV / (lgV + shV) * 100) : 0}% · الشورت هنا = 3 دقائق أو أقل.</p>
  <div class="chips">${tabs.map(([k, v]) => `<button class="chip ${anTab === k ? "on" : ""}" data-antab="${k}">${v}</button>`).join("")}</div>
  <div class="card">${body}</div>`;
}

function exportAnalysisCSV() {
  const q = v => `"${String(v).replace(/"/g, '""')}"`;
  const lines = [["id", "title", "published", "seconds", "type", "views", "likes", "comments", "surah"].join(",")]
    .concat(analysis.rows.map(r => [r.id, q(r.t), r.d, r.s, r.s <= 180 ? "short" : "video", r.v, r.l, r.c, matchSurah(r.t) || ""].join(",")));
  const blob = new Blob(["\ufeff" + lines.join("\n")], { type: "text/csv" });
  const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = `channel-${analysis.handle.replace(/\W/g, "")}.csv`; a.click();
}

// ---------- التصاميم ----------
let designsShown = 24;
const thumbSrc = d => d.thumb || (d.videoId ? `https://i.ytimg.com/vi/${encodeURIComponent(d.videoId)}/mqdefault.jpg` : "");
function renderDesigns() {
  const set = state.settings;
  const handle = (set.newChannelUrl.match(/@[\w.-]+/) || [""])[0];
  const done = SURAHS.filter(s => state.surahs[s.n].designDone).length;
  const list = SURAHS.slice(0, designsShown);
  return `
  <p class="muted small">معاينة لشكل قناتك بتصاميمك أنت. افتح أي سورة وارفع صورتها المصغرة، أو تظهر تلقائيًا من يوتيوب بعد ربط الفيديو.</p>
  <div class="ch-head">
    <div class="banner">${set.banner ? `<img src="${set.banner}" alt="بانر القناة">` : `<div class="banner-empty">أضف البانر من الإعدادات</div>`}</div>
    <div class="ch-info">
      ${set.photo ? `<img class="avatar" src="${set.photo}" alt="">` : `<div class="avatar">ر</div>`}
      <div><h2>${esc(set.titleName || set.channelName)}</h2><div class="muted small">${esc(handle)} • ${esc(set.channelName)} • ${done}/114 تصميم جاهز</div></div>
      <button class="sub-btn">اشتراك</button>
    </div>
  </div>
  <div class="bar-wrap"><div class="bar-label">التصاميم الجاهزة: ${done} / 114</div><div class="bar"><i style="width:${Math.round(done / 114 * 100)}%"></i></div></div>
  <div class="yt-grid">
    ${list.map(s => { const d = state.surahs[s.n], src = thumbSrc(d);
      return `<button class="yt-card" data-open="surah:${s.n}:">${src ? `<img src="${esc(src)}" alt="" loading="lazy">` : `<div class="th-empty"><span>${s.icon}</span>سورة ${s.name}<small>بانتظار تصميمك</small></div>`}<div class="t">${esc(surahTitle(s, set, d.titleOverride))}</div><div class="m">${d.designDone ? "✅ التصميم جاهز" : "⏳ بلا تصميم"} • ${SURAH_STATUS[d.status].label}${d.date ? " • " + fmtDate(d.date) : ""}</div></button>`; }).join("")}
  </div>
  ${designsShown < 114 ? `<div class="row" style="justify-content:center;margin-top:18px"><button class="btn" id="dsMore">عرض المزيد</button></div>` : ""}`;
}
function shrinkImage(file, max, q = 0.85) {
  return new Promise((res, rej) => {
    const img = new Image();
    img.onload = () => { const sc = Math.min(1, max / Math.max(img.width, img.height)); const c = document.createElement("canvas"); c.width = img.width * sc; c.height = img.height * sc; c.getContext("2d").drawImage(img, 0, 0, c.width, c.height); URL.revokeObjectURL(img.src); res(c.toDataURL("image/jpeg", q)); };
    img.onerror = rej; img.src = URL.createObjectURL(file);
  });
}

// ---------- نافذة السورة ----------
function openSurah(n, focusShortId) {
  const s = SURAHS[n - 1], d = state.surahs[n], set = state.settings;
  const title = surahTitle(s, set, d.titleOverride), desc = surahDescription(s, set, d.descOverride);
  const tags = surahTags(s, set), hashtags = surahHashtags(s, set);
  const dl = d.date ? d.date.slice(0, 16) : "";
  $("#modal").innerHTML = `
  <div class="mhead">
    <div><div class="muted small">سورة رقم ${s.n} · ${s.type} · ${s.ayahs} آية · الجزء ${s.juz}</div><h2>${s.icon} سورة ${s.name}</h2></div>
    <button class="x" data-close>✕</button>
  </div>
  <p class="theme">${esc(s.theme)}</p>
  <div class="form">
    <label>الحالة<select id="mStatus">${Object.entries(SURAH_STATUS).map(([k, v]) => `<option value="${k}" ${d.status === k ? "selected" : ""}>${v.label}</option>`).join("")}</select></label>
    <label>موعد النشر<input id="mDate" type="datetime-local" value="${dl}"></label>
    <label>رابط/معرّف الفيديو<input id="mVid" value="${esc(d.videoId)}" placeholder="https://youtu.be/..."></label>
  </div>
  <div class="field-head"><b>العنوان</b><span class="count ${title.length > LIMITS.title ? "over" : ""}" id="tCount">${title.length}/${LIMITS.title}</span><button class="btn ghost sm" data-copy="mTitle">نسخ</button><button class="btn ghost sm" id="tReset">إعادة التوليد</button></div>
  <input id="mTitle" class="full" value="${esc(title)}">
  <div class="field-head"><b>الوصف</b><span class="count ${desc.length > LIMITS.description ? "over" : ""}" id="dCount">${desc.length}/${LIMITS.description}</span><button class="btn ghost sm" data-copy="mDesc">نسخ</button><button class="btn ghost sm" id="dReset">إعادة التوليد</button></div>
  <textarea id="mDesc" class="full" rows="14">${esc(desc)}</textarea>
  <div class="field-head"><b>الهاشتاجات</b><button class="btn ghost sm" data-copytext="${esc(hashtags.join(" "))}">نسخ</button></div>
  <div class="tags">${hashtags.map(h => `<span>${esc(h)}</span>`).join("")}</div>
  <div class="field-head"><b>الوسوم (Tags)</b><button class="btn ghost sm" data-copytext="${esc(tags.join(", "))}">نسخ</button></div>
  <div class="tags light">${tags.map(h => `<span>${esc(h)}</span>`).join("")}</div>
  <label class="full">ملاحظات<textarea id="mNotes" rows="2" placeholder="ملاحظات التسجيل، المقام، المونتاج…">${esc(d.notes)}</textarea></label>

  <div class="thumb-box">
    <b>🎨 الصورة المصغرة (تصميمك)</b>
    <label class="chk"><input type="checkbox" id="mDesign" ${d.designDone ? "checked" : ""}> التصميم جاهز</label>
    ${thumbSrc(d) ? `<img id="mThumbPv" src="${esc(thumbSrc(d))}" alt="">` : `<div class="th-empty" id="mThumbPv"><span>${s.icon}</span>لم تُضف صورة بعد<small>1280×720 · أقل من 2MB</small></div>`}
    <div class="row">
      <label class="btn">${d.thumb ? "تغيير الصورة" : "اختيار الصورة المصغرة"}<input type="file" id="mThIn" accept="image/jpeg,image/png" hidden></label>
      <button class="btn ghost" id="mThUp" disabled>رفعها على الفيديو</button>
      ${d.thumb ? `<button class="btn ghost danger" id="mThDel">إزالة المعاينة</button>` : ""}
    </div>
  </div>

  <div class="yt-box">
    <b>▶️ يوتيوب</b>
    <div class="row">
      <button class="btn gold" id="mApply">تطبيق البيانات + الجدولة على الفيديو</button>
      <label class="btn ghost">رفع فيديو جديد<input type="file" id="mUpload" accept="video/*" hidden></label>
      ${d.videoId ? `<a class="btn ghost" target="_blank" href="https://studio.youtube.com/video/${esc(d.videoId)}/edit">فتح في Studio ↗</a>` : ""}
    </div>
    <div id="mProg" class="muted small"></div>
  </div>

  <h3>📱 الشورتات (${d.shorts.filter(x => x.status === "published").length} منشور / ${d.shorts.filter(x => x.status !== "published").length} غير منشور)</h3>
  <div id="mShorts">${d.shorts.map(sh => shortRow(s, sh, sh.id === focusShortId)).join("") || `<p class="muted small">لا توجد شورتات لهذه السورة.</p>`}</div>
  <button class="btn ghost" id="mAddShort">＋ إضافة شورت</button>
  <div class="mfoot"><button class="btn" id="mSave">حفظ</button><button class="btn ghost" data-close>إغلاق</button></div>`;
  $("#overlay").classList.add("show");
  bindModal(n);
  if (focusShortId) $(`[data-short="${focusShortId}"]`)?.scrollIntoView({ block: "center" });
}

function shortRow(s, sh, open) {
  const set = state.settings;
  return `<details class="short" data-short="${sh.id}" ${open ? "open" : ""}>
    <summary><span>${sh.from ? `الآيات ${sh.from}–${sh.to}` : "شورت"}</span><span class="badge ${SHORT_STATUS[sh.status].cls}">${SHORT_STATUS[sh.status].label}</span><span class="muted small">${fmtDate(sh.date)}</span></summary>
    <div class="form">
      <label>من آية<input data-sh="from" type="number" min="1" max="${s.ayahs}" value="${esc(sh.from)}"></label>
      <label>إلى آية<input data-sh="to" type="number" min="1" max="${s.ayahs}" value="${esc(sh.to)}"></label>
      <label>الحالة<select data-sh="status">${Object.entries(SHORT_STATUS).map(([k, v]) => `<option value="${k}" ${sh.status === k ? "selected" : ""}>${v.label}</option>`).join("")}</select></label>
      <label>الموعد<input data-sh="date" type="datetime-local" value="${sh.date ? sh.date.slice(0, 16) : ""}"></label>
      <label>رابط/معرّف الشورت<input data-sh="videoId" value="${esc(sh.videoId)}"></label>
    </div>
    <label class="full">العنوان<input data-sh="title" value="${esc(shortTitle(s, sh, set))}"></label>
    <div class="row">
      <button class="btn ghost sm" data-shcopy="title">نسخ العنوان</button>
      <button class="btn ghost sm" data-shcopy="desc">نسخ الوصف</button>
      <button class="btn ghost sm" data-shapply>تطبيق + جدولة على يوتيوب</button>
      <button class="btn ghost sm danger" data-shdel>حذف</button>
    </div>
  </details>`;
}

function parseVideoId(v) {
  v = (v || "").trim();
  const m = v.match(/(?:v=|youtu\.be\/|shorts\/|video\/|live\/)([\w-]{11})/);
  return m ? m[1] : (/^[\w-]{11}$/.test(v) ? v : v);
}

function collectModal(n) {
  const d = state.surahs[n], s = SURAHS[n - 1];
  d.status = $("#mStatus").value;
  d.date = $("#mDate").value;
  d.videoId = parseVideoId($("#mVid").value);
  const t = $("#mTitle").value, ds = $("#mDesc").value;
  d.titleOverride = t === surahTitle(s, state.settings) ? "" : t;
  d.descOverride = ds === surahDescription(s, state.settings) ? "" : ds;
  d.notes = $("#mNotes").value;
  document.querySelectorAll("#mShorts [data-short]").forEach(el => {
    const sh = d.shorts.find(x => x.id === el.dataset.short); if (!sh) return;
    el.querySelectorAll("[data-sh]").forEach(inp => { sh[inp.dataset.sh] = inp.dataset.sh === "videoId" ? parseVideoId(inp.value) : inp.value; });
    const auto = shortTitle(s, { ...sh, title: "" }, state.settings);
    if (sh.title === auto) sh.title = "";
  });
  save();
}

function bindModal(n) {
  const s = SURAHS[n - 1], d = state.surahs[n];
  const m = $("#modal");
  m.querySelectorAll("[data-close]").forEach(b => b.onclick = () => { collectModal(n); closeModal(); });
  $("#mTitle").oninput = e => { $("#tCount").textContent = `${e.target.value.length}/${LIMITS.title}`; $("#tCount").classList.toggle("over", e.target.value.length > LIMITS.title); };
  $("#mDesc").oninput = e => { $("#dCount").textContent = `${e.target.value.length}/${LIMITS.description}`; $("#dCount").classList.toggle("over", e.target.value.length > LIMITS.description); };
  $("#tReset").onclick = () => { $("#mTitle").value = surahTitle(s, state.settings); $("#mTitle").oninput({ target: $("#mTitle") }); };
  $("#dReset").onclick = () => { $("#mDesc").value = surahDescription(s, state.settings); $("#mDesc").oninput({ target: $("#mDesc") }); };
  m.querySelectorAll("[data-copy]").forEach(b => b.onclick = () => copy($("#" + b.dataset.copy).value, b.dataset.copy === "mTitle" ? "العنوان" : "الوصف"));
  m.querySelectorAll("[data-copytext]").forEach(b => b.onclick = () => copy(b.dataset.copytext));
  $("#mDate").onchange = e => { if (e.target.value && ["none", "recorded", "edited"].includes($("#mStatus").value) && $("#mVid").value) $("#mStatus").value = "scheduled"; };
  $("#mSave").onclick = () => { collectModal(n); toast("تم الحفظ ✓", "ok"); closeModal(); };
  $("#mAddShort").onclick = () => { collectModal(n); d.shorts.push({ id: uid(), from: "", to: "", status: "planned", date: "", videoId: "", title: "" }); save(); openSurah(n, d.shorts.at(-1).id); };

  m.querySelectorAll("[data-short]").forEach(el => {
    const sh = d.shorts.find(x => x.id === el.dataset.short);
    el.querySelector("[data-shdel]").onclick = () => { if (!confirm("حذف هذا الشورت؟")) return; collectModal(n); d.shorts = d.shorts.filter(x => x.id !== sh.id); save(); openSurah(n); };
    el.querySelectorAll("[data-shcopy]").forEach(b => b.onclick = () => { collectModal(n); copy(b.dataset.shcopy === "title" ? shortTitle(s, sh, state.settings) : shortDescription(s, sh, state.settings)); });
    el.querySelector("[data-shapply]").onclick = async () => {
      collectModal(n);
      if (!sh.videoId) return toast("أدخل رابط الشورت أولًا", "err");
      try {
        await YT.updateVideo(sh.videoId, { title: shortTitle(s, sh, state.settings), description: shortDescription(s, sh, state.settings), tags: surahTags(s, state.settings), categoryId: state.settings.categoryId, publishAt: sh.date });
        if (sh.date && new Date(sh.date) > new Date()) sh.status = "scheduled";
        save(); toast("تم تطبيق بيانات الشورت على يوتيوب ✓", "ok"); openSurah(n, sh.id);
      } catch (e) { toast(e.message, "err"); }
    };
  });

  let thumbFile = null;
  $("#mDesign").onchange = e => { d.designDone = e.target.checked; save(); };
  $("#mThIn").onchange = async e => {
    const f = e.target.files[0]; if (!f) return;
    if (f.size > 2 * 1024 * 1024) toast("يوتيوب يقبل صورة أقل من 2MB — ستُحفظ المعاينة فقط", "err"); else thumbFile = f;
    try {
      d.thumb = await shrinkImage(f, 480, 0.75); d.designDone = true; save();
      const pv = $("#mThumbPv"), img = document.createElement("img"); img.id = "mThumbPv"; img.src = d.thumb; pv.replaceWith(img);
      $("#mDesign").checked = true; $("#mThUp").disabled = !thumbFile;
      toast(thumbFile && d.videoId ? "اضغط «رفعها على الفيديو» أو «تطبيق البيانات»" : "تم حفظ المعاينة ✓", "ok");
    } catch { toast("تعذّر قراءة الصورة", "err"); }
  };
  if ($("#mThDel")) $("#mThDel").onclick = () => { delete d.thumb; save(); openSurah(n); };
  const uploadThumb = async () => { await YT.setThumbnail(d.videoId, thumbFile); thumbFile = null; $("#mThUp").disabled = true; toast("تم رفع الصورة المصغرة ✓", "ok"); };
  $("#mThUp").onclick = async () => {
    collectModal(n);
    if (!d.videoId) return toast("الصق رابط الفيديو أولًا", "err");
    try { await uploadThumb(); } catch (e) { toast(e.message, "err"); }
  };
  const meta = () => ({ title: $("#mTitle").value, description: $("#mDesc").value, tags: surahTags(s, state.settings), categoryId: state.settings.categoryId, publishAt: $("#mDate").value });
  $("#mApply").onclick = async () => {
    collectModal(n);
    if (!d.videoId) return toast("الصق رابط الفيديو أولًا (ارفعه من Studio كخاص)", "err");
    if ($("#mTitle").value.length > LIMITS.title) return toast("العنوان أطول من 100 حرف", "err");
    try {
      $("#mProg").textContent = "جارٍ التطبيق…";
      await YT.updateVideo(d.videoId, meta());
      if (d.date && new Date(d.date) > new Date()) d.status = "scheduled";
      save(); toast("تم تطبيق العنوان والوصف والجدولة ✓", "ok");
      if (thumbFile) {
        try { $("#mProg").textContent = "جارٍ رفع الصورة المصغرة…"; await uploadThumb(); }
        catch (e) { toast(e.message, "err"); }
      }
      openSurah(n);
    } catch (e) { $("#mProg").textContent = ""; toast(e.message, "err"); }
  };
  $("#mUpload").onchange = async e => {
    const file = e.target.files[0]; if (!file) return;
    collectModal(n);
    try {
      const v = await YT.uploadVideo(file, meta(), p => $("#mProg").textContent = `جارٍ الرفع… ${p}%`);
      d.videoId = v.id; d.status = d.date && new Date(d.date) > new Date() ? "scheduled" : "edited";
      save(); toast("تم رفع الفيديو ✓", "ok"); openSurah(n);
    } catch (err) { $("#mProg").textContent = ""; toast(err.message, "err"); }
  };
}

function closeModal() { $("#overlay").classList.remove("show"); render(); }

// ---------- ربط عناصر الصفحات ----------
function bindView() {
  const main = $("#main");
  main.querySelectorAll("[data-open]").forEach(el => el.onclick = () => {
    const [kind, n, id] = el.dataset.open.split(":");
    if (kind === "surah") openSurah(+n);
    else if (kind === "short") openSurah(+n, id);
    else if (kind === "live") { view = "lives"; render(); }
  });
  main.querySelectorAll("[data-sf]").forEach(b => b.onclick = () => { surahFilter = b.dataset.sf; render(); });
  main.querySelectorAll("[data-shf]").forEach(b => b.onclick = () => { shortFilter = b.dataset.shf; render(); });
  const sq = $("#sq");
  if (sq) sq.oninput = e => { surahSearch = e.target.value; const pos = e.target.selectionStart; render(); const n = $("#sq"); n.focus(); n.setSelectionRange(pos, pos); };

  const addSG = $("#addShortGlobal");
  if (addSG) addSG.onclick = () => { const n = +$("#newShortSurah").value; const sh = { id: uid(), from: "", to: "", status: "planned", date: "", videoId: "", title: "" }; state.surahs[n].shorts.push(sh); save(); openSurah(n, sh.id); };

  // البث
  const addLive = async (toYT) => {
    const title = $("#lvTitle").value.trim(), date = $("#lvDate").value;
    if (!title || !date) return toast("أدخل العنوان والموعد", "err");
    const live = { id: uid(), title, date, surahs: $("#lvSurahs").value.trim(), privacy: $("#lvPrivacy").value, status: "planned", broadcastId: "" };
    state.lives.push(live); save();
    if (toYT) await scheduleLive(live); else toast("تمت إضافة البث للخطة ✓", "ok");
    render();
  };
  if ($("#lvAdd")) { $("#lvAdd").onclick = () => addLive(false); $("#lvAddYT").onclick = () => addLive(true); }
  main.querySelectorAll("[data-lvdel]").forEach(b => b.onclick = () => { if (confirm("حذف البث من الخطة؟")) { state.lives = state.lives.filter(l => l.id !== b.dataset.lvdel); save(); render(); } });
  main.querySelectorAll("[data-lvstatus]").forEach(sel => sel.onchange = () => { state.lives.find(l => l.id === sel.dataset.lvstatus).status = sel.value; save(); });
  main.querySelectorAll("[data-lvcopy]").forEach(b => b.onclick = () => copy(liveDescription(state.lives.find(l => l.id === b.dataset.lvcopy), state.settings), "الوصف"));
  main.querySelectorAll("[data-lvyt]").forEach(b => b.onclick = async () => { await scheduleLive(state.lives.find(l => l.id === b.dataset.lvyt)); render(); });

  // التقويم والخطة
  if ($("#calPrev")) {
    $("#calPrev").onclick = () => { calMonth = new Date(calMonth.getFullYear(), calMonth.getMonth() - 1, 1); render(); };
    $("#calNext").onclick = () => { calMonth = new Date(calMonth.getFullYear(), calMonth.getMonth() + 1, 1); render(); };
    $("#plGen").onclick = generatePlan;
    $("#plClear").onclick = () => {
      if (!confirm("مسح مواعيد كل السور غير المنشورة وغير المجدولة على يوتيوب؟")) return;
      SURAHS.forEach(s => { const d = state.surahs[s.n]; if (d.status !== "published" && d.status !== "scheduled") d.date = ""; });
      save(); render(); toast("تم المسح", "ok");
    };
  }

  // الإعدادات
  if ($("#photoIn")) $("#photoIn").onchange = async e => {
    const f = e.target.files[0]; if (!f) return;
    try { state.settings.photo = await shrinkImage(f, 600); save(); render(); toast("تمت إضافة الصورة ✓", "ok"); }
    catch { toast("تعذّر قراءة الصورة", "err"); }
  };
  if ($("#photoDel")) $("#photoDel").onclick = () => { state.settings.photo = ""; save(); render(); };
  if ($("#bannerIn")) $("#bannerIn").onchange = async e => {
    const f = e.target.files[0]; if (!f) return;
    try { state.settings.banner = await shrinkImage(f, 1280, 0.8); save(); render(); toast("تمت إضافة البانر ✓", "ok"); }
    catch { toast("تعذّر قراءة الصورة", "err"); }
  };
  if ($("#bannerDel")) $("#bannerDel").onclick = () => { state.settings.banner = ""; save(); render(); };
  if ($("#anRun")) $("#anRun").onclick = async () => {
    const h = $("#anHandle").value.trim(); if (!h) return;
    if (!YT.connected()) return toast("اربط يوتيوب أولًا من الإعدادات أو الأعلى", "err");
    $("#anRun").disabled = true;
    try { await runAnalysis(h); render(); toast("اكتمل التحليل ✓", "ok"); } catch (e) { $("#anRun").disabled = false; $("#anProg").textContent = ""; toast(e.message, "err"); }
  };
  if ($("#anCsv")) $("#anCsv").onclick = exportAnalysisCSV;
  main.querySelectorAll("[data-antab]").forEach(b => b.onclick = () => { anTab = b.dataset.antab; render(); });
  if ($("#dsMore")) $("#dsMore").onclick = () => { designsShown += 24; render(); };
  main.querySelectorAll("[data-set]").forEach(inp => inp.onchange = () => { state.settings[inp.dataset.set] = inp.value.trim(); save(); toast("تم حفظ الإعدادات ✓", "ok"); });
  if ($("#ytOn")) $("#ytOn").onclick = async () => {
    try { await YT.connect(state.settings.clientId); toast("تم الربط بيوتيوب ✓", "ok"); render(); await syncYT(); }
    catch (e) { toast(e.message, "err"); }
  };
  if ($("#ytOff")) $("#ytOff").onclick = () => { YT.disconnect(); render(); };
  if ($("#ytSync")) $("#ytSync").onclick = syncYT;
  if ($("#bkExport")) {
    $("#bkExport").onclick = () => download(`rawaea-zaid-backup-${ymd(new Date())}.json`, JSON.stringify(state, null, 2), "application/json");
    $("#bkImport").onchange = async e => {
      try { const data = JSON.parse(await e.target.files[0].text()); localStorage.setItem(STORE_KEY, JSON.stringify(data)); state = load(); render(); toast("تم الاستيراد ✓", "ok"); }
      catch { toast("ملف غير صالح", "err"); }
    };
    $("#csvExport").onclick = exportCSV;
  }
}

async function scheduleLive(live) {
  try {
    const r = await YT.createLive({ title: live.title, description: liveDescription(live, state.settings) + (live.surahs ? `\n\n📖 السور: ${live.surahs}` : ""), start: live.date, privacy: live.privacy });
    live.broadcastId = r.id; live.status = "scheduled"; save();
    toast("تمت جدولة البث على يوتيوب ✓", "ok");
  } catch (e) { toast(e.message, "err"); }
}

function generatePlan() {
  const start = $("#plStart").value, time = $("#plTime").value || "20:00";
  const every = +$("#plEvery").value, count = +$("#plCount").value || 30;
  const incFatiha = $("#plFatiha").value === "1";
  if (!start) return toast("اختر تاريخ البداية", "err");
  let order = SURAHS.filter(s => incFatiha || s.n !== 1);
  if ($("#plOrder").value === "reverse") order = [...order].reverse();
  const targets = order.filter(s => { const d = state.surahs[s.n]; return d.status !== "published" && d.status !== "scheduled" && !d.date; }).slice(0, count);
  const [hh, mm] = time.split(":").map(Number);
  let cur = new Date(start + "T00:00");
  targets.forEach(s => {
    const dt = new Date(cur); dt.setHours(hh, mm, 0, 0);
    state.surahs[s.n].date = `${ymd(dt)}T${time}`;
    cur.setDate(cur.getDate() + every);
  });
  save(); calMonth = new Date(new Date(start).getFullYear(), new Date(start).getMonth(), 1);
  render(); toast(`تمت جدولة ${targets.length} سورة في الخطة ✓`, "ok");
}

async function syncYT() {
  const info = $("#ytInfo");
  try {
    if (info) info.textContent = "جارٍ قراءة القناة…";
    const ch = await YT.myChannel();
    const videos = await YT.allUploads(ch.contentDetails.relatedPlaylists.uploads);
    let matched = 0, shortsFound = 0;
    videos.forEach(v => {
      const n = matchSurah(v.snippet.title); if (!n) return;
      const d = state.surahs[n];
      const isShort = /#shorts/i.test(v.snippet.title + " " + v.snippet.description) || isoDurationSec(v.contentDetails.duration) <= 180;
      const pub = v.status.privacyStatus === "public";
      const st = pub ? "published" : v.status.publishAt ? "scheduled" : null;
      const date = v.status.publishAt || (pub ? v.snippet.publishedAt : "");
      const localDate = date ? ymd(date) + "T" + new Date(date).toTimeString().slice(0, 5) : "";
      if (isShort) {
        let sh = d.shorts.find(x => x.videoId === v.id);
        if (!sh) { sh = { id: uid(), from: "", to: "", status: "recorded", date: "", videoId: v.id, title: v.snippet.title }; d.shorts.push(sh); }
        if (st) sh.status = st; if (localDate) sh.date = localDate;
        shortsFound++;
      } else {
        d.videoId = v.id;
        d.status = st || (d.status === "none" || d.status === "recorded" ? "edited" : d.status);
        if (localDate) d.date = localDate;
        matched++;
      }
    });
    const lives = await YT.upcomingLives().catch(() => []);
    lives.forEach(b => {
      if (state.lives.some(l => l.broadcastId === b.id)) return;
      state.lives.push({ id: uid(), title: b.snippet.title, date: b.snippet.scheduledStartTime ? ymd(b.snippet.scheduledStartTime) + "T" + new Date(b.snippet.scheduledStartTime).toTimeString().slice(0, 5) : "", surahs: "", privacy: b.status.privacyStatus, status: "scheduled", broadcastId: b.id });
    });
    save(); render();
    const msg = `القناة: ${ch.snippet.title} — ${videos.length} فيديو، طابقنا ${matched} سورة و${shortsFound} شورت و${lives.length} بث قادم.`;
    toast("تمت المزامنة ✓", "ok");
    if ($("#ytInfo")) $("#ytInfo").textContent = msg;
  } catch (e) { if (info) info.textContent = ""; toast(e.message, "err"); }
}

function download(name, content, type) {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([content], { type }));
  a.download = name; a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}

function exportCSV() {
  const q = v => `"${String(v ?? "").replace(/"/g, '""')}"`;
  const rows = [["رقم", "السورة", "الحالة", "الموعد", "الفيديو", "العنوان", "الوصف", "الهاشتاجات", "الوسوم", "شورتات منشورة", "شورتات غير منشورة"]];
  SURAHS.forEach(s => {
    const d = state.surahs[s.n];
    rows.push([s.n, s.name, SURAH_STATUS[d.status].label, d.date, d.videoId, surahTitle(s, state.settings, d.titleOverride), surahDescription(s, state.settings, d.descOverride), surahHashtags(s, state.settings).join(" "), surahTags(s, state.settings).join(", "), d.shorts.filter(x => x.status === "published").length, d.shorts.filter(x => x.status !== "published").length]);
  });
  download(`rawaea-zaid-${ymd(new Date())}.csv`, "\uFEFF" + rows.map(r => r.map(q).join(",")).join("\n"), "text/csv;charset=utf-8");
}

// ---------- البدء ----------
document.querySelectorAll(".nav button").forEach(b => b.onclick = () => { view = b.dataset.view; render(); window.scrollTo(0, 0); });
$("#overlay").onclick = e => { if (e.target.id === "overlay") { $("#modal [data-close]")?.click(); } };
document.addEventListener("keydown", e => { if (e.key === "Escape" && $("#overlay").classList.contains("show")) $("#modal [data-close]")?.click(); });
render();
