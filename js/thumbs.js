// مولّد الصور المصغرة (1280×720) وأغلفة الشورتس (1080×1920) وبانر القناة (2560×1440)
const THUMB_STYLES = { night: "ليل وقمر", light: "أشعة نور", bold: "جريء (ترند)", arch: "محراب هادئ" };
const THUMB_HOOKS = ["تريح القلب", "قبل النوم", "خشوع وسكينة", "تلاوة مؤثرة", "راحة نفسية", "استمع بقلبك"];
const PALETTES = [
  { a: "#081427", b: "#1d3a68", acc: "#f2c46d", pop: "#ffd84d" },
  { a: "#04191a", b: "#0e4a44", acc: "#e9c46a", pop: "#ffe066" },
  { a: "#150b27", b: "#41226e", acc: "#f4c95d", pop: "#ffd23f" },
  { a: "#220b0b", b: "#6e1c1c", acc: "#f6d186", pop: "#ffe45e" },
  { a: "#0b1719", b: "#294650", acc: "#e0c097", pop: "#ffd166" }
];
const surahPalette = n => PALETTES[(n * 3) % PALETTES.length];
const defaultHook = n => THUMB_HOOKS[(n - 1) % THUMB_HOOKS.length];

const _imgCache = {};
function loadImg(src) {
  if (!src) return Promise.resolve(null);
  return _imgCache[src] || (_imgCache[src] = new Promise(r => { const i = new Image(); i.onload = () => r(i); i.onerror = () => r(null); i.src = src; }));
}
async function thumbFontsReady() {
  try { await Promise.all([document.fonts.load("900 120px Cairo"), document.fonts.load("700 120px Cairo"), document.fonts.load("700 120px Amiri")]); } catch {}
}
function rng(seed) { let s = seed % 233280; return () => (s = (s * 9301 + 49297) % 233280) / 233280; }

function rrect(ctx, x, y, w, h, r) {
  ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
}
function fitFont(ctx, text, weight, family, max, maxW) {
  let size = max;
  for (; size > 20; size -= 4) { ctx.font = `${weight} ${size}px ${family}`; if (ctx.measureText(text).width <= maxW) break; }
  return size;
}

// ---------- عناصر الخلفية ----------
function bgGradient(ctx, W, H, p) {
  const g = ctx.createLinearGradient(0, 0, 0, H); g.addColorStop(0, p.a); g.addColorStop(1, p.b);
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
}
function drawStars(ctx, W, H, seed, count, color) {
  const r = rng(seed); ctx.save(); ctx.fillStyle = color;
  for (let i = 0; i < count; i++) {
    const x = r() * W, y = r() * H * 0.75, s = r() * 2.2 + 0.4;
    ctx.globalAlpha = 0.25 + r() * 0.7; ctx.beginPath(); ctx.arc(x, y, s, 0, 7); ctx.fill();
  }
  ctx.restore();
}
function drawMoon(ctx, x, y, r, color) {
  const c = document.createElement("canvas"); c.width = c.height = Math.ceil(r * 2 + 4);
  const m = c.getContext("2d");
  m.fillStyle = color; m.beginPath(); m.arc(r + 2, r + 2, r, 0, 7); m.fill();
  m.globalCompositeOperation = "destination-out"; m.beginPath(); m.arc(r + 2 + r * 0.42, r + 2 - r * 0.22, r * 0.86, 0, 7); m.fill();
  ctx.save(); ctx.shadowColor = color; ctx.shadowBlur = r * 0.8; ctx.drawImage(c, x - r - 2, y - r - 2); ctx.restore();
}
function drawMosque(ctx, cx, baseY, s, color) {
  ctx.save(); ctx.fillStyle = color; ctx.beginPath();
  ctx.rect(cx - 200 * s, baseY - 90 * s, 400 * s, 90 * s);
  ctx.moveTo(cx - 115 * s, baseY - 88 * s);
  ctx.bezierCurveTo(cx - 120 * s, baseY - 255 * s, cx + 120 * s, baseY - 255 * s, cx + 115 * s, baseY - 88 * s);
  ctx.rect(cx - 4 * s, baseY - 285 * s, 8 * s, 60 * s);
  for (const side of [-1, 1]) {
    const mx = cx + side * 175 * s;
    ctx.rect(mx - 13 * s, baseY - 310 * s, 26 * s, 220 * s);
    ctx.rect(mx - 20 * s, baseY - 250 * s, 40 * s, 10 * s);
    ctx.moveTo(mx - 15 * s, baseY - 308 * s); ctx.lineTo(mx, baseY - 360 * s); ctx.lineTo(mx + 15 * s, baseY - 308 * s);
    ctx.moveTo(mx + side * 60 * s - 45 * s, baseY - 88 * s);
    ctx.bezierCurveTo(mx + side * 60 * s - 45 * s, baseY - 160 * s, mx + side * 60 * s + 45 * s, baseY - 160 * s, mx + side * 60 * s + 45 * s, baseY - 88 * s);
  }
  ctx.fill();
  ctx.beginPath(); ctx.arc(cx, baseY - 295 * s, 10 * s, 0, 7); ctx.fill();
  ctx.restore();
}
function drawRays(ctx, W, H, color) {
  ctx.save(); ctx.translate(W / 2, -H * 0.15); ctx.fillStyle = color;
  for (let i = 0; i < 22; i++) {
    const a = (i / 22) * Math.PI;
    ctx.globalAlpha = i % 2 ? 0.05 : 0.11;
    ctx.beginPath(); ctx.moveTo(0, 0);
    ctx.lineTo(Math.cos(a - 0.05) * W * 1.6, Math.sin(a - 0.05) * W * 1.6);
    ctx.lineTo(Math.cos(a + 0.05) * W * 1.6, Math.sin(a + 0.05) * W * 1.6); ctx.fill();
  }
  ctx.restore();
}
function drawStar8(ctx, x, y, r) {
  ctx.beginPath();
  for (let i = 0; i < 16; i++) { const a = i * Math.PI / 8, rr = i % 2 ? r * 0.55 : r; ctx.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); }
  ctx.closePath();
}
function archPath(ctx, cx, top, w, h) {
  const l = cx - w / 2, rgt = cx + w / 2, sh = top + h * 0.38;
  ctx.beginPath(); ctx.moveTo(l, top + h); ctx.lineTo(l, sh);
  ctx.quadraticCurveTo(l, top + h * 0.06, cx, top); ctx.quadraticCurveTo(rgt, top + h * 0.06, rgt, sh);
  ctx.lineTo(rgt, top + h); ctx.closePath();
}
function vignette(ctx, W, H, a) {
  const g = ctx.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.3, W / 2, H / 2, Math.max(W, H) * 0.75);
  g.addColorStop(0, "rgba(0,0,0,0)"); g.addColorStop(1, `rgba(0,0,0,${a})`);
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
}
function drawPhoto(ctx, img, x, y, r, ring) {
  ctx.save(); ctx.shadowColor = ring; ctx.shadowBlur = r * 0.35;
  ctx.beginPath(); ctx.arc(x, y, r + r * 0.05, 0, 7); ctx.fillStyle = ring; ctx.fill(); ctx.restore();
  ctx.save(); ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.clip();
  const sc = Math.max((2 * r) / img.width, (2 * r) / img.height);
  ctx.drawImage(img, x - img.width * sc / 2, y - img.height * sc / 2, img.width * sc, img.height * sc);
  ctx.restore();
}

// ---------- الصورة المصغرة ----------
async function renderThumb(canvas, s, { style = "night", hook, settings, vertical = false, scale = 1 }) {
  await thumbFontsReady();
  const W = vertical ? 1080 : 1280, H = vertical ? 1920 : 720;
  canvas.width = Math.round(W * scale); canvas.height = Math.round(H * scale);
  const ctx = canvas.getContext("2d"); ctx.setTransform(scale, 0, 0, scale, 0, 0);
  ctx.direction = "rtl"; ctx.textAlign = "center"; ctx.textBaseline = "middle";
  const p = surahPalette(s.n), photo = await loadImg(settings.photo);
  const unit = vertical ? W : H;
  const L = vertical
    ? { cx: W / 2, tw: W * 0.88, label: H * 0.25, name: H * 0.35, hook: H * 0.455, brand: H * 0.9, badge: H * 0.17, nameMax: W * 0.26, photo: { x: W / 2, y: H * 0.665, r: W * 0.25 } }
    : photo
      ? { cx: W * 0.66, tw: W * 0.56, label: H * 0.2, name: H * 0.47, hook: H * 0.76, brand: H * 0.93, badge: H * 0.08, nameMax: H * 0.36, photo: { x: W * 0.18, y: H * 0.52, r: H * 0.29 } }
      : { cx: W / 2, tw: W * 0.9, label: H * 0.2, name: H * 0.47, hook: H * 0.76, brand: H * 0.93, badge: H * 0.08, nameMax: H * 0.38 };

  // الخلفية حسب النمط
  let nameFill, labelColor = p.acc, hookBg = p.pop, hookInk = "#1a1405", brandInk = "rgba(255,255,255,.82)";
  if (style === "arch") {
    const g = ctx.createLinearGradient(0, 0, 0, H); g.addColorStop(0, "#fbf1de"); g.addColorStop(1, "#ecc89a");
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    ctx.save(); ctx.strokeStyle = "rgba(122,74,30,.13)"; ctx.lineWidth = 2;
    for (let y = 40; y < H; y += 110) for (let x = (y / 110 % 2) * 55 + 20; x < W; x += 110) { drawStar8(ctx, x, y, 26); ctx.stroke(); }
    ctx.restore();
    const aw = vertical ? W * 0.9 : L.tw * 0.98, ah = vertical ? H * 0.42 : H * 0.8, at = vertical ? H * 0.15 : H * 0.06;
    archPath(ctx, L.cx, at, aw, ah);
    ctx.save(); ctx.shadowColor = "rgba(90,50,10,.35)"; ctx.shadowBlur = 40; ctx.fillStyle = p.a; ctx.fill(); ctx.restore();
    ctx.lineWidth = 10; ctx.strokeStyle = "#c99a4b"; ctx.stroke();
    ctx.save(); archPath(ctx, L.cx, at, aw, ah); ctx.clip(); drawStars(ctx, W, H, s.n, 90, "#fff"); ctx.restore();
    nameFill = "#f7dfa5"; brandInk = "rgba(70,40,10,.85)"; hookBg = "#7a4a1e"; hookInk = "#fff6e5";
  } else {
    bgGradient(ctx, W, H, p);
    if (style === "night") {
      drawStars(ctx, W, H, s.n, vertical ? 220 : 170, "#ffffff");
      const mr = unit * (photo && !vertical ? 0.08 : 0.11);
      drawMoon(ctx, vertical ? W * 0.8 : (photo ? W * 0.32 : W * 0.12), vertical ? H * 0.1 : (photo ? H * 0.13 : H * 0.24), mr, "#fff1c7");
      drawMosque(ctx, vertical ? W * 0.5 : W * 0.8, H, (vertical ? W : H) / 900, "rgba(0,0,0,.42)");
      drawMosque(ctx, vertical ? W * 0.15 : W * 0.33, H, (vertical ? W : H) / 1400, "rgba(0,0,0,.3)");
    } else if (style === "light") {
      drawRays(ctx, W, H, p.acc);
      const r2 = rng(s.n + 7); ctx.save(); ctx.fillStyle = p.acc;
      for (let i = 0; i < 70; i++) { ctx.globalAlpha = r2() * 0.6; ctx.beginPath(); ctx.arc(r2() * W, r2() * H, r2() * 3 + 1, 0, 7); ctx.fill(); }
      ctx.restore();
      const glow = ctx.createRadialGradient(W / 2, 0, 0, W / 2, 0, H * 0.9); glow.addColorStop(0, "rgba(255,230,160,.35)"); glow.addColorStop(1, "rgba(255,230,160,0)");
      ctx.fillStyle = glow; ctx.fillRect(0, 0, W, H);
    } else if (style === "bold") {
      ctx.save(); ctx.translate(L.cx, L.hook); ctx.rotate(-0.06);
      ctx.fillStyle = p.b; ctx.globalAlpha = 0.9; ctx.fillRect(-W, -unit * 0.07, W * 2, unit * 0.14); ctx.restore();
      drawStars(ctx, W, H, s.n, 60, p.acc);
    }
    vignette(ctx, W, H, style === "bold" ? 0.7 : 0.55);
    const ng = ctx.createLinearGradient(0, L.name - L.nameMax / 2, 0, L.name + L.nameMax / 2);
    ng.addColorStop(0, "#fff8e1"); ng.addColorStop(1, p.acc);
    nameFill = style === "bold" ? "#ffffff" : ng;
    if (style === "bold") labelColor = p.pop;
  }

  // الصورة الشخصية
  if (photo) drawPhoto(ctx, photo, L.photo.x, L.photo.y, L.photo.r, style === "arch" ? "#c99a4b" : p.acc);

  // كلمة «سورة»
  ctx.font = `700 ${unit * (vertical ? 0.1 : 0.12)}px Amiri`; ctx.fillStyle = labelColor;
  ctx.fillText("سورة", L.cx, L.label);

  // اسم السورة
  const size = fitFont(ctx, s.name, 900, "Cairo", L.nameMax, L.tw);
  ctx.save();
  if (style === "bold") { ctx.lineWidth = size * 0.1; ctx.strokeStyle = "#000"; ctx.lineJoin = "round"; ctx.strokeText(s.name, L.cx, L.name); }
  ctx.shadowColor = style === "arch" ? "rgba(255,210,120,.55)" : p.acc; ctx.shadowBlur = size * 0.25;
  ctx.fillStyle = nameFill; ctx.fillText(s.name, L.cx, L.name);
  ctx.restore();

  // الجملة الجاذبة
  const h = (hook ?? defaultHook(s.n)).trim();
  if (h) {
    const hs = fitFont(ctx, h, 900, "Cairo", unit * (vertical ? 0.075 : 0.085), L.tw * 0.85);
    const tw = ctx.measureText(h).width, pw = tw + hs * 1.2, ph = hs * 1.55;
    ctx.save(); ctx.translate(L.cx, L.hook); if (style === "bold") ctx.rotate(-0.06);
    ctx.shadowColor = "rgba(0,0,0,.45)"; ctx.shadowBlur = 18; ctx.shadowOffsetY = 6;
    rrect(ctx, -pw / 2, -ph / 2, pw, ph, ph * 0.28); ctx.fillStyle = hookBg; ctx.fill();
    ctx.shadowColor = "transparent"; ctx.fillStyle = hookInk; ctx.fillText(h, 0, ph * 0.04);
    ctx.restore();
  }

  // شارة السلسلة
  const bt = `${s.n} / 114`;
  ctx.font = `700 ${unit * 0.042}px Cairo`;
  const bw = ctx.measureText(bt).width + unit * 0.05, bh = unit * 0.07;
  const bx = vertical ? W / 2 - bw / 2 : W * 0.965 - bw;
  rrect(ctx, bx, L.badge - bh / 2, bw, bh, bh / 2);
  ctx.fillStyle = style === "arch" ? "rgba(122,74,30,.85)" : "rgba(0,0,0,.45)"; ctx.fill();
  ctx.fillStyle = "#fff"; ctx.fillText(bt, bx + bw / 2, L.badge + bh * 0.04);

  // اسم القارئ والقناة
  ctx.font = `700 ${unit * (vertical ? 0.034 : 0.042)}px Cairo`; ctx.fillStyle = brandInk;
  ctx.fillText(`${settings.reciter}  •  ${settings.titleName || settings.channelName}`, vertical ? W / 2 : L.cx, L.brand);
  return canvas;
}

// ---------- بانر القناة ----------
async function renderBanner(canvas, settings, scale = 1) {
  await thumbFontsReady();
  const W = 2560, H = 1440, p = PALETTES[0];
  canvas.width = W * scale; canvas.height = H * scale;
  const ctx = canvas.getContext("2d"); ctx.setTransform(scale, 0, 0, scale, 0, 0);
  ctx.direction = "rtl"; ctx.textAlign = "center"; ctx.textBaseline = "middle";
  bgGradient(ctx, W, H, p); drawStars(ctx, W, H, 2026, 420, "#fff");
  drawRays(ctx, W, H, p.acc);
  drawMoon(ctx, W / 2, 440, 62, "#fff1c7");
  drawMosque(ctx, W * 0.72, H * 0.8, 0.9, "rgba(0,0,0,.4)");
  ctx.fillStyle = "rgba(0,0,0,.35)"; ctx.fillRect(0, H * 0.8, W, H * 0.2);
  vignette(ctx, W, H, 0.5);
  // المنطقة الآمنة: 1546×423 في المنتصف
  ctx.save(); ctx.shadowColor = p.acc; ctx.shadowBlur = 40;
  ctx.font = `900 ${fitFont(ctx, settings.channelName, 900, "Cairo", 190, 1450)}px Cairo`;
  const g = ctx.createLinearGradient(0, 560, 0, 760); g.addColorStop(0, "#fff8e1"); g.addColorStop(1, p.acc);
  ctx.fillStyle = g; ctx.fillText(settings.channelName, W / 2, 650); ctx.restore();
  ctx.font = "700 70px Amiri"; ctx.fillStyle = p.acc; ctx.fillText(settings.titleName || "", W / 2, 790);
  ctx.font = "700 44px Cairo"; ctx.fillStyle = "rgba(255,255,255,.85)";
  ctx.fillText(`تلاوات خاشعة كاملة بصوت ${settings.reciter} — من البقرة إلى الناس`, W / 2, 870);
  return canvas;
}

function canvasBlob(canvas, type = "image/jpeg", q = 0.9) {
  return new Promise(r => canvas.toBlob(r, type, q));
}
async function saveImage(blob, name) {
  const file = new File([blob], name, { type: blob.type });
  if (navigator.canShare?.({ files: [file] })) {
    try { await navigator.share({ files: [file] }); return; } catch (e) { if (e.name === "AbortError") return; }
  }
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob); a.download = name; a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
}
