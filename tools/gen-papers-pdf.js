/* يولّد نماذجَ «أوراق المعلّم» ملفّاتِ PDF للطباعة — محلولةً وغيرَ محلولة.
 *
 * طلبُ الأب (٥ ديسمبر ٢٠٢٦): «ارسل لي النماذج السبعة بي دي اف ·
 * محلوله · وغير محلوله · عشان اطبعها كذلك».
 *
 * ولِمَ مولَّدٌ لا مكتوبٌ بيد: الورقةُ المطبوعةُ تبقى في يدِ حسنٍ
 * أسابيع، فلو نُسخت الأسئلةُ إلى ملفٍّ آخرَ لتخالف المطبوعُ الشاشةَ
 * أوّلَ تعديلٍ في البنك — فيُراجع من ورقةٍ ويُختبَر على غيرِها.
 *
 * ═══ والقسمةُ تُقرأ من الصفحةِ لا تُكتَب هنا ═══════════════════════
 * «النموذج ٣» في الورقةِ يجب أن يكون «النموذج ٣» في الشاشةِ بعينِه،
 * وإلّا ضاع المقصودُ من الترقيم (ألّا يفوت سؤال). فتُستخرَج WRQ_N
 * ودالّةُ wrqPart من science9.html وتُشغَّل كما هي — فإن تغيّرت هناك
 * تبعتها الورقةُ، وإن لم تُقرَأ وقف التوليدُ ولم يُسلَّم ملفٌّ مكذوب.
 *
 * وخلطُ الخياراتِ هنا بقرعةٍ مبذورةٍ (seed) لا عشوائيّة: فالنسخةُ
 * المحلولةُ والنسخةُ الخاليةُ يجب أن تتطابقا سؤالًا بسؤالٍ وخيارًا
 * بخيار، وإلّا صار مفتاحُ الإجابةِ على ورقةٍ غيرِ التي بيدِ الطالب.
 *
 * التشغيل:
 *   NODE_PATH=/opt/node22/lib/node_modules node tools/gen-papers-pdf.js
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
  new Function('window', fs.readFileSync(path.join(ROOT, 'sci9-papers.js'), 'utf8'))(w);
  if (!w.SCI9_PAPERS || !w.SCI9_PAPERS.bank) throw new Error('بنكُ أوراقِ المعلّم لا يُقرأ');
  return w.SCI9_PAPERS;
}

/* ─── القسمةُ تُستخرَج من الصفحةِ وتُشغَّل كما هي ─── */
function readSplit(){
  const src = fs.readFileSync(path.join(ROOT, 'science9.html'), 'utf8');
  const n = /var WRQ_N\s*=\s*(\d+);/.exec(src);
  const f = /function wrqPart\(len, i\)\{[\s\S]*?\n  \}/.exec(src);
  if (!n || !f) throw new Error('قسمةُ النماذج (WRQ_N / wrqPart) لا تُقرأ من science9.html');
  const N = +n[1];
  const part = new Function('WRQ_N', f[0] + '; return wrqPart;')(N);
  return { N, part };
}

/* قرعةٌ مبذورةٌ: النسختانِ تتطابقان، والجوابُ لا يبقى أوّلَ الخيارات */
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
/* ═══ كلُّ رقمٍ يُعزَل وحدَه ═══════════════════════════════════════
   رقمانِ عربيّانِ بينهما فاصلٌ محايد (· أو مسافة) يَضمُّهما اتّجاهُ
   النصِّ في عددٍ واحد، فخرج السطرُ أوّلَ مرّةٍ «النموذج ١ من ٣٢٠٧
   سؤالًا ... ٥٠٠ درجة» وصوابُه «من ٧ · ٣٢ سؤالًا ... ٥٠ درجة».
   و<bdi> تقطع الضمَّ فيبقى كلُّ رقمٍ على حالِه. */
const ARB = n => '<bdi>' + AR(n) + '</bdi>';
const LET = ['أ', 'ب', 'ج', 'د'];
/* الأعدادُ الصغيرةُ بلفظِها لا برقمِها حيثُ تجاور رقمًا آخر */
const WORD = n => ({1:'مقاليٌّ واحد',2:'مقاليّان',3:'ثلاثة',4:'أربعة',5:'خمسة',6:'ستّة',7:'سبعة'}[n] || AR(n));

const CSS = `
  @page { size: A4; margin: 13mm 11mm 14mm; }
  *{ box-sizing:border-box }
  body{ font-family:"FreeSerif","DejaVu Sans",sans-serif; color:#14202b; margin:0; line-height:1.85; font-size:10.5pt }
  .cover{ text-align:center; padding:3mm 0 3mm; border-bottom:2.5px solid #0d9488; margin-bottom:4mm }
  .cover h1{ margin:0 0 1.5mm; font-size:18pt; color:#115e59 }
  .cover .sub{ font-size:11pt; color:#5b6b78 }
  .cover .key{ display:inline-block; margin-top:2mm; background:#115e59; color:#fff;
               padding:1mm 4mm; border-radius:2mm; font-size:10pt; font-weight:700 }
  .name{ display:flex; gap:6mm; margin:3mm 0 4mm; font-size:10.5pt; color:#334 }
  .name span{ flex:1; border-bottom:1px dotted #90a0ad; padding-bottom:1mm }
  h2{ font-size:12pt; color:#0d9488; margin:5mm 0 2mm; padding-bottom:1mm;
      border-bottom:1.5px solid #d6e2e6; page-break-after:avoid }
  .q{ margin:0 0 2.6mm; page-break-inside:avoid }
  .q .st{ font-weight:700 }
  .q .st .n{ color:#0d9488 }
  .opts{ display:grid; grid-template-columns:1fr 1fr; gap:0.8mm 4mm; margin:1mm 0 0; padding-right:6mm }
  .opt{ padding:0.6mm 1.6mm; border-radius:1.5mm }
  .opt .l{ color:#5b6b78; font-weight:700 }
  .ok{ background:#d8f3ee; border:1px solid #0d9488 }
  .ok .l{ color:#0f766e }
  .why{ margin:1.2mm 6mm 0 0; padding:1.4mm 2.6mm; background:#f5f8f9;
        border-right:2.5px solid #0d9488; border-radius:1.5mm; font-size:9.5pt; color:#334 }
  .ess{ margin:0 0 4mm; page-break-inside:avoid }
  .ess .st{ font-weight:700 }
  .lines div{ border-bottom:1px dotted #90a0ad; height:7.5mm }
  .model{ margin:1.2mm 6mm 0 0; padding:2mm 3mm; background:#f5f8f9;
          border-right:2.5px solid #0d9488; border-radius:1.5mm; font-size:9.8pt }
  /* اللاتينيُّ داخلَ فقرةٍ عربيّةٍ يُعزَل، وإلّا انقلب ترتيبُه */
  .en{ direction:ltr; unicode-bidi:isolate; font-family:"DejaVu Sans",sans-serif }
  .foot{ margin-top:5mm; padding-top:2mm; border-top:1px solid #e4e9ee;
         color:#5b6b78; font-size:8.5pt; text-align:center; page-break-before:avoid }
`;

function esc(s){ return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'); }
/* نصوصُ البنكِ تحمل <b> و<span class="en"> من الموقعِ نفسِه، فتُمرَّر
   كما هي ويُهرَّب ما سواها — فلا نطبع وسمًا نصًّا ولا نفتح بابًا لوسمٍ غريب */
function rich(t){
  return esc(t)
    .replace(/&lt;(\/?)b&gt;/g, '<$1b>')
    .replace(/&lt;br&gt;/g, '<br>')
    .replace(/&lt;span class="en"&gt;/g, '<span class="en">')
    .replace(/&lt;\/span&gt;/g, '</span>')
    /* ═══ نقطةُ الفصلِ تُبدَّل في المطبوعِ وحدَه ═══════════════════
       فاصلُ الموقعِ « · » نقطةٌ صغيرةٌ مرفوعة، وهي صورةُ الصفرِ
       العربيِّ (٠) بعينِها في خطِّ الطباعة — فقرأ السطرُ «عددُ
       البروتونات ٠ عددُ النيوترونات». والموقعُ لا يُمَسّ (خطُّه
       يفرّقهما)، وإنّما تُبدَّل هنا بنقطةٍ مملوءةٍ لا تلتبس. */
    .replace(/ · /g, ' • ');
}

/* أسئلةُ نموذجٍ بعينِه — مرتّبةٌ بالموضوعِ لتُقرأ ورقةً، وثابتةٌ
   بين النسختَين لأنّ القرعةَ مبذورةٌ برقمِ النموذجِ ورقمِ السؤال */
function modelItems(P, split, i){
  const out = [];
  let g = 0;
  for (const k of Object.keys(P.bank)){
    const r = split.part(P.bank[k].length, i);
    const qs = P.bank[k].slice(r[0], r[1]).map((q, j) => {
      const o = shuf(q[1], rng(i * 100003 + (g + j) * 97 + 7));
      return { stem: q[0], opts: o, ans: o.indexOf(q[1][0]), why: q[2] };
    });
    g += qs.length;
    out.push({ topic: P.label[k], qs });
  }
  const ess = Object.keys(P.bank).map((k, j) => {
    const b = P.essay[k] || [];
    return b.length ? Object.assign({ topic: P.label[k] }, b[(i + j) % b.length]) : null;
  }).filter(Boolean);
  return { topics: out, ess, mcq: out.reduce((a, t) => a + t.qs.length, 0) };
}

function build(P, split, i, solved){
  const M = modelItems(P, split, i);
  const total = M.mcq + M.ess.length * 3;
  let n = 0;
  let h = '<div class="cover"><h1>📄 أوراق معلّم العلوم — ثالث متوسط</h1>' +
    /* ولا نقطةَ فاصلةً بين رقمَين: الصفرُ في العربيّةِ نقطةٌ (٠)، فخرج
       السطرُ أوّلَ مرّةٍ «من ٣٢٠٧ سؤالًا» وقارئُه لا يدري أعددٌ هو أم
       رقمانِ بينهما فاصل. فالفاصلُ شَرطةٌ، والمقاليّاتُ بلفظِها. */
    '<div class="sub">النموذج ' + ARB(i + 1) + ' من ' + ARB(split.N) + ' — فيه ' +
    ARB(M.mcq) + " سؤالَ اختيارٍ و" + WORD(M.ess.length) + ' مقاليّات — مجموعُها ' +
    ARB(total) + ' درجة</div>' +
    (solved ? '<div class="key">نموذجُ الإجابة — للمصحِّح</div>' : '') + '</div>';
  if (!solved)
    h += '<div class="name"><span>الاسم:</span><span>التاريخ:</span><span>الدرجة:</span></div>';

  for (const t of M.topics){
    h += '<h2>' + esc(t.topic) + '</h2>';
    for (const q of t.qs){
      n++;
      h += '<div class="q"><div class="st"><span class="n">' + AR(n) + '.</span> ' + rich(q.stem) + '</div>' +
        '<div class="opts">' +
        q.opts.map((o, j) =>
          '<div class="opt' + (solved && j === q.ans ? ' ok' : '') + '">' +
          '<span class="l">' + LET[j] + '.</span> ' + rich(o) +
          (solved && j === q.ans ? ' ✔' : '') + '</div>').join('') +
        '</div>' +
        (solved ? '<div class="why">' + rich(q.why) + '</div>' : '') +
        '</div>';
    }
  }

  h += '<h2>الأسئلة المقالية — ثلاثُ درجاتٍ لكلٍّ</h2>';
  for (const e of M.ess){
    n++;
    h += '<div class="ess"><div class="st"><span class="n">' + ARB(n) + '.</span> ' + rich(e.stem) + '</div>' +
      (solved ? '<div class="model">' + rich(e.model) + '</div>'
              : '<div class="lines">' + '<div></div>'.repeat(6) + '</div>') +
      '</div>';
  }

  h += '<div class="foot">النموذج ' + ARB(i + 1) + ' من ' + ARB(split.N) +
    ' — أوراق معلّم العلوم — ' + (solved ? 'نموذج الإجابة' : 'ورقة الطالب') +
    ' — مولَّدة من بنك الموقع (tools/gen-papers-pdf.js)</div>';

  return '<!doctype html><html lang="ar" dir="rtl"><head><meta charset="utf-8">' +
    '<title>' + esc('النموذج ' + AR(i + 1)) + '</title><style>' + CSS + '</style></head><body>' +
    h + '</body></html>';
}

(async () => {
  if (!fs.existsSync(OUTDIR)) fs.mkdirSync(OUTDIR, { recursive: true });
  const P = readBank();
  const split = readSplit();

  /* ═══ القسمةُ تامّةٌ أو لا تُطبَع ورقة ═══════════════════════════
     مقصودُ الترقيمِ ألّا يفوت سؤال، فلو خرجت ورقةٌ من قسمةٍ ناقصةٍ
     كان الورقُ أسوأَ من الشاشة: يظنُّ الأبُ أنّه غطّى البنكَ وقد فاته. */
  for (const k of Object.keys(P.bank)){
    const len = P.bank[k].length, seen = new Array(len).fill(0);
    for (let i = 0; i < split.N; i++){
      const r = split.part(len, i);
      for (let j = r[0]; j < r[1]; j++) seen[j]++;
    }
    const miss = seen.filter(x => x !== 1).length;
    if (miss) throw new Error('قسمةُ بنكِ «' + k + '» ليست تامّة: ' + miss + ' سؤالًا');
  }

  const browser = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium' });
  const pg = await (await browser.newContext()).newPage();
  const made = [];
  for (let i = 0; i < split.N; i++){
    for (const solved of [false, true]){
      const nm = 'sci9-model-' + (i + 1) + (solved ? '-answers' : '');
      await pg.setContent(build(P, split, i, solved), { waitUntil: 'load' });
      await pg.pdf({ path: path.join(OUTDIR, nm + '.pdf'), format: 'A4', printBackground: true });
      made.push(nm + '.pdf');
    }
    const M = modelItems(P, split, i);
    console.log('✅ النموذج ' + AR(i + 1) + ': ' + M.mcq + ' اختيار + ' +
                M.ess.length + ' مقالي = ' + (M.mcq + M.ess.length * 3) + ' درجة');
  }
  await browser.close();

  const mf = path.join(OUTDIR, 'manifest.json');
  const old = fs.existsSync(mf) ? JSON.parse(fs.readFileSync(mf, 'utf8')) : {};
  old.sci9papers = {
    generated: new Date().toISOString(), models: split.N,
    questions: Object.keys(P.bank).reduce((a, k) => a + P.bank[k].length, 0),
    files: made
  };
  fs.writeFileSync(mf, JSON.stringify(old, null, 1) + '\n');
  console.log('\nالمولَّد: ' + made.length + ' ملفًّا في pdf/');
})();
