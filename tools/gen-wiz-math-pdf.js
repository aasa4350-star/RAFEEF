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

function readBank(){
  const w = {};
  new Function('window', fs.readFileSync(path.join(ROOT, 'wiz-math9.js'), 'utf8'))(w);
  const R = w.WIZ_MATH9;
  if (!R || !R.bank || !R.meta || !Array.isArray(R.sections))
    throw new Error('بنكُ الوزاريِّ لا يُقرأ (wiz-math9.js)');
  return R;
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
  .opts{ display:grid; grid-template-columns:1fr 1fr; gap:0.6mm 4mm; margin:0.8mm 0 0; padding-right:6mm }
  .opt{ padding:0.5mm 1.6mm; border-radius:1.5mm }
  .opt .l{ color:#5b6b78; font-weight:700 }
  .ok{ background:#d8f3ee; border:1px solid #0d9488 }
  .ok .l{ color:#115e59 }
  .why{ margin:1mm 6mm 0 0; padding:1.2mm 2.6mm; background:#f5f8f9;
        border-right:2.5px solid #0d9488; border-radius:1.5mm; font-size:9pt; color:#334 }
  .en{ direction:ltr; unicode-bidi:isolate; font-family:"DejaVu Sans",sans-serif }
  .ax{ direction:rtl; unicode-bidi:isolate; display:inline-block }
  .foot{ margin-top:5mm; padding-top:2mm; border-top:1px solid #e4e9ee;
         color:#5b6b78; font-size:8.5pt; text-align:center; page-break-before:avoid }
`;

function esc(s){ return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'); }
function rich(t){
  return esc(t)
    .replace(/&lt;(\/?)b&gt;/g, '<$1b>')
    .replace(/&lt;br&gt;/g, '<br>')
    .replace(/&lt;span class=['"]ltr['"]&gt;/g, '<span class="en">')
    /* ومقادِيرُ الجبرِ في هذا البنكِ موسومةٌ بـax: عربيّةُ الاتّجاهِ
       معزولةٌ عمّا حولَها، فلا ينقلب «س = −9» ولا «(3 ، 2)». */
    .replace(/&lt;span class=['"]ax['"]&gt;/g, '<span class="ax">')
    .replace(/&lt;(\/?)b&gt;/g, '<$1b>')
    .replace(/&lt;\/span&gt;/g, '</span>')
    /* ورموزُ المقارنةِ مكتوبةٌ في البنكِ كيانًا (&lt;) لأنّها داخلَ HTML،
       فتُعاد هنا كيانًا واحدًا لا نصًّا «&amp;lt;» */
    .replace(/&amp;lt;/g, '&lt;').replace(/&amp;gt;/g, '&gt;')
    .replace(/ · /g, ' • ');
}

function items(R){
  const out = [];
  let seed = 7771;
  const trial = s => {
    const rr = rng(s); for (let i = 0; i < 20; i++) rr();
    const pos = [0, 0, 0, 0]; let run = 1, mx = 1, prev = -1, tot = 0;
    for (const k of R.sections){
      for (const q of (R.bank[k] || [])){
        const o = shuf(q[1], rr), a = o.indexOf(q[1][0]);
        if (q[1].length >= 4){ pos[a]++; tot++; if (a === prev){ run++; if (run > mx) mx = run; } else run = 1; prev = a; }
      }
    }
    const lo = Math.floor(tot / 4 * 0.85), hi = Math.ceil(tot / 4 * 1.15);
    return mx <= 3 && pos.every(x => x >= lo && x <= hi);
  };
  let s0 = seed, tries = 0;
  while (!trial(s0) && tries < 8000){ s0 = (Math.imul(s0, 1103515245) + 54321) >>> 0; tries++; }
  if (tries >= 8000) throw new Error('لم تُوجد بذرةٌ متوازنةُ المواضع');
  const r = rng(s0);
  for (let i = 0; i < 20; i++) r();
  for (const k of R.sections){
    const b = R.bank[k] || [];
    if (!b.length) continue;
    out.push({ topic: R.label[k] || k, qs: b.map(q => {
      const o = shuf(q[1], r);
      return { stem:q[0], opts:o, ans:o.indexOf(q[1][0]), why:q[2] };
    }) });
  }
  return out;
}

/* ═══ وأقسامُ الورقةِ الثلاثةُ تُطبَع كلٌّ وحدَه ══════════════════
   ومع الورقةِ الكاملةِ يخرج كلُّ فصلٍ من الخمسةِ في ملفٍّ وحدَه،
   فمن ضعُف في فصلٍ طبعَ ثمانيتَه وحدَها.
   والخلطُ هو الخلطُ نفسُه في الملفِّ الجامع: البذرةُ واحدةٌ وتُسحَب
   الأقسامُ منه، فلا يختلف ترتيبُ خيارٍ بين ورقةٍ وأخرى. */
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
  const R = readBank();

  /* لا تُطبَع ورقةٌ من بنكٍ ناقص */
  for (const k of Object.keys(R.bank)){
    if (R.sections.indexOf(k) < 0) throw new Error('قسمٌ «' + k + '» ليس في ترتيبِ الأقسام');
    if (!R.label[k]) throw new Error('قسمٌ «' + k + '» بلا عنوانٍ عربيّ');
    R.bank[k].forEach((q, j) => {
      if (!Array.isArray(q) || typeof q[0] !== 'string' || !Array.isArray(q[1]) ||
          q[1].length < 3 || !q[2]) throw new Error('بندٌ معطوبٌ: ' + k + ' #' + (j + 1));
    });
  }

  const topics = items(R);

  /* ولا يخرج قسمٌ ناقصٌ ولا يسقط حرفٌ من الورقة: كلُّ عنوانٍ في
     الورقةِ يقع في قسمٍ واحدٍ لا أكثرَ ولا أقلّ */
  const covered = [].concat(...PARTS.map(p => p[2]));
  for (const k of R.sections)
    if (covered.filter(x => x === k).length !== 1)
      throw new Error('القسمُ «' + k + '» ليس في قسمٍ واحدٍ من الثلاثة');

  const browser = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium' });
  const pg = await (await browser.newContext()).newPage();
  const made = [];
  for (const solved of [false, true]){
    const nm = 'math9-wiz' + (solved ? '-answers' : '');
    await pg.setContent(build(R, topics, solved), { waitUntil: 'load' });
    await pg.pdf({ path: path.join(OUTDIR, nm + '.pdf'), format: 'A4', printBackground: true });
    made.push(nm + '.pdf');

    for (const [slug, title, keys] of PARTS){
      const sub = topics.filter(t => keys.some(k => (R.label[k] || k) === t.topic));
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
