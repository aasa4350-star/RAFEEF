/* ═════════════════════════════════════════════════════════════════
   gen-chapter-paper-pdf.js — ورقةُ فصلٍ واحدٍ لحسن، موزونةٌ بأخطائِه
   ═════════════════════════════════════════════════════════════════
   حلَّ حسنٌ الورقةَ الوزاريّةَ في ٢ يناير ٢٠٢٧ فكانت ١٨ من ٤٠،
   واختبارُه غدًا. فطُبِعت له ورقةُ الفصلِ الأضعفِ وحدَه، ثمّ طلب
   الأبُ الذي يليه — فصارت الأداةُ تأخذ الفصلَ وسيطًا بدل أن تُنسَخ.

   ═══ والأبوابُ موزونةٌ بأخطائِه لا بترتيبِ الكتاب ══════════════
   لكلِّ فصلٍ خطّتُه في CHAPTERS أدناه، وفيها عددُ بنودِ كلِّ درسٍ
   موزونًا بمواضعِ سقوطِه في الورقةِ الوزاريّة — وفي رأسِ ورقةِ
   الطالبِ صندوقُ القواعدِ التي أخطأها بعينِها.

   ═══ ولا يتكرّر بندٌ بين نموذجٍ وآخر ═══════════════════════════
   تُحفَظ بصماتُ ما طُبِع لكلِّ فصلٍ في ملفِّه (chapter-recent-<c>.json)
   ويُتفادى في الطباعةِ التالية، وتُرقَّم النماذج.

   ═══ وكلُّ بندٍ يُفحَص قبل أن يُطبَع ═══════════════════════════
   متنٌ وأربعةُ خياراتٍ لا يتكرّر فيها خيارٌ وفهرسُ صوابٍ في المدى
   وشرح — وإلّا لم تُطبَع الورقة. ولا سؤالَ يحتاج رسمًا.

   التشغيل:  node tools/gen-chapter-paper-pdf.js c2
             node tools/gen-chapter-paper-pdf.js c3
   ═════════════════════════════════════════════════════════════════ */
'use strict';
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');

const ROOT = path.join(__dirname, '..');
const OUTDIR = path.join(ROOT, 'pdf');
const { runPage } = require('./page-run.js');

const AR = n => String(n).split('').map(d => '٠١٢٣٤٥٦٧٨٩'[+d] || d).join('');
const ARB = n => '<bdi>' + AR(n) + '</bdi>';
const LET = ['أ', 'ب', 'ج', 'د'];
const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const rich = t => String(t == null ? '' : t).replace(/ · /g, ' • ');

/* لكلِّ فصلٍ: عنوانُه · صندوقُ قواعدِه · أبوابُه (اسمٌ · مجموعةُ
   مولّداتِه في math9.html · عددُ بنودِه) */
const CHAPTERS = {
  c2: {
    title: 'الفصل الثاني — العلاقات والدوال الخطية',
    /* أخطأ صباحَ ٢ يناير: ٩ المعدَّل · ١٠ الصورة القياسية · ١٢ الميل
       من نقطتَين · ١٣ رتبةُ الحدّ · ١٤ المجال · ١٦ موقعُ النقطة */
    plan: [
      ["٢-١ العلاقات والمستوى الإحداثي",       "R1", 5],
      ["٢-٢ الدوال",                           "R2", 2],
      ["٢-٣ تمثيل المعادلات والصورة القياسية", "R3", 4],
      ["٢-٤ الحل بيانيًّا وأصفار الدالة",       "R4", 2],
      ["٢-٥ معدل التغير والميل",               "R5", 5],
      ["٢-٦ المتتابعات الحسابية",              "R6", 2]
    ],
    tip:
      '<b>قبل أن تبدأ — أربعُ قواعدَ سقطتَ فيها:</b><br>' +
      '• <b>معدَّلُ التغيُّر</b> = التغيُّر في العمودِ الثاني ÷ التغيُّر في الأوّل — لا تأخذ رقمًا من الجدولِ كما هو.<br>' +
      '• <b>المتتابعة</b>: إن سُئلت عن <b>الرتبة</b> فالجوابُ ترتيبُ الحدِّ لا قيمتُه.<br>' +
      '• <b>المجال</b> = الإحداثيّاتُ <b>السينيّة</b> (الأولى من كلِّ زوج)، و<b>المدى</b> الصاديّة.<br>' +
      '• <b>موقعُ النقطة</b>: سينيُّها صفرٌ ⇐ على المحور <b>الصاديّ</b>، وصاديُّها صفرٌ ⇐ على <b>السينيّ</b>.<br>' +
      '• وفي <b>الميل</b> و<b>الصورةِ القياسيّة</b> راقب الإشارةَ عند النقل.'
  },
  c4: {
    title: 'الفصل الرابع — المتباينات الخطية',
    /* أخطأ صباحَ ٢ يناير خمسةً من ثمانية: ٢٥ «كلُّ الأعدادِ الحقيقيّة» ·
       ٢٦ قلَب الاتجاهَ بلا سبب · ٢٧ القيمةُ المطلقةُ بـ«أو» · ٣٠ عددُ
       البرمجيّاتِ صحيحٌ لا كسر · ٣١ لم يعكس الاتجاهَ عند القسمةِ على
       سالب. وأصاب ٢٨ و٢٩ و٣٢. */
    plan: [
      ["٤-١ الجمع والطرح",        "V1", 4],
      ["٤-٢ الضرب والقسمة",       "V2", 6],
      ["٤-٣ المتعددة الخطوات",    "V3", 5],
      ["٤-٤ المتباينات المركبة",  "V4", 2],
      ["٤-٥ القيمة المطلقة",      "V5", 3]
    ],
    tip:
      '<b>قبل أن تبدأ — خمسُ قواعدَ سقطتَ فيها:</b><br>' +
      '• عند الضربِ أو القسمةِ على <b>عددٍ سالب</b> يُعكَس اتجاهُ المتباينة — ' +
      'وعند الجمعِ والطرحِ <b>لا يتغيّر أبدًا</b>.<br>' +
      '• إن اختفى المتغيّرُ من الطرفَين: جملةٌ <b>صحيحة</b> ⇐ كلُّ الأعدادِ الحقيقيّة، ' +
      'وجملةٌ <b>خاطئة</b> ⇐ لا حلَّ لها (Ø).<br>' +
      '• <b>|س| &gt; عدد</b> ⇐ مركّبةٌ بـ«<b>أو</b>» (الطرفان)، و<b>|س| &lt; عدد</b> ⇐ بـ«<b>و</b>» (ما بينهما).<br>' +
      '• في المسألةِ اللفظيّة: العددُ <b>صحيحٌ</b> لا كسر — فالحلُّ أكبرُ عددٍ صحيحٍ يحقّقها.<br>' +
      '• «لا يقلّ عن» ⇐ <b>≥</b> و«لا يزيد على» ⇐ <b>≤</b>.'
  },

  axes: {
    title: 'السينيُّ والصاديّ · الأفقيُّ والرأسيّ',
    /* ورقةٌ لخطأٍ واحدٍ لا لدرس. في ورقةِ الميلِ (٢ يناير) أخطأ أربعًا،
       ثلاثٌ منها هذا الخلطُ بعينِه: ١١ قال رأسيًّا والصاديّان متساويان ·
       ١٥ قال صفرًا والسينيّان متساويان · ١٢ أخذ السينيَّ والمطلوبُ
       الصاديّ. ومن قبلُ في ورقةِ الفصلِ الثالث: ١ كتب (6 ، 0) والصوابُ
       (0 ، 6). وأصاب ١٤ و١٦ (غيرُ المعرّف) فالحفظُ عنده لجهةٍ واحدة. */
    plan: [
      /* الحالاتُ الأربعُ كلُّها حاضرةٌ بالاشتراطِ لا بالقرعة، والخامسُ حرّ */
      ["نوعُ الميل: أيُّهما أفقيٌّ وأيُّهما رأسيّ",  ["gSlopeType"], 5,
        ["^st:zero:", "^st:undef:", "^st:zero:", "^st:undef:", "^st:(pos|neg):"]],
      /* وصفرٌ وغيرُ معرّفٍ مناصفةً: الأوّلُ هو الذي يُخطئ فيه */
      ["أيُّ الإحداثيَّين يُساوى؟",                   ["gSlopeUnknownZero"], 5,
        ["^suz:z:", "^suz:u:", "^suz:z:", "^suz:u:", "^suz:z:"]],
      ["المقطعُ السينيُّ والمقطعُ الصاديّ",          ["gXIntercept","gYIntercept","gXInterceptSI","g31YIntPoint"], 5],
      ["لا تُبدِّلْ س بـ ص في قانونِ الميل",         ["gSlopeTwoPoints","gMissingCoord"], 3],
      ["المستقيماتُ الأفقيّةُ والرأسيّة",            ["g31LineTypes","g34HorizVertConcept"], 2]
    ],
    tip:
      '<b>قبل أن تبدأ — اقرأ هذه أربعَ مرّات:</b><br>' +
      '• <b>الصاديّان</b> متساويان ⇐ المستقيم <b>أفقيّ</b> ⇐ الميل <b>صفر</b> ' +
      '(البسط صفر، والقسمةُ على عددٍ جائزة).<br>' +
      '• <b>السينيّان</b> متساويان ⇐ المستقيم <b>رأسيّ</b> ⇐ الميل <b>غير معرّف</b> ' +
      '(المقام صفر، والقسمةُ على صفرٍ ممنوعة).<br>' +
      '• المقطع <b>السينيّ</b> يُؤخذ عند <b>ص = 0</b> وصورته <b>(س ، 0)</b>، ' +
      'والمقطع <b>الصاديّ</b> عند <b>س = 0</b> وصورته <b>(0 ، ص)</b>.<br>' +
      '• الزوجُ المرتَّب دائمًا <b>(س ، ص)</b> — السينيُّ أوّلًا، ولا يُقلَب.<br>' +
      '• الميل <b>م = (ص₂ − ص₁) ÷ (س₂ − س₁)</b>: الصاداتُ <b>فوق</b> والسيناتُ <b>تحت</b>.'
  },

  /* ورقةُ درسٍ واحدٍ لا فصل — ٢ يناير ٢٠٢٧ ═══════════════════════
     حلَّ حسنٌ نموذجَي الفصلِ الثاني فأصاب درسَ ٢-٥ كلَّه في الأوّلِ
     (٥ من ٥) وأخطأ منه ثلاثةً في الثاني — فالبابُ غيرُ مستقرٍّ عنده،
     ولو وقفنا عند النموذجِ الأوّلِ لظنَّنّاه أتقنه. فقال الأبُ:
     «ورقة الميل».
     وأبوابُها هنا مولّداتٌ بأعيانِها لا مجموعةُ درس: أكثرُها على
     «نوعِ الميل» و«قيمةِ المجهول» وهما موضعا خطئِه الاثنان. */
  t25: {
    title: 'الدرس ٢-٥ — معدل التغير والميل',
    plan: [
      ["معدَّل التغيُّر من جدول",        ["gRateOfChange", "gRateTable4"], 5],
      ["الميل من نقطتين",               ["gSlopeTwoPoints", "gMissingCoord"], 5],
      ["نوع الميل: أفقيٌّ ورأسيّ",       ["gSlopeType", "gSlopeUnknownZero"], 7],
      ["هل الدالة خطّية؟",               ["gLinearTable"], 3]
    ],
    tip:
      '<b>قبل أن تبدأ — الخلطُ الذي وقعتَ فيه مرّتين:</b><br>' +
      '• الصاديّانِ متساويان ⇐ المستقيمُ <b>أفقيّ</b> ⇐ الميلُ <b>صفر</b>.<br>' +
      '• السينيّانِ متساويان ⇐ المستقيمُ <b>رأسيّ</b> ⇐ الميلُ <b>غيرُ معرَّف</b> (قسمةٌ على صفر).<br>' +
      '• إن سُئلتَ عن قيمةٍ تجعل الميلَ <b>غيرَ معرَّف</b> فالمطلوبُ <b>السينيُّ</b> من النقطةِ الأخرى، ' +
      'وإن سُئلتَ عن <b>صفر</b> فالمطلوبُ <b>الصاديّ</b>.<br>' +
      '• <b>م = (ص₂ − ص₁) ÷ (س₂ − س₁)</b> — الصاداتُ فوقُ والسيناتُ تحت، ولا تبدّل.<br>' +
      '• معدَّلُ التغيُّر من جدولٍ = التغيُّر في العمودِ الثاني ÷ التغيُّر في الأوّل — <b>لا رقمًا منقولًا من الجدول</b>.'
  },
  c3: {
    title: 'الفصل الثالث — الدوال الخطية',
    /* أخطأ صباحَ ٢ يناير خمسةً من ثمانية: ١٧ و١٨ صيغةُ الميلِ ونقطة ·
       ١٩ الميلُ والمقطعُ من الصيغة · ٢٠ ميلُ الأفقيّ · ٢٤ إعادةُ
       الكتابةِ بصيغةِ الميلِ والمقطع. وأصاب ٢١ و٢٢ و٢٣. */
    plan: [
      ["٣-١ تمثيل المعادلات بصيغة الميل والمقطع", "T1", 7],
      ["٣-٢ كتابة المعادلات (ميل ومقطع)",          "T2", 4],
      ["٣-٣ كتابة المعادلات (ميل ونقطة)",          "T3", 6],
      ["٣-٤ التوازي والتعامد",                     "T4", 3]
    ],
    tip:
      '<b>قبل أن تبدأ — خمسُ قواعدَ سقطتَ فيها:</b><br>' +
      '• في <b>ص = م س + ب</b>: الميلُ معاملُ <b>س بإشارتِه</b>، والمقطعُ الصاديُّ هو العددُ المفرد.<br>' +
      '• المستقيمُ <b>الأفقيُّ</b> (ص = عدد) ميلُه <b>صفر</b>، و<b>الرأسيُّ</b> (س = عدد) ميلُه <b>غيرُ معرَّف</b>.<br>' +
      '• صيغةُ الميلِ ونقطة <b>ص − ص₁ = م(س − س₁)</b> — و<b>(س − (−3)) تعني (س + 3)</b>، فاحذر إشارةَ الطرح.<br>' +
      '• عند <b>إعادةِ الكتابة</b> بصيغةِ الميلِ والمقطع: اقسمْ <b>كلَّ حدٍّ</b> على معامِل ص، لا الحدَّ الأوّلَ وحدَه.<br>' +
      '• <b>المتوازيانِ</b> ميلاهما متساويان، و<b>المتعامدانِ</b> حاصلُ ضربِ ميلَيهما <b>−١</b>.'
  }
};

const CH = process.argv[2] || 'c2';
if (!CHAPTERS[CH]) throw new Error('فصلٌ غيرُ معروف: «' + CH + '» — المعروفُ: ' + Object.keys(CHAPTERS).join(' · '));
const PLAN = CHAPTERS[CH].plan;
const TITLE = CHAPTERS[CH].title;
const TIP = CHAPTERS[CH].tip;

function shuffle(a, r){
  const o = a.slice();
  for (let i = o.length - 1; i > 0; i--){ const j = Math.floor(r() * (i + 1)); [o[i], o[j]] = [o[j], o[i]]; }
  return o;
}
function rng(seed){
  let s = (seed >>> 0) || 1;
  return () => { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return s / 4294967296; };
}

/* ═══ ولا يتكرّر بندٌ بين نموذجٍ وآخر — ٢ يناير ٢٠٢٧ ══════════════
   طلب الأبُ نموذجًا ثانيًا للفصلِ نفسِه. والمولّداتُ تُخرِج أعدادًا
   جديدةً في كلِّ تشغيل، لكنّ بعضَ المولّداتِ قليلُ الحالاتِ فقد يعود
   متنٌ بعينِه. فتُحفَظ متونُ ما طُبِع ويُتفادى في الطباعةِ التالية —
   وهي ذاكرةُ math8.html وmath9.html نفسُها، منقولةً إلى الورق. */
const MEMFILE = path.join(__dirname, 'chapter-recent-' + CH + '.json');
/* والمقارنةُ على النصِّ المجرَّدِ لا على الوسومِ: الورقةُ المطبوعةُ
   لا وسمَ فيها، فتُقرأ ذاكرتُها من الملفِّ المطبوعِ نفسِه عند اللزوم. */
const plain = t => String(t).replace(/<[^>]+>/g, '')
  .replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&')
  .replace(/[\u200e\u200f\u061c]/g, '').replace(/\s+/g, ' ').trim();
/* ⚠️ والبصمةُ أرقامُ المتنِ لا حروفُه: الورقةُ المطبوعةُ تُقرأ بـ
   pdftotext فيخرج عربيُّها مشوَّشَ الحروف (العلاقات ← العالقات)،
   والأرقامُ تخرج سليمةً دائمًا. فبصمةُ السؤالِ أرقامُه بترتيبِها —
   وسؤالان من مولّدٍ واحدٍ بأرقامٍ واحدةٍ هما سؤالٌ واحد. */
const fp = t => (plain(t).match(/−?-?\d+(?:\.\d+)?/g) || []).join('|') || plain(t).slice(0, 40);
const MEM_MAX = 120;
function memRead(){
  try{ const j = JSON.parse(fs.readFileSync(MEMFILE, 'utf8'));
       return { n: j.n || 0, stems: Array.isArray(j.stems) ? j.stems : [] }; }
  catch(e){ return { n: 0, stems: [] }; }
}
function memWrite(prev, stems){
  const all = stems.concat(prev.stems.filter(x => stems.indexOf(x) < 0));
  try{ fs.writeFileSync(MEMFILE, JSON.stringify({ n: prev.n + 1, stems: all.slice(0, MEM_MAX) }, null, 1) + '\n'); }
  catch(e){}
}

function readPaper(seed, mem){
  const ctx = runPage('math9.html', 'hasan');
  const r = rng(seed);
  const seen = {}, topics = [];
  (mem && mem.stems || []).forEach(function(x){ seen[x] = 1; });
  for (const [title, key, per, need] of PLAN){
    /* المفتاحُ إمّا اسمُ مجموعةٍ في الصفحة (R5) وإمّا قائمةُ أسماءِ
       مولّداتٍ بعينِها — وورقةُ الدرسِ الواحدِ تحتاج الثانية. */
    let gens;
    if (Array.isArray(key)){
      const byName = {};
      Object.keys(ctx).forEach(k => {
        const v = ctx[k];
        if (Array.isArray(v)) v.forEach(f => { if (typeof f === 'function' && f.name) byName[f.name] = f; });
      });
      gens = key.map(n => {
        if (!byName[n]) throw new Error('مولّدٌ غيرُ موجودٍ في الصفحة: «' + n + '»');
        return byName[n];
      });
    } else {
      gens = ctx[key];
    }
    if (!Array.isArray(gens) || !gens.length)
      throw new Error('مجموعةُ مولّداتِ «' + key + '» لا تُقرأ من math9.html');
    /* تُخلَط البِركةُ مرّةً ثمّ تُمشّى بالترتيب، فلا يُسحَب مولّدٌ
       مرّتَين ما بقي غيرُه — كما في wizPaper وللعلّةِ نفسِها. */
    const pool = shuffle(gens, r);
    const qs = [];
    /* ═══ حالاتٌ لا بدَّ منها — ٢ يناير ٢٠٢٧ ═════════════════════
       مولّدُ نوعِ الميلِ يختار حالتَه بالقرعة، فخرجت أوّلُ ورقةٍ
       وفيها ثلاثُ «غيرِ معرّف» ولا «صفرَ» واحدة — وهي الحالةُ التي
       يسقط فيها حسن. فيجوز لصفِّ الخطّةِ أن يشترط وسومًا بعينِها
       (q[4] مثل "st:zero:…") فتُملأ أوّلًا ثمّ يُكمَّل الباقي. */
    const needRe = (need || []).map(x => x instanceof RegExp ? x : new RegExp(x));
    for (const re of needRe){
      let t0 = 0;
      while (t0 < 900){
        t0++;
        const f = pool[Math.floor(r() * pool.length)];
        let q; try { q = f(); } catch (e) { continue; }
        if (!q || !q[0] || seen[fp(q[0])]) continue;
        if (!re.test(String(q[4] == null ? '' : q[4]))) continue;
        if (/<svg|<canvas/i.test(q[0] + (q[1] || []).join(''))) continue;
        seen[fp(q[0])] = 1;
        qs.push({ stem: q[0], opts: q[1], ans: q[2], why: q[3], g: f.name || key });
        break;
      }
      if (qs.length >= per) break;
    }
    if (qs.length < needRe.length)
      throw new Error('صفُّ «' + title + '»: لم تُستوفَ الحالاتُ المشترطة (' +
        qs.length + ' من ' + needRe.length + ')');
    let i = 0, t = 0;
    while (qs.length < per && t < 600){
      t++;
      const f = pool[i % pool.length]; i++;
      let q; try { q = f(); } catch (e) { continue; }
      if (!q || !q[0] || seen[fp(q[0])]) continue;
      /* ⚠️ ولا سؤالَ يحتاج رسمًا — كما في الورقةِ الوزاريّةِ سواء:
         مولّدُ مخطَّطِ الأسهمِ يرسم بـSVG يعتمد على تنسيقِ الصفحة،
         فإذا طُبِع خرج شكلانِ أسودانِ لا سهمَ فيهما. جُرِّب فرُئي. */
      if (/<svg|<canvas/i.test(q[0] + (q[1] || []).join(''))) continue;
      seen[fp(q[0])] = 1;
      qs.push({ stem: q[0], opts: q[1], ans: q[2], why: q[3], g: f.name || key });
    }
    /* ⚠️ وإن ضاقت حالاتُ المولّدِ عن بندٍ جديدٍ تمامًا، يُسمَح بما
       سبقت طباعتُه بدل أن تخرج الورقةُ ناقصةً — والتكرارُ يُعَدُّ
       ويُطبَع في آخرِ التشغيلِ فلا يمرّ صامتًا. */
    let reused = 0;
    if (qs.length < per){
      const fresh = {};
      qs.forEach(q => fresh[fp(q.stem)] = 1);
      let j = 0, t2 = 0;
      while (qs.length < per && t2 < 600){
        t2++;
        const f = pool[j % pool.length]; j++;
        let q; try { q = f(); } catch (e) { continue; }
        if (!q || !q[0] || fresh[fp(q[0])]) continue;
        if (/<svg|<canvas/i.test(q[0] + (q[1] || []).join(''))) continue;
        fresh[fp(q[0])] = 1; reused++;
        qs.push({ stem: q[0], opts: q[1], ans: q[2], why: q[3], g: f.name || key });
      }
    }
    if (qs.length !== per)
      throw new Error('بابُ «' + title + '» خرج ' + qs.length + ' بندًا والمنتظَرُ ' + per);
    if (reused) topics.reused = (topics.reused || 0) + reused;
    topics.push({ title, key, qs });
  }
  return topics;
}

/* مواضعُ الجوابِ تُوزَن: تُجرَّب بذورٌ حتّى لا يتكرّر حرفٌ أكثرَ من
   ثلاثِ مرّاتٍ تِباعًا ولا يغيب حرفٌ — وهي علّةُ «د سبعَ مرّاتٍ» */
function balance(topics){
  let best = null;
  for (let seed = 1; seed <= 400; seed++){
    const r = rng(seed * 7919);
    const out = topics.map(t => ({ title: t.title, key: t.key, qs: t.qs.map(q => {
      const right = q.opts[q.ans];
      const o = shuffle(q.opts, r);
      return Object.assign({}, q, { opts: o, ans: o.indexOf(right) });
    })}));
    const pos = [0, 0, 0, 0];
    let run = 1, mx = 1, prev = -1;
    out.forEach(t => t.qs.forEach(q => {
      pos[q.ans]++;
      if (q.ans === prev){ run++; if (run > mx) mx = run; } else run = 1;
      prev = q.ans;
    }));
    const tot = pos.reduce((a, b) => a + b, 0);
    /* ═══ وضُيِّق الحدُّ الأعلى — ٢ يناير ٢٠٢٧ ════════════════════
       كان المدى 12%–42%، فخرج نموذجٌ جوابُه «أ» في ثمانيةٍ من عشرين.
       وحسنٌ في ورقةِ اليومِ اختار «أ» سبعَ مرّاتٍ من عشرين — فورقةٌ
       «أ» فيها ثمانٍ تُجمِّل عادتَه ولا تقيس فهمَه. فصار 12%–35%:
       ثلاثةٌ إلى سبعةٍ لكلِّ حرفٍ في ورقةِ العشرين. */
    const ok = mx <= 3 && pos.every(p => p >= tot * 0.12 && p <= tot * 0.35);
    const score = mx * 100 + Math.max(...pos) - Math.min(...pos);
    if (ok) return out;
    if (!best || score < best.score) best = { out, score };
  }
  return best.out;
}

const CSS = `
  @page { size:A4; margin:13mm 11mm 14mm }
  *{ box-sizing:border-box }
  body{ font-family:"FreeSerif","DejaVu Sans",sans-serif; color:#14202b; margin:0; line-height:1.8; font-size:10.5pt }
  .cover{ text-align:center; padding:3mm 0 3mm; border-bottom:2.5px solid #0d9488; margin-bottom:4mm }
  .cover h1{ margin:0 0 1.5mm; font-size:16pt; color:#115e59 }
  .cover .sub{ font-size:9.5pt; color:#5b6b78 }
  .cover .key{ display:inline-block; margin-top:2mm; background:#115e59; color:#fff;
               padding:1mm 4mm; border-radius:2mm; font-size:9.5pt; font-weight:700 }
  .name{ display:flex; gap:6mm; margin:3mm 0 4mm; font-size:10pt; color:#334 }
  .name span{ flex:1; border-bottom:1px dotted #90a0ad; padding-bottom:1mm }
  h2{ font-size:11.5pt; color:#0d9488; margin:5mm 0 2mm; padding-bottom:1mm;
      border-bottom:1.5px solid #cfe9e5; page-break-after:avoid }
  .q{ margin:0 0 2.4mm; page-break-inside:avoid }
  .q .st{ font-weight:700 }
  .q .st .n{ color:#0d9488 }
  .opts{ display:grid; grid-template-columns:1fr 1fr; gap:0.6mm 4mm; margin:0.8mm 0 0; padding-right:6mm }
  .opt{ padding:0.5mm 1.6mm; border-radius:1.5mm }
  .opt .l{ color:#5b6b78; font-weight:700 }
  .ok{ background:#d8f3ee; border:1px solid #0d9488 }
  .ok .l{ color:#115e59 }
  .why{ margin:1mm 6mm 0 0; padding:1.2mm 2.6mm; background:#f5f8f9;
        border-right:2.5px solid #0d9488; border-radius:1.5mm; font-size:9pt; color:#334 }
  .tip{ margin:0 0 4mm; padding:2mm 3.5mm; background:#fff7ed; border:1.2px solid #fdba74;
        border-radius:2mm; font-size:9.5pt; line-height:1.9 }
  .en{ direction:ltr; unicode-bidi:isolate; font-family:"DejaVu Sans",sans-serif }
  .ax{ direction:rtl; unicode-bidi:isolate; display:inline-block }
  .mx{ direction:ltr; unicode-bidi:isolate; display:inline-block }
  .ar{ direction:rtl; unicode-bidi:isolate }
  .foot{ margin-top:5mm; padding-top:2mm; border-top:1px solid #e4e9ee;
         color:#5b6b78; font-size:8.5pt; text-align:center; page-break-before:avoid }
`;

function build(topics, solved, model){
  const total = topics.reduce((a, t) => a + t.qs.length, 0);
  let n = 0;
  let h = '<div class="cover"><h1>📘 ' + esc(TITLE) +
    (model > 1 ? ' — النموذج ' + AR(model) : '') + '</h1>' +
    '<div class="sub">ورقةٌ مركَّزةٌ لحسن • أبوابُها موزونةٌ بمواضعِ خطئِه في ورقةِ اليوم — ' +
    ARB(total) + ' بندًا</div>' +
    (solved ? '<div class="key">نموذجُ الإجابة — للمصحِّح</div>' : '') + '</div>';
  if (!solved){
    h += '<div class="name"><span>الاسم:</span><span>التاريخ:</span><span>الدرجة:</span></div>';
    h += '<div class="tip">' + TIP + '</div>';
  }
  for (const t of topics){
    h += '<h2>' + esc(t.title) + '</h2>';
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
  h += '<div class="foot">' + esc(TITLE) + ' — ' +
    (solved ? 'نموذج الإجابة' : 'ورقة الطالب') +
    ' — مولَّدة من مولّدات الصفحة (tools/gen-chapter-paper-pdf.js)</div>';
  return '<!doctype html><html lang="ar" dir="rtl"><head><meta charset="utf-8">' +
    '<title>' + esc(TITLE) + '</title><style>' + CSS + '</style></head><body>' +
    h + '</body></html>';
}

(async () => {
  if (!fs.existsSync(OUTDIR)) fs.mkdirSync(OUTDIR, { recursive: true });
  const mem = memRead();
  const drawn = readPaper((Date.now() ^ 0x9e3779b9) >>> 0, mem);
  const reused = drawn.reused || 0;
  const topics = balance(drawn);
  const MODEL = mem.n + 1;

  /* ولا تُطبَع ورقةٌ ناقصة */
  topics.forEach(t => t.qs.forEach((q, j) => {
    const at = '«' + t.title + '» #' + (j + 1);
    if (typeof q.stem !== 'string' || !q.stem.trim()) throw new Error('بندٌ بلا متن: ' + at);
    if (!Array.isArray(q.opts) || q.opts.length < 3) throw new Error('بندٌ خياراتُه ناقصة: ' + at);
    if (!(q.ans >= 0 && q.ans < q.opts.length))      throw new Error('فهرسُ الصوابِ خارجَ المدى: ' + at);
    if (new Set(q.opts).size !== q.opts.length)      throw new Error('خياراتٌ مكرَّرة: ' + at);
    if (!q.why)                                      throw new Error('بندٌ بلا شرح: ' + at);
  }));

  const browser = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium' });
  const pg = await (await browser.newContext()).newPage();
  for (const solved of [false, true]){
    const nm = 'math9-' + CH + (MODEL > 1 ? '-' + MODEL : '') + (solved ? '-answers' : '');
    await pg.setContent(build(topics, solved, MODEL), { waitUntil: 'load' });
    await pg.pdf({ path: path.join(OUTDIR, nm + '.pdf'), format: 'A4', printBackground: true });
    console.log('  • pdf/' + nm + '.pdf');
  }
  await browser.close();

  const pos = [0, 0, 0, 0];
  topics.forEach(t => t.qs.forEach(q => pos[q.ans]++));
  const gens = new Set();
  topics.forEach(t => t.qs.forEach(q => gens.add(q.g)));
  memWrite(mem, [].concat(...topics.map(t => t.qs.map(q => fp(q.stem)))));
  console.log('✅ النموذج ' + AR(MODEL) + ' · ' +
              AR(topics.reduce((a, t) => a + t.qs.length, 0)) + ' بندًا · ' +
              AR(topics.length) + ' أبواب · مولّداتٌ مختلفة: ' + AR(gens.size) +
              ' · مواضعُ الجواب أ/ب/ج/د: ' + pos.map(AR).join('/') +
              ' · تكرَّر من نموذجٍ سابق: ' + AR(reused));
})();
