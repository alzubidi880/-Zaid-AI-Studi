// الربط مع YouTube Data API v3 من المتصفح مباشرة (OAuth عبر Google Identity Services)
const YT = (() => {
  const API = "https://www.googleapis.com/youtube/v3";
  const SCOPE = "https://www.googleapis.com/auth/youtube";
  let token = null, tokenExp = 0, tokenClient = null;
  // نحفظ مفتاح الدخول المؤقت (ساعة) حتى لا ينقطع الاتصال عند تحديث الصفحة
  try { const t = JSON.parse(localStorage.getItem("rawaea-yt-token") || "null"); if (t && t.exp > Date.now()) { token = t.token; tokenExp = t.exp; } } catch {}
  const keep = () => { try { localStorage.setItem("rawaea-yt-token", JSON.stringify({ token, exp: tokenExp })); } catch {} };

  function loadGis() {
    return new Promise((resolve, reject) => {
      if (window.google?.accounts?.oauth2) return resolve();
      const sc = document.createElement("script");
      sc.src = "https://accounts.google.com/gsi/client";
      sc.onload = resolve; sc.onerror = () => reject(new Error("تعذّر تحميل مكتبة Google"));
      document.head.appendChild(sc);
    });
  }

  async function connect(clientId) {
    if (!clientId) throw new Error("أدخل Client ID أولًا في الإعدادات");
    await loadGis();
    return new Promise((resolve, reject) => {
      tokenClient = google.accounts.oauth2.initTokenClient({
        client_id: clientId, scope: SCOPE,
        callback: (r) => {
          if (r.error) return reject(new Error(r.error_description || r.error));
          token = r.access_token; tokenExp = Date.now() + (r.expires_in - 60) * 1000; keep();
          resolve();
        }
      });
      tokenClient.requestAccessToken({ prompt: "" });
    });
  }

  const connected = () => token && Date.now() < tokenExp;

  async function api(path, { method = "GET", body, params } = {}) {
    if (!connected()) throw new Error("غير متصل بيوتيوب — اضغط «ربط القناة»");
    const url = new URL(API + path);
    Object.entries(params || {}).forEach(([k, v]) => v !== undefined && url.searchParams.set(k, v));
    const res = await fetch(url, {
      method,
      headers: { Authorization: "Bearer " + token, ...(body ? { "Content-Type": "application/json" } : {}) },
      body: body ? JSON.stringify(body) : undefined
    });
    const data = res.status === 204 ? {} : await res.json();
    if (!res.ok) throw new Error(data.error?.message || ("خطأ " + res.status));
    return data;
  }

  async function myChannel() {
    const d = await api("/channels", { params: { part: "snippet,contentDetails,statistics", mine: true } });
    if (!d.items?.length) throw new Error("لا توجد قناة مرتبطة بهذا الحساب");
    return d.items[0];
  }

  async function allUploads(uploadsPlaylist) {
    const ids = [];
    let pageToken;
    do {
      const d = await api("/playlistItems", { params: { part: "contentDetails", playlistId: uploadsPlaylist, maxResults: 50, pageToken } });
      d.items.forEach(i => ids.push(i.contentDetails.videoId));
      pageToken = d.nextPageToken;
    } while (pageToken && ids.length < 1000);
    const videos = [];
    for (let i = 0; i < ids.length; i += 50) {
      const d = await api("/videos", { params: { part: "snippet,status,contentDetails", id: ids.slice(i, i + 50).join(",") } });
      videos.push(...d.items);
    }
    return videos;
  }

  // بيانات عامة لأي قناة (للتحليل)
  async function channelByHandle(handle) {
    const h = handle.replace(/^.*@/, "").replace(/[/?].*$/, "").trim();
    const d = await api("/channels", { params: { part: "snippet,contentDetails,statistics", forHandle: "@" + h } });
    if (!d.items?.length) throw new Error("لم يُعثر على قناة بهذا المعرّف: @" + h);
    return d.items[0];
  }
  async function publicVideos(uploadsPlaylist, onProgress) {
    const ids = [];
    let pageToken;
    do {
      const d = await api("/playlistItems", { params: { part: "contentDetails", playlistId: uploadsPlaylist, maxResults: 50, pageToken } });
      d.items.forEach(i => ids.push(i.contentDetails.videoId));
      pageToken = d.nextPageToken; onProgress?.(`جارٍ جمع القائمة… ${ids.length}`);
    } while (pageToken && ids.length < 3000);
    const out = [];
    for (let i = 0; i < ids.length; i += 50) {
      const d = await api("/videos", { params: { part: "snippet,statistics,contentDetails", id: ids.slice(i, i + 50).join(",") } });
      out.push(...d.items); onProgress?.(`جارٍ قراءة الأرقام… ${out.length}/${ids.length}`);
    }
    return out;
  }

  async function upcomingLives() {
    const d = await api("/liveBroadcasts", { params: { part: "snippet,status", broadcastStatus: "upcoming", maxResults: 50 } });
    return d.items || [];
  }

  // تطبيق العنوان والوصف والوسوم والجدولة على فيديو موجود
  async function updateVideo(videoId, { title, description, tags, categoryId, publishAt }) {
    const cur = await api("/videos", { params: { part: "snippet,status", id: videoId } });
    if (!cur.items?.length) throw new Error("لم يُعثر على الفيديو: " + videoId);
    const v = cur.items[0];
    const status = { privacyStatus: v.status.privacyStatus, selfDeclaredMadeForKids: false };
    if (publishAt && v.status.privacyStatus !== "public") {
      if (new Date(publishAt) <= new Date()) throw new Error("موعد الجدولة يجب أن يكون في المستقبل");
      status.privacyStatus = "private";
      status.publishAt = new Date(publishAt).toISOString();
    }
    return api("/videos", {
      method: "PUT", params: { part: "snippet,status" },
      body: {
        id: videoId,
        snippet: { title, description, tags, categoryId: categoryId || v.snippet.categoryId, defaultLanguage: "ar", defaultAudioLanguage: "ar" },
        status
      }
    });
  }

  // رفع فيديو جديد (رفع قابل للاستئناف) مع الجدولة
  async function uploadVideo(file, { title, description, tags, categoryId, publishAt }, onProgress) {
    if (!connected()) throw new Error("غير متصل بيوتيوب");
    const status = { privacyStatus: "private", selfDeclaredMadeForKids: false };
    if (publishAt && new Date(publishAt) > new Date()) status.publishAt = new Date(publishAt).toISOString();
    const init = await fetch("https://www.googleapis.com/upload/youtube/v3/videos?uploadType=resumable&part=snippet,status", {
      method: "POST",
      headers: {
        Authorization: "Bearer " + token, "Content-Type": "application/json; charset=UTF-8",
        "X-Upload-Content-Type": file.type || "video/*", "X-Upload-Content-Length": file.size
      },
      body: JSON.stringify({ snippet: { title, description, tags, categoryId: categoryId || "22", defaultLanguage: "ar", defaultAudioLanguage: "ar" }, status })
    });
    if (!init.ok) { const e = await init.json().catch(() => ({})); throw new Error(e.error?.message || "فشل بدء الرفع"); }
    const uploadUrl = init.headers.get("Location");
    return new Promise((resolve, reject) => {
      const xhr = new XMLHttpRequest();
      xhr.open("PUT", uploadUrl);
      xhr.setRequestHeader("Authorization", "Bearer " + token);
      xhr.setRequestHeader("Content-Type", file.type || "video/*");
      xhr.upload.onprogress = e => e.lengthComputable && onProgress?.(Math.round(e.loaded / e.total * 100));
      xhr.onload = () => xhr.status < 300 ? resolve(JSON.parse(xhr.responseText)) : reject(new Error("فشل الرفع: " + xhr.status + " " + xhr.responseText.slice(0, 200)));
      xhr.onerror = () => reject(new Error("انقطع الاتصال أثناء الرفع"));
      xhr.send(file);
    });
  }

  async function createLive({ title, description, start, privacy }) {
    if (new Date(start) <= new Date()) throw new Error("موعد البث يجب أن يكون في المستقبل");
    return api("/liveBroadcasts", {
      method: "POST", params: { part: "snippet,status,contentDetails" },
      body: {
        snippet: { title, description, scheduledStartTime: new Date(start).toISOString() },
        status: { privacyStatus: privacy || "public", selfDeclaredMadeForKids: false },
        contentDetails: { enableAutoStart: false, enableAutoStop: true }
      }
    });
  }

  function disconnect() {
    if (token && window.google?.accounts?.oauth2) google.accounts.oauth2.revoke(token, () => {});
    token = null; tokenExp = 0;
    try { localStorage.removeItem("rawaea-yt-token"); } catch {}
  }

  async function setThumbnail(videoId, blob) {
    if (!connected()) throw new Error("غير متصل بيوتيوب");
    const res = await fetch(`https://www.googleapis.com/upload/youtube/v3/thumbnails/set?videoId=${encodeURIComponent(videoId)}&uploadType=media`, {
      method: "POST", headers: { Authorization: "Bearer " + token, "Content-Type": blob.type }, body: blob
    });
    const d = await res.json().catch(() => ({}));
    if (!res.ok) {
      const m = d.error?.message || ("خطأ " + res.status);
      throw new Error(res.status === 403 ? "يوتيوب رفض الصورة المصغرة: وثّق القناة برقم الجوال من youtube.com/verify ثم أعد المحاولة. (" + m + ")" : m);
    }
    return d;
  }

  return { connect, connected, disconnect, myChannel, allUploads, upcomingLives, updateVideo, uploadVideo, createLive, setThumbnail, channelByHandle, publicVideos };
})();

// مطابقة عنوان فيديو مع السورة
function normalizeAr(t) {
  return (t || "").replace(/[\u064B-\u0652\u0670]/g, "").replace(/[أإآٱ]/g, "ا").replace(/ة/g, "ه").replace(/ى/g, "ي");
}
const SURAH_MATCHERS = SURAHS.map(s => ({
  n: s.n,
  re: new RegExp("سوره\\s+" + normalizeAr(s.name).replace(/\s+/g, "\\s*") + "(?![\\u0621-\\u064A])")
})).sort((a, b) => b.re.source.length - a.re.source.length);

function matchSurah(title) {
  const t = normalizeAr(title);
  return SURAH_MATCHERS.find(m => m.re.test(t))?.n || null;
}

function isoDurationSec(d) {
  const m = /PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?/.exec(d || "") || [];
  return (+m[1] || 0) * 3600 + (+m[2] || 0) * 60 + (+m[3] || 0);
}
