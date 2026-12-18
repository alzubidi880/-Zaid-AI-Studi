// توليد العناوين والأوصاف والهاشتاجات لكل سورة
const TITLE_PHRASES = [
  "تلاوة خاشعة تريح القلب",
  "تلاوة هادئة تبعث السكينة",
  "تلاوة مؤثرة بصوت شجي",
  "ترتيل عذب يلامس القلب",
  "تلاوة تطمئن بها الروح",
  "تلاوة رائعة بأداء خاشع"
];

const LIMITS = { title: 100, description: 5000, tags: 500 };

function hashtagify(text) {
  return "#" + text.trim().replace(/\s+/g, "_");
}

function surahHashtags(s, settings) {
  const base = [
    hashtagify(settings.reciter),
    hashtagify(settings.channelName),
    hashtagify("سورة " + s.name),
    "#القرآن_الكريم",
    "#تلاوة_خاشعة",
    "#قرآن",
    "#Quran"
  ];
  const extra = (settings.extraHashtags || "").split(/[\s,،]+/).filter(Boolean).map(h => h.startsWith("#") ? h : "#" + h);
  return [...new Set([...base, ...extra])];
}

function surahTags(s, settings) {
  // كلمات مفتاحية لحقل الوسوم (Tags) في يوتيوب — بحد أقصى 500 حرف
  const list = [
    "سورة " + s.name, "سورة " + s.name + " كاملة", "سورة " + s.name + " " + settings.reciter,
    settings.reciter, settings.channelName, "قرآن كريم", "تلاوة خاشعة", "تلاوة هادئة",
    "قرآن بصوت جميل", "Quran", "Surah", "Quran recitation", settings.reciterLatin || ""
  ].filter(Boolean);
  const out = [];
  let len = 0;
  for (const t of list) {
    const add = t.length + (out.length ? 1 : 0) + (t.includes(" ") ? 2 : 0);
    if (len + add > LIMITS.tags) break;
    out.push(t); len += add;
  }
  return out;
}

function surahTitle(s, settings, override) {
  if (override) return override;
  const phrase = TITLE_PHRASES[(s.n - 1) % TITLE_PHRASES.length];
  return `${s.icon} سورة ${s.name} كاملة | ${phrase} | ${settings.titleName || settings.reciter} 🎧`;
}

function surahDescription(s, settings, override) {
  if (override) return override;
  const tags = surahHashtags(s, settings);
  const fadl = SURAH_FADL[s.n] ? `\n🌿 من فضلها:\n${SURAH_FADL[s.n]}\n` : "";
  const prev = SURAHS[s.n - 2], next = SURAHS[s.n];
  const links = [
    settings.newChannelUrl ? `▶️ قناة ${settings.channelName}: ${settings.newChannelUrl}` : "",
    settings.mainChannelUrl ? `🎙️ القناة الرئيسية (${settings.reciter}): ${settings.mainChannelUrl}` : "",
    settings.instagramUrl ? `📸 إنستغرام: ${settings.instagramUrl}` : "",
    settings.tiktokUrl ? `🎵 تيك توك: ${settings.tiktokUrl}` : ""
  ].filter(Boolean).join("\n");

  return `${tags.slice(0, 3).join(" ")}

${s.icon} سورة ${s.name} كاملة بصوت القارئ ${settings.reciter}
تلاوة خاشعة مرتلة بأداء هادئ، تريح القلب وتبعث في النفس السكينة والطمأنينة. استمع بقلب حاضر، واجعلها رفيقك في يومك وقبل نومك وفي بيتك.

📖 عن سورة ${s.name}:
• سورة ${s.name} سورة ${s.type}، وعدد آياتها ${s.ayahs} آية.
• ترتيبها في المصحف الشريف: ${s.n} من 114، وتبدأ في الجزء ${s.juz}.
• موضوعها: ${s.theme}
${fadl}
🎧 عن التلاوة:
هذه التلاوة جزء من مشروع «${settings.channelName}» لتلاوة القرآن الكريم كاملًا من سورة البقرة إلى سورة الناس بصوت ${settings.reciter}، بجودة صوت عالية ومن غير موسيقى ولا مؤثرات.

🌙 لمن هذه التلاوة؟
• لمن يريد الاستماع بخشوع وتدبّر بعيدًا عن صخب اليوم.
• لمن يحب أن يملأ بيته بالقرآن، وللأطفال ليألفوا سماع كلام الله.
• لمن يراجع حفظه ويريد تثبيت سورة ${s.name} بصوت واضح وترتيل متأنٍّ.
• للاستماع قبل النوم أو في الطريق أو أثناء العمل.

✨ آداب الاستماع:
﴿وَإِذَا قُرِئَ الْقُرْآنُ فَاسْتَمِعُوا لَهُ وَأَنصِتُوا لَعَلَّكُمْ تُرْحَمُونَ﴾ [الأعراف: 204]
أنصت بقلبك، وتأمل المعاني، واسأل الله أن يجعل القرآن ربيع قلبك ونور صدرك.

⏱️ محتوى الفيديو:
00:00 بداية التلاوة — الاستعاذة والبسملة
(أضف هنا توقيتات المقاطع المهمة إن رغبت)

🤲 لا تنسَ:
• شارك التلاوة لتكون صدقة جارية لك ولوالديك.
• اكتب في التعليقات آية أثّرت فيك من سورة ${s.name}.
• اشترك في القناة وفعّل الجرس 🔔 لتصلك التلاوات الجديدة والبثوث المباشرة.

📚 تابع السلسلة:
${prev ? `⬅️ السورة السابقة: سورة ${prev.name}` : "⬅️ هذه أول سورة في المصحف"}
${next ? `➡️ السورة التالية: سورة ${next.name}` : "➡️ هذه آخر سورة في المصحف — ختمة مباركة 🤍"}

${links}

${settings.descriptionFooter || ""}

${tags.join(" ")}`.replace(/\n{3,}/g, "\n\n").trim();
}

function shortTitle(s, short, settings) {
  if (short.title) return short.title;
  const range = short.from && short.to ? ` (الآيات ${short.from}–${short.to})` : "";
  return `${s.icon} من سورة ${s.name}${range} | ${settings.titleName || settings.reciter} 🤍 #shorts`;
}

function shortDescription(s, short, settings) {
  const tags = surahHashtags(s, settings);
  const range = short.from && short.to ? ` — الآيات ${short.from} إلى ${short.to}` : "";
  return `${s.icon} مقطع من سورة ${s.name}${range}
بصوت ${settings.reciter} | ${settings.channelName}

استمع إلى السورة كاملة على القناة 🎧
${settings.newChannelUrl || ""}

#shorts ${tags.join(" ")}`.trim();
}

function liveDescription(live, settings) {
  return `🔴 بث مباشر: ${live.title}
تلاوات مباشرة بصوت ${settings.reciter} على قناة «${settings.channelName}».
شاركونا في التعليقات بأدعيتكم وطلباتكم للسور 🤲

${settings.newChannelUrl || ""}

${hashtagify(settings.reciter)} ${hashtagify(settings.channelName)} #بث_مباشر #القرآن_الكريم #تلاوة_خاشعة`;
}
