/* يولّد الاختبارَ الوزاريَّ في الرياضيات ملفَّي PDF: خاليًا ومحلولًا،
 * ومع كلِّ فصلٍ ملفُّه.
 *
 * طلبُ الأبِ (٣١ ديسمبرَ ٢٠٢٦): «حسن عنده اختبار رياضيات يوم الاحد من
 * وزارة التعليم · حط له 40 سؤال». والورقُ يُولَّد من البنكِ نفسِه
 * (wiz-math9.js) لا يُنسَخ — فلا يفترق المطبوعُ عن الشاشة.
 *
 * وخلطُ الخياراتِ ببذرةٍ تُجرَّب حتّى تتوازن مواضعُ الجواب، كما في
 * tools/gen-fin-pdf.js وللعلّةِ نفسِها: أوّلُ توليدٍ هناك أخرج الجوابَ
 * في «د» سبعَ مرّاتٍ تِباعًا.
 *
 * التشغيل:
 *   NODE_PATH=/opt/node22/lib/node_modules node tools/gen-wiz-math-pdf.js
 */
'use strict';
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');

const ROOT = path.join(__dirname, '..');
const OUTDIR = path.join(ROOT, 'pdf');
const PAGE = 'math9.html', WHO = 'hasan';

const { runPage } = require('./page-run.js');

/* ═══ الورقةُ تُبنى من الصفحةِ لا من ملفٍّ ثابت — ١ يناير ٢٠٢٧ ══════
   قال الأبُ: «كل شي يتجدد». وكانت الطباعةُ تقرأ البنكَ الثابتَ فتخرج
   الورقةُ نفسُها في كلِّ مرّة. فصارت تشغّل الصفحةَ وتنادي ساحبَها
   (wizPaper) — وهو الذي يسحب ثمانيةً من كلِّ فصلٍ من مولّداتِ الفصلِ
   نفسِه — فكلُّ طباعةٍ ورقةٌ جديدة، وهي ورقةُ الشاشةِ بعينِها. */
function readPaper(){
  const ctx = runPage(PAGE, WHO);
  const R = ctx.WIZ_MATH9;
  if (!R || !R.label) throw new Error('رؤوسُ الورقةِ لا تُقرأ من ' + PAGE);
  if (typeof ctx.wizPaper !== 'function')
    throw new Error('ساحبُ الورقةِ (wizPaper) لا يُقرأ من ' + PAGE + ' — لا تُطبَع ورقةٌ من صفحةٍ لم تُشغَّل');
  const per = ctx.WIZ_PER || 8;
  const keys = (ctx.WIZ_POOL || []).map(p => p[0]);
  if (!keys.length) throw new Error('فصولُ الورقةِ (WIZ_POOL) لا تُقرأ');
  const q = ctx.wizPaper();
  if (q.length !== per * keys.length)
    throw new Error('الورقةُ خرجت ' + q.length + ' بندًا والمنتظَرُ ' + (per * keys.length));
  /* والساحبُ يُلحِق فصلًا بعد فصلٍ بترتيبِ WIZ_POOL، فتُقسَم بالقطع */
  const topics = keys.map((k, i) => ({
    key: k,
    topic: R.label[k] || k,
    qs: q.slice(i * per, (i + 1) * per).map(x => ({ stem:x[0], opts:x[1], ans:x[2], why:x[3] }))
  }));
  topics.forEach(t => { if (t.qs.length !== per) throw new Error('فصلُ «' + t.topic + '» خرج ' + t.qs.length + ' بندًا'); });
  return { meta: R.meta, topics };
}

function rng(seed){
  let s = (seed >>> 0) || 1;
  return function(){ s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return s / 4294967296; };
}
function shuf(a, r){
  const o = a.slice();
  for (let i = o.length - 1; i > 0; i--){ const j = Math.floor(r() * (i + 1)); const t = o[i]; o[i] = o[j]; o[j] = t; }
  return o;
}

const AR = n => String(n).split('').map(d => '٠١٢٣٤٥٦٧٨٩'[+d] || d).join('');
const ARB = n => '<bdi>' + AR(n) + '</bdi>';
const LET = ['أ', 'ب', 'ج', 'د'];

const CSS = `
  @page { size: A4; margin: 13mm 11mm 14mm; }
  *{ box-sizing:border-box }
  body{ font-family:"FreeSerif","DejaVu Sans",sans-serif; color:#14202b; margin:0; line-height:1.8; font-size:10pt }
  .cover{ text-align:center; padding:3mm 0 3mm; border-bottom:2.5px solid #0d9488; margin-bottom:4mm }
  .cover h1{ margin:0 0 1.5mm; font-size:17pt; color:#115e59 }
  .cover .sub{ font-size:10pt; color:#5b6b78 }
  .cover .key{ display:inline-block; margin-top:2mm; background:#115e59; color:#fff;
               padding:1mm 4mm; border-radius:2mm; font-size:10pt; font-weight:700 }
  .name{ display:flex; gap:6mm; margin:3mm 0 4mm; font-size:10pt; color:#334 }
  .name span{ flex:1; border-bottom:1px dotted #90a0ad; padding-bottom:1mm }
  h2{ font-size:11.5pt; color:#0d9488; margin:5mm 0 2mm; padding-bottom:1mm;
      border-bottom:1.5px solid #cfe9e5; page-break-after:avoid }
  .q{ margin:0 0 2.2mm; page-break-inside:avoid }
  .q .st{ font-weight:700 }
  .q .st .n{ color:#0d9488 }
  /* ═══ والرسمُ سطرٌ وحدَه لا كلمةٌ في السطر — ٢ يناير ٢٠٢٧ ═════════
     خرجت الفقرةُ ١٤ «المستقيمُ الآتي يمرّ بنقطةِ الأصل» ورسمُها فوق
     نصِّها: الرسمُ عنصرٌ سطريٌّ طويلٌ فيرتفع فوق خطِّ الكتابة، فيقرأ
     الطالبُ الشكلَ قبل أن يعرف ما المطلوبُ منه. فصار كتلةً تحتَ النصّ. */
  .q svg{ display:block; margin:1.5mm auto }
  /* ═══ وتنسيقُ الرسمِ يُنقَل من الصفحة — ٢ يناير ٢٠٢٧ ═══════════════
     كان .fig غائبًا عن ورقِ الطباعة، فالمنحنى الذي يرسمه اختبارُ الخطِّ
     الرأسيِّ خرج كتلةً سوداءَ صمّاء: لا fill:none يمنع ملءَ المسار.
     فنُقِلت قواعدُ .fig من math9.html بألوانٍ صريحةٍ بدل متغيّراتِ
     الصفحةِ التي لا وجودَ لها هنا. */
  .fig{ display:block; margin:2mm auto; max-width:100%; height:auto; color:#15232e }
  .fig .ln{ stroke:currentColor; stroke-width:1.6; fill:none; stroke-linecap:round }
  .fig .gd{ stroke:currentColor; stroke-width:1; fill:none; opacity:.2 }
  .fig .cv{ stroke:#0d9488; stroke-width:2.4; fill:none; stroke-linejoin:round; stroke-linecap:round }
  .fig .ov{ stroke:currentColor; stroke-width:1.5; fill:none; opacity:.55 }
  .fig .pt{ fill:#0d9488 }
  .fig text{ fill:#5b6b78; font-size:9px; font-weight:600; font-family:inherit;
             direction:ltr; unicode-bidi:isolate }
  .fig .lbl{ fill:#15232e; font-size:11px }
  .figrow{ text-align:center; font-weight:800; color:#0d9488; margin-top:2mm }
  .tb{ border-collapse:collapse; margin:2mm auto; direction:rtl }
  .tb th,.tb td{ border:1px solid #cfd8de; padding:1mm 3mm; text-align:center;
                 font-variant-numeric:tabular-nums }
  .tb th{ color:#5b6b78; font-weight:800; background:#f5f8f9 }
  .opts{ display:grid; grid-template-columns:1fr 1fr; gap:0.6mm 4mm; margin:0.8mm 0 0; padding-right:6mm }
  .opt{ padding:0.5mm 1.6mm; border-radius:1.5mm }
  .opt .l{ color:#5b6b78; font-weight:700 }
  .ok{ background:#d8f3ee; border:1px solid #0d9488 }
  .ok .l{ color:#115e59 }
  .why{ margin:1mm 6mm 0 0; padding:1.2mm 2.6mm; background:#f5f8f9;
        border-right:2.5px solid #0d9488; border-radius:1.5mm; font-size:9pt; color:#334 }
  .en{ direction:ltr; unicode-bidi:isolate; font-family:"DejaVu Sans",sans-serif }
  .ax{ direction:rtl; unicode-bidi:isolate; display:inline-block }
  .mx{ direction:ltr; unicode-bidi:isolate; display:inline-block }
  .ar{ direction:rtl; unicode-bidi:isolate }
  .foot{ margin-top:5mm; padding-top:2mm; border-top:1px solid #e4e9ee;
         color:#5b6b78; font-size:8.5pt; text-align:center; page-break-before:avoid }
`;

function esc(s){ return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'); }

/* ═══ نصوصُ المولّداتِ تُمرَّر كما هي ═══════════════════════════════
   كانت تُهرَّب ثمّ يُستثنى وسمٌ أو وسمان، فلمّا صارت الورقةُ تُسحَب من
   مولّداتِ الصفحةِ خرجت «<span class="en">3</span>» نصًّا مطبوعًا في
   الورقة: المولّداتُ تكتب en وax وb وbr ورسومَ SVG كاملةً.
   والمصدرُ كلُّه من كودِنا نحن لا من مُدخَلِ أحد، فلا معنى للتهريبِ
   هنا — ولا يُمرَّر بهذا الباب نصٌّ خارجيّ. ويبقى تبديلُ الفاصلة:
   « · » نقطةٌ مرفوعةٌ تشبه الصفرَ العربيَّ في خطِّ الطباعة. */
function rich(t){ return String(t == null ? '' : t).replace(/ · /g, ' • '); }

/* ═══ ومواضعُ الجوابِ تُوزَن ═══════════════════════════════════════
   الخياراتُ تأتي مخلوطةً من الصفحة، فقد يتكرّر موضعُ الجوابِ تِباعًا
   في ورقةٍ بعينِها. فتُعاد القرعةُ ببذرةٍ تُجرَّب حتّى لا يشذَّ موضعٌ
   عن الربعِ شذوذًا بيّنًا ولا يتكرّر أكثرَ من ثلاثٍ متتالية — وإلّا
   حَلَّها من عدَّ «د · د · د» بلا قراءة. والنسختانِ المحلولةُ
   والخاليةُ تُبنيان من النتيجةِ نفسِها فتتطابقان. */
function balance(topics){
  const all = [];
  topics.forEach(t => t.qs.forEach(q => all.push(q)));
  const trial = s0 => {
    const rr = rng(s0); for (let i = 0; i < 20; i++) rr();
    const pos = [0, 0, 0, 0]; let run = 1, mx = 1, prev = -1, tot = 0, out = [];
    for (const q of all){
      const right = q.opts[q.ans];
      const o = shuf(q.opts, rr), a = o.indexOf(right);
      out.push([o, a]);
      if (q.opts.length >= 4){ pos[a]++; tot++; if (a === prev){ run++; if (run > mx) mx = run; } else run = 1; prev = a; }
    }
    const lo = Math.floor(tot / 4 * 0.6), hi = Math.ceil(tot / 4 * 1.4);
    return (mx <= 3 && pos.every(x => x >= lo && x <= hi)) ? out : null;
  };
  let s0 = (Date.now() % 100000) + 7771, tries = 0, got = null;
  while (!(got = trial(s0)) && tries < 8000){ s0 = (Math.imul(s0, 1103515245) + 54321) >>> 0; tries++; }
  if (!got) throw new Error('لم تُوجد بذرةٌ متوازنةُ المواضع');
  let i = 0;
  topics.forEach(t => t.qs.forEach(q => { q.opts = got[i][0]; q.ans = got[i][1]; i++; }));
  return topics;
}

/* ═══ ومع الورقةِ الكاملةِ يخرج كلُّ فصلٍ في ملفٍّ وحدَه ═══════════
   طلبُ الأبِ (٣١ ديسمبرَ ٢٠٢٦): «ارسل كل فصل لحاله» — فمن ضعُف في
   فصلٍ طبعَ ثمانيتَه وحدَها. */
const PARTS = [
  ["c1", "الفصل الأول — المعادلات الخطية",            ["c1"]],
  ["c2", "الفصل الثاني — العلاقات والدوال الخطية",    ["c2"]],
  ["c3", "الفصل الثالث — الدوال الخطية",              ["c3"]],
  ["c4", "الفصل الرابع — المتباينات الخطية",          ["c4"]],
  ["c5", "الفصل الخامس — أنظمة المعادلات الخطية",     ["c5"]]
];

function build(R, topics, solved, partName){
  const total = topics.reduce((a, t) => a + t.qs.length, 0);
  let n = 0;
  let h = '<div class="cover"><h1>📚 ' + esc(R.meta.name) +
    (partName ? ' — ' + esc(partName) : '') + '</h1>' +
    '<div class="sub">' + rich(R.meta.src) + ' — ' + ARB(total) + ' بندًا</div>' +
    (solved ? '<div class="key">نموذجُ الإجابة — للمصحِّح</div>' : '') + '</div>';
  if (!solved)
    h += '<div class="name"><span>الاسم:</span><span>التاريخ:</span><span>الدرجة:</span></div>';
  for (const t of topics){
    h += '<h2>' + esc(t.topic) + '</h2>';
    for (const q of t.qs){
      n++;
      h += '<div class="q"><div class="st"><span class="n">' + AR(n) + '.</span> ' +
        rich(q.stem) + '</div><div class="opts">' +
        q.opts.map((o, j) =>
          '<div class="opt' + (solved && j === q.ans ? ' ok' : '') + '">' +
          '<span class="l">' + LET[j] + '.</span> ' + rich(o) +
          (solved && j === q.ans ? ' ✔' : '') + '</div>').join('') +
        '</div>' + (solved ? '<div class="why">' + rich(q.why) + '</div>' : '') + '</div>';
    }
  }
  h += '<div class="foot">' + esc(R.meta.name) + (partName ? ' — ' + esc(partName) : '') + ' — ' +
    (solved ? 'نموذج الإجابة' : 'ورقة الطالب') +
    ' — مولَّدة من بنك الموقع (tools/gen-wiz-math-pdf.js)</div>';
  return '<!doctype html><html lang="ar" dir="rtl"><head><meta charset="utf-8">' +
    '<title>' + esc(R.meta.name) + '</title><style>' + CSS + '</style></head><body>' + h + '</body></html>';
}

(async () => {
  if (!fs.existsSync(OUTDIR)) fs.mkdirSync(OUTDIR, { recursive: true });
  const P = readPaper();
  const R = { meta: P.meta };

  /* ═══ لا تُطبَع ورقةٌ ناقصةٌ ولا مجهولةُ القسم ══════════════════
     الورقةُ تُسحَب الآن عند كلِّ تشغيل، فالتحقّقُ على ما خرج لا على
     ملفٍّ ثابت: كلُّ بندٍ له متنٌ وأربعةُ خياراتٍ (أو ثلاثةٌ على الأقلّ)
     وفهرسُ صوابٍ في المدى وشرحٌ، وكلُّ فصلٍ من الخمسةِ له ملفُّه. */
  const topics = balance(P.topics);
  topics.forEach(t => {
    if (!t.qs.length) throw new Error('فصلُ «' + t.topic + '» خرج فارغًا');
    t.qs.forEach((q, j) => {
      if (typeof q.stem !== 'string' || !q.stem.trim()) throw new Error('بندٌ بلا متن: ' + t.key + ' #' + (j + 1));
      if (!Array.isArray(q.opts) || q.opts.length < 3) throw new Error('بندٌ خياراتُه ناقصة: ' + t.key + ' #' + (j + 1));
      if (!(q.ans >= 0 && q.ans < q.opts.length)) throw new Error('فهرسُ الصوابِ خارجَ المدى: ' + t.key + ' #' + (j + 1));
      if (new Set(q.opts).size !== q.opts.length) throw new Error('خياراتٌ مكرَّرة: ' + t.key + ' #' + (j + 1));
      if (!q.why) throw new Error('بندٌ بلا شرح: ' + t.key + ' #' + (j + 1));
    });
  });
  const covered = [].concat(...PARTS.map(p => p[2]));
  topics.forEach(t => {
    if (covered.filter(x => x === t.key).length !== 1)
      throw new Error('الفصلُ «' + t.key + '» ليس في ملفٍّ واحدٍ من ملفّاتِ الفصول');
  });

  const browser = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium' });
  const pg = await (await browser.newContext()).newPage();
  const made = [];
  for (const solved of [false, true]){
    const nm = 'math9-wiz' + (solved ? '-answers' : '');
    await pg.setContent(build(R, topics, solved), { waitUntil: 'load' });
    await pg.pdf({ path: path.join(OUTDIR, nm + '.pdf'), format: 'A4', printBackground: true });
    made.push(nm + '.pdf');

    for (const [slug, title, keys] of PARTS){
      const sub = topics.filter(t => keys.indexOf(t.key) >= 0);
      if (!sub.length) throw new Error('قسمُ «' + title + '» خرج فارغًا');
      const nm2 = 'math9-wiz-' + slug + (solved ? '-answers' : '');
      await pg.setContent(build(R, sub, solved, title), { waitUntil: 'load' });
      await pg.pdf({ path: path.join(OUTDIR, nm2 + '.pdf'), format: 'A4', printBackground: true });
      made.push(nm2 + '.pdf');
      if (!solved) console.log('  • ' + title + ': ' + sub.reduce((a, t) => a + t.qs.length, 0) + ' بندًا');
    }
  }
  await browser.close();

  const total = topics.reduce((a, t) => a + t.qs.length, 0);
  const mf = path.join(OUTDIR, 'manifest.json');
  const old = fs.existsSync(mf) ? JSON.parse(fs.readFileSync(mf, 'utf8')) : {};
  old.math9wiz = { generated: new Date().toISOString(), questions: total, files: made };
  fs.writeFileSync(mf, JSON.stringify(old, null, 1) + '\n');
  console.log('✅ ' + made.length + ' ملفًّا في pdf/ · ' + total + ' بندًا');
})();
