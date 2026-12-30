/* يولّد نماذجَ النهائيِّ في الإنجليزيّ ملفَّاتِ PDF للطباعة — محلولةً
 * وغيرَ محلولة.
 *
 * طلبُ الأب (٣٠ ديسمبرَ ٢٠٢٦): «ثبتها الحين · وارسلي منها بي دي اف ·
 * ولا تتاخر» — واختبارُ حسنٍ في اليومِ التالي.
 *
 * ولِمَ مولَّدٌ لا مكتوبٌ بيد: الورقةُ المطبوعةُ تبقى في يدِه، فلو
 * نُسخت الأسئلةُ إلى ملفٍّ آخرَ لتخالف المطبوعُ الشاشةَ أوّلَ تعديلٍ
 * في البنك — فيراجع من ورقةٍ ويُختبَر على غيرِها. فالبنكُ واحدٌ
 * (fin-en9.js) والشاشةُ والورقُ يقرآن منه.
 *
 * وخلطُ الخياراتِ بقرعةٍ مبذورةٍ (seed) لا عشوائيّة: النسخةُ المحلولةُ
 * والخاليةُ يجب أن تتطابقا سؤالًا بسؤالٍ وخيارًا بخيار، وإلّا صار
 * المفتاحُ على ورقةٍ غيرِ التي بيدِ الطالب.
 *
 * التشغيل:
 *   NODE_PATH=/opt/node22/lib/node_modules node tools/gen-fin-pdf.js
 */
'use strict';
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');

const ROOT = path.join(__dirname, '..');
const OUTDIR = path.join(ROOT, 'pdf');

/* ─── البنكُ يُقرأ بتشغيلِ ملفِّه لا بعدِّ الأقواسِ في نصِّه ─── */
function readBank(){
  const w = {};
  new Function('window', fs.readFileSync(path.join(ROOT, 'fin-en9.js'), 'utf8'))(w);
  const F = w.FIN_EN9;
  if (!F || !F.bank || !F.meta || !Array.isArray(F.meta.order))
    throw new Error('بنكُ نماذجِ النهائيِّ لا يُقرأ (fin-en9.js)');
  return F;
}

/* قرعةٌ مبذورة: النسختانِ تتطابقان، والجوابُ لا يبقى أوّلَ الخيارات */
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
/* رقمانِ بينهما فاصلٌ محايد يضمُّهما اتّجاهُ النصِّ في عددٍ واحد، و<bdi> تقطعه */
const ARB = n => '<bdi>' + AR(n) + '</bdi>';
const LET = ['أ', 'ب', 'ج', 'د'];

const CSS = `
  @page { size: A4; margin: 13mm 11mm 14mm; }
  *{ box-sizing:border-box }
  body{ font-family:"FreeSerif","DejaVu Sans",sans-serif; color:#14202b; margin:0; line-height:1.85; font-size:10.5pt }
  .cover{ text-align:center; padding:3mm 0 3mm; border-bottom:2.5px solid #4f46e5; margin-bottom:4mm }
  .cover h1{ margin:0 0 1.5mm; font-size:17pt; color:#3730a3 }
  .cover .sub{ font-size:10pt; color:#5b6b78 }
  .cover .key{ display:inline-block; margin-top:2mm; background:#3730a3; color:#fff;
               padding:1mm 4mm; border-radius:2mm; font-size:10pt; font-weight:700 }
  .name{ display:flex; gap:6mm; margin:3mm 0 4mm; font-size:10.5pt; color:#334 }
  .name span{ flex:1; border-bottom:1px dotted #90a0ad; padding-bottom:1mm }
  h2{ font-size:12pt; color:#4f46e5; margin:5mm 0 2mm; padding-bottom:1mm;
      border-bottom:1.5px solid #dcdffa; page-break-after:avoid }
  .box{ margin:0 0 3mm; padding:2.4mm 3mm; background:#f5f6fd; border-radius:2mm;
        border-right:3px solid #4f46e5; page-break-inside:avoid }
  .q{ margin:0 0 2.6mm; page-break-inside:avoid }
  .q .st{ font-weight:700 }
  .q .st .n{ color:#4f46e5 }
  .opts{ display:grid; grid-template-columns:1fr 1fr; gap:0.8mm 4mm; margin:1mm 0 0; padding-right:6mm }
  .opt{ padding:0.6mm 1.6mm; border-radius:1.5mm }
  .opt .l{ color:#5b6b78; font-weight:700 }
  .ok{ background:#e6e8fb; border:1px solid #4f46e5 }
  .ok .l{ color:#3730a3 }
  .why{ margin:1.2mm 6mm 0 0; padding:1.4mm 2.6mm; background:#f6f7fb;
        border-right:2.5px solid #4f46e5; border-radius:1.5mm; font-size:9.5pt; color:#334 }
  /* اللاتينيُّ داخلَ فقرةٍ عربيّةٍ يُعزَل، وإلّا انقلب ترتيبُه */
  .en{ direction:ltr; unicode-bidi:isolate; font-family:"DejaVu Sans",sans-serif }
  .blk{ direction:ltr; text-align:left; unicode-bidi:isolate; font-family:"DejaVu Sans",sans-serif }
  .foot{ margin-top:5mm; padding-top:2mm; border-top:1px solid #e4e9ee;
         color:#5b6b78; font-size:8.5pt; text-align:center; page-break-before:avoid }
  .brk{ page-break-before:always }
`;

function esc(s){ return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'); }
/* نصوصُ البنكِ تحمل <b> و<span class='ltr'> من الموقعِ نفسِه، فتُمرَّر
   كما هي ويُهرَّب ما سواها — فلا نطبع وسمًا نصًّا ولا نفتح بابًا لوسمٍ غريب */
function rich(t){
  return esc(t)
    .replace(/&lt;(\/?)b&gt;/g, '<$1b>')
    .replace(/&lt;br&gt;/g, '<br>')
    .replace(/&lt;span class=['"]ltr['"]&gt;/g, '<span class="en">')
    .replace(/&lt;\/span&gt;/g, '</span>')
    /* فاصلُ الموقعِ « · » نقطةٌ مرفوعةٌ تشبه الصفرَ العربيَّ في خطِّ
       الطباعة، فتُبدَّل هنا وحدَها بنقطةٍ مملوءةٍ لا تلتبس */
    .replace(/ · /g, ' • ');
}

/* بنودُ نموذجٍ بترتيبِ الورقةِ — لا بترتيبِ الشاشةِ المخلوط: الورقةُ
   تُقرأ قسمًا قسمًا كما تُسلَّم في القاعة. والخياراتُ وحدَها تُخلَط. */
/* ⚠️ ومجرىً واحدٌ للنموذجِ كلِّه لا بذرةٌ لكلِّ بندٍ على حدة: جُرِّبت
   البذرةُ لكلِّ بندٍ (بذرة + رقمُ السؤالِ × ٩٧) فخرج الجوابُ في
   الخيارِ «د» في سبعةِ بنودٍ متتالية — لأنّ المولِّدَ الخطّيَّ بِبذورٍ
   متقاربةٍ يعطي أوّلَ قيمةٍ متقاربة. والمجرى الواحدُ يُبقي النسختَين
   متطابقتَين (الترتيبُ ثابت) ويكسر هذا التتابع. */
function modelItems(F, m){
  const b = F.bank[m], out = [];
  let g = 0, seed = 0;
  for (const c of m) seed = (seed * 131 + c.charCodeAt(0)) >>> 0;
  /* وتُجرَّب البذورُ حتّى تتوازن مواضعُ الجواب: أربعُ مواضعَ لا يَشِذُّ
     واحدٌ منها عن الربعِ شذوذًا بيّنًا، ولا يتكرّر موضعٌ أكثرَ من ثلاثِ
     مرّاتٍ متتالية — وإلّا حَلَّها من عدَّ «د · د · د» بلا قراءة.
     والبحثُ ثابتٌ (يبدأ من البذرةِ نفسِها كلَّ مرّة) فالنسختانِ
     المحلولةُ والخاليةُ تخرجان متطابقتَين. */
  const trial = s => {
    const rr = rng(s); for (let i = 0; i < 20; i++) rr();
    const pos = [0, 0, 0, 0]; let run = 1, mx = 1, prev = -1, tot = 0;
    for (const k of F.sections){
      if (!b[k]) continue;
      for (const q of b[k]){
        const o = shuf(q[1], rr), a = o.indexOf(q[1][0]);
        if (q[1].length >= 4){ pos[a]++; tot++; if (a === prev){ run++; if (run > mx) mx = run; } else run = 1; prev = a; }
      }
    }
    const lo = Math.floor(tot / 4 * 0.6), hi = Math.ceil(tot / 4 * 1.4);
    return mx <= 3 && pos.every(x => x >= lo && x <= hi);
  };
  let s0 = seed * 2654435761 + 12345, tries = 0;
  while (!trial(s0) && tries < 4000){ s0 = (Math.imul(s0, 1103515245) + 54321) >>> 0; tries++; }
  if (tries >= 4000) throw new Error('لم تُوجد بذرةٌ متوازنةُ المواضعِ للنموذج «' + m + '»');
  const r = rng(s0);
  for (let i = 0; i < 20; i++) r();            /* إحماءُ المجرى */
  for (const k of F.sections){
    if (!b[k] || !b[k].length) continue;
    const qs = b[k].map(q => {
      const o = shuf(q[1], r);
      return { stem:q[0], opts:o, ans:o.indexOf(q[1][0]), why:q[2] };
    });
    g += qs.length;
    out.push({ topic:F.label[k] || k, qs });
  }
  return { topics:out, n:g };
}

function modelHtml(F, m, solved, startNo){
  const md = F.meta[m], M = modelItems(F, m);
  let n = startNo || 0;
  let h = '<div class="cover"><h1>📄 ' + esc(md.name) + '</h1>' +
    '<div class="sub">' + rich(md.src) + ' — ' + ARB(M.n) + ' بندًا</div>' +
    (solved ? '<div class="key">نموذجُ الإجابة — للمصحِّح</div>' : '') + '</div>';
  if (!solved)
    h += '<div class="name"><span>الاسم:</span><span>التاريخ:</span><span>الدرجة:</span></div>';

  if (md.comp) h += '<div class="box blk">' + rich(md.comp) + '</div>';
  if (md.pass) h += '<div class="box blk">' + rich(md.pass) + '</div>';

  for (const t of M.topics){
    h += '<h2>' + esc(t.topic) + '</h2>';
    for (const q of t.qs){
      n++;
      h += '<div class="q"><div class="st"><span class="n">' + AR(n) + '.</span> ' +
        '<span class="en">' + rich(q.stem) + '</span></div>' +
        '<div class="opts">' +
        q.opts.map((o, j) =>
          '<div class="opt' + (solved && j === q.ans ? ' ok' : '') + '">' +
          '<span class="l">' + LET[j] + '.</span> <span class="en">' + rich(o) + '</span>' +
          (solved && j === q.ans ? ' ✔' : '') + '</div>').join('') +
        '</div>' +
        (solved ? '<div class="why">' + rich(q.why) + '</div>' : '') +
        '</div>';
    }
  }
  h += '<div class="foot">' + esc(md.name) + ' — ' +
    (solved ? 'نموذج الإجابة' : 'ورقة الطالب') +
    ' — مولَّدة من بنك الموقع (tools/gen-fin-pdf.js)</div>';
  return { html:h, n:M.n };
}

function page(body, title){
  return '<!doctype html><html lang="ar" dir="rtl"><head><meta charset="utf-8">' +
    '<title>' + esc(title) + '</title><style>' + CSS + '</style></head><body>' +
    body + '</body></html>';
}

(async () => {
  if (!fs.existsSync(OUTDIR)) fs.mkdirSync(OUTDIR, { recursive: true });
  const F = readBank();

  /* ═══ لا تُطبَع ورقةٌ من بنكٍ ناقص ═══════════════════════════════
     لو خرج نموذجٌ بلا قسمٍ من أقسامِه ظنَّ حسنٌ أنّه غطّى الورقةَ وقد
     فاته قسم — والورقةُ أسوأُ من الشاشةِ هنا لأنّها تبقى في يدِه. */
  for (const m of F.meta.order){
    const b = F.bank[m];
    if (!b) throw new Error('النموذج «' + m + '» في الفهرسِ وليس في البنك');
    for (const k of Object.keys(b)){
      if (F.sections.indexOf(k) < 0) throw new Error('قسمٌ «' + k + '» في «' + m + '» ليس في ترتيبِ الأقسام');
      b[k].forEach((q, j) => {
        if (!Array.isArray(q) || typeof q[0] !== 'string' || !Array.isArray(q[1]) ||
            q[1].length < 2 || !q[2]) throw new Error('بندٌ معطوبٌ: ' + m + '/' + k + ' #' + (j + 1));
      });
    }
    if (!F.meta[m] || !F.meta[m].name) throw new Error('النموذج «' + m + '» بلا رأسٍ في meta');
  }

  const browser = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium' });
  const pg = await (await browser.newContext()).newPage();
  const made = [];
  let total = 0;

  for (const solved of [false, true]){
    const parts = [];
    let no = 0, i = 0;
    for (const m of F.meta.order){
      i++;
      const one = modelHtml(F, m, solved, 0);
      if (!solved) total += one.n;
      const nm = 'en9-fin-model-' + i + (solved ? '-answers' : '');
      await pg.setContent(page(one.html, F.meta[m].name), { waitUntil: 'load' });
      await pg.pdf({ path: path.join(OUTDIR, nm + '.pdf'), format: 'A4', printBackground: true });
      made.push(nm + '.pdf');
      /* والمجموعُ ترقيمُه متّصلٌ من أوّلِ نموذجٍ إلى آخرِه */
      const all = modelHtml(F, m, solved, no);
      no += all.n;
      parts.push((parts.length ? '<div class="brk"></div>' : '') + all.html);
    }
    const nm = 'en9-fin-all' + (solved ? '-answers' : '');
    await pg.setContent(page(parts.join(''), 'نماذج النهائي — الإنجليزي'), { waitUntil: 'load' });
    await pg.pdf({ path: path.join(OUTDIR, nm + '.pdf'), format: 'A4', printBackground: true });
    made.push(nm + '.pdf');
    console.log((solved ? '🔑 المحلولة' : '📄 الخالية') + ': ' + (F.meta.order.length + 1) + ' ملفًّا');
  }

  await browser.close();

  const mf = path.join(OUTDIR, 'manifest.json');
  const old = fs.existsSync(mf) ? JSON.parse(fs.readFileSync(mf, 'utf8')) : {};
  old.en9fin = {
    generated: new Date().toISOString(),
    models: F.meta.order.length,
    questions: total,
    files: made
  };
  fs.writeFileSync(mf, JSON.stringify(old, null, 1) + '\n');
  console.log('\nالمولَّد: ' + made.length + ' ملفًّا في pdf/ · ' + total + ' بندًا');
})();
