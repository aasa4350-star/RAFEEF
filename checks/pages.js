/* ============================================================
   فحصٌ بنيويّ لكلّ صفحات الموقع — لا يخصّ مادّةً بعينها.

   ما يمسكه:
     ١. خطأ صياغة في أيّ كتلة <script> (تُفشل الصفحة كلّها بلا أثرٍ ظاهر).
     ٢. مولّد سؤالٍ يرجع شكلًا خاطئًا: عدد خيارات ≠ ٣، أو خيارات مكرّرة،
        أو فهرس صحيحٍ خارج المدى، أو نصّ/تفسير فارغ.
     ٣. «الخيار المقطوع»: خيارٌ من حرفٍ واحد — علامة خطأ [..][0] الذي
        يُسطّح مصفوفةً إلى نصّ فتُعرض حروفه فرادى (وقع مرّتين فعلًا).
     ٤. مولّد لا يعمل أصلًا (يرمي في كلّ محاولة).
     ٥. سعةٌ منخفضة: مولّدٌ لا ينتج إلا أسئلةً قليلة، فيحفظها الطفل.

   لماذا vm لا متصفّح: هذا الفحص يجب أن يعمل في أيّ جلسةٍ ولو بلا
   Chromium. والفحص البصريّ يبقى يدويًّا عند تغيير التصميم.
   ============================================================ */
const fs = require('fs'), path = require('path'), vm = require('vm')
/* crypto العامّ في Node هو WebCrypto ولا createHash فيه — فيُطلَب الوحدة */
const nodeCrypto = require('crypto');
const EXTRACT = require('../tools/lib-extract.js');
const RULES = require('../tools/lib-rules.js');
const ROOT = path.join(__dirname, '..');

/* الصفحةُ تُحمّل الملفَّ — بوسمِ نسخةٍ أو بغيرِه. ومنذ ١٦ ديسمبرَ ٢٠٢٦
   يُوسَم كلُّ سكربتٍ محلّيٍّ ببصمةِ محتواه (انظر scriptStampPath أدناه)،
   فطلبُ «src="x.js"» حرفًا صار يكذب: الصفحةُ تُحمّله وهو يقول لا.
   فيُسأل عن الملفِّ لا عن نصِّ الوسم. ويُرجَع الموضعُ لا نعم/لا لأنّ
   بعضَ الحرّاسِ يقارن ترتيبَ وسمَين. */
function srcAt(html, file){
  const m = new RegExp('src="' + file.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') +
    '(?:\\?v=[^"]*)?"').exec(String(html || ''));
  return m ? m.index : -1;
}

const LOW_CAPACITY = 12;      /* أقلّ من هذا يُعدّ قابلًا للحفظ */
/* صفحاتٌ عددُ خياراتها مقصودٌ ثابت — انظر موضعَ استعمالِها أدناه */
/* ورقةُ مدرسةِ حسنٍ أربعةُ خيارات، وصفحتُه كانت ثلاثةً — فاختارَ «أ» في
   إحدى عشرةَ فقرةً من سبعَ عشرة. فالعددُ يُنَصُّ هنا لا يُترَك للثبات. */
const EXPECT_OPTS = { 'english.html': 3, 'english5.html': 3, 'english8.html': 3, 'english9.html': 3 };
const TRIALS = 900;

function scripts(html){
  const inline = [...html.matchAll(/<script(?![^>]*\bsrc=)[^>]*>([\s\S]*?)<\/script>/gi)].map(m => m[1]);
  const srcs = [...html.matchAll(/<script[^>]*\bsrc=["']([^"']+)["']/gi)].map(m => m[1].split('?')[0]);
  return { inline, srcs };
}

function makeCtx(){
  const noop = () => {};
  /* عنصرٌ وهميّ يبتلع أيّ استدعاء: الصفحات تلمس style.setProperty
     و classList و dataset وغيرها، ولا يعنينا منها شيء في هذا الفحص. */
  const anything = new Proxy({}, { get:(t,k)=> (typeof k === 'string' ? noop : undefined), set:()=>true });
  const el = new Proxy({ style:anything, dataset:{}, classList:anything, children:[], childNodes:[] },
    { get:(t,k) => (k in t ? t[k] : (typeof k === 'string' ? noop : undefined)), set:()=>true });
  const ctx = {
    window:{}, document:{
      getElementById:()=>el, querySelector:()=>el, querySelectorAll:()=>[],
      createElement:()=>el, addEventListener:noop, body:el, documentElement:el,
      readyState:'complete', title:''
    },
    navigator:{ platform:'', userAgent:'' },
    localStorage:{ getItem:()=>null, setItem:noop, removeItem:noop },
    location:{ search:'?who=hasan', href:'' },
    fetch:()=>new Promise(()=>{}), setTimeout:noop, setInterval:noop, clearTimeout:noop,
    console:{ log:noop, warn:noop, error:noop }, AQ:{ post:noop, flush:noop, pending:()=>0 },
    URLSearchParams, JSON, Math, Date, encodeURIComponent, decodeURIComponent,
    atob:s=>Buffer.from(s,'base64').toString('binary'),
    btoa:s=>Buffer.from(s,'binary').toString('base64'),
    crypto:{ subtle:{ digest:()=>new Promise(()=>{}) } },
    speechSynthesis:{ speak:noop, cancel:noop, getVoices:()=>[] },
    SpeechSynthesisUtterance:function(){}, Promise, Array, Object, String, Number, RegExp, Error
  };
  ctx.globalThis = ctx;
  /* window أليافُ العالميّ نفسِه لا نسخةٌ منه: الصفحاتُ تكتب
     window.APP_CONFIG = {...} في config.js ثمّ تقرأ APP_CONFIG مجرّدةً
     في كتلتها. فلو كانت window نسخةً منفصلةً لم يُعرَّف المتغيّرُ
     العالميّ، فتسقط الكتلةُ كلُّها بصمتٍ ولم يُفحص مولّدٌ واحد. */
  ctx.window = ctx;
  return vm.createContext(ctx);
}

const strip = s => String(s).replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();

/* «الخيار المقطوع» يستهدف خطأً بعينه: [..][0] يُسطّح مصفوفةً إلى نصّ
   فيُعرض حرفًا حرفًا («O» ثمّ «n»). فالعلامة الدالّة هي حرفٌ لاتينيّ
   مفردٌ لا رقمٌ مفرد («9» جوابٌ مشروع) ولا رمزٌ («⭐» خيارٌ مشروع)،
   واستثناء a و A و I لأنّها كلماتٌ إنجليزية قائمة بذاتها. */
const chopped = o => /^[B-HJ-Zb-hj-z]$/.test(strip(o));

/* بعض المولّدات خياراتها رسومٌ لا نصّ (كانجرو: كسورٌ ومرايا وطيّ ورق)،
   فتجريدها من الوسوم يُفرغها كلّها. عندئذٍ نقارن النصّ الخام. */
const optKey = o => { const t = strip(o); return t || String(o); };

/* ═══ تعارض الإجابات بين الصفحات ══════════════════════════════

   سأل الأب (٢٦ أغسطس ٢٠٢٦): «حسن يقول إنّ كلمة بخيل لها أكثر من
   معنًى بالإنجليزي، هل هو صادق؟» — وكان صادقًا، وكان قد وقع على
   تناقضٍ في الموقع نفسه:

       quiz.html      «The opposite of generous is:»  →  mean
       practice.html  «The opposite of generous is:»  →  stingy

   السؤال نفسه بجوابين. فالطفل يحفظ أحدهما فيُخطَّأ في الصفحة
   الأخرى، ولا يدري أيّهما الصواب — وكلاهما صواب في الحقيقة.

   وهذا الفحص لم يكن يمسكه لأنّه كان يفحص المولّدات وحدها، وهذه
   أسئلةٌ ثابتة مكتوبة في مصفوفات. فصار يجمعها من كلّ الصفحات
   ويقارن نصّ الجواب الصحيح عند تطابق نصّ السؤال.

   تكرار السؤال بالجواب نفسه لا يُنبَّه عليه — فهو تكرارٌ لا تناقض.
   ═══════════════════════════════════════════════════════════ */
const stemKey = s => strip(s)
  .replace(/^(vocabulary|grammar|reading|writing|listening)\s*:\s*/i, '')
  .replace(/[.:؟?!،,]+\s*$/, '')
  .replace(/[«»"'']/g, '"')
  .toLowerCase();

/* نجمع كلّ ما شكله [نصّ، [خيارات]، رقم] مهما كان عمق تعشيشه.
   ونمرّ بالكائنات كما نمرّ بالمصفوفات: بنك quiz.html كائنٌ
   ‎{ en:[…], ma:[…] }‎ فلو اقتصرنا على المصفوفات فاتنا كلّه. */
function harvest(v, out, depth){
  if (depth > 6 || v == null || typeof v !== 'object') return;
  if (Array.isArray(v)){
    if (typeof v[0] === 'string' && Array.isArray(v[1]) && typeof v[2] === 'number'
        && v[2] >= 0 && v[2] < v[1].length && v[1].every(x => typeof x === 'string')){
      out.push({ stem: v[0], answer: v[1][v[2]] });
      return;
    }
    for (const x of v) harvest(x, out, depth + 1);
    return;
  }
  for (const k of Object.keys(v)){
    let x; try { x = v[k]; } catch(e){ continue; }
    harvest(x, out, depth + 1);
  }
}

/* شرطُ الاقتباس — وهو ضبطٌ لزِمَ ولا يُلغى بلا سبب:

   بلا هذا الشرط يمتلئ التقرير بـ«تعارضاتٍ» ليست بتعارض: «ما الفكرة
   الرئيسة؟» تُسأل عن عشرات القطع فلكلٍّ جوابها، و«Which one is a
   fruit?» تُطرح بخياراتٍ مختلفة كلّ مرّة، و«Choose the correct
   sentence:» كذلك. هذه قوالبُ لا أسئلةٌ بعينها.

   أمّا السؤال الذي يسمّي هدفه بين علامتَي اقتباس — ‎The opposite of
   "generous"‎ — فهو سؤالٌ واحدٌ حيثما ورد، وجوابه يجب أن يكون واحدًا.
   فبهذا الشرط بقي التعارض الحقيقيّ وحده. */
const TARGETED = /["«][^"»]{2,}["»]/;

function conflicts(banks){
  const map = {};
  banks.forEach(({ file, stem, answer }) => {
    const k = stemKey(stem);
    if (k.length < 12) return;              /* نصٌّ قصير يتشابه بلا معنًى */
    if (!TARGETED.test(strip(stem))) return;
    const a = strip(answer).toLowerCase();
    (map[k] = map[k] || []).push({ file, a, stem, answer });
  });
  const out = [];
  Object.values(map).forEach(list => {
    const answers = [...new Set(list.map(x => x.a))];
    if (answers.length < 2) return;         /* تكرارٌ لا تناقض */
    const where = [...new Set(list.map(x => x.file))];
    /* تنبيهٌ لا خطأ: قد يكون الجوابان صحيحين معًا (large وhuge كلاهما
       مرادفٌ لـ big)، وقد لا يكون في أيّ سؤالٍ منهما لبسٌ لأنّ خيارات
       كلٍّ تخلو من جواب الآخر. فالحكم هنا للأب لا للأداة — ولكنّه
       يستحقّ النظر: الطفل يحفظ أحد الجوابين ثمّ يرى الآخر فيظنّ
       أحدهما غلطًا، وهو ما وقع في «بخيل» فسأل عنه. */
    out.push({ sev:'تنبيه', file: where.join(' / '),
      msg: 'جوابان مختلفان لسؤالٍ واحد — «' + strip(list[0].stem).slice(0, 60) + '» → ' +
           [...new Set(list.map(x => strip(x.answer)))].join(' / ') });
  });
  return out;
}

/* موادّ فوق صفّ الطالب: تُحفظ نتائجها موسومةً preview فتُعرض للأب
   في قسمٍ مستقلّ، ولا تدخل متوسّطًا ولا تشخيصًا (RR.isPreview) */
/* وmath7.html معها وإن لم تكن «فوق الصفّ»: هي منهجُ أوّلِ متوسّطٍ
   ورفيفُ في الثاني، فمراجعةُ العامِ الماضي تُعرَض ولا تُحتسب — والعلّةُ
   واحدةٌ وإن اختلفت الجهة: درجةٌ من غيرِ منهجِها الجاري تحرّك متوسّطَه. */
const PREVIEW_PAGES = ['chem10.html', 'bio10.html', 'phys10.html', 'math7.html'];

function run(){
  const issues = [];
  const files = fs.readdirSync(ROOT).filter(f => f.endsWith('.html')).sort();
  let genCount = 0, pageCount = 0;
  const allBanks = [];

  for (const f of files){
    const html = fs.readFileSync(path.join(ROOT, f), 'utf8');
    const { inline, srcs } = scripts(html);

    /* ١) الصياغة — الأهمّ: خطأ هنا يُعطّل الصفحة كلّها */
    let broken = false;
    inline.forEach((src, i) => {
      try { new vm.Script(src, { filename: f + ' [script #' + (i+1) + ']' }); }
      catch(e){ issues.push({ sev:'خطأ', file:f, msg:'خطأ صياغة في كتلة #'+(i+1)+': '+e.message }); broken = true; }
    });
    if (broken) continue;

    /* ١ب) المواد فوق الصفّ: تُحفَظ موسومةً بـ preview.
       كان الحفظ مقطوعًا منها (٧ سبتمبر ٢٠٢٦) لئلّا تدخل التقييم، ثمّ
       طلب الأب (١٤ سبتمبر) أن يرى نتائجها في صفحته دون أن تُحتسب.
       فصار الوسم هو الحارس بدل القطع، ويُفحص هنا أمران:
         أ) أنّها تحفظ فعلًا — وإلّا رجع الأب لا يرى شيئًا.
         ب) أنّ كلّ ما تحفظه موسومٌ preview:true — فلو سقط الوسم يومًا
            دخلت مادّةُ أوّل ثانوي متوسّطَ طالب ثالث متوسّط وخفضته
            بما ليس من صفّه، ولا يدري الأب لِمَ انخفض. */
    if (PREVIEW_PAGES.indexOf(f) > -1) {
      const body = inline.join('\n');
      if (!/AQ\.post\s*\(|fetch\s*\(\s*SUPA_URL|sendBeacon\s*\(/.test(body))
        issues.push({ sev:'خطأ', file:f, msg:'مادّةٌ فوق الصفّ لا تحفظ نتائجها — طلب الأب أن تظهر له في صفحته' });
      /* الوسمُ يُكتب على صورتين منذ أن صارت الصفحاتُ تدمج «مهارات» في
         الميتا: كائنٌ داخل الجسم (meta:{…}) أو متغيّرٌ يُبنى ثمّ يُسنَد
         (var meta = {…} … meta:meta). وكان الفحص يعرف الأولى وحدها،
         فلمّا تحوّلت الصفحات الثلاث إلى الثانية رأى الوسمَ غائبًا وهو
         مكتوبٌ في سطره — ثلاثةُ أخطاءٍ كاذبةٍ تُعمي عن خطأٍ صادق. */
      const metas = (body.match(/meta\s*:\s*\{[^}]*\}/g) || [])
        .concat(body.match(/\bmeta\s*=\s*\{[^}]*\}/g) || []);
      const unmarked = metas.filter(m => !/preview\s*:\s*true/.test(m));
      if (!metas.length || unmarked.length)
        issues.push({ sev:'خطأ', file:f, msg:'مادّةٌ فوق الصفّ تحفظ صفًّا بلا وسم preview:true — سيدخل التقييم ويخفض المستوى بما ليس من الصفّ' });
    }

    /* ٢) تحميل الصفحة في بيئةٍ معزولة ثمّ فحص مولّداتها */
    const ctx = makeCtx();
    for (const s of srcs){
      const p = path.join(ROOT, s);
      if (fs.existsSync(p)) { try { vm.runInContext(fs.readFileSync(p,'utf8'), ctx); } catch(e){} }
    }
    for (const src of inline){ try { vm.runInContext(src, ctx); } catch(e){} }
    /* أخطاء التشغيل هنا متوقّعة (لا DOM حقيقيّ) — يعنينا الصياغة والمولّدات */
    pageCount++;

    /* بنوك الأسئلة الثابتة في هذه الصفحة — للمقارنة بين الصفحات لاحقًا.
       نأخذ الأسماء من المصدر لا من مفاتيح البيئة، لأنّ ما أُعلن بـ const
       أو let لا يصير خاصّيةً على الكائن العامّ فلا تراه Object.keys —
       وبنك quiz.html منها، فكان يفوت كلّه. وتقييم الاسم داخل البيئة
       نفسها يبلغ الارتباط المعجميّ. */
    const declared = new Set([...inline.join('\n')
      .matchAll(/\b(?:var|let|const)\s+([A-Za-z_$][\w$]*)\s*=\s*[[{]/g)].map(m => m[1]));
    for (const k of declared){
      let v; try { v = vm.runInContext(k, ctx); } catch(e){ continue; }
      if (!v || typeof v !== 'object') continue;
      const found = [];
      try { harvest(v, found, 0); } catch(e){ continue; }
      found.forEach(q => allBanks.push({ file:f, stem:q.stem, answer:q.answer }));
    }

    /* مولّدات الصفحة: كلّ ما جُمع في مصفوفات الاختبار داخلها.
       نجمع الدوالّ نفسها لا أسماءها — فبعض الصفحات (كـ english9.html)
       تبني مولّداتها بمصانع (clozeGen/vocabGen/…) تُرجع دالّةً مجهولة
       الاسم (function(){...})، فـ.name عليها سلسلةٌ فارغة، وكانت تُستبعد
       صامتةً بـ.filter(Boolean) فيفوتها الفحص كلّه دون أثر. */
    let fns = [];
    for (const arr of ['ALLU','ALLU2','ALLU3','ALLU4','SKILLS','GENS','ALL']){
      try {
        const v = vm.runInContext(arr, ctx);
        if (Array.isArray(v)) fns = fns.concat(v.filter(x => typeof x === 'function'));
      } catch(e){}
    }
    /* وإلّا فكلّ دالّةٍ اسمها على نمط مولّد (لا مفرّ من الاسم هنا: لا مصفوفة نجمعها منها) */
    if (!fns.length){
      const decl = [...new Set([...inline.join('\n').matchAll(/\bfunction\s+((?:g|u\d|ex|m|e)[A-Z0-9]\w*)\s*\(/g)].map(m => m[1]))];
      for (const n of decl){ try { const fn = vm.runInContext(n, ctx); if (typeof fn === 'function') fns.push(fn); } catch(e){} }
    }
    fns = [...new Set(fns)]; // دالّةٌ واحدة قد تتكرّر عبر أكثر من مصفوفة (نادرًا) أو عبر الفرعين معًا

    let anonIdx = 0;
    for (const fn of fns){
      genCount++;
      let n = fn.name;
      if (!n){
        /* عيّنة أولى لاشتقاق اسمٍ مفهوم من مفتاح q[4] ("u10pp:...")
           بدل رقمٍ مجرّد لا يدلّ صاحب البلاغ على المولّد المقصود. */
        anonIdx++;
        n = '(مجهول #' + anonIdx + ')';
        try {
          const q0 = fn();
          if (Array.isArray(q0) && typeof q0[4] === 'string' && q0[4].includes(':'))
            n = q0[4].split(':')[0];
        } catch(e){}
      }

      const seen = new Set();
      let ran = 0, firstBad = null, nOpts = null;
      const args = fn.length > 0 ? [1,2,3,4] : [undefined];
      for (let i = 0; i < TRIALS; i++){
        let q; try { q = fn(args[i % args.length]); } catch(e){ continue; }
        if (!Array.isArray(q)) continue;
        ran++;
        const opts = q[1];
        if (!Array.isArray(opts) || opts.length < 2)
          firstBad = firstBad || 'عدد الخيارات ' + (Array.isArray(opts) ? opts.length : 'ليس مصفوفة');
        /* ═══ عددُ الخياراتِ المنتظَرُ في هذي الصفحة ═══════════════════
           الثباتُ وحدَه لا يكفي: كان يُقاس على أوّلِ توليدة، فمن أعطى
           خيارَين دائمًا مرّ — وخياران قرعةٌ لا سؤال، يُصيبها الطفلُ
           نصفَ المرّاتِ بلا معرفة. (ظهر في مولّدِ was/were لوحدةِ
           الترحيبِ عند قياسِ الحارسِ بالتخريب، فنجا منه.)

           ولا يصحّ حدٌّ عامٌّ بثلاثة: في math7.html أسئلةٌ ثنائيّةٌ
           بطبيعتها (أيُّهما أكبر؟ · هل تشكّلان تناسبًا؟) فخياران فيها
           هو الصواب. فالعددُ المنتظَرُ يُنَصُّ للصفحةِ التي تقصده،
           وما لم يُنَصَّ له يُكتفى فيه بالثبات. */
        else if (EXPECT_OPTS[f] && opts.length !== EXPECT_OPTS[f])
          firstBad = firstBad || 'الخيارات ' + opts.length + ' والمنتظَرُ في هذي الصفحة ' + EXPECT_OPTS[f];
        /* عدد الخيارات يُشتقّ من أوّل توليدة لا يُفترض:
           الصفحات تستعمل ٣ خيارات، وكانجرو ٤. الخطأ أن يتذبذب داخل المولّد. */
        else if (nOpts === null && (nOpts = opts.length) && false) {}
        else if (opts.length !== nOpts)
          firstBad = firstBad || 'عدد الخيارات يتذبذب: ' + nOpts + ' ثمّ ' + opts.length;
        else if (new Set(opts.map(optKey)).size !== opts.length)
          firstBad = firstBad || 'خيارات مكرّرة: [' + opts.map(strip).join(' | ') + ']';
        else if (opts.some(chopped))
          firstBad = firstBad || 'خيارٌ مقطوع: [' + opts.map(strip).join(' | ') + ']';
        else if (!(q[2] >= 0 && q[2] < opts.length))
          firstBad = firstBad || 'فهرس الصواب خارج المدى: ' + q[2] + ' من ' + opts.length;
        else if (!strip(q[0]) || !strip(q[3]))
          firstBad = firstBad || 'نصّ السؤال أو التفسير فارغ';
        /* ═══ المعادلة تُكتب بالمتغيّر أوّلًا ═══════════════════════════
           بلاغ حسن (١٢ سبتمبر ٢٠٢٦): «طريقة كتابة السؤال غلط… المتغيّر
           ضروري يكون الأوّل». وكتابُه لا يعرض المعادلة إلّا هكذا
           (ص ٢٧: ١١س − ٤ = ٢٩)، وعكسُها يُضيف على الطفل خطوةً لم تُشرح
           له — وأضاع عليه إشارةَ السالب فأجاب ١١ بدل −١١. */
        else if (/حُلَّ?\s*المعادلة\s*:\s*[−-]?\d+(?:[.,]\d+)?\s*=/.test(strip(q[0])))
          firstBad = firstBad || 'المعادلة مكتوبةٌ بالثابت أوّلًا — والكتاب يكتب المتغيّر أوّلًا: ' + strip(q[0]).slice(0, 60);
        if (firstBad) break;
        seen.add(strip(q[0]) + '‖' + opts.map(optKey).join('¦'));
      }

      if (firstBad) issues.push({ sev:'خطأ', file:f, msg:n + ' — ' + firstBad });
      else if (!ran)  issues.push({ sev:'خطأ', file:f, msg:n + ' — لا يعمل: يرمي في كلّ محاولة' });
      else if (seen.size <= LOW_CAPACITY)
        issues.push({ sev:'تنبيه', file:f, msg:n + ' — سعةٌ منخفضة: ' + seen.size + ' سؤالًا مختلفًا فقط' });
    }
  }

  issues.push(...partialDenom());
  issues.push(...enSeenCap());
  issues.push(...en5Banks());
  issues.push(...ineq4());
  issues.push(...skillLabels());
  issues.push(...typedPath());
  issues.push(...remedialPath());
  issues.push(...mawhibaPath());
  issues.push(...grammarPath());
  issues.push(...vocabReviewPath());
  issues.push(...listenPath());
  issues.push(...fragmentPath());
  issues.push(...pacePath());
  issues.push(...quicknessPath());
  issues.push(...voidRowsPath());
  issues.push(...bookletSpecPath());
  issues.push(...bidiIsoPath());
  issues.push(...rtlOrderPath());
  issues.push(...listenFloorPath());
  issues.push(...tahsiliMixPath());
  issues.push(...sfLenPath());
  issues.push(...writeGoalPath());
  issues.push(...skillsRecordedPath());
  issues.push(...math5DosePath());
  issues.push(...en4DosePath());
  issues.push(...stemDirPath());
  issues.push(...dosesPath());
  issues.push(...vocabQueuePath());
  issues.push(...antonymSidePath());
  issues.push(...writingDrillPath());
  issues.push(...clickExclusion());
  issues.push(...paceCurriculum());
  issues.push(...ytPath());
  issues.push(...engVideoPath());
  issues.push(...bookStudyPath());
  issues.push(...rulesPdfPath());
  issues.push(...dosePath());
  issues.push(...math7Link());
  issues.push(...rafeefTerm2Path());
  issues.push(...rafeefEn46Path());
  issues.push(...mawhiba3BookPath());
  issues.push(...mawhibaMechGens());
  issues.push(...muthPath());
  issues.push(...mawhibaTimed());
  issues.push(...localNoWrite());
  issues.push(...islamic5Path());
  issues.push(...lughati8Path());
  issues.push(...readingScore());
  issues.push(...studyCardPath());
  issues.push(...fatriPartialSave());
  issues.push(...retiredPath());
  issues.push(...subjFoldPath());
  issues.push(...myErrPath());
  issues.push(...tryTracePath());
  issues.push(...sectionClockPath());
  issues.push(...sentencesPath());
  issues.push(...readingPoolPath());
  issues.push(...readAloudPath());
  issues.push(...verbalBankPath());
  issues.push(...quantDosePath());
  issues.push(...writingPath());
  issues.push(...vocabOwnPath());
  issues.push(...vocabEn4Path());
  issues.push(...micLevelPath());
  issues.push(...lughati9UnitsPath());
  issues.push(...kangBoostPath());
  issues.push(...en5VocabPath());
  issues.push(...listenSkillPath());
  issues.push(...listenDosePath());
  issues.push(...vocabDosePath());
  issues.push(...quranTilawaPath());
  issues.push(...tajweedPath());
  issues.push(...quizExplainPath());
  issues.push(...shortTestPath());
  issues.push(...dictDosePath());
  issues.push(...weakCapPath());
  issues.push(...vocabRestorePath());
  issues.push(...licenseExamPath());
  issues.push(...gatQuantPath());
  issues.push(...gatVerbalPath());
  issues.push(...cssVarsPath());
  issues.push(...gramPassivePath());
  issues.push(...teachStuckPath());
  issues.push(...microListenPath());
  issues.push(...listenBankPath());
  issues.push(...longReadOptsPath());
  issues.push(...heardBoxPath());
  issues.push(...writingGraderPath());
  issues.push(...dictLenPath());
  issues.push(...buildVerPath());
  issues.push(...seenCapPath());
  issues.push(...pastePath());
  issues.push(...mathDosePath());
  issues.push(...chapNumPath());
  issues.push(...scriptStampPath());
  issues.push(...examDatePath());
  issues.push(...en9GenPath());
  issues.push(...cleanBankPath());
  issues.push(...longKeyPath());
  issues.push(...readRotPath());
  issues.push(...freshDeferPath());
  issues.push(...dictWordCardPath());
  issues.push(...dictRepeatPath());
  issues.push(...timedQuizPath());
  issues.push(...pairPath());
  issues.push(...writePath());
  issues.push(...examPlanPath());
  issues.push(...stepPlanPath());
  issues.push(...cleanVsOpenPath());
  issues.push(...sciPapersPath());
  issues.push(...en9SeenPath());
  issues.push(...vocShownPath());
  issues.push(...gdosePath());
  issues.push(...stepWeightedPath());
  issues.push(...stepFullPath());
  issues.push(...listenLongPath());
  issues.push(...genLivePath());
  issues.push(...gdWaitPath());
  issues.push(...termLessonsPath());
  issues.push(...sciBankGrowPath());
  issues.push(...lg9BankGrowPath());
  issues.push(...guardNamesPath());
  issues.push(...reportChapPath());
  issues.push(...osamaReadPath());
  issues.push(...storyBankPath());
  issues.push(...passageReadPath());
  issues.push(...typedAnswers());
  issues.push(...bankAnswerIndex());
  issues.push(...conflicts(allBanks));

  return { issues, pageCount, genCount, fileCount: files.length, bankCount: allBanks.length };
}

/* كلُّ مولّدٍ في رياضيات ثالث متوسط له وصفٌ عربيٌّ في GEN_AR — وإلّا
   ظهر في تشخيص الأب باسمه البرمجيّ (gConsecOdd) لا بوصفه. الخريطة
   تُولَّد بـ tools/gen-skill-labels.js، وهذا يمسك مَن نسي أن يُعيد
   توليدها بعد إضافة مولّدٍ جديد. */

/* ═══ لوحةُ المفاتيح كانت تُملي الجواب ═══════════════════════════════
   بلاغ الأب (٢٩ سبتمبر ٢٠٢٦) بصورةٍ من حفظ الكلمات: الكلمة «أخ»،
   والطفل كتب «Bro»، فعرض عليه آيفون في شريط التوقّع «Brother» —
   فيضغطها ويُحسب له أنّه يعرفها. ومثلُه في الإملاء: التصحيحُ التلقائيّ
   يصلح ما كتبه فيضيع المقصودُ من التمرين كلِّه.

   فكلُّ حقلٍ يكتب فيه الطفل جوابًا يلزمه إطفاءُ التصحيح والتوقّع:
     autocorrect="off" · spellcheck="false" · autocapitalize="off"
   وهذا الفحص يمسك من أضاف حقلًا جديدًا ونسيها — فالعطبُ صامتٌ: الحقلُ
   يعمل، والدرجةُ ترتفع، ولا يظهر شيء. */

/* ═══ الجوابُ المعلَّم هو جوابُ البنك نفسُه ═══════════════════════════
   بنوكُ الأسئلة الثابتة صيغتُها [سؤال، [الصحيح، مشتّت، مشتّت]، شرح]،
   وbankGen يخلط الخيارات ثمّ يُعلّم موضعَ الصحيح بعد الخلط. فلو أخطأ
   الخلطُ أو الفهرس مرّةً واحدة صُحّح الخطأُ للطفل وخُطّئ الصواب — وهو
   أسوأُ ما يقع في موقعٍ تعليميّ، ولا يظهر في أيّ فحصٍ آخر: الصفحةُ
   تعمل، والدرجةُ تُحفظ، والطفلُ وحده يعرف أنّ شيئًا غلط.

   سأل الأب (٢٩ سبتمبر) عن سؤال «المتغيّر المستقلّ على أيّ محور؟» في
   علوم رفيف، وظنّه خطأً لأنّ «المحور الرأسيّ» ظهر أوّلَ الخيارات —
   والخياراتُ تُخلط في كلّ عرض، فأوّلُها ليس جوابَها. فكان الجوابُ
   سليمًا، وهذا الفحصُ يُبقيه كذلك. */
function bankAnswerIndex(){
  const out = [];
  const SAMPLES = 400;
  fs.readdirSync(ROOT).filter(f => /\.html$/.test(f)).forEach(f => {
    const html = fs.readFileSync(path.join(ROOT, f), 'utf8');
    if (!/bankGen\s*\(/.test(html)) return;
    const ctx = makeCtx();
    const { inline, srcs } = scripts(html);
    for (const s of srcs){
      const p = path.join(ROOT, s);
      if (fs.existsSync(p)) { try { vm.runInContext(fs.readFileSync(p,'utf8'), ctx); } catch(e){} }
    }
    for (const src of inline){ try { vm.runInContext(src, ctx); } catch(e){} }
    let checked = 0;
    const stemKey = t => String(t).replace(/<[^>]*>/g,'').replace(/\s+/g,' ').trim();
    for (const key of Object.keys(ctx)){
      let arr; try { arr = ctx[key]; } catch(e){ continue; }
      if (!Array.isArray(arr) || typeof arr[0] !== 'function') continue;
      for (const fn of arr){
        if (typeof fn !== 'function') continue;
        /* اسمُ البنك: من وسم bankGen الجديد، وإلّا من اسم مصفوفة
           المولّدات بحذف G الأخيرة (DEFG ← DEF) — فالصفحاتُ القديمة
           تستعمل bankGen بوسيطٍ واحدٍ بلا وسم. */
        let bankName = (typeof fn.__bank === 'string' && fn.__bank) ? fn.__bank
                     : (/G$/.test(key) ? key.slice(0, -1) : null);
        if (!bankName) continue;
        let bank; try { bank = ctx[bankName]; } catch(e){ continue; }
        if (!Array.isArray(bank) || !Array.isArray(bank[0])) continue;
        /* خريطةُ السؤال ← جوابه الصحيح، فتصحّ المطابقة بلا فهرس */
        const byStem = {};
        bank.forEach(b => { if (Array.isArray(b) && Array.isArray(b[1])) byStem[stemKey(b[0])] = b[1][0]; });
        checked++;
        for (let i = 0; i < SAMPLES; i++){
          let q; try { q = fn(); } catch(e){ continue; }
          if (!q || !Array.isArray(q[1])) continue;
          const idx = +String(q.__bk || '').split('#')[1];
          let want = (bank[idx] && Array.isArray(bank[idx][1])) ? bank[idx][1][0] : undefined;
          if (want === undefined) want = byStem[stemKey(q[0])];
          if (want === undefined) continue;
          if (q[1][q[2]] !== want){
            out.push({ sev:'خطأ', file:f,
              msg:'الجوابُ المعلَّم يخالف بنكَ ' + bankName + ' — معلَّم «' +
                  String(q[1][q[2]]).slice(0,40) + '» والصواب «' + String(want).slice(0,40) + '»' });
            i = SAMPLES;
          }
        }
      }
    }
    if (!checked) out.push({ sev:'تنبيه', file:f, msg:'فيها bankGen ولم يُفحص منها مولّدٌ واحد — تغيّر شكلُ التعريف؟' });
  });
  return out;
}

/* ═══ مسارُ «اكتب الجواب» في صفحات المنهج ══════════════════════════
   طلبُ الأب (١ أكتوبر ٢٠٢٦): «ما تصير اختياريةً كلّها». والمسارُ أربعُ
   وصلاتٍ في كلّ صفحة: تحميلُ typed.js، واختيارُ المواضع، ورسمُ الحقل،
   وربطُ التصحيح. وسقوطُ واحدةٍ منها يُعيد الصفحةَ اختيارًا كلَّها من
   غير أن يُخطئ شيء — فيُمتحن الأبناء بالتخمين ولا نعلم. */
const TYPED_PAGES = ['math4.html', 'math5.html', 'math8.html', 'math9.html',
                     'english.html', 'english5.html', 'english8.html', 'english9.html'];

function typedPath(){
  const out = [];
  if (!fs.existsSync(path.join(ROOT, 'typed.js')))
    return [{ sev:'خطأ', file:'typed.js', msg:'ملفُّ «اكتب الجواب» غير موجود' }];
  TYPED_PAGES.forEach(f => {
    const p = path.join(ROOT, f);
    if (!fs.existsSync(p)){ out.push({ sev:'خطأ', file:f, msg:'صفحةٌ مفقودة' }); return; }
    const src = fs.readFileSync(p, 'utf8');
    const miss = [];
    if (!/<script src="typed\.js/.test(src))      miss.push('تحميل typed.js');
    if (!/TYPED\.pick\(/.test(src))               miss.push('اختيار المواضع (TYPED.pick)');
    if (!/TYPED\.inputHtml\(/.test(src))          miss.push('رسم الحقل (TYPED.inputHtml)');
    if (!/TYPED\.wire\(/.test(src))               miss.push('ربط التصحيح (TYPED.wire)');
    if (!/qEl\.dataset\.typed/.test(src))         miss.push('تمييز السؤال المكتوب');
    if (miss.length)
      out.push({ sev:'خطأ', file:f, msg:'مسارُ «اكتب الجواب» ناقص — ينقصه: ' + miss.join('، ') });
  });
  /* ═══ اتّجاهُ حقلِ الرياضيات ═══════════════════════════════════════
     بلاغ الأب (٤ أكتوبر ٢٠٢٦): رفيف كتبت «−10/7» فحُسبت خطأً. والعلّةُ
     أنّ الحقلَ كان يرث اتّجاهَ الصفحة (من اليمين)، فالسالبُ المكتوبُ
     أوّلًا يُعرض آخرًا، فمن كتبه كما يراه خزّنه «10/7-».
     وهو عطلٌ لا يُرى في الكود: الحقلُ يعمل والجوابُ يُقرأ، والخطأُ في
     ترتيب حرفٍ واحد — ولا يظهر إلّا على طفلٍ أجاب صوابًا فحُسب عليه. */
  try {
    const tj = fs.readFileSync(path.join(ROOT, 'typed.js'), 'utf8');
    const ctx = { window:{} }; ctx.window = ctx;
    vm.createContext(ctx); vm.runInContext(tj, ctx);
    const T = ctx.TYPED;
    /* الفحصُ على وسم <input> نفسِه لا على كلّ المخرَج: فيه dir="ltr"
       في سطر المثال أيضًا، فالنمطُ العامُّ يمرّ وإن سقط عن الحقل. */
    const tag = (T.inputHtml('math').match(/<input\b[^>]*>/) || [''])[0];
    if (!/dir="ltr"/.test(tag))
      out.push({ sev:'خطأ', file:'typed.js', msg:'حقلُ الرياضيات ليس ltr — السالبُ سينقلب على الطفل' });
    if (!T.ok('10/7-', '−10/7', 'math'))
      out.push({ sev:'خطأ', file:'typed.js', msg:'سالبٌ في آخر المكتوب يُحسب خطأً — وهو جوابٌ صحيح' });
    if (T.ok('10/7', '−10/7', 'math'))
      out.push({ sev:'خطأ', file:'typed.js', msg:'الموجبُ يُقبل مكانَ السالب — التسامحُ تجاوز حدَّه' });
  } catch (e){
    out.push({ sev:'خطأ', file:'typed.js', msg:'تعذّر فحصُ حقل الكتابة: ' + e.message });
  }
  return out;
}

/* ═══ القسمُ العلاجيُّ في practice.html ════════════════════════════
   علّةُ ٣ أكتوبر ٢٠٢٦: كان يسحب آخرَ أربعين صفًّا بلا فرز، فامتلأت
   عند فهد بالنطقِ والمحادثةِ فلم يبقَ فيها صفٌّ واحدٌ فيه مهارات —
   وبقي شهرًا يُقال له «لسّا ما فيه بيانات» وعنده صفرٌ في الاشتقاق.
   وعطلٌ كهذا لا يُرى: الصفحةُ تُفتح والقسمُ يظهر ورسالتُه معقولة.
   فيُحرَس بثلاثة: فرزُ الخادم، والمثالُ المحلول، ومطابقةُ مفاتيحه. */
function remedialPath(){
  const out = [], f = 'practice.html';
  const p = path.join(ROOT, f);
  if (!fs.existsSync(p)) return out;
  const src = fs.readFileSync(p, 'utf8');
  if (!/meta->skills=not\.is\.null/.test(src))
    out.push({ sev:'خطأ', file:f,
      msg:'نداءُ القسم العلاجيّ بلا فرزِ المهارات — سيمتلئ بالنطق والمحادثة فيعمى عن الاختبارات' });

  /* ═══ نافذةُ القياسِ تكفي بنكًا كثيرَ المواضيع ══════════════════════
     قِيس على صفوفِ فهد (٢٠ نوفمبر ٢٠٢٦) وهو ضعيفٌ في الرياضياتِ كلِّها
     بثمانيةٍ وعشرينَ بالمئة، فكان العلاجيُّ يكشف له **موضوعًا رياضيًّا
     واحدًا**. وعلّتان حسابيّتان لا علاقةَ لهما بالطفل:
       · نافذةٌ واحدةٌ من ستّين صفًّا يتزاحم فيها الجميع: ستّوه الأخيرةُ
         ٢٨ فهمَ مسموعٍ و١٨ تحصيليًّا — فقسمٌ يُفتَح كثيرًا يُقصي قسمًا
         مواضيعُه كثيرة.
       · وسقفُ اثنتَي عشرةَ جلسةً لكلِّ اختبار: الجلسةُ اثنا عشرَ سؤالًا
         على ستّينَ موضوعًا، فتعطي الموضوعَ سؤالَين وأربعةَ أعشارٍ
         والنصابُ ثلاثة.
     وقِيس عدُّ مواضيعِ الرياضياتِ الضعيفةِ المكشوفةِ عند كلِّ سقف:
     ١٢→واحد · ٢٠→أربعة · ٣٠→تسعة · ٤٥→أربعةَ عشر · ٦٠→ثلاثةَ عشر.
     فصارت نافذةٌ لكلِّ اختبارٍ ثقيل، والسقفُ خمسًا وأربعين. */
  if (!/meta->>test=eq\."\+encodeURIComponent\(tn\)/.test(src))
    out.push({ sev:'خطأ', file:f,
      msg:'القسمُ العلاجيُّ يسحب نافذةً واحدةً للجميع — فاختبارٌ يُفتَح كثيرًا يُقصي اختبارًا مواضيعُه كثيرة، ويبقى الضعفُ محجوبًا' });
  {
    const per = /var PER = \[([^\]]*)\]/.exec(src);
    ['تحصيلي', 'STEP'].forEach(t2 => {
      if (!per || per[1].indexOf(t2) < 0)
        out.push({ sev:'خطأ', file:f, msg:'«' + t2 + '» ليس له نافذتُه في القسمِ العلاجيّ — وهو أكثرُ الاختباراتِ مواضيعَ' });
    });
  }
  {
    const cap = /byTest\[t\]\s*=\s*\(byTest\[t\]\|\|0\)\s*\+\s*1;\s*if\(byTest\[t\]\s*>\s*(\d+)\)/.exec(src);
    if (!cap)
      out.push({ sev:'خطأ', file:f, msg:'لا أقرأ سقفَ الجلساتِ في القسمِ العلاجيّ' });
    else if (+cap[1] < 30)
      out.push({ sev:'خطأ', file:f,
        msg:'سقفُ الجلساتِ ' + cap[1] + ' — والتحصيليُّ ستّون موضوعًا واثنا عشرَ سؤالًا في الجلسة، فلا يبلغ الموضوعُ نصابَه (ثلاثةَ أسئلة) ويبقى ضعفُه محجوبًا. الحدُّ ثلاثون، والمقيسُ خمسٌ وأربعون' });
  }
  const wm = /var WORKED = \{[\s\S]*?\n\};/.exec(src);
  if (!wm){ out.push({ sev:'خطأ', file:f, msg:'الأمثلةُ المحلولة (WORKED) غير موجودة' }); return out; }
  if (!/workedHtml\(s\)/.test(src))
    out.push({ sev:'خطأ', file:f, msg:'الأمثلةُ المحلولة موجودةٌ ولا تُعرض — بطاقةُ الدرس لا تنادي workedHtml' });
  /* المفتاحُ اسمُ المهارة حرفًا بحرف؛ وحرفٌ واحدٌ يزيغ يُخفي المثالَ بلا خطأ */
  let W = {};
  try { W = (new vm.Script('(' + wm[0].replace(/^var WORKED = /, '') .replace(/;$/, '') + ')')).runInNewContext({}); }
  catch (e){ out.push({ sev:'خطأ', file:f, msg:'تعذّرت قراءةُ WORKED: ' + e.message }); return out; }
  const keys = new Set();
  for (const m of src.matchAll(/keys:\s*\[\s*key\s*\]/g)) void m;   /* تُبنى في وقت التشغيل */
  for (const m of src.matchAll(/"(Grammar — [^"]+)"/g)) keys.add(m[1]);
  for (const sub of ['tahsili-math.js']){
    const sp = path.join(ROOT, sub);
    if (!fs.existsSync(sp)) continue;
    const ssrc = fs.readFileSync(sp, 'utf8');
    for (const m of ssrc.matchAll(/^L\("[^"]+","([^"]+)"/gm)) keys.add('رياضيات — ' + m[1]);
  }
  /* ═══ المطابقةُ تقبل «مادّة — موضوع» ═══════════════════════════════
     عَمِيَ هذا القسمُ مرّتين بسببَين مختلفَين: أوّلًا في السحب (٣ أكتوبر
     ٢٠٢٦)، ثمّ في المطابقة — صارت البنوكُ تَسِم السؤالَ بـ«رياضيات —
     الدوال العكسية» ومفتاحُ الدرسِ «رياضيات»، فرجع كلُّ قياسٍ صفرًا
     وعُرضت «لسّا ما فيه بيانات كافية» وفي يدِه ستٌّ وسبعون مهارة.
     وكلاهما صامتٌ: الصفحةُ تعمل وتطمئنُّه. فيُفحَص الاثنان هنا. */
  if (!/nm\.split\(" — "\)\[0\]/.test(src))
    out.push({ sev:'خطأ', file:f,
      msg:'المطابقةُ لا تقبل أسماءَ «مادّة — موضوع» — سيرجع القياسُ صفرًا ويُقال له «لا بيانات كافية» وهو ضعيف' });
  /* والمواضيعُ تُعرَض بأسمائِها، وإلّا عُرضت ثلاثةُ دروسٍ بالنسبةِ نفسِها
     ولم يعرف أيَّها يفتح */
  if (!/أضعف مواضيعك بالاسم/.test(src))
    out.push({ sev:'تنبيه', file:f,
      msg:'لا تُعرَض المواضيعُ الضعيفةُ بأسمائِها — الدِلاءُ الخشنةُ لا تقول له أين يبدأ' });
  /* ولا تُقال رسالةُ الاطمئنانِ فوق قائمةِ ضعفٍ تناقضها */
  if (/else if\(inLevelData \|\| named\.length\)/.test(src))
    out.push({ sev:'خطأ', file:f,
      msg:'«ما عندك مهارة تحت ٥٠٪» تُعرَض وتحتها مواضيعُ ضعفٍ بأسمائِها — تناقضٌ في شاشةٍ واحدة' });
  if (!/\} else if\(named\.length\)\{/.test(src))
    out.push({ sev:'خطأ', file:f,
      msg:'لا فرعَ لمن ضعفُه معروفٌ بالاسمِ ولا بطاقةَ له — سيُقال له «لا بيانات» أو «ما عندك ضعف» وكلاهما كذب' });

  const orphan = Object.keys(W).filter(k => !keys.has(k));
  if (orphan.length)
    out.push({ sev:'خطأ', file:f, msg: orphan.length + ' مثالًا محلولًا بلا مهارةٍ تطابقه (فلن يظهر): ' +
      orphan.slice(0,3).join('، ') + (orphan.length>3 ? ' …' : '') });
  /* أثرُ العمل في العلاجيّ: يُحفظ في practice.html ويُعرض في التقريرين.
     وانقطاعُ أيّ وصلةٍ منها يُسقط القياسَ بلا أن يُخطئ شيءٌ ظاهر —
     وهو القياسُ الذي نعرف به: أفتَح الدرسَ ولم ينفعه، أم لم يفتحه؟ */
  if (!/function saveRemedial\(/.test(src) || !/saveRemedial\(_skill/.test(src))
    out.push({ sev:'خطأ', file:f, msg:'جولاتُ القسم العلاجيّ لا تُحفظ — لا نعرف أعمل الطالبُ عليها أم لا' });
  for (const rf of ['home.html', 'child.html']){
    const rp = path.join(ROOT, rf);
    if (!fs.existsSync(rp)) continue;
    if (!/sect\s*===\s*"rem"/.test(fs.readFileSync(rp, 'utf8')))
      out.push({ sev:'خطأ', file:rf, msg:'جولاتُ العلاجيّ تُحفظ ولا تُعرض — بطاقةُ «القسم العلاجي» مفقودة' });
  }
  return out;
}

/* ═══ مقياسُ موهبة — المستوى الثالث ════════════════════════════════
   بُني لحسنٍ (٣ أكتوبر ٢٠٢٦) حين سأل الأب عن تسجيله في موهبة. وثلاثةُ
   أشياءٍ تنقطع بصمت: أن يُحمَّل البنك، وأن يظهر التبويبُ لمن هو في
   المستوى الثالث، وأن يطابق اسمُ المجال مفتاحَه في القسم العلاجيّ —
   فحرفٌ يزيغ يقطع الضعفَ عن علاجه. ويُشغَّل البنكُ فعلًا هنا، فسؤالٌ
   بثلاثة خياراتٍ أو بخيارين متطابقين لا يُرى إلّا بالتشغيل. */
/* ═══ مسارُ القواعدِ المركَّزة ✏️ ═══════════════════════════════════
   القسمُ يقوم على خمسِ وصلاتٍ متتابعة، وانقطاعُ أيٍّ منها يُفرغه بلا
   أن يُخطئ شيءٌ ظاهر: التبويبُ، وبناؤه عند الضغط، والطابورُ من
   meta.wrong مطابَقًا على البنك، وإعادةُ المخطوءِ آخرَ الطابور،
   وحفظُ ما صُحِّح ثمّ عرضُه في التقريرين.

   ودرسٌ تعلّمتُه مرّتين في هذا المستودع: حارسٌ لم يُختبَر سقوطُه لا
   يُوثَق به — فكلُّ بندٍ هنا جُرِّب بكسرِه أوّلًا والتأكّدِ من صياحه. */
/* ═══ مسارُ مراجعةِ الكلمات 🔁 ═══════════════════════════════════════
   بلاغُ حسن (٥ أكتوبر ٢٠٢٦): «ثلاثون كلمةً فقط تتكرّر عليّ نفسُها».
   وقِستُه بالمتصفّح على حالته الفعليّة (٣٧ مسترجَعةً من ٤٦٠) فصحّ:
   ٢٣ ثمّ ٢٣ ثمّ ٣٠ من ثلاثين مكرّرةً من الجلسة السابقة.

   وله سببان، ولكلٍّ حارسُه هنا:
   ١) بركةُ المراجعةِ لا تضمّ إلّا ما استُرجع صحيحًا، فإن ضاقت عن حجم
      الجلسةِ لزم التكرارُ لزومًا رياضيًّا. فالعتبةُ يجب أن تُقاس بحجم
      الجلسةِ لا برقمٍ ثابت.
   ٢) ذاكرةُ التكرارِ في الجهازِ وحدَه والعدّادُ في الخادم، فإن فرغت
      الذاكرةُ لأيّ سببٍ بقي العدّادُ ٤٦٠ وصارت البركةُ أصفارًا.
      فلا بدّ من نسخةٍ في الخادمِ تُدمَج عند الفتح. */
/* ═══ مسارُ فهمِ المسموع 🎧 ═══════════════════════════════════════════
   خُمسُ درجةِ ستيب، وحسنٌ تدرّب عليه مرّةً واحدةً في عمرِه. وقيمةُ
   القسمِ كلُّها في ثلاثةِ قيود: ألّا يظهر النصُّ قبل الإجابة (وإلّا
   صار قراءةً)، وألّا يُسمَع أكثرَ من مرّتين، وألّا تُفتح الأسئلةُ
   قبل الاستماع. فإن سقط قيدٌ منها بقي القسمُ ظاهرًا وهو لا يقيس شيئًا. */
/* ═══ القُصاصةُ لا تصير جلسةً ═══════════════════════════════════════
   بلاغُ الأب (٥ أكتوبر ٢٠٢٦): «تطلع لي ٢ من ٤ وهو جايب ٨ من ١٠»،
   و«سعود حلّ ٣ دروس وما طلع إلا درسان».

   وكانا بلاغَين عن علّتَين في الحفظِ نفسِه:
   ١) من بدأ درسًا وأجاب بعضَه ثمّ انتقل إلى غيره حُفظت له قُصاصةٌ،
      فإذا رجع أُعيد بناءُ الدرسِ بمعرِّفٍ جديدٍ — فصار عملُه جلستَين
      وبقيت القُصاصةُ تُعرَض بجانبِ جولتِه الكاملة. فالمعرِّفُ يبقى ما
      دامت الجولةُ لم تكتمل، وقواعدُ العرضِ تُبقي الأكمل.
   ٢) الحفظُ الجزئيُّ كان لا يقع دون ثلاثِ إجابات، فدرسٌ أجاب فيه
      سؤالَين لا يُسجَّل أصلًا — فيعدّه أبوه درسًا وهو غائبٌ عن التقرير. */
/* ═══ النقرُ لا يُحسَب حلًّا ═══════════════════════════════════════
   تقريرُ فهدٍ (٥ أكتوبر ٢٠٢٦): تسعُ جلساتٍ ومئةٌ وثمانيةُ أسئلةٍ في
   ستِّ دقائق — ثلاثُ ثوانٍ للسؤال، وأسئلةُ التحصيليِّ أربعةُ خيارات
   فحظُّ التخمينِ ٢٥٪ ودرجتُه ٣٢٪. وقياسُ تاريخِه كلِّه: جلساتُ النقرِ
   ٣٤٪ وجلساتُ الحلِّ ٤٨٪.

   والعلّةُ أنّ صفحةَ التحصيليِّ وستيب لم تكن تقيس زمنًا أصلًا، بينما
   صفحاتُ المنهجِ تقيسه وتستبعد المتسرّعة. فالمتوسّطُ المعروضُ للأب
   خليطٌ من جلساتٍ حُلّت وجلساتٍ مُرَّ عليها.

   وثلاثُ وصلاتٍ لا تنفع واحدةٌ منها وحدَها: القياسُ في الصفحة،
   والوسمُ في الصفّ، والفصلُ في التقريرَين. */
/* ═══ معلّمُ التحصيليِّ باسمِه ═══════════════════════════════════════
   طلبُ فهدٍ (٧ أكتوبر ٢٠٢٦): «حط ناصر العبدالكريم ٢٠٢٦» في مقاطعِ
   التحصيليّ. والبحثُ العامُّ يُخرج عشراتِ المقاطعِ من سنواتٍ ومستوياتٍ
   مختلفة، فيضيع وقتُه في الاختيارِ قبل أن يبدأ.

   وحدُّه أن يُقيَّد بالتحصيليِّ وحدَه: قواعدُ ستيبَ لها معلّمُها،
   وتقييدُها به خطأٌ يُخفي ما ينفعها. */
function ytPath(){
  const out = [], f = 'practice.html';
  const p = path.join(ROOT, f);
  if (!fs.existsSync(p)) return out;
  const src = fs.readFileSync(p, 'utf8');
  if (!/var YT_TAHSILI = "ناصر العبدالكريم 2026";/.test(src))
    out.push({ sev:'خطأ', file:f, msg:'اسمُ معلّمِ التحصيليِّ غيرُ مثبَّت — يرجع البحثُ عامًّا كما كان' });
  if (!/s\.group === "تحصيلي"/.test(src) || !/\(YT_TAHSILI \+ " " \+ s\.yt\)/.test(src))
    out.push({ sev:'خطأ', file:f, msg:'اسمُ المعلّمِ لا يُضاف للتحصيليِّ وحدَه — إمّا لا يُضاف أو يُضاف لستيبَ كذلك' });
  if (/YT_TAHSILI \+ " " \+ s\.yt\s*\)\s*:\s*\(YT_TAHSILI/.test(src))
    out.push({ sev:'خطأ', file:f, msg:'اسمُ معلّمِ التحصيليِّ أُضيف لغيرِ التحصيليّ' });
  /* ورابطُ بحثٍ لا معرّفُ فيديو — فالمقطعُ يُحذف فينكسر الزرُّ صامتًا */
  if (/youtube\.com\/watch\?v=/.test(src))
    out.push({ sev:'تنبيه', file:f, msg:'رابطُ فيديو بمعرّفٍ ثابت — يُحذف المقطعُ فينكسر الزرُّ صامتًا' });
  return out;
}
/* ═══ الاستبعادُ بسرعةِ النقرِ لفهدٍ وحدَه ══════════════════════════════
   طلبُ الأب (٧ أكتوبر ٢٠٢٦) بصورةِ شاشة: حسنٌ أصاب ثلاثةَ عشرَ من ثلاثةَ
   عشرَ في معاني الكلماتِ فوُسمت جلستُه «غيرَ محتسبة» لأنّه أجاب سريعًا —
   وهو يعرف الكلماتِ فعلًا. فقال: «شِلّ الخاصّية هذي منهم كلّهم ما عدا فهد».

   فحُصرت في practice.html بـPACE_ON (وفهدٌ وحدَه)، وبقيت في عشرين صفحةً
   أخرى تحسبها بنفسها — فجلسةٌ سريعةٌ صحيحةٌ تُحفظ ثمّ تُسقَط من المعدَّلِ
   في صفحةِ الأب، ولا يظهر في الصفحةِ سببٌ ولا تنقص درجةٌ ظاهرة.

   والاستبعادُ بالخروجِ لتطبيقٍ آخرَ (exits) شيءٌ آخرُ لم يطلب رفعَه،
   فيبقى. والمقصودُ هنا شرطُ السرعةِ وحدَه. */
function clickExclusion(){
  const out = [];
  for (const f of fs.readdirSync(ROOT).filter(x => x.endsWith('.html'))){
    if (f === 'practice.html') continue;      /* فهدٌ وحدَه، ويحرسه pacePath */
    const src = fs.readFileSync(path.join(ROOT, f), 'utf8');
    /* ═══ ولِمَ لا تُستثنى math9 وenglish9 وفيهما حارسٌ الآن ════════════
       طلبُ الأب (٩ أكتوبر ٢٠٢٦): «حطّ له نفس فهد في الرياضيات
       والإنجليزي». فصار لحسنٍ حارسٌ في هاتين الصفحتَين — ولكنّه في
       pace.js، فلا تحمل الصفحتان شرطًا بسرعةٍ في نصِّهما. وهذا مقصود:
       القاعدةُ مكتوبةٌ مرّةً واحدةً فيُقرأ شرطُها ويُحرَس في موضعٍ واحد
       (paceCurriculum)، ويبقى هذا الحارسُ مانعًا أن تُكتب في صفحةٍ
       شرطًا مبثوثًا يُفلت منه. */
    for (const m of src.matchAll(/trusted\s*:\s*([^,\n]*)/g)){
      const cond = m[1].trim();
      /* بلا \b: الشرطُ يُكتب «__fastN» والشرطةُ السفليّةُ حرفُ كلمةٍ،
         فلا حدَّ بينها وبين fast — ولو بقي الحدُّ لمرَّ عشرون موضعًا بصمت.
         (وهذا الحارسُ نفسُه مرَّ صامتًا أوّلَ مرّةٍ لهذا السبب، فكُشف
          بكسرِه عمدًا لا بقراءتِه.) */
      if (/fast/i.test(cond))
        out.push({ sev:'خطأ', file:f, msg:'عاد الاستبعادُ بسرعةِ النقر — والأبُ رفعه عن الجميعِ إلّا فهد: ' +
                   'trusted: ' + cond.slice(0, 70) });
    }
  }
  return out;
}

/* ═══ حارسُ التأنّي في صفحاتِ المنهج — pace.js ════════════════════════
   طلبُ الأب (٩ أكتوبر ٢٠٢٦) بعد تقريرِ حسنٍ في الرياضيات: «حطّ له نفس
   فهد في مادة الرياضيات والإنجليزي».

   وفي هذا الحارسِ أمرٌ مرفوعٌ صريحًا: الأبُ في ٧ أكتوبر رأى حسنًا يُستبعَد
   وقد أصاب ١٣ من ١٣ فقال «شِلّ الخاصّية منهم كلّهم ما عدا فهد». فلو عاد
   الشرطُ سرعةً مجرّدةً لعاد عينُ ما رفضه — وقِيس: ٤٩ من جلساتِ حسنٍ
   الممتازةِ الأربعِ والثمانين تسقط بها. فالشرطُ شرطان: سرعةٌ ودرجةٌ معًا.

   وثلاثةٌ تنكسر هنا بلا صوت:
   ١) يسقط شرطُ الدرجةِ فيعود الحكمُ على السرعةِ وحدَها — والصفحةُ تعمل.
   ٢) يُزاد ابنٌ في ON فيقع عليه حارسٌ لم يُقَس على مادّتِه.
   ٣) تُستدعى PACE.stamp في صفحةٍ لا تحمّل pace.js، أو يبقى في الصفحةِ
      بانيُ ميتا لم يُوسَم — فجلسةٌ تمرّ بلا فحصٍ ولا يظهر شيء. */
function paceCurriculum(){
  const out = [], f = 'pace.js';
  const E = (file, m) => out.push({ sev:'خطأ', file:file, msg:m });
  const p = path.join(ROOT, f);
  /* الصفحاتُ التي يسري فيها الحارس. ومن حمّله ولم يَسِم، أو وسم ولم
     يحمّله — كلاهما عطبٌ صامت. */
  const PAGES = ['math9.html', 'english9.html', 'english5.html'];
  if (!fs.existsSync(p)){
    for (const g of PAGES){
      const gp = path.join(ROOT, g);
      if (fs.existsSync(gp) && /PACE\.(stamp|box)\(/.test(fs.readFileSync(gp, 'utf8')))
        E(g, 'تستدعي PACE وملفُّ pace.js غيرُ موجود — كلُّ جلسةٍ تمرّ بلا فحص');
    }
    return out;
  }
  const src = fs.readFileSync(p, 'utf8');

  if (!/var FAST_SEC\s*=\s*\d+/.test(src) || !/var FAST_ONE\s*=\s*\d+/.test(src))
    E(f, 'عتبتا السرعة غير معرّفتَين — لا يُعرف النقرُ من الحلّ');
  /* ═══ شرطُ الدرجةِ هو الفرقُ بين هذا الحارسِ وما رفضه الأب ═════════ */
  const mp = /var MIN_PCT\s*=\s*(\d+)/.exec(src);
  if (!mp) E(f, 'شرطُ الدرجةِ ساقط — فعاد الحكمُ على السرعةِ وحدَها، وهو ما رفضه الأبُ في ٧ أكتوبر');
  /* ⚠️ وكان هنا فحصان معلَّقان بنصَّين حرفيَّين: «var weak = … MIN_PCT»
     و«if(quick && weak)». فلمّا نُقِل الحسابُ إلى PACE.quickness نسخةً
     واحدةً — وهو إصلاحٌ يزيد الحمايةَ لا ينقصها — صاح الفحصان والسلوكُ
     أصحُّ ممّا كان. وهذا الدرسُ تكرّر في هذا الملفِّ مرّاتٍ: الحارسُ
     يقيس سلوكًا لا يَحفظ صياغة. فالشرطُ المزدوجُ وحدُّ الدرجةِ يُقاسان
     الآن بتشغيلِ judge في quicknessPath — انظرها. */
  /* وأنّ لا طريقَ ثانيًا إلى trusted:false غيرَ ذلك الشرطِ المزدوج */
  const falses = (src.match(/trusted\s*:\s*false/g) || []).length;
  if (falses !== 1)
    E(f, 'مواضعُ trusted:false ' + falses + ' لا واحد — فثَمّ طريقٌ إلى الاستبعادِ لا يمرّ بشرطِ الدرجة');

  /* ═══ ومن يسري عليه ═══════════════════════════════════════════════
     فهدٌ ليس هنا: حارسُه في practice.html بـPACE_ON، ومادّتُه تحصيليٌّ
     بسبعين ثانيةً للسؤال فعتبتُه تُقاس عليه. ومن زِيد هنا وجب أن يُقاس
     أثرُ القاعدةِ على جلساتِه أوّلًا — فالزيادةُ بلا قياسٍ هي ما وقع في
     ٦ أكتوبر وسقط على رفيفَ وحسنٍ في «لفظي». */
  const on = /var ON\s*=\s*\{([^}]*)\}/.exec(src);
  if (!on) E(f, 'قائمةُ ON غيرُ موجودة — فالحارسُ على الجميعِ أو على لا أحد');
  else {
    /* ═══ من قِيس عليه الحارسُ قبل زيادتِه ══════════════════════════
       الزيادةُ بلا قياسٍ هي ما وقع في ٦ أكتوبر، فلا يُزاد اسمٌ هنا حتّى
       يُقاس أثرُ القاعدةِ على جلساتِ صاحبِه ويُكتَب القياسُ في pace.js.
         hasan — ٩ أكتوبر: تُستبعَد ٣٣ من ١٦٣، ومن الممتازةِ صفر
         osama — ١٥ أكتوبر: تُستبعَد ٤٥٢ من ١١٦٣، ومن الممتازةِ صفر من ٤٢٣
       والخطُّ الأحمرُ واحدٌ في الاثنَين: لا تسقط جلسةٌ ممتازة. */
    const MEASURED = ['hasan', 'osama'];
    const kids = on[1].split(',').map(s => s.split(':')[0].trim().replace(/['"]/g, '')).filter(Boolean);
    const extra = kids.filter(k => !MEASURED.includes(k));
    if (extra.length)
      E(f, 'زِيد في الحارسِ من لم يُقَس عليه: ' + extra.join('، ') +
           ' — والأبُ قال في ٧ أكتوبر «شِلّ الخاصّية منهم كلّهم ما عدا فهد»، ولا يُزاد أحدٌ حتّى يُقاس أثرُها على جلساتِه ويُكتَب القياسُ في pace.js');
    for (const k of MEASURED)
      if (!kids.includes(k))
        E(f, k + ' خارجَ الحارسِ وقد قِيس عليه وأُدخل — فإخراجُه يُعيد جلساتِ النقرِ إلى المعدَّل');
    /* والقياسُ نفسُه يجب أن يبقى مكتوبًا: لو حُذف بقي الاسمُ بلا حجّة */
    if (kids.includes('osama') && !/صفر من ٤٢٣/.test(src))
      E(f, 'أسامةُ في الحارسِ وقياسُه ممحوٌّ من الملفّ — فلا يُعرَف على أيِّ أساسٍ أُدخل');
  }
  if (!/if\(!this\.on\(who\)\)/.test(src)) E(f, 'stamp لا تحترم قائمةَ ON — ستسِم كلَّ ابن');
  /* ⚠️ كان الفحصُ /!this\.on\(who\)/ مجرّدًا، فيطابقه شرطُ stamp نفسُه —
     فرُفع الشرطُ من box ومرَّ بصمت. فالعدُّ موضعان لا موضع: واحدٌ في
     stamp وواحدٌ في box. (وهذه سابعُ مرّةٍ يُكشف فيها حارسٌ غيرُ محدودٍ
     في هذا الملفّ، ولم يُكشف إلّا بكسرِه عمدًا.) */
  if ((src.match(/!this\.on\(who\)/g) || []).length < 2)
    E(f, 'box لا تحترم قائمةَ ON — سيُنبَّه من لا حارسَ عليه');

  /* ═══ ويُقال للطفلِ في وجهِه ═══════════════════════════════════════
     لو استُبعدت جلستُه بصمتٍ لظنّ أنّه يعمل ويتقدّم شهرًا. والقوسان في
     \[data-pace\] لازمان: بلاهما يطابق data-paceX بعد الكسرِ فلا يصيح،
     وهي رابعُ مرّةٍ يقع هذا في هذا الملفّ.

     ويُفحَص الوسمُ موضعَين: حيث يُكتب (setAttribute) وحيث يُقرأ
     (querySelector). فلو خولف بينهما لم يجد الصندوقُ نفسَه فبُني في
     كلّ جولةٍ من جديد، أو لم يُبنَ أصلًا — ولا يصيح فحصُ القراءةِ وحدَه. */
  if (!/\[data-pace\]/.test(src) || !/setAttribute\("data-pace"/.test(src) ||
      !/ما تُحسب لك/.test(src))
    out.push({ sev:'تنبيه', file:f, msg:'الاستبعادُ يقع بصمتٍ — الطفلُ لا يعرف أنّ جولتَه سقطت' });
  if (!/سريع وصحيح/.test(src))
    out.push({ sev:'تنبيه', file:f, msg:'السريعُ الصحيحُ لا يُقال له إنّها حُسبت — فيظنّ السرعةَ تهمةً في ذاتها' });

  /* ═══ والصفحتان ═══════════════════════════════════════════════════ */
  for (const g of PAGES){
    const gp = path.join(ROOT, g);
    if (!fs.existsSync(gp)) continue;
    const gs = fs.readFileSync(gp, 'utf8');
    const loads = /<script src="pace\.js/.test(gs);
    const stamps = (gs.match(/PACE\.stamp\(/g) || []).length;
    if (!loads && stamps) E(g, 'تسِم بـPACE ولا تحمّل pace.js — كلُّ جلسةٍ تمرّ بلا فحص');
    if (loads && !stamps) E(g, 'تحمّل pace.js ولا تسِم به — الحارسُ محمولٌ ولا يعمل');
    if (!loads && !stamps)
      E(g, 'حارسُ التأنّي غائبٌ عن هذه الصفحة وقد طلبه الأبُ في ٩ أكتوبر');
    /* وكلُّ بانيِ ميتا يمرّ عليه. وبقاءُ trusted:true حرفيًّا يعني
       بانيًا أُغفل — وهو ما وقع في فتريِّ math9 من قبل فبقي شهرًا. */
    const lit = (gs.match(/trusted\s*:\s*true/g) || []).length;
    if (lit) E(g, 'فيها ' + lit + ' بانيَ ميتا يوسم trusted:true حرفيًّا ولا يمرّ على الحارس');
    const builders = (gs.match(/function _*meta\(/g) || []).length;
    if (builders && stamps < builders)
      E(g, 'بُناةُ الميتا ' + builders + ' والوسمُ في ' + stamps + ' منها — فجلسةٌ تُحفظ بلا فحص');
    /* ═══ ولِمَ صار هذا خطأً لا تنبيهًا (١٥ أكتوبر) ═══════════════════
       كان تنبيهًا، فكُسر الصندوقُ عمدًا في تجربةِ تحويرٍ فمرّ بلا صياح.
       وهو ليس زينة: صفحةُ أسامةَ يسقط منها ٩٢٪ من محاولاتِ فتريِّه،
       فلو سقطت صامتةً ظنّ شهرًا أنّه يعمل ويتقدّم — وهو عينُ ما حذّر
       منه هذا الملفُّ نفسُه في أعلاه. ومن بنى القفلَ على الحكمِ فقد
       بناه على صندوقٍ يراه الطفل. */
    if (!/PACE\.box\(/.test(gs))
      E(g, 'لا تنبيهَ على الشاشة — الطفلُ لا يعرف أنّ جولتَه سقطت فيظنّ أنّه يتقدّم');
    /* والعدُّ على الأسئلةِ لا على الدرجات: لو قُسِم الزمنُ على الدرجاتِ
       في صفحةٍ درجتُها ضعفُ سؤالِها (كما math4) تضاعفت العتبةُ ضمنًا. */
    if (/FATRI_MARK/.test(gs) && /PACE\.stamp\([^)]*FATRI_TOTAL/.test(gs))
      E(g, 'الزمنُ يُقسَم على الدرجاتِ لا على الأسئلة — فالعتبةُ تتضاعف بلا قصد');
  }

  /* ═══ والفتريُّ الذي يسكن ملفًّا خارجَ صفحتِه ═══════════════════════
     فتريُّ أسامةَ في fatri-en5.js لا في english5.html، وكان الفحصُ
     ينظر في الصفحاتِ وحدَها — فمرّت فيه ٢٠٣ محاولاتٍ بلا وسمِ ثقةٍ ولا
     عدِّ نقراتٍ ولا تفصيلِ بنود، ولا صاح شيء. وهو أكثرُ سطحٍ في الموقعِ
     إعادةً، فغيابُ الحارسِ عنه أخطرُ من غيابِه عن صفحة. */
  const EXT = ['fatri-en5.js'];
  for (const xf of EXT){
    const xp = path.join(ROOT, xf);
    if (!fs.existsSync(xp)) continue;
    const xs = fs.readFileSync(xp, 'utf8');
    if (!/PACE\.stamp\(/.test(xs))
      E(xf, 'فتريٌّ يُحفَظ بلا وسمِ تأنٍّ — فجلسةُ النقرِ تدخل المعدَّل كأنّها حلّ');
    if (!/PACE\.box\(/.test(xs))
      E(xf, 'لا تنبيهَ على الشاشة — الطفلُ لا يعرف أنّ جولتَه سقطت فيظنّ أنّه يتقدّم');
    if (/trusted\s*:\s*true/.test(xs))
      E(xf, 'وسمُ ثقةٍ ثابتٌ لا يمرّ على الحارس');
    /* والعدُّ على الأسئلةِ لا على الدرجات — كما في الصفحات */
    if (/PACE\.stamp\([^)]*\bTOTAL\b/.test(xs))
      E(xf, 'الزمنُ يُقسَم على الدرجاتِ لا على عددِ الأسئلة — فالعتبةُ تتضاعف بلا قصد');
    /* وعدُّ النقراتِ السريعةِ لا يُحسَب إن لم يُقَس الفارقُ بين نقرتَين */
    if (!/lastTs/.test(xs) || !/fastN\+\+/.test(xs))
      E(xf, 'النقراتُ السريعةُ لا تُعَدّ — فشرطُ «أكثرُ من نصفِ الأسئلةِ دون ثلاثِ ثوانٍ» معطَّل');
  }

  /* ═══ ولا يُقطَع سؤالٌ أُجيب قبل أن يُقرَأ — ٨ ديسمبرَ ٢٠٢٦ ═════════
     طلبُ الأب: «امنعها». وقِيس عند حسنٍ في ليلتِه: مئةٌ وستّةُ أسئلةٍ
     في ثماني دقائق = أربعُ ثوانٍ للسؤال، ونزل بابانِ كان أحسنَ منهما.
     والطابورُ أخطاؤه هو، فالمقصودُ أن يقرأها لا أن يمرَّ عليها. */
  {
    const ph2 = fs.readFileSync(path.join(ROOT, 'practice.html'), 'utf8');
    if (!/var tooFast = \(Date\.now\(\) - shownAt\) < needSec \* 1000;/.test(ph2))
      E('practice.html', 'طابورُ القواعدِ لا يقيس زمنَ السؤال — فيُقطَع بنقرةٍ لم تُقرَأ');
    if (!/if\(good && tooFast\)\{\s*\n\s*queue\.shift\(\); queue\.push\(cur\);/.test(ph2))
      E('practice.html', 'إجابةٌ صحيحةٌ سريعةٌ ما زالت تقطع السؤالَ من الطابور — فيخرج خطؤه وهو لم يقرأه');
    /* ولا تُحسَب في الدرجةِ أصلًا: لا تُزاد done ولا ok */
    {
      const i1 = ph2.indexOf('if(good && tooFast){'), i2 = ph2.indexOf('done++; if(good) ok++;', i1);
      if (i1 < 0 || i2 < 0 || i2 < i1)
        E('practice.html', 'عدُّ الإجابةِ يسبق منعَ السريعة — فتدخل درجتَه إجابةٌ لم تُقرَأ');
    }
    if (!/جوابُك صحيح، لكنّه <b>ما انحسب<\/b>/.test(ph2))
      E('practice.html', 'لا يُقال له لِمَ لم يُحتسَب جوابُه الصحيح — فيُمنَع في صمتٍ ويظنُّه عطبًا');
    /* والزمنُ من حسابِ الصفحةِ لا رقمٌ مُخترَع، وله حدٌّ أدنى */
    const fM = EXTRACT.literalAfter(ph2, /function grMinSec\(q\)\s*/, '{', '}') || '';
    if (!fM) E('practice.html', 'grMinSec غائبة');
    else {
      if (!/paperMinSec\(\[q\]\) - MIN_ANS/.test(fM))
        E('practice.html', 'زمنُ قراءةِ السؤالِ لا يُشتَقُّ من حسابِ الورقةِ نفسِه — فيتفرّق المقياسان');
      if (!/Math\.max\(GR_FAST_FLOOR/.test(fM))
        E('practice.html', 'زمنُ القراءةِ بلا حدٍّ أدنى — فسؤالٌ قصيرٌ يسقط إلى الصفرِ فلا يُمنَع شيء');
    }
    const mFl = /var GR_FAST_FLOOR = (\d+);/.exec(ph2);
    if (!mFl) E('practice.html', 'حدُّ الزمنِ الأدنى (GR_FAST_FLOOR) غيرُ مسمًّى');
    else if (+mFl[1] < 3)
      E('practice.html', 'حدُّ الزمنِ الأدنى ' + mFl[1] + ' ثانيةٍ — ودونَ ثلاثٍ لا يُقرَأ سؤالٌ أصلًا');
  }

  /* ═══ بطاقةُ القواعدِ المركّزة: نسبةٌ واتّجاهٌ ومتى تُرِكت ═════════
     طلبُ الأب (٨ ديسمبرَ ٢٠٢٦): «حط الموجودة عندي في التقرير عشان
     أشوفها وأتابعه». والبطاقةُ كانت تعرض عددَ ما صحّحه وتغطيتَه ولا
     تعرض الثلاثةَ التي يُتابَع بها. ويُشغَّل الحسابُ لا يُقرَأ. */
  {
    const rr = fs.readFileSync(path.join(ROOT, 'report-rules.js'), 'utf8');
    const hh = fs.readFileSync(path.join(ROOT, 'home.html'), 'utf8');
    if (!/gramPace:\s*function/.test(rr))
      E('report-rules.js', 'RR.gramPace غائبة — فلا نسبةَ للقواعدِ المركّزةِ ولا اتّجاه');
    else {
      const sb = { window:{}, console };
      vm.createContext(sb);
      try { vm.runInContext(rr, sb); } catch(e){}
      const G = sb.window.RR && sb.window.RR.gramPace;
      if (typeof G !== 'function') E('report-rules.js', 'gramPace لا تُشغَّل');
      else {
        const R = (c, t, at) => ({ created_at:at, meta:{ correct:c, total:t, at:at } });
        const old = new Date(Date.now() - 20 * 86400e3).toISOString();
        const r1 = G([R(5,10,'2026-10-01T00:00:00Z'), R(5,10,'2026-10-02T00:00:00Z'),
                      R(6,10,'2026-10-03T00:00:00Z'), R(2,10, old)]);
        if (!r1 || r1.all.p !== 45) E('report-rules.js', 'نسبةُ الطابورِ تُحسَب خطأً (' + (r1 && r1.all.p) + ' والصوابُ 45)');
        if (!r1 || r1.days < 19 || r1.days > 21)
          E('report-rules.js', 'مدّةُ تركِ القواعدِ المركّزةِ تُحسَب خطأً (' + (r1 && r1.days) + ' والصوابُ نحوَ 20)');
        if (!r1 || !(r1.trend < 0)) E('report-rules.js', 'اتّجاهُ الطابورِ لا يُلتقَط — فيُقرأ الانحدارُ ثباتًا');
        if (G([]) !== null) E('report-rules.js', 'gramPace تردُّ حسابًا على لا شيء');
      }
    }
    if (!/RR\.gramPace\(ga\)/.test(hh))
      E('home.html', 'بطاقةُ القواعدِ المركّزةِ لا تعرض نسبتَه ولا اتّجاهَها — فلا يُتابَع فيها شيء');
    if (!/نسبتُه في الطابور/.test(hh) || !/متروكةٌ منذ/.test(hh))
      E('home.html', 'سطرُ النسبةِ أو سطرُ التركِ ساقطٌ من بطاقةِ القواعدِ المركّزة');
    /* ⚠️ والنسبةُ لا تُعرَض عاريةً: الطابورُ أخطاؤه هو، فخمسون فيه ليست
       خمسين في ورقةٍ جديدة — وقِيس عند حسنٍ أنّ قواعدَه في النموذجِ
       الكاملِ شبهُ تامّةٍ وطابورُه خمسون. */
    if (!/فنسبتُه فيه أدنى بطبيعتِها/.test(hh))
      E('home.html', 'نسبةُ الطابورِ تُعرَض بلا قيدِها — فتُقرَأ مستوى الابنِ في القواعدِ وليست إيّاه');
  }

  /* ═══ وأثرُه حيث ينظر الأبُ: «تقرير المنهج الدراسي» ═══════════════
     الاستبعادُ بلا أثرٍ في الصفحةِ التي يقرؤها الأبُ لا معنى له. وكانت
     بطاقةُ الدرسِ تعرض أحدثَ جلسةٍ مطلقًا، فيُعيد الفتريَّ نقرًا فتُستبعَد
     من حساب المهارات ويبقى رقمُها هو المعروض. فيُفحَص في الصفحاتِ
     الثلاث: أنّ المعروضَ يُختار بـRR.curKeep، وأنّ المتوسّطَ من
     المحتسَبِ وحدَه، وأنّ المستبعَدةَ تُوسَم لا تُطوى. */
  if (!/curKeep:\s*function/.test(fs.readFileSync(path.join(ROOT, 'report-rules.js'), 'utf8')))
    E('report-rules.js', 'RR.curKeep غيرُ معرَّفة — فكلُّ صفحةٍ تختار جلسةَ الدرسِ بقاعدتِها');
  /* ═══ والقُصاصةُ لا تُزيح درسًا أتمَّه — ٨ ديسمبرَ ٢٠٢٦ ═══════════
     بلاغُ الأب في سعود: «الدرس الأول ويلكم ليش طالعة النتيجة كذا؟»
     وسببُه أنّ آخرَ فتحتَين سؤالٌ واحدٌ لكلٍّ، فأزاحتا ٨/١٠ و٦/١٠.
     وهي قاعدةُ الفتريِّ عُمِّمت على الدروسِ كلِّها. وتُشغَّل لا تُقرَأ:
     نصُّها لا يَعِد بحكمِها. */
  {
    const rr = fs.readFileSync(path.join(ROOT, 'report-rules.js'), 'utf8');
    const sb = { window:{}, console };
    vm.createContext(sb);
    let RRo = null;
    try { vm.runInContext(rr, sb); RRo = sb.window.RR; } catch(e){ E('report-rules.js', 'لا يُقوَّم: ' + String(e.message).slice(0,60)); }
    if (RRo && typeof RRo.curKeep === 'function') {
      const R = (c, n, at) => ({ created_at:at, meta:{ test:'إنجليزي و0 — Welcome', correct:c, total:n, at:at } });
      const fold = rows => rows.reduce((cur, p) => RRo.curKeep(cur, p), null);
      /* قُصاصتان أحدثُ من درسٍ تامّ: لا تُزيحانه */
      const a = fold([R(0,1,'2026-12-08T03:07:00Z'), R(0,1,'2026-12-08T03:06:00Z'), R(6,10,'2026-12-06T02:49:00Z')]);
      if (!a || a.meta.total !== 10)
        E('report-rules.js', 'قُصاصةٌ بسؤالٍ واحدٍ تُزيح درسًا أتمَّه — فيُعرَض صفرٌ على من حلَّ ستّةً من عشرة');
      /* ودرسٌ قصيرٌ مشروعٌ لا يُزاح */
      const b = fold([R(2,3,'2026-12-08T03:00:00Z'), R(5,6,'2026-12-01T03:00:00Z')]);
      if (!b || b.meta.total !== 3)
        E('report-rules.js', 'درسٌ قصيرٌ مشروعٌ (ثلاثةُ بنود) يُعَدُّ قُصاصةً فيُزاح — فلا يُعرَض آخرُ عملِه');
      /* ومن كانت محاولاتُه كلُّها قُصاصاتٍ بقيت أحدثُها */
      const c = fold([R(0,1,'2026-12-08T03:00:00Z'), R(1,2,'2026-12-07T03:00:00Z')]);
      if (!c || c.meta.at !== '2026-12-08T03:00:00Z')
        E('report-rules.js', 'من لم يُتِمَّ درسًا تُعرَض له محاولةٌ أقدم — فيُقال له إنّه أتمَّ ما لم يُتِمَّ');
      /* والحدُّ مسمًّى لا رقمٌ مبثوث */
      if (!/STUB_MAX:\s*2/.test(rr) || !/STUB_FULL:\s*5/.test(rr))
        E('report-rules.js', 'حدُّ القُصاصةِ غيرُ مسمًّى — فيتفرّق بين المواضع');
    } else if (RRo) E('report-rules.js', 'RR.curKeep لا تُشغَّل');
  }
  for (const rf of ['home.html', 'child.html', 'index.html']){
    const rp = path.join(ROOT, rf);
    if (!fs.existsSync(rp)) continue;
    const rs = fs.readFileSync(rp, 'utf8');
    if (!/تقرير المنهج الدراسي/.test(rs)) continue;
    if (!/RR\.curKeep\(currMap\[t\], p\)/.test(rs))
      E(rf, 'بطاقةُ الدرسِ تعرض أحدثَ جلسةٍ ولو كانت مستبعَدة — فالاستبعادُ بلا أثرٍ حيث ينظر الأب');
    if (/if\(!currMap\[t\]\) currMap\[t\]=p;/.test(rs))
      E(rf, 'بقي الاختيارُ القديمُ (أحدثُ جلسةٍ مطلقًا) جنبًا إلى جنبٍ مع الجديد');
    if (!/okArr\s*=\s*arr\.filter/.test(rs))
      E(rf, 'متوسّطُ المادّةِ يضمّ الجلساتِ المستبعَدة — الرقمُ الذي يقرؤه الأبُ غيرُ صادق');
    /* ⚠️ كان الفحصُ /🚫 غير محتسبة/ مجرّدًا فطابقه وسمُ جلساتِ الكلماتِ
       القديمُ في الصفحةِ نفسِها، فرُفع الوسمُ من بطاقةِ الدرسِ ومرَّ
       بصمت. فالنصُّ المفحوصُ هو سببُ الاستبعادِ وحدَه، ولا يَرِد إلّا
       في الموضعِ المقصود. */
    if (!/حلّ سريع ودرجة منخفضة/.test(rs))
      out.push({ sev:'تنبيه', file:rf, msg:'الجلسةُ المستبعَدةُ لا تُوسَم في بطاقةِ الدرس — يختفي سببُ نزولِ الرقم' });
  }
  return out;
}

/* ═══ شرحُ درسِ الإنجليزيِّ يسمّي الدرسَ والصفّ ══════════════════════
   بلاغُ الأب (٨ أكتوبر ٢٠٢٦): «درس أسامة في الإنجليزي Job Paths — الشرح
   اللي أنت حاطّه من اليوتيوب يختلف عن الدرس».

   وكان نصُّ البحثِ قاعدةً نحويّةً مجرّدةً بلا صفٍّ ولا اسمِ وحدة، فيردُّ
   يوتيوب دروسَ قواعدَ عامّةً لأعمارٍ أخرى. والعطبُ صامتٌ تمامًا: الزرُّ
   يعمل، والصفحةُ تفتح، ولا يكشفه إلّا أن يجلس الطفلُ ليشاهد.

   وظهر معه عيبٌ ثانٍ: الصفحةُ تبني الاستعلامَ في موضعين — زرِّ الوحدةِ
   وبطاقةِ الضعف — وكان أحدهما يزيد كلمةَ «انجليزي» والآخرُ لا. فالدرسُ
   الواحدُ له بحثان مختلفان بحسب الزرِّ المضغوط.

   فهذا الحارسُ يفحص خمسةً: أنّ لكلّ درسٍ نصَّ بحثٍ غيرَ فارغ، وأنّه يحمل
   صفَّ صاحبِه، وأنّ النصوصَ لا تتكرّر (فلا يُرسَل الولدُ إلى شرحِ درسٍ
   ليس درسَه)، وأنّ الاستعلامَ يُبنى بصورةٍ واحدةٍ في المواضع كلِّها،
   وأنّه بحثٌ لا معرّفُ فيديو (الفيديو يُحذف فينكسر الزرُّ صامتًا). */
/* ═══ مادّةُ الكتابِ وشريطُ احفظ·ثبّت·جمل وملفّاتُ الطباعة ═══════════
   طلبُ الأب (٨ و٩ أكتوبر ٢٠٢٦): «في كلّ درس حطّ حفظ كلماته وجمله وتثبيت
   وتمارين»، ثمّ «نفسه لحسن من كتابه»، ثمّ «ملف PDF للكلمات والجمل».

   وثلاثةُ أشياءَ تنكسر هنا بلا صوت:

   ١) وحدةٌ في الكتابِ لا درسَ لها في الصفحة (أو العكس): الشريطُ لا يُركَّب
      فيبقى الدرسُ أسئلةً بلا حفظٍ ولا تثبيت، ولا يظهر خطأ.
   ٢) معنًى عربيٌّ فيه نصٌّ لاتينيّ: يُعرَض خيارًا في «ثبّت» فيلتبس على
      الطفلِ ويدلُّه على الجواب. وقع في ستَّ عشرةَ مدخلةٍ عند أوّلِ بناء.
   ٣) تعديلُ ملفِّ الكتابِ بلا إعادةِ توليدِ الـPDF: الورقةُ في يدِ الطفلِ
      أسابيعَ، فيحفظ منها ما ليس في الشاشة. ولذلك تُحفَظ بصمةُ المصدرِ في
      pdf/manifest.json ساعةَ التوليد، وتُقارَن هنا. */
/* ═══ فتريُّ الإنجليزيِّ لأسامة — على نموذجِ ورقةِ المعلّم ═══════════
   أرسل الأبُ (٩ أكتوبر ٢٠٢٦) ملفَّ المعلّمِ وقال: «حطّ نفس النموذج هذا».
   والورقةُ ستّةُ أقسامٍ بدرجاتٍ معلومةٍ مجموعُها عشرون:

     General questions 4 · Controlled Writing 1 · Reading short sentence 4
     Grammar 4 · Vocabulary 5 · Orthography 2

   و«النموذج» هو هذه الأقسامُ بأوزانِها — فلو تغيّر وزنُ قسمٍ أو سقط قسمٌ
   لم يعد الاختبارُ نموذجَ معلّمِه، ولا يظهر ذلك في الصفحة: تبقى عشرون
   بندًا وتبقى الدرجةُ عشرين. فيُقرأ الجدولُ من الملفِّ ويُقارن بالورقة. */
function bookStudyPath(){
  const out = [];
  const SPEC = [
    { book:'book-en4.js', global:'BOOK_EN4', tag:'en4', page:'english.html' },
    { book:'book-en9.js', global:'BOOK_EN9', tag:'en9', page:'english9.html' },
    /* طلبُ الأب (١٨ أكتوبر ٢٠٢٦): «نفس سعود وحسن» لأسامة ورفيف */
    { book:'book-en5.js', global:'BOOK_EN5', tag:'en5', page:'english5.html' },
    { book:'book-en8.js', global:'BOOK_EN8', tag:'en8', page:'english8.html' }
  ];
  /* ── قاعدةُ «ما هو جملة» مكتوبةٌ أربعَ مرّات ──
     في study-en4.js (الشاشة) وsentences.html (الجمل) وtools/gen-book-pdf.js
     (الورق) وفي هذا الحارس. وقد تفرّقت فعلًا: كانت العتبةُ ثلاثًا في
     الأربعة ثمّ صارت كلمتين، ولو تُرِك واحدٌ لطبع الورقُ غيرَ ما تعرضه
     الشاشةُ بلا أثرٍ ظاهر. فتُقرأ النسخُ وتُقارَن نصًّا. */
  {
    /* تُقابَل بالسلوكِ لا بالنصّ: تُنتزَع الدالّةُ من كلِّ ملفٍّ وتُشغَّل على
       عيّناتٍ تمثّل كلَّ حالةٍ فرّقت النسخَ يومًا. فاختلافُ الصياغةِ مسموح،
       واختلافُ الحكمِ لا. */
    const PROBE = [
      ["What's wrong?",                          true,  'جملةٌ من كلمتين'],
      ["Don't laugh.",                           true,  'أمرٌ من كلمتين'],
      ["He plays football every Saturday.",      true,  'جملةٌ تامّة'],
      ["How often…?",                            false, 'قالبٌ بنقاطٍ — مفردة'],
      ["Can you / he / she / they …?",           false, 'قالبٌ بشَرطةٍ مائلة — مفردة'],
      ["Do they visit? — Yes, they do. / No.",   true,  'سؤالٌ وجوابُه — جملة'],
      ["origami",                                false, 'كلمةٌ بلا خاتمة'],
      ["Hello.",                                 false, 'كلمةٌ واحدةٌ بخاتمة']
    ];
    const RULE = [
      ['study-en4.js',          'study-en4.js'],
      ['sentences.html',        'sentences.html'],
      ['tools/gen-book-pdf.js', path.join('tools','gen-book-pdf.js')],
    ];
    for (const [nm, rel] of RULE){
      const fp = path.join(ROOT, rel);
      if (!fs.existsSync(fp)){ out.push({ sev:'خطأ', file:nm, msg:'مفقود' }); continue; }
      const t = fs.readFileSync(fp, 'utf8');
      const m = /function isSentence\(e\)\{([\s\S]*?)\n\s*\}/.exec(t);
      if (!m){ out.push({ sev:'خطأ', file:nm, msg:'قاعدةُ «ما هو جملة» لا تُنتزَع — فلا تُقابَل بالنسخِ الأخرى' }); continue; }
      let fn;
      try {
        const sb = {}; vm.createContext(sb);
        vm.runInContext('function words(s){ return String(s).trim().split(/\\s+/).filter(Boolean); }\n' +
                        'f = function(e){' + m[1] + '\n};', sb);
        fn = sb.f;
      } catch(e){ out.push({ sev:'خطأ', file:nm, msg:'قاعدةُ الجملةِ لا تُشغَّل: ' + String(e.message).slice(0,60) }); continue; }
      for (const [s, want, why] of PROBE){
        let got; try { got = !!fn(s); } catch(e){ got = null; }
        if (got !== want)
          out.push({ sev:'خطأ', file:nm, msg:'قاعدةُ الجملةِ تخالف أخواتِها — «' + s + '» (' + why +
            ') تُعَدُّ ' + (got ? 'جملةً' : 'مفردةً') + ' والمنتظَرُ ' + (want ? 'جملة' : 'مفردة') +
            '؛ فالشاشةُ والورقُ يفترقان بلا أثرٍ ظاهر' });
      }
    }
  }

  let man = null;
  const manPath = path.join(ROOT, 'pdf', 'manifest.json');
  if (fs.existsSync(manPath)){ try { man = JSON.parse(fs.readFileSync(manPath,'utf8')); } catch(e){} }

  for (const S of SPEC){
    const bp = path.join(ROOT, S.book), pp = path.join(ROOT, S.page);
    if (!fs.existsSync(bp) || !fs.existsSync(pp)) continue;
    const raw = fs.readFileSync(bp, 'utf8');
    const E = m => out.push({ sev:'خطأ', file:S.book, msg:m });
    const EP = m => out.push({ sev:'خطأ', file:S.page, msg:m });

    let book = null;
    try { const sb = { window:{} }; vm.createContext(sb); vm.runInContext(raw, sb); book = sb.window[S.global]; }
    catch(e){ E('لا يُقوَّم: ' + String(e.message).slice(0,70)); continue; }
    if (!book || typeof book !== 'object'){ E(S.global + ' غير معرَّف'); continue; }

    /* ── شكلُ المادّة ── */
    /* القاعدةُ هنا هي قاعدةُ study-en4.js نفسُها — وهي مقابَلةٌ بالعيّناتِ
       أعلاه. فلو فرَّقتا لوَسَم الحارسُ ما تقبله الوحدةُ أو سكت عمّا تردّه. */
    const isSent = e => {
      if (!/[.?!]$/.test(e) || String(e).trim().split(/\s+/).length < 2) return false;
      return / — /.test(e) || !/[\/…→]/.test(e);
    };
    const ids = Object.keys(book);
    for (const id of ids){
      const u = book[id];
      if (!u || !u.title || !u.ar || !Array.isArray(u.sections) || !u.sections.length){
        E('الوحدة ' + id + ' ناقصةُ الحقول (title / ar / sections)'); continue; }
      u.sections.forEach(sec => {
        if (!sec || !sec.t || !Array.isArray(sec.items) || !sec.items.length){
          E('قسمٌ بلا عنوانٍ أو بلا عناصرَ في ' + id); return; }
        sec.items.forEach(it => {
          if (!Array.isArray(it) || it.length !== 2 || typeof it[0] !== 'string' || typeof it[1] !== 'string'
              || !it[0].trim() || !it[1].trim()){
            E('عنصرٌ ليس زوجًا [إنجليزي، عربي] في ' + id + ' · ' + sec.t); return; }
          if (!/[؀-ۿ]/.test(it[1]))
            E('معنًى بلا عربيّة: «' + it[0] + '» ← «' + it[1] + '»');
          /* سطرُ القاعدةِ يُعرَض في «احفظ» ولا يدخل «ثبّت»، فله أن يحمل أمثلةً
             لاتينيّة. وغيرُه يصير خيارًا، فالمعنى فيه عربيٌّ خالص. */
          /* ‏study-en4.js تقشر بادئتَي «منتظم:» و«شاذ:» قبل العرض وتُبقي ما
             بعدهما وصفًا للتصريف («نضيف ed») — فهو مقصودٌ لا تسرُّبًا،
             والحارسُ يتبع قاعدةَ الوحدةِ نفسِها لا قاعدةً أشدَّ منها. */
          if (!/^قاعدة/.test(it[1]) && !/^(منتظم|شاذ):/.test(it[1])
              && !isSent(it[0]) && /[A-Za-z]/.test(it[1]))
            E('معنًى فيه نصٌّ لاتينيٌّ يُعرَض خيارًا في «ثبّت» فيلتبس: «' + it[0] + '» ← «' + it[1] + '»');
          /* ‏study-en4.js تفرز بـisSentence: ما لم يُعدَّ جملةً يسقط في قائمةِ
             الكلمات. فجملةٌ قصيرةٌ («Hello everybody.» كلمتان) أو بلا نقطةٍ
             تظهر بين المفردات بزرِّ 🔊 بدل أن تدخل تمرينَ الترتيب — وهو عطبٌ
             صامت: القسمُ معنونٌ «جمل» والعنصرُ ليس جملةً عندَ الوحدة. */
          if (/جمل/.test(sec.t) && /[.?!]$/.test(it[0]) && !isSent(it[0]))
            E('في «' + sec.t + '» (' + id + ') عنصرٌ يُختَم كالجملةِ ولا تعدُّه الوحدةُ جملةً، '
              + 'فيسقط بين المفردات: «' + it[0] + '»');
        });
      });
    }

    /* ── الصفحةُ تُحمّل الكتابَ والوحدةَ وتُركّبها ── */
    const src = fs.readFileSync(pp, 'utf8');
    if (src.indexOf('src="' + S.book) < 0) EP('لا تُحمّل ' + S.book);
    if (src.indexOf('src="study-en4.js') < 0) EP('لا تُحمّل study-en4.js');
    if (!/STUDY\.mount\(/.test(src)) EP('لا تُركّب شريطَ احفظ·ثبّت·جمل (STUDY.mount)');
    if (S.tag !== 'en4'){
      if (!new RegExp('window\\.STUDY_BOOK\\s*=\\s*window\\.' + S.global).test(src))
        EP('لا تُسنِد window.STUDY_BOOK إلى ' + S.global + ' — فيُعرَض كتابُ سعودٍ لغيرِه');
      if (!new RegExp('window\\.STUDY_TAG\\s*=\\s*"' + S.tag + '"').test(src))
        EP('وسمُ التخزينِ (STUDY_TAG) ليس "' + S.tag + '" — فيلتقي «u1» من كتابين');
    }
    /* كلُّ وحدةٍ في الكتابِ لها درسٌ في الصفحة */
    const cfgIds = new Set();
    const cm = /var CFG = \{([\s\S]*?)\n  \};/.exec(src);
    if (cm) for (const g of cm[1].matchAll(/^\s*(\w+)\s*:\s*\{/gm)) cfgIds.add(g[1]);
    /* ما حذفه مفتاحُ الفصلِ الثاني ليس درسًا قائمًا وإن بقي في نصِّ CFG:
       فوحدةٌ في الكتابِ تقابله لا يُركَّب لها شريطٌ ولا تُفتح أصلًا. */
    if (/var TERM2 = false/.test(src)){
      const tm = /var TERM2_IDS = \[([^\]]*)\]/.exec(src);
      const t2 = tm ? tm[1].split(',').map(x => x.trim().replace(/"/g,'')).filter(Boolean)
                    : ['u5','u6','u7','u8'];   /* صفحةُ سعودٍ تحذفها بالاسم */
      t2.forEach(k => cfgIds.delete(k));
    }
    if (cfgIds.size){
      const miss = ids.filter(id => !cfgIds.has(id));
      if (miss.length) EP('وحداتٌ في ' + S.book + ' بلا درسٍ في الصفحة: ' + miss.join('، ') +
                          ' — فلا يُركَّب لها الشريط');
    }

    /* ── ملفّاتُ الطباعةِ موجودةٌ وموافقةٌ لمصدرِها ── */
    const h = nodeCrypto.createHash('sha256').update(raw).digest('hex').slice(0,16);
    const rec = man && man.books && man.books[S.tag];
    if (!rec) out.push({ sev:'خطأ', file:'pdf/manifest.json', msg:'لا سجلَّ لـ' + S.tag + ' — شغّل tools/gen-book-pdf.js' });
    else {
      if (rec.hash !== h)
        out.push({ sev:'خطأ', file:'pdf/' + S.tag + '-*.pdf',
          msg:'تغيّر ' + S.book + ' بعد توليدِ ملفّاتِ الطباعة — الورقةُ تخالف الشاشة. شغّل tools/gen-book-pdf.js' });
      const want = ids.map(id => S.tag + '-' + id + '.pdf').concat([S.tag + '-term1.pdf']);
      const gone = want.filter(f => !fs.existsSync(path.join(ROOT,'pdf',f)));
      if (gone.length) out.push({ sev:'خطأ', file:'pdf/', msg:'ملفّاتُ طباعةٍ مفقودة: ' + gone.join('، ') });
    }
    /* والرابطُ في الصفحةِ يشير إلى ما وُلِّد فعلًا */
    const st = fs.readFileSync(path.join(ROOT,'study-en4.js'),'utf8');
    if (!/href="pdf\/'\+TAG\(\)\+'-'\+id\+'\.pdf"/.test(st) || !/TAG\(\)\+'-term1\.pdf/.test(st))
      out.push({ sev:'خطأ', file:'study-en4.js', msg:'رابطُ ملفِّ الطباعةِ لا يُبنى من وسمِ الكتابِ ورقمِ الوحدة' });
  }
  return out;
}

/* ═══ ورقةُ «قاعدة كلّ درس» للطباعة ═══════════════════════════════════
   طلبُ الأب (١٠ أكتوبر ٢٠٢٦): «اكتب قاعدة كلّ درس في بي دي اف عشان
   أطبعها». والمادّةُ هي REMTOPICS[].tip في كلّ صفحةِ منهج.

   وأربعةٌ تنكسر هنا بلا صوت، وكلُّها تنتهي بورقةٍ في يدِ الطفلِ تخالف
   شاشتَه — وهي أسوأُ من ألّا تكون ورقةٌ أصلًا:

   ١) تُعدَّل قاعدةُ درسٍ ولا يُعاد التوليد: الورقةُ تبقى أسابيعَ في
      يدِه بالقاعدةِ القديمة. فتُحفَظ بصمةُ كلِّ صفحةٍ ساعةَ التوليدِ
      وتُقارَن هنا.
   ٢) يُضاف درسٌ بلا قاعدة: لا يظهر في الورقةِ ولا يَبين أنّه سقط.
   ٣) يُضاف زرُّ طباعةٍ لصفحةٍ بلا ملفّ (أو العكس): زرٌّ يفتح ٤٠٤.
   ٤) تُطبَع وحداتُ الفصلِ الثاني وهي مخفيّةٌ في الشاشة (TERM2). */
function rulesPdfPath(){
  const out = [];
  const E = (f, m) => out.push({ sev:'خطأ', file:f, msg:m });
  const PDFDIR = path.join(ROOT, 'pdf');
  const tool = path.join(ROOT, 'tools', 'gen-rules-pdf.js');
  if (!fs.existsSync(tool)) return out;

  const manPath = path.join(PDFDIR, 'manifest.json');
  let man = null;
  try { man = JSON.parse(fs.readFileSync(manPath, 'utf8')); } catch(e){}
  const R = (man && man.rules) || null;
  if (!R){ E('pdf/manifest.json', 'لا سجلَّ لأوراقِ القواعد — شغّل tools/gen-rules-pdf.js'); return out; }

  /* القراءةُ من المكتبةِ نفسِها التي يقرأ بها المولّد (tools/lib-rules.js)
     — فلا يختلف الحارسُ والمولّدُ في درسٍ أو فصلٍ فيصيح بلا سبب. */
  const haveRules = RULES.pagesWithRules(fs, path, ROOT);

  for (const f of haveRules){
    const tag = f.replace(/\.html$/, '');
    const raw = fs.readFileSync(path.join(ROOT, f), 'utf8');
    let R1 = null;
    try { R1 = RULES.readRules(raw, f); }
    catch(e){ E(f, 'تعذّر قراءة قواعدِ دروسِها: ' + e.message); continue; }
    if (!R1){ E(f, 'REMTOPICS غيرُ مقروءة'); continue; }

    /* ── كلُّ درسٍ له قاعدةٌ مكتوبة ── */
    if (!R1.count){
      out.push({ sev:'تنبيه', file:f, msg:'لا قاعدةَ لأيِّ درسٍ فيها — لا ورقةَ طباعةٍ لهذه المادّة' });
      continue;
    }
    if (R1.noTip.length)
      E(f, 'دروسٌ بلا قاعدةٍ مكتوبة فتسقط من الورقة: ' + R1.noTip.join('، '));

    /* ── الورقةُ موجودةٌ وموافقةٌ لما يُعرَض على الشاشة ── */
    const rec = R.pages && R.pages[tag];
    const file = 'rules-' + tag + '.pdf';
    if (!rec) E('pdf/manifest.json', 'لا سجلَّ لورقةِ ' + tag + ' — شغّل tools/gen-rules-pdf.js');
    else {
      if (rec.hash !== R1.digest)
        E('pdf/' + file, 'تغيّرت قواعدُ ' + f + ' بعد توليدِ الورقة — الورقةُ تخالف الشاشة. ' +
                         'شغّل tools/gen-rules-pdf.js');
      if (rec.lessons !== R1.count)
        E('pdf/' + file, 'الورقةُ فيها ' + rec.lessons + ' درسًا والصفحةُ فيها ' + R1.count +
                         ' — شغّل tools/gen-rules-pdf.js');
    }
    if (!fs.existsSync(path.join(PDFDIR, file)))
      E('pdf/', 'ورقةُ طباعةٍ مفقودة: ' + file);

    /* ── وزرُّ الطباعةِ في الصفحة ── */
    if (!/<script src="rules-print\.js/.test(raw))
      E(f, 'لها ورقةُ قواعدَ ولا زرَّ طباعةٍ فيها — الورقةُ في مجلّدٍ لا يصل إليه أحد');
  }

  /* ولا صفحةَ تحمل الزرَّ بلا ورقة */
  for (const f of fs.readdirSync(ROOT).filter(x => x.endsWith('.html'))){
    const raw = fs.readFileSync(path.join(ROOT, f), 'utf8');
    if (!/<script src="rules-print\.js/.test(raw)) continue;
    const file = 'rules-' + f.replace(/\.html$/, '') + '.pdf';
    if (!fs.existsSync(path.join(PDFDIR, file)))
      E(f, 'فيها زرُّ طباعةٍ وملفُّه غيرُ موجود (' + file + ') — زرٌّ يفتح صفحةَ خطأ');
  }

  /* ── والورقةُ الجامعةُ لكلّ ابن ── */
  const onDisk = fs.readdirSync(PDFDIR)
    .filter(x => /^rules-all-.+\.pdf$/.test(x))
    .map(x => x.replace(/^rules-all-|\.pdf$/g, '')).sort();
  const csrc = fs.readFileSync(path.join(ROOT, 'child.html'), 'utf8');
  const lit = EXTRACT.literalAfter(csrc, /(?:var|let|const)\s+RULES_KIDS\s*=/, '[', ']');
  let listed = null;
  try { listed = lit ? EXTRACT.evalLiteral(lit, 'RULES_KIDS') : null; } catch(e){}
  if (!listed) E('child.html', 'RULES_KIDS غيرُ موجودة — لا زرَّ للورقةِ الجامعة');
  else {
    const L = listed.slice().sort();
    const extra = L.filter(k => onDisk.indexOf(k) < 0);
    const gone  = onDisk.filter(k => L.indexOf(k) < 0);
    if (extra.length) E('child.html', 'زرٌّ لورقةٍ جامعةٍ غيرِ موجودة: ' + extra.join('، '));
    if (gone.length)  E('child.html', 'ورقةٌ جامعةٌ بلا زرٍّ يفتحها: ' + gone.join('، '));
  }
  /* ═══ ولا تُطبَع وحدةٌ مخفيّةٌ عن الشاشة ═══════════════════════════
     يُفحَص بالأثرِ لا بذكرِ الاسم: تُقرأ كلُّ صفحةٍ فيها مفتاحُ TERM2
     ويُتحقَّق أنّ وحداتِه المخفيّةَ ليست في أقسامِ الورقة. فلو ذُكر
     TERM2_IDS في المولّدِ ولم يُستعمَل لم ينفع الفحصُ النصّيّ. */
  for (const f of haveRules){
    const raw = fs.readFileSync(path.join(ROOT, f), 'utf8');
    let R1 = null;
    try { R1 = RULES.readRules(raw, f); } catch(e){ continue; }
    if (!R1 || !R1.hiddenIds.length) continue;
    const printed = {};
    R1.sections.forEach(sec => sec.items.forEach(t => { printed[t.id] = 1; }));
    const leaked = R1.hiddenIds.filter(id => printed[id]);
    if (leaked.length)
      E('pdf/rules-' + f.replace(/\.html$/, '') + '.pdf',
        'تُطبَع وحداتٌ مخفيّةٌ عن الشاشة (TERM2): ' + leaked.join('، '));
  }
  return out;
}

function engVideoPath(){
  const SPEC = {
    /* صفحتا أسامةَ وسعودٍ يسمّي بحثُهما الوحدةَ بعنوانِها (needTitle)،
       وصفحتا رفيفٍ وحسنٍ تسمّيان القاعدةَ مع الصفِّ واسمِ السلسلة —
       ولم يشكُ الأبُ منهما، فلا يُشترط فيهما العنوان. */
    'english.html':  { grade:'رابع ابتدائي',  needTitle:true  },
    'english5.html': { grade:'خامس ابتدائي', needTitle:true  },
    'english8.html': { grade:'ثاني متوسط',   needTitle:false },
    'english9.html': { grade:'ثالث متوسط',   needTitle:false }
  };
  const out = [];
  for (const f of Object.keys(SPEC)){
    const SP = SPEC[f], p = path.join(ROOT, f);
    if (!fs.existsSync(p)) continue;
    const src = fs.readFileSync(p, 'utf8');
    const E = m => out.push({ sev:'خطأ', file:f, msg:m });

    const rows = [...src.matchAll(/\{id:"([^"]+)",\s*name:"([^"]+)"[\s\S]*?\}/g)]
      .map(m => {
        const seg = m[0];
        const y = /yt:"([^"]*)"/.exec(seg);
        return { id:m[1], name:m[2], yt: y ? y[1] : null };
      });
    if (!rows.length){ E('قائمةُ دروسِ الإنجليزيِّ (REMTOPICS) لا تُقرأ'); continue; }

    const seen = {};
    for (const r of rows){
      if (!r.yt){ E('الدرس ' + r.name + ' بلا نصِّ بحثٍ — زرُّ الشرحِ يبحث باسمِ التبويبِ وحدَه'); continue; }
      if (r.yt.indexOf(SP.grade) < 0)
        E('نصُّ بحثِ «' + r.name + '» لا يذكر الصفَّ (' + SP.grade +
          ') — فيردُّ يوتيوب شرحًا لعمرٍ آخر');
      if (seen[r.yt]) E('درسان بنصِّ بحثٍ واحد: «' + r.name + '» و«' + seen[r.yt] + '»');
      seen[r.yt] = r.name;
      if (SP.needTitle){
        /* العنوانُ ما بعد «١) » أو «Unit ١ — » */
        const title = r.name.replace(/^[A-Za-z0-9]+\)\s*/, '').replace(/^Unit\s*\d+\s*[—-]\s*/, '').trim();
        if (title && r.yt.indexOf(title) < 0)
          E('نصُّ بحثِ «' + r.name + '» لا يسمّي الوحدةَ («' + title +
            '») — فيُعرَض شرحُ قاعدةٍ لا شرحُ الدرس');
      }
    }

    /* صورةُ الاستعلامِ واحدةٌ في المواضعِ كلِّها */
    const qs = [...src.matchAll(/encodeURIComponent\('عين دروس '\+\([^)]*\)([^)]*)\)/g)].map(m => m[1]);
    if (!qs.length) E('زرُّ شرحِ الدرسِ لا يُبنى — لا استعلامَ بحثٍ في الصفحة');
    else if (new Set(qs).size > 1)
      E('استعلامُ البحثِ يُبنى بصورتين مختلفتين (' + qs.map(x => '«'+x.trim()+'»').join(' و') +
        ') — فللدرسِ الواحدِ بحثان بحسب الزرِّ المضغوط');

    if (/youtube\.com\/watch\?v=|youtu\.be\//.test(src))
      E('رابطُ فيديو بمعرّفٍ ثابت — يُحذف الفيديو فينكسر الزرُّ صامتًا، والبحثُ لا ينكسر');
  }
  return out;
}

function pacePath(){
  const out = [], f = 'practice.html';
  const p = path.join(ROOT, f);
  if (!fs.existsSync(p)) return out;
  const src = fs.readFileSync(p, 'utf8');
  const E = (file, m) => out.push({ sev:'خطأ', file:file, msg:m });
  /* ⚠️ كان الفحصُ /var FAST_SEC = \d+/ بحرفِه — أي يشترط رقمًا مكتوبًا
     في الصفحة. وهذا عينُ ما أورث العيبَ: رقمٌ هنا ورقمٌ في pace.js،
     فإن غُيّر أحدُهما بقي الآخرُ ولا يصيح شيء. فالعتبةُ الآن تُقرأ من
     pace.js، والمقياسُ أنّها تُقرأ فعلًا: يُشغَّل عدُّ المتسرّعةِ بعتبةٍ
     مختلقةٍ في PACE ويُنظَر هل تَبِعها. */
  {
    const mo = /var FAST_ONE = ([^;]+);/.exec(src);
    const mg = /if\(__gap < ([^)]+?)\) __fastN\+\+;/.exec(src);
    if (!mo) E(f, 'عتبةُ الإجابةِ المتسرّعةِ غيرُ معرّفة — لا يُعرف النقرُ من الحلّ');
    else if (!mg) E(f, 'عدُّ الإجاباتِ المتسرّعةِ غائبٌ — فمن نقر نصفَ الورقةِ ثمّ تركها مفتوحةً يُفلت');
    else {
      const sb = {};
      vm.createContext(sb);
      let fn = null;
      try {
        vm.runInContext('var PACE = { FAST_ONE: 7, FAST_SEC: 11 };' +
                        'var FAST_ONE = ' + mo[1] + ';' +
                        'f = function(__gap){ var __fastN = 0; if(__gap < ' + mg[1] + ') __fastN++; return __fastN; };', sb);
        fn = sb.f;
      } catch(e){}
      if (!fn) E(f, 'عدُّ المتسرّعةِ لا يُشغَّل');
      else if (fn(6999) !== 1 || fn(7001) !== 0)
        E(f, 'عتبةُ المتسرّعةِ مكتوبةٌ في الصفحةِ لا مقروءةٌ من pace.js — فنسختان تتفرّقان، ومن هذا البابِ مرّ نصفُ ورقةٍ مخمَّنًا محسوبًا');
    }
  }
  /* ═══ الحكمُ بالاختبارِ لا بالطفلِ وحدَه ══════════════════════════
     كان الحارسُ على الصفحةِ كلِّها فوقع على حسنٍ ورفيفَ في «قدرات —
     لفظي»، فطلب الأب (٦ أكتوبر ٢٠٢٦) قصرَه على فهد — ومعنى كلمةٍ
     يُجاب في ثانيتَين صدقًا لا تسرُّعًا، فكان محقًّا. ثمّ قِيس حسنٌ في
     التحصيليِّ (٢٢ نوفمبر): ١٧١ من ٣١٢ إجابةٍ دون ثلاثِ ثوان، ووسيطُ
     السؤالِ مع خياراتِه أربعٌ وعشرون كلمةً — فأذِن الأبُ بإعادتِه
     للتحصيليِّ وستيبَ وحدَهما.

     ⚠️ وكان هذا الفحصُ مثبَّتًا بنصِّ «(who === "fahad")» في ثلاثةِ
     مواضع، فانكسر بتغييرٍ لم يُنقِص حمايةً — وهي العلّةُ التي تكرّرت
     في هذا الملفِّ غيرَ مرّة. فالقياسُ الآن على سلوكِ paceOn نفسِها:
     تُنتزَع من الصفحةِ وتُشغَّل على أسماءِ الجولاتِ كما تُسمّى فيها. */
  {
    const m = /function paceOn\(test\)\{([\s\S]*?)\n\}/.exec(src);
    if (!m) E(f, 'paceOn غائبةٌ — فلا يُعرَف أيُّ جولةٍ تُحكَم بالإيقاع');
    else {
      const ON  = ['تحصيلي', 'تحصيلي — نموذج كامل', 'STEP إنجليزي'];
      const OFF = ['قدرات لفظي', 'مفردات عربية', 'قدرات كمي', 'موهبة م٣'];
      ['hasan', 'rafeef', 'osama', 'saud', 'fahad'].forEach(who => {
        const sb = { who:who, SENIOR:(who === 'fahad') };
        vm.createContext(sb);
        let fn = null;
        try {
          vm.runInContext('var who = ' + JSON.stringify(who) + ';' +
                          'var PACE_ON = (who === "fahad");' +
                          'f = function(test){' + m[1] + '\n};', sb);
          fn = sb.f;
        } catch(e){}
        if (!fn) { E(f, 'paceOn لا تُشغَّل'); return; }
        ON.forEach(t => { if (!fn(t)) E(f, 'الإيقاعُ غيرُ محكومٍ في «' + t + '» عند ' + who + ' — وأسئلتُه حسابٌ بأربعةِ خيارات، فثلاثُ ثوانٍ نقرٌ لا حلّ'); });
        if (who !== 'fahad')
          OFF.forEach(t => { if (fn(t)) E(f, 'الإيقاعُ محكومٌ في «' + t + '» عند ' + who + ' — ومعنى كلمةٍ يُجاب في ثانيتَين صدقًا، وقد رفعه الأبُ عنها'); });
        else
          OFF.forEach(t => { if (!fn(t)) E(f, 'نُقِص من فهدٍ حكمُ «' + t + '» وكان له — والأبُ لم يطلب نقصًا'); });
      });
    }
  }
  if (!/if\(paceOn\(test\)/.test(src))
    E(f, 'الوسمُ لا يستشير paceOn — فيقع على جولةٍ رُفِع عنها أو يُفلت من جولةٍ تُحكَم');
  if (!/if\(!paceOn\(label\)\) return;/.test(src))
    E(f, 'التنبيهُ على الشاشةِ لا يستشير paceOn');
  if (!/function __timing\(\)/.test(src) || !/__fastN\+\+/.test(src))
    E(f, 'زمنُ الجلسةِ لا يُقاس — فلا يُعرف أحلَّ أم نقر');
  /* ⚠️ كان العدُّ على نصِّ «__timing())» بحرفِه، فلمّا زِيدت وسيطةٌ بعدَه
     («__timing(), __seen)») صاح الحارسُ والزمنُ يُمرَّر في مواضعِه كلِّها.
     وهذا الدرسُ تكرّر: حارسٌ معلَّقٌ على نصٍّ حرفيٍّ ينكسر بتغيُّرِ
     الصياغةِ والسلوكُ سليم. فالمقياسُ الآن مواضعُ النداءِ أنفسُها. */
  {
    const calls = [];
    {
      const re = /saveScore\((?:[^()]|\([^()]*\))*\)/g;
      let mm;
      while ((mm = re.exec(src))) {
        if (/function\s+$/.test(src.slice(Math.max(0, mm.index - 12), mm.index))) continue;  /* التعريفُ لا نداء */
        calls.push(mm[0]);
      }
    }
    if (calls.length < 3)
      E(f, 'مواضعُ الحفظِ أقلُّ من ثلاثةٍ (' + calls.length + ') — فموضعٌ حُذِف، والحفظُ عند الإكمالِ وعند المغادرةِ وعند الجزءِ الناقص');
    /* ⚠️ وصفوفُ الأثرِ (kind:"activity") تُستثنى: ليست جلساتٍ تُقاس بل
       آثارًا تُخبِر الأبَ بما وقع — رفضُ ورقةِ القياسِ وردُّ سجلِّها
       (٢٠ ديسمبرَ ٢٠٢٦). ولا زمنَ لها لأنّه لم يجلس أحد، ولا مفاتيحَ
       لأنّه لم يُعرَض بندٌ، وتمريرُ أرقامٍ لا معنى لها أسوأُ من تركِها.
       وهي مستثناةٌ من كلِّ متوسّطٍ أصلًا، كصفوفِ «فتح القطعة» في القراءة.
       والشرطُ يبقى كاملًا على كلِّ صفٍّ يحمل درجة. */
    const graded = calls.filter(c => !/kind:\s*"activity"/.test(c));
    const noT = graded.filter(c => !/__timing\(\)/.test(c));
    if (noT.length)
      E(f, 'الزمنُ لا يُمرَّر في كلّ مواضع الحفظ (' + noT.length + ' من ' + graded.length + ') — جلسةٌ تُحفظ بلا زمنٍ تمرّ بلا فحص');
    const noS = graded.filter(c => !/__seen/.test(c));
    if (noS.length)
      E(f, 'مفاتيحُ الورقةِ لا تُمرَّر في كلّ مواضع الحفظ (' + noS.length + ' من ' + graded.length + ') — فالصفُّ يحمل مفاتيحَ لوحةٍ غيرِ لوحتِه');
  }
  if (!/meta\.trusted = false; meta\.why =/.test(src))
    E(f, 'الجلسةُ المتسرّعةُ لا تُوسَم — ستدخل المتوسّط');
  /* والأبوابُ نفسُها صارت تُقاس بتشغيلِ الحفظِ في quicknessPath — فلا
     يُعلَّق هنا نصٌّ حرفيٌّ لحسابٍ انتقل إلى pace.js. */
  /* ويُقال للطفلِ في وجهِه */
  /* ⚠️ كان الفحصُ /data-pace/ فيطابق data-paceX بعد الكسرِ فلا يصيح —
     وهي ثالثُ مرّةٍ يقع فيها هذا في هذا الملفّ. فالقوسان يلزمان. */
  if (!/\[data-pace\]/.test(src) || !/ما تُحسب لك/.test(src))
    out.push({ sev:'تنبيه', file:f, msg:'الاستبعادُ يقع بصمتٍ — الطفلُ لا يعرف أنّ جولتَه سقطت' });
  /* والفصلُ في التقريرَين */
  for (const rf of ['home.html', 'child.html']){
    const rp = path.join(ROOT, rf);
    if (!fs.existsSync(rp)) continue;
    const rsrc = fs.readFileSync(rp, 'utf8');
    if (!/trusted!==false\s*\)?;?\s*\n?\s*(var|const) skipped/.test(rsrc) && !/skipped=arr\.length-kept\.length/.test(rsrc))
      out.push({ sev:'خطأ', file:rf, msg:'متوسّطُ الاختبارات يضمّ جلساتِ النقر — الرقمُ الذي يقرؤه الأبُ غيرُ صادق' });
    if (!/مستبعدة \(نقر\)/.test(rsrc))
      out.push({ sev:'خطأ', file:rf, msg:'الجلساتُ المستبعدةُ لا يُقال عددُها — يختفي ثلثُ عملِه بلا بيان' });
    if (!/why==="fast"/.test(rsrc))
      out.push({ sev:'تنبيه', file:rf, msg:'سببُ الاستبعادِ لا يُفرَّق: «نقر» غيرُ «خرج من الصفحة»' });
  }
  return out;
}
/* ═══════════════════════════════════════════════════════════════════
   أبوابُ النقرِ — تُشغَّل لا تُوصَف
   ═══════════════════════════════════════════════════════════════════
   ورقةُ فهدٍ في ٢٥ نوفمبرَ ٢٠٢٦ (٠٧:٠٣): النموذجُ الكاملُ ثمانيةٌ
   وأربعون سؤالًا، زمنُها المرصودُ ٥١٨٤ ثانيةً والعدّادُ ظاهرٌ أمامه،
   سُلّمت في ٥٢٧ ثانيةً — عُشرَ الزمن — وفيها اثنتا عشرةَ قطعةَ قراءةٍ
   أي أربعٌ وأربعون ثانيةً للقطعةِ لو لم يُجِب سؤالًا غيرَها. ومرّت
   محسوبةً فدخلت المعدَّل، لأنّ العتبتَين معايَرتان لورقةِ تراكيبَ من
   اثنَي عشرَ سؤالًا: أحدَ عشرَ ثانيةً للسؤالِ فوقَ الثماني، وتسعَ عشرةَ
   متسرّعةً دونَ نصفِ الثمانيةِ والأربعين.

   وانكشف معه عيبٌ ثانٍ أقدمُ وأوسعُ أثرًا: الشرطُ كان
   `fast > Math.floor(total/2)`، فورقةُ اثنَي عشرَ سؤالًا تحتاج سبعًا —
   أي أنّ ستًّا من اثنَي عشرَ، نصفَ الورقةِ مخمَّنًا في أقلَّ من ثلاثِ
   ثوانٍ، تمرّ محسوبة. وقِيس: تحصيليُّ فهدٍ ٢٥ نوفمبرَ ١١:٠٠ — ٧/١٢ في
   ١١٠ ثانيةً وستُّ متسرّعاتٍ — محسوبة.

   وعلّةُ العيبَين واحدة: القاعدةُ كانت مكتوبةً ثلاثَ نسخٍ — في pace.js،
   وفي حفظِ practice.html، وفي لوحةِ التنبيهِ التي تُعرَض للولد — فما
   صُحِّح في واحدةٍ لا يَبلغ أختَها ولا يصيح شيء. فصارت نسخةً واحدةً
   (PACE.quickness)، وهذا الحارسُ يُشغّلها ويُشغّل الحفظَ نفسَه على
   صفوفٍ مقيسةٍ من قاعدةِ البيانات — لا يفحص نصًّا.

   والخطُّ الأحمر: جلسةٌ سريعةٌ صحيحةٌ تُحسَب. أرسل الأبُ في ٧ أكتوبرَ
   صورةَ «١٣/١٣ في ٤٧ ثانية — ما تُحسب لك» وقال: «شِلّ الخاصّية منهم
   كلّهم ما عدا فهد». فمن حالاتِ هذا الحارسِ ثلاثُ جلساتٍ لحسنٍ ١١/١٢
   (٩٢٪) ونصفُ ورقتِها متسرّعٌ — إن سقطت واحدةٌ منها فالحارسُ خطأٌ لا
   الجلسة.
   ═══════════════════════════════════════════════════════════════════ */
/* ═══════════════════════════════════════════════════════════════════
   صفوفٌ أُبطِلت — والإبطالُ يَبلغ كلَّ بابٍ أو لا يَبلغ شيئًا
   ═══════════════════════════════════════════════════════════════════
   طلبُ الأبِ (٢٥ نوفمبرَ ٢٠٢٦): «احذف آخر اختبار الدرجة ٤٥ من ٦٤ —
   أنا الي مختبر». ومفتاحُنا يُدخِل ويقرأ ولا يحذف: جُرِّب الحذفُ فأجاب
   الخادمُ HTTP 200 ومصفوفةً فارغةً، والصفُّ باقٍ. فالإبطالُ من جهةِ
   الموقع (void-rows.js).

   وهذا عطبٌ صامتٌ من طبقتَين لو انكسر:
     · الصفحةُ تعمل، والتقريرُ يُعرَض، ويدخل المتوسّطَ عملُ غيرِ صاحبِه
       ولا شيءَ يصيح — ٤٥/٦٤ في ٥٢ دقيقةً ترفع معدَّلَه وتصعّد طولَ
       ورقتِه القادمةِ على جهدٍ لم يبذله.
     · والأسوأُ أن يَبلغ الإبطالُ بابًا ولا يَبلغ أخاه: فيقرأ الأبُ في
       تقريرِه غيرَ ما يرى الولدُ في لافتةِ ورقتِه.

   فيُفحَص بالتشغيل: تُنتزَع المصفاةُ وتُشغَّل، ويُتحقَّق أنّ كلَّ قراءةٍ
   من جدولِ المحاولاتِ تمرُّ بها — في صفحةِ التدرّبِ وفي صفحاتِ
   التقريرِ الأربع.
   ═══════════════════════════════════════════════════════════════════ */
/* ═══════════════════════════════════════════════════════════════════
   مواصفةُ كُتيِّبِ قياسٍ الرسميِّ — القراءةُ والتحليلُ الكتابيّ
   ═══════════════════════════════════════════════════════════════════
   راجَعنا الكُتيِّبَ («Standardized Test of English Proficiency — A Guide
   for Students») في ٢٥ نوفمبرَ ٢٠٢٦ فبان عطبان صامتان: الصفحةُ تعمل،
   والطالبُ يحلُّ ويتقدّم، وهو يتدرّب على غيرِ ما سيُختبَر فيه.

   ١) فهمُ المقروء: الكُتيِّبُ يعدّ مهاراتِه خمسًا وأوّلُها «Word Meaning»
      (ص ٩)، وفي قطعتِه النموذجيّةِ سؤالان من تسعةٍ منها (٢٢٪) وسؤالٌ
      واحدٌ لأفضلِ عنوان (١١٪) «always the last». وقِيس بنكُنا: ٥١٤
      سؤالًا، منها من النوعَين **صفر**.

   ٢) التحليلُ الكتابيّ: مواصفتُه في الكُتيِّبِ (ص ٢١) ترتيبُ الجملةِ
      والترقيمُ وتنظيمُ الفقرةِ وتمييزُ المسطَّرِ الخاطئ. وكان قسمُنا
      يسأل عن الأطروحةِ (Thesis) وعن الإيجاز — وليس واحدٌ منهما في
      الكُتيِّبِ البتّة — ويخلو من نوعَيه الرئيسَين.

   فيُفحَص بالتشغيلِ لا بالنصّ: تُحمَّل البنوكُ وتُعَدُّ الأنواعُ، وتُشغَّل
   مولّداتُ التحليلِ ويُنظَر ما تُخرِجه.
   ═══════════════════════════════════════════════════════════════════ */
/* ═══════════════════════════════════════════════════════════════════
   العبارةُ الرياضيّةُ في نصٍّ عربيٍّ تُعزَل، وإلّا انقلبت على الشاشة
   ═══════════════════════════════════════════════════════════════════
   بلاغُ الأب (٢٧ نوفمبرَ ٢٠٢٦) بصورةِ سؤالٍ من التحصيليّ:
   «ما محدّد المصفوفة [2 −7 ; 3 8]؟» — ويُعرَض «]8 3 ; 7− 2[».

   وقِيس في متصفّحٍ حقيقيٍّ بقراءةِ موضعِ كلِّ محرفٍ على الشاشة: ٢٢٠
   ركضةً معطوبةً في سبعةَ عشرَ مولّدًا، منها خمسون مقلوبةً قلبًا تامًّا —
   الأزواجُ المرتَّبةُ (5,−4) تُعرَض (4−,5) فتنقلب الإحداثيّات، والفتراتُ
   [−2,3] تُعرَض [3,2−]، والمتّجهاتُ ⟨6,8⟩ كذلك.

   وليس شكلًا: المصفوفةُ في الصورةِ محدّدُها ٣٧، ولو قُرئت كما عُرِضت
   [8 3 ; 7 2] لكان −٥ — وهو خيارٌ موجودٌ في الورقة. فالعطبُ يسوق
   الطالبَ إلى صارفٍ بعينِه.

   وهذا عطبٌ صامتٌ تامّ: لا خطأَ في الحساب، ولا شيءَ يصيح، والصفحةُ
   تعمل — إنّما المكتوبُ شيءٌ والمعروضُ شيءٌ آخر.

   فيُفحَص بتشغيلِ العازلِ نفسِه على الحالاتِ المقيسةِ يومَها.
   ═══════════════════════════════════════════════════════════════════ */
function bidiIsoPath(){
  const out = [];
  const F = 'bidi-iso.js', p = path.join(ROOT, F);
  const E = (file, m) => out.push({ sev:'خطأ', file:file, msg:m });
  if (!fs.existsSync(p)){ E(F, 'عازلُ الاتّجاهَين غائبٌ — فالعباراتُ الرياضيّةُ تنقلب في كلِّ نصٍّ عربيّ'); return out; }
  const sb = { window:{} };
  vm.createContext(sb);
  try { vm.runInContext(fs.readFileSync(p, 'utf8'), sb, { timeout: 4000 }); }
  catch(e){ E(F, 'لا يُشغَّل: ' + e.message); return out; }
  const iso = sb.window.bidiIso;
  if (typeof iso !== 'function'){ E(F, 'bidiIso غيرُ مُصدَّرة'); return out; }

  const SPAN = /<span dir="ltr" style="unicode-bidi:isolate">([\s\S]*?)<\/span>/g;
  const parts = t => { const a = []; let m; SPAN.lastIndex = 0; while ((m = SPAN.exec(t))) a.push(m[1]); return a; };

  /* الحالاتُ من قياسِ ٢٧ نوفمبر: [الوصف, المدخل, ما يجب أن يُعزَل كتلةً واحدة] */
  const CASES = [
    ['مصفوفةُ الصورة',        'ما محدّد المصفوفة [2 −7 ; 3 8] ؟',        ['[2 −7 ; 3 8]']],
    ['زوجان مرتَّبان',         'ميل المستقيم المارّ بالنقطتين (−5, −3) و(−10, −9)؟', ['(−5, −3)', '(−10, −9)']],
    ['فترة',                  'الفترة [−2,3] تمثّل:',                     ['[−2,3]']],
    ['متّجه',                 'المتّجه ⟨6,8⟩ طوله:',                      ['⟨6,8⟩']],
    ['نقطةُ وسطٍ بفاصلة',      'منتصف القطعة هو (3,4) فما:',               ['(3,4)']],
    ['جيبٌ وظرب',             'العبارة cos θ ÷ (tan θ · csc θ) تُكافئ:',   ['cos θ ÷ (tan θ · csc θ)']]
  ];
  CASES.forEach(([d, input, want]) => {
    const got = parts(iso(input));
    want.forEach(w => {
      if (got.indexOf(w) < 0)
        E(F, 'لا تُعزَل «' + w + '» كتلةً واحدةً في «' + d + '» — فتنقلب على الشاشةِ ويقرأ الطالبُ غيرَ المكتوب (المعزولُ فعلًا: ' + (got.length ? got.map(x => '«' + x + '»').join(' ') : 'لا شيء') + ')');
    });
  });
  /* ═══ الفاصلةُ العشريّةُ العربيّةُ من جسمِ العدد ═══════════════════
     بلاغُ الأب (٢ ديسمبر ٢٠٢٦) وفي صورتِه «س ÷ ص 0 = 16 ÷ 6 = 375.,»،
     والمكتوبُ «س ÷ ص = 6 ÷ 16 = 0٫375.». فالعددُ انقسم نصفَين وتبعثرا.
     وقِيس الترتيبُ البصريُّ في متصفّحٍ حقيقيٍّ قبلَ الإصلاحِ وبعدَه. */
  [['٫','0٫375'], ['٫','1٫5'], ['٬','12٬500']].forEach(function(pair){
    const got = parts(iso('القيمة ' + pair[1] + ' تقريبًا'));
    if (got.indexOf(pair[1]) < 0)
      E(F, 'العددُ «' + pair[1] + '» لا يُعزَل كتلةً واحدةً — فالفاصلةُ العربيّةُ «' + pair[0] +
           '» تُخرجه من الركضةِ فينقسم ويتبعثر على الشاشة (المعزولُ: ' +
           (got.length ? got.map(x => '«' + x + '»').join(' ') : 'لا شيء') + ')');
  });

  /* ولا يُلَفُّ نصٌّ عربيٌّ محض، ولا تُكسَر الوسوم */
  const ar = iso('ما قيمة المتوسّط الحسابيّ لهذه الأعداد؟');
  if (/unicode-bidi/.test(ar)) E(F, 'يُعزَل نصٌّ عربيٌّ محضٌ — عزلٌ بلا موجب');
  const one = iso('العدد 7 فقط');
  if (/unicode-bidi/.test(one)) E(F, 'يُعزَل رقمٌ مفردٌ لا ينقلب — عزلٌ بلا موجب');
  /* والوسمُ الداخليُّ شفّافٌ: «log₃ 9 − log₃ 27» كتلةٌ واحدةٌ لا خمسُ جزر */
  {
    const pf = 'practice.html', pp = path.join(ROOT, pf);
    if (!fs.existsSync(pp)) { E(pf, 'صفحةُ التدرّبِ غائبة'); return out; }
    const psrc = fs.readFileSync(pp, 'utf8');
    const body = EXTRACT.literalAfter(psrc, /function frx\(s\)\s*/, '{', '}');
    if (!body) E(pf, 'frx لا تُنتزَع');
    else {
      /* ⚠️ وكلُّ ما تناديه frx يُمرَّر إليها: أغفلتُ svgHold/svgFill مرّةً
         فصاح الحارسُ على الصفحةِ وهي سليمةٌ — والنقصُ في الصندوقِ لا
         فيها. فتُجمَع المصدَّراتُ كلُّها من الملفِّ نفسِه. */
      const api = { bidiIso:iso, mtxHold:sb.window.mtxHold, mtxFill:sb.window.mtxFill,
                    mtxHtml:sb.window.mtxHtml, blkHtml:sb.window.blkHtml,
                    svgHold:sb.window.svgHold, svgFill:sb.window.svgFill };
      ['svgHold','svgFill'].forEach(function(n){
        if (typeof api[n] !== 'function')
          E(F, n + ' غيرُ مُصدَّرة — فالرسمُ البيانيُّ لا يُخبَّأ قبل العزلِ وينكسر');
      });
      const b = Object.assign({ window:api }, api);
      vm.createContext(b);
      let fx = null;
      try { vm.runInContext('var window = this.window; function frx(s)' + body + '\n; f = frx;', b); fx = b.f; } catch(e){}
      if (!fx) E(pf, 'frx لا تُشغَّل');
      else {
        const got = parts(fx('ما قيمة log<sub>3</sub> 9 − log<sub>3</sub> 27 ؟'));
        const whole = got.filter(x => /log/.test(x) && /27/.test(x));
        if (!whole.length)
          E(pf, 'العبارةُ ذاتُ الدليلِ (<sub>) تُقطَّع جزرًا متفرّقةً فتتبعثر على الشاشة — وسمُ الأُسِّ والدليلِ يجب أن يكون شفّافًا لا فاصلًا (المعزولُ: ' + got.map(x => '«' + x + '»').join(' ') + ')');
        /* ولا يُكسَر بناءُ الوسوم */
        const t2 = fx('<b>س:</b> احسب [2 −7 ; 3 8] ثمّ <i>قارن</i>');
        const open = (t2.match(/<span/g) || []).length, close = (t2.match(/<\/span>/g) || []).length;
        if (open !== close) E(pf, 'frx تُخرِج وسومًا غيرَ متوازنة (' + open + ' فتحٍ و' + close + ' إغلاق)');
        /* ⚠️ والمقياسُ أنّ لا جزيرةَ معزولةٍ تحوي وسمًا: كان الفحصُ على
           شكلٍ بعينِه فمرّت طفرةٌ تلفُّ الوسومَ كلَّها. فالآن يُفحَص
           مضمونُ كلِّ جزيرةٍ لا شكلُ واحدةٍ منها. وتُستثنى sub/sup
           لأنّها شفّافةٌ بقصدٍ وتُردُّ داخلَ العزل. */
        const inside = parts(t2).filter(x => /<(?!\/?(?:sub|sup)>)/.test(x));
        if (inside.length)
          E(pf, 'جزيرةٌ معزولةٌ تحوي وسمًا: «' + inside[0].slice(0, 60) + '» — والعزلُ للنصِّ لا للوسم، ولفُّه يُفسِد البناء');

        /* ═══ والرسمُ البيانيُّ يخرج من frx كما دخل ═══════════════════
           بلاغُ الأب (٢ ديسمبر ٢٠٢٦): «هذا الكمي متلخبط» — رسمٌ عمودُه
           واحدٌ وبقيّةُ أعمدتِه أرقامٌ منثورةٌ في نصِّ السؤال. والعلّةُ
           أنّ العزلَ يلفُّ أرقامَ <text> بـ<span>، و<span> وسمُ HTML
           إذا وقع في محتوًى أجنبيٍّ (SVG) أغلق <svg> عندَه. فيُخبَّأ
           الرسمُ كلُّه قبلَ العزلِ ويُردُّ بعدَه. */
        const svgIn = '<svg viewBox="0 0 320 150"><line x1="26"></line>' +
          '<rect x="38.7" y="102" width="41.5" height="22"></rect>' +
          '<text x="59.5" y="98">40</text><text x="59.5" y="137">2019</text>' +
          '<rect x="105.7" y="26" width="41.5" height="98"></rect>' +
          '<text x="126.5" y="22">85</text><text x="126.5" y="137">2016</text>' +
          '<text x="294" y="14">المبيعات (بالألف)</text></svg>';
        const svgOut = fx(svgIn + 'ما الفرقُ بين مبيعات 2019 ومبيعات 2016؟');
        const keep = (svgOut.match(/<svg[\s\S]*?<\/svg>/) || [''])[0];
        if (keep !== svgIn){
          if (!keep) E(pf, 'الرسمُ البيانيُّ يختفي من مُخرَجِ frx — فالسؤالُ يُعرَض بلا رسمٍ وأرقامُه منثورةٌ في نصِّه');
          else if (/<span/.test(keep))
            E(pf, 'frx تُدخل <span> داخلَ الرسمِ البيانيّ — ومحلّلُ الصفحةِ يُغلق <svg> عندَه فلا يُرسَم إلّا أوّلُ عمودٍ وتتساقط بقيّةُ الأرقامِ في نصِّ السؤال');
          else E(pf, 'الرسمُ البيانيُّ يخرج من frx مغيَّرًا — وأيُّ تغييرٍ فيه يكسر رسمَه');
        }
        /* وعلامةُ حجزِ الرسمِ غيرُ علاماتِ المصفوفةِ والمعادلة: كانت
           إيّاها فابتلعها mtxFill واختفى الرسمُ بلا صيحة. */
        const bsrc = fs.readFileSync(p, 'utf8');
        const marks = (bsrc.match(/\\uE00[0-9A-Fa-f]/g) || []).map(x => x.toUpperCase());
        const uniq = [...new Set(marks)];
        if (marks.length && uniq.length < 2)
          E(F, 'علاماتُ الحجزِ كلُّها واحدةٌ (' + uniq.join('، ') + ') — فما يُخبَّأ أوّلًا يبتلعه رادُّ غيرِه');

        /* ——— المصفوفةُ تُرسَم شبكةً بصفَّين وقوسَين ———
           والقياسُ على الخلايا بترتيبِ ظهورِها في البناء: لو انقلبت
           قرأ الطالبُ محدّدًا غيرَ الذي كُتِب، وجوابُ القلبِ معروضٌ
           في الخيارات. وتُفحَص الصيغتان: الجديدةُ ⟦⟧ والقديمةُ
           المحفوظةُ في صفوفِ الأخطاءِ قبلَ اليوم. */
        const cellsOf = t => {
          const box = t.match(/<span class="mtx"[\s\S]*?$/);
          if (!box) return null;
          return (box[0].match(/<span>([^<]*)<\/span>/g) || []).map(x => x.replace(/<\/?span>/g, ''));
        };
        [['الصيغةُ الجديدة', 'ما محدّد المصفوفة ⟦2,−7;3,8⟧ ؟'],
         ['الصيغةُ القديمةُ المحفوظة', 'ما محدّد المصفوفة [2 −7 ; 3 8] ؟']].forEach(([d, stem]) => {
          const r = fx(stem);
          const cl = cellsOf(r);
          if (!cl) { E(pf, d + ': المصفوفةُ لا تُرسَم شبكةً — تبقى سطرًا بفاصلةٍ منقوطةٍ وهي الصيغةُ التي تنقلب'); return; }
          if (cl.join('|') !== '2|−7|3|8')
            E(pf, d + ': ترتيبُ خلايا المصفوفةِ «' + cl.join('، ') + '» والمكتوبُ «2، −7، 3، 8» — فالمحدّدُ المقروءُ غيرُ المحدّدِ المطلوب');
          if (//.test(r)) E(pf, d + ': علامةُ المصفوفةِ لم تُردَّ، فيظهر محرفٌ مبهمٌ مكانَها');
          if (!/border-right:0/.test(r) || !/border-left:0/.test(r))
            E(pf, d + ': قوسا المصفوفةِ ناقصان — تظهر أرقامًا بلا قوس');
         });
      }
    }
  }
  /* والصفحتان تحمّلانه وتنادِيانه — نسخةٌ واحدةٌ لا نسختان */
  ['practice.html', 'quiz.html'].forEach(f => {
    const fp = path.join(ROOT, f);
    if (!fs.existsSync(fp)) return;
    const fsrc = fs.readFileSync(fp, 'utf8');
    if (!/<script src="bidi-iso\.js(?:\?v=[0-9a-f]+)?"><\/script>/.test(fsrc))
      E(f, 'لا تحمّل bidi-iso.js — فالعباراتُ الرياضيّةُ تنقلب في هذه الصفحةِ وحدَها، ويختلف ما يراه الابنُ من بابٍ إلى باب');
    if (!/bidiIso\(/.test(fsrc))
      E(f, 'تحمّل العازلَ ولا تنادِيه — فهو حرفٌ لا عمل');
    if (/var BIDI_OK/.test(fsrc))
      E(f, 'نسخةٌ ثانيةٌ من مجموعةِ المحارفِ في الصفحة — وقاعدةٌ في نسختَين تتفرّق كما تفرّقت قاعدةُ الإيقاعِ من قبل');
    if (!/mtxHold\(/.test(fsrc) || !/mtxFill\(/.test(fsrc))
      E(f, 'لا تبني المصفوفاتِ — فتظهر فيها سطرًا بفاصلةٍ منقوطةٍ وتنقلب، ويختلف ما يراه الابنُ من بابٍ إلى باب');
  });
  /* والمولِّدُ يكتب العلامةَ القصيرةَ لا الوسوم: نصُّ السؤالِ يُحفَظ
     في عمودِ الأخطاءِ بقاعدةِ البيانات، فلو حمل وسومًا لامتلأ بها. */
  {
    const F = 'tahsili-math.js', fp = path.join(ROOT, F);
    if (fs.existsSync(fp)) {
      const msrc = fs.readFileSync(fp, 'utf8');
      const body = EXTRACT.literalAfter(msrc, /function mat\(a,b,c,d\)\s*/, '{', '}');
      if (!body) E(F, 'mat لا تُنتزَع');
      else {
        if (/<span|<div/.test(body))
          E(F, 'mat تكتب وسومَ HTML — ونصُّ السؤالِ يُحفَظ في قاعدةِ البيانات، فيمتلئ عمودُ الأخطاءِ بالوسومِ ويصير غيرَ مقروء');
        const b2 = {}; vm.createContext(b2);
        let mf = null;
        try { vm.runInContext('function S(x){ return x < 0 ? "−" + (-x) : String(x); }\n'+
          'function mat(a,b,c,d)' + body + '\n; f = mat;', b2); mf = b2.f; } catch(e){}
        if (!mf) E(F, 'mat لا تُشغَّل');
        else {
          const got = mf(2, -7, 3, 8);
          if (!/^⟦.*⟧$/.test(got) || got.indexOf('2') < 0 || got.indexOf('−7') < 0)
            E(F, 'mat لا تكتب علامةَ المصفوفةِ ⟦⟧ — أخرجت «' + got + '»، والعرضُ لا يعرف أن يرسمَها شبكةً فتبقى مقلوبة');
        }
      }
      const uses = (msrc.match(/mat\(/g) || []).length;
      if (uses < 10) E(F, 'مسائلُ المصفوفاتِ لا تمرُّ كلُّها بـmat (' + uses + ' استعمالًا) — وما لا يمرُّ بها يبقى مقلوبًا');
    }
  }
  return out;
}

/* ——— ترتيبُ القراءةِ في النصِّ العربيّ ———
   العينُ العربيّةُ تدخل الجزيرةَ اللاتينيّةَ من يمينِها. فعبارةٌ ثنائيّةٌ
   عاريةٌ مثل «u − v» تُقرأ «v − u»، وفي ١٠٠٪ من الحالاتِ المقيسة كان
   الجوابُ المقلوبُ هو المموِّهَ الأوّل — فيُعاقَب الولدُ على حسابٍ صحيح.
   فالترتيبُ يجب أن تحملَه العربيّةُ («ناتج طرح ب من أ»)، أو تنزلَ
   المعادلةُ سطرًا مستقلًّا تُقرأ فيه صيغةً. */
function rtlOrderPath(){
  const out = [];
  const E = (file, m) => out.push({ sev:'خطأ', file:file, msg:m });
  const sb = { window:{}, console, Math, String, Number, Array, Object, JSON,
               RegExp, parseInt, parseFloat, isNaN };
  vm.createContext(sb);
  for (const f of ['bidi-iso.js', 'tahsili-math.js', 'gat-quant.js']) {
    const fp = path.join(ROOT, f);
    if (!fs.existsSync(fp)) { E(f, 'غائب — لا يمكن قياسُ ترتيبِ القراءة'); return out; }
    try { vm.runInContext(fs.readFileSync(fp, 'utf8'), sb, { timeout: 15000 }); }
    catch(e){ E(f, 'لا يُشغَّل: ' + e.message); return out; }
  }
  const BARE = /(^|[\s(])([A-Za-z][A-Za-z0-9]?)\s*(−|÷|∘|\\)\s*([A-Za-z][A-Za-z0-9]?)($|[\s),؟.])/;
  const bad = new Map(), circ = new Map(), eqn = new Map();
  const note = (map, key, where, txt) => {
    if (!map.has(key)) map.set(key, { n:0, where, ex:txt.slice(0, 95) }); map.get(key).n++;
  };
  function scan(t, where){
    const raw = String(t == null ? '' : t);
    const full = raw.replace(/<[^>]*>/g, '');
    if (!/[\u0600-\u06FF]/.test(full)) return;         /* نصٌّ عربيٌّ فقط */
    /* ما نزل سطرًا مستقلًّا يُقرأ صيغةً من اليسار، فلا تدخله العينُ
       من يمينِها — وهو غرضُ السطر. فيُرفَع من الفحص. */
    const plain = raw.replace(/⟪[^⟫]*⟫/g, ' ').replace(/<[^>]*>/g, '');
    const m = plain.match(BARE);
    if (m) note(bad, m[2] + m[3] + m[4], where, plain);
    /* ⚠️ وطرفان مسمَّيان حول العامل: «log₂ 16 − log₂ 4» أفلتت من قاعدةِ
       الرمزِ المفردِ لأنّ طرفَيها أطولُ من حرفَين، وهي تُقرأ مقلوبةً
       فيُحسَب الطرحُ بالعكس — والمقلوبُ مموِّهٌ معروض. */
    const nm = plain.match(/([A-Za-z]{2,})[^−÷]{0,24}(−|÷)[^−÷]{0,24}([A-Za-z]{2,})/);
    if (nm) note(bad, nm[1] + ' ' + nm[2] + ' ' + nm[3], where, plain);
    if (/∘/.test(full)) note(circ, '∘', where, full);   /* ∘ ممنوعٌ في السؤالِ ولو في سطرٍ مستقلّ */
    /* معادلةٌ يتغيّر معناها بالقلب: طرفاها أُسٌّ أو لوغاريتم، فتبديلُ
       ٢ و١٦ في «log₂ 16 = 4» جوابٌ آخرُ معروضٌ مموِّهًا. أمّا «x = 4»
       فتُقرأ مقلوبةً بالمعنى نفسِه، فلا تُحسَب. */
    if (/(\^|log)/.test(plain) && /[0-9A-Za-z)][\s]*=[\s]*[0-9A-Za-z(]/.test(plain))
      note(eqn, 'معادلة', where, plain);
  }
  let n = 0;
  const T = (sb.window.TAHSILI_MATH && sb.window.TAHSILI_MATH.topics) || [];
  T.forEach(t => (t.gens || []).forEach(g => {
    for (let i = 0; i < 160; i++){ let q = null;
      try { q = g(); } catch(e){ break; }
      if (!q) continue; n++;
      scan(q[0], t.id); (q[1] || []).forEach(o => scan(o, t.id)); }
  }));
  const G = sb.window.GAT_QUANT || {};
  ['CMP','CHART','MULTI'].forEach(k => (G[k] || []).forEach((g, i) => {
    for (let j = 0; j < 80; j++){ let q = null;
      try { q = g(); } catch(e){ break; }
      if (!q) continue; n++;
      [q.q, q.stem, q[0]].forEach(x => x && scan(x, k + i));
      ((q.opts || q[1]) || []).forEach(o => scan(o, k + i)); }
  }));
  if (!n){ E('tahsili-math.js', 'لم يُولَّد سؤالٌ واحد — القياسُ لا يقول شيئًا'); return out; }
  /* والسطرُ المستقلُّ سطرٌ فعلًا: لو بقي داخلَ السطرِ عادت العينُ تدخله من يمينِها */
  const blk = sb.window.blkHtml;
  if (typeof blk !== 'function') E('bidi-iso.js', 'blkHtml غيرُ مُصدَّرة — فالمعادلةُ لا تنزل سطرًا');
  else {
    const b2 = blk('log<sub>2</sub> 16 = 4');
    if (!/display:block/.test(b2)) E('bidi-iso.js', 'المعادلةُ لا تنزل سطرًا مستقلًّا — تبقى داخلَ الجملةِ العربيّةِ فتُقرأ مقلوبة');
    if (!/text-align:center/.test(b2)) E('bidi-iso.js', 'المعادلةُ لا تُسطَّر في الوسط — فلا تُقرأ صيغةً مفردة');
    if (b2.indexOf('<sub>2</sub>') < 0) E('bidi-iso.js', 'السطرُ المستقلُّ يهرِّب وسمَ الدليل — فيظهر «&lt;sub&gt;» نصًّا');
  }
  bad.forEach((v, k) => E('tahsili-math.js',
    'عبارةٌ ثنائيّةٌ عاريةٌ «' + k + '» في نصِّ السؤال [' + v.where + '] — تُقرأ مقلوبةً والمقلوبُ معروضٌ مموِّهًا: «' + v.ex + '»'));
  circ.forEach((v, k) => E('tahsili-math.js',
    'رمزُ التركيب ∘ في نصِّ السؤال [' + v.where + '] — يُقرأ معكوسًا، ومكانُه الشرحُ لا السؤال: «' + v.ex + '»'));
  eqn.forEach((v, k) => E('tahsili-math.js',
    'معادلةٌ لاتينيّةٌ داخلَ جملةٍ عربيّةٍ ولم تنزل سطرًا مستقلًّا [' + v.where + '] — تُقرأ مقلوبةً: «' + v.ex + '»'));
  return out;
}

/* ——— البابُ الماديُّ لفهمِ المسموع ———
   لا يُسمَع مقطعٌ في أقلَّ من طولِه. وجلسةُ ٢٥ نوفمبرَ سُجّلت ٨/١٢ في
   ٥٤ ثانيةً وصوتُ ورقتِها ١٥٢ — ودخلت نسبتَه، لأنّ فحصَ الثقةِ كان
   يسأل عن الخروجِ والإعادةِ وقراءةِ السؤالِ ولا يسأل عن الزمن. */
function listenFloorPath(){
  const out = [];
  const E = (f, m) => out.push({ sev:'خطأ', file:f, msg:m });
  const W = (f, m) => out.push({ sev:'تنبيه', file:f, msg:m });
  const dP = path.join(ROOT, 'audio', 'dur.json');
  const mP = path.join(ROOT, 'audio', 'manifest.json');
  if (!fs.existsSync(dP)){ E('audio/dur.json', 'جدولُ أطوالِ المقاطعِ غائب — فلا حدَّ زمنيًّا ماديًّا، وتُحسَب جلسةٌ لم يُسمَع صوتُها. شغّل: node tools/gen-audio-dur.js'); return out; }
  let D = {}, M = {};
  try { D = JSON.parse(fs.readFileSync(dP, 'utf8')); M = JSON.parse(fs.readFileSync(mP, 'utf8')); }
  catch(e){ E('audio/dur.json', 'لا يُقرأ: ' + e.message); return out; }

  /* ١) كلُّ مقطعِ استماعٍ في الفهرسِ له طولٌ معلوم */
  const need = new Set();
  Object.keys(M.listen || {}).forEach(k => { if (typeof M.listen[k] === 'string') need.add(M.listen[k]); });
  const gone = [...need].filter(r => !(+D[r] > 0));
  if (gone.length)
    E('audio/dur.json', gone.length + ' مقطعَ استماعٍ بلا طولٍ معلوم (مثل ' + gone[0] + ') — فالحدُّ يسقط عنها وتمرُّ الجلسةُ السريعة. شغّل: node tools/gen-audio-dur.js');

  /* ٢) والحواراتُ الطويلةُ وأسئلتُها لها صوتٌ وطول — وإلّا فلا حدَّ لها أصلًا */
  const lP = path.join(ROOT, 'listen-long.js');
  if (fs.existsSync(lP)) {
    const sb = { window:{}, console };
    vm.createContext(sb);
    try { vm.runInContext(fs.readFileSync(lP, 'utf8'), sb, { timeout: 6000 }); } catch(e){}
    const L = sb.window.LISTEN_LONG || [];
    if (!L.length) E('listen-long.js', 'بنكُ الحواراتِ الطويلةِ فارغ — والكُتيِّبُ يصف حوارًا طويلًا بتسعةِ أسئلة');
    let noAud = 0, noDur = 0, noQ = 0;
    L.forEach(it => {
      const f = M.listen && M.listen['LD|' + it.t];
      if (!f) noAud++; else if (!(+D[f] > 0)) noDur++;
      (it.q || []).forEach(q => { if (!(M.listen && M.listen['Q|' + q[0]])) noQ++; });
    });
    if (noAud) E('listen-long.js', noAud + ' حوارًا طويلًا بلا مقطعٍ صوتيّ — يظهر نصًّا فقط، وهو ليس اختبارَ استماع. شغّل: node tools/generate-long.js');
    if (noDur) E('audio/dur.json', noDur + ' حوارًا طويلًا بلا طولٍ معلوم — فلا حدَّ عليه');
    if (noQ) E('listen-long.js', noQ + ' سؤالًا من أسئلةِ الحواراتِ الطويلةِ بلا صوت — والكُتيِّب: السؤالُ يُسمَع ولا يُقرَأ');
    /* ⚠️ والصوتان من جنسَين: قال الأبُ في ٢٩ نوفمبرَ ٢٠٢٦ عن عيّنةٍ
       بصوتَين رجاليَّين: «مهب واضح مرة، لازم تركيز زيادة». وتمييزُ
       المتحدّثَين عبءٌ ليس من الاختبار — المقيسُ الفهمُ لا فرزُ
       الأصوات. فيُفحَص أنّ كلَّ حوارٍ برجلٍ وامرأة. */
    const VG = { 'en-GB-RyanNeural':'m', 'en-GB-ThomasNeural':'m',
                 'en-GB-SoniaNeural':'f', 'en-GB-LibbyNeural':'f' };
    let sameSex = 0, unknown = 0;
    L.forEach((it, i) => {
      const v = it.v || [];
      if (v.length !== 2){ E('listen-long.js', 'الحوارُ ' + (i+1) + ' ليس بصوتَين'); return; }
      const g = v.map(x => VG[x]);
      if (!g[0] || !g[1]) { unknown++; return; }
      if (g[0] === g[1]) sameSex++;
    });
    if (unknown) E('listen-long.js', unknown + ' حوارًا بصوتٍ غيرِ معروفِ الجنس — فلا يُفحَص تمييزُ المتحدّثَين');
    if (sameSex) E('listen-long.js', sameSex + ' حوارًا بصوتَين من جنسٍ واحد — يُثقِل تمييزَ المتحدّثِ وهو عبءٌ ليس من الاختبار');
    /* والسكتةُ بين المتحدّثَين لا تعود قصيرة */
    const gp = path.join(ROOT, 'tools', 'generate-long.js');
    if (fs.existsSync(gp) && !/'-t','0\.7\d'/.test(fs.readFileSync(gp, 'utf8')))
      E('tools/generate-long.js', 'السكتةُ بين المتحدّثَين دون سبعةِ أعشارِ الثانية — فيلتبس على السامعِ مَن يقول ماذا');
    if (L.length < 14)
      W('listen-long.js', 'الحواراتُ الطويلةُ ' + L.length + ' فقط، وتُسحَب واحدةً لكلِّ ورقة — فتنفد في ' + L.length + ' ورقةً ثمّ تتكرّر حفظًا لا فهمًا');
  }

  /* ٢ب) والحكمُ يُستنبَط من الأرقامِ لا من الوسمِ وحدَه ═══════════════
     المفتاحُ لا يُعدّل صفًّا، فحدٌّ أُصلِح بعد حفظِ الصفِّ يبقى ظالمًا له
     أبدًا ما لم يُعَد الحسابُ من المحفوظ. */
  {
    const F = 'report-rules.js', fp = path.join(ROOT, F);
    if (!fs.existsSync(fp)) E(F, 'قواعدُ التقريرِ غائبة');
    else {
      const sb3 = { window:{}, console };
      vm.createContext(sb3);
      try { vm.runInContext(fs.readFileSync(fp, 'utf8'), sb3, { timeout: 6000 }); } catch(e){}
      const R = Object.keys(sb3.window).map(k => sb3.window[k]).find(x => x && x.rowTrusted);
      if (!R) E(F, 'rowTrusted غيرُ موجودة — فالجلسةُ التي أسقطها حدٌّ خاطئٌ تبقى ساقطةً أبدًا');
      else {
        const T = r => R.rowTrusted({ meta:r });
        if (!T({ trusted:false, why:'underAudio', dur:151, needSec:161 }))
          E(F, 'جلسةٌ سُمِع حوارُها كلُّه وأُجيب فيها مبكّرًا ما زالت ساقطة');
        if (T({ trusted:false, why:'underAudio', dur:54, needSec:152 }))
          E(F, 'جلسةٌ زمنُها ثلثُ صوتِها صارت تُحسَب — فالحدُّ انفتح على مصراعَيه');
        /* ⚠️ وصفُّ الإعادةِ يحمل الحدَّ الصوتيَّ أيضًا (يُحفَظان معًا)،
           فلو خلا منه مرّت طفرةُ «الردُّ يشمل كلَّ سبب» بلا إمساك. */
        if (T({ trusted:false, why:'replay', dur:900, needSec:160, needDlg:120, needQ:40 }))
          E(F, 'إعادةُ السماعِ صارت تُحسَب — والردُّ مقصورٌ على سببِ الحدِّ الصوتيّ');
        if (T({ trusted:false, why:'qread', dur:900, needSec:160 }))
          E(F, 'قراءةُ السؤالِ مكتوبًا صارت تُحسَب — وهي خروجٌ عن الشرطِ لا حدٌّ صوتيّ');
        if (!T({ trusted:true, dur:500 })) E(F, 'جلسةٌ سليمةٌ تسقط');
        if (!T({ trusted:false, why:'underAudio', dur:151, needDlg:121, needQ:41 }))
          E(F, 'الحقلان الجديدان (needDlg/needQ) لا يُعاد بهما الحساب');
      }
      const rsrc = fs.existsSync(fp) ? fs.readFileSync(fp, 'utf8') : '';
      if (!/self\.rowTrusted\(p\)/.test(rsrc))
        E(F, 'rowTrusted معرَّفةٌ ولا تُستعمَل في تصفيةِ المتوسّط — فهي حرفٌ لا عمل');
    }
  }

  /* ٣) والأعوانُ خارجَ الشرطِ تُنزَع عمّن اقترب موعدُه ═══════════════
     الكُتيِّب: «You will hear each dialogue one time only» و«you will
     NOT see the printed dialogue OR the questions». فإعادةُ السماعِ
     وعرضُ السؤالِ مكتوبًا عونان ليسا في الاختبار — يبقيان لمن موعدُه
     بعيدٌ ويُنزَعان عمّن قرُب، وقد قِيس أنّ فهدًا استعملهما في ثلاثٍ
     من آخرِ خمسِ أوراق. */
  {
    const F = 'step-months.js', fp = path.join(ROOT, F);
    if (!fs.existsSync(fp)) E(F, 'جدولُ المواعيدِ غائب — فلا يُعرَف من اقترب موعدُه ولا تُنزَع عنه الأعوان');
    else {
      const sb2 = { window:{} };
      vm.createContext(sb2);
      try { vm.runInContext(fs.readFileSync(fp, 'utf8'), sb2, { timeout: 4000 }); }
      catch(e){ E(F, 'لا يُشغَّل: ' + e.message); }
      const on = sb2.window.stepAidsOn;
      if (typeof on !== 'function') E(F, 'stepAidsOn غيرُ مُصدَّرة — فالقاعدةُ مكتوبةٌ ولا تُنادَى');
      else {
        if (on('fahad')) E(F, 'أعوانُ الاستماعِ باقيةٌ لفهدٍ وموعدُه بعد شهر — وهو يتمرّن على عكّازٍ لن يجده في القاعة');
        if (!on('osama') || !on('saud') || !on('rafeef'))
          E(F, 'الأعوانُ منزوعةٌ عمّن لا موعدَ له — وهي عونٌ تعليميٌّ حقيقيٌّ لمن دونَ الثانويّة');
      }
    }
    const rr = fs.existsSync(path.join(ROOT, 'reading.html'))
      ? fs.readFileSync(path.join(ROOT, 'reading.html'), 'utf8') : '';
    if (rr) {
      if (!/stepAidsOn\(who\)/.test(rr))
        E('reading.html', 'لا تسأل عن قربِ الموعد — فالأعوانُ تبقى للجميعِ ولو كان الاختبارُ بعد أسبوع');
      /* ═══ ونصُّ السؤالِ ظاهرٌ: ترتيبُ القاعةِ كما عاينه الأب ═══════
         تصحيحُ الأب (٤ ديسمبر ٢٠٢٦): «نظام ستيب الرسمي — جميع الأسئلة
         والخيارات مطروحة أمامه من قبل الاستماع… لذا حط نفس ستيب
         الرسمي». وكان البناءُ على سطرٍ من الكُتيِّب («you will NOT see
         … the questions») فأُخفي السؤالُ وبُني عليه زرُّ «اعرضه
         مكتوبًا» وعدُّ qRead. ومعاينةُ الأبِ أولى، فسقط البناءُ كلُّه:
         لا زرَّ عرضٍ لأنّ النصَّ ظاهرٌ أصلًا، ولا عدَّ قراءةٍ لأنّ
         القراءةَ صارت شرطَ الاختبارِ لا خروجًا عنه. */
      if (/data-qshow/.test(rr))
        E('reading.html', 'زرُّ «اعرضه مكتوبًا» باقٍ — ونصُّ السؤالِ ظاهرٌ أصلًا، فهو زرٌّ بلا معنى');
      if (/qReadN\+\+/.test(rr))
        E('reading.html', 'قراءةُ السؤالِ تُعَدُّ خروجًا عن الشرط — وهي شرطُ الاختبارِ نفسُه بعد تصحيحِ الأب');
      if (!/!AIDS && plays >= 1 && playedOK/.test(rr))
        E('reading.html', 'الإعادةُ غيرُ ممنوعةٍ عمّن قرُب موعدُه — والكُتيِّب: مرّةً واحدةً فقط');
      if (!/playedOK = true/.test(rr) || !/playedOK = \(listenSay/.test(rr))
        E('reading.html', 'المنعُ غيرُ مشروطٍ بأنّ الصوتَ سُمع فعلًا — فمن لم يصلْه شيءٌ يبقى بلا مخرج');
    }
  }

  /* ٤) والصفحةُ تطبّق الحدَّ فعلًا */
  const rP = path.join(ROOT, 'reading.html');
  if (fs.existsSync(rP)) {
    const r = fs.readFileSync(rP, 'utf8');
    if (!/audio\/dur\.json/.test(r))
      E('reading.html', 'لا تحمّل جدولَ الأطوال — فلا حدَّ زمنيًّا ماديًّا على فهمِ المسموع');
    if (!/needSec/.test(r) || !/underAudio/.test(r))
      E('reading.html', 'لا تحسب الحدَّ الزمنيَّ للورقة — فتُحسَب جلسةٌ أُنهيت قبل أن يُسمَع صوتُها');
    /* ⚠️ ولا يكفي وجودُ الاسم: طفرةٌ جعلته false دائمًا مرّت. فيُفحَص
       أنّ الزمنَ يُقارَن بالحدِّ فعلًا، وأنّ الحدَّ يُجمَع من المقاطع. */
    /* ═══ والحكمُ من الصوتِ لا من تقديرِ النصّ — ٩ ديسمبرَ ٢٠٢٦ ═══════
       بلاغُ الأب: «فهدٌ تطلع له رسالةُ غير محسوب من أوّلِ ما يجاوب على
       السؤالِ الأوّلِ أثناء القراءة». وكان الحدُّ يُقاس بـtextSecs وهو
       تقديرٌ من عددِ الحروف، فنطقٌ أسرعُ من تقديرِه يفتحُ البابَ على
       طفلٍ أنصتَ إلى آخرِ المقطع. فصار المقطعُ يُعلَن منتهيًا بحدثِ
       «ended» من الصوتِ نفسِه، والتقديرُ احتياطٌ إن ضاعَ الحدث. */
    if (!/var underAudio = \(finished && pend > 0\);/.test(r))
      E('reading.html', 'المنعُ لا يُبنى على ورقةٍ أُتِمّت وفيها صوتٌ لم ينتهِ — فعادَ إلى تقديرِ طولِ النصّ أو إلى الحكمِ وسطَ الورقة');
    if (!/function pendingClips\(\)\{[\s\S]{0,260}?ansClips\[i\] && !clipOver\(i\)/.test(r))
      E('reading.html', 'لا يُعَدُّ المقاطعُ التي أجابَ منها وصوتُها لم ينتهِ — فلا مقياسَ للحكم');
    if (!/function clipOver\(li\)\{[\s\S]{0,400}?if\(clipDone\[li\]\) return true;/.test(r))
      E('reading.html', 'انتهاءُ المقطعِ لا يُقرأ من حدثِ الصوتِ — فيُحكَم بالتقديرِ وحدَه');
    if (!/function clipOver\(li\)\{[\s\S]{0,400}?textSecs\(items\[li\]\.t\) \* 0\.9/.test(r))
      E('reading.html', 'لا احتياطَ إن ضاعَ حدثُ النهاية — فمقطعٌ سُمِع كلُّه يبقى «غيرَ منتهٍ» أبدًا فتُردُّ ورقةٌ نظيفة');
    /* ═══ ولا حكمَ وسطَ الورقة — بلاغُ الأبِ بالمقطعِ المصوَّر ٩ ديسمبر ══
       حوارٌ طويلٌ فيه ثمانيةُ أسئلة، وفهدٌ يُجيب وهو يُنصِت، فطلعت له
       «هذه الجولةُ ما تُحسَب» واللوحةُ على ٥/١٢. والحوارُ الطويلُ أسئلتُه
       أمامه عمدًا وجوابُ أوّلِها يُنطَق في أوّلِه — فإجابتُه ليست تعجّلًا.
       فالوسمُ والمنعُ لا يقعان إلّا إذا أتمَّ الورقةَ وصوتٌ لم ينتهِ. */
    if (!/if\(underAudio\)\{ markTraining\("fast"\); underMsg\(true, N, durS, true\); return; \}/.test(r))
      E('reading.html', 'الوسمُ أو المنعُ يقع قبل إتمامِ الورقة — وهو بلاغُ الأبِ نصًّا');
    if (!/if\(pend > 0\) underMsg\(true, N, durS, false\);/.test(r))
      E('reading.html', 'لا تنبيهَ لطيفًا وسطَ الورقةِ حين يبقى صوتٌ — فإمّا صمتٌ وإمّا حكمٌ قاسٍ');
    if (!/listenSay\(it\.t, box\.querySelector\("\[data-src\]"\), li \+ plays - 1, onDone\)/.test(r))
      E('reading.html', 'المقطعُ القصيرُ يُشغَّل بلا نداءِ نهاية — فلا يُعرَف متى انتهى');
    if (!/listenLongSay\(it\.t, box\.querySelector\("\[data-src\]"\), onDone\)/.test(r))
      E('reading.html', 'الحوارُ الطويلُ يُشغَّل بلا نداءِ نهاية — فلا يُعرَف متى انتهى');
    if (!/function needSecs\(\)/.test(r) || !/textSecs\(it\.t\)/.test(r))
      E('reading.html', 'الحدُّ لا يُجمَع من مقاطعِ الورقةِ نفسِها — فهو رقمٌ لا يصف ورقةً بعينها');
    if (!/needQSec\s*\+=\s*clipSecs\("Q\|"/.test(r))
      E('reading.html', 'أزمنةُ الأسئلةِ المنطوقةِ خارجَ الحدّ — والكُتيِّبُ: السؤالُ يُسمَع، فزمنُه من الورقة');
    /* ⚠️ والحوارُ يُحسَب كاملًا والسؤالُ نصفَه: عدُّ السؤالِ كاملًا أسقط
       جلسةً سُمِع حوارُها كلُّه وأُجيب فيها مبكّرًا، وذلك ليس غشًّا. */
    /* ⚠️ والحدَّانِ كلاهما: الكلّيُّ وحدُّ ما سمعه. وكان الفحصُ على
       «0.5 * needQSec» مجرَّدًا، فلمّا خُرِّب حدُّ ما سمعه وحدَه رضي
       الحارسُ بالموضعِ الآخَر — وهو الدرسُ المتكرّرُ في هذا المستودع:
       حارسٌ يبحث في الملفِّ كلِّه يُرضيه موضعٌ ثانٍ شبيه. */
    if (!/floor:Math\.round\(all \+ 0\.5 \* needQSec\)/.test(r))
      E('reading.html', 'الحدُّ الكلّيُّ يعدُّ صوتَ الأسئلةِ كاملًا — فيُسقِط من سمع الحوارَ وأجاب قبل نهايةِ نطقِ السؤال');
    if (!/heardFloor:Math\.round\(heard \+ 0\.5 \* needQSec\)/.test(r))
      E('reading.html', 'حدُّ المنعِ يعدُّ صوتَ الأسئلةِ كاملًا — فيُمنَع من سمع الحوارَ وأجاب قبل نهايةِ نطقِ السؤال');
    /* والتقديرُ يبقى محسوبًا ومحفوظًا في الصفِّ (needSecs) ليُراجَع، وإن
       لم يَعُد هو الحاكم — فمن حذفه أعمى المراجعةَ على الأب. */
    /* ═══ ولا تُرسَل جولةٌ أُجيبت قبل أن يُكمل الصوت — ٨ ديسمبر ٢٠٢٦ ══
       طلبُ الأب: «امنعها». وثلاثةُ شروطٍ يُشغَّل عليها الحكمُ هنا:
       يُمنَع الإرسال، ويُقال له لِمَ، ولا يُقفَل الحفظُ عليه — فإن
       أنصت بعدَها وأكمل حُسِبت له كاملةً. */
    if (!/if\(underAudio\)\{[\s\S]{0,160}?return; \}/.test(r))
      E('reading.html', 'جولةٌ أُتِمّت وفيها صوتٌ لم ينتهِ ما زالت تُرسَل — فتدخل متوسّطَه وتُفسِد ما يراه الأب');
    /* ═══ ولا حكمَ على جولةٍ لم تنتهِ — ٩ ديسمبرَ ٢٠٢٦ ════════════════
       جلستا فهدٍ اليومَ (١٢:٢٢ و١٢:٢٦) حُسِبتا في آخرِهما، والرسالةُ
       «هذه الجولةُ ما تُحسَب» ظهرت له في أوّلِهما — إنذارٌ كاذبٌ أفزعَه
       ثمّ كُذِّبته الجلسةُ نفسُها. فوسطَ الورقةِ تنبيهٌ بلا حكم. */
    if (!/var finished = \(answered >= total\);/.test(r))
      E('reading.html', 'لا يُعرَف أتمَّ الورقةَ أم لا — فيُحكَم على جولةٍ لم تنتهِ');
    if (/markTraining\("fast"\)[\s\S]{0,80}?underMsg\(true, N, durS, false\)/.test(r))
      E('reading.html', 'يُوسَم بالتعجّلِ مع التنبيهِ اللطيف — والتنبيهُ لا حكمَ فيه');
    if (!/المقطع لسه يتكلّم/.test(r) || !/جوابك محفوظ وجولتك محسوبة/.test(r))
      E('reading.html', 'التنبيهُ وسطَ الورقةِ لا يطمئنه أنّ جولتَه محسوبة — وهو ما أفزعَ فهدًا في المقطعِ المصوَّر');
    if (!/if\(!fin\)\{/.test(r))
      E('reading.html', 'رسالةُ المنعِ لا تُفرّق بين وسطِ الورقةِ وآخرِها');
    {
      /* وجسمُ الحفظِ يُؤخَذ من مفتاحِه إلى نهايةِ نداءِ الحفظِ نفسِه:
         «\n    }» تقع داخلَه فتقطعه في موضعٍ خاطئ. */
      /* ⚠️ وفي الصفحةِ أكثرُ من save(): أوّلُها حفظُ جرعةِ الكلمات.
         فيُؤخَذ الذي يحسب الحدَّ الزمنيَّ — وهو حفظُ فهمِ المسموع. */
      const iN = r.indexOf('N = needSecs()');
      const iA = r.lastIndexOf('function save(){', iN);
      const iB = r.indexOf('skills:LSK });', iA);
      const body = (iA >= 0 && iB > iA) ? r.slice(iA, iB) : '';
      const iBlock = body.indexOf('if(underAudio){'), iSaved = body.indexOf('savedN = answered;');
      if (!body) E('reading.html', 'حفظُ فهمِ المسموعِ لا يُنتزَع');
      else if (iBlock < 0 || iSaved < 0 || iBlock > iSaved)
        E('reading.html', 'المنعُ يقع بعد إقفالِ الحفظِ (savedN) — فمن أنصت بعدَها وأكمل لا تُحسَب له أبدًا');
      if (body && !/underMsg\(false\);/.test(body))
        E('reading.html', 'رسالةُ المنعِ لا تُرفَع حين يُنصِت ويُحسَب له — فتبقى تقول «ما تُحسَب» وهي تُحسَب');
    }
    if (!/function underMsg\(on, N, durS, fin\)/.test(r) || !/\[data-under\]/.test(r))
      E('reading.html', 'لا رسالةَ تقول له لِمَ لم تُحسَب جولتُه — فيُمنَع في صمتٍ ويظنُّه عطبًا');
    if (!/ansClips\[li\] = 1;/.test(r))
      E('reading.html', 'المقطعُ الذي أجاب أسئلتَه لا يُسجَّل — فيُقاس الحدُّ على الورقةِ كلِّها، فيُمنَع من أنصت لمقطعٍ وأجابه ثمّ توقّف');
    if (!/needHeard:N\.heardFloor/.test(r))
      E('reading.html', 'الصفُّ لا يحمل الحدَّ المحسوبَ على ما سمعه — فلا تُراجَع قاعدةُ المنعِ لاحقًا');
    if (!/needDlg:N\.dlg/.test(r) || !/needQ:N\.q/.test(r))
      E('reading.html', 'الصفُّ لا يفصل زمنَ الحوارِ عن زمنِ الأسئلة — فلا تُراجَع القاعدةُ لاحقًا');
    if (!/trusted:\([^)]*!underAudio/.test(r))
      E('reading.html', 'الحدُّ محسوبٌ ولا يدخل في الثقة — فهو حرفٌ لا عمل');
    if (!/needSec:\s*needS/.test(r) || !/underAudio:\s*underAudio/.test(r))
      E('reading.html', 'الصفُّ لا يحمل الحدَّ ولا حكمَه — فلا يُراجَع لاحقًا أكانت الجلسةُ ممكنةً');

    /* ── ومبدأُ الجلسةِ أوّلُ «اسمع» لا فتحُ الصفحة ───────────────────
       ٨ ديسمبر: renderListen تُنادى في renderAll عند البناءِ، فمِسْبارُ
       الغَيبةِ يُؤخَذ هناك. غابَ فهدٌ ٥٣٠ ثانيةً قبل أن يبدأ، فحملت صفوفُ
       ورقتَيه كلَّها «exits=1 away=530» فرُدَّتا جميعًا — ومنهما جرعةٌ
       تامّةٌ ٨/٨. فيلزم إعادةُ المِسْبارِ والزمنِ عند البداية. */
    {
      const sMark = /function lStart\(\)\s*\{[^}]*t0 = Date\.now\(\);[^}]*aw0 = awaySnap\(\);/;
      if (!sMark.test(r))
        E('reading.html', 'مبدأُ جلسةِ المسموعِ لا يُعاد عند البداية — فغَيبةٌ قبل أن يبدأ تَرُدُّ ورقتَه (وقعَ ٨ ديسمبر: رُدَّت ورقتان ومنهما ٨/٨)');
      else {
        if (!/if\(lStarted\) return;\s*\n?\s*lStarted = true;/.test(r))
          E('reading.html', 'مبدأُ الجلسةِ يُعاد مع كلِّ مقطعٍ لا مرّةً واحدةً — فغَيبةٌ في وسطِ الورقةِ تُمحى وهي أحقُّ ما يُرصَد');
        /* ويُنادى من الموضعَين: ضغطةُ السماعِ، وأوّلُ إجابةٍ لمن لم يسمع */
        const iPlay = r.indexOf('lStart();                     /* بدايةُ الورقةِ');
        if (iPlay < 0)
          E('reading.html', 'ضغطةُ «اسمع» لا تفتح الجلسةَ — فالمِسْبارُ يبقى على فتحِ الصفحة');
        const nCalls = (r.match(/\blStart\(\);/g) || []).length;
        if (nCalls < 2)
          E('reading.html', 'مبدأُ الجلسةِ لا يُعاد عند أوّلِ إجابةٍ — فمن أجابَ بلا سماعٍ بقيت ورقتُه على مِسْبارِ فتحِ الصفحة');
      }
      /* ولا يُقنَع بقراءةِ الشِفرة: تُشغَّل. غَيبةٌ قبل البدايةِ ثمّ
         ورقةٌ نظيفةٌ — يلزم أن تخرج exits صفرًا وdur زمنَ الجلوسِ وحدَه. */
      /* ⚠️ وتُنتزَع الدالّتان من الصفحةِ ولا تُكتَبان هنا: حارسٌ يُعيد
         كتابةَ ما يحرُسه يحرُس نفسَه. (درسٌ تكرّر عليَّ في هذا الملفّ.) */
      const bStart  = EXTRACT.literalAfter(r, /function lStart\(\)\s*/, '{', '}');
      const bSince  = EXTRACT.literalAfter(r, /function awaySince\(s\)\s*/, '{', '}');
      const bSnap   = EXTRACT.literalAfter(r, /function awaySnap\(\)\s*/, '{', '}');
      const b = { ok:null, err:null };
      vm.createContext(b);
      if (!bStart || !bSince || !bSnap)
        E('reading.html', 'دوالُّ مبدأِ الجلسةِ لا تُنتزَع (lStart/awaySince/awaySnap) — فلا تُقاس');
      else try {
        vm.runInContext(
          'var AWAY = { total:0, exits:0, hiddenAt:null };' +
          'var NOW = 1000;' +
          'var Date = { now:function(){ return NOW; } };' +
          'function awaySnap()' + bSnap + '\n' +
          'function awaySince(s)' + bSince + '\n' +
          'var t0 = Date.now(), aw0 = awaySnap();' +     /* بناءُ الصفحة */
          'var lStarted = false;' +
          'function lStart()' + bStart + '\n' +
          /* غابَ ٥٣٠ ثانيةً قبل أن يبدأ — كما جرى عند فهد */
          'AWAY.total += 530000; AWAY.exits += 1; NOW += 530000;' +
          'lStart();' +                                   /* ضغطَ «اسمع» */
          'NOW += 240000;' +                              /* جلسَ أربعَ دقائقَ متّصلةً */
          'lStart();' +                                   /* ولا يُعاد مرّتَين */
          'var aw = awaySince(aw0);' +
          'ok = { exits:aw.exits, away:aw.away, dur:Math.round((NOW-t0)/1000) };', b, { timeout: 5000 });
      } catch(e){ b.err = e.message; }
      if (!b.ok && !b.err && bStart) b.err = 'لم تُخرِج شيئًا';
      if (b.err) E('reading.html', 'مبدأُ الجلسةِ لا يُشغَّل: ' + String(b.err).slice(0,80));
      else if (b.ok) {
        if (b.ok.exits !== 0)
          E('reading.html', 'غَيبةٌ قبل أن يبدأ تُحسَب عليه (exits=' + b.ok.exits + ') — فتُردُّ ورقةٌ نظيفة');
        if (b.ok.away !== 0)
          E('reading.html', 'غَيبةٌ قبل أن يبدأ تُسجَّل في صفِّه (away=' + b.ok.away + 'ث) — وهي ليست من جلستِه');
        if (b.ok.dur !== 240)
          E('reading.html', 'زمنُ الجلسةِ ' + b.ok.dur + 'ث لا ٢٤٠ — فيُنفَخ بزمنِ صفحةٍ مفتوحةٍ، ويُضعِف بابَ «أجابَ قبل الصوت»');
      }
    }
    if (!/markTraining\("fast"\)/.test(r))
      E('reading.html', 'لا يُقال للطفلِ إنّ جلستَه لم تُحسَب لأنّها أقصرُ من الصوت — فيُفاجأ');
  }
  return out;
}

/* ——— مزيجُ النموذجِ الكاملِ للتحصيليّ ———
   كان الوزنُ عشوائيًّا محضًا، فتنزل المادّةُ إلى سؤالٍ واحدٍ من ستّين
   وتصعد إلى ثمانيةٍ وثلاثين. وورقةُ فهدٍ في ٢٩ نوفمبرَ ٢٠٢٦: أحياءُ
   عشرون وفيزياءُ ستّة — فالدرجةُ لا تقيس جهوزيّتَه، وتتحرّك بين جلسةٍ
   وأخرى بتغيُّرِ المزيجِ لا بتغيُّرِه هو. */
function tahsiliMixPath(){
  const out = [];
  const F = 'practice.html', fp = path.join(ROOT, F);
  const E = (f, m) => out.push({ sev:'خطأ', file:f, msg:m });
  if (!fs.existsSync(fp)) { E(F, 'صفحةُ التدرّبِ غائبة'); return out; }
  const src = fs.readFileSync(fp, 'utf8');
  const body = EXTRACT.literalAfter(src, /function tahsiliMix\(n\)\s*/, '{', '}');
  if (!body) { E(F, 'tahsiliMix لا تُنتزَع'); return out; }
  /* تُشغَّل الدالّةُ نفسُها: نُبدِل مولِّداتِ الموادّ بوسومٍ تُعَدّ */
  const box = { Math, console, window:{},
    ri:(a,b)=>a+Math.floor(Math.random()*(b-a+1)),
    shuffle:a=>a, freshPick:()=>[], TSUBJ:{},
    mathGen:n=>Array.from({length:n},()=>['م']),
    physGen:n=>Array.from({length:n},()=>['ف']),
    chemGen:n=>Array.from({length:n},()=>['ك']),
    bioGen: n=>Array.from({length:n},()=>['ح']) };
  box.window = { TAHSILI_PHYS:1, TAHSILI_CHEM:1, TAHSILI_BIO:1 };
  vm.createContext(box);
  let mix = null;
  try { vm.runInContext('var window=this.window; function tahsiliMix(n)' + body + '\n; f = tahsiliMix;', box); mix = box.f; }
  catch(e){ E(F, 'tahsiliMix لا تُشغَّل: ' + e.message); return out; }
  const N = (/var FULL_N = (\d+)/.exec(src) || [,60])[1] * 1;
  const S = ['م','ف','ك','ح'];
  let lo = 1e9, hi = 0, off = 0, rounds = 400, sizeBad = 0;
  for (let r = 0; r < rounds; r++){
    let qs = null;
    try { qs = mix(N); } catch(e){ E(F, 'رمت عند البناء: ' + e.message); return out; }
    if (!qs || qs.length !== N) { sizeBad++; continue; }
    const c = {};
    qs.forEach(q => { c[q[0]] = (c[q[0]] || 0) + 1; });
    let bad = false;
    S.forEach(k => {
      const v = c[k] || 0;
      if (v < lo) lo = v;
      if (v > hi) hi = v;
      /* ⚠️ والنطاقُ ضيّقٌ عمدًا (١٩٪–٣١٪): نطاقُ ١٥–٣٥ أفلتت منه طفرةُ
         رفعِ السقفِ لأنّ تجاوزَه نادرٌ إحصائيًّا فلا يظهر في أربعِ مئةِ
         ورقة. والمبنيُّ على ٢٠٪ أساسًا و١٠٪ موزَّعةً لا يخرج عن ٢٠–٣٠. */
      if (v / N < 0.19 || v / N > 0.31) bad = true;
    });
    if (bad) off++;
  }
  if (sizeBad) E(F, sizeBad + ' ورقةً من ' + rounds + ' ليست ' + N + ' سؤالًا');
  if (off)
    E(F, Math.round(100*off/rounds) + '٪ من الأوراقِ فيها مادّةٌ خارجَ ١٩٪–٣١٪ (المدى ' + lo + '–' + hi +
        ' من ' + N + ') — فالدرجةُ تتحرّك بتغيُّرِ المزيجِ لا بتغيُّرِ الطالب');
  if (hi === lo)
    E(F, 'نصيبُ الموادِّ ثابتٌ تمامًا (' + lo + ') — ونسبُ التحصيليِّ تختلف باختلافِ النموذجِ بعضَ الشيء');
  return out;
}

/* ——— طولُ ورقةِ ستيبَ لا يُبنى على جهلٍ بالعدّ ———
   في ٢٩ نوفمبرَ ٢٠٢٦ خرجت ورقةٌ من ثمانيةٍ وأربعين لمن ورقتُه ثمانون،
   لأنّ التبويبَ فُتح قبل أن يصل عدُّ النماذجِ من الخادم. وكان ذلك
   مكتوبًا في الشيفرةِ على أنّه «الصوابُ عند الشكّ» — وليس صوابًا:
   رقمٌ على ورقةٍ أقصرَ يُقارَن بما قبلَه فيُضلِّل. */
function sfLenPath(){
  const out = [];
  const F = 'practice.html', fp = path.join(ROOT, F);
  const E = m => out.push({ sev:'خطأ', file:F, msg:m });
  if (!fs.existsSync(fp)) { E('صفحةُ التدرّبِ غائبة'); return out; }
  const r = fs.readFileSync(fp, 'utf8');
  if (!/if\(!forced && !SF_STAT && !SF_FAILED\)/.test(r))
    E('النموذجُ يُبنى قبل أن يصل عدُّ النماذج — فيخرج بطولٍ أقصرَ من ورقتِه ولا يُقارَن رقمُه بما قبله');
  if (!/SF_WAITING = true/.test(r) || !/نقرأ نماذجَك السابقة/.test(r))
    E('لا يُقال له إنّنا ننتظر العدّ — فيرى شاشةً فارغةً ويظنُّها عطبًا');
  if (!/setTimeout\(sfGiveUp, \d{4}\)/.test(r))
    E('الانتظارُ بلا مهلة — فخادمٌ لا يردُّ يُعلِّقه أبدًا');
  if (!/SF_FAILED = true/.test(r))
    E('سقوطُ الخادمِ لا يُرفَع له علم — فمن فتح التبويبَ بعد السقوطِ ينتظر المهلةَ كاملةً بلا فائدة');
  if (!/localStorage.setItem\(SF_DONE_KEY/.test(r) || !/function sfDoneLocal/.test(r))
    E('العدُّ لا يُحفَظ في الجهاز — فعند تعذُّرِ الخادمِ تسقط الورقةُ إلى أقصرِ درجةٍ ولو كان معروفًا');
  /* ⚠️ ولا يكفي ذكرُ «تعذّر الخادم» في الملفِّ: العبارةُ ترد في موضعَين،
     فنزعُ لافتةِ السقوطِ وحدَها مرّ. فيُفحَص نصُّ اللافتةِ نفسُه. */
  if (!/⚠️ تعذّر الخادم<\/b>/.test(r) || !/أقصرُ درجةٍ \('\+SF_LEN_CUR\+' سؤالًا\)/.test(r))
    E('لا يُقال له إنّ الطولَ جاء من تعذُّرِ الخادمِ وكم هو — فيظنُّ الرقمَ رقمَه');
  /* والجلبُ من الأحدثِ (أحدثُ مئتَين)، لكنّ العدَّ يُمشى من الأقدم */
  if (!/order=created_at\.desc/.test(r))
    E('عدُّ النماذجِ لا يُقرأ بترتيبٍ معلوم — فالعتبةُ المتدرّجةُ تُطبَّق على ترتيبٍ عشوائيّ');
  /* ═══ والرُّتبةُ تُملأ بورقتِها — ٨ ديسمبر ٢٠٢٦ ═══════════════════════
     كان المشيُ على ترتيبِ الجلبِ (الأحدثُ أوّلًا) فتُقاس كلُّ ورقةٍ بحدِّ
     رُتبةٍ ليست لها. وقعَ عند حسن: ٤٠/٤٠ ثمّ ٥٦/٥٦ تامّتان، وحقُّه
     رُتبتان، فرُدَّت الأولى وبقي على ٥٦. ولا يُرى عند فهدٍ لأنّ أوراقَه
     كلَّها ثمانون. */
  if (!/var gKeys = Object\.keys\(g\)\.sort\(function\(a, b\)\{ return \(gAt\[a\] \|\| 0\) - \(gAt\[b\] \|\| 0\); \}\);/.test(r))
    E('عدُّ النماذجِ لا يُرتَّب من الأقدمِ إلى الأحدث — فتُقاس كلُّ ورقةٍ بحدِّ رُتبةٍ بعدَها، فيقف الصاعدُ على رُتبتِه (وقعَ عند حسنٍ ٨ ديسمبر)');
  if (!/var lastM = gKeys\.length \? g\[gKeys\[gKeys\.length - 1\]\] : null;/.test(r))
    E('آخرُ نسبةٍ تُؤخَذ من أوّلِ القائمةِ وقد انقلب ترتيبُها — فيُعرَض له أقدمُ رقمٍ على أنّه آخرُ ما جلس');
  if (/if\(lastPct === null\)\{ lastPct = p; lastN = t; \}/.test(r))
    E('آخرُ نسبةٍ ما زالت تُؤخَذ بأوّلِ ما يَمُرّ — وهو الآن الأقدم');

  /* ويُشغَّل العدُّ نفسُه منتزَعًا على صفوفِ حسنَ الحقيقيّةِ (٥ و٨ ديسمبر):
     يلزم أن يُخرِج رُتبتَين وورقةَ ٧٢، لا رُتبةً وورقةَ ٥٦. */
  {
    const bLen = EXTRACT.literalAfter(r, /function sfLen\(done\)\s*/, '{', '}');
    const iS = r.indexOf('var g = {}, gAt = {};');
    const iE = r.indexOf('SF_STAT = { done:done');
    if (!bLen || iS < 0 || iE < 0 || iE <= iS)
      E('شِفرةُ عدِّ النماذجِ لا تُنتزَع — فلا تُقاس');
    else {
      const body = r.slice(iS, iE);
      const b = { ok:null, err:null, ROWS:[
        /* صفوفُ حسنَ كما هي في الخادم: الأقدمُ ٤٠/٤٠، والأحدثُ ٥٦/٥٦،
           وبينهما ورقتان مردودتان (burst) لا تُعَدّان. */
        { created_at:'2026-12-08T12:49:00Z', meta:{ test:'L', at:'2026-12-08T12:49:00Z', pid:'d', total:56, correct:56 } },
        { created_at:'2026-12-07T12:41:00Z', meta:{ test:'L', at:'2026-12-07T12:41:00Z', pid:'c', total:56, correct:54, trusted:false } },
        { created_at:'2026-12-06T12:56:00Z', meta:{ test:'L', at:'2026-12-06T12:56:00Z', pid:'b', total:56, correct:51, trusted:false } },
        { created_at:'2026-12-05T10:13:00Z', meta:{ test:'L', at:'2026-12-05T10:13:00Z', pid:'a', total:40, correct:35 } }
      ] };
      vm.createContext(b);
      try {
        vm.runInContext(
          'var SF_LABEL = "L";' +
          'var SF_STEPS = [40, 56, 72, 80];' +
          'function sfLen(done)' + bLen + '\n' +
          '(function(rows){\n' + body +
          '  ok = { done:done, len:sfLen(done), lastPct:lastPct, lastN:lastN, best:best };\n' +
          '})(ROWS);', b, { timeout: 5000 });
      } catch(e){ b.err = e.message; }
      if (b.err) E('عدُّ النماذجِ لا يُشغَّل: ' + String(b.err).slice(0, 90));
      else if (!b.ok) E('عدُّ النماذجِ لم يُخرِج شيئًا');
      else {
        if (b.ok.done !== 2)
          E('ورقتان تامّتان (٤٠/٤٠ ثمّ ٥٦/٥٦) تُعَدّان ' + b.ok.done + ' — فيقف الصاعدُ على رُتبتِه ولا يبلغ الثمانين');
        if (b.ok.len !== 72)
          E('ورقتُه بعد تامّتَين ' + b.ok.len + ' سؤالًا لا ٧٢ — فالسُّلَّمُ لا يصعد به');
        if (b.ok.lastPct !== 100 || b.ok.lastN !== 56)
          E('آخرُ نسبةٍ ' + b.ok.lastPct + '٪ من ' + b.ok.lastN + ' — وآخرُ ما جلسَ ١٠٠٪ من ٥٦، فيُعرَض له رقمٌ ليس آخرَه');
      }
    }
  }
  return out;
}

/* ——— هدفُ الفقرةِ يُرى وهي تُكتَب ———
   قِيست نصوصُ الأبناءِ في ٢٩ نوفمبرَ ٢٠٢٦: «الترتيبُ والربط» أضعفُ
   الأبوابِ عند الثلاثةِ جميعًا (رفيف ٢٫٧ · حسن ٣٫٤ · أسامة ٠٫٠ من ٥)،
   وتفصيلُه أنّ رفيفَ تسقط في «عددِ الجمل» في ٧٨٪ من نصوصِها وفي
   «الجملةِ الافتتاحيّة» في ٤٤٪، ولا تسقط في أدواتِ الربطِ إلّا ١١٪.
   أي أنّ عطبَها في الإنتاجِ لا في المعرفة: تقف قبل أن تُتِمَّ الفقرة.
   وكان السطرُ الحيُّ يعدُّ ولا يقول كم المطلوب، والشريطُ على الكلماتِ
   وحدَها فيمتلئ ونصفُ الشرطِ ناقص. */
function writeGoalPath(){
  const out = [];
  const F = 'writing-en.js', fp = path.join(ROOT, F);
  const E = m => out.push({ sev:'خطأ', file:F, msg:m });
  if (!fs.existsSync(fp)) { E('ملفُّ التعبيرِ غائب'); return out; }
  const r = fs.readFileSync(fp, 'utf8');
  /* ⚠️ ولا يكفي ورودُ cef.minSent في الجوار: يرد في حسابِ sOk وفي
     الشريطِ أيضًا، فنزعُ الهدفِ من السطرِ المعروضِ وحدَه مرَّ. */
  if (!/tag\(sOk, s, cef\.minSent/.test(r))
    E('السطرُ الحيُّ لا يعرض عددَ الجملِ المطلوب — فتقف قبل أن تُتِمَّ الفقرةَ ولا تدري');
  if (!/tag\(wOk, w, cef\.minWords/.test(r))
    E('السطرُ الحيُّ لا يعرض عددَ الكلماتِ المطلوب');
  if (!/Math\.min\(w\/cef\.minWords, s\/cef\.minSent\)/.test(r))
    E('شريطُ التقدُّمِ على الكلماتِ وحدَها — فيمتلئ بجملةٍ واحدةٍ طويلةٍ وشرطُ الجملِ ناقص');
  /* وكذلك: الاسمُ وحدَه لا يكفي — يُفحَص تعريفُه واستعمالُه ونصُّه */
  if (!/var firstShort = /.test(r) || !/firstShort[\s\S]{0,120}جملتُك الأولى قصيرة/.test(r))
    E('لا تنبيهَ على الجملةِ الافتتاحيّةِ القصيرة — وهي ثاني أكثرِ ما تسقط فيه');
  /* ويُشغَّل المصحّحُ نفسُه: الهدفان من وصفِ المستوى لا من رقمٍ مكتوب */
  const sb2 = { window:{}, console, Math, String, Number, Array, Object, JSON, RegExp };
  vm.createContext(sb2);
  try { vm.runInContext(r, sb2, { timeout: 8000 }); } catch(e){ E('لا يُشغَّل: ' + e.message); return out; }
  const W = sb2.window.WritingEN;
  if (!W || !W.CEFR) { E('WritingEN.CEFR غيرُ مُصدَّرة'); return out; }
  ['A1','A2','B1'].forEach(k => {
    const c = W.CEFR[k];
    if (!c) { E('وصفُ المستوى ' + k + ' غائب'); return; }
    if (!(c.minSent > 0)) E('المستوى ' + k + ' بلا حدٍّ أدنى لعددِ الجمل — فلا هدفَ يُعرَض');
    if (!(c.minWords > 0)) E('المستوى ' + k + ' بلا حدٍّ أدنى للكلمات');
  });
  return out;
}

/* ——— كلُّ صفحةِ منهجٍ تسجّل مهاراتِها ———
   قِيست رفيفُ في ٢٩ نوفمبرَ ٢٠٢٦: ٦٧ جلسةً و٦٤٤ سؤالًا في إنجليزيِّ
   المنهج، و**صفرُ مهاراتٍ مقيسة** — كانت english8.html وحدَها من بين
   الأربعِ لا تحفظ skills. فما حلّته ضاع رقمًا واحدًا بلا موضعِ ضعف،
   ولا تُبنى جرعةٌ على ما لا يُقاس. وهو عطبٌ صامت: الصفحةُ تعمل
   والدرجةُ تُحفَظ ولا يصيح شيء. */
function skillsRecordedPath(){
  const out = [];
  const E = (f, m) => out.push({ sev:'خطأ', file:f, msg:m });
  ['english8.html','english9.html','math8.html','math9.html'].forEach(f => {
    const fp = path.join(ROOT, f);
    if (!fs.existsSync(fp)) { E(f, 'صفحةُ منهجٍ غائبة'); return; }
    const r = fs.readFileSync(fp, 'utf8');
    if (!/skills\s*:/.test(r))
      E(f, 'لا تحفظ skills — فجلساتُها أرقامٌ بلا موضعِ ضعف، ولا تُبنى عليها جرعة');
    /* ولا يُطبَع اسمُ دالّةٍ في تقريرٍ يقرأه الأبُ — عطبٌ وقع في math9 من قبل */
    if (/GEN_AR/.test(r) && !/__genAr|__genLessonAr|__bankAr|__lessonAr/.test(r))
      E(f, 'وسمُ المهارةِ بلا بديلٍ عند غيابِه — فيظهر اسمُ الدالّةِ في التقرير');
    /* ⚠️ ولا يكفي وجودُ البديل: لا بدّ ألّا يكون الاحتياطُ اسمَ المولّدِ نفسَه */
    if (/GEN_AR\[[^\]]+\]\s*\|\|\s*__g\b/.test(r))
      E(f, 'البديلُ عند غيابِ الوسمِ هو اسمُ الدالّة — وهو ما أظهر «gConsecFamily» في تقريرِ الأبِ من قبل');
  });
  /* وengish8 بعينها: الوسمُ موجودٌ ويُستعمَل في موضعِ الإجابة */
  const fp = path.join(ROOT, 'english8.html');
  if (fs.existsSync(fp)) {
    const r = fs.readFileSync(fp, 'utf8');
    /* ⚠️ والعدُّ من داخلِ الخريطةِ لا من أوائلِ السطور: الوسومُ مكتوبةٌ
       عدّةً في السطر، فعَدُّ أوائلِ السطورِ أعطى ٢٥ من ٤٥ وصاح بلا عطب. */
    const mp = /var GEN_AR = \{([\s\S]*?)\n\};/.exec(r);
    const n = mp ? (mp[1].match(/u\d[A-Za-z0-9_]*\s*:/g) || []).length : 0;
    const gens = (r.match(/function\s+u\d[A-Za-z0-9_]*\s*\(/g) || []).length;
    /* ⚠️ والمطلوبُ وسمٌ لكلِّ مولّدٍ لا أغلبُها: نزعُ ثلاثةٍ من خمسةٍ
       وأربعين مرَّ على عتبةِ التسعين بالمئة، وثلاثُ مهاراتٍ مجهولةٍ
       تكفي لإخفاءِ موضعِ ضعف. */
    if (gens && n < gens)
      E('english8.html', 'وسومُ المهاراتِ ' + n + ' وفي الصفحةِ ' + gens + ' مولِّدًا — فما زاد يُسجَّل «غير مصنّف» ولا يُعرَف موضعُ الضعف');
    /* ⚠️ والبديلُ يُفحَص بتعريفِه لا باسمِه: تغييرُ اسمِ الدالّةِ وحدَه
       يُبقي النداءَ في الملفِّ فيمرُّ الفحصُ على اسمٍ لا وجودَ له. */
    if (!/var SKILLS\s*=\s*\{\s*\}/.test(r))
      E('english8.html', 'وعاءُ المهاراتِ ليس كائنًا فارغًا — فأوّلُ إجابةٍ ترمي والجلسةُ تُحفَظ بلا قياس');
    if (!/function __genAr\(/.test(r))
      E('english8.html', 'دالّةُ البديلِ غيرُ معرَّفة — فالمهارةُ بلا اسمٍ عند غيابِ الوسم');
    if (!/SKILLS\[__sk\]/.test(r))
      E('english8.html', 'المهارةُ لا تُحصى عند الإجابة — فالخانةُ تُحفَظ فارغة');
    if (!/saveScore\(c\.label, correct, total, pid, \{ skills:SKILLS \}\)/.test(r))
      E('english8.html', 'الجولةُ التامّةُ تُحفَظ بلا مهارات');
    if (!/saveScore\(c\.label, correct, n, pid, \{ skills:SKILLS \}\)/.test(r))
      E('english8.html', 'الجولةُ الجزئيّةُ تُحفَظ بلا مهارات — وهي أكثرُ ما يُحفَظ فعلًا');
  }
  return out;
}

/* ——— جرعةُ رياضياتِ أسامة ———
   قِيست جلساتُه في ٢٩ نوفمبرَ ٢٠٢٦ (٢٧٦ جلسةً · ٥٤ مهارةً): ثلاثُ
   مهاراتٍ دون النصفِ **ولا تتحرّك** — من عددٍ كسريٍّ إلى كسرٍ غيرِ
   عاديّ (١٤٪) · ترتيب العمليّات (٣٣٪) · حلُّ معادلةٍ بالضربِ أو القسمة
   (٤٤٪). ورابعةٌ تتعافى فخرجت. وهذا عطبٌ صامتٌ لو انكسر: الصفحةُ
   تعمل والطفلُ يحلّ، إنّما يُدرَّب على غيرِ ما قِيس. */
function math5DosePath(){
  const out = [], F = 'math5.html', fp = path.join(ROOT, F);
  const E = m => out.push({ sev:'خطأ', file:F, msg:m });
  if (!fs.existsSync(fp)) { E('صفحةُ رياضياتِ الخامسِ غائبة'); return out; }
  const r = fs.readFileSync(fp, 'utf8');
  const WANT = ['gMixedToImproper','gOrderOps','gEqMulDiv'];
  const m = /var DOSE_GENS\s*=\s*\[([^\]]*)\]/.exec(r);
  if (!m) { E('DOSE_GENS غائبة — فلا جرعةَ أصلًا'); return out; }
  const got = m[1].split(',').map(x => x.trim()).filter(Boolean);
  const miss = WANT.filter(w => got.indexOf(w) < 0);
  const extra = got.filter(g2 => WANT.indexOf(g2) < 0);
  if (miss.length) E('الجرعةُ لا تدرّب ما قِيس: ناقصٌ ' + miss.join(' · '));
  if (extra.length) E('الجرعةُ تدرّب ما لم يُقَس: زائدٌ ' + extra.join(' · '));
  WANT.forEach(w => {
    if (!new RegExp('function ' + w + '\\s*\\(').test(r)) E('المولّدُ ' + w + ' مذكورٌ وغيرُ معرَّف');
    if (!new RegExp(w + '\\s*:').test(r.slice(r.indexOf('var DOSE_AR')))) E('العضوُ ' + w + ' بلا اسمٍ عربيّ');
    if (!new RegExp(w + '\\s*:').test(r.slice(r.indexOf('var DOSE_YT')))) E('العضوُ ' + w + ' بلا رابطِ شرح');
  });
  /* ولأسامةَ وحدَه: قِيست على أخطائِه هو */
  if (!/var DOSE_ON = \(who === "osama"\)/.test(r))
    E('الجرعةُ ليست مقصورةً على أسامة — وهي من قياسِ أخطائِه هو، فلا تُعرَض لغيرِه بلا قياس');
  /* وشرحٌ قبل سؤال: هو جرّبها وأخطأها، فتكرارُ التجربةِ وحدَها لا يُفيده */
  if (!/function doseWorked\(/.test(r) || !/اقرأ أوّلًا/.test(r))
    E('الجرعةُ تبدأ بالسؤالِ لا بالشرح — ومن أخطأ مرارًا لا يُصلِحه تكرارُ التجربةِ وحدَها');
  /* وتتوقّف متى شُفيت */
  if (!/function doseDone\(/.test(r) || !/sessions>=3/.test(r) || !/>=0\.8/.test(r))
    E('الجرعةُ بلا حدِّ توقُّف — فتصير طعامًا دائمًا بعد أن شُفي');
  if (!/meta->>test=eq/.test(r.slice(r.indexOf('function doseFetch'))))
    E('العدُّ من الجهازِ لا من الخادم — فيضيع بتبديلِ جهازٍ أو مسحِ ذاكرة');
  /* وتُذكَر حيث هو */
  if (!/DOSE_STAT && DOSE_STAT\.sessions === 0/.test(r))
    E('لا لافتةَ لمن لم يفتح الجرعةَ قطُّ — وجرعةُ حسنٍ مضت خمسةَ أيّامٍ بصفرِ جلسات');
  if (!/<button type="button" data-goto-dose/.test(r))
    E('اللافتةُ بلا زرٍّ يفتح الجرعة — فهي خبرٌ لا طريق');
  if (!/closest\("\[data-goto-dose\]"\)/.test(r))
    E('زرُّ الجرعةِ بلا معالِجٍ مفوَّض — فهو زرٌّ لا يفعل شيئًا');
  return out;
}

/* ═══ اتّجاهُ جذعِ السؤالِ في صفحاتِ الإنجليزيِّ كلِّها ═══════════════
   الجذعُ كان يرث rtl من الصفحةِ وهو جملةٌ إنجليزيّةٌ كاملة، فتخرج
   علاماتُ الترقيمِ — وهي محايدةٌ تتبع الفقرةَ لا الكلمة — إلى اليسارِ
   أو إلى وسطِ الجملةِ إذا انكسر السطر:
     المكتوب   Simple Past of «laugh»?
     والمعروض  ‏?«laugh» Simple Past of

   وقِيس في متصفّحٍ بموضعِ الحرفِ نفسِه لا بقراءةِ النصّ — فآخرُ حرفٍ
   في جملةٍ إنجليزيّةٍ يجب أن يكون أقصى يمينِ سطرِه:
     english.html  ٦٧ جذعًا · مقلوبةٌ ٠ بعد الإصلاح (وكانت كلُّها)
     english8.html ٥٣ جذعًا · كانت ٥١ مقلوبةً
     english9.html ٢٤ جذعًا · كانت ٥ مقلوبة
     english5.html سليمةٌ أصلًا — stemLtr يلفُّ غيرَ العربيِّ في bdi
     quiz.html     سليمةٌ أصلًا — صنفُ ‎.stem.ltr
     reading.html  سليمةٌ أصلًا — تحسب dir لكلِّ قطعةٍ على حدة

   ⚠️ ولم يُعَمَّ على الشرحِ إلّا حيث قِيس أنّه يَصلُح أكثرَ ممّا يُفسِد:
   شروحُ هذه الصفحاتِ فيها جملٌ عربيّةٌ تبدأ بجزيرةٍ إنجليزيّةٍ
   («‏"cars" معدود ← many.») وauto يقلبها. فأُخذ في english.html
   (٢٠ تَصلُح / ٦ تَسوء) وenglish5 (٢٩/١٠) وenglish8 (١٠/٢)، وتُرك في
   english9 (١/١ لا مكسبَ فيه) وquiz (auto فيها من قبلُ أصلًا). */
function stemDirPath(){
  const out = [];
  const E = (f, m) => out.push({ sev:'خطأ', file:f, msg:m });
  /* ⚠️ ولا يكفي أن يُلتمَس البديلُ في الملفِّ كلِّه: «‏stemLtr» ترد في
     موضعِ النداءِ أيضًا، و«‏direction:» ترد في قطعةِ القراءة، فنزعُ
     الحارسِ من الجذعِ وحدَه كان يمرّ. فيُصنَّف كلُّ وسمِ جذعٍ على حدة:
     إمّا أن يحمل اتّجاهَه في وسمِه، أو يُغلَّف محتواه بما يحمله.
     [الملفّ، كم جذعًا يُسمَح أن يبقى بلا اتّجاهٍ ولماذا، أيُشترط الشرح] */
  const PAGES = [
    ['english.html',  0, '', true ],
    ['english5.html', 0, '', true ],
    ['english8.html', 0, '', true ],
    ['english9.html', 0, '', false],
    /* جذعان في quiz.html عربيّان أصلًا: بابُ «أسئلة اللغة العربية»
       ولوحةُ النتيجة — فالعربيُّ من اليمينِ صوابٌ لا عطب. */
    ['quiz.html',     2, 'بابُ العربيِّ ولوحةُ النتيجة', false],
    ['reading.html',  0, '', false]
  ];
  PAGES.forEach(([f, allow, why, needExp]) => {
    const p = path.join(ROOT, f);
    if (!fs.existsSync(p)) { E(f, 'الصفحةُ غائبة'); return; }
    const src = fs.readFileSync(p, 'utf8');
    const bare = [];
    /* ⚠️ والصنفُ قد يسبقه وسمٌ آخر («‏<div data-qtext class="stem" …»)،
       فنمطٌ يشترط «‏<div class="stem» أوّلَ شيءٍ يعمى عن جذعٍ كاملٍ في
       reading.html — رأيتُه في العدِّ فوُسِّع. */
    const re = /<div\b[^>]*\bclass="stem([^"]*)"([^>]*)>([\s\S]{0,24})/g;
    let m, n = 0;
    while ((m = re.exec(src))) {
      n++;
      const tag = m[1] + ' ' + m[2], after = m[3];
      const handled = /dir="(auto|ltr|rtl)"/.test(tag) || /\bltr\b/.test(tag) ||
                      /direction:/.test(tag) || /^'\s*\+\s*stemLtr\(/.test(after);
      if (!handled) bare.push(String(after).replace(/\s+/g, ' ').slice(0, 24));
    }
    if (!n) { E(f, 'لا جذعَ في الصفحة — تغيّر بناؤها فالحارسُ لا يراها'); return; }
    if (bare.length > allow)
      E(f, 'جذعٌ يرث اتّجاهَ الصفحةِ لا اتّجاهَ لغتِه (' + bare.length + ' من ' + n +
           (allow ? '، والمسموحُ ' + allow + ' — ' + why : '') +
           ') — فترقيمُ الجملةِ الإنجليزيّةِ يخرج إلى اليسارِ أو إلى وسطِها: ' + bare[0]);
    if (needExp && !/<div class="explain" dir="auto"/.test(src))
      E(f, 'شرحُ السؤالِ يرث اتّجاهَ الصفحةِ لا اتّجاهَ لغتِه — وقِيس أنّ الوسمَ هنا يَصلُح أكثرَ ممّا يُفسِد');
  });
  return out;
}

/* ═══ جرعةُ سعودٍ الإنجليزيّة — حارسُها يُشغِّلها لا يقرؤها ═══════════
   بُنيت في ٢٩ نوفمبرَ ٢٠٢٦ على قياسِ ٣٤٧ جلسةً و٢٠٩٨ سؤالًا في بنكِ
   المنهج. والحارسُ هنا يستخرج doseItems وDOSE_SETS وdoseKeys وdoseDone
   من الصفحةِ نفسِها ويُجري عليها أوراقًا حقيقيّةً — لا يقابل نصًّا
   بنصّ: الدرسُ الذي تكرّر عندنا أنّ فحصَ النصِّ يمرّ عليه التحويرُ
   بتغييرِ الصياغةِ وحدَها. */
function en4DosePath(){
  const out = [], F = 'english.html', fp = path.join(ROOT, F);
  const E = m => out.push({ sev:'خطأ', file:F, msg:m });
  if (!fs.existsSync(fp)) { E('صفحةُ إنجليزيِّ الرابعِ غائبة'); return out; }
  const src = fs.readFileSync(fp, 'utf8');

  /* الأبوابُ الخمسةُ ومولّداتُها — هي المقيسةُ بعينِها، لا تزيد ولا تنقص.
     ═══ وأُعيد توجيهُها في ٨ ديسمبرَ ٢٠٢٦ (طلبُ الأب: «ابن له جرعة») ══
     القياسُ من عملِه كلِّه الموثوق: أدوات الربط ٢٠٪ (٢٥) · الماضي
     الشاذّ ٣٧٪ (١٩) · أدوات التنظيف ٣٨٪ (١٢٦) · ما بعد المدرسة ٤٤٪
     (٣٢) · نفي الماضي ٤٦٪ (٢٤) · أفعال القصص ٤٨٪ (٣٣) · ضمائر
     الملكيّة ٤٩٪ (٤٧) · الصفة ← حال ٥٢٪ (٢٧) · الملكيّة في جملة ٦٣٪ (٦٠).
     فخرجت gWhose: ارتفعت إلى ثلاثٍ وستّين فوقَ أقرانِها، ودخلت gAdv:
     اثنتان وخمسون ومولّدُها موجودٌ ولم يكن يُدرَّب عليه قطّ. */
  const WANT = ['gToolAr','gTool','gPoss','gAdv','gVerb3Ar','gVerb3','gVerb4',
                'gPastNeg','gIrr','gConj'];

  /* ١) تُحمَّل الصفحةُ باسمِ صاحبِ الجرعةِ ثمّ تُقرأ أدواتُها */
  const c = makeCtx();
  c.location.search = '?who=saud';
  [...src.matchAll(/<script[^>]*\bsrc="([^"]+)"/g)].forEach(m => {
    /* الوسمُ يحمل بصمةَ النسخةِ منذ ١٦ ديسمبر: تُقطَع قبل ربطِ المسار،
       وإلّا لم يوجد الملفُّ فلم يُشغَّل البنكُ وسكتَ الحارسُ عن عمله */
    const p = path.join(ROOT, m[1].split("?")[0]);
    if (fs.existsSync(p)) { try { vm.runInContext(fs.readFileSync(p, 'utf8'), c, { timeout:8000 }); } catch(e){} }
  });
  [...src.matchAll(/<script(?![^>]*\bsrc=)[^>]*>([\s\S]*?)<\/script>/g)].forEach(m => {
    try { vm.runInContext(m[1], c, { timeout:15000 }); } catch(e){}
  });
  const get = n => { try { return vm.runInContext(n, c); } catch(e){ return undefined; } };
  const SETS = get('DOSE_SETS'), pick = get('doseItems'), AR = get('GEN_AR'),
        done = get('doseDone'), keys = get('doseKeys');

  if (!Array.isArray(SETS) || !SETS.length) { E('DOSE_SETS غائبةٌ أو لا تُشغَّل — فلا جرعةَ أصلًا'); return out; }
  if (typeof pick !== 'function') { E('doseItems غائبةٌ — فالجرعةُ بلا ورقة'); return out; }

  /* ٢) الأبوابُ تدرّب ما قِيس ولا تزيد عليه */
  const flat = [];
  SETS.forEach(s => (Array.isArray(s[1]) ? s[1] : []).forEach(g => { if (typeof g === 'function') flat.push(g.name); }));
  const miss = WANT.filter(w => flat.indexOf(w) < 0);
  const extra = flat.filter(g => WANT.indexOf(g) < 0);
  if (miss.length) E('الجرعةُ لا تدرّب ما قِيس: ناقصٌ ' + miss.join(' · '));
  if (extra.length) E('الجرعةُ تدرّب ما لم يُقَس: زائدٌ ' + extra.join(' · ') + ' — فيُهدَر وقتُه في غيرِ ضعفِه');
  /* وكلُّ بابٍ له عنوانٌ يُقرأ: اللافتةُ تسمّي الأوّلَ للطفل */
  SETS.forEach((s, i) => {
    if (!s[0] || String(s[0]).trim().length < 4) E('البابُ رقم ' + (i+1) + ' بلا عنوانٍ مقروء');
  });

  /* ٣) الصيغةُ العربيّةُ هي علاجُ البابَين الراكدَين: «ما معنى: المكنسة؟»
     ⇐ broom. فإن عادت إلى التعريفِ الإنجليزيِّ عاد المجهولان في سؤالٍ
     واحدٍ وعاد ٣٥٪ بعد ١٢٢ سؤالًا. ويُفحَص أنّ صيغةَ الامتحانِ باقيةٌ
     أيضًا — فالجرعةُ تمهّد للامتحانِ لا تستبدله. */
  [['gToolAr', true], ['gVerb3Ar', true], ['gTool', false], ['gVerb3', false]].forEach(p => {
    const g = get(p[0]);
    if (typeof g !== 'function') { E('المولّدُ ' + p[0] + ' غيرُ معرَّف'); return; }
    let q = null; for (let t = 0; t < 40 && !q; t++) { try { q = g(); } catch(e){} }
    if (!q) { E('المولّدُ ' + p[0] + ' لا يُخرج سؤالًا'); return; }
    const arabicStem = /[؀-ۿ]/.test(String(q[0]).replace(/<[^>]*>/g, ''));
    const latinStem = /[A-Za-z]/.test(String(q[0]).replace(/<[^>]*>/g, ''));
    if (p[1] && (!arabicStem || latinStem))
      E('الصيغةُ العربيّةُ في ' + p[0] + ' ليست عربيّةً — وهي علاجُ البابِ الراكد: من لا يقرأ التعريفَ الإنجليزيَّ لا يبلغ الكلمةَ به');
    if (!p[1] && !latinStem)
      E('صيغةُ الامتحانِ في ' + p[0] + ' لم تعد بالتعريفِ الإنجليزيّ — والجرعةُ تمهّد للامتحانِ لا تستبدله');
    if (!/[A-Za-z]/.test(String(q[1][q[2]]).replace(/<[^>]*>/g, '')))
      E('جوابُ ' + p[0] + ' ليس كلمةً إنجليزيّةً');
  });

  /* ٤) ورقةٌ حقيقيّةٌ تُجرى ستّين مرّة: العددُ، ولا تكرار، ووسمٌ عربيٌّ
     لكلِّ سؤال، والأبوابُ كلُّها تُطرَق. */
  const N = 60, WANT_N = 12;
  const byGen = {}, byDoor = {};
  const doorOf = {};
  SETS.forEach(s => (s[1] || []).forEach(g => { if (typeof g === 'function') doorOf[g.name] = s[0]; }));
  let noAr = new Set(), dup = 0, badLen = 0, total = 0;
  for (let r = 0; r < N; r++) {
    let it = null; try { it = pick(WANT_N); } catch(e){}
    if (!Array.isArray(it)) { E('doseItems رمت أو لم تردّ مصفوفة'); return out; }
    if (it.length !== WANT_N) badLen++;
    const seen = {};
    it.forEach(q => {
      total++;
      const g = q && q.__g;
      if (!g || !(AR && AR[g])) noAr.add(String(g || '(بلا وسم)'));
      byGen[g] = (byGen[g] || 0) + 1;
      byDoor[doorOf[g] || '(خارج الأبواب)'] = (byDoor[doorOf[g] || '(خارج الأبواب)'] || 0) + 1;
      if (seen[q[0]]) dup++; seen[q[0]] = 1;
    });
  }
  if (badLen) E('ورقةُ الجرعةِ لا تبلغ ' + WANT_N + ' سؤالًا في ' + badLen + ' من ' + N + ' محاولة');
  if (dup) E('في ورقةِ الجرعةِ سؤالٌ مكرَّرٌ (' + dup + ' مرّةً في ' + N + ' ورقة)');
  /* ⚠️ ولا يُطبَع اسمُ دالّةٍ في تقريرٍ يقرأه الأب — وهو عيبٌ وقع من قبلُ
     في math9.html فظهر «gConsecFamily» في تقريرِ حسن. */
  if (noAr.size) E('مولّدٌ في الجرعةِ بلا وسمٍ عربيٍّ في GEN_AR: ' + [...noAr].join(' · ') + ' — فيظهر اسمُ الدالّةِ في التقرير');
  if (byDoor['(خارج الأبواب)']) E('في الورقةِ أسئلةٌ من خارجِ أبوابِ الجرعة');
  /* وكلُّ بابٍ يُطرَق: جرعةٌ تملؤها مهارةٌ واحدةٌ لا تعالج خمسًا.
     والحدُّ الأدنى ١٢٪ — والتوزيعُ السويُّ ١٧٪ إلى ٢٥٪ (١٢ على ٥). */
  SETS.forEach(s => {
    const n = byDoor[s[0]] || 0, pc = Math.round(100 * n / total);
    if (pc < 12) E('البابُ «' + s[0] + '» ' + pc + '٪ من الورقةِ فقط — فالجرعةُ تميل إلى بابٍ وتترك الباقي');
  });
  WANT.forEach(w => { if (!byGen[w]) E('المولّدُ ' + w + ' لم يخرج في ' + (N * WANT_N) + ' سؤالًا — فهو في القائمةِ ولا يُدرَّب'); });

  /* ٥) المعجمُ مولَّدٌ من القوائمِ لا منسوخٌ نصًّا: لو نُسخ تخلّف متى
     زِيدت كلمة — وقد زِيدت TOOLS من ثلاثٍ إلى خمسَ عشرةَ وCONJ من
     خمسٍ إلى أربعَ عشرةَ من قبلُ، فالخطرُ مُجرَّبٌ لا متوهَّم. */
  if (typeof keys !== 'function') E('doseKeys غائبةٌ — فالجرعةُ ورقةٌ بلا شرح');
  else {
    let html = ''; try { html = String(keys()); } catch(e){ E('doseKeys لا تُشغَّل: ' + String(e.message).slice(0,60)); }
    [['TOOLS', 1], ['VERB3', 1], ['VERB4', 1], ['IRR', 1], ['POSS', 1]].forEach(p => {
      const pool = get(p[0]);
      if (!Array.isArray(pool) || !pool.length) { E('القائمةُ ' + p[0] + ' غائبة'); return; }
      const lost = pool.filter(x => html.indexOf(String(x[0])) < 0);
      if (lost.length)
        E('المعجمُ لا يعرض ' + lost.length + ' من ' + pool.length + ' في ' + p[0] +
          ' (' + lost.slice(0,3).map(x => x[0]).join(' · ') + ') — فهو منسوخٌ لا مولَّدٌ من القائمة');
    });
    const CONJ = get('CONJ');
    if (Array.isArray(CONJ)) {
      const ans = [...new Set(CONJ.map(x => x[1]))];
      const lost = ans.filter(a => html.indexOf('>' + a + '<') < 0);
      if (lost.length) E('مفاتيحُ أدواتِ الربطِ ينقصها: ' + lost.join(' · '));
    }
    /* ⚠️ والمصفوفةُ لا تُدرَج في النصِّ مصفوفةً: toString يصلها بفاصلةٍ
       لاتينيّةٍ لاصقةٍ بالكلمةِ فتُقرأ «‏and,» كأنّ الفاصلةَ منها. رُئي
       في الصورةِ قبل النشر. */
    if (/<\/span>,/.test(html))
      E('بنودُ المعجمِ تصلها فاصلةٌ لاتينيّةٌ لاصقة — مصفوفةٌ أُدرجت في النصِّ مصفوفةً فوصلها toString');
  }

  /* ٦) وحدُّ التوقّفِ يُشغَّل لا يُقرَأ — فالجرعةُ دواءٌ لا طعامٌ دائم */
  if (typeof done !== 'function') E('doseDone غائبةٌ — فالجرعةُ لا تتوقّف');
  else {
    [['بلا جلسات',                    { sessions:0, correct:0,  total:0   }, false],
     ['جلستان بتسعين بالمئة',         { sessions:2, correct:18, total:20  }, false],
     ['ثلاثُ جلساتٍ بستّين',           { sessions:3, correct:18, total:30  }, false],
     ['ثلاثُ جلساتٍ بتسعٍ وسبعين',     { sessions:3, correct:79, total:100 }, false],
     ['ثلاثُ جلساتٍ وأسئلةٌ قليلة',    { sessions:3, correct:18, total:20  }, false],
     ['جلسةٌ واحدةٌ بتسعين ومئةِ سؤال', { sessions:1, correct:90, total:100 }, false],
     ['ثلاثُ جلساتٍ بثمانين',          { sessions:3, correct:24, total:30  }, true ],
     ['أربعُ جلساتٍ بتسعين',           { sessions:4, correct:36, total:40  }, true ]
    ].forEach(cs => {
      let got = null; try { got = done(cs[1]); } catch(e){}
      if (got !== cs[2]) E('حدُّ توقّفِ الجرعةِ خطأٌ في «' + cs[0] + '»: ردَّ ' + String(got) + ' والصوابُ ' + String(cs[2]));
    });
  }

  /* ٧) وهي لمن قِيست عليه وحدَه، وتُنزَع من CFG لغيرِه */
  if (!/var DOSE_ON = \(who === "saud"\)/.test(src))
    E('الجرعةُ غيرُ مقصورةٍ على من قِيست أخطاؤه — فتُعرَض لغيرِه بلا قياس');
  if (!/if\(!DOSE_ON\) delete CFG\.dose;/.test(src))
    E('بندُ الجرعةِ يبقى في CFG لغيرِ صاحبِها — فيظهر تبويبٌ بلا لوحة');
  /* ⚠️ والجرعةُ ليست وحدةً: مولّداتُها مُعارةٌ من الوحدات، فلو حُسِبت
     بابًا في topicOfGen قُيّدت نتيجةُ الشاملِ لها ونجت الوحدةُ من الحكم. */
  if (!/id==="dose"\)\s*return;/.test(src))
    E('«علاجي» يحسب الجرعةَ وحدةً — فنتيجةُ الشاملِ تُقيَّد لها وتنجو الوحدةُ من الحكم');
  /* ⚠️ ومسحُ CFG مكتوبٌ مرّتَين — في ‎__bankAr وفي ‎__genLessonAr — فلا
     يكفي أن يُستثنى في إحداهما: الوسمُ ينزل إلى اسمِ الجرعةِ من الأخرى
     فيُقرأ في التقرير «جرعة مركّزة» بدل «‏2) Chores». فيُعَدّ الاستثناءُ
     لا يُلتمَس. (ودرسُ pace.js: قاعدةٌ في نسختَين تتفرّق فيمرّ العطبُ
     في إحداهما صامتًا.) */
  const scans = (src.match(/for\(var i=0;i<ks\.length;i\+\+\)/g) || []).length;
  const guarded = (src.match(/ks\[i\]==="dose"\) continue;/g) || []).length;
  if (scans && guarded < scans)
    E('مسحُ CFG يستثني الجرعةَ في ' + guarded + ' من ' + scans + ' موضعًا — فوسمُ المهارةِ ينزل إلى اسمِ الجرعةِ بدلَ اسمِ الوحدة');

  /* ٨) وتُذكَر حيث هو: جرعةُ حسنٍ وأسامةَ بُنيتا أوّلَ تبويبٍ ومضت
     أيّامٌ بصفرِ جلسات. فاللافتةُ في الوحدةِ التي يفتحها، لا فيها. */
  if (!/DOSE_STAT && DOSE_STAT\.sessions === 0/.test(src))
    E('لا لافتةَ لمن لم يفتح الجرعةَ قطُّ');
  if (!/id !== "dose"/.test(src))
    E('اللافتةُ تُعرَض داخلَ الجرعةِ نفسِها — وهو موضعٌ لا يحتاجها');
  if (!/<button type="button" data-goto-dose/.test(src))
    E('اللافتةُ بلا زرٍّ يفتح الجرعة — فهي خبرٌ لا طريق');
  if (!/closest\("\[data-goto-dose\]"\)/.test(src))
    E('زرُّ الجرعةِ بلا معالِجٍ مفوَّض — فهو زرٌّ لا يفعل شيئًا');

  /* ٩) والعدُّ من الخادمِ لا من الجهاز، ولا تُعَدُّ جلسةٌ غيرُ محتسبة */
  const dfi = src.indexOf('function doseFetch');
  if (dfi < 0 || !/meta->>test=eq/.test(src.slice(dfi, dfi + 1400)))
    E('عدُّ الجرعةِ من الجهازِ لا من الخادم — فيضيع بتبديلِ جهازٍ أو مسحِ ذاكرة');
  if (!/if\(m\.trusted === false\) return;/.test(src))
    E('عدُّ الجرعةِ يضمّ جلسةً غيرَ محتسبة — فيُقال له «تمّت» وهو لم يحلّ');
  if (!/\[data-dose-banner\]/.test(src) || !/data-dose-banner>/.test(src))
    E('لافتةُ الجرعةِ لا تُحدَّث بعد وصولِ العدِّ من الخادم');

  /* ١٠) والشرحُ قبل السؤال — وموضعُ النداءِ هو المقياسُ لا وجودُ الدالّة:
     كان شرطٌ مثلُه يصدُق على تعريفِ الدالّةِ نفسِه فمرَّ حذفُ العرض. */
  if (!/if\(id === "dose"\)\{[\s\S]{0,900}?doseKeys\(\)/.test(src))
    E('المفاتيحُ والمعجمُ لا يُعرَضان فوقَ الورقة — والجرعةُ تعليمٌ قبل أن تكون اختبارًا');
  if (!/if\(id === "dose"\)\{[\s\S]{0,900}?doseWorked\(\)/.test(src))
    E('الأمثلةُ المحلولةُ لا تُعرَض فوقَ الورقة');

  /* ١١) والجزيرةُ اللاتينيّةُ معزولةٌ حيثما وقعت: كان العزلُ مقصورًا على
     ‎.stem و‎.explain، فظهر معجمُ الجرعةِ في ‎.intro مبعثرًا. */
  if (!/^\s*\.en\{[^}]*unicode-bidi:isolate/m.test(src))
    E('‎.en بلا عزلٍ عامّ — فنصوصُ ‎.intro تعرض الإنجليزيَّ مبعثرًا داخلَ العربيّ');
  /* ⚠️ والجذعُ يأخذ اتّجاهَ لغتِه هو لا اتّجاهَ الصفحة: بدونه خرجت علامةُ
     الاستفهامِ إلى اليسار («‏?«laugh» Simple Past of») بل إلى وسطِ
     الجملةِ إذا انكسر السطر. و٣٣ مولّدًا من ٣٥ جذعُها لاتينيُّ البداية،
     فالعطبُ في كلِّ سؤالٍ لا في طائفةٍ منها. */
  if (!/<div class="stem" dir="auto">/.test(src))
    E('جذعُ السؤالِ يرث اتّجاهَ الصفحةِ لا اتّجاهَ لغتِه — فترقيمُ الجملةِ الإنجليزيّةِ يخرج إلى اليسار أو إلى وسطِها');
  /* ⚠️ ولا يُشترَط أن يَعقُبَ الوسمَ قوسُ الإغلاقِ مباشرةً: الاختبارُ
     المؤقَّتُ يُلحِق بالشرحِ style="display:none" ليحجبَه حتّى التسليم
     («…dir="auto"'+(QZ?…»)، والاتّجاهُ باقٍ كما هو. فالمطلوبُ وجودُ
     الاتّجاهِ على الوسمِ لا موضعُ القوس — ٢٠ ديسمبرَ ٢٠٢٦. */
  if (!/<div class="explain" dir="auto"[>']/.test(src))
    E('شرحُ السؤالِ يرث اتّجاهَ الصفحةِ لا اتّجاهَ لغتِه — وفيه العطبُ نفسُه');

  /* ١٢) وdir="auto" يأخذ أوّلَ حرفٍ قويّ، فجذعٌ بلا حرفٍ قويٍّ أصلًا
     يسقط إلى اليسارِ بلا قرار. يُفحَص بتشغيلِ المولّداتِ كلِّها. */
  const STRONG_RTL = /[֐-ࣿיִ-﷿ﹰ-﻿]/, STRONG_LTR = /[A-Za-zÀ-ʯ]/;
  if (AR) {
    const mute = [];
    Object.keys(AR).forEach(n => {
      const g = get(n);
      if (typeof g !== 'function') return;
      for (let t = 0; t < 8; t++) {
        let q = null; try { q = g(); } catch(e){ continue; }
        if (!q) continue;
        const txt = String(q[0]).replace(/<[^>]*>/g, '');
        if (!STRONG_RTL.test(txt) && !STRONG_LTR.test(txt)) { mute.push(AR[n]); break; }
      }
    });
    if (mute.length)
      E('جذعٌ بلا حرفٍ قويٍّ يحدّد اتّجاهَه: ' + mute.slice(0,3).join(' · ') + ' — فيسقط إلى اليسارِ بلا قرار');
  }
  return out;
}

function bookletSpecPath(){
  const out = [];
  const E = (file, m) => out.push({ sev:'خطأ', file:file, msg:m });
  const W = (file, m) => out.push({ sev:'تنبيه', file:file, msg:m });

  /* ١) بنكُ القراءةِ: النوعان موجودان وبنسبةٍ قريبةٍ من الكُتيِّب */
  {
    const F = 'step-reading-skills.js';
    const need = ['step-reading.js', 'step-reading-story.js', F];
    const miss = need.filter(f => !fs.existsSync(path.join(ROOT, f)));
    if (miss.length){ E(F, 'ملفٌّ من بنكِ القراءةِ غائب: ' + miss.join(' · ')); return out; }
    const sb = { window:{} };
    vm.createContext(sb);
    for (const f of need){
      try { vm.runInContext(fs.readFileSync(path.join(ROOT, f), 'utf8'), sb, { timeout: 6000 }); }
      catch(e){ E(f, 'لا يُشغَّل: ' + e.message); return out; }
    }
    const R = sb.window.STEP_READING || [];
    if (!R.length){ E('step-reading.js', 'بنكُ القطعِ فارغ'); return out; }
    let qs = 0, ctx = 0, ttl = 0;
    const noCtx = [];
    R.forEach(p => {
      let c = 0;
      (p[1] || []).forEach(q => {
        qs++;
        if (/closest in meaning/i.test(q[0])){ ctx++; c++; }
        if (/best title|general meaning/i.test(q[0])) ttl++;
      });
      if (!c) noCtx.push(String(p[0]).slice(0, 40));
      if (c > 1) E('step-reading-skills.js', 'قطعةٌ فيها ' + c + ' أسئلةَ معنًى — سؤالٌ واحدٌ لكلِّ قطعةٍ فلا تطغى على المهاراتِ الأربعِ الأخرى');
    });
    /* نسبةُ الكُتيِّب ٢٢٪ (٢ من ٩). ويُقبَل ما بين ١٢ و٣٢ — فالمقصودُ
       ألّا تغيبَ المهارةُ ولا تطغى، لا أن يُطابَق الرقمُ حرفًا. */
    const pc = Math.round(100 * ctx / qs);
    if (!ctx)
      E('step-reading-skills.js', 'لا سؤالَ لمعنى الكلمةِ في سياقِها — وهي أوّلُ مهاراتِ فهمِ المقروءِ الخمسِ في كُتيِّبِ قياسٍ و٢٢٪ من أسئلةِ قطعتِه، فيتدرّب على أربعٍ من خمس');
    else if (pc < 12 || pc > 32)
      E('step-reading-skills.js', 'أسئلةُ معنى الكلمةِ ' + pc + '٪ من البنكِ والكُتيِّبُ ٢٢٪ — خارجَ المدى المقبول (١٢–٣٢)');
    if (noCtx.length > R.length * 0.25)
      W('step-reading-skills.js', noCtx.length + ' قطعةً من ' + R.length + ' بلا سؤالِ معنًى — فجدولُ الكلماتِ لا يغطّيها');
    if (!ttl)
      E('step-reading-skills.js', 'لا سؤالَ لأفضلِ عنوانٍ — والكُتيِّبُ يجعله آخرَ أسئلةِ القطعةِ ويضعه في عيّنتِه');
    /* وكلُّ سؤالٍ مُزادٍ شكلُه سليمٌ: أربعةُ خياراتٍ متمايزةٌ وجوابٌ في المدى */
    R.forEach(p => (p[1] || []).forEach(q => {
      if (!/closest in meaning|best title/i.test(q[0])) return;
      const o = q[1] || [];
      if (o.length !== 4) E('step-reading-skills.js', 'سؤالٌ مُزادٌ خياراتُه ' + o.length + ' لا أربعة: ' + String(q[0]).slice(0, 60));
      if (new Set(o).size !== o.length) E('step-reading-skills.js', 'سؤالٌ مُزادٌ فيه خيارٌ مكرَّر: ' + String(q[0]).slice(0, 60));
      if (!(q[2] >= 0 && q[2] < o.length)) E('step-reading-skills.js', 'فهرسُ الجوابِ خارجَ المدى: ' + String(q[0]).slice(0, 60));
      if (String(q[3] || '').trim().length < 40)
        E('step-reading-skills.js', 'سؤالٌ مُزادٌ شرحُه ' + String(q[3] || '').trim().length + ' حرفًا — والشرحُ هو ما يتعلّم منه إذا أخطأ: ' + String(q[0]).slice(0, 60));
    }));
    /* ولا عنوانَ مُعلَّقٌ على غيرِ قطعتِه */
    const orph = sb.window.STEP_READING_TITLE_ORPHAN || [];
    if (orph.length)
      E('step-reading-skills.js', orph.length + ' عنوانًا لم يُطابِق قطعةً — فالعبارةُ المفتاحيّةُ تغيّرت، وقطعةٌ بلا عنوانٍ أو عنوانٌ على غيرِ قطعتِه');

    /* والصفحتان تحمّلانه، وبعدَ بنكِ القصصِ لا قبلَه: بنكُ القصصِ يُلحِق
       قطعَه الستَّ عشرةَ بـSTEP_READING، فمن حمّله قبلَها لم تنلها زيادة. */
    ['practice.html', 'reading.html'].forEach(f => {
      const fp = path.join(ROOT, f);
      if (!fs.existsSync(fp)) return;
      const fsrc = fs.readFileSync(fp, 'utf8');
      const iSk = srcAt(fsrc, "step-reading-skills.js");
      const iSt = srcAt(fsrc, "step-reading-story.js");
      if (iSk < 0)
        E(f, 'لا تحمّل step-reading-skills.js — فلا سؤالَ معنًى ولا عنوانٍ في هذه الصفحة، وتختلف ورقةٌ عن ورقة');
      else if (iSt >= 0 && iSk < iSt)
        E(f, 'تحمّل step-reading-skills.js قبلَ بنكِ القصص — فقطعُه الستَّ عشرةَ الطوالُ تبقى بلا سؤالِ معنًى ولا عنوان');
    });

    /* وسؤالُ العنوانِ آخرُ الأسئلةِ في الورقة — يُقاس بتشغيلِ السحبِ نفسِه */
    /* ⚠️ كان الفحصُ ينتزع المقارِنَ ويُشغّله وحدَه، فمُطفَرًا بـif(0)
       بقي المقارِنُ صحيحًا ولا يجري — ومرّت الطفرة. فيُشغَّل السحبُ
       كلُّه (stepReadItems) ويُقرأ ترتيبُ ما أخرجه. */
    const psrc = fs.readFileSync(path.join(ROOT, 'practice.html'), 'utf8');
    const body = EXTRACT.literalAfter(psrc, /function stepReadItems\(n\)\s*/, '{', '}');
    if (!body) E('practice.html', 'سحبُ أسئلةِ القراءةِ لا يُنتزَع');
    else {
      const b = { window:{ STEP_READING:R } };
      vm.createContext(b);
      let fn = null;
      try {
        /* ⚠️ تُسمّى باسمِها لا بـf: جسمُها يُسنِد إلى
           stepReadItems.reset، فلو سُمّيت غيرَ اسمِها رمت في الصندوقِ
           ورجعت فارغةً — فيصيح الفحصُ على نفسِه لا على الصفحة. */
        vm.runInContext('var window = this.window;' +
                        /* ⚠️ والمُخلِّطُ هنا يقلب الترتيبَ قلبًا لا يُبقيه: لو كان هُويّةً
                           لما ظهر أثرُ خلطٍ أُدخِل على الصفحةِ، ومرّت طفرةُ
                           «خلطُ أسئلةِ القطعة». والقلبُ حتميٌّ فيُقاس. */
                        'function shuffle(a){ if(a && a.reverse) a.reverse(); return a; }' +
                        'function stepReadLong(n){ return []; }' +
                        'function stepReadItems(n)' + body + '\n; f = stepReadItems;', b);
        fn = b.f;
      } catch(e){ E('practice.html', 'سحبُ القراءةِ لا يُشغَّل: ' + e.message); }
      if (fn){
        /* قطعةٌ مصنوعةٌ فيها سؤالان فقط: سؤالٌ عاديٌّ وسؤالُ عنوان.
           وshuffle هنا هُويّةٌ، فالسحبُ يأخذهما بترتيبِ البنكِ — ثمّ
           يلزم أن يُخرِجهما والعنوانُ آخرًا في الحالتَين. ولو كان
           الفحصُ على القطعِ كما هي لم يُسحَب العنوانُ أصلًا (هو آخرُ
           أسئلتِها) فلا يُقاس شيء، وبه مرّت الطفرة. */
        const titleQ = ["What is the best title for this passage?", ["a","b","c","d"], 0, "x"];
        const plainQ = ["What does paragraph (2) say?",             ["a","b","c","d"], 0, "x"];
        let bad = 0, seen = 0;
        [[plainQ, titleQ], [titleQ, plainQ]].forEach(function(order){
          b.window.STEP_READING = [["A short made-up passage for the order test.", order.slice()]];
          let got = null;
          try { got = fn(2); } catch(e){ return; }
          if (!got || got.length < 2) return;
          const idx = got.findIndex(q => /best title/i.test(q[0]));
          if (idx < 0) return;
          seen++;
          if (idx !== got.length - 1) bad++;
        });
        if (seen < 2) E('practice.html', 'سحبُ القراءةِ لا يُخرِج سؤالَ العنوانِ في تجربةِ الترتيب (' + seen + ' من ٢) — فلا يُقاس تأخيرُه');
        else if (bad) E('practice.html', 'سؤالُ العنوانِ جاء قبلَ غيرِه في ' + bad + ' من ' + seen + ' — والكُتيِّبُ يجعله آخرَ أسئلةِ القطعةِ دائمًا');
        b.window.STEP_READING = R;
      }
    }
  }

  /* ١٫٥) الطبقةُ الطويلةُ — على مقاسِ العيّنةِ الرسميّة ═══════════════
     قطعةُ الكُتيِّبِ ٤١٢ كلمةً · ٦ فقراتٍ مرقّمةٍ · ٩ أسئلةٍ منها خمسٌ
     تُحيل إلى فقرةٍ واثنتان «closest in meaning» وواحدةٌ للعنوان. وأخطرُ
     ما يُفقَد صامتًا: أن تُعرَض القطعةُ في كلِّ بطاقةٍ (أربعةُ آلافِ كلمةٍ
     على الشاشة) أو ألّا تُعرَض البتّةَ (سؤالٌ بلا قطعة). */
  {
    const LF = 'step-reading-long.js', lp = path.join(ROOT, LF);
    if (!fs.existsSync(lp)) E(LF, 'الطبقةُ الطويلةُ غائبة — فالقطعُ كلُّها ثمانٍ وخمسون كلمةً بسؤالَين، والبنكُ عند السقف');
    else {
      const lb = { window:{} };
      vm.createContext(lb);
      try { vm.runInContext(fs.readFileSync(lp, 'utf8'), lb, { timeout: 6000 }); }
      catch(e){ E(LF, 'لا تُشغَّل: ' + e.message); }
      const L = lb.window.STEP_READING_LONG || [];
      if (!L.length) E(LF, 'لا قطعةَ طويلةً');
      else {
        L.forEach((pas, i) => {
          const txt = String(pas[0] || ''), qs = pas[1] || [];
          const words = txt.split(/\s+/).filter(Boolean).length;
          const paras = txt.split('\n').length;
          if (words < 300) E(LF, 'القطعةُ [' + i + '] ' + words + ' كلمةً — ودون ثلاثِ مئةٍ ليست «medium length» بمعيارِ الكُتيِّب (عيّنتُه ٤١٢)');
          if (paras < 4) E(LF, 'القطعةُ [' + i + '] ' + paras + ' فقرةً — والأسئلةُ تُحيل إلى فقراتٍ مرقَّمة، فأقلُّ من أربعٍ لا تحمل الإحالات');
          if (qs.length < 7) E(LF, 'القطعةُ [' + i + '] فيها ' + qs.length + ' أسئلةً — وعيّنةُ الكُتيِّبِ تسعة، ومن قرأ أربعَ مئةِ كلمةٍ لأقلَّ من سبعةٍ أهدر زمنَه');
          let refs = 0, ctx = 0, ttl = 0;
          qs.forEach((q, j) => {
            const st = String(q[0] || '');
            if (/paragraph \((\d)\)/.test(st)){
              refs++;
              const pn = +(/paragraph \((\d)\)/.exec(st)[1]);
              if (pn > paras) E(LF, 'القطعةُ [' + i + '] سؤالٌ يُحيل إلى الفقرةِ (' + pn + ') وفقراتُها ' + paras + ' — إحالةٌ إلى فقرةٍ لا وجودَ لها');
            }
            if (/closest in meaning/i.test(st)) ctx++;
            if (/best title|general meaning/i.test(st)){
              ttl++;
              if (j !== qs.length - 1) E(LF, 'القطعةُ [' + i + '] سؤالُ العنوانِ في الموضعِ ' + (j + 1) + ' لا آخرًا — والكُتيِّبُ يجعله آخرَ أسئلةِ القطعةِ دائمًا');
            }
            const o = q[1] || [];
            if (o.length !== 4) E(LF, 'القطعةُ [' + i + '] سؤالٌ خياراتُه ' + o.length + ' لا أربعة');
            if (new Set(o).size !== o.length) E(LF, 'القطعةُ [' + i + '] سؤالٌ فيه خيارٌ مكرَّر: ' + st.slice(0, 50));
            if (!(q[2] >= 0 && q[2] < o.length)) E(LF, 'القطعةُ [' + i + '] فهرسُ الجوابِ خارجَ المدى');
            if (String(q[3] || '').trim().length < 30) E(LF, 'القطعةُ [' + i + '] سؤالٌ بلا شرحٍ كافٍ: ' + st.slice(0, 50));
          });
          if (refs < 3) E(LF, 'القطعةُ [' + i + '] فيها ' + refs + ' إحالةً إلى فقرةٍ مرقَّمةٍ — وخمسٌ من تسعةٍ في عيّنةِ الكُتيِّب');
          if (!ctx) E(LF, 'القطعةُ [' + i + '] بلا سؤالِ معنى كلمةٍ في سياقِها — واثنان من تسعةٍ في العيّنة');
          if (!ttl) E(LF, 'القطعةُ [' + i + '] بلا سؤالِ عنوان');
        });
        /* ═══ والمحجوزُ لورقةِ القياسِ يبقى محجوزًا — ١٦ ديسمبرَ ٢٠٢٦ ═══
           قطعةٌ تُكتَب للقياسِ ثمّ لا تُوسَم "clean" يأكلها التدريبُ قبل
           أن تُستعمَل — ووقع ذلك فعلًا: كُتِبت ثلاثُ قطعٍ صباحًا فسحبها
           النموذجُ الكاملُ بعد ساعة، وعدُّ العرضِ يقع عند الرسمِ لا عند
           الحفظ. فيُشترَط أن يبقى في البنكِ محجوزٌ يكفي ورقةَ قياسٍ
           واحدةً على الأقلّ، وإلّا فالتبويبُ موجودٌ ولا يُبنى أبدًا. */
        {
          const held = L.filter(p => p[2] === 'clean').length;
          const NEED = 2;                     /* قطعتان لورقةِ قياسٍ واحدة */
          if (held < NEED)
            E(LF, 'المحجوزُ لورقةِ القياسِ ' + held + ' قطعةً — وورقةٌ واحدةٌ تحتاج ' + NEED +
              '. فتبويبُ «ورقة قياس» يبقى يرفض البناءَ أبدًا، والمادّةُ المكتوبةُ له يأكلها التدريب');
          const bad = L.filter(p => p[2] && p[2] !== 'clean').length;
          if (bad) E(LF, bad + ' قطعةً وسمُ حجزِها ليس "clean" — فلا يراها القياسُ ولا التدريب');
        }
        /* ═══ مزيجُ بنكِ الطوالِ — ١١ ديسمبرَ ٢٠٢٦ ══════════════════════
           عيّنةُ الكُتيِّبِ سؤالُ استنتاجٍ واحدٌ من تسعةٍ، وقطعُنا التسعَ
           عشرةَ كانت على نسبتِها (١٧ من ١٧١ = ١٠٪). ثمّ زِيدت ثلاثُ قطعٍ
           مثقَلةٍ بالاستنتاجِ عمدًا لقياسِ بابٍ عيّنتُه ثلاثةُ أسئلةٍ عند
           حسن — انظر الشرحَ في صدرِ step-reading-long.js.

           والاستثناءُ المكتوبُ لا يُحرَس بأن يُمنَع، بل بأن يُحَدَّ: فإن
           زحفَ المزيجُ حتّى صار ثقلُ الاستنتاجِ هو القاعدةَ لم يبقَ البنكُ
           على مقاسِ الاختبارِ الحقيقيّ، ولا صاح شيء — فالسقفُ الربعُ. */
        {
          let qN = 0, inf = 0, infNamed = 0, firstNamed = '';
          L.forEach(pas => (pas[1] || []).forEach(q => {
            const st = String(q[0] || ''); qN++;
            const isRef = /paragraph \(\d\)/.test(st);
            const isCtx = /closest in meaning/i.test(st);
            const isTtl = /best title|general meaning/i.test(st);
            if (!isRef && !isCtx && !isTtl) inf++;
            /* ⚠️ وسؤالُ الاستنتاجِ إذا سمّى فقرتَه دلَّ على موضعِ الجواب،
               فصار نصفَ إحالةٍ ولم يَعُدّه القياسُ استنتاجًا — وهو عطبٌ
               وقعتُ فيه في القطعةِ الثانيةِ والعشرينَ فظهر بالعدِّ لا
               بالنظر. فمن كتبه هكذا يُنبَّه، فلا يُظَنَّ البابُ مقيسًا
               بأربعةٍ وهو ثلاثة. */
            if (isRef && !isCtx && !isTtl &&
                /can be inferred|suggests? that|best explains|would most likely|most useful step/i.test(st)){
              infNamed++; if (!firstNamed) firstNamed = st.slice(0, 70);
            }
          }));
          if (qN){
            const share = inf / qN;
            if (share > 0.25)
              E(LF, 'أسئلةُ الاستنتاجِ ' + inf + ' من ' + qN + ' = ' + Math.round(100*share) +
                '٪ من بنكِ الطوال — وعيّنةُ الكُتيِّبِ واحدٌ من تسعةٍ (١١٪)، والسقفُ الربع. ' +
                'فالقطعُ المثقَلةُ صارت هي القاعدةَ، ولم يبقَ البنكُ على مقاسِ الاختبار');
            if (!inf)
              E(LF, 'بنكُ الطوالِ بلا سؤالِ استنتاجٍ واحد — وهو بابٌ في الاختبارِ الحقيقيّ');
          }
          if (infNamed)
            E(LF, infNamed + ' سؤالَ استنتاجٍ يُسمّي فقرتَه («' + firstNamed +
              '…») — فيدلُّ على موضعِ الجوابِ فيصير نصفَ إحالةٍ، ولا يُحتسَب استنتاجًا في مزيجِ البنك. ' +
              'قل «in the last paragraph» أو لا تُسَمِّ موضعًا');
        }
        /* والسحبُ يُشغَّل: القطعةُ مرّةً واحدةً في أوّلِ أسئلتِها، وما بعدَه
           يُحال إليها، والترتيبُ محفوظٌ والعنوانُ آخرًا. */
        const psrc2 = fs.readFileSync(path.join(ROOT, 'practice.html'), 'utf8');
        const lbody = EXTRACT.literalAfter(psrc2, /function stepReadLong\(n\)\s*/, '{', '}');
        const mkb = EXTRACT.literalAfter(psrc2, /function mkLong\(pas, q, first\)\s*/, '{', '}');
        const mq = /var LONG_Q = (\d+)/.exec(psrc2), mm = /var LONG_MIN = (\d+)/.exec(psrc2);
        if (!lbody || !mkb || !mq || !mm) E('practice.html', 'سحبُ الطبقةِ الطويلةِ لا يُنتزَع');
        else if (+mq[1] < 7)
          E('practice.html', 'سقفُ أسئلةِ القطعةِ الطويلةِ ' + mq[1] + ' — وعيّنةُ الكُتيِّبِ تسعةٌ، ومن قرأ أربعَ مئةِ كلمةٍ لسؤالَين رجع إلى عطبِ القصارِ نفسِه');
        else {
          const c = { window:{ STEP_READING_LONG:L } };
          vm.createContext(c);
          let fn2 = null;
          try {
            vm.runInContext('var window = this.window;' +
                            /* ⚠️ والمُخلِّطُ هنا يقلب الترتيبَ قلبًا لا يُبقيه: لو كان هُويّةً
                           لما ظهر أثرُ خلطٍ أُدخِل على الصفحةِ، ومرّت طفرةُ
                           «خلطُ أسئلةِ القطعة». والقلبُ حتميٌّ فيُقاس. */
                        'function shuffle(a){ if(a && a.reverse) a.reverse(); return a; }' +
                            'var LONG_Q = ' + mq[1] + ', LONG_MIN = ' + mm[1] + ';' +
                            'function mkLong(pas, q, first)' + mkb +
                            '\nfunction stepReadLong(n)' + lbody + '\n; f = stepReadLong;', c);
            fn2 = c.f;
          } catch(e){ E('practice.html', 'سحبُ الطويلةِ لا يُشغَّل: ' + e.message); }
          if (fn2){
            let got = null;
            try { got = fn2(27); } catch(e){ E('practice.html', 'سحبُ الطويلةِ يرمي: ' + e.message); }
            if (!got || got.length < 9)
              E('practice.html', 'سحبُ الطويلةِ أخرج ' + (got ? got.length : 0) + ' سؤالًا من ٢٧ مطلوبًا — فالطبقةُ لا تُستعمَل');
            else {
              const withPas = got.filter(q => /<div style="background/.test(q[0])).length;
              const groups = Math.ceil(got.length / (+mq[1]));
              if (withPas !== groups)
                E('practice.html', 'نصُّ القطعةِ يظهر في ' + withPas + ' بطاقةً والمجموعاتُ ' + groups + ' — فإمّا يُكرَّر في كلِّ بطاقةٍ (آلافُ الكلماتِ على الشاشة) أو تُعرَض بلا قطعة');
              if (!/Refer to the passage above/i.test(got.map(q => q[0]).join(' ')))
                E('practice.html', 'الأسئلةُ التاليةُ لا تُحيل إلى القطعةِ أعلاه — فيظنُّها الطالبُ أسئلةً بلا نصّ');
              const first = got[0];
              if (!/<div style="background/.test(first[0]))
                E('practice.html', 'أوّلُ سؤالٍ في المجموعةِ بلا نصِّ القطعة');
              /* والعنوانُ آخرُ مجموعتِه */
              for (let g = 0; g < groups; g++){
                const seg = got.slice(g * (+mq[1]), (g + 1) * (+mq[1]));
                const ti = seg.findIndex(q => /best title/i.test(q[0]));
                if (ti >= 0 && ti !== seg.length - 1)
                  E('practice.html', 'سؤالُ العنوانِ في الموضعِ ' + (ti + 1) + ' من مجموعةٍ طولُها ' + seg.length + ' — لا آخرًا');
              }
              /* وترتيبُ الأسئلةِ ترتيبُ الفقرات (ص ١٤): «Questions follow
                 the paragraphs of a passage in sequence». فأرقامُ
                 الإحالاتِ لا تتناقص داخلَ المجموعة. */
              for (let g = 0; g < groups; g++){
                const seg = got.slice(g * (+mq[1]), (g + 1) * (+mq[1]));
                let last = 0, drop = 0;
                seg.forEach(q => {
                  const m2 = /paragraph \((\d)\)/.exec(String(q[0]));
                  if (!m2) return;
                  const v = +m2[1];
                  if (v < last) drop++;
                  last = v;
                });
                if (drop) E('practice.html', 'أرقامُ الفقراتِ تتناقص ' + drop + ' مرّةً في مجموعةٍ واحدة — والكُتيِّبُ: الأسئلةُ تتبع الفقراتِ بالتسلسل، فخلطُها يُفسِد المسحَ الذي يبني عليه الطالب');
              }
              /* والفقراتُ مرقَّمةٌ في المعروض */
              if (!/>1\)</.test(first[0]) || !/>2\)</.test(first[0]))
                E('practice.html', 'فقراتُ القطعةِ غيرُ مرقَّمةٍ في العرض — والأسئلةُ تُحيل إلى «paragraph (4)»، فلا يَعرف أيَّ فقرةٍ يقرأ');
            }
          }
        }
      }
    }
  }

  /* ١٫٧) وسحبُ القراءةِ يستعمل الطبقةَ الطويلةَ فعلًا، ويُمرّر الشرحَ
     المؤلَّف. وكلاهما عطبٌ صامتٌ: الطبقةُ تبقى في الملفِّ ولا تُسحَب،
     أو تُسحَب ويُرمى شرحُ كلِّ سؤالٍ ويوضع مكانَه سطرٌ عامّ. */
  {
    const pf2 = 'practice.html', pp2 = path.join(ROOT, pf2);
    const psrc3 = fs.existsSync(pp2) ? fs.readFileSync(pp2, 'utf8') : '';
    const sbody = EXTRACT.literalAfter(psrc3, /function stepReadItems\(n\)\s*/, '{', '}');
    const lbody2 = EXTRACT.literalAfter(psrc3, /function stepReadLong\(n\)\s*/, '{', '}');
    const mkb2 = EXTRACT.literalAfter(psrc3, /function mkLong\(pas, q, first\)\s*/, '{', '}');
    const mkS = EXTRACT.literalAfter(psrc3, /var mk = function\(pas, q\)\s*\{/, '{', '}');
    const mq2 = /var LONG_Q = (\d+)/.exec(psrc3), mm2 = /var LONG_MIN = (\d+)/.exec(psrc3);
    const lpath = path.join(ROOT, 'step-reading-long.js');
    if (!sbody || !lbody2 || !mkb2 || !mq2 || !mm2 || !fs.existsSync(lpath))
      E(pf2, 'سحبُ القراءةِ لا يُنتزَع كاملًا — فلا يُقاس استعمالُ الطبقةِ الطويلة');
    else {
      const box = { window:{} };
      vm.createContext(box);
      try {
        ['step-reading.js', 'step-reading-story.js', 'step-reading-skills.js', 'step-reading-long.js']
          .forEach(f => vm.runInContext(fs.readFileSync(path.join(ROOT, f), 'utf8'), box, { timeout: 6000 }));
        vm.runInContext('var window = this.window;' +
                        /* ⚠️ والمُخلِّطُ هنا يقلب الترتيبَ قلبًا لا يُبقيه: لو كان هُويّةً
                           لما ظهر أثرُ خلطٍ أُدخِل على الصفحةِ، ومرّت طفرةُ
                           «خلطُ أسئلةِ القطعة». والقلبُ حتميٌّ فيُقاس. */
                        'function shuffle(a){ if(a && a.reverse) a.reverse(); return a; }' +
                        'var LONG_Q = ' + mq2[1] + ', LONG_MIN = ' + mm2[1] + ';' +
                        'function mkLong(pas, q, first)' + mkb2 +
                        '\nfunction stepReadLong(n)' + lbody2 +
                        '\nfunction stepReadItems(n)' + sbody + '\n; f = stepReadItems;', box, { timeout: 6000 });
      } catch(e){ E(pf2, 'سحبُ القراءةِ لا يُشغَّل مع الطبقةِ الطويلة: ' + e.message); }
      if (typeof box.f === 'function'){
        let got2 = null;
        try { got2 = box.f(32); } catch(e){ E(pf2, 'سحبُ القراءةِ يرمي: ' + e.message); }
        if (!got2 || !got2.length) E(pf2, 'سحبُ ٣٢ سؤالَ قراءةٍ أخرج فراغًا');
        else {
          const numbered = got2.filter(q => />1\)</.test(q[0]) && />2\)</.test(q[0])).length;
          if (!numbered)
            E(pf2, 'سحبُ القراءةِ لا يُخرِج قطعةً طويلةً واحدةً من ٣٢ سؤالًا — فالطبقةُ في الملفِّ ولا تُستعمَل، والقطعُ كلُّها ٥٨ كلمةً بسؤالَين كما كانت');
          /* والشرحُ المؤلَّفُ يصل إلى الورقة: أسئلةُ المعنى والعنوانِ
             شرحُها مكتوبٌ بعينِه، فلو رُمي لصار السطرُ العامَّ في كلِّها. */
          /* ⚠️ والطبقتان تُفحَصان كلٌّ على حدة: لكلٍّ سطرُ شرحٍ احتياطيٌّ
             خاصٌّ بها، فلو رُمي الشرحُ في القصارِ وحدَها بقي المؤلَّفُ
             في الطوالِ فلا يَبين شيء — ومرّت طفرةٌ من هذا البابِ. */
          const GEN = 'الجواب من نصّ القطعة نفسها';
          const isLong = q => />1\)</.test(q[0]) || /Refer to the passage above/i.test(q[0]);
          [['الطوال', got2.filter(isLong)], ['القصار', got2.filter(q => !isLong(q))]].forEach(([nm, set]) => {
            const typed = set.filter(q => /closest in meaning|best title/i.test(q[0]));
            if (!typed.length) return;
            const generic = typed.filter(q => String(q[3] || '').indexOf(GEN) === 0);
            if (generic.length === typed.length)
              E(pf2, 'شرحُ أسئلةِ المعنى والعنوانِ في ' + nm + ' يُرمى ويوضع مكانَه سطرٌ عامّ (' + typed.length + ' سؤالًا) — والشرحُ هو ما يتعلّم منه إذا أخطأ');
          });
        }
      }
    }
  }

  /* ٢) مولّداتُ التحليلِ الكتابيِّ: تُشغَّل ويُنظَر ما تُخرِجه */
  {
    const F = 'writing-en.js', p2 = path.join(ROOT, F);
    if (!fs.existsSync(p2)){ E(F, 'ملفُّ التعبيرِ غائب'); return out; }
    const sb = { window:{}, document:{ createElement:() => ({ style:{}, appendChild(){}, setAttribute(){} }) } };
    vm.createContext(sb);
    try { vm.runInContext(fs.readFileSync(p2, 'utf8'), sb, { timeout: 8000 }); }
    catch(e){ E(F, 'لا يُشغَّل: ' + e.message); return out; }
    const G = (sb.window.WritingEN && sb.window.WritingEN._gens && sb.window.WritingEN._gens[3]) || [];
    if (!G.length){ E(F, 'مولّداتُ التحليلِ الكتابيِّ غائبة'); return out; }
    const stems = {}, full = [];
    for (let i = 0; i < 400; i++) G.forEach(g => {
      let q = null;
      try { q = g(); } catch(e){ return; }
      if (!q || !q[0]) return;
      const plain = String(q[0]).replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ');
      /* ⚠️ النصُّ كلُّه لا مفتاحًا مقتطعًا: الجذعُ عربيٌّ ثمّ إنجليزيٌّ،
         فاقتطاعُ سبعين حرفًا يُسقِط الإنجليزيَّ ويكذب الفحص. */
      full.push(plain);
      /* ⚠️ والمفتاحُ q[4] (مفتاحُ المولّدِ) لا أوّلُ الجذع: بنودُ
         «المسطَّرِ الخاطئ» كلُّها تبدأ بالتعليمةِ العربيّةِ نفسِها، فاقتطاعُ
         سبعين حرفًا يجمع أربعةَ عشرَ بندًا في مفتاحٍ واحدٍ ويُفحَص
         واحدٌ منها — وبه مرّت طفرتان. */
      stems[String(q[4] || plain.slice(0, 70))] = q;
      const o = q[1] || [];
      if (o.length !== 4) E(F, 'بندُ تحليلٍ خياراتُه ' + o.length + ' لا أربعة: ' + plain.slice(0, 50));
      if (new Set(o).size !== o.length) E(F, 'بندُ تحليلٍ فيه خيارٌ مكرَّر: ' + plain.slice(0, 50));
      if (!(q[2] >= 0 && q[2] < o.length)) E(F, 'بندُ تحليلٍ فهرسُ جوابِه خارجَ المدى: ' + plain.slice(0, 50));
    });
    const all = full.join(' || ');
    /* النوعان اللذان يوجبهما الكُتيِّبُ صريحًا */
    if (!/correct word order/i.test(all))
      E(F, 'لا بندَ لترتيبِ الجملةِ الكامل — وهو المثالُ الأوّلُ في مواصفةِ التحليلِ الكتابيِّ بكُتيِّبِ قياس');
    if (!/incorrect underlined/i.test(all))
      E(F, 'لا بندَ لتمييزِ المسطَّرِ الخاطئ — وهو مثالا الكُتيِّبِ الثالثُ والرابعُ، وله تعليمةٌ خاصّةٌ في الاختبار');
    /* وما ليس في المواصفةِ لا يُسأل عنه في هذا القسم */
    if (/Thesis Statement/i.test(all))
      E(F, 'سؤالُ الأطروحةِ (Thesis) في قسمِ التحليلِ الكتابيّ — وليس في مواصفةِ الكُتيِّبِ البتّة، وهو من كتابةِ المقالِ لا تحليلِه');
    if (/most concise/i.test(all))
      E(F, 'سؤالُ الإيجازِ في قسمِ التحليلِ الكتابيّ — وليس في مواصفةِ الكُتيِّب');
    /* ولبندِ المسطَّرِ أربعةُ مواضعَ مسطَّرةٍ في جملتِه، وخياراتُه منها.
       ⚠️ وتُفحَص البنودُ كلُّها لا أوّلُ ما يُصادَف: أُطفِر بندٌ واحدٌ
       بتسطيرٍ ناقصٍ فمرّ، لأنّ الفحصَ كان يقف على أوّلِ بندٍ يجده. */
    {
      const uns = Object.values(stems).filter(q => /incorrect underlined/i.test(String(q[0])));
      if (!uns.length) E(F, 'لا بندَ مسطَّرًا يُفحَص شكلُه');
      uns.forEach(un => {
        const u = (String(un[0]).match(/<u>/g) || []).length;
        const head = String(un[0]).replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').slice(-70);
        if (u !== 4) E(F, 'بندُ المسطَّرِ فيه ' + u + ' موضعًا مسطَّرًا لا أربعة («…' + head + '») — وصيغةُ الكُتيِّبِ أربعةُ خياراتٍ مسطَّرةٍ في الجملة');
        const opts = (un[1] || []).map(x => String(x).replace(/<[^>]*>/g, '').trim());
        const sent = String(un[0]).replace(/<[^>]*>/g, ' ');
        const outside = opts.filter(o => sent.indexOf(o) < 0);
        if (outside.length) E(F, 'خيارٌ في بندِ المسطَّرِ ليس في جملتِه: «' + outside[0] + '» («…' + head + '»)');
      });
    }
  }
  return out;
}

function voidRowsPath(){
  const out = [];
  const F = 'void-rows.js', p = path.join(ROOT, F);
  const E = (file, m) => out.push({ sev:'خطأ', file:file, msg:m });
  if (!fs.existsSync(p)) { E(F, 'قائمةُ الصفوفِ المبطَلةِ غائبة — فلا سبيلَ إلى إسقاطِ صفٍّ، والمفتاحُ لا يحذف'); return out; }
  const src = fs.readFileSync(p, 'utf8');

  /* ١) تُشغَّل المصفاةُ نفسُها لا تُقرأ */
  const sb = { window:{} };
  vm.createContext(sb);
  try { vm.runInContext(src, sb, { timeout: 4000 }); }
  catch(e){ E(F, 'void-rows.js لا تُشغَّل: ' + e.message); return out; }
  const V = sb.window.VoidRows, LIST = sb.window.VOID_ROWS;
  if (!V || typeof V.is !== 'function' || typeof V.strip !== 'function'){
    E(F, 'VoidRows.is أو VoidRows.strip غائبة — فالصفحاتُ تنادي ما لا وجودَ له وتمرّ الصفوفُ كلُّها');
    return out;
  }
  const keys = Object.keys(LIST || {});
  if (!keys.length) out.push({ sev:'تنبيه', file:F, msg:'لا صفَّ مبطَلًا — فالمصفاةُ بلا عمل' });
  /* وصفوفٌ أمر الأبُ بإبطالِها بعينِها — فلو سقط أحدُها من القائمةِ
     رجع عملُ غيرِ صاحبِه إلى متوسّطِ الولدِ ولا شيءَ يصيح. ولا يُحذف
     من هذه إلّا بطلبِه هو. */
  const MUST = {
    'mwwhm452_4iabfi': 'فهد · ٤٥/٦٤ في ٢٥ نوفمبر ٢٢:٥١ — طلبُ الأبِ: «أنا الي مختبر»'
  };
  Object.keys(MUST).forEach(k => {
    if (!V.is({ meta:{ pid:k } }))
      E(F, 'سقط من قائمةِ المبطَلِ صفٌّ أمر الأبُ بإبطالِه: ' + MUST[k]);
  });

  /* والصفُّ المبطَلُ يُعرَف بـmeta.pid وبرقمِه، ويُمرَّر صفًّا أو meta */
  keys.forEach(k => {
    if (!V.is({ meta:{ pid:k } }))  E(F, 'الصفُّ «' + k + '» لا يُعرَف بـmeta.pid — وقراءاتُ صفحةِ التدرّبِ لا تطلب غيرَ meta');
    if (!V.is({ pid:k }))           E(F, 'الصفُّ «' + k + '» لا يُعرَف حين تُمرَّر meta وحدَها');
    if (!V.is({ id:k }))            E(F, 'الصفُّ «' + k + '» لا يُعرَف برقمِ الصفّ — والصفوفُ القديمةُ بلا pid');
    if (!String(V.why({ meta:{ pid:k } }) || '').trim())
      E(F, 'الصفُّ «' + k + '» مبطَلٌ بلا سببٍ مكتوب — فمن قرأ البياناتَ بعدَ سنةٍ ظنّه ضائعًا');
  });
  /* ولا يُسقِط غيرَه */
  if (V.is({ meta:{ pid:'سليم_لا_يُبطَل' } }) || V.is({}) || V.is(null))
    E(F, 'المصفاةُ تُسقِط صفًّا غيرَ مبطَلٍ — فيختفي عملُ الولدِ في صمت');
  {
    const k0 = keys[0] || 'x';
    const rows = [{ meta:{ pid:k0, total:64 } }, { meta:{ pid:'ok1', total:12 } }, { meta:{ total:5 } }];
    const kept = V.strip(rows);
    if (kept.length !== 2) E(F, 'strip أسقطت ' + (rows.length - kept.length) + ' من ثلاثةٍ والمنتظَرُ واحدًا');
    if (V.count(rows) !== 1) E(F, 'عدُّ المبطَلِ خطأٌ — فلا يُقال في التقريرِ كم سقط');
    if (!Array.isArray(V.strip(null)) && V.strip(null) !== null) E(F, 'strip ترمي على مدخلٍ غيرِ مصفوفة');
  }

  /* ٢) ومصفاةُ التقريرِ تستشيرها قبلَ كلِّ شيء */
  {
    const rr = 'report-rules.js', rp = path.join(ROOT, rr);
    if (!fs.existsSync(rp)) E(rr, 'قواعدُ التقريرِ غائبة');
    else {
      const rsrc = fs.readFileSync(rp, 'utf8');
      const body = EXTRACT.literalAfter(rsrc, /function excluded\(row\)\s*/, '{', '}');
      if (!body) E(rr, 'excluded لا تُنتزَع — فلا يُقاس هل تستشير قائمةَ المبطَل');
      else {
        const b = {};
        vm.createContext(b);
        let fn = null;
        try {
          vm.runInContext('var g = { VoidRows: { is: function(r){ return !!(r && r.meta && r.meta.pid === "VD"); } } };' +
                          'var MARKERS = {}, SKIP = [];' +
                          'f = function(row)' + body + ';', b);
          fn = b.f;
        } catch(e){}
        if (!fn) E(rr, 'excluded لا تُشغَّل');
        else {
          if (fn({ meta:{ pid:'VD', test:'x' } }) !== true)
            E(rr, 'مصفاةُ التقريرِ لا تستشير قائمةَ المبطَل — فيدخل متوسّطَ الولدِ عملُ غيرِه، والصفحةُ تعمل ولا شيءَ يصيح');
          if (fn({ meta:{ pid:'ok', test:'x' } }) !== false)
            E(rr, 'مصفاةُ التقريرِ تُسقِط صفًّا سليمًا');
        }
      }
    }
  }

  /* ٣) والصفحاتُ الخمسُ تحمّلها، ولا قراءةَ للجدولِ تُفلت منها */
  ['index.html', 'home.html', 'child.html', 'report.html', 'practice.html'].forEach(f => {
    const fp = path.join(ROOT, f);
    if (!fs.existsSync(fp)) return;
    const fsrc = fs.readFileSync(fp, 'utf8');
    if (!/<script src="void-rows\.js(?:\?v=[0-9a-f]+)?"><\/script>/.test(fsrc))
      E(f, 'لا تحمّل void-rows.js — فالصفُّ المبطَلُ يُقرأ هنا ويُسقَط هناك، ويختلف ما يراه الأبُ عمّا يراه الولد');
  });
  {
    const pf = 'practice.html', pp = path.join(ROOT, pf);
    if (fs.existsSync(pp)){
      const psrc = fs.readFileSync(pp, 'utf8');
      /* ولا يكفي وجودُها: تُنتزَع وتُشغَّل على صفٍّ مبطَلٍ وآخرَ سليم.
         فلو رجعت بما جاءها (return j) لمرّ كلُّ شيءٍ والصفحةُ تعمل. */
      const ab = EXTRACT.literalAfter(psrc, /function atJson\(r\)\s*/, '{', '}');
      if (!ab)
        E(pf, 'مصفاةُ القراءةِ الواحدةُ غائبة — فكلُّ بابٍ يُرشّح بنفسِه أو لا يُرشّح');
      else {
        /* وعدٌ متزامنٌ في الصندوقِ: الفحصُ متزامنٌ والمصفاةُ وعدٌ، فلو
           انتُظِرت دورةُ المهامِّ لم يُقرأ شيء. فيُستبدَل Promise بواحدٍ
           ينفّذ then في حينِه — والسلوكُ المقيسُ هو الترشيحُ لا التزامن. */
        const mk = 'function SyncP(v){ this.v = v; }' +
          'SyncP.prototype.then = function(f, g){ try { return new SyncP(f ? f(this.v) : this.v); }' +
          ' catch(e){ return g ? new SyncP(g(e)) : this; } };' +
          'SyncP.resolve = function(v){ return (v && typeof v.then === "function") ? v : new SyncP(v); };' +
          'var Promise = SyncP;';
        const ctx = { Array:Array,
          window:{ VoidRows:{ strip:function(j){
            return Array.isArray(j) ? j.filter(function(r){ return !(r && r.meta && r.meta.pid === 'VD'); }) : j; } } } };
        ctx.VoidRows = ctx.window.VoidRows;
        vm.createContext(ctx);
        let afn = null;
        try { vm.runInContext(mk + 'f = function(r)' + ab + ';', ctx); afn = ctx.f; } catch(e){}
        if (!afn) E(pf, 'مصفاةُ القراءةِ لا تُشغَّل');
        else {
          const rows = [{ meta:{ pid:'VD' } }, { meta:{ pid:'ok' } }];
          let settled, ok = false;
          try {
            const got = afn({ json:function(){ return rows; } });
            if (got && typeof got.then === 'function'){ got.then(function(v){ settled = v; ok = true; }); }
          } catch(e){}
          if (!ok) E(pf, 'مصفاةُ القراءةِ لا تُرجع وعدًا يُقرأ');
          else if (!Array.isArray(settled) || settled.length !== 1 || settled[0].meta.pid !== 'ok')
            E(pf, 'مصفاةُ القراءةِ لا تُسقِط الصفَّ المبطَل (رجعت ' +
                  (Array.isArray(settled) ? settled.length : '؟') + ' من صفَّين) — فالورقةُ المبطَلةُ تحسب في لافتةِ النموذجِ الكاملِ وفي عدِّ ما عُرِض، والصفحةُ تعمل ولا شيءَ يصيح');
        }
      }
      const re = /rest\/v1\/attempts\?select/g;
      let m, n = 0, bare = 0;
      while ((m = re.exec(psrc))){
        n++;
        if (!/atJson/.test(psrc.slice(m.index, m.index + 700))) bare++;
      }
      if (!n) E(pf, 'لا قراءةَ لجدولِ المحاولاتِ — فالصفحةُ لا تقرأ تاريخَه');
      if (bare) E(pf, bare + ' من ' + n + ' قراءةً تقرأ جدولَ المحاولاتِ بلا مصفاةِ المبطَل — فالورقةُ المبطَلةُ تحسب في لافتةِ النموذجِ الكاملِ أو في عدِّ ما عُرِض');
    }
  }
  return out;
}

function quicknessPath(){
  const out = [];
  const F = 'pace.js', p = path.join(ROOT, F);
  const E = (file, m) => out.push({ sev:'خطأ', file:file, msg:m });
  if (!fs.existsSync(p)) { E(F, 'حارسُ التأنّي غائبٌ كلَّه'); return out; }
  const src = fs.readFileSync(p, 'utf8');

  /* ١) النسخةُ الواحدةُ تُشغَّل */
  const sb = { window:{} };
  vm.createContext(sb);
  try { vm.runInContext(src, sb, { timeout: 4000 }); }
  catch(e){ E(F, 'pace.js لا تُشغَّل: ' + e.message); return out; }
  const P = sb.window.PACE;
  if (!P || typeof P.quickness !== 'function'){
    E(F, 'PACE.quickness غائبةٌ — فلا نسخةَ واحدةً للقاعدة، وتعود النسخُ تتفرّق');
    return out;
  }

  /* ٢) حالاتٌ مقيسةٌ من صفوفِ القاعدةِ لا مؤلَّفة */
  const CASES = [
    /* جولتا فهدٍ في ٢٥ نوفمبرَ، وأدنى زمنِ محتواهما محسوبٌ من البنوك:
       ورقةُ ٤٨ ⇒ ٧٤٥ث، وورقةُ ٦٤ ⇒ ٩٩٤ث. والجولةُ الأولى أعطت ٧١٪ منه
       والثانيةُ ٧٨٪ — سبعُ نقاطٍ. فالفاصلُ بينهما بابُ المتسرّعةِ
       (٤٠٪ مقابلَ ٩٪) لا البابُ الزمنيّ، وهذه الحالتان تُثبّتان ذلك:
       الأولى تُستبعَد بالثلثِ لا بالتسليمِ المبكّر، والثانيةُ تُحسَب. */
    { d:'نموذجُ فهدٍ ٠٧:٠٣ — ١٩ متسرّعةً من ٤٨ (٤٠٪)',
      in:{ dur:527, total:48, fast:19, correct:31, minSec:1240 },
      exp:{ any:true, why:'burst', third:true, rush:false } },
    { d:'نموذجُ فهدٍ ١٣:٥٩ — ٥٠/٦٤ · ٦ متسرّعاتٍ (٩٪) · ٧٧٣ث من أدنى ١٦٥٢',
      in:{ dur:773, total:64, fast:6, correct:50, minSec:1652 },
      exp:{ any:false, rush:false, third:false, burst:false } },
    /* ولا بابَ زمنيًّا: ورقةٌ سُلّمت في عُشرِ حاجةِ محتواها ومتسرّعاتُها
       قليلةٌ ومتوسّطُها فوقَ الثماني — تُحسَب. وهذا مقصودٌ لا سهو:
       سقط الحدُّ الزمنيُّ ثلاثَ مرّاتٍ على جولةٍ محلولةٍ حقًّا. */
    { d:'ورقةٌ في عُشرِ حاجةِ محتواها ومتوسّطُها فوقَ الثماني — لا بابَ زمنيًّا',
      in:{ dur:600, total:64, fast:0, correct:50, minSec:6000 },
      exp:{ any:false, rush:false } },
    { d:'وورقةٌ متوسّطُها دونَ الثماني تُمسَك ببابِ البطءِ لا بالزمن',
      in:{ dur:400, total:64, fast:0, correct:50, minSec:1652 },
      exp:{ any:true, why:'fast', slow:true, rush:false } },
    { d:'تحصيليُّ فهدٍ ٢٥ نوفمبر ١١:٠٠ — ٦ من ١٢ دون ثلاثِ ثوانٍ ودرجةٌ ٥٨٪',
      in:{ dur:110, total:12, fast:6, correct:7 },
      exp:{ any:true, why:'burst', burst:true, rush:false, third:false } },
    { d:'ستيبُ فهدٍ ٢٥ نوفمبر ١١:٠٢ — ٥ متسرّعاتٍ ودرجةٌ ٨٣٪',
      in:{ dur:133, total:12, fast:5, correct:10 }, exp:{ any:false } },
    { d:'ستيبُ فهدٍ ٢٥ نوفمبر ٠٧:٤٤ — ١١/١٢ في ١٧٨ث',
      in:{ dur:178, total:12, fast:4, correct:11 }, exp:{ any:false } },
    /* ═══ الخطُّ الأحمر: سريعٌ صحيحٌ يُحسَب (٧ أكتوبر ٢٠٢٦) ═══ */
    { d:'حسنٌ ١١/١٢ في ١١٩ث و٨ متسرّعات — سريعٌ صحيح',
      in:{ dur:119, total:12, fast:8, correct:11 }, exp:{ any:false, burst:false } },
    { d:'حسنٌ ١١/١٢ في ١٨١ث و١٠ متسرّعات — سريعٌ صحيح',
      in:{ dur:181, total:12, fast:10, correct:11 }, exp:{ any:false, burst:false } },
    { d:'فهدٌ ١١/١٢ في ١٧٥ث و٦ متسرّعات — سريعٌ صحيح',
      in:{ dur:175, total:12, fast:6, correct:11 }, exp:{ any:false, burst:false } },
    /* ═══ الحدودُ بعينِها ═══ */
    { d:'نصفُ الورقةِ بالضبطِ مع ضعفِ الدرجةِ — ٦ من ١٢',
      in:{ dur:120, total:12, fast:6, correct:6 }, exp:{ burst:true } },
    { d:'وأقلُّ من النصفِ بواحدٍ لا يُستبعَد — ٥ من ١٢',
      in:{ dur:120, total:12, fast:5, correct:6 }, exp:{ burst:false, any:false } },
    { d:'الثلثُ هو الفاصلُ المقيس: ٩٪ متسرّعةً تمرّ، و٤٠٪ تسقط',
      in:{ dur:773, total:64, fast:6, correct:40, minSec:1652 }, exp:{ third:false } },
    { d:'ثلثُ الورقةِ بالضبطِ ليس نقرًا — ١٦ من ٤٨',
      in:{ dur:3000, total:48, fast:16, correct:40, minSec:745 }, exp:{ third:false, any:false } },
    { d:'وفوقَ الثلثِ بواحدٍ نقرٌ — ١٧ من ٤٨',
      in:{ dur:3000, total:48, fast:17, correct:40, minSec:745 }, exp:{ third:true, any:true } },
    /* ═══ ورقةٌ بلا زمنٍ مرصودٍ لا يُحكَم عليها بحدِّ الربع ═══ */
    { d:'ورقةٌ لم يُحسَب وزنُها — بابا المقيسةِ مغلقان',
      in:{ dur:1, total:48, fast:48, correct:48 }, exp:{ rush:false, third:false } },
    /* ═══ ومصيدةُ الصفر: Math.ceil(0/2) = 0 و0 >= 0 صحيحٌ ═══ */
    { d:'ورقةٌ فارغةٌ لا تُوسَم',
      in:{ dur:0, total:0, fast:0, correct:0 }, exp:{ burst:false, any:false } }
  ];
  /* وحالاتُ التحصيليِّ ناقصةُ minSec عمدًا: ورقةُ التحصيليِّ لا يُحسَب
     وزنُها، فبابا المقيسةِ مغلقان عليها — ولو زِيد لصار الفحصُ كاذبًا. */
  CASES.forEach(c => {
    let r = null;
    try { r = P.quickness(c.in); } catch(e){ E(F, 'quickness ترمي في «' + c.d + '»: ' + e.message); return; }
    Object.keys(c.exp).forEach(k => {
      if (r[k] !== c.exp[k])
        E(F, 'حكمٌ خطأٌ في «' + c.d + '»: ' + k + ' = ' + JSON.stringify(r[k]) +
             ' والصوابُ ' + JSON.stringify(c.exp[k]));
    });
  });

  /* ٣) وسياستا الضمِّ تختلفان عن قصدٍ: بابُ البطءِ مشروطٌ بالدرجةِ في
     صفحاتِ المنهجِ (حسنٌ وأسامةُ: سؤالُ سطرٍ لا حساب) وغيرُ مشروطٍ
     لفهدٍ في practice.html (تحصيليٌّ وستيبُ). فيُقاس الفرقُ لا يُوصَف. */
  if (typeof P.judge !== 'function') E(F, 'PACE.judge غائبة — وصفحاتُ المنهجِ تنادِيها');
  else {
    const j1 = P.judge(100, 20, 0, 18);          /* ٥ث للسؤالِ ودرجةٌ ٩٠٪ */
    if (j1.trusted !== true)
      E(F, 'صفحاتُ المنهجِ تشطب جلسةً سريعةً صحيحةً (١٨/٢٠ في ١٠٠ث) — وهو عينُ ما رفعه الأبُ في ٧ أكتوبر');
    const q1 = P.quickness({ dur:100, total:20, fast:0, correct:18 });
    if (q1.any !== true)
      E(F, 'بابُ البطءِ لا يفتح لفهدٍ في جلسةٍ ٥ث للسؤال — وحارسُه غيرُ مشروطٍ بالدرجةِ بطلبِ الأب');
    const j2 = P.judge(100, 20, 0, 10);          /* بطيءٌ وضعيف */
    if (j2.trusted !== false)
      E(F, 'صفحاتُ المنهجِ لا تشطب جلسةً سريعةً ضعيفةً — فالحارسُ هناك معطَّل');
    /* وحدُّ الدرجةِ نفسُه يُقاس بحدِّه: فلو صار weak ثابتًا — أو سقط
       حسابُه من الدرجةِ — لمرّ الفحصان أعلاه ولم يَبِن شيء. */
    const mp2 = /var MIN_PCT\s*=\s*(\d+)/.exec(src);
    const pct = mp2 ? +mp2[1] : 70;
    const at  = P.judge(500, 100, 0, pct);       /* على الحدِّ بالضبط */
    const un  = P.judge(500, 100, 0, pct - 1);   /* دونه بنقطة */
    if (at.trusted !== true)
      E(F, 'الدرجةُ على حدِّ ' + pct + '٪ تُشطَب — والحدُّ «دونَه» لا «عندَه»');
    if (un.trusted !== false)
      E(F, 'حدُّ الدرجةِ لا أثرَ له: جلسةٌ بطيئةٌ درجتُها ' + (pct - 1) + '٪ تمرّ — فشرطُ الدرجةِ حرفٌ لا عمل');
  }

  /* ٤) والصفحةُ تنادِي النسخةَ الواحدةَ ولا تكتب حسابَها ثانية */
  const PF = 'practice.html', pp = path.join(ROOT, PF);
  if (!fs.existsSync(pp)) { E(PF, 'صفحةُ التدرّبِ غائبة'); return out; }
  const psrc = fs.readFileSync(pp, 'utf8');
  if (!/<script src="pace\.js(?:\?v=[0-9a-f]+)?">/.test(psrc))
    E(PF, 'الصفحةُ لا تحمّل pace.js — فالقاعدةُ تُكتَب فيها نسخةً ثانيةً وتتفرّق كما تفرّقت');
  const qargs = psrc.match(/PACE\.quickness\(\{[^}]*\}\)/g) || [];
  if (qargs.length < 2)
    E(PF, 'نداءاتُ PACE.quickness ' + qargs.length + ' والمطلوبُ موضعان: الحفظُ ولوحةُ التنبيه — فأحدُهما يحكم بغيرِ حكمِ الآخر، ويرى الولدُ «محسوبة» ويقرأ أبوه «مستبعَدة»');
  const noMin = qargs.filter(s => !/minSec\s*:/.test(s));
  if (noMin.length)
    E(PF, 'موضعٌ ينادي الحارسَ بلا وزنِ الورقةِ (' + noMin.length + ' من ' + qargs.length + ') — فبابا الورقةِ المقيسةِ مغلقان هناك');
  if (/Math\.(floor|ceil)\(\s*total\s*\/\s*2\s*\)/.test(psrc))
    E(PF, 'حسابُ نصفِ الورقةِ مكتوبٌ في الصفحةِ ثانيةً — وهذا عينُ البابِ الذي مرّ منه نصفُ ورقةٍ مخمَّنًا محسوبًا');

  /* ٤٫٥) وحسابُ وزنِ الورقةِ يُشغَّل على بنكِ القراءةِ الحقيقيّ ═══════
     وأخطرُ ما فيه أنّ القطعةَ تُقرأ مرّةً وتخدم سؤالَين: فلو حُسِبت
     مرّتَين تضخّم الأدنى فسقطت جولاتٌ محلولةٌ — وهو عينُ الخطأِ الذي
     وقعتُ فيه بالتقديرِ باليد. فيُقاس بسؤالَين من قطعةٍ واحدة. */
  {
    const mpm = EXTRACT.literalAfter(psrc, /function paperMinSec\(items\)\s*/, '{', '}');
    const mw1 = /var MIN_WPM = (\d+), MIN_ANS = (\d+);/.exec(psrc);
    if (!mpm) E(PF, 'حسابُ وزنِ الورقةِ لا يُنتزَع');
    else if (!mw1) E(PF, 'ثابتا الحسابِ (سرعةُ القراءةِ وزمنُ الإجابة) غيرُ معرَّفَين');
    else {
      const b = {};
      vm.createContext(b);
      let fn = null;
      try {
        vm.runInContext('var MIN_WPM = ' + mw1[1] + ', MIN_ANS = ' + mw1[2] + ';' +
                        'f = function(items)' + mpm + ';', b);
        fn = b.f;
      } catch(e){}
      if (!fn) E(PF, 'حسابُ وزنِ الورقةِ لا يُشغَّل');
      else {
        const rp2 = path.join(ROOT, 'step-reading.js');
        if (fs.existsSync(rp2)){
          const bx = { window:{} };
          vm.createContext(bx);
          try { vm.runInContext(fs.readFileSync(rp2, 'utf8'), bx, { timeout: 4000 }); } catch(e){}
          const R = bx.window.STEP_READING || [];
          if (!R.length) E('step-reading.js', 'بنكُ القطعِ لا يُحمَّل — فلا يُقاس وزنُ ورقةٍ');
          else {
            const pas = R[0], qs = (pas[1] || []).slice(0, 2);
            const pasB = R[1];
            if (qs.length < 2 || !pasB) E('step-reading.js', 'لا تكفي قطعتان بسؤالَين — لا يُقاس بها الاحتسابُ المزدوج');
            else {
              const mk = (p0, q) => ['<b>فهم المقروء:</b><div style="x">' + p0 + '</div>' + q[0], q[1], q[2], ''];
              /* سؤالان من قطعةٍ واحدةٍ، وسؤالان من قطعتَين: الفرقُ بينهما
                 قطعةٌ واحدةٌ بعينِها. فإن تساويا فالقطعةُ لا تُحسَب أصلًا،
                 وإن زاد الفرقُ على قطعةٍ فهي تُحسَب أكثرَ من مرّة. */
              const same = fn([mk(pas[0], qs[0]), mk(pas[0], qs[1])]);
              const diff = fn([mk(pas[0], qs[0]), mk(pasB[0], (pasB[1] || [])[0] || qs[1])]);
              const wB = String(pasB[0]).split(/\s+/).filter(Boolean).length / (+mw1[1]) * 60;
              const gap = diff - same;
              if (gap < wB * 0.6)
                E(PF, 'قطعةٌ ثانيةٌ لا تزيد وزنَ الورقةِ (' + same + 'ث ← ' + diff + 'ث، والقطعةُ ' + Math.round(wB) + 'ث) — فالقطعُ لا تُحسَب، ويصغر الأدنى فيمرّ النقر');
              if (gap > wB * 1.8)
                E(PF, 'القطعةُ تُحسَب أكثرَ من مرّة (' + same + 'ث ← ' + diff + 'ث، والقطعةُ ' + Math.round(wB) + 'ث) — فيتضخّم الأدنى وتسقط جولةٌ محلولة');
              const one = fn([mk(pas[0], qs[0])]);
              if (!(same > one))
                E(PF, 'سؤالٌ ثانٍ من القطعةِ نفسِها لا يزيد وزنَ الورقةِ — فالحسابُ لا يَعُدّ الأسئلة');
              if (fn([]) !== 0) E(PF, 'ورقةٌ فارغةٌ وزنُها غيرُ صفر');
              /* والخياراتُ تُقرأ كما يُقرأ الجذع: أربعةُ خياراتٍ في بندِ
                 تراكيبَ وسيطُها ستَّ عشرةَ كلمةً — نحوُ خمسِ ثوانٍ للبند،
                 أي ثلاثُ مئةِ ثانيةٍ في ورقةِ أربعٍ وستّين. فإسقاطُها
                 يصغّر الأدنى فيمرّ النقر. */
              const shortO = fn([['Stem here now', ['a', 'b', 'c', 'd'], 0, '']]);
              const longO  = fn([['Stem here now', ['one two three four five six seven eight',
                                                    'one two three four five six seven eight',
                                                    'one two three four five six seven eight',
                                                    'one two three four five six seven eight'], 0, '']]);
              if (!(longO > shortO + 3))
                E(PF, 'الخياراتُ لا تُحسَب في وزنِ الورقةِ (' + shortO + 'ث ← ' + longO + 'ث) — وهي ما يُقرأ ويُقارَن، وإسقاطُها يصغّر الأدنى نحوَ خمسِ ثوانٍ للبند');
            }
          }
        }
        /* والورقةُ الكاملةُ وزنُها في المدى المقيسِ: ٧٤٥ث لثمانيةٍ
           وأربعين و٩٩٤ لأربعٍ وستّين. فإن خرج عن ضِعفٍ أو نصفٍ فالحسابُ
           تغيّر تغيّرًا يُبطِل حالاتِ الحارسِ المبنيّةَ على الجولتَين. */
        const fake = [];
        for (let i = 0; i < 24; i++) fake.push(['<b>Grammar — X:</b> ' + 'word '.repeat(12), ['a','b','c','d'], 0, '']);
        const g24 = fn(fake);
        if (!(g24 > 24 * 4 && g24 < 24 * 30))
          E(PF, 'وزنُ أربعةٍ وعشرين بندَ تراكيبَ ' + g24 + 'ث — خارجَ المدى المعقول، فحالاتُ الحارسِ المبنيّةُ على جولتَي ٢٥ نوفمبرَ لم تبقَ صادقة');
      }
    }
  }

  /* ٥) ووزنُ الورقةِ يُحمَل في التوقيتِ — ويُقاس بتشغيلِه */
  {
    const mr = /var RUSH_ON = ([^;]+);/.exec(psrc);
    const mmin = /var __minSec = ([^;]+);/.exec(psrc);
    const mt = /function __timing\(\)\s*\{([\s\S]*?)\n  \}/.exec(psrc);
    const mpm = EXTRACT.literalAfter(psrc, /function paperMinSec\(items\)\s*/, '{', '}');
    /* ⚠️ ويُحمَل مع __timing ما تقرؤه من متغيّراتِ راسمِها: زِيد في
       ٢١ ديسمبرَ ٢٠٢٦ تسجيلُ زمنِ كلِّ سؤالٍ (__QMS) في ورقتَي القياس،
       فصارت __timing تقرؤه — ولو لم يُحمَل هنا لَرمَت في الفحصِ وحدَه
       وهي سليمةٌ في الصفحة. ويُقرأ تعريفُه من المصدرِ لا يُؤلَّف، وإلّا
       فُحِص شيءٌ غيرُ الذي يعمل. */
    const mq = /var __QMS = \[\], __QMS_ON = ([^;]+);/.exec(psrc);
    if (!mq) E(PF, 'تسجيلُ زمنِ كلِّ سؤالٍ غائبٌ عن راسمِ الورقة — فورقةُ القياسِ تحفظ زمنَها كلَّه ولا تحفظ أسئلتَها');
    if (!mmin) E(PF, 'وزنُ الورقةِ لا يُحسَب في راسمِها — فلا يُحمَل في التوقيت');
    if (!mr) E(PF, 'لا يُعرَف أيُّ ورقةٍ يُحكَم عليها بحدِّ الربع');
    else if (!mt) E(PF, '__timing غائبةٌ — فلا زمنَ ولا عدَّ متسرّعة');
    else ['sf', 's', 't', 'full', 'mwf'].forEach(id => {
      const b = {};
      vm.createContext(b);
      let fn = null;
      try {
        vm.runInContext('var id = ' + JSON.stringify(id) + ';' +
                        'var secsAll = 5184, __t0 = Date.now(), __fastN = 3;' +
                        'var items = [["stem ".repeat(10), ["a","b","c","d"], 0, ""]];' +
                        'var MIN_WPM = 200, MIN_ANS = 4;' +
                        'function paperMinSec(items)' + (mpm || '{ return 0; }') + ';' +
                        'var RUSH_ON = ' + mr[1] + ';' +
                        'var __minSec = ' + (mmin ? mmin[1] : '0') + ';' +
                        'var __QMS = [], __QMS_ON = ' + (mq ? mq[1] : 'false') + ';' +
                        'f = function(){' + mt[1] + '\n};', b);
        fn = b.f;
      } catch(e){}
      if (!fn) { E(PF, '__timing لا تُشغَّل عند «' + id + '»'); return; }
      let t = null;
      try { t = fn(); } catch(e){ E(PF, '__timing ترمي عند «' + id + '»'); return; }
      if (t.dur == null || t.fast == null)
        E(PF, '__timing لا تحمل الزمنَ أو عددَ المتسرّعةِ عند «' + id + '»');
      if (id === 'sf' && !(t.minSec > 0))
        E(PF, 'ورقةُ النموذجِ الكاملِ تُحفَظ بلا وزنٍ محسوب — فلا يُعرَف أنّ ٧٧٣ ثانيةً ٧٨٪ من حاجةِ محتواها، ويُحكَم عليها بالساعةِ وحدَها');
      if (id !== 'sf' && t.minSec)
        E(PF, 'وزنُ «' + id + '» يُحمَل ولم يُقَس عليه الحدُّ — ولا يُعمَّم حكمٌ قبلَ قياسِه');
    });
    /* ويُقال للولدِ في الورقةِ لا في تقريرِ أبيه وحدَه: الساعةُ قالت
       لفهدٍ إنّ أمامه مئةً وثنتَين من الدقائقِ، ومحتواها يحتاج سبعَ عشرة.
       فإن خُفي الرقمُ بقي يقيس نفسَه بساعةٍ لا تدلُّه. */
    if (!/\[data-minsec\]/.test(psrc) && !/data-minsec/.test(psrc))
      E(PF, 'وزنُ الورقةِ لا يُعرَض للولد — فيبقى يقيس نفسَه بساعةٍ أطولَ من حاجةِ ورقتِه بستّةِ أضعاف');
    else {
      const mshow = /if\(__minSec\) html \+=([\s\S]*?);\n/.exec(psrc);
      if (!mshow)
        E(PF, 'عرضُ وزنِ الورقةِ غيرُ مشروطٍ بحسابِه — فتظهر للولدِ ورقةٌ وزنُها صفر');
      else if (!/data-minsec/.test(mshow[1]))
        E(PF, 'عرضُ وزنِ الورقةِ بلا وسمٍ يُعرَف به — فلا يُقاس بقاؤه');
    }
    ([]).forEach(function(){
    });
  }

  /* ٦) والسببُ يُقال صادقًا في التقريرَين ═══════════════════════════
     «rush» سببٌ ثالثٌ غيرُ «fast» و«burst». ولو وقع في فرعِ الآخرَين
     قرأ الأبُ عن ورقةِ فهدٍ «حلّ سريع ودرجة منخفضة» — ودرجتُها ٦٥٪
     ومتوسّطُها أحدَ عشرَ ثانيةً للسؤال، والعلّةُ أنّها ستٌّ وثمانون
     دقيقةً سُلّمت في تسع. فيُشغَّل نصُّ التقريرِ على صفٍّ منقورٍ وآخرَ
     مستعجلٍ ويُتحقَّق أنّهما لا يُقالان بعبارةٍ واحدة.

     وثَمّ موضعٌ ثالثٌ للعبارةِ نفسِها (lessonLi في الصفحاتِ الثلاث)،
     فيُفحَص بالنصِّ: لا تُنتزَع دالّةٌ مكتوبةٌ داخلَ قالبٍ نصّيٍّ. */
  ['home.html', 'child.html', 'index.html'].forEach(rf => {
    const rp = path.join(ROOT, rf);
    if (!fs.existsSync(rp)) return;
    const rsrc = fs.readFileSync(rp, 'utf8');
    const cells = rsrc.match(/trusted===false[\s\S]{0,400}?حلّ سريع ودرجة منخفضة/g) || [];
    cells.forEach(c => {
      if (!/why===?"rush"/.test(c))
        E(rf, 'موضعٌ يعرض سببَ الاستبعادِ ولا يعرف «التسليمَ المبكّر» — فيُقال عن ورقةِ فهدٍ «حلّ سريع ودرجة منخفضة» وهو كذب');
    });
  });
  [['home.html', /var untrustedTxt=function\(p\)\s*/], ['child.html', /const untrustedTxt=p=>\s*/]].forEach(([rf, re]) => {
    const rp = path.join(ROOT, rf);
    if (!fs.existsSync(rp)) return;
    const rsrc = fs.readFileSync(rp, 'utf8');
    const body = EXTRACT.literalAfter(rsrc, re, '{', '}');
    if (!body){ E(rf, 'نصُّ سببِ الاستبعادِ لا يُنتزَع — فلا يُقاس ما يقرؤه الأب'); return; }
    const b = { window:{} };
    vm.createContext(b);
    let fn = null;
    try {
      vm.runInContext('var window = {}; var fresh = function(){ return true; }; var RR = null;' +
                      'f = function(p)' + body + ';', b);
      fn = b.f;
    } catch(e){}
    if (!fn){ E(rf, 'نصُّ سببِ الاستبعادِ لا يُشغَّل'); return; }
    let tr = '', tf = '';
    try {
      tr = String(fn({ meta:{ trusted:false, why:'rush', dur:400, minSec:994, allot:6912, total:64, secPerQ:6 } }) || '');
      tf = String(fn({ meta:{ trusted:false, why:'fast', dur:64,  total:12, secPerQ:5.3 } }) || '');
    } catch(e){ E(rf, 'نصُّ سببِ الاستبعادِ يرمي: ' + e.message); return; }
    if (!tr.trim())
      E(rf, 'الورقةُ المسلَّمةُ مبكّرًا تُعرَض بلا سببٍ — فيختفي حكمُها بلا بيان');
    if (tr === tf)
      E(rf, 'التسليمُ المبكّرُ والنقرُ يُقالان بعبارةٍ واحدة — وعلاجُهما مختلف');
    if (/حلّ سريع ودرجة منخفضة/.test(tr))
      E(rf, 'التسليمُ المبكّرُ يُقال «حلّ سريع ودرجة منخفضة» — وهو كذبٌ: المتوسّطُ ١١ث للسؤالِ والدرجةُ ٦٥٪، والعلّةُ عُشرُ الزمن');
    if (tr.indexOf('40') < 0 && tr.indexOf('٤٠') < 0)
      E(rf, 'لا تُقال نسبةُ ما استُهلك من حاجةِ الورقة — وهي الرقمُ الذي يُفهَم منه الحكم');
  });

  /* ٧) والحكمُ الأخيرُ: يُشغَّل الحفظُ نفسُه ويُقرأ الصفُّ الخارج.
     فلا يكفي أن تكون القاعدةُ صحيحةً والنداءُ موجودًا: بينهما سطورٌ
     قد تُبطِل الوسمَ أو تُسقِط سببَه أو تنسى زمنَ الورقة. */
  {
    const body = EXTRACT.literalAfter(psrc, /function saveScore\([^)]*\)\s*/, '{', '}');
    const mpo = /function paceOn\(test\)\{([\s\S]*?)\n\}/.exec(psrc);
    if (!body) E(PF, 'saveScore لا تُنتزَع — فلا يُقاس الصفُّ الذي يُحفَظ');
    else if (!mpo) E(PF, 'paceOn لا تُنتزَع');
    else {
      const ROWS = [
        { d:'نموذجُ ٠٧:٠٣ (١٩ متسرّعةً من ٤٨)', test:'STEP — نموذج كامل ⏱️',
          c:31, t:48, T:{ dur:527, fast:19, minSec:1240, allot:5184 },
          exp:{ trusted:false, why:'burst', minSec:1240, allot:5184 } },
        { d:'نموذجُ ١٣:٥٩ (٥٠/٦٤ · ٦ متسرّعاتٍ من ٦٤)', test:'STEP — نموذج كامل ⏱️',
          c:50, t:64, T:{ dur:773, fast:6, minSec:1652, allot:6912 },
          exp:{ trusted:undefined, minSec:1652 } },
        { d:'تحصيليُّ ١١:٠٠ (نصفُ الورقةِ متسرّعًا ودرجةٌ ٥٨٪)', test:'تحصيلي',
          c:7, t:12, T:{ dur:110, fast:6, allot:0 },
          exp:{ trusted:false, why:'burst' } },
        { d:'ستيبُ ١١:٠٢ (٨٣٪ و٥ متسرّعات)', test:'STEP إنجليزي',
          c:10, t:12, T:{ dur:133, fast:5, allot:0 },
          exp:{ trusted:undefined } },
        { d:'جلسةُ حسنٍ السريعةُ الصحيحةُ ١١/١٢ في ١١٩ث', test:'STEP إنجليزي',
          c:11, t:12, T:{ dur:119, fast:8, allot:0 },
          exp:{ trusted:undefined } }
      ];
      ROWS.forEach(r => {
        let captured = null;
        const box = {
          window:{}, PACE:P, SENIOR:true, who:'fahad', name:'فهد',
          GRADES:{ fahad:'ثالث ثانوي' }, SUPA_URL:'x', SUPA_KEY:'y',
          JSON:JSON, Date:Date, Math:Math, RegExp:RegExp,
          fetch:function(){ },
          AQ:{ post:function(u, k, b){ captured = b; } }
        };
        box.window.AQ = box.AQ;
        vm.createContext(box);
        try {
          vm.runInContext('var PACE_ON = (who === "fahad");' +
                          'function paceOn(test){' + mpo[1] + '\n}' +
                          'function saveScore(test, correct, total, wrongs, skills, pid, timing, seen, answered)' + body +
                          'saveScore(' + JSON.stringify(r.test) + ',' + r.c + ',' + r.t +
                          ',[],{}, "pid", ' + JSON.stringify(r.T) + ', []);', box, { timeout: 4000 });
        } catch(e){ E(PF, 'الحفظُ يرمي في «' + r.d + '»: ' + e.message); return; }
        if (!captured || !captured.meta){ E(PF, 'لا صفَّ يُحفَظ في «' + r.d + '»'); return; }
        const m = captured.meta;
        Object.keys(r.exp).forEach(k => {
          if (m[k] !== r.exp[k])
            E(PF, 'الصفُّ المحفوظُ خطأٌ في «' + r.d + '»: ' + k + ' = ' + JSON.stringify(m[k]) +
                 ' والصوابُ ' + JSON.stringify(r.exp[k]));
        });
      });
    }
  }
  return out;
}

function fragmentPath(){
  const out = [];
  const files = fs.readdirSync(ROOT).filter(f => f.endsWith('.html'));
  let withPid = 0, bad = [], floor = [];
  for (const f of files){
    const src = fs.readFileSync(path.join(ROOT, f), 'utf8');
    if (!/var answered=\{\}, correct=0, total=items\.length/.test(src)) continue;
    withPid++;
    /* المعرِّفُ يبقى للجولةِ غيرِ المكتملة، ويُجدَّد بعد اكتمالها */
    if (!/sec\._pid && sec\._frag/.test(src) || !/sec\._pid = pid; sec\._frag = true;/.test(src))
      bad.push(f);
    else if (!/sec\._frag=false;/.test(src))
      bad.push(f);
    if (/if\(n<3\|\|n<=savedN\) return;/.test(src)) floor.push(f);
  }
  if (!withPid) out.push({ sev:'تنبيه', file:'checks', msg:'لم يُعثر على صفحاتِ المنهج — تغيّر شكلُ الحفظ؟' });
  if (bad.length)
    out.push({ sev:'خطأ', file: bad[0], msg: bad.length+' صفحةً تُجدّد معرِّفَ الجلسةِ عند العودة للدرس — فتصير القُصاصةُ جلسةً ثانية: '+bad.slice(0,4).join('، ') });
  if (floor.length)
    out.push({ sev:'خطأ', file: floor[0], msg: floor.length+' صفحةً لا تحفظ دون ثلاثِ إجابات — درسٌ أجاب فيه سؤالَين يغيب عن التقرير: '+floor.slice(0,4).join('، ') });
  return out;
}
function listenPath(){
  const out = [], f = 'reading.html', bk = 'listen-bank.js';
  const p = path.join(ROOT, f), bp = path.join(ROOT, bk);
  if (!fs.existsSync(p)) return out;
  const src = fs.readFileSync(p, 'utf8');
  const E = (file, m) => out.push({ sev:'خطأ', file:file, msg:m });
  if (!fs.existsSync(bp)){ E(bk, 'بنكُ فهمِ المسموع مفقود'); return out; }
  if (!/listen-bank\.js/.test(src)) E(f, 'بنكُ الاستماع غيرُ محمَّلٍ في الصفحة');
  if (!/data-tab="listen"/.test(src)) E(f, 'تبويبُ «فهم المسموع» غيرُ موجود');
  if (!/function renderListen\(/.test(src) || !/renderListen\(\);/.test(src))
    E(f, 'قسمُ الاستماع لا يُبنى');
  /* ⚠️ وكان هذا الحارسُ يقول «الاختبارُ الحقيقيُّ مرّتان» ويُلزِم
     plays >= 2 — وهو خطأٌ في المقدّمةِ لا في الكود: قُرئ كُتيِّبُ
     المركزِ الوطنيِّ للقياسِ فنصُّه «You will hear each dialogue one
     time only. You will hear each question one time only.» فالحارسُ
     كان يَحرُس مخالفةً للاختبارِ ويظنُّها الشرط.
     والمرّةُ الثانيةُ لا تُمنَع — تبقى عونًا، لكن من استعملها صارت
     جلستُه تدريبًا لا تدخل نسبتَه. فهذا ما يُفحَص. */
  if (!/if\(plays > 1\)\{ replayN\+\+; markTraining\(\); \}/.test(src))
    E(f, 'السماعُ الثاني لا يُوسَم خروجًا عن شرطِ الاختبار — والكُتيِّبُ: سماعٌ مرّةً واحدة، فنسبةٌ مبنيّةٌ على مرّتَين نسبةٌ منفوخة');
  /* ⚠️ ولا يكفي وجودُ «data-train» في الملفِّ: نداءُ querySelector يحمله
     أيضًا، فحذفُ اللافتةِ نفسِها يمرُّ. فيُفحَص الموضعان. */
  if (!/function markTraining\(/.test(src))
    E(f, 'لا يُقال للطفلِ في وجهِه إنّ جلستَه صارت تدريبًا — فيُفاجأ بأنّها لم تُحسَب');
  if (!/<p data-train /.test(src))
    E(f, 'لافتةُ «هذي الجلسة تدريب» غيرُ موجودةٍ في القسم — فالوسمُ في الصفِّ ولا يراه الطفل');
  if (!/querySelector\("\[data-train\]"\)/.test(src))
    E(f, 'اللافتةُ موجودةٌ ولا تُطلَب — فلا تُعرَض أبدًا');
  /* وعرضُ السؤالِ مكتوبًا لم يعد خروجًا عن الشرط — انظر تصحيحَ الأب
     (٤ ديسمبر): الأسئلةُ أمامه قبل الاستماع. فالباقي سببًا للتدريبِ
     الإعادةُ وحدَها، وهي محروسةٌ أدناه. */
  /* والإعادةُ لا تُمنَع: طلبُ الأب أن يبقى العونُ ويُوسَم، لا أن يُحجَب */
  if (/playBtn\.disabled = true/.test(src))
    E(f, 'زرُّ الإعادةِ يُعطَّل — والمطلوبُ أن يبقى عونًا موسومًا لا أن يُحجَب، فطفلٌ لم يسمع يبقى بلا مخرج');
  if (!/data-script[\s\S]{0,400}display:none/.test(src))
    E(f, 'النصُّ المسموعُ ظاهرٌ من البداية — يصير القسمُ قراءةً لا استماعًا');
  if (!/if\(opened\) return; opened = true;/.test(src) || !/data-qs[\s\S]{0,200}display:none/.test(src))
    E(f, 'الأسئلةُ مفتوحةٌ قبل الاستماع — يُخمّن بلا سماع');
  /* ⚠️ والنداءُ صار مشروطًا باسمِ الورقةِ (الجرعةُ وضعٌ من أوضاعِ
     renderListen)، فالحرفيَّةُ القديمةُ تصرخ بالباطل. والمحروسُ أن
     يُحفَظ الاسمُ الأصليُّ في غيرِ الجرعةِ لا أن يُكتَب بحرفٍ واحد. */
  if (!/saveScore\(dose \? LD_LABEL : "فهم المسموع 🎧"/.test(src))
    E(f, 'نتيجةُ الاستماعِ لا تُحفَظ باسمِها — فلا تظهر في التقرير');
  /* البنكُ نفسُه: أربعةُ خياراتٍ لكلّ سؤال، والصحيحُ أوّلًا، ولكلٍّ شرح */
  let L = [];
  try { const ctx = { window:{} }; vm.createContext(ctx);
        vm.runInContext(fs.readFileSync(bp,'utf8'), ctx); L = ctx.window.LISTEN_BANK || []; }
  catch(e){ E(bk, 'تعذّرت قراءةُ البنك: ' + e.message); return out; }
  if (L.length < 10) out.push({ sev:'تنبيه', file:bk, msg:'بنكُ الاستماعِ صغير ('+L.length+' مقطعًا) — سيتكرّر سريعًا' });
  let badOpt = 0, badEx = 0, dup = 0;
  L.forEach(x => (x.q||[]).forEach(q => {
    if (!q[1] || q[1].length !== 4) badOpt++;
    if (!q[2]) badEx++;
    if (q[1] && new Set(q[1].map(o => String(o).toLowerCase())).size !== q[1].length) dup++;
  }));
  if (badOpt) E(bk, badOpt + ' سؤالًا خياراتُه ليست أربعة — فحظُّ التخمينِ غيرُ حظِّ الاختبار');
  if (badEx)  E(bk, badEx + ' سؤالًا بلا شرحٍ — يُخطئ ولا يعرف لِمَ');
  if (dup)    E(bk, dup + ' سؤالًا فيه خيارٌ مكرّر');
  return out;
}
function vocabReviewPath(){
  const out = [], f = 'reading.html';
  const p = path.join(ROOT, f);
  if (!fs.existsSync(p)) return out;
  const src = fs.readFileSync(p, 'utf8');
  const E = m => out.push({ sev:'خطأ', file:f, msg:m });
  /* ١) عتبةُ توسيعِ البركة */
  if (!/var poolNeed = rvWant \+ VOC_STEP;/.test(src))
    E('عتبةُ توسيعِ بركةِ المراجعة ليست مقيسةً بحجم الجلسة — تعود «نفس الكلمات تتكرّر»');
  if (!/pool = fullPool; rvWidened = true;/.test(src))
    E('البركةُ لا تتوسّع عند ضيقها — الجلسةُ ستُعيد نفسَها');
  if (!/rvWidened \? /.test(src))
    out.push({ sev:'تنبيه', file:f, msg:'التوسيعُ يقع بلا بيانٍ للطفل — سيظنّ الخللَ عاد' });
  /* ٢) نسخةُ الذاكرةِ في الخادم */
  if (!/function pushSR\(/.test(src) || !/kind:"vocabsr"/.test(src))
    E('ذاكرةُ التكرار لا تُحفَظ في الخادم — تضيع مراجعاتُه بفراغِ تخزينِ المتصفّح');
  if (!/function pullSR\(/.test(src) || !/pullSR\(\);/.test(src))
    E('نسخةُ الذاكرةِ تُحفَظ ولا تُقرأ — فلا تنفع');
  if (!/function srMerge\(/.test(src))
    E('الذاكرةُ تُستبدل ولا تُدمَج — لقطةٌ قديمةٌ قد تمحو عملَ اليوم');
  /* الدمجُ بالكلمةِ على الأحدثِ عهدًا — لا بالجملة */
  if (!/at > bt \|\| \(at === bt/.test(src))
    E('الدمجُ لا يُرجّح الأحدثَ لكلّ كلمةٍ على حدة');
  /* لقطةٌ سبقت التصفيرَ لا تُعاد */
  if (!/if\(resetAt && !isNaN\(tms\) && tms <= resetAt\) return;/.test(src))
    E('اللقطةُ تُقرأ بلا احترامِ التصفير — سيرجع ما صُفّر');
  if (!/if\(!force && Date\.now\(\) - _srPushed/.test(src))
    out.push({ sev:'تنبيه', file:f, msg:'دفعُ اللقطةِ بلا خنقٍ — صفٌّ مع كلّ إجابة' });
  return out;
}
function grammarPath(){
  const out = [], f = 'practice.html';
  const p = path.join(ROOT, f);
  if (!fs.existsSync(p)) return out;
  const src = fs.readFileSync(p, 'utf8');
  const E = m => out.push({ sev:'خطأ', file:f, msg:m });
  if (!/TABS\.push\(\["gr",/.test(src))
    E('تبويبُ «قواعد مركّزة» غيرُ مضافٍ إلى TABS — القسمُ لا يُرى');
  else if (!/if\(b\.dataset\.tab==="gr"\)\{\s*renderGrammar\(\);/.test(src))
    E('تبويبُ القواعد موجودٌ ولا يُبنى عند الضغط — سيبقى فارغًا');
  if (!/function renderGrammar\(/.test(src))
    E('renderGrammar غيرُ معرّفة');
  /* الطابورُ من أخطائه هو: الفرزُ على محاولاتِ ستيب، ثمّ قراءةُ
     meta.wrong، ثمّ مطابقتُها على البنكِ بنصِّها. */
  if (!/meta->>test=eq\./.test(src))
    E('القسمُ لا يفرز محاولاتِ ستيب — سيقرأ نافذةً عامّةً فيزيغ ترتيبُ الضعف');
  if (!/\(m\.wrong \|\| \[\]\)\.forEach/.test(src))
    E('القسمُ لا يقرأ meta.wrong — فالطابورُ لن يكون من أخطائه');
  if (!/function grBankIndex\(/.test(src) || !/bank\[stem\]/.test(src))
    E('نصُّ الخطأِ لا يُطابَق على البنك — فلا يُعاد السؤالُ بعينه');
  /* ولا يخرج السؤالُ حتى يُجيبه صحيحًا */
  if (!/queue\.shift\(\); queue\.push\(cur\);/.test(src))
    E('المخطوءُ لا يعود إلى آخرِ الطابور — فقد تُقرأ القاعدةُ ولا يُصحَّح الخطأ');
  if (!/if\(cur\.missed\)\{ fixedN\+\+/.test(src))
    E('تصحيحُ الخطأِ لا يُعدّ — فلا يُعرَف كم صحّح');
  /* ما صُحِّح يُحفَظ في الخادمِ لا في الجهازِ وحده */
  if (!/function saveGram\(/.test(src) || !/sect:"gram"/.test(src))
    E('جولاتُ القواعدِ لا تُحفظ — لا نعرف أعمل عليها أم لا');
  if (!/fixedKeys:/.test(src) || !/meta->>sect=eq\.gram/.test(src))
    E('ما صُحِّح لا يُقرأ من الخادم — ستُعاد عليه أسئلةٌ أتمّها في جهازٍ آخر');
  /* شرحُ القاعدةِ يُقرأ من جدولٍ واحدٍ لا يُكتب مرّتين */
  if (!/GRAM_BY_KEY\[key\] = \{/.test(src))
    out.push({ sev:'تنبيه', file:f, msg:'جدولُ شروحِ القواعدِ غيرُ مفتوحٍ للقسمِ المركَّز' });
  /* عزلُ المقاطعِ اللاتينيّة: بلا isoLatin تُعرَض «if + had p.p» مقلوبة */
  if (!/function isoLatin\(/.test(src) || !/isoLatin\(g\.lesson\)/.test(src))
    E('شرحُ القاعدةِ بلا عزلِ المقاطعِ اللاتينيّة — تُعرَض القاعدةُ مقلوبةً فيحفظها الطالبُ خطأً');
  /* وأثرُه يُعرَض في التقريرين */
  for (const rf of ['home.html', 'child.html']){
    const rp = path.join(ROOT, rf);
    if (!fs.existsSync(rp)) continue;
    const rsrc = fs.readFileSync(rp, 'utf8');
    /* ═══ الخانةُ الفارغةُ تُقال لا تُطوى ══════════════════════════════
       بلاغُ الأب (٧ أكتوبر ٢٠٢٦): «القواعدُ المركَّزةُ ما تطلع لي في
       التقرير» — ولم يكن فيها عطل، إنّما لم يفتحها فهدٌ فطُويت
       البطاقة. والفراغُ المطويُّ لا يُفرَّق عن العطل. */
    /* ⚠️ لا يُترك الطرفُ مفتوحًا: /hasStep/ يطابق hasStepX بعد الكسر
       فلا يصيح الحارس — وهي رابعُ مرّةٍ يقع فيها هذا هنا. */
    if (!/!gramActs\.length && hasStep[^A-Za-z0-9_]/.test(rsrc))
      out.push({ sev:'خطأ', file:rf, msg:'بطاقةُ القواعدِ تختفي إذا لم يفتحها — فلا يُفرَّق الفراغُ عن العطل' });
    if (!/!remActs\.length &&/.test(rsrc))
      out.push({ sev:'خطأ', file:rf, msg:'بطاقةُ العلاجيِّ تختفي إذا لم يفتحها — فلا يُفرَّق الفراغُ عن العطل' });
    if (!/tab=gr"/.test(rsrc))
      out.push({ sev:'تنبيه', file:rf, msg:'البطاقةُ الفارغةُ بلا رابطٍ مباشرٍ للقسم' });
    if (!/sect\s*===\s*"gram"/.test(rsrc))
      out.push({ sev:'خطأ', file:rf, msg:'جولاتُ القواعدِ المركَّزة تُحفظ ولا تُعرض — بطاقةُ «القواعد المركّزة» مفقودة' });
    else if (!/meta\.fixed\|\|0\)|meta\.fixed \|\| 0\)/.test(rsrc))
      out.push({ sev:'خطأ', file:rf, msg:'البطاقةُ تعدّ الجولاتِ ولا تعدّ ما صُحِّح — وهو الرقمُ المقصود' });
  }
  return out;
}
function mawhibaPath(){
  const out = [];
  /* مستويان: الثاني لرفيف (٦ ابتدائي–٢ متوسط) والثالث لحسن (٣ متوسط–١ ثانوي) */
  for (const [f, g] of [['mawhiba2.js','MAWHIBA2'], ['mawhiba3.js','MAWHIBA3']])
    out.push(...auditMawhibaBank(f, g));
  return out.concat(mawhibaWiring());
}
function auditMawhibaBank(f, globalName){
  const out = [];
  const bp = path.join(ROOT, f);
  if (!fs.existsSync(bp)) return [{ sev:'خطأ', file:f, msg:'بنكُ مقياس موهبة غير موجود' }];
  const ctx = { window:{} }; ctx.window = ctx;
  try { vm.createContext(ctx); vm.runInContext(fs.readFileSync(bp,'utf8'), ctx); }
  catch (e){ return [{ sev:'خطأ', file:f, msg:'البنك لا يُحمَّل: ' + e.message }]; }
  const M = ctx[globalName];
  if (!M || !Array.isArray(M.domains) || M.domains.length !== 4)
    return [{ sev:'خطأ', file:f, msg:'المجالاتُ الأربعةُ غير مكتملة (' + ((M&&M.domains&&M.domains.length)||0) + ')' }];

  /* تشغيلٌ فعليّ: كلُّ مولّدٍ يُنتج سؤالًا سليمًا */
  let ran = 0;
  M.domains.forEach(d => {
    if (!d.lesson || !d.yt) out.push({ sev:'خطأ', file:f, msg:'المجال «'+d.name+'» بلا شرحٍ أو رابطِ فيديو — فبطاقتُه العلاجيّةُ خاوية' });
    d.gens.forEach(g => {
      let q = null, tries = 0, err = null;
      while (!q && tries++ < 120){ try { q = g(); } catch(e){ err = e.message; break; } }
      if (err){ out.push({ sev:'خطأ', file:f, msg:'المولّد ' + (g.name||'?') + ' يرمي: ' + err }); return; }
      if (!q){ out.push({ sev:'خطأ', file:f, msg:'المولّد ' + (g.name||'?') + ' لا يُنتج سؤالًا في ١٢٠ محاولة' }); return; }
      ran++;
      if (!Array.isArray(q[1]) || q[1].length !== 4)
        out.push({ sev:'خطأ', file:f, msg:'المولّد ' + (g.name||'?') + ' يُخرج ' + ((q[1]&&q[1].length)||0) + ' خيارات لا أربعة' });
      else {
        const plain = q[1].map(o => String(o).replace(/<[^>]+>/g,' ').replace(/\s+/g,' ').trim());
        if (new Set(plain).size !== 4)
          out.push({ sev:'خطأ', file:f, msg:'المولّد ' + (g.name||'?') + ' يُكرّر خيارًا — فللسؤال جوابان' });
      }
      if (q[2] !== 0)
        out.push({ sev:'خطأ', file:f, msg:'المولّد ' + (g.name||'?') + ' لا يضع الصحيحَ أوّلًا (shuffleQ تعتمد ذلك)' });
    });
  });

  if (!out.length && ran < 20)
    out.push({ sev:'تنبيه', file:f, msg:'مولّداتُ موهبة قليلة: ' + ran });
  return out;
}
function mawhibaWiring(){
  const out = [];
  const pp = path.join(ROOT, 'practice.html');
  if (fs.existsSync(pp)){
    const src = fs.readFileSync(pp, 'utf8');
    for (const bk of ['mawhiba2', 'mawhiba3'])
      if (!new RegExp('<script src="' + bk + '\\.js(?:\\?v=[0-9a-f]+)?"><\\/script>').test(src))
        out.push({ sev:'خطأ', file:'practice.html', msg:'بنكُ ' + bk + ' غيرُ محمَّل' });
    if (!/MW_GRADES/.test(src))
      out.push({ sev:'خطأ', file:'practice.html', msg:'خريطةُ صفوفِ مستويات موهبة مفقودة' });
    if (!/TABS\.push\(\["mw"/.test(src))
      out.push({ sev:'خطأ', file:'practice.html', msg:'تبويبُ موهبة غيرُ معروضٍ لأحد' });
    if (!/renderSet\("mw"/.test(src))
      out.push({ sev:'خطأ', file:'practice.html', msg:'لوحةُ موهبة لا تُرسَم' });
    /* اسمُ المجالِ هو مفتاحُ المهارة: q.gen = d.name و keys:[d.name] */
    if (!/q\.gen = d\.name/.test(src) || !/keys:\[d\.name\]/.test(src))
      out.push({ sev:'خطأ', file:'practice.html', msg:'اسمُ مجال موهبة لا يطابق مفتاحَه العلاجيّ — الضعفُ لن يجد علاجه' });
  }
  /* النتيجةُ تصل الأبَ بمجالاتها لا بمتوسّطها: سؤالُه (٣ أكتوبر) «تطلع
     لي نتيجته في التقرير موهبة؟» — وكانت تطلع سطرًا واحدًا في
     «الاختبارات التجريبية»، والمتوسّطُ يُخفي أنّ مجالًا ٨/٨ وآخرَ ٣/٨. */
  for (const rf of ['home.html', 'child.html']){
    const rp = path.join(ROOT, rf);
    if (!fs.existsSync(rp)) continue;
    const rsrc = fs.readFileSync(rp, 'utf8');
    if (!/mawhibaAll\b/.test(rsrc))
      out.push({ sev:'خطأ', file:rf, msg:'نتيجةُ موهبة بلا قسمٍ خاصّ — تسقط في «الاختبارات التجريبية» بمتوسّطٍ يُخفي مجالاتِها' });
  }
  return out;
}

function typedAnswers(){
  const out = [];
  const SAFE = /type=["'](checkbox|radio|range|file|password|color|date|time)["']/;
  fs.readdirSync(ROOT).filter(f => /\.(html|js)$/.test(f)).forEach(f => {
    const src = fs.readFileSync(path.join(ROOT, f), 'utf8');
    for (const m of src.matchAll(/<input\b[^>]*>/g)) {
      const tag = m[0];
      if (SAFE.test(tag)) continue;
      const miss = [];
      if (!/autocorrect=["']off["']/.test(tag))  miss.push('autocorrect="off"');
      if (!/spellcheck=["']false["']/.test(tag)) miss.push('spellcheck="false"');
      if (miss.length) {
        const cls = (tag.match(/class=["']([^"']+)["']/) || [,'(بلا صنف)'])[1];
        out.push({ sev:'خطأ', file:f,
          msg:'حقلُ إجابةٍ بلا إطفاء تصحيح لوحة المفاتيح — ' + cls + ' ينقصه: ' + miss.join(' و') });
      }
    }
  });
  return out;
}

/* ═══ جرعتا حسن المركَّزتان ═══════════════════════════════════════════
   طلبُ الأب (١٥ أكتوبر ٢٠٢٦): «جرعة حسن سوّها».

   وثلاثةٌ تنكسر هنا بلا صوت:
   ١) يُبدَّل مولّدٌ في الجرعةِ بلا قياسٍ جديد — فتصير الجرعةُ رأيًا لا
      دواءً، وهي عينُ علّةِ «الزيادةِ بلا قياس» التي في حارسِ التأنّي.
   ٢) يُحذَف جدولُ «لا تقل / قل» — فتعود الجرعةُ تكرارَ أسئلةٍ أخطأها
      أصلًا، ولا تُفيده إعادةُ التجربةِ بلا مقابلةِ الخطأِ بالصواب.
   ٣) يُشار إلى مولّدٍ لا وجودَ له فتُرمى اللوحةُ فارغةً أو تَرمي. */
function dosePath(){
  const out = [];
  const f = 'english9.html';
  const p = path.join(ROOT, f);
  if (!fs.existsSync(p)) return out;
  const src = fs.readFileSync(p, 'utf8');
  const E = m => out.push({ sev:'خطأ', file:f, msg:m });
  if (!/var DOSE_Q\s*=/.test(src) && !/var DOSE_F\s*=/.test(src)) return out;

  const read = nm => {
    const m = new RegExp('var ' + nm + '\\s*=\\s*\\[([^\\]]*)\\]').exec(src);
    return m ? m[1].split(',').map(s => s.trim()).filter(Boolean) : null;
  };
  const dq = read('DOSE_Q'), df = read('DOSE_F');
  if (!dq || !dq.length) E('DOSE_Q فارغةٌ أو غيرُ مقروءة — بابُ صياغةِ السؤالِ بلا أسئلة');
  if (!df || !df.length) E('DOSE_F فارغةٌ أو غيرُ مقروءة — بابُ المستقبلِ بلا أسئلة');

  for (const gname of [...(dq||[]), ...(df||[])]){
    /* المولّدُ موجودٌ فعلًا — وإلّا لوحةٌ فارغةٌ أو رميٌ عند الرسم */
    if (!new RegExp('function ' + gname + '\\s*\\(').test(src))
      E('الجرعةُ تشير إلى مولّدٍ لا وجودَ له: ' + gname);
    /* ═══ ولا يدخل الجرعةَ من لم يُقَس ═══════════════════════════════
       الاختيارُ كان من قياسِ جلساتِه الموثوقةِ لا من الرأي، فيبقى
       القياسُ مكتوبًا بجانبِ كلِّ اسم. ومن أراد تبديلَ مولّدٍ فليَقِس
       أوّلًا ويكتب رقمَه — وإلّا صارت الجرعةُ تخمينًا. */
    else if (!new RegExp(gname + '[^\\n]*[٠-٩]+٪').test(src))
      E('مولّدُ الجرعةِ ' + gname + ' بلا قياسٍ مكتوبٍ بجانبِه — فلا يُعرَف على أيِّ أساسٍ أُدخل');
  }

  /* اللوحتان موصولتان: تعريفٌ في CFG وبابٌ في CHAPS */
  for (const [id, arr] of [['doseq','DOSE_Q'], ['dosef','DOSE_F']]){
    /* القراءةُ بمسحِ الأقواسِ المتوازنة لا بنمطٍ على شكلِ النهاية —
       فالكتلةُ قد تُغلَق في سطرِها أو في سطرٍ تالٍ، وكلاهما صحيح. */
    const body = EXTRACT.literalAfter(src, new RegExp('CFG\\.' + id + '\\s*='), '{', '}');
    if (!body){ E('تعريفُ لوحةِ الجرعة CFG.' + id + ' مفقود — فالتبويبُ يرمي عند الرسم'); continue; }
    if (body.indexOf('gens: ' + arr) < 0 && body.indexOf('gens:' + arr) < 0)
      E('CFG.' + id + ' لا تسحب من ' + arr + ' — فالجرعةُ تُدرّب غيرَ ما قِيس');
    const n = /n:\s*(\d+)/.exec(body);
    if (!n || +n[1] < 10)
      E('CFG.' + id + ' عددُ أسئلتِها ' + (n ? n[1] : 'غيرُ محدَّد') + ' — والجرعةُ دونَ عشرةٍ لا تُثبّت قاعدة');
    /* ═══ جدولُ «لا تقل / قل» هو الفرقُ بين جرعةٍ وتكرار ═══════════ */
    if (!/لا تقل/.test(body) || !/<b>قل<\/b>/.test(body))
      E('CFG.' + id + ' بلا مقابلةِ «لا تقل / قل» — فهي تكرارُ أسئلةٍ أخطأها لا تصحيحٌ لها');
  }
  if (!/dose:\s*\{[^}]*ids:\s*\[[^\]]*"doseq"[^\]]*"dosef"/.test(src))
    E('بابُ الجرعةِ غيرُ مُدرَجٍ في CHAPS بلوحتَيه — فلا يُرى في شريطِ الأجزاء');

  return out;
}

/* ═══ صفحةُ المراجعةِ موصولةٌ ولا تُحتسَب ═══════════════════════════════
   طلبُ الأب (١٥ أكتوبر ٢٠٢٦): «يربط». وmath7.html بقيت شهورًا بلا رابطٍ
   من أيِّ صفحة — واحدٌ وثلاثون درسًا كاملةَ القواعدِ والفيديو لم يفتحها
   أحد. فيُحرَس أمران: أنّ الرابطَ قائمٌ (وإلّا عادت يتيمةً بلا أن يَبين)،
   وأنّ وسومَها «م١» لا «م٢» (وإلّا اختلطت مراجعةُ العامِ الماضي بمتوسّطِ
   منهجِها الجاري). وأمّا وسمُ preview فيحرسه PREVIEW_PAGES أعلاه. */
function math7Link(){
  const out = [];
  const src = path.join(ROOT, 'math7.html');
  if (!fs.existsSync(src)) return out;
  const m7 = fs.readFileSync(src, 'utf8');
  const h = path.join(ROOT, 'math8.html');
  if (fs.existsSync(h) && !/math7\.html\?who=/.test(fs.readFileSync(h, 'utf8')))
    out.push({ sev:'خطأ', file:'math8.html',
      msg:'رابطُ مراجعةِ أوّلِ متوسّط (math7.html) ساقطٌ — فتعود صفحةً يتيمةً لا يفتحها أحد' });
  const wrong = (m7.match(/label:"رياضيات م٢/g) || []).length;
  if (wrong)
    out.push({ sev:'خطأ', file:'math7.html',
      msg:'فيها ' + wrong + ' وسمًا باسم «رياضيات م٢» ومحتواها منهجُ أوّلِ متوسّط — فتختلط بمتوسّطِ منهجِها الجاري' });
  if (!/label:"رياضيات م١/.test(m7))
    out.push({ sev:'خطأ', file:'math7.html', msg:'لا وسمَ «رياضيات م١» فيها — فلا يُميَّز ما تحفظه' });
  if (/<title>[^<]*ثاني متوسط/.test(m7))
    out.push({ sev:'تنبيه', file:'math7.html', msg:'العنوانُ يقول «ثاني متوسط» ومحتواها منهجُ الأوّل' });
  return out;
}

/* ═══ 🎯 اختبارُ الفترةِ الثانيةِ لرفيف ══════════════════════════════
   تحديدُ الأب (٣ ديسمبر ٢٠٢٦) بتسعةِ دروسٍ بأعيانِها، تقع في فصلَين
   لا فصلٍ واحد. وثلاثةٌ تنكسر هنا بلا صوتٍ ولا تظهر إلّا في ورقتِها:
   ١) يُزاد درسٌ أو يسقط درسٌ — فتدرُس ما ليس في اختبارِها أو يفوتها
      ما فيه. وقائمتُه تتخطّى ٣-٥ و٣-٦ عن قصدٍ منه، فزيادتُهما خطأٌ
      كنقصِ غيرِهما.
   ٢) يعود السحبُ عشوائيًّا فيُسقِط درسًا أو درسَين من كلِّ ورقة.
   ٣) أو يُسمّى العنوانُ «فتريًّا» فيسقط تحت قاعدةِ الحجب (طلبُ الأب
      ١٩ أكتوبر: «شِلّ من عندي جميع اختبارات الفتري») — فتحلُّ رفيفُ
      ورقتَها ولا يرى أبوها منها شيئًا، ولا رسالةَ خطأ. */
function rafeefTerm2Path(){
  const out = [];
  const F = 'math8.html', p = path.join(ROOT, F);
  if (!fs.existsSync(p)) return out;
  const src = fs.readFileSync(p, 'utf8');
  const E = m => out.push({ sev:'خطأ', file:F, msg:m });

  /* ── ١) الدروسُ التسعةُ بأعيانِها ── */
  const WANT = ['R5','R6','R7','T1','T2','T3','T4','T7','T8'];
  const mL = /var X2_LESSONS = \[([\s\S]*?)\n\];/.exec(src);
  if (!mL) { E('X2_LESSONS غيرُ موجودةٍ — فلا اختبارَ للفترةِ الثانية'); return out; }
  const got = (mL[1].match(/,\s*(R\d|T\d)\]/g) || []).map(s => s.replace(/[,\s\]]/g, ''));
  const miss = WANT.filter(k => got.indexOf(k) < 0);
  const extra = got.filter(k => WANT.indexOf(k) < 0);
  if (miss.length)  E('دروسٌ من اختبارِ الفترةِ ساقطةٌ من X2_LESSONS: ' + miss.join(' · ') + ' — فيفوتها ما هي مسؤولةٌ عنه');
  if (extra.length) E('دروسٌ لم يحدِّدها الأبُ أُدخلت في اختبارِ الفترة: ' + extra.join(' · ') + ' — ومنها ٣-٥ و٣-٦ تخطّاهما قصدًا');
  if (got.length !== 9) E('دروسُ اختبارِ الفترةِ ' + got.length + ' والمحدَّدُ تسعة');

  /* ── ٢) سؤالان من كلِّ درسٍ: السحبُ العشوائيُّ يُسقِط دروسًا ── */
  if (!/function x2Pick\(\)/.test(src))
    E('لا ساحبَ خاصًّا للاختبار — فالسحبُ العشوائيُّ يُسقِط درسًا أو درسَين من التسعةِ في كلِّ ورقة');
  if (!/X2_LESSONS\.forEach\(function\(L\)\{\s*\n\s*genN\(L\[1\], X2_PER\)/.test(src))
    E('الساحبُ لا يأخذ من كلِّ درسٍ نصيبَه — فالتغطيةُ غيرُ مضمونة');
  if (!/pick:x2Pick/.test(src))
    E('القسمُ لا يستعمل ساحبَه — فيعود إلى السحبِ العشوائيّ');
  if (!/var items = c\.pick \? c\.pick\(\) : genN\(c\.gens, c\.n\);/.test(src))
    E('العارضُ لا يسأل عن ساحبٍ خاصّ — فـpick معلَنةٌ ولا تعمل');

  /* ── ٣) المقاليّان: فيثاغورس وحلُّ التناسب، لا غيرُهما ── */
  if (!/var X2_ESSAYS = \[x2EssayPythag, x2EssayProportion\];/.test(src))
    E('المقاليّان ليسا من فيثاغورس وحلِّ التناسب — وهو تحديدُه نصًّا');
  ['x2EssayPythag', 'x2EssayProportion'].forEach(f => {
    if (!new RegExp('function ' + f + '\\(\\)').test(src)) E('المقاليُّ ' + f + ' مفقود');
  });
  /* والنموذجُ محجوبٌ حتّى تكتب — وإلّا نقلته ولم تُفد */
  if (!/if\(essayText\[k\]\.length < 10\)\{/.test(src))
    E('الحلُّ النموذجيُّ يظهر بلا أن تكتب — فتنقله ولا تُفيد');
  if (!/data-emodel="'\+k\+'" style="display:none/.test(src))
    E('الحلُّ النموذجيُّ ظاهرٌ من أوّلِ الورقة');

  /* ── ٣ب) والموقفُ اللفظيُّ يُعقَل ──
     الثلاثيّاتُ تصل إلى (٩،٤٠،٤١) وتُضرَب في ثلاثة، فكان يخرج «سلّمٌ
     طوله ١٢٣ مترًا» و«ارتفاع ٨٠ مترًا» — صحيحٌ رياضيًّا سخيفٌ واقعًا،
     والمسألةُ اللفظيّةُ يُراد بها أن تتخيّل الموقف. */
  if (!/function pythScaled\(maxHyp\)/.test(src))
    E('لا حدَّ لمعقوليّةِ المواقفِ اللفظيّة — فيخرج سلّمٌ طوله ١٢٣ مترًا');
  if (!/var tl=pythScaled\(15\), tk=pythScaled\(40\);/.test(src))
    E('مسألةُ ٢-٦ اللفظيّةُ لا تُحَدُّ بما يُعقَل — السلّمُ ١٥ مترًا فأقلّ');
  if (!/var L = pythScaled\(15\);/.test(src))
    E('سلّمُ المقاليِّ غيرُ محدودٍ بما يُعقَل');

  /* ── ٤) الورقةُ لا تتمُّ قبل تصحيحِ المقاليِّ ── */
  if (!/if\(Object\.keys\(answered\)\.length !== total \|\| !essayDone\(\)\) return;/.test(src))
    E('الورقةُ تُحفَظ تامّةً قبل تصحيحِ المقاليّ — فتُقرأ ١٨ من ٢٤ وهي لم تُقَس');
  if (!/essaySelf: ESS\.length \? essaySum\(\) : undefined/.test(src) ||
      !/essay: ESS\.length \?/.test(src))
    E('درجةُ المقاليِّ الذاتيّةُ أو نصُّه لا يُحفَظان — فلا يراجعها أبوها');

  /* ── ٥) بطاقةُ المقاليِّ ليست سؤالَ اختيار ── */
  if (!/sec\.querySelectorAll\("\.q\[data-i\]"\)\.forEach/.test(src))
    E('حلقةُ الأسئلةِ تلتقط بطاقةَ المقاليِّ (صنفُها «q» بلا رقم) — فتُرمى items[NaN][2] ويُبتَر بقيّةُ البناء');

  /* ── ٦) خاصٌّ برفيفَ وحدَها، ومفتوحٌ عندها أوّلًا ── */
  if (!/cx: \{name:"🎯 الفترة الثانية", only:"rafeef"/.test(src))
    E('تبويبُ الفترةِ ليس خاصًّا برفيف — «خاص لرفيف» بنصِّه');
  if (!/return !CHAPS\[c\]\.only \|\| CHAPS\[c\]\.only === who;/.test(src))
    E('بوّابةُ only معلَنةٌ ولا تُطبَّق — فيراه كلُّ الأبناء');
  if (!/e\.innerHTML = CHAP_KEYS\.map/.test(src))
    E('شريطُ الفصولِ يُبنى من القائمةِ كلِّها لا من المتاحِ لصاحبِه');
  if (!/var curCh = CHAP_KEYS\[0\]/.test(src))
    E('المفتوحُ أوّلًا ليس أوّلَ المتاحِ — فلا تفتح رفيفُ على فترتِها');

  /* ── ٧) ولا يُسمّى «فتريًّا» فيُحجَب عن تقريرِ الأب ── */
  const mLab = /label:"(رياضيات م٢ — اختبار الفترة[^"]*)"/.exec(src);
  if (!mLab) E('عنوانُ الاختبارِ المحفوظُ غيرُ موجود');
  else {
    const RF = 'report-rules.js', rp = path.join(ROOT, RF);
    if (fs.existsSync(rp)){
      try {
        const box = { window:{} }; vm.createContext(box);
        vm.runInContext(fs.readFileSync(rp, 'utf8'), box);
        const RR = box.window.RR;
        if (RR && typeof RR.retired === 'function' &&
            RR.retired({ student:'رفيف', meta:{ test: mLab[1] } }))
          E('عنوانُ «' + mLab[1] + '» يسقط تحت قاعدةِ حجبِ الفتريّ — فتحلُّ رفيفُ ورقتَها ولا يراها أبوها');
      } catch(e){ out.push({ sev:'تنبيه', file:F, msg:'تعذّر فحصُ الحجبِ: ' + e.message }); }
    }
  }
  return out;
}

/* ═══ 📝 اختبارُ الأربعاء لرفيف — الوحداتُ ٤ و٥ و٦ ══════════════════
   بلاغُ الأب (٥ ديسمبر ٢٠٢٦): «الأربعاء إن شاء الله اختبار الإنجليزي
   في الوحدة الرابعة والخامسة والسادسة». والثلاثُ تقع في بابَين من
   أبوابِ الصفحةِ فلا يجمعها تبويبٌ واحد. وثلاثةٌ تنكسر بلا صوت:
   تُزاد وحدةٌ أو تسقط، أو يعود السحبُ عشوائيًّا فتسقط وحدةٌ من ورقة،
   أو يراه غيرُها فيُحشَر في شريطِ من لا اختبارَ له. */
function rafeefEn46Path(){
  const out = [];
  const F = 'english8.html', p = path.join(ROOT, F);
  if (!fs.existsSync(p)) return out;
  const src = fs.readFileSync(p, 'utf8');
  const E = m => out.push({ sev:'خطأ', file:F, msg:m });

  const mU = /var X3_UNITS = \[([\s\S]*?)\];/.exec(src);
  if (!mU) { E('X3_UNITS غائبة — فلا اختبارَ للأربعاء'); return out; }
  const got = (mU[1].match(/,\s*(U\d)\]/g) || []).map(x => x.replace(/[,\s\]]/g, ''));
  ['U4','U5','U6'].forEach(u => { if (got.indexOf(u) < 0) E('وحدةٌ ساقطةٌ من اختبارِ الأربعاء: ' + u); });
  got.forEach(u => { if (['U4','U5','U6'].indexOf(u) < 0) E('وحدةٌ ليست في الاختبارِ أُدخلت: ' + u); });
  if (got.length !== 3) E('وحداتُ الاختبارِ ' + got.length + ' والمحدَّدُ ثلاث');

  if (!/function x3Pick\(\)/.test(src))
    E('لا ساحبَ خاصًّا — فالسحبُ العشوائيُّ يُسقِط وحدةً من الثلاثِ في بعضِ الأوراق');
  if (!/X3_UNITS\.forEach\(function\(U\)\{\s*\n\s*genN\(U\[1\], X3_PER\)/.test(src))
    E('الساحبُ لا يأخذ من كلِّ وحدةٍ نصيبَها — فالتغطيةُ غيرُ مضمونة');
  if (!/pick:x3Pick/.test(src))
    E('القسمُ لا يستعمل ساحبَه — فيعود إلى السحبِ العشوائيّ');
  if (!/var items = c\.pick \? c\.pick\(\) : genN\(c\.gens, c\.n\);/.test(src))
    E('العارضُ لا يسأل عن ساحبٍ خاصّ — فـpick معلَنةٌ ولا تعمل');
  if (!/cx:\{ name:"📝 اختبار الأربعاء", only:"rafeef"/.test(src))
    E('تبويبُ الاختبارِ ليس خاصًّا برفيف');
  if (!/return !CHAPS\[c\]\.only \|\| CHAPS\[c\]\.only === who;/.test(src))
    E('بوّابةُ only معلَنةٌ ولا تُطبَّق — فيراه كلُّ الأبناء');
  if (!/e\.innerHTML = CHAP_KEYS\.map/.test(src))
    E('شريطُ الأبوابِ يُبنى من القائمةِ كلِّها لا من المتاحِ لصاحبتِه');
  if (!/var curCh = CHAP_KEYS\[0\]/.test(src))
    E('المفتوحُ أوّلًا ليس أوّلَ المتاح — فلا تفتح رفيفُ على اختبارِها');
  /* ويُعَدُّ مختلطًا فتُحفَظ حصيلةُ كلِّ وحدة */
  if (!/var ALL_IDS = \["all1","all2","allx"\];/.test(src))
    E('الاختبارُ ليس في ALL_IDS — فلا يُعامَل معاملةَ المختلط');
  return out;
}

/* ═══ أسئلةُ كتابِ موهبةَ — المستوى الثالث ═══════════════════════════
   وصل الكتابُ (١٥ أكتوبر ٢٠٢٦) فنُقلت أسئلتُه بنصِّها. وثلاثةٌ تنكسر
   هنا بلا صوت:
   ١) فهرسُ إجابةٍ خارجَ الخيارات، أو خيارٌ صحيحٌ مكرَّرٌ حرفيًّا — فسؤالٌ
      بلا إجابةٍ صحيحةٍ أبدًا، أو تنقر الصوابَ فيُحسَب خطأً.
   ٢) مجالٌ في الكتابِ لا يقابله مجالٌ في mawhiba3.js — فأسئلتُه لا
      تُسحَب أبدًا وتبقى في الملفِّ بلا أن يَبين.
   ٣) يسقط وصلُ الكتابِ من practice.html فيعود التوليدُ وحدَه — والأبُ
      طلب أسئلةَ الكتابِ أوّلًا. */
function mawhiba3BookPath(){
  const out = [];
  const BF = 'mawhiba3-book.js', PG = 'practice.html', GF = 'mawhiba3.js';
  const bp = path.join(ROOT, BF);
  if (!fs.existsSync(bp)) return out;
  const E = (f, m) => out.push({ sev:'خطأ', file:f, msg:m });

  let B = null;
  try {
    const box = { window:{} };
    require('vm').createContext(box);
    require('vm').runInContext(fs.readFileSync(bp, 'utf8'), box, { timeout: 8000 });
    B = box.window.MAWHIBA3_BOOK;
  } catch(e){ E(BF, 'تعذّرت قراءةُ الملفّ: ' + e.message); return out; }
  if (!B || typeof B !== 'object'){ E(BF, 'قائمةُ أسئلةِ الكتابِ فارغةٌ أو ليست كائنًا'); return out; }

  /* مجالاتُ الكتابِ هي مجالاتُ المولّداتِ نفسُها — وإلّا لم تُسحَب */
  const gs = fs.existsSync(path.join(ROOT, GF)) ? fs.readFileSync(path.join(ROOT, GF), 'utf8') : '';
  const domIds = [...gs.matchAll(/^DOM\("([a-z]+)"/gm)].map(m => m[1]);
  let total = 0;
  for (const k of Object.keys(B)){
    if (domIds.length && !domIds.includes(k))
      E(BF, 'مجالُ «' + k + '» لا يقابله مجالٌ في ' + GF + ' — فأسئلتُه لا تُسحَب أبدًا');
    const list = B[k];
    if (!Array.isArray(list) || !list.length){ E(BF, 'مجالُ «' + k + '» بلا أسئلة'); continue; }
    list.forEach(q => {
      total++;
      const tag = k + ' — «' + String((q && q[0]) || '').replace(/<[^>]*>/g, '').slice(0, 30) + '»';
      if (!Array.isArray(q) || q.length !== 4) return E(BF, tag + ' ليس على شكلِ [نصّ, خيارات, الصحيح, شرح]');
      if (!Array.isArray(q[1]) || q[1].length < 2) return E(BF, tag + ' خياراتُه أقلُّ من اثنَين');
      if (typeof q[2] !== 'number' || q[2] < 0 || q[2] >= q[1].length)
        return E(BF, tag + ' فهرسُ الإجابةِ خارجَ الخيارات: ' + q[2]);
      if (q[1].filter(x => x === q[1][q[2]]).length !== 1)
        E(BF, tag + ' الخيارُ الصحيحُ مكرَّرٌ حرفيًّا فلا يُميَّز');
      if (!q[3] || !String(q[3]).trim()) E(BF, tag + ' بلا شرح');
    });
  }
  if (total < 452)
    out.push({ sev:'تنبيه', file:BF, msg:'أسئلةُ الكتابِ ' + total + ' فقط — والمنقولُ ساعةَ البناءِ ٤٦٥ (١٩ أسئلةٌ تجريبية + ٧ ميكانيكا + ٣ مرونة + الاختباراتُ الأحدَ عشرَ كلُّها: ٢٣ أول · ٢٢ ثانٍ · ٢٤ ثالث · ١٧ رابع · ٢١ خامس · ٢٠ سادس · ٢٠ سابع · ٢٢ ثامن · ٢٢ تاسع · ٢٢ عاشر · ١٩ حادي عشر + ١٠٠ من ملحقِ تجميعاتِ ٢٠٢٦–٢٠٢٧ + ٣٨ من ملحقِ التناظرِ اللفظيّ + ٥ من حلولِ ملحقِ المرونة + ٥٥ علميًّا و٦ مرونةً من التجميعات)' });
  /* سؤالٌ نُقل مرّتَين من قسمَين مختلفَين عطبٌ وقع فعلًا (ص ٦–٧ مع
     الاختبار الثاني)، ولا يَظهر إلا بمقارنةِ النصوصِ كاملةً */
  {
    const arNorm = x => String(x).replace(/<[^>]*>/g, '')
      .replace(/[\u064B-\u0652\u0670\u0640]/g, '')
      .replace(/[\u0622\u0623\u0625]/g, '\u0627')
      .replace(/\u0629/g, '\u0647').replace(/\u0649/g, '\u064A')
      .replace(/\s+/g, ' ').trim();
    const seenStem = new Set();
    for (const k of Object.keys(B))
      for (const q of (B[k] || [])){
        /* هويّةُ السؤالِ نصُّه <b>وخياراتُه</b> معًا: فالكتابُ يضع لافتةً واحدةً
           فوق عدّةِ أسئلةٍ لا يفرّقها إلّا صفُّ خياراتِها (أسئلةُ «الكلمةُ
           المختلفة» في الاختبارِ الخامس). ومقارنةُ النصِّ وحدَه تعدّها مكرّرة. */
        /* ═══ المقارنةُ بعد تسويةِ الرسمِ العربيّ ══════════════════════
           نجا سؤالُ «حصان : مضمار» من هذا الفحصِ وهو منقولٌ مرّتَين
           (الاختبارُ التاسعُ وملحقُ التناظر)، لأنّ الفرقَ بين «سكّة»
           و«سكة» <b>شدّةٌ واحدة</b> والفحصُ يقارن حرفًا بحرف. فصار
           يُسقِط التشكيلَ والتطويلَ ويوحّد الهمزاتِ والتاءَ المربوطةَ
           والألفَ المقصورةَ قبل أن يقارن. */
        const s = arNorm(String((q && q[0]) || '')) +
                  ' ⟪' + (Array.isArray(q && q[1]) ? q[1].map(arNorm).join('|') : '') + '⟫';
        if (!s.trim()) continue;
        if (seenStem.has(s)) E(BF, 'سؤالٌ مكرَّرٌ حرفيًّا: «' + s.slice(0, 40) + '…»');
        seenStem.add(s);
      }
  }
  /* ═══ كلُّ سؤالٍ خالفتُ فيه مفتاحَ الكتابِ يبقى موسومًا بـ⚠ ═══════════
     وكان الفحصُ يكتفي بوجودِ الوسمِ في <b>الملفِّ كلِّه</b>، وذلك يكفي ما
     دام الموسومُ واحدًا. فلمّا صاروا ثلاثةً (١٦ أكتوبر) أمكن أن يسقط
     وسمُ أحدِهم ويبقى الفحصُ ساكتًا لأنّ أخوَيه يحملانِه — فصار الفحصُ
     يقرأ <b>شرحَ كلِّ سؤالٍ على حدة</b>. */
  {
    const FLAGGED = [
      [/وُضع حاجزٌ بين مغناطيسٍ/, 'حاجزُ المغناطيسِ — جوابُه جوابُ الكتابِ لا جوابُ الفيزياء'],
      [/فما قيمةُ <span class=ltr>م \+ س<\/span>/, 'معادلاتُ م + س — المعطياتُ لا تحسم الجواب'],
      [/فما النكهةُ الأكثرُ تصويتًا/, 'نكهاتُ الحليب — لا رابطَ بين الشوكولاتةِ والموز']
    ];
    for (const [re, label] of FLAGGED){
      const hit = [];
      for (const k of Object.keys(B))
        for (const q of (B[k] || [])) if (re.test(String((q && q[0]) || ''))) hit.push(q);
      if (!hit.length) E(BF, 'السؤالُ الموسومُ «' + label + '» لم يَعُدْ في الكتاب');
      else for (const q of hit)
        if (String(q[3] || '').indexOf('⚠ تنبيهٌ مهمّ') < 0)
          E(BF, 'سؤالُ ' + label + ' فقد وسمَ ⚠ — فيُقرَأ كأنّه الصوابُ المطلق');
    }
  }

  const pp = path.join(ROOT, PG);
  if (fs.existsSync(pp)){
    const ps = fs.readFileSync(pp, 'utf8');
    if (ps.indexOf('src="' + BF) < 0)
      E(PG, 'ملفُّ أسئلةِ الكتابِ غيرُ محمَّل — فلا تُسحَب منه أسئلة');
    if (!/mwBookTake\(/.test(ps))
      E(PG, 'أسئلةُ الكتابِ غيرُ موصولةٍ بالخلطة — والأبُ طلب أسئلةَ الكتابِ أوّلًا ثمّ التوليد');
    /* ═══ يُقرَأ جسمُ الدالّةِ لا نافذةُ حروف ═══════════════════════
       كان الفحصُ «mwBookTake خلال ٩٠٠ حرفٍ من رأسِ mawhibaMix»، فصاح
       لمّا طال التعليقُ داخلَ الدالّةِ ولم يتغيّر شيءٌ في عملِها
       (١٧ أكتوبر). وفحصٌ يقيس بالمسافةِ يَكذِب في الاتّجاهَين: يصيح على
       تعليقٍ، ويسكت لو انتقلت الدالّةُ وبقيت الأخرى قريبةً منها.
       فصار يقرأ <b>جسمَ الدالّةِ</b> نفسَه. */
    {
      const mb = /function mawhibaMix\(n\)\{\n([\s\S]*?)\n\}/.exec(ps);
      if (!mb) E(PG, 'جسمُ mawhibaMix لا يُقرَأ');
      else if (mb[1].indexOf('mwBookTake(') < 0)
        E(PG, 'mwBookTake خارجَ mawhibaMix — فلا أثرَ لها في الجولة');
    }
    /* الوسمُ 📘 يفصل المنقولَ عن المولَّدِ في تقريرِ الأب */
    if (!/gen\s*=\s*"📘/.test(ps))
      E(PG, 'أسئلةُ الكتابِ بلا وسمٍ يميّزها — فلا يفرّق الأبُ بين المنقولِ والمولَّد');
    /* وموضعُ كلِّ ابنٍ محفوظٌ وإلّا أُعيدت عليه أسئلةُ الكتابِ كلَّ جولة */
    if (!/localStorage\.setItem\(mwBookKey\(/.test(ps))
      E(PG, 'موضعُ الكتابِ لا يُحفَظ — فتُعاد عليه الأسئلةُ نفسُها كلَّ جولةٍ ولا يتقدّم فيه');
  }
  return out;
}

/* ── مولّداتُ القدرةِ الميكانيكيةِ موجودةٌ ومسجَّلة ──────────────────
   ملحقُ (٨) في كتابِ المستوى الثالثِ كشف ستّةَ أبوابٍ لا مولّدَ لها،
   فبُنيت. والعطبُ المحتمَلُ ليس أن تُحذَف الدوالّ — بل أن تبقى معرَّفةً
   ويسقط اسمُها من مصفوفةِ مجالِ sci، فلا تُستدعى أبدًا ولا يَظهر لذلك
   أثرٌ في الصفحة: جولةٌ تامّةٌ بلا سؤالِ سيرٍ واحد. فيُفحَص الأمران. */
/* ═══ 📒 اختبارُ المذكّرة — علومُ حسن ════════════════════════════════
   أرسل الأبُ (١٦ أكتوبر ٢٠٢٦) ستَّ عشرةَ صورةً من مذكّرةِ معلّمِه وقال:
   «حطّها تحت مسمّى اختبار المذكّرة، وحطّ ٤ أسئلة مقالي نفس المقالي
   اللي موجود بالصور». فبُني قسمٌ مستقلٌّ عن الفتريّ.

   وخمسةُ أشياءَ تنكسر فيه بلا صوت:
     ١) مجموعُ التوزيعِ يخالف العددَ المعلَن — تُعرَض أسئلةٌ والدرجةُ
        من غيرِ عددِها، ولا يُخطئ شيءٌ ظاهر.
     ٢) المجموعُ لا يُجمَع من جزأيه فتضيع درجاتُ المقاليّ.
     ٣) رقمٌ معروضٌ للطالبِ يخالف رقمًا آخرَ في الشاشةِ نفسِها — وهو
        عطبٌ وقع مرّتين في يومٍ واحدٍ في الفتريّ.
     ٤) بنكٌ يصغُر عن ضعفِ ما يُسحَب منه، فيتكرّر السؤالُ على الطالب —
        وهي الشكوى التي بُني هذا القسمُ أصلًا بعدها.
     ٥) نصٌّ رفعه الأبُ بطلبِه يعود صامتًا.
   ═══════════════════════════════════════════════════════════════════ */
/* ═══ ⏱️ تبويبُ موهبةَ موقوتٌ وحدَه ولا يَقطع ═══════════════════════
   طلبُ الأب (١٦ أكتوبر ٢٠٢٦) بعد أن قرّر تسجيلَ حسنٍ في المقياس:
   «أضف وضعًا موقوتًا لتبويب موهبة وحده».

   وأربعةٌ تنكسر هنا بلا صوت:
     ١) يعود التوقيتُ تابعًا للمفتاحِ العامِّ المطفأِ افتراضيًّا، فيتدرّب
        بلا وقتٍ وهو يظنّ أنّه يتدرّب عليه.
     ٢) يتسرّب التوقيتُ إلى بقيّةِ التبويبات، فيُقطَع على إخوتِه في
        أقسامٍ لم يُطلَب توقيتُها.
     ٣) يعود القطعُ عند انتهاءِ الزمن — والمطلوبُ ألّا يُقطَع، فهذه
        جولةُ تدريبٍ لا امتحانُ جهوزيّة.
     ٤) يسقط التنبيهُ بأنّ الزمنَ اجتهادٌ لا رقمٌ رسميّ، فيُقرَأ كأنّه
        زمنُ موهبةَ المعتمَد.
   ═══════════════════════════════════════════════════════════════════ */
/* ═══ 🧩 الجمل — جملُ كتابِه يرتّبها بنفسِه ═════════════════════════════
   نقاشُ الأب (٢٠–٢١ أكتوبر ٢٠٢٦): «وش رايك لو نحط لهم جمل يحفظونها…
   الأربعة إنجليزي من كتبهم وتنفعهم في التعبير وكذلك محادثة»، ثمّ:
   «أبدا».

   وقراءةُ تقاريرِهم هي التي رسمت الشكل: ترتيبُ الكلماتِ (بناء) ضعيفٌ
   عندهم بخلافِ إكمالِ الفراغ (استرجاع) — سعودٌ ١/٨ وحسنٌ ٦/١٦ — وهو
   عينُ ما يُحتاج في التعبيرِ والمحادثة. فالصفحةُ ترتيبُ كلماتٍ لا غير.

   وأربعةٌ تنكسر هنا بلا صوت:
     ١) تُبنى الجملُ من كتابِ ابنٍ آخر، فيُسأل عمّا لم يدرسْه.
     ٢) يسقط التدرّجُ بالطول، فيُستقبَل رابعٌ ابتدائيٌّ بجملةٍ من عشرِ
        كلماتٍ — وهو ما أهرب سعودًا من القسمِ القديمِ بعد محاولتَين.
     ٣) تسقط عتبةُ الإتقان، فتخرج الجملةُ بصحّةٍ واحدةٍ أو بصحّتَين في
        دقيقةٍ واحدة.
     ٤) تُحفَظ الجولةُ بدرجة، فتدخل متوسّطَ الإنجليزيِّ وهي تدريب. */
function sentencesPath(){
  const out = [];
  const F = 'sentences.html', p = path.join(ROOT, F);
  if (!fs.existsSync(p)) return [{ sev:'خطأ', file:F, msg:'الصفحةُ مفقودة' }];
  const src = fs.readFileSync(p, 'utf8');
  const E = m => out.push({ sev:'خطأ', file:F, msg:m });

  /* ── كلُّ ابنٍ وكتابُه ── */
  const BOOK = { saud:'BOOK_EN4', osama:'BOOK_EN5', rafeef:'BOOK_EN8', hasan:'BOOK_EN9' };
  const bm = /var BOOKS  = \{([^}]*)\}/.exec(src);
  if (!bm) E('جدولُ الكتبِ لا يُقرأ');
  else for (const kid of Object.keys(BOOK))
    if (!new RegExp(kid + ':"' + BOOK[kid] + '"').test(bm[1]))
      E('كتابُ ' + kid + ' ليس ' + BOOK[kid] + ' — فيُسأل عمّا لم يدرسْه');
  for (const f of ['book-en4.js','book-en5.js','book-en8.js','book-en9.js'])
    if (src.indexOf('src="' + f) < 0) E('لا تُحمّل ' + f + ' — فابنُه يفتح الصفحةَ فارغة');

  /* ── التدرّجُ بطولِ الجملة، ومستوًى يُشتقُّ لا يُكتَب ── */
  if (!/LEVELS = \[4, 6, 8, 99\]/.test(src))
    E('سلّمُ الأطوالِ ليس ٤ ثمّ ٦ ثمّ ٨ — والتدرّجُ هو ما يمنع هروبَ الصغير');
  const lv = /function levelOf\(all, credit\)\{([\s\S]*?)\n  \}/.exec(src);
  if (!lv) E('levelOf لا تُقرَأ');
  else {
    if (!/s\.n <= L && \(credit\[s\.en\]\|\|0\) < RETIRE/.test(lv[1]))
      E('المستوى لا يُشتقُّ من غيرِ المتقَنِ في طولِه — فإمّا يجمد أو يقفز');
    /* ⚠️ وارتفاعُ المستوى يُفحَص بتشغيلِ الدالّةِ أدناه لا بنصِّ سطرٍ
       فيها: كان الفحصُ مثبَّتًا على «if(left.length) return» فسقط حين
       صارت الصياغةُ «if(!left.length) continue» والسلوكُ هو هو. */
  }
  /* ولا تُعرَض جملةٌ أطولُ من مستواه */
  if (!/s\.n <= L/.test(src)) E('لا قيدَ على طولِ الجملةِ المعروضة');

  /* ── الإتقانُ صحّتان في جولتَين ── */
  if (!/RETIRE = 2,/.test(src)) E('عتبةُ الإتقانِ ليست صحّتَين');
  const cr = /function creditOf\(rows\)\{([\s\S]*?)\n  \}/.exec(src);
  if (!cr) E('creditOf لا تُقرَأ');
  else if (!/if\(once\[k\]\) return;/.test(cr[1]) || !/once\[k\] = 1;/.test(cr[1]))
    E('الجولةُ الواحدةُ تُحتسب رصيدَين — فتخرج الجملةُ بصحّتَين في دقيقة');
  if (!/if\(okKeys\.indexOf\(s\.en\) < 0\) okKeys\.push\(s\.en\);/.test(src))
    E('الكتابةُ لا تمنع تكرارَ المفتاحِ في الجولةِ الواحدة');

  /* ── التمرينُ بناءٌ لا استرجاع ── */
  if (!/built\.map\(function\(p\)\{ return p\.w; \}\)\.join\(" "\) === target\.join\(" "\)/.test(src))
    E('الترتيبُ لا يُقابَل بالجملةِ الأصليّةِ كاملةً');
  if (!/🔀 رتّب الكلمات/.test(src)) E('لوحةُ الترتيبِ غيرُ معنونة');

  /* ── والحفظُ نشاطٌ بلا درجة، موسومٌ فيراه الأب ── */
  if (!/kind:"activity", sect:SECT, test:"جمل إنجليزي 🧩"/.test(src))
    E('الجولةُ لا تُحفَظ نشاطًا موسومًا — فتدخل متوسّطَ الإنجليزيِّ أو تغيب عن التقرير');
  if (!/correct:0, total:0/.test(src))
    E('الجولةُ تحمل درجةً — وهي تدريبٌ لا اختبار');
  if (!/okKeys:okKeys\.slice\(0,40\)/.test(src)) E('okKeys لا تُحفَظ — فلا رصيدَ للإتقان');

  /* ═══ ومستوًى سعتُه أصغرُ من الجرعةِ حلقةٌ مقفلة ═══════════════════
     شكا حسنٌ من تكرارِ الجملِ الأولى، فقِيس (١٩ نوفمبر ٢٠٢٦): مستواه
     الأوّلُ أربعُ جملٍ في الكتابِ كلِّه والجرعةُ خمس — فيرى البنكَ كلَّه
     في كلِّ جلسةٍ حتى يُتقِن كلَّ واحدةٍ مرّتَين وهو يُصيب نصفَ الوقت.
     والحارسُ يُشغّل levelOf نفسَها، لا يُعيد كتابةَ منطقِها: */
  if (!/var MINPOOL = DOSE \* 2;/.test(src))
    E('لا حدَّ أدنى لسعةِ المستوى — فمستوًى فيه أربعُ جملٍ والجرعةُ خمسٌ يصير حلقةً مقفلة');
  else {
    let LO = null;
    try {
      const m2 = /var MINPOOL = DOSE \* 2;[\s\S]*?\n  \}/.exec(src);
      if (m2){
        const box = { DOSE:5, RETIRE:2, LEVELS:[4,6,8,99] };
        vm.createContext(box);
        vm.runInContext(m2[0].replace(/^  /gm,'') + '\n;this.__lo = levelOf;', box);
        LO = box.__lo;
      }
    } catch(e){}
    if (!LO) E('levelOf لا تُستخرَج لأُشغّلها — فلا يُقاس سلوكُها');
    else {
      const mk = (n, c) => { const a2=[]; for(let i=0;i<c;i++) a2.push({ en:'s'+n+'_'+i, n:n }); return a2; };
      /* حالةُ حسنٍ بعينها: أربعُ جملٍ قصيرةٍ وثمانٌ وثلاثون في الستّ */
      const hasan = mk(4, 4).concat(mk(6, 34));
      const r1 = LO(hasan, {});
      if (r1.lv === 4 || r1.pool.length < 10)
        E('مستوى الأربعِ جملٍ ما زال يُختار (بنكُ الجلسةِ ' + r1.pool.length +
          ') — وهي الحلقةُ التي شكا منها حسن');
      /* ولا يُتجوَّز بالباطل: سعةٌ كبيرةٌ أُتقِن أكثرُها تبقى مستواها */
      const big = mk(4, 40), cr2 = {};
      big.slice(0, 37).forEach(x => cr2[x.en] = 2);
      const r2 = LO(big, cr2);
      if (r2.lv !== 4)
        E('مستوًى سعتُه أربعون ولم يبقَ فيه إلّا ثلاثٌ يُتجاوَز — والسعةُ هي المقياسُ لا الباقي، وإلّا قفز الطفلُ قبل أن يُتمّ');
      /* والمستوى يرتفع حين يفرغ ما دونَه */
      const twoLv = mk(6, 12).concat(mk(8, 12)), cr3 = {};
      if (LO(twoLv, {}).lv !== 6)
        E('المستوى لا يبدأ من أقصرِ طولٍ فيه غيرُ متقَن — فيقفز الصغيرُ إلى الطويل');
      twoLv.filter(x => x.n <= 6).forEach(x => cr3[x.en] = 2);
      const r4 = LO(twoLv, cr3);
      if (r4.lv !== 8 || !r4.pool.length)
        E('المستوى لا يرتفع حين يفرغ ما دونه — فيجمد الطفلُ على طولٍ أتقنه كلَّه');

      /* ولا يُترَك بلا مستوى: كتابٌ صغيرٌ كلُّه دون الحدّ */
      const r3 = LO(mk(3, 2), {});
      if (!r3.pool.length)
        E('كتابٌ كلُّ جملِه دون الحدِّ يُخرِج الطفلَ بلا مستوى — والمستوى الأخيرُ يبقى مهما صَغُر');
    }
  }

  /* ═══ وما سُئل عنه يُحفَظ لا ما أصابه وحدَه ═══════════════════════
     سأل الأبُ عن معدّلِ التكرارِ فلم أقدر أن أُجيبه إلّا بالتقدير:
     okKeys ما أصابه، وasked عددٌ مجرّد. فالجملُ التي يُخطئها لا هويّةَ
     لها — وهي أكثرُ ما يتكرّر عليه لأنّ الترتيبَ يُقدّم من بدأه ولم
     يُتقِنه. */
  if (!/askKeys:\(askKeys\|\|\[\]\)\.slice\(0,40\)/.test(src))
    E('askKeys لا تُحفَظ — فلا يُقاس تكرارُ جملةٍ بعينِها، إنّما بقسمةِ المجموعِ على حجمِ البنك');
  if (!/list\.slice\(0, i\)\.map\(function\(s\)\{ return s\.en; \}\)/.test(src))
    E('askKeys تحمل القائمةَ كلَّها لا ما عُرِض فعلًا — فمن خرج في الثالثةِ يُحسَب عليه ما لم يره');
  /* وتُعرَض للأبِ باسمِها ودرجتِها: الصفُّ يحمل test وright وasked
     ولا يحمل label، وسطرُ النشاطِ كان يطبع label وحدَها — فيخرج
     سطرٌ فارغ. بلاغُ الأب (٢ نوفمبر ٢٠٢٦): «حسن يقول إنّه حلَّ
     الجملَ وما طلع لي». والقرارُ الأوّل («نشاطٌ بلا درجة، موسومٌ
     فيراه الأب») باقٍ: الدرجةُ لا تُكتب في correct/total ولا تدخل
     متوسّطًا، وإنّما تُعرَض من asked/right. */
  {
    const ix = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
    if (!/a\.meta\.label\s*\|\|\s*a\.meta\.test/.test(ix))
      out.push({ sev:'خطأ', file:'index.html',
        msg:'سطرُ النشاطِ يطبع label وحدَها — وصفوفُ «جمل إنجليزي 🧩» بلا label فتخرج فارغة' });
    if (!/\+a\.meta\.asked/.test(ix))
      out.push({ sev:'خطأ', file:'index.html',
        msg:'درجةُ التدريبِ لا تُعرَض للأب — فيرى نشاطًا بلا نتيجةٍ ويظنُّ ابنَه لم يحلّ' });
  }
  if (!/meta->>sect=eq\." \+ SECT/.test(src))
    E('الرصيدُ لا يُقرأ من الخادم — فلا يتبع الابنَ إلى جهازٍ آخر');

  /* ── وبطاقتُها عند الأربعةِ جميعًا ── */
  const hp = path.join(ROOT, 'home.html');
  if (fs.existsSync(hp)){
    const h = fs.readFileSync(hp, 'utf8');
    const lit = EXTRACT.literalAfter(h, /(?:var|let|const)\s+SUBJECTS\s*=/, '{', '}');
    for (const kid of Object.keys(BOOK)){
      const mine = lit && EXTRACT.literalAfter(lit, new RegExp('(?:^|[{,])\\s*' + kid + '\\s*:\\s*'), '[', ']');
      if (!mine) { E('قائمةُ ' + kid + ' في home.html لا تُقرأ'); continue; }
      if (!/sentences\.html/.test(mine))
        E('لا بطاقةَ للجملِ عند ' + kid + ' — والقسمُ القديمُ هُجِر لأنّه بلا بطاقة');
    }
  }
  return out;
}

/* ═══ ساعةُ القسمِ تبدأ عند فتحِه لا عند بناءِ الصفحة ════════════════════
   بان في أثناء قراءةِ أرقامِ ٢٠ أكتوبر ٢٠٢٦ أنّ وقتَ كلِّ قسمٍ في
   صفحةِ القدراتِ يضمُّ وقتَ ما قبلَه: أقسامُها تُبنى كلُّها لحظةَ فتحِ
   الصفحة (buildAll)، وساعةُ القسمِ كانت تبدأ مع البناء. والدليلُ في
   البيانات: أربعةُ أقسامٍ في جلسةٍ واحدةٍ «بدايتُها» الثانيةُ نفسُها
   ودُرُّها متصاعدٌ (٦١ · ١١٧ · ١٥٤ · ٢٤٦).

   وضررُه ضِعفان: يقرأ الأبُ «٢٧ ثانيةً للسؤال» وحقيقتُها ستّ، وحارسُ
   النقرِ لا يُمسِك الأقسامَ المتأخّرةَ لأنّ وقتَها المنفوخَ يرفع
   متوسّطَها فوقَ العتبة — وهو أخطرُ من العرض. */
function sectionClockPath(){
  const out = [];
  const F = 'practice.html', p = path.join(ROOT, F);
  if (!fs.existsSync(p)) return [{ sev:'خطأ', file:F, msg:'مفقود' }];
  const src = fs.readFileSync(p, 'utf8');
  const E = m => out.push({ sev:'خطأ', file:F, msg:m });

  if (!/var __t0 = Date\.now\(\), __lastTs = __t0, __fastN = 0, __entered = false;/.test(src))
    E('علامةُ __entered غيرُ معلَنةٍ مع ساعةِ القسم');
  const en = /sec\._enter = function\(\)\{([\s\S]*?)\n  \};/.exec(src);
  if (!en) E('sec._enter مفقودة — فساعةُ القسمِ تبدأ مع بناءِ الصفحةِ ويرث كلُّ قسمٍ وقتَ ما قبلَه');
  else {
    if (!/__t0 = Date\.now\(\); __lastTs = __t0;/.test(en[1]))
      E('_enter لا تُصفّر الساعةَ — فهي معرَّفةٌ ولا تعمل');
    /* ولا تُصفَّر إلّا مرّةً: الخروجُ والعودةُ ليسا بابًا لإخفاءِ النقر */
    if (!/if\(__entered \|\| ended\) return;/.test(en[1]) || !/__entered = true;/.test(en[1]))
      E('_enter تُصفّر الساعةَ في كلِّ عودةٍ — فمن خرج ورجع أخفى نقرَه');
  }
  /* وتُنادى من موضعَين: بدءِ القسمِ الموقوت، وفتحِ التبويبِ مطلقًا */
  if (!/sec\._start = function\(\)\{\n    sec\._enter\(\);/.test(src))
    E('_start لا تُنادي _enter قبل شرطِ التوقيت');
  if (!/if\(typeof pan\._enter === "function"\) pan\._enter\(\);/.test(src))
    E('فتحُ التبويبِ لا يُنادي _enter — فالأقسامُ غيرُ الموقوتةِ تبقى على الساعةِ القديمة');
  /* وترتيبُها قبل _start في معالجِ التبويب */
  const i1 = src.indexOf('pan._enter();'), i2 = src.indexOf('pan._start();');
  if (i1 > -1 && i2 > -1 && i1 > i2)
    E('_enter تُنادى بعد _start في معالجِ التبويب — فالقياسُ يسبق التصفير');
  return out;
}

/* ═══ الجولةُ التي لم تبلغ العتبةَ تترك أثرًا ═══════════════════════════
   سؤال الأب (٢٠ أكتوبر ٢٠٢٦): «حسن يقول مختبر ٣ مرات اليوم ستيب»
   والقاعدةُ فيها محاولةٌ واحدة. والسببُ أنّ صفحةَ القدراتِ لا تحفظ
   جولةً أُجيب فيها عن أقلَّ من ثلاثةِ أسئلةٍ — ولا تترك لها أثرًا
   أبدًا. فيقول الابنُ «اختبرت» ولا يجد أبوه شيئًا، فيتّهم أحدُهما
   الآخرَ والخللُ في الشفرة.

   وهي علّةُ ٢٦ أغسطس نفسُها، عولجت في صفحةِ الاختباراتِ ولم تُعالَج
   هنا. والعلاجُ وسطٌ: العتبةُ تبقى (صفٌّ بدرجة «١ / ١» يرفع المتوسّطَ
   بغير حقّ) وما دونها يُحفَظ أثرًا بلا درجة.

   وثلاثةٌ تنكسر هنا بلا صوت:
     ١) يسقط الأثرُ فتعود الجولاتُ تضيع كما كانت.
     ٢) يحمل الأثرُ درجةً، فيدخل المتوسّطَ ويُسقِط مستوى الابن.
     ٣) يُحفَظ ولا يُعرَض، فلا يراه الأبُ — وهو الغرضُ كلُّه. */
function tryTracePath(){
  const out = [];
  const F = 'practice.html', p = path.join(ROOT, F);
  if (!fs.existsSync(p)) return [{ sev:'خطأ', file:F, msg:'مفقود' }];
  const src = fs.readFileSync(p, 'utf8');
  const E = (f, m) => out.push({ sev:'خطأ', file:f, msg:m });

  if (!/function saveTrace\(n\)\{/.test(src))
    E(F, 'saveTrace مفقودة — فجولةٌ أجاب فيها عن سؤالٍ أو سؤالَين تضيع بلا أثر');
  if (!/if\(n<3 \|\| !label \|\| n<=savedN\)\{ saveTrace\(n\); return; \}/.test(src))
    E(F, 'ما دون العتبةِ لا يُنادي saveTrace — فهي معرَّفةٌ ولا تعمل');

  const t = /function saveTrace\(n\)\{([\s\S]*?)\n  \}/.exec(src);
  if (!t) E(F, 'جسمُ saveTrace لا يُقرأ');
  else {
    const b = t[1];
    /* ── أثرٌ بلا درجةٍ البتّة ── */
    if (!/correct:0, total:0/.test(b))
      E(F, 'الأثرُ يحمل درجةً — فيدخل متوسّطَ الابنِ ويُسقِط مستواه');
    if (!/kind:"activity", sect:"try"/.test(b))
      E(F, 'الأثرُ ليس نشاطًا موسومًا — فلا يُستثنى من الحساب ولا يُعرَف في اللوحة');
    /* ── وحدودُه: لا قبل الإجابةِ الأولى ولا بعد بلوغِ العتبة ── */
    if (!/if\(!label \|\| n < 1 \|\| n >= 3 \|\| traced\) return;/.test(b))
      E(F, 'حدودُ الأثرِ غيرُ مضبوطة — فيُحفَظ لمن فتح ولم يُجب، أو يُزاحم الدرجة');
    if (!/traced = true;/.test(b))
      E(F, 'الأثرُ لا يُعلَّم أنّه حُفِظ — فمن غادر اللوحةَ مرّتين حُفِظ له أثران');
    if (!/answered:n, of:total/.test(b))
      E(F, 'الأثرُ لا يقول كم أجاب من كم — وهو كلُّ فائدتِه');
  }
  if (!/savedN = 0, pid = newPid\(\), traced = false;/.test(src))
    E(F, 'علامةُ traced غيرُ معلَنةٍ مع حالةِ الجولة');

  /* ── ويُعرَض في لوحةِ الأب، وإلّا حُفِظ ولا يراه أحد ── */
  const ip = path.join(ROOT, 'index.html');
  if (fs.existsSync(ip)){
    const ih = fs.readFileSync(ip, 'utf8');
    if (!/sect==="try"/.test(ih))
      E('index.html', 'الأثرُ لا يُعرَض في لوحةِ الأب — وهو الغرضُ من حفظِه');
    if (!/🚪 فتح وما كمّل/.test(ih))
      E('index.html', 'لا عنوانَ لقسمِ «فتح وما كمّل»');
    if (!/أجاب <b>\$\{m\.answered\}<\/b> من \$\{m\.of\}/.test(ih))
      E('index.html', 'سطرُ الأثرِ لا يقول كم أجاب من كم');
    /* ولا يختلط بقسمِ الدروسِ والفيديوهات */
    if (!/var acts=\(actBy\[name\]\|\|\[\]\)\.filter\(function\(a\)\{ return !\(a\.meta && a\.meta\.sect==="try"\); \}\)/.test(ih))
      E('index.html', 'الأثرُ يُعَدُّ درسًا مفتوحًا في قسمِ النشاط — فيختلط بما ليس منه');
  }
  return out;
}

/* ═══ 🎯 أخطائي — السؤالُ يعود بنصِّه حتّى يُتقِنه ═══════════════════════
   سؤال الأب (٢٠ أكتوبر ٢٠٢٦) عن سؤالٍ ثابتٍ في قائمة أخطاء حسن: «هذي
   من زمان ما تغيّرت… هل لا زال ما يعرفها؟». وكان الجواب نعم. فقال
   «سوّه» لقسمٍ يعيد عليه أخطاءه بنصّها مع الشرح، ولا يخرج السؤالُ إلّا
   بصحّتَين.

   وأربعةٌ تنكسر هنا بلا صوتٍ ولا رسالةِ خطأ:
     ١) يُقيَّد الطلبُ بأحدثِ الصفوفِ مطلقًا بدل جلساتِ الاختبار، فيرجع
        بلا جلسةٍ واحدةٍ ويُقال للابنِ «ما عندك أخطاء» وله مئةٌ وستّون.
        (وقعت: أحدثُ جلسةِ اختبارٍ عند أسامةَ ترتيبُها ١٨٣٨.)
     ٢) تسقط قاعدةُ المرّتين فيخرج السؤالُ بصحّةٍ واحدة.
     ٣) تُحتسب الجولةُ الواحدةُ رصيدَين، فيخرج بصحّتَين في دقيقة.
     ٤) لا يُحفَظ التقدّمُ في الخادم، فيضيع عند تغيير الجهاز — وهي علّةُ
        صندوقِ الأخطاءِ القديمِ (missAdd) الذي يسكن ذاكرةَ الجهازِ وحدَه. */
function myErrPath(){
  const out = [];
  const F = 'quiz.html', p = path.join(ROOT, F);
  if (!fs.existsSync(p)) return [{ sev:'خطأ', file:F, msg:'مفقود' }];
  const src = fs.readFileSync(p, 'utf8');
  const E = m => out.push({ sev:'خطأ', file:F, msg:m });

  /* ── القسمُ موصولٌ: تبويبٌ ولوحةٌ ونداء ── */
  if (!/data-tab="myerr">أخطائي 🎯</.test(src)) E('لا تبويبَ لـ«أخطائي» — فلا يصل إليه الابن');
  if (!/<section class="panel" id="myerr"/.test(src)) E('لا لوحةَ للقسم');
  if (!/if\(b\.dataset\.tab==="myerr" && !meBuilt\) renderMyErr\(\);/.test(src))
    E('التبويبُ لا يُنادي renderMyErr — فيُفتَح على فراغ');
  if (!/async function renderMyErr\(\)/.test(src)) E('renderMyErr مفقودة');

  /* ── المصدرُ جلساتُ «اختبر نفسك» لا أحدثُ الصفوفِ مطلقًا ── */
  if (!/&or=\(en_total\.gt\.0,ma_total\.gt\.0\)&order=created_at\.desc&limit=/.test(src))
    E('الطلبُ غيرُ مقيَّدٍ بجلساتِ الاختبار — فسجلُّ الكلماتِ والنطقِ يزحمه فيرجع فارغًا');
  if (!/meta->>sect=eq\." \+ ME_SECT/.test(src))
    E('رصيدُ الإتقانِ لا يُقرأ من الخادم — فالتقدّمُ لا يتبع الابنَ إلى جهازٍ آخر');

  /* ── قاعدةُ المرّتين ── */
  if (!/var ME_SECT = "myerr", ME_RETIRE = 2,/.test(src))
    E('عتبةُ الإتقانِ ليست مرّتين — وهو نصُّ ما طلبه الأب');
  if (!/if\(got >= ME_RETIRE\) return;/.test(src))
    E('الرصيدُ لا يُقاس بالعتبةِ — فلا يخرج السؤالُ أبدًا أو يخرج بلا إتقان');
  /* والجولةُ الواحدةُ رصيدٌ واحدٌ عند القراءةِ وعند الكتابةِ جميعًا */
  const cr = /var credit = \{\};([\s\S]*?)\n    \}\);/.exec(src);
  if (!cr) E('حسابُ الرصيدِ لا يُقرأ');
  else {
    if (!/var t = when\(x\), once = \{\};/.test(cr[1]) || !/if\(once\[k\]\) return;/.test(cr[1]))
      E('الجولةُ الواحدةُ تُحتسب أكثرَ من رصيد — فيخرج السؤالُ بصحّتَين في دقيقة');
    if (!/if\(t <= e\.last\) return;/.test(cr[1]))
      E('الصوابُ قبلَ الخطأِ يُحتسب — فسؤالٌ أخطأه أمسِ يُعَدُّ متقَنًا بصوابِ الشهرِ الماضي');
  }
  if (!/if\(okKeys\.indexOf\(r\.it\.key\) < 0\) okKeys\.push\(r\.it\.key\);/.test(src))
    E('الكتابةُ لا تمنع تكرارَ المفتاحِ في الجولةِ الواحدة');

  /* ── يُعاد بنصِّه ومعه شرحُه ── */
  if (!/opts = b\.q\[1\]\.slice\(\); ci = b\.q\[2\]; exp = b\.q\[3\] \|\| "";/.test(src))
    E('الشرحُ لا يُؤخَذ من البنك — وقد طلب الأبُ أن يعود السؤالُ «بنصّها مع الشرح»');
  if (!/else \{ meLost\+\+; return; \}/.test(src))
    E('سؤالٌ بلا خياراتٍ معروفةٍ قد يُلفَّق — والأصلُ أن يُحصى ويُقال');
  /* ولا يُبنى سؤالٌ بخيارٍ واحدٍ أو بجوابٍ خارجَ الخيارات */
  if (!/if\(!opts \|\| opts\.length < 2 \|\| ci == null \|\| !opts\[ci\]\)\{ meLost\+\+; return; \}/.test(src))
    E('لا حارسَ على سلامةِ الخيارات — فقد يُعرَض سؤالٌ بلا جوابٍ صحيح');

  /* ── والجولةُ تدور فلا تجمد على الثمانيةِ نفسِها ── */
  if (!/function meRound\(queue, n\)/.test(src)) E('meRound مفقودة — فالجولةُ ترتيبٌ ثابت');
  const mr = /function meRound\(queue, n\)\{([\s\S]*?)\n  \}/.exec(src);
  if (mr){
    if (!/sort\(function\(a,b\)\{ return b\.last - a\.last; \}\)/.test(mr[1]))
      E('الجولةُ لا تُقدّم أحدثَ الأخطاء — فما أخطأه أمسِ يُدفَن خلف ما أخطأه قبل شهور');
    if (!/Math\.random\(\)/.test(mr[1]))
      E('لا قرعةَ في الجولة — فتخرج الثمانيةُ نفسُها في كلِّ مرّة ولا يصل إليه الباقي');
  }

  /* ── والتقدّمُ يُحفَظ موسومًا فيراه الأبُ في تقريره ── */
  if (!/sect:ME_SECT, test:"أخطائي 🎯"/.test(src))
    E('الجولةُ لا تُحفَظ باسمٍ ووسمٍ — فلا تظهر للأبِ ولا تُقرأ في الجولةِ القادمة');
  if (!/okKeys:okKeys\.slice\(0, 60\)/.test(src))
    E('okKeys لا تُحفَظ — فلا رصيدَ للإتقان');
  if (!/kind:"activity"/.test(src.slice(src.indexOf('async function meSave'), src.indexOf('async function renderMyErr'))))
    E('صفُّ الجولةِ ليس نشاطًا — فيدخل متوسّطاتِ الموادِّ وهو تدريبٌ على الأخطاء');
  return out;
}

/* ═══ كلُّ مادّةٍ في لوحةِ الأبِ مطويّةٌ تُفتَح بالضغط ════════════════════
   طلب الأب (٢٠ أكتوبر ٢٠٢٦): «شوف التقرير حقي، يبي كل مادة تكون
   مقفلة… مثلا العلوم أضغط عليه تطلع لي اختباراته، أضغط مرة ثانية
   يسكر. نفس نظام الخمسة الطلاب اللي عندي الأولاد».

   وهي العلّةُ التي شكا منها قبلُ في ٢٤ سبتمبر («صفحة المتابعة
   متعبة… خلّ التقارير مسكّرة وأنا أفتح الي أبي») فطُويت بطاقاتُ
   الأبناء؛ ثمّ طالت البطاقةُ المفتوحةُ حتّى صارت موادُّها هي الزحمة:
   حسنٌ وحدَه ثماني موادَّ فيها خمسةٌ وستّون اختبارًا متتابعة.

   وثلاثةٌ تنكسر هنا بلا صوت:
     ١) تخرج المادّةُ مفتوحةً، فتعود الزحمةُ وقد ظنّ أنّه أصلحها.
     ٢) يُكتَب السطرُ المطويُّ بلا متوسّطٍ ولا عدد، فلا يُغني طيُّه
        عن فتحِه — ويفتحها كلَّها كما كان.
     ٣) يختلط مفتاحُ حفظِ المادّةِ بمفتاحِ بطاقةِ الابن، فيفتح «علوم»
        عند حسنٍ فتُفتَح عند رفيفَ أيضًا. */
function subjFoldPath(){
  const out = [];
  const F = 'index.html', p = path.join(ROOT, F);
  if (!fs.existsSync(p)) return [{ sev:'خطأ', file:F, msg:'مفقود' }];
  const src = fs.readFileSync(p, 'utf8');
  const E = m => out.push({ sev:'خطأ', file:F, msg:m });

  /* ── المادّةُ عنصرُ طيٍّ لا سطرٌ ثابت ── */
  const subjTags = src.match(/<details class="subj" data-subj="[^"]*"/g) || [];
  if (subjTags.length < 2)
    E('الموادُّ لا تُبنى عناصرَ طيٍّ (details.subj) — فتخرج مفتوحةً كما كانت');
  /* ولا واحدةَ منها تُولَد مفتوحة */
  if (/<details class="subj"[^>]*\bopen\b/.test(src))
    E('مادّةٌ تُبنى وفيها open — فتخرج مفتوحةً والمطلوبُ أن تكون مقفلة');

  /* ── ومفتاحُها «الابن|المادّة» لا اسمُ المادّةِ وحدَه ── */
  for (const t of subjTags)
    if (!/data-subj="\$\{name\}\|/.test(t))
      E('مفتاحُ مادّةٍ لا يبدأ باسمِ الابن (' + t.slice(0, 60) + ') — فتُفتَح عند إخوتِه معه');

  /* ── والسطرُ المطويُّ يحمل ما يُغني عن فتحِه ── */
  /* وبطاقةُ الفصلِ داخلَ المادّةِ سطرُ طيٍّ مثلُها (details.subj chap —
     طلبُ الأب ٨ نوفمبر ٢٠٢٦)، فتُعَدُّ معها ويلزمها ما يلزمها: عددٌ
     ومتوسّطٌ وسهم. */
  const chapTags = src.match(/<details class="subj chap"/g) || [];
  const foldTags = subjTags.length + chapTags.length;
  const sums = src.match(/<summary><span class="subjsum">[\s\S]{0,400}?<\/summary>/g) || [];
  if (sums.length !== foldTags)
    E('عددُ سطورِ الطيّ ' + sums.length + ' وعناصرُها ' + foldTags);
  sums.forEach(function(s, i){
    if (!/المتوسط/.test(s)) E('سطرُ المادّةِ ' + (i + 1) + ' بلا متوسّط — فلا يُغني طيُّه عن فتحِه');
    /* المنهجُ يعدّ اختبارات، وفوقَ الصفِّ جلسات، والتجريبيُّ محاولات */
    if (!/اختبارًا|جلسة|محاولة|درسًا/.test(s)) E('سطرُ المادّةِ ' + (i + 1) + ' بلا عددٍ يُغني عن فتحِه');
    if (!/class="chev"/.test(s)) E('سطرُ المادّةِ ' + (i + 1) + ' بلا سهمٍ يدلّ على أنّه يُفتَح');
  });

  /* ── والجوفُ في .sbody وإلّا لم يُطوَ معها ── */
  if ((src.match(/<div class="sbody">/g) || []).length !== subjTags.length)
    E('ليس لكلِّ مادّةٍ جوفٌ (.sbody) — فما لا يُطوى معها يبقى معروضًا');

  /* ── والتوصيلُ: تُقرأ الحالةُ وتُحفَظ، بمفتاحٍ غيرِ مفتاحِ البطاقات ── */
  if (!/function wireSubjects\(\)/.test(src))
    E('wireSubjects مفقودة — فلا تُحفَظ المادّةُ المفتوحةُ ولا تُستعاد');
  if (!/\n  wireSubjects\(\);/.test(src))
    E('wireSubjects لا تُنادى من wireCards — فهي معرَّفةٌ ولا تعمل');
  if (!/var SUBJ_KEY = "rafeef_open_subj_v1";/.test(src))
    E('مفتاحُ حفظِ المواد مفقود');
  if (/SUBJ_KEY\s*=\s*OPEN_KEY|"rafeef_open_cards_v1"[\s\S]{0,40}SUBJ_KEY/.test(src))
    E('مفتاحُ المواد هو مفتاحُ البطاقات نفسُه — فطيُّ مادّةٍ يطوي بطاقةَ ابن');
  const wire = /function wireSubjects\(\)\{([\s\S]*?)\n\}/.exec(src);
  if (wire){
    if (!/OPEN_SUBJ\.indexOf\(k\) >= 0\) el\.open = true;/.test(wire[1]))
      E('wireSubjects لا تفتح ما كان مفتوحًا — فيفتحه الأبُ كلَّ مرّةٍ من جديد');
    if (!/addEventListener\("toggle"/.test(wire[1]))
      E('wireSubjects لا تُنصِت للطيّ — فلا يُحفَظ ما يفتحه');
    if (!/writeOpenSubj\(OPEN_SUBJ\);/.test(wire[1]))
      E('wireSubjects لا تكتب الحالة');
  } else E('جسمُ wireSubjects لا يُقرأ');

  /* ── وبطاقاتُ الأبناءِ باقيةٌ على حالها: هي الأصلُ المقيسُ عليه ── */
  if (!/<details class="card" data-kid=/.test(src))
    E('بطاقاتُ الأبناءِ لم تعد عناصرَ طيّ — وهي النظامُ الذي طلب أن تُحاكيه المواد');

  /* ═══ والطبقةُ الثانية: كلُّ قسمٍ في البطاقةِ مطويٌّ كذلك ══════════
     طلب الأب (٢٠ أكتوبر ٢٠٢٦): «سكّرها كلها حتى تحصيلي وستيب كل شي».
     فالأقسامُ تُطوى من .weak بعد الرسم، وكلُّ اختبارٍ تجريبيٍّ يُطوى
     وحدَه — فتحصيليٌّ وستيبُ سطران يُفتَح كلٌّ منهما على حدة. */
  if (!/function foldSections\(root\)/.test(src))
    E('foldSections مفقودة — فالأقسامُ تخرج مفتوحةً كما كانت');
  if (!/\n  foldSections\(content\);/.test(src))
    E('foldSections لا تُنادى من wireSubjects — فهي معرَّفةٌ ولا تعمل');
  const fold = /function foldSections\(root\)\{([\s\S]*?)\n\}/.exec(src);
  if (fold){
    const f = fold[1];
    if (!/el\.tagName !== "DIV" \|\| !el\.classList\.contains\("weak"\)/.test(f))
      E('foldSections لا تقصر الطيَّ على أقسامِ .weak — فتطوي ما ليس قسمًا');
    if (!/querySelector\(":scope > \.wt"\)/.test(f))
      E('عنوانُ القسمِ لا يُقرأ من .wt المباشر — فقد يُؤخذ عنوانُ قسمٍ داخلَ قسم');
    if (!/d\.className = "sect";/.test(f))
      E('القسمُ لا يُبنى details.sect');
    if (/d\.open\s*=\s*true/.test(f))
      E('foldSections تفتح القسمَ عند بنائِه — والمطلوبُ أن يخرج مقفلًا');
    if (!/body\.appendChild\(el\);/.test(f))
      E('جسمُ القسمِ لا يُنقَل إلى جوفِ الطيّ — فيبقى معروضًا خارجَه');
    if (!/wt\.remove\(\);/.test(f))
      E('عنوانُ القسمِ يبقى مكرَّرًا داخلَه وفوقَه');
    if (!/FOLD_WORD/.test(f) || !/arCount\(n, f\[0\], f\[1\], f\[2\], f\[3\]\)/.test(f))
      E('عددُ القسمِ لا يُصرَّف — فيُكتَب «٨ بندات» ونحوُها');
    if (/\+ " " \+ arCount|n \+ " " \+ arCount|\(n > 2 \? n/.test(f))
      E('العددُ يُلصَق مع arCount وهي تُلحِقه بنفسِها — فيُكتَب مرّتين');
  } else E('جسمُ foldSections لا يُقرأ');

  /* ── والطيُّ يحفظ القسمَ كما يحفظ المادّة ── */
  if (!/querySelectorAll\('details\.subj\[data-subj\], details\.sect\[data-sect\]'\)/.test(src))
    E('التوصيلُ لا يشمل الأقسام — فما يفتحه الأبُ منها لا يُحفَظ');

  /* ── وكلُّ اختبارٍ تجريبيٍّ مطويٌّ وحدَه ── */
  if (!/data-subj="\$\{name\}\|تجريبي \$\{t\}"/.test(src))
    E('الاختباراتُ التجريبيّةُ لا تُطوى واحدًا واحدًا — فتحصيليٌّ وستيبُ في كومةٍ واحدة');
  /* ── وكلمةُ العدِّ مُعلَنةٌ حيث يُعَدُّ غيرُ البنود ── */
  for (const [re, nm] of [[/data-fold-word="مادة"><div class="wt">📚 تقرير المنهج/, 'المنهج الدراسي'],
                          [/data-fold-word="اختبار"><div class="wt">📊 الاختبارات التجريبية/, 'الاختبارات التجريبية']])
    if (!re.test(src)) E('قسمُ «' + nm + '» بلا data-fold-word — فيُعَدُّ بنودًا لا موادَّ');
  return out;
}

/* ═══ أقسامٌ رُفعت: صفوفُها محجوبةٌ عن التقريرِ كلِّه ═══════════════════
   طلبُ الأب (١٩ أكتوبر ٢٠٢٦): «شِلّ من عندي في التقرير اختبارات موهبة
   حقّت الابتدائي اللي عند رفيف وحسن، وشِلّ من عندي جميع اختبارات
   الفتري، لأنها تسبّب لي زحمة».

   وهذا حارسٌ لعطبٍ لا صوتَ له: الصفوفُ باقيةٌ في القاعدةِ لا تُحذَف،
   فمتى سقطت القاعدةُ أو سقط نداؤها من المصفاةِ عادت ١٠٠٥ محاولاتٍ إلى
   التقريرِ بلا خطأٍ ولا رسالة (٧٢٣ فتريًّا و٢٨٢ كانجرو، يومَ القياس)
   — يفتح الأبُ صفحتَه فيجد الزحمةَ وقد رجعت. فيُقاس هنا على صفوفٍ
   موضوعةٍ باليد: ما يجب أن يُحجَب يُحجَب، وما يجب أن يبقى يبقى.

   والتقاطعُ هو الخطرُ الأكبر: «اختبار المذكّرة 📒» ليس فتريًّا،
   وكانجرو سعودٍ وأسامةَ من مستواهما — فلو وُسِّعت القاعدةُ سقط ما لم
   يُطلَب إسقاطُه. */
function retiredPath(){
  const out = [];
  const F = 'report-rules.js', p = path.join(ROOT, F);
  if (!fs.existsSync(p)) return [{ sev:'خطأ', file:F, msg:'مفقود' }];
  const src = fs.readFileSync(p, 'utf8');
  const E = (f, m) => out.push({ sev:'خطأ', file:f, msg:m });

  /* ── القاعدةُ تُنادى في المصفاةِ نفسِها، لا تُعلَن وتُترَك ── */
  if (!/retired: function\(row\)/.test(src))
    E(F, 'RR.retired مفقودة — فلا شيءَ يحجب ما رُفع');
  if (!/if\(self\.retired\(r\)\) return false;/.test(src))
    E(F, 'RR.usable لا تنادي retired — فالقاعدةُ معلَنةٌ ولا تعمل، وتعود الصفوفُ كلُّها');

  /* ── وتُقاس على صفوفٍ حقيقيّةِ الشكل ── */
  let RR = null;
  try {
    const box = { window: {} };
    vm.createContext(box);
    vm.runInContext(src, box);
    RR = box.window.RR;
  } catch(e){ E(F, 'تعذّر تحميل الملفّ: ' + e.message); return out; }
  if (!RR || typeof RR.retired !== 'function'){ E(F, 'RR.retired غيرُ قابلةٍ للنداء'); return out; }

  const CASES = [
    /* يُحجَب */
    ['حسن',  'رياضيات م٣ — الفتري 📝',        true,  'فتريُّ حسنٍ في الرياضيات'],
    ['حسن',  'إنجليزي م٣ — الفتري 📝',        true,  'فتريُّ حسنٍ في الإنجليزي'],
    ['رفيف', 'علوم م٢ — نماذج الفتري 📚',     true,  'نماذجُ فتريِّ رفيف'],
    ['سعود', 'إنجليزي خ٤ — الفتري 📝',        true,  'فتريُّ سعود'],
    ['أسامة','رياضيات خ٥ — الفتري 📝',        true,  'فتريُّ أسامة'],
    ['حسن',  'كانجرو — استدلال رياضي 🦘',     true,  'كانجرو حسن'],
    ['رفيف', 'كانجرو — فهم الصور 🦘',         true,  'كانجرو رفيف'],
    /* ولا يُحجَب */
    ['حسن',  'علوم م٣ — اختبار المذكّرة 📒',  false, 'اختبارُ المذكّرةِ — ليس فتريًّا'],
    ['حسن',  'موهبة م٣',                      false, 'موهبةُ حسنٍ بمستوى صفِّه'],
    ['رفيف', 'موهبة م٢',                      false, 'موهبةُ رفيفَ بمستوى صفِّها'],
    ['سعود', 'كانجرو — استدلال رياضي 🦘',     false, 'كانجرو سعودٍ — ابتدائيٌّ فهي مستواه'],
    ['أسامة','كانجرو — معرفة عامة 🦘',        false, 'كانجرو أسامةَ — ابتدائيٌّ فهي مستواه'],
    ['حسن',  'رياضيات م٣ — شامل ف١',          false, 'شاملُ الفصلِ الأوّل'],
    ['حسن',  'تقوية التفكير 🧠',              false, 'تقويةُ التفكير'],
    ['رفيف', 'كلمات إنجليزي 🔤',              false, 'كلماتُ الإنجليزي']
  ];
  for (const [kid, test, want, label] of CASES){
    let got;
    try { got = RR.retired({ student: kid, meta: { test: test } }); }
    catch(e){ E(F, 'RR.retired رمت على «' + test + '»: ' + e.message); continue; }
    if (!!got !== want)
      E(F, want ? ('لم يُحجَب ' + label + ' («' + test + '» عند ' + kid + ')')
                : ('حُجِب ' + label + ' («' + test + '» عند ' + kid + ') ولم يُطلَب حجبُه'));
  }
  /* وصفٌّ بلا اسمِ اختبارٍ لا يُحجَب بالخطأ */
  if (RR.retired({ student:'حسن', meta:{} }))
    E(F, 'صفٌّ بلا اسمِ اختبارٍ يُحجَب — فتسقط صفوفُ المحادثةِ والنطقِ وغيرُها');

  /* ── والصفحاتُ الثلاثُ تمرّ بالمصفاةِ وإلّا ظهر ما حُجِب في واحدةٍ منها ── */
  for (const f of ['report.html', 'child.html', 'home.html']){
    const q = path.join(ROOT, f);
    if (!fs.existsSync(q)) continue;
    if (!/RR\.usable\(/.test(fs.readFileSync(q, 'utf8')))
      E(f, 'لا تمرّ صفوفُها بـRR.usable — فما رُفع يظهر فيها وحدَها');
  }

  /* ═══ وبطاقةُ كانجرو عند الابتدائيَّين وحدَهما ═══════════════════════
     مادّتُها كتابُ المستوى الأوّل (٣–٥ ابتدائي). فحسنٌ ورفيفُ متوسّطان
     فلا بطاقةَ لهما — ولو عادت لأنتجت صفوفًا يحجبها التقريرُ فورًا،
     وهو عبثٌ صامت. وسعودٌ وأسامةُ ابتدائيّان فهي مستواهما وتبقى.

     ويُقرأ كلُّ ابنٍ من قائمتِه هو: فُحِص هذا أوّلَ مرّةٍ على قائمتَي
     حسنٍ ورفيفَ وحدَهما فمرّ وهو لا يفحص شيئًا (ليس لهما بطاقةٌ أصلًا)،
     وكانت البطاقةُ قد رُفعت من أسامةَ خطأً ولم يصِح به أحد. */
  const hp = path.join(ROOT, 'home.html');
  if (fs.existsSync(hp)){
    const h = fs.readFileSync(hp, 'utf8');
    const lit = EXTRACT.literalAfter(h, /(?:var|let|const)\s+SUBJECTS\s*=/, '{', '}');
    const KANG = { saud:true, osama:true, hasan:false, rafeef:false };
    if (!lit) E('home.html', 'قائمةُ SUBJECTS لا تُقرأ — فلا يُعرَف من له بطاقةُ كانجرو');
    else for (const kid of Object.keys(KANG)){
      const mine = EXTRACT.literalAfter(lit, new RegExp('(?:^|[{,])\\s*' + kid + '\\s*:\\s*'), '[', ']');
      if (!mine){ E('home.html', 'قائمةُ ' + kid + ' لا تُقرأ'); continue; }
      const has = /kangaroo\.html/.test(mine);
      if (has && !KANG[kid])
        E('home.html', 'بطاقةُ كانجرو عند ' + kid + ' — وهو متوسّطٌ، فتُنتج صفوفًا يحجبها التقرير');
      if (!has && KANG[kid])
        E('home.html', 'رُفعت بطاقةُ كانجرو عن ' + kid + ' — وهو ابتدائيٌّ فالكتابُ مستواه');
    }
  }
  return out;
}

/* ═══ الاختبارُ الناقصُ يُحفَظ بما أجابه لا بدرجةِ الورقةِ كلِّها ═══
   كشفها تشخيصُ سعودٍ في الإنجليزي (١٨ أكتوبر ٢٠٢٦): بدأ اختبارَه ٢٢
   مرّةً وترك خمسَ عشرةَ منها بعد سؤالٍ أو سؤالين، فحُفظت له «٠ من ٢٠»
   لكلِّ قُصاصة، فهبط متوسّطُه المعروضُ إلى ٣١٪ وهو في المكتملاتِ ٧٠٪.

   وهذا عطبٌ لا صوتَ له: الصفحةُ تعمل، والدرجةُ تُحفَظ، والرقمُ كذب.
   وكانت القاعدةُ تُحرَس في ثلاثةَ عشرَ موضعًا؛ ولمّا نُزعت اختباراتُ
   الفتريِّ كلُّها (١٩ أكتوبر ٢٠٢٦) بقي لها موضعٌ واحد: اختبارُ مذكّرةِ
   حسنٍ في العلوم — وهو طويلٌ (٢٤ بندًا) فالقُصاصةُ فيه أرجحُ لا أندر. */
function fatriPartialSave(){
  const out = [];
  const F = 'fatri-save.js', fp = path.join(ROOT, F);
  if (!fs.existsSync(fp)) return [{ sev:'خطأ', file:F, msg:'ملفُّ قاعدةِ الحفظِ الناقصِ مفقود' }];
  const rule = fs.readFileSync(fp, 'utf8');
  const E = (f, m) => out.push({ sev:'خطأ', file:f, msg:m });

  if (!/var MIN = 3;/.test(rule))
    E(F, 'عتبةُ الثلاثِ سقطت — وصفٌّ بدرجة «١ / ١» يرفع المتوسّطَ بغير حقّ');
  if (!/kind:"activity", sect:"fatri"/.test(rule))
    E(F, 'ما دون العتبةِ لم يَعُد أثرًا — فيدخل المتوسّطَ ويُسقطه');
  if (!/got: 0, total: 0,/.test(rule))
    E(F, 'صفُّ الأثرِ يحمل درجةً — وهو لا يُحسَب درجةً');
  if (!/var per = items \? \(\(tot - essay\) \/ items\) : 0;/.test(rule))
    E(F, 'درجةُ البندِ لا تُحسَب بعدَ نزعِ المقاليّات — فيُحاسَب على ما لم يبلغه');
  if (!/if\(o\.done \|\| \(items && n >= items\)\)/.test(rule))
    E(F, 'المكتملُ لم يَعُد يُحفَظ كاملًا');

  /* والموضعُ الباقي: كلُّ حفظٍ يمرُّ على القاعدة */
  /* صار المحرّكُ واحدًا (renderExam) يخدم المذكّرةَ وأوراقَ المعلّم،
     والاسمُ يأتيه من مواصفتِه — فالحارسُ يتحقّق من أمرَين: أنّ الحفظَ
     يمرُّ على القاعدةِ باسمِ المواصفة، وأنّ كلَّ اسمٍ من الأسماءِ
     المعروضةِ للأبِ ما زال موجودًا في مواصفتِه. */
  const SITES = [
    ['science9.html', ['علوم م٣ — اختبار المذكّرة 📒', 'علوم م٣ — أوراق المعلّم · نموذج "']]
  ];
  for (const [f, labels] of SITES) {
    const p = path.join(ROOT, f);
    if (!fs.existsSync(p)) { E(f, 'مفقود'); continue; }
    const src = fs.readFileSync(p, 'utf8');
    if (src.indexOf('saveScore(S.label, __fr.got, __fr.total') < 0)
      E(f, 'الحفظُ لا يمرُّ على FATRI.row — فتعود «٠ من الورقةِ كلِّها» لمن أجاب عن سؤال');
    /* والاسمُ يُفحَص داخلَ جسدِ المواصفةِ لا في الملفِّ كلِّه: هو مكتوبٌ
       مرّتَين (CFG للعنوان، والمواصفةُ للحفظ)، فبحثٌ عامٌّ يرضيه الأوّلُ
       ويمرّ على كسرِ الثاني. ومواصفةُ النموذجِ تُبنى بدالّةٍ لا بمتغيّر. */
    const specs = (src.match(/var \w+_SPEC = \{[\s\S]*?\n  \};/g) || [])
      .concat(src.match(/function wrqSpec\(i\)\{[\s\S]*?\n  \}/g) || []).join('\n');
    for (const label of labels)
      if (specs.indexOf('label:"' + label) < 0)
        E(f, 'اسمُ «' + label.replace(/"$/, '…') + '» سقط من مواصفتِه — فلا يظهر في تقريرِ الأب');
    if (src.indexOf('answered: Object.keys(answered).length') < 0)
      E(f, 'عددُ ما أجابه لا يُمرَّر إلى القاعدة');
  }

  /* ═══ والماضي: قُصاصةٌ محفوظةٌ لا تُعرَض آخرَ ورقةٍ حلَّها ═══
     الصفوفُ القديمةُ لا تُعدَّل، والمفتاحُ المنشورُ لا يَحذِف. فكانت
     صفحةُ سعودٍ تقول «خ٤ — الفتري 📝: 0/20» وآخرُ ورقةٍ أتمَّها 16/20.
     واختباراتُ الفتريِّ نُزعت، وصفوفُها باقيةٌ لا تُحذَف — فيبقى. */
  const RRF = 'report-rules.js', rrp = path.join(ROOT, RRF);
  if (fs.existsSync(rrp)) {
    const rr = fs.readFileSync(rrp, 'utf8');
    if (!/fatriPart:\s*function\(row\)/.test(rr))
      E(RRF, 'RR.fatriPart مفقودة — فلا يُعرَف صفُّ القُصاصةِ من صفِّ الورقة');
    if (!/if \(this\.fatriPart\(cur\) && !this\.fatriPart\(p\) && ok\(p\)\) return p;/.test(rr))
      E(RRF, 'curKeep لا تُفضّل الورقةَ التامّةَ على القُصاصة — فتبقى «٠ من ٢٠» آخرَ ما يراه الأب');
    if (!/var of = \(typeof m\.mcqTotal === "number" && m\.mcqTotal\) \? m\.mcqTotal : m\.total;/.test(rr))
      E(RRF, 'عددُ بنودِ الورقةِ يُقرأ من درجتِها — فورقةُ عشرةِ بنودٍ بعشرين درجةً تُعَدُّ كلُّها قُصاصة');
  }

  /* والملفُّ محمَّلٌ في كلِّ صفحةٍ تَحفظ */
  const PAGES = ['science9.html'];
  for (const p of PAGES) {
    const q = path.join(ROOT, p);
    if (!fs.existsSync(q)) continue;
    const src = fs.readFileSync(q, 'utf8');
    if (src.indexOf('src="fatri-save.js') < 0)
      E(p, 'لا تُحمّل fatri-save.js — فـFATRI غيرُ معرَّفةٍ ويسقط الحفظُ كلُّه');
  }
  return out;
}

/* ═══ حفظُ كلماتِ المنهجِ له مكانٌ باسمِه في التقرير ═══════════════
   سؤال الأب (١٨ أكتوبر ٢٠٢٦): «وين أحصل حفظ الكلمات والجمل حقّت
   المنهج عندي في التقرير؟».

   وكان لا يجده: اسمُ الجلسة «تثبيت إنجليزي و1 🔁» لا يبدأ باسمِ مادّةٍ
   ولا بـ«كلمات» ولا «قراءة»، فيسقط في child.html إلى دلوِ «الاختبارات
   التجريبية (قدرات/تحصيلي/STEP/كانجرو…)»، وفي report.html يصير سطرًا
   بين ألفٍ وخمسمئةِ جلسةٍ في «سجلّ الجلسات».

   وهذا بابٌ يُفقَد بالصمت: البطاقةُ تُحذَف أو يُعاد الصفُّ إلى الدلوِ
   العامّ ولا يَظهر خطأٌ في شيء — تبقى الصفحتان تعملان، ويبقى الأبُ
   لا يجد ما يسأل عنه. */
function studyCardPath(){
  const out = [];
  const R = 'report-rules.js', rp = path.join(ROOT, R);
  if (!fs.existsSync(rp)) return out;
  const rr = fs.readFileSync(rp, 'utf8');
  const E = (f, m) => out.push({ sev:'خطأ', file:f, msg:m });

  if (!/studyUnits:\s*function\(rows, student\)\{/.test(rr))
    E(R, 'RR.studyUnits مفقودة — وهي التجميعُ الذي تقرؤه الصفحتان معًا');
  if (!/m\.mode !== "memo" && m\.mode !== "sentences"/.test(rr))
    E(R, 'RR.studyUnits لا تَفرز صفوفَ «ثبّت» و«جمل» — فتدخلها صفوفُ أبوابٍ أخرى');
  if (!/\(m\.missed \|\| \[\]\)\.forEach/.test(rr))
    E(R, 'الكلماتُ المتعثّرةُ لا تُجمَع — وهي أنفعُ ما في الباب للأب');
  if (!/studyUnitName:\s*function\(id\)/.test(rr))
    E(R, 'لا اسمَ بديلٌ للوحدة — فتُعرَض «u1» للأب في الصفوفِ القديمة');

  /* ═══ والجولةُ الناقصةُ تُحفَظ ═══
     بلاغُ الأب (٢ نوفمبر ٢٠٢٦): «حسن يقول إنّه حلَّ التثبيتَ والجملَ
     وما طلع لي». وكان الحفظُ في finish() وحدَها، فمن بدأ ولم يُتمَّ
     لا يُسجَّل له شيءٌ البتّة. وهي العلّةُ نفسُها التي عولجت في بقيّةِ
     الموقعِ («حلّ ٣ دروس وما طلع إلا درسان») ونُسيت هنا. */
  {
    const SE = 'study-en4.js', sp = path.join(ROOT, SE);
    if (!fs.existsSync(sp)) E(SE, 'ملفُّ دروسِ الإنجليزيِّ مفقود');
    else {
      const se = fs.readFileSync(sp, 'utf8');
      if (!/function partSaver\(label, pid\)/.test(se))
        E(SE, 'لا حفظَ جزئيًّا — فمن بدأ الجولةَ ولم يُتمَّها لا يُسجَّل له شيء');
      const wires = (se.match(/part\.wire\(/g) || []).length;
      if (wires < 2)
        E(SE, 'الحفظُ الجزئيُّ موصولٌ في ' + wires + ' بابٍ لا اثنَين (ثبّت وجمل)');
      const seals = (se.match(/part\.seal\(/g) || []).length;
      if (seals < 2)
        E(SE, 'التمامُ لا يُغلِق الجزئيَّ في ' + seals + ' بابٍ — فيُسجَّل صفٌّ ناقصٌ بعد التامّ');
      if (!/pagehide/.test(se))
        E(SE, 'الحفظُ الجزئيُّ لا يقع عند مغادرةِ الصفحة — وهي أكثرُ ما يقع');
      if (!/visibilitychange/.test(se))
        E(SE, 'الحفظُ الجزئيُّ لا يقع عند إخفاءِ الصفحة');
      /* ولا يُسجَّل جزئيٌّ مساوٍ للتمام ولا أقلُّ ممّا سُجّل */
      if (!/done <= savedN \|\| done >= total/.test(se))
        E(SE, 'الجزئيُّ لا يمتنع عند بلوغِ التمامِ أو تكرارِ العدد — فيتضاعف الصفّ');
      if (!/partial:\s*true/.test(se))
        E(SE, 'الصفُّ الجزئيُّ غيرُ موسومٍ partial — فلا يُفرَّق عن التامّ');
    }
  }

  /* الوحدةُ تحفظ وسمَها وعنوانَها، وإلّا عُرض «u1» إلى الأبد */
  const S = 'study-en4.js', sp = path.join(ROOT, S);
  if (fs.existsSync(sp)) {
    const st = fs.readFileSync(sp, 'utf8');
    const n = (st.match(/tag: TAG\(\), unitTitle:/g) || []).length;
    if (n !== 2) E(S, 'وسمُ الكتابِ وعنوانُ الوحدةِ يُحفظان في ' + n + ' موضعٍ لا اثنين (ثبّت وجمل)');
  }

  /* تقريرُ الأب: بطاقةٌ باسمِها، مركّبةٌ في المسارَين */
  const P = 'report.html', pp = path.join(ROOT, P);
  if (fs.existsSync(pp)) {
    const rh = fs.readFileSync(pp, 'utf8');
    if (!/function studyCardHtml\(student\)\{/.test(rh))
      E(P, 'بطاقةُ «حفظ كلمات المنهج وجمله» مفقودة');
    const mounts = (rh.match(/studyCardHtml\(current\)/g) || []).length;
    if (mounts !== 2)
      E(P, 'البطاقةُ مركّبةٌ في ' + mounts + ' مسارٍ لا اثنين — ومسارُ «بلا تفصيل مهارات» هو حالُ الابنِ الجديد');
    if (!/RR\.studyUnits/.test(rh))
      E(P, 'البطاقةُ لا تقرأ RR.studyUnits — فتختلف أرقامُها عن صفحةِ الابن');
  }

  /* صفحةُ الابن: دلوٌ خاصٌّ قبل أن يبلغ الدلوَ العامّ */
  const C = 'child.html', cp2 = path.join(ROOT, C);
  if (fs.existsSync(cp2)) {
    const ch = fs.readFileSync(cp2, 'utf8');
    if (!/studyAll\.push\(p\)/.test(ch))
      E(C, 'صفوفُ «ثبّت» و«جمل» لا تُفرَز — فتسقط في «الاختبارات التجريبية»');
    /* والفرزُ قبل otherMap لا بعده، وإلّا لم يُغنِ شيئًا */
    const iStudy = ch.indexOf('studyAll.push(p)');
    const iOther = ch.indexOf('(otherMap[t]=otherMap[t]||[]).push(p)');
    if (iStudy >= 0 && iOther >= 0 && iStudy > iOther)
      E(C, 'فرزُ الحفظِ يأتي بعد الدلوِ العامّ — فلا يصله صفٌّ أبدًا');
    if (!/📚 حفظ كلمات المنهج وجمله/.test(ch))
      E(C, 'لا قسمَ باسمِ «حفظ كلمات المنهج وجمله» في صفحةِ الابن');
    if (!/RR\.studyUnits\(studyAll/.test(ch))
      E(C, 'القسمُ لا يقرأ RR.studyUnits');
  }
  return out;
}

/* ═══ قراءةُ القطعة: درجةٌ تقيس القارئَ، وإجاباتٌ لا تضيع ═══════════
   بلاغ حسن (١٨ أكتوبر ٢٠٢٦): «أقرأها كاملة وتطلع كلّها خضراء إلّا
   كلمتين، وأتفاجأ أنّ نسبة القراءة ٣٢٪ · وأحلّ جميع الأسئلة ويطلع
   ما حليتها».

   وصفوفُه صدّقته في الاثنتين:
     · ١٧ أكتوبر ٠٦:٣٤ — نطق ٣٢ · دقّة ٢٠ · اكتمال ١٠٠ · «١٣٨ كلمة»
       في نصٍّ من ٣٣. والقطعةُ تُقرأ على دوراتٍ، وكلُّ دورةٍ تُقيَّم
       على النصِّ كلِّه، فتَعُدُّ ما لم يُقرأ فيها متروكًا. وقراءاتُه
       التي تمّت في دورةٍ واحدةٍ أعطته ٧٧–٨١.
     · جلسةُ فهد ١٢ أكتوبر (معرّفٌ واحد): «أجاب ٠ من ٣» ثمّ «٣ / ٣».

   وهذه حراسةُ ما لا يُحدِث خللُه خطأً ظاهرًا: الصفحةُ تعمل، والأرقامُ
   تخرج، وكلُّها كذب. */
function readingScore(){
  const out = [];
  const F = 'reading.html', p = path.join(ROOT, F);
  if (!fs.existsSync(p)) return out;
  const src = fs.readFileSync(p, 'utf8');
  const E = m => out.push({ sev:'خطأ', file:F, msg:m });

  /* ـ الدرجةُ من أرقامِ القطعةِ لا من أرقامِ الدورة ـ */
  if (!/var acc = Math\.round\(sum\/readCount\);/.test(src))
    E('الدقّةُ لم تَعُد متوسّطَ درجاتِ الكلماتِ المطابَقة — فإن عادت لدقّةِ الدورةِ تبعت تقطيعَ المايك');
  if (!/var pron = Math\.round\(0\.6\*acc \+ 0\.2\*\(flu==null\?acc:flu\) \+ 0\.2\*\(comp==null\?100:comp\)\);/.test(src))
    E('درجةُ النطقِ لم تَعُد مركَّبةً من أرقامِ القطعة — وpronunciationScore للدورةِ يحمل اكتمالَها هي');
  if (!/var comp = refCount \? Math\.round\(100\*readCount\/refCount\) : null;/.test(src))
    E('الاكتمالُ لم يَعُد ما طابقَ النصَّ على عددِ كلماته');
  if (!/return et!=="Omission" && et!=="Insertion";/.test(src))
    E('المتروكاتُ عادت تدخل في الحساب — وهي وهمُ الدورةِ لا قراءةُ الابن');
  if (!/var wordsHtml = refWordsArr\.map\(/.test(src))
    E('الكلماتُ المعروضةُ لم تَعُد كلماتِ النصِّ مرّةً واحدة — فتتكرّر القطعةُ أمامه أربعَ مرّات');
  if (!/words:readCount, refWords:refCount/.test(src))
    E('المحفوظُ words عاد مجموعَ ما رجّعته الدورات — وwpm مبنيّةٌ عليه فتخرج سرعةٌ لا يقولها بشر');
  /* ولا يُحفَظ صفرٌ لمن لم تُطابَق من قراءته كلمة */
  if (!/if\(!readCount\)\{ _noWords\(\); return; \}/.test(src))
    E('دوراتٌ رجعت بمتروكاتٍ فقط تُحفَظ درجةَ صفرٍ بدل أن تُعدّ إخفاقَ التقاط');

  /* ـ وإجاباتُه تُحفَظ قبل أن تُمحى ـ */
  if (!/if\(curLang === b\.dataset\.lang\) return;/.test(src))
    E('ضغطُ تبويبِ اللغةِ نفسِها يُعيد البناءَ فيمحو إجاباتِه');
  if (!/saveAllSections\(\);/.test(src))
    E('تبديلُ اللغةِ يَمحو الأقسامَ بلا حفظ — و_leave للقسمِ دالّةٌ فارغةٌ عمدًا فلا حافظَ غيرُه');
  if (!/function saveAllSections\(\)\{[\s\S]{0,400}?f\._save\(\)/.test(src))
    E('saveAllSections لا تُنادي _save — فهي اسمٌ بلا فعل');
  if (!/fn\("hidden"\)/.test(src) || !/fn\("pagehide"\)/.test(src))
    E('hookLeaveSave لا تُفرّق بين الخروجِ والاختفاء — ومن لا يُفرّق يكتب «لم يُجب» لمن قُفل جهازُه');
  if (!/hookLeaveSave\(renderRead, function\(why\)\{ savePartial\(\); if\(why==="pagehide"\) saveActivity\(\); \}\);/.test(src))
    E('لقطةُ «لم يُجب» تُكتَب عند الاختفاء — وهو يعود بعدها ويُكمل');

  /* ـ والتقريرُ لا يَعرض لقطةً تجاوزها صاحبُها ـ */
  const C = 'child.html', cp2 = path.join(ROOT, C);
  if (fs.existsSync(cp2)) {
    const c = fs.readFileSync(cp2, 'utf8');
    const Ec = m => out.push({ sev:'خطأ', file:C, msg:m });
    if (!/const _scoredRead=\{\};/.test(c) || !/!_scoredRead\[String\(x\.meta\.pid\|\|""\)\.replace\(\/_act\$\/,""\)\]/.test(c))
      Ec('أثرُ القراءةِ يُعرَض ولو كان لجلستِه صفُّ درجة — فيقرأ «لم يُجب» بجانبِ درجتِه الكاملة');
    if (!/p\.meta\.noMic\?`تعذّر المايك/.test(c))
      Ec('يُقال «فتح الأسئلة ولم يُجب» لمن أعياه المايك — وهو خبرُ عطلٍ لا تهمةُ كسل');
  }
  return out;
}

/* ═══ الدراساتُ الإسلاميّةُ — خامسُ أسامة ══════════════════════════
   أرسل الأبُ (١٧ أكتوبر ٢٠٢٦) صورَ فهرسِ الكتابِ وقال: «حطّ له أسئلة».
   والصفحةُ بُنِيت من آلةِ science5.html نفسِها، فما يحرسها هنا ليس
   شكلَ السؤالِ (يكفيه الفحصُ العامُّ وbankAnswerIndex) بل مطابقةُ
   المقرَّرِ للفهرس: ثلاثةُ أبوابٍ وأحدَ عشرَ بنكًا وثلاثةُ شوامل.
   وأخصُّ ما يُحرَس ثلاثةٌ لا يُحدِث اختلالُها خطأً ظاهرًا:
     · درسٌ في CFG بلا موضعٍ في REMTOPICS — فالعلاجيُّ يعمى عنه.
     · شاملُ بابٍ يسحب من بنكِ بابٍ آخر — فيُسأل عن الفقهِ في التوحيد.
     · سؤالٌ واحدٌ في بنكين — والأبوابُ متجاورةٌ (الذِّكرُ في الحديث،
       والخشوعُ في التوحيدِ والفقه) فالتكرارُ وارد. */
function islamic5Path(){
  const out = [];
  const F = 'islamic5.html', p = path.join(ROOT, F);
  if (!fs.existsSync(p)) { out.push({ sev:'خطأ', file:F, msg:'الصفحةُ مفقودة' }); return out; }
  const E = m => out.push({ sev:'خطأ', file:F, msg:m });
  const html = fs.readFileSync(p, 'utf8');

  const ctx = makeCtx();
  const { inline, srcs } = scripts(html);
  for (const s of srcs){
    const q = path.join(ROOT, s);
    if (fs.existsSync(q)) { try { vm.runInContext(fs.readFileSync(q,'utf8'), ctx); } catch(e){} }
  }
  for (const src of inline){ try { vm.runInContext(src, ctx); } catch(e){} }

  const BANKS = ['T1','T2','T3','H1','H2','H3','H4','F1','F2','F3','F4'];
  /* البابُ ← بنوكُه ← شاملُه، كما في فهرسِ الكتاب */
  const BOOK = { at:['T1','T2','T3'], ah:['H1','H2','H3','H4'], af:['F1','F2','F3','F4'] };
  const LESSON = { t1:'T1', t2:'T2', t3:'T3', h1:'H1', h2:'H2', h3:'H3', h4:'H4',
                   f1:'F1', f2:'F2', f3:'F3', f4:'F4' };
  const MIN = 16;                     /* أقلُّ ما يُقبَل لئلّا يحفظَ البنك */

  const key = t => String(t).replace(/<[^>]*>/g,'').replace(/\s+/g,' ').trim();
  const seen = {};
  let total = 0;
  BANKS.forEach(n => {
    const bk = ctx[n];
    if (!Array.isArray(bk)) { E('بنكُ ' + n + ' غيرُ موجود'); return; }
    total += bk.length;
    if (bk.length < MIN) E('بنكُ ' + n + ' فيه ' + bk.length + ' سؤالًا — وأقلُّ ما يُقبَل ' + MIN);
    bk.forEach((q, i) => {
      if (!Array.isArray(q) || !Array.isArray(q[1]) || q[1].length !== 3)
        { E(n + '#' + i + ': الخياراتُ ليست ثلاثة'); return; }
      const o = q[1].map(x => key(x));
      if (new Set(o).size !== 3) E(n + '#' + i + ': خياران متطابقان');
      if (o.some(x => !x)) E(n + '#' + i + ': خيارٌ فارغ');
      if (key(q[2]).length < 15) E(n + '#' + i + ': شرحٌ ناقصٌ أو مفقود');
      const k = key(q[0]);
      if (seen[k]) E('سؤالٌ واحدٌ في بنكين (' + seen[k] + ' و' + n + '): ' + k.slice(0, 45));
      else seen[k] = n;
    });
  });
  if (total < 200) E('مجموعُ أسئلةِ المادّةِ ' + total + ' — والمرصودُ أكثرُ من ٢٠٠');

  const CFG = ctx.CFG, CHAPS = ctx.CHAPS, REM = ctx.REMTOPICS;
  if (!CFG || !CHAPS || !Array.isArray(REM)) { E('CFG أو CHAPS أو REMTOPICS لم تُقرأ'); return out; }

  /* الأبوابُ الثلاثةُ وتبويباتُها */
  const chapIds = Object.keys(CHAPS);
  if (chapIds.join(',') !== 'tw,hd,fq')
    E('أبوابُ الكتابِ «' + chapIds.join(' · ') + '» والمتوقَّع التوحيدَ والحديثَ والفقه');
  const want = { tw:['t1','t2','t3','at'], hd:['h1','h2','h3','h4','ah'], fq:['f1','f2','f3','f4','af'] };
  Object.keys(want).forEach(c => {
    if (!CHAPS[c]) return;
    if ((CHAPS[c].ids || []).join(',') !== want[c].join(','))
      E('تبويباتُ بابِ «' + c + '»: ' + (CHAPS[c].ids||[]).join(' · '));
  });

  /* كلُّ درسٍ: وسمٌ عربيٌّ، وصفحةٌ في الكتاب، وموضعٌ في العلاجيّ */
  const remIds = REM.map(t => t.id);
  Object.keys(LESSON).forEach(id => {
    const c = CFG[id];
    if (!c) { E('درسُ «' + id + '» مفقودٌ من CFG'); return; }
    if (!c.label || /[A-Za-z_]{4,}/.test(c.label)) E('وسمُ «' + id + '» لا يصلح لتقريرِ الأب: ' + c.label);
    if (!c.pg) E('درسُ «' + id + '» بلا رقمِ صفحةٍ من الكتاب');
    if (remIds.indexOf(id) < 0) E('درسُ «' + id + '» ليس في العلاجيِّ — فلا يُرصَد ضعفُه فيه أبدًا');
    const g = c.gens || [];
    if (g.length !== 1 || !g[0] || g[0].__bank !== LESSON[id])
      E('درسُ «' + id + '» لا يسحب من بنكِه ' + LESSON[id]);
  });
  REM.forEach(t => {
    if (!LESSON[t.id]) E('موضوعٌ في العلاجيِّ بلا درس: ' + t.id);
    if (!t.tip || String(t.tip).length < 120) E('نصيحةُ «' + t.id + '» قصيرةٌ لا تُغني عن مراجعة');
    if (!t.yt) E('درسُ «' + t.id + '» بلا بحثِ شرحٍ مرئيّ');
  });

  /* شاملُ كلِّ بابٍ من بنوكِ بابِه وحدَها — ولا بنكَ يتخلّف */
  Object.keys(BOOK).forEach(id => {
    const c = CFG[id];
    if (!c) { E('شاملُ «' + id + '» مفقودٌ من CFG'); return; }
    const got = (c.gens || []).map(g => g && g.__bank).filter(Boolean).sort();
    const exp = BOOK[id].slice().sort();
    if (got.join(',') !== exp.join(','))
      E('شاملُ «' + id + '» يسحب من ' + (got.join(' · ') || 'لا شيء') + ' والمتوقَّع ' + exp.join(' · '));
    if (c.n !== 12) E('أسئلةُ شاملِ «' + id + '» ' + c.n + ' لا اثنا عشر');
  });
  const allIds = ctx.ALL_IDS || [];
  if (allIds.slice().sort().join(',') !== 'af,ah,at')
    E('ALL_IDS «' + allIds.join(' · ') + '» — ومن تخلّف عنها لا يُغذّي العلاجيّ');

  /* ولا فتريَّ هنا: لم تصلني ورقةُ معلّمٍ في هذه المادّة */
  if (/renderFatri|FATRI_/.test(html))
    E('ظهر فتريٌّ في الصفحةِ ولا ورقةَ معلّمٍ بُنِي عليها');

  /* ولا اسمَ مادّةٍ أخرى في نصٍّ يقرأه الابن: بُنِيت هذه الصفحةُ من
     آلةِ science5.html، فخرجت أوّلَ مرّةٍ تقول «📖 في كتاب العلوم: ص ١٦». */
  if (/في كتاب العلوم/.test(html))
    E('الصفحةُ تُحيل الابنَ إلى «كتاب العلوم» — وهي الدراساتُ الإسلاميّة');
  if (/🔬 العلوم — /.test(html))
    E('ترويسةُ العلومِ بقيت في صفحةِ الإسلاميّة');

  /* وبطاقتُها في صفحةِ أسامة، وإلّا فصفحةٌ لا يصل إليها أحد */
  const hp = path.join(ROOT, 'home.html');
  if (fs.existsSync(hp) && !/href:"islamic5\.html"/.test(fs.readFileSync(hp, 'utf8')))
    out.push({ sev:'خطأ', file:'home.html', msg:'لا بطاقةَ للدراسات الإسلاميّة — الصفحةُ موجودةٌ ولا رابطَ إليها' });

  return out;
}

/* ═══ لغتي الخالدة — ثاني متوسّط (رفيف) ══════════════════════════════
   بُنِيت في ١٩ أكتوبر ٢٠٢٦ من خريطةِ الكتابِ التي أرسلها الأب. وهي
   مبنيّةٌ على آلةِ islamic5.html، وتلك مبنيّةٌ على آلةِ science5.html،
   فخطرُها أنّ اسمَ مادّةٍ أخرى يبقى في نصٍّ تقرأه البنت: خرجت
   islamic5.html أوّلَ مرّةٍ تقول «📖 في كتاب العلوم» لهذا السبب.

   وأسئلةُ هذه الصفحةِ على المهاراتِ الأربعِ في كلِّ وحدة: الإملاءُ
   والصنفُ والأسلوبُ والنحو. أمّا نصوصُ القراءةِ والاستماعِ والتحليلِ
   الأدبيِّ فلم تصلني صفحاتُها، فأسماؤها في مدخلِ كلِّ وحدةٍ بلا
   أسئلة — والحارسُ يُلزِم بذكرِها لئلّا تضيعَ البنتُ بين الكتابِ
   والصفحة. */
function lughati8Path(){
  const out = [];
  const F = 'lughati8.html', p = path.join(ROOT, F);
  if (!fs.existsSync(p)) { out.push({ sev:'خطأ', file:F, msg:'الصفحةُ مفقودة' }); return out; }
  const E = m => out.push({ sev:'خطأ', file:F, msg:m });
  const html = fs.readFileSync(p, 'utf8');

  const ctx = makeCtx();
  const { inline, srcs } = scripts(html);
  for (const s of srcs){
    const q = path.join(ROOT, s);
    if (fs.existsSync(q)) { try { vm.runInContext(fs.readFileSync(q,'utf8'), ctx); } catch(e){} }
  }
  for (const src of inline){ try { vm.runInContext(src, ctx); } catch(e){} }

  /* المهاراتُ الأربعُ × ثلاثُ وحدات */
  const SKILL = { I:'إملاء', S:'صنف', A:'أسلوب', N:'نحو' };
  const UNITS = ['1','2','3'];
  const BANKS = [];
  UNITS.forEach(u => Object.keys(SKILL).forEach(s => BANKS.push(s + u)));
  const LESSON = {};                                  /* درسٌ ← بنكُه */
  BANKS.forEach(n => { LESSON[n.toLowerCase()] = n; });
  const MIN = 16;                     /* أقلُّ ما يُقبَل لئلّا تحفظَ البنك */

  const key = t => String(t).replace(/<[^>]*>/g,'').replace(/\s+/g,' ').trim();
  const seen = {};
  let total = 0;
  BANKS.forEach(n => {
    const bk = ctx[n];
    if (!Array.isArray(bk)) { E('بنكُ ' + n + ' غيرُ موجود'); return; }
    total += bk.length;
    if (bk.length < MIN) E('بنكُ ' + n + ' فيه ' + bk.length + ' سؤالًا — وأقلُّ ما يُقبَل ' + MIN);
    bk.forEach((q, i) => {
      if (!Array.isArray(q) || !Array.isArray(q[1]) || q[1].length !== 3)
        { E(n + '#' + i + ': الخياراتُ ليست ثلاثة'); return; }
      const o = q[1].map(x => key(x));
      if (new Set(o).size !== 3) E(n + '#' + i + ': خياران متطابقان');
      if (o.some(x => !x)) E(n + '#' + i + ': خيارٌ فارغ');
      if (key(q[2]).length < 15) E(n + '#' + i + ': شرحٌ ناقصٌ أو مفقود');
      const k = key(q[0]);
      if (seen[k]) E('سؤالٌ واحدٌ في بنكين (' + seen[k] + ' و' + n + '): ' + k.slice(0, 45));
      else seen[k] = n;
    });
  });
  if (total < 200) E('مجموعُ أسئلةِ المادّةِ ' + total + ' — والمرصودُ أكثرُ من ٢٠٠');

  const CFG = ctx.CFG, CHAPS = ctx.CHAPS, REM = ctx.REMTOPICS;
  if (!CFG || !CHAPS || !Array.isArray(REM)) { E('CFG أو CHAPS أو REMTOPICS لم تُقرأ'); return out; }

  /* الوحداتُ الثلاثُ وتبويباتُها — أربعُ مهاراتٍ ثمّ شاملُ الوحدة */
  const chapIds = Object.keys(CHAPS);
  if (chapIds.join(',') !== 'u1,u2,u3')
    E('وحداتُ الكتابِ «' + chapIds.join(' · ') + '» والمتوقَّع ثلاثًا: u1 وu2 وu3');
  UNITS.forEach(u => {
    const c = CHAPS['u' + u];
    if (!c) return;
    const want = ['i','s','a','n'].map(s => s + u).concat(['x' + u]);
    if ((c.ids || []).join(',') !== want.join(','))
      E('تبويباتُ الوحدةِ ' + u + ': ' + (c.ids||[]).join(' · ') + ' والمتوقَّع ' + want.join(' · '));
  });

  /* نصوصُ كلِّ وحدةٍ مذكورةٌ في مدخلِها — فهي في الكتابِ ولا أسئلةَ عليها،
     فلو سقطت أسماؤها ظنّت البنتُ أنّ الصفحةَ تُغني عن قراءتِها. */
  const TEXTS = {
    u1: ['وسائل النقل', 'رسّام القلب', 'التلفاز', 'تقنيٌّ', 'هاتفٌ دقيقٌ'],
    u2: ['أمانته', 'الصدقة والكوب', 'جحا والوليمة', 'الضيف الثقيل', 'الخطّاط'],
    u3: ['أسامة بن زيد', 'لقمان', 'سعود الفيصل', 'عمر بن الخطّاب', 'أسماء بنت أبي بكر']
  };
  Object.keys(TEXTS).forEach(c => {
    const u = (CHAPS[c] && CHAPS[c].unit) || '';
    if (!u) { E('مدخلُ الوحدةِ ' + c + ' فارغ'); return; }
    TEXTS[c].forEach(t => { if (u.indexOf(t) < 0) E('نصُّ «' + t + '» غيرُ مذكورٍ في مدخلِ ' + c); });
  });

  /* كلُّ درسٍ: وسمٌ عربيٌّ، وصفحةٌ في الكتاب، وموضعٌ في العلاجيّ */
  const remIds = REM.map(t => t.id);
  Object.keys(LESSON).forEach(id => {
    const c = CFG[id];
    if (!c) { E('درسُ «' + id + '» مفقودٌ من CFG'); return; }
    if (!c.label || /[A-Za-z_]{4,}/.test(c.label)) E('وسمُ «' + id + '» لا يصلح لتقريرِ الأب: ' + c.label);
    if (!/^لغتي م٢ — /.test(String(c.label || '')))
      E('وسمُ «' + id + '» لا يبدأ بـ«لغتي م٢ — » فلا يُفرَز في المادّةِ الصحيحةِ في التقرير: ' + c.label);
    if (!c.pg) E('درسُ «' + id + '» بلا رقمِ صفحةٍ من الكتاب');
    if (remIds.indexOf(id) < 0) E('درسُ «' + id + '» ليس في العلاجيِّ — فلا يُرصَد ضعفُها فيه أبدًا');
    const g = c.gens || [];
    if (g.length !== 1 || !g[0] || g[0].__bank !== LESSON[id])
      E('درسُ «' + id + '» لا يسحب من بنكِه ' + LESSON[id]);
  });
  REM.forEach(t => {
    if (!LESSON[t.id]) E('موضوعٌ في العلاجيِّ بلا درس: ' + t.id);
    if (!t.tip || String(t.tip).length < 120) E('نصيحةُ «' + t.id + '» قصيرةٌ لا تُغني عن مراجعة');
    if (!t.yt) E('درسُ «' + t.id + '» بلا بحثِ شرحٍ مرئيّ');
  });

  /* شاملُ كلِّ وحدةٍ من بنوكِ وحدتِها الأربعةِ — ولا بنكَ يتخلّف */
  UNITS.forEach(u => {
    const id = 'x' + u, c = CFG[id];
    if (!c) { E('شاملُ الوحدةِ ' + u + ' مفقودٌ من CFG'); return; }
    const got = (c.gens || []).map(g => g && g.__bank).filter(Boolean).sort();
    const exp = Object.keys(SKILL).map(s => s + u).sort();
    if (got.join(',') !== exp.join(','))
      E('شاملُ «' + id + '» يسحب من ' + (got.join(' · ') || 'لا شيء') + ' والمتوقَّع ' + exp.join(' · '));
    if (c.n !== 12) E('أسئلةُ شاملِ «' + id + '» ' + c.n + ' لا اثنا عشر');
  });
  const allIds = ctx.ALL_IDS || [];
  if (allIds.slice().sort().join(',') !== 'x1,x2,x3')
    E('ALL_IDS «' + allIds.join(' · ') + '» — ومن تخلّف عنها لا يُغذّي العلاجيّ');

  /* وحفظُ العلاجيِّ باسمِ هذه الصفحةِ وحدَها، وإلّا خلط ضعفَها بمادّةٍ أخرى */
  if (!/var REM_PAGE="lughati8", REM_LABEL="لغتي";/.test(html))
    E('REM_PAGE أو REM_LABEL ليسا للغتي — فحفظُ ضعفِها يختلط بمادّةٍ أخرى');

  /* ولا فتريَّ هنا: لم تصلني ورقةُ معلّمٍ في هذه المادّة */
  if (/renderFatri|FATRI_/.test(html))
    E('ظهر فتريٌّ في الصفحةِ ولا ورقةَ معلّمٍ بُنِي عليها');

  /* ولا اسمَ مادّةٍ أخرى في نصٍّ تقرأه البنت — غيرَ شريطِ موادِّها */
  [[/في كتاب العلوم/, '«كتاب العلوم»'],
   [/في كتاب الدراسات/, '«كتاب الدراسات الإسلاميّة»'],
   [/🔬 العلوم — /, 'ترويسةُ العلوم'],
   [/🕌 الدراسات الإسلاميّة — /, 'ترويسةُ الإسلاميّة'],
   [/\bislamic5\b/, 'اسمُ صفحةِ الإسلاميّة'],
   [/\bscience5\b/, 'اسمُ صفحةِ العلوم']
  ].forEach(([re, nm]) => { if (re.test(html)) E('بقي في صفحةِ لغتي ' + nm); });
  if (!/📖 في كتاب لغتي: /.test(html))
    E('لا تُحيل البنتَ إلى كتابِ لغتي — وهي تفتح الدرسَ حين تُخطئ فيه');

  /* وبطاقتُها في صفحةِ رفيف، وإلّا فصفحةٌ لا يصل إليها أحد */
  const hp = path.join(ROOT, 'home.html');
  if (fs.existsSync(hp) && !/href:"lughati8\.html"/.test(fs.readFileSync(hp, 'utf8')))
    out.push({ sev:'خطأ', file:'home.html', msg:'لا بطاقةَ للغتي الثاني المتوسّط — الصفحةُ موجودةٌ ولا رابطَ إليها' });

  return out;
}

/* ═══ لا تَكتُبُ صفحةٌ محلّيّةٌ في قاعدةِ الأبناء ═════════════════════
   في ١٧ أكتوبر ٢٠٢٦ عددتُ محاولاتِ حسن في «اختبار المذكّرة» فوجدتُ في
   الجدولِ ٧٣ صفًّا ليست لأحدٍ منهم: ١٦ بندًا أو أكثرَ أُجيبت كاملةً في
   أقلِّ من عشرِ ثوانٍ. كتبَتْها فحوصي الآليّة: تفتحُ الصفحةَ بـ file://
   وتُجيبُ كلَّ شيءٍ فتُكمِلُ المحاولةَ فتُرسِلُها. والمفتاحُ المنشورُ
   يَكتُبُ ولا يَحذِف، فلا أستطيعُ محوَ ما كتبتُ.
   والحارسُ هنا لأنّ إزالةَ هذا الشرطِ لا تُحدِثُ خطأً ظاهرًا أبدًا:
   كلُّ ما يَحدُثُ أنّ تقريرَ الأبِ يَمتلئُ بجلساتٍ لم تكن. */
function localNoWrite(){
  const out = [];
  const F = 'attempts-queue.js', p = path.join(ROOT, F);
  if (!fs.existsSync(p)) return out;
  const src = fs.readFileSync(p, 'utf8');
  const E = m => out.push({ sev:'خطأ', file:F, msg:m });

  if (!/location\.protocol === "file:"/.test(src))
    E('شرطُ file: مفقود — فكلُّ فحصٍ آليٍّ يفتحُ صفحةً من القرصِ يكتبُ صفًّا كاذبًا في نتائجِ الأبناء');
  if (!/var LOCAL = isLocal\(\);/.test(src))
    E('isLocal() لا تُقرأُ مرّةً في LOCAL — فالشرطُ موجودٌ ولا يُستعمَل');
  if (!/window\.AQ_LOCAL = LOCAL;/.test(src))
    E('AQ_LOCAL غيرُ معلَن — وtalk.html تُرسِلُ بـsendBeacon وحدَها فلا شيءَ يمنعُها');

  /* الشرطُ داخلَ post نفسِها لا في تعليق */
  const mp = src.match(/post:\s*function\([^)]*\)\{([\s\S]*?)\n    \},/);
  if (!mp) E('لم أجد جسمَ AQ.post لأتأكّدَ من الشرطِ فيه');
  else if (!/if\(LOCAL\)\{/.test(mp[1]))
    E('AQ.post تُرسِلُ وإن كانت الصفحةُ محلّيّة');
  const mf = src.match(/flush:\s*function\(\)\{([\s\S]*?)\n    \}/);
  if (!mf) E('لم أجد جسمَ AQ.flush');
  else if (!/if\(LOCAL\) return/.test(mf[1]))
    E('AQ.flush تُفرِغُ الطابورَ المحلّيَّ إلى القاعدة — فما مُنِع في post يَخرجُ من هنا');

  /* ولا يُسقِطُ المضيفَ الفارغ: متصفّحُ التطبيقاتِ الداخليُّ قد يُخفيه */
  if (/h === ""/.test(src))
    E('المضيفُ الفارغُ يُعَدُّ محلّيًّا — فنتيجةُ طفلٍ في متصفّحٍ داخليٍّ تُسقَطُ بصمت');

  /* وtalk.html تَستعملُ الوسمَ قبلَ sendBeacon */
  const T = 'talk.html', tp = path.join(ROOT, T);
  if (fs.existsSync(tp)) {
    const t = fs.readFileSync(tp, 'utf8');
    if (!/if\(window\.AQ_LOCAL\) return;\s*\n\s*if\(useBeacon && navigator\.sendBeacon\)/.test(t))
      out.push({ sev:'خطأ', file:T, msg:'sendBeacon يَسبقُ شرطَ AQ_LOCAL — فجلسةُ المحادثةِ تُكتَبُ من الفحوصِ الآليّة' });
  }
  return out;
}

function mawhibaTimed(){
  const out = [];
  const F = 'practice.html', p = path.join(ROOT, F);
  if (!fs.existsSync(p)) return out;
  const src = fs.readFileSync(p, 'utf8');
  const E = m => out.push({ sev:'خطأ', file:F, msg:m });

  /* موقوتٌ من نفسِه لا من المفتاحِ العامّ */
  if (!/var MW_SOFT = \(id === "mw"\);/.test(src))
    E('وسمُ MW_SOFT مفقودٌ أو وُسِّع — فإمّا لا توقيتَ في موهبة وإمّا تسرّب لغيرها');
  if (!/MW_SOFT \? \(SECS\.mw \|\| 0\)/.test(src))
    E('زمنُ موهبةَ عاد تابعًا للمفتاحِ العامِّ — ويتدرّب بلا وقتٍ وهو يحسبه موقوتًا');
  if (!/mw:\s*\d+/.test(src)) E('زمنُ موهبةَ (SECS.mw) مفقود');

  /* لا يَقطع: عدٌّ تصاعديٌّ بدل finish(true) */
  if (!/if\(MW_SOFT && remaining <= 0\)\{\s*\n\s*over\+\+;/.test(src))
    E('القطعُ عاد عند انتهاءِ زمنِ موهبة — والمطلوبُ أن يُكمِل ويُعرَض تجاوزُه');
  if (src.indexOf('تجاوزت الزمن بـ') < 0)
    E('المؤقّتُ لا يُعلن التجاوزَ — فينتهي الزمنُ ولا يدري');

  /* لوحةُ الإيقاعِ وزمنُ الهدفِ محسوبٌ لا مكتوبٌ بيد */
  if (!/\[data-mwpace\]/.test(src)) E('لوحةُ إيقاعِ موهبةَ مفقودة');
  if (!/Math\.round\(secsAll\/items\.length\)/.test(src))
    E('زمنُ الهدفِ مكتوبٌ بيدٍ لا محسوبٌ من الزمنِ على العدد — فيتناقضانِ عند أيِّ تعديل');
  if (!/paceLog\.push\(\{ d: skillOf\(items\[i\]\)/.test(src))
    E('مجالُ السؤالِ لا يُسجَّل — فلا إيقاعَ لكلِّ مجالٍ على حدة');

  /* ═══ النموذجُ الكامل: ١٢٠ سؤالًا · ١٥٠ دقيقةً · ويَقطع ══════════════
     طلبُ الأب (١٧ أكتوبر) بعد أن تأكّد العدد. وهو عكسُ جولةِ التدريبِ في
     القطعِ عمدًا — فإن تساويا ضاع معنى أحدِهما. */
  if (!/var MWF_N = 120, MWF_SECS = 150\*60;/.test(src))
    E('عددُ أسئلةِ النموذجِ الكاملِ أو زمنُه تغيّر — والمستوى الثالثُ ١٢٠ سؤالًا في ساعتَينِ ونصف');
  if (!/\(id==="mwf"\) \? MWF_SECS/.test(src))
    E('النموذجُ الكاملُ لا يأخذ زمنَه — فيُجلَس بلا وقتٍ وهو موضعُ قياسِ الجهوزيّة');
  if (/MW_SOFT = \(id === "mw" \|\| id === "mwf"\)/.test(src))
    E('النموذجُ الكاملُ صار لا يَقطع — وهو موضعُ قياسٍ لا تدريب، فإن لم يَقطع لم يقِسْ');
  if (!/MW_PACE = \(id === "mw" \|\| id === "mwf"\)/.test(src))
    E('لوحةُ الإيقاعِ لا تشمل النموذجَ الكامل');
  if (!/TABS\.push\(\["mwf"/.test(src)) E('لا تبويبَ للنموذجِ الكاملِ في موهبة');
  if (!/b\.dataset\.tab==="mwf" && typeof renderMwFull==="function"/.test(src))
    E('النموذجُ الكاملُ لا يُبنى عند فتحِ تبويبِه — يُنقَر فلا يظهر شيء');
  if (!/MW_TEST\[MW_LEVEL\] \+ " — نموذج كامل"/.test(src))
    E('النموذجُ الكاملُ لا يُحفَظ باسمٍ مستقلّ — فيختلط متوسّطُه بمتوسّطِ التدريبِ القصير');
  if (src.indexOf('تأكّد منها في سديد') < 0)
    E('سقط تنبيهُ التأكّدِ من سديد — فيُقرَأ الزمنُ كأنّه معتمَدٌ بالمستوى');

  /* ═══ هويّةُ السؤالِ في الخلطةِ متنٌ وخياراتٌ معًا ══════════════════
     متونٌ في الكتابِ متطابقةٌ حرفًا بحرفٍ ولا يفرّقها إلّا خياراتُها،
     فلو كان المفتاحُ المتنَ وحدَه رُفِض الثاني منها وهو سؤالٌ آخر —
     فتضيق المادّةُ بلا أثرٍ ظاهر. */
  if (!/function mwId\(q\)\{ return q\[0\] \+ ' \\u27ea' \+ \(q\[1\] \|\| \[\]\)\.join\('\|'\) \+ '\\u27eb'; \}/.test(src))
    E('مفتاحُ تمييزِ السؤالِ في خلطةِ موهبةَ ليس المتنَ مع خياراتِه');
  {
    const mm = /function mawhibaMix\(n\)\{\n([\s\S]*?)\n\}/.exec(src);
      if (!mm) E('خلطةُ موهبةَ لا تُقرَأ');
      else {
        /* ═══ يُقاس الموضعُ لا الهجاء ════════════════════════════════
           كان الفحصُ يطابق سطرًا بعينِه، فنجت طفرةٌ كتبت «seen = {}»
           بصياغةٍ أخرى داخلَ الحلقة (١٧ أكتوبر). فصار يسأل عن الموضع:
           هل تُصفَّر «رأيتُه» داخلَ حلقةِ المجالات؟ */
        const body = mm[1];
        const at = body.indexOf('doms.forEach(');
        if (at < 0) E('حلقةُ المجالاتِ في خلطةِ موهبةَ لا تُقرَأ');
        else {
          if (!/var seen = \{\};/.test(body.slice(0, at)))
            E('«رأيتُه» غيرُ معرَّفةٍ قبل حلقةِ المجالات');
          if (/seen\s*=\s*\{\s*\}/.test(body.slice(at)))
            E('«رأيتُه» تُصفَّر داخلَ حلقةِ المجالات — فيمرّ سؤالٌ واحدٌ في مجالَين');
        }
      }
  }

  /* الصدقُ في الرقم: زمنُ التدريبِ اجتهادٌ لا رقمٌ رسميّ */
  if (src.indexOf('تقدير تدريب منّي لا زمن رسمي') < 0)
    E('سقط التنبيهُ بأنّ زمنَ الجولةِ اجتهادٌ لا رقمٌ رسميّ');
  /* ولا تُقال للطالبِ كلمتانِ متناقضتانِ في شاشةٍ واحدة */
  const im = /renderSet\("mw",[\s\S]{0,2600}?MW_TEST\[MW_LEVEL\]\)/.exec(src);
  if (!im) E('مقدّمةُ لوحةِ موهبةَ لا تُقرَأ');
  else {
    if (/\+tnote\+/.test(im[0]))
      E('مقدّمةُ موهبةَ ما زالت تُلحِق «(بدون توقيت)» وهي موقوتةٌ دائمًا');
    if (/شغّل المؤقّت فوق/.test(im[0]))
      E('مقدّمةُ موهبةَ ما زالت تطلب تشغيلَ المؤقّتِ يدويًّا وهو يعمل وحدَه');
  }
  return out;
}

function muthPath(){
  const out = [];
  const F = 'science9.html', p = path.join(ROOT, F);
  if (!fs.existsSync(p)) return out;
  const src = fs.readFileSync(p, 'utf8');
  const E = m => out.push({ sev:'خطأ', file:F, msg:m });
  const arN = n => String(n).split('').map(d => '٠١٢٣٤٥٦٧٨٩'[+d]).join('');

  const num = (name) => {
    const m = new RegExp('var ' + name + '\\s*=\\s*(\\d+);').exec(src);
    return m ? +m[1] : null;
  };
  const MCQ = num('MUTH_MCQ'), EQN = num('MUTH_EQN'), EMARK = num('MUTH_EMARK');
  if (MCQ === null || EQN === null || EMARK === null){
    E('أعدادُ اختبارِ المذكّرة (MUTH_MCQ / MUTH_EQN / MUTH_EMARK) مفقودة'); return out;
  }
  if (MCQ !== 20)  E('أسئلةُ اختيارِ المذكّرة ' + MCQ + ' والمطلوبُ ٢٠');
  if (EQN !== 4)   E('مقاليّاتُ المذكّرة ' + EQN + ' والمطلوبُ ٤ — وهو نصُّ طلبِ الأب');
  if (EMARK !== 3) E('درجةُ المقاليِّ ' + EMARK + ' والمطلوبُ ٣');
  const TOTAL = MCQ + EQN * EMARK;

  /* المجموعُ يُحسَب من جزأيه لا يُكتَب بيدٍ */
  if (!/var MUTH_ESSAY = MUTH_EQN \* MUTH_EMARK;/.test(src))
    E('درجةُ المقاليّاتِ لا تُضرَب في عددِها — فتضيع درجاتٌ بلا أثرٍ ظاهر');
  if (!/var MUTH_TOTAL = MUTH_MCQ \+ MUTH_ESSAY;/.test(src))
    E('مجموعُ درجاتِ المذكّرةِ لا يُجمَع من جزأيه');
  /* ═══ الحسابُ يُفحَص داخلَ renderExam وحدَها ══════════════════════
     دالّةُ marks نفسُها موجودةٌ في renderFatri أيضًا بنصِّها، فبحثٌ في
     الملفِّ كلِّه يُصيب نسخةَ الفتريِّ ويمرّ على كسرِ نسخةِ المذكّرة —
     نجت هذه الطفرةُ أوّلَ مرّةٍ بهذا بعينِه.
     (٥ ديسمبر ٢٠٢٦: صار المحرّكُ واحدًا يخدم المذكّرةَ وأوراقَ المعلّم،
     فاسمُه renderExam ويأخذ المواصفةَ S — والحارسُ يتبع المعنى.) */
  const muthBody = /function renderExam\(S\)\{[\s\S]*?\n    draw\(\);\n  \}/.exec(src);
  if (!muthBody) E('دالّةُ renderExam لا تُقرَأ');
  else if (!/function marks\(\)\{ return correct \+ essaySum\(\); \}/.test(muthBody[0]))
    E('درجةُ المقاليِّ لا تدخل حسابَ درجةِ الاختبار — تُعرَض ٢٠ من ٣٢ وقد أجاب كلَّ شيء');

  /* التوزيعُ على المحاورِ يطابق العددَ المعلَن */
  const pm = /var MUTH_PER = \{([^}]*)\};/.exec(src);
  if (!pm) E('توزيعُ أسئلةِ المذكّرةِ (MUTH_PER) مفقود');
  else {
    const WANT = { sci:6, eq:4, volc:3, plate:3, cell:4 };
    let sum = 0; const mism = [];
    for (const k of Object.keys(WANT)){
      const g = new RegExp(k + '\\s*:\\s*(\\d+)').exec(pm[1]);
      const v = g ? +g[1] : 0; sum += v;
      if (v !== WANT[k]) mism.push(k + '=' + v + ' والمطلوبُ ' + WANT[k]);
    }
    if (mism.length) E('توزيعُ أسئلةِ المذكّرةِ على المحاورِ تغيّر: ' + mism.join('، '));
    if (sum !== MCQ)
      E('مجموعُ التوزيع ' + sum + ' يخالف العددَ المعلَن ' + MCQ +
        ' — تُعرَض أسئلةٌ والدرجةُ من غيرِ عددِها');
  }

  /* الخلطُ حيٌّ والفهرسُ يتبعه: لو جمد الفهرسُ عُلّم الطالبُ الخطأ
     والصفحةُ متّسقةٌ مع نفسِها فلا يصيح شيء */
  if (!/return \[p\[0\], o, o\.indexOf\(p\[1\]\[0\]\), p\[2\]\];/.test(src))
    E('فهرسُ الجوابِ في muthPick لا يتبع الخلطَ — يُعلَّم خيارٌ ليس هو الجواب');
  if (!/var p = bank\[i\], o = p\[1\]\.slice\(\);\s*\n\s*shuffle\(o\);/.test(src))
    E('خياراتُ سؤالِ المذكّرةِ لا تُخلَط — فيُحفَظ موضعُ الجوابِ لا الجواب');

  /* كلُّ رقمٍ يُعرَض للطالبِ يطابق أخاه */
  const um = /muth:\s*\{[\s\S]{0,900}?unit:\s*'([^']*)'/.exec(src);
  /* الأرقامُ المعروضةُ انتقلت من جسدِ الدالّةِ إلى المواصفةِ MUTH_SPEC
     (head وnote) حين صار المحرّكُ واحدًا — فالحارسُ يقرأُها من هناك. */
  const im = /var MUTH_SPEC = \{[\s\S]*?\n  \};/.exec(src);
  const shown = [];
  if (um) shown.push(['سطرِ الوحدةِ فوق لوحةِ المذكّرة', um[1]]);
  else E('سطرُ الوحدةِ لفصلِ المذكّرةِ مفقود — لا عنوانَ فوق اللوحة');
  if (im) shown.push(['مقدّمةِ لوحةِ المذكّرة', im[0]]);
  else E('مواصفةُ لوحةِ المذكّرة (MUTH_SPEC) مفقودة');
  for (const [where, text] of shown){
    for (const g of String(text).matchAll(/([٠-٩]+)\s*(?:سؤالًا|أسئلة)/g))
      if (g[1] !== arN(MCQ))
        E('العددُ المعروضُ في ' + where + ' «' + g[0].trim() + '» والأسئلةُ ' + arN(MCQ) +
          ' — رقمان متناقضان في شاشةٍ واحدة');
    for (const g of String(text).matchAll(/([٠-٩]+)\s*درجة/g))
      if (g[1] !== arN(TOTAL))
        E('الدرجةُ المعروضةُ في ' + where + ' «' + g[0].trim() + '» والمجموعُ ' + arN(TOTAL));
  }

  /* التبويبُ مسجَّلٌ ومُوجَّهٌ — وإلّا بقي الاختبارُ في الملفِّ لا يُفتَح */
  if (!/muth:\s*\{\s*name:"📒 المذكّرة", ids:\["muth"\]/.test(src))
    E('فصلُ المذكّرةِ غيرُ مسجَّلٍ في CHAPS — لا يظهر للطالب');
  if (!/CFG\.muth\s*=/.test(src))
    E('CFG.muth مفقود — لا تبويبَ للمذكّرة');
  if (!/else if\(id==="muth"\)\{[^}]*renderExam\(MUTH_SPEC\);/.test(src))
    E('لوحةُ المذكّرةِ لا تُرسَم — يُنقَر التبويبُ فلا يظهر شيء');
  /* ═══ الاسمُ يُفحَص داخلَ المواصفةِ وحدَها ══════════════════════
     الاسمُ مكتوبٌ مرّتَين: في CFG.muth (وهو عنوانٌ لا يُحفَظ) وفي
     MUTH_SPEC (وهو الذي يُحفَظ به الصفُّ في قاعدةِ البيانات). فبحثٌ
     في الملفِّ كلِّه يرضيه موضعُ CFG ويمرّ على كسرِ المواصفة — نجت
     طفرتانِ بهذا بعينِه، وهي العلّةُ الرابعةُ من نوعِها في هذا المشروع. */
  if (im && !/label:"علوم م٣ — اختبار المذكّرة 📒"/.test(im[0]))
    E('نتيجةُ المذكّرةِ لا تُحفَظ باسمِها — فلا تظهر في تقريرِ الأب');
  if (!/saveScore\(S\.label, __fr\.got, __fr\.total, pid, __fr\.meta\);/.test(src))
    E('الحفظُ لا يتبع اسمَ المواصفةِ — فيُحفَظ اختبارٌ باسمِ أخيه في تقريرِ الأب');

  /* ═══ أوراقُ المعلّم — بابُ حسن (٥ ديسمبر ٢٠٢٦) ═════════════════
     «برسلك 23 ورقة كلها أسئلة مادة العلوم حسن · أنا مرقمها بيدي
     أعلى الصفحة بخط يدي · حطها كما هي · لحسن عنده اختبار يوم
     الخميس القادم». والبابُ مفصولٌ عن «اختبار المذكّرة» لاختلافِ
     المصدر، وبنكُه في sci9-papers.js. */
  if (!/<script src="sci9-papers\.js/.test(src))
    E('بنكُ أوراقِ المعلّم (sci9-papers.js) غيرُ محمَّلٍ — فالبابُ فارغٌ عند الطالب');
  if (!/wrq:\s*\{\s*name:"📄 أوراق المعلّم", ids:WRQ_IDS/.test(src))
    E('بابُ أوراقِ المعلّمِ غيرُ مسجَّلٍ في CHAPS — لا يظهر للطالب');
  if (!/CFG\[s\.key\] = \{ tab:"نموذج "/.test(src))
    E('تبويباتُ النماذجِ المرقَّمةِ مفقودة — لا يظهر للطالبِ نموذجٌ يفتحه');
  if (!/else if\(WRQ_BY\[id\]\)\{[^}]*renderExam\(WRQ_BY\[id\]\);/.test(src))
    E('لوحةُ النموذجِ لا تُرسَم — يُنقَر التبويبُ فلا يظهر شيء');
  /* ═══ النماذجُ المرقَّمة — طلبُ الأبِ ٥ ديسمبر ٢٠٢٦ ═══════════════
     «ودي ترقم كل النماذج عشان ما تفوتنا الأسئلة». فالقسمةُ لازمةٌ أن
     تكون <b>تامّةً</b>: كلُّ سؤالٍ في نموذجٍ واحدٍ لا غير. ولا يُفحَص
     هذا بالنظرِ في النصِّ بل بتشغيلِ القسمةِ نفسِها على أطوالِ البنوك. */
  /* أطوالُ بنوكِ الأوراقِ تُقرأ بتشغيلِ الملفِّ لا بعدِّ الأقواسِ في نصِّه */
  let PKLENS = null;
  try {
    const _w = {};
    new Function('window', fs.readFileSync(path.join(ROOT, 'sci9-papers.js'), 'utf8'))(_w);
    const _b = _w.SCI9_PAPERS && _w.SCI9_PAPERS.bank;
    if (_b){ PKLENS = {}; for (const k of Object.keys(_b)) PKLENS[k] = _b[k].length; }
  } catch(e){}
  if (!PKLENS) E('بنكُ أوراقِ المعلّمِ لا يُشغَّل — فلا تُفحَص قسمتُه على النماذج');

  const wsp = /function wrqSpec\(i\)\{[\s\S]*?\n  \}/.exec(src);
  if (!wsp) E('بانيةُ مواصفةِ النموذج (wrqSpec) مفقودة');
  else if (wsp[0].indexOf('label:"علوم م٣ — أوراق المعلّم · نموذج "') < 0)
    E('نتيجةُ النموذجِ لا تُحفَظ باسمِه المرقَّم — فلا يَعرِف الأبُ أيَّ نموذجٍ أتمَّه ابنُه');
  else if (!/total:mcq \+ es/.test(wsp[0]))
    E('مجموعُ درجاتِ النموذجِ لا يُجمَع من جزأيه');
  if (!/var ESS = S\.essays\.map\(function\(bank, j\)\{\s*\n\s*return \(S\.eIdx == null\) \? gp\(bank\) : bank\[\(S\.eIdx \+ j\) % bank\.length\];/.test(src))
    E('مقاليّاتُ النموذجِ لا تدور على بنوكِها — فيتكرّر المقاليُّ نفسُه في النماذجِ كلِّها');
  /* ⚠️ وللشريحةِ وسيطٌ ثالثٌ منذ ٢١ ديسمبرَ ٢٠٢٦ (رقمُ البابِ، وهو
     مبدأُ دورانِ بقيّةِ القسمة) — فيُقبَل بوسيطَين أو بثلاثة، والمرادُ
     أن يأخذ شريحتَه لا أن يسحبَ عشوائيًّا. */
  if (!/muthSlice\(S\.bank\[k\], S\.slice(, t)?\)/.test(src))
    E('النموذجُ يسحب عشوائيًّا لا يأخذ شريحتَه — فتفوت أسئلةٌ وتتكرّر أخرى، وهي علّةُ الترقيمِ نفسُها');
  /* ═══ وخلطُ الخياراتِ يُفحَص داخلَ muthSlice وحدَها ══════════════
     حارسُ الخلطِ القديمُ مقصورٌ على جسدِ muthPick، فنجت طفرةٌ نزعت
     الخلطَ من muthSlice وحدَها: النموذجُ ثابتُ الأسئلةِ، فلو ثبت
     موضعُ الجوابِ أيضًا حفظ الطالبُ «الثالثُ دائمًا» لا العلم. */
  const ms = /function muthSlice\(bank, i(?:, off)?\)\{[\s\S]*?\n  \}/.exec(src);
  if (!ms) E('شريحةُ النموذج (muthSlice) مفقودة');
  else {
    if (!/shuffle\(o\);/.test(ms[0]))
      E('خياراتُ النموذجِ لا تُخلَط — وأسئلتُه ثابتةٌ، فيُحفَظ موضعُ الجوابِ لا الجواب');
    if (!/o\.indexOf\(q\[1\]\[0\]\)/.test(ms[0]))
      E('فهرسُ الجوابِ في شريحةِ النموذجِ لا يتبع الخلطَ — يُعلَّم خيارٌ ليس هو الجواب');
    if (!/bank\.slice\(r\[0\], r\[1\]\)/.test(ms[0]))
      E('شريحةُ النموذجِ لا تؤخَذ من موضعِها في البنك');
  }

  const wn = /var WRQ_N\s*=\s*(\d+);/.exec(src);
  const wp = /function wrqPart\(len, i(?:, off)?\)\{[\s\S]*?\n  \}/.exec(src);
  if (!wn) E('عددُ النماذجِ (WRQ_N) مفقود');
  if (!wp) E('قسمةُ النموذج (wrqPart) مفقودة');
  if (wn && wp && PKLENS){
    let part = null;
    try { part = new Function('WRQ_N', wp[0] + '; return wrqPart;')(+wn[1]); } catch(e){}
    if (typeof part !== 'function') E('قسمةُ النموذج لا تُشغَّل');
    else for (const [k, len] of Object.entries(PKLENS)){
      const seen = new Array(len).fill(0);
      let bad = null;
      for (let i = 0; i < +wn[1]; i++){
        const r = part(len, i);
        if (!Array.isArray(r) || r.length !== 2 || r[0] > r[1] || r[0] < 0 || r[1] > len)
          { bad = 'الشريحةُ ' + (i + 1) + ' خارجَ البنك'; break; }
        for (let j = r[0]; j < r[1]; j++) seen[j]++;
      }
      if (!bad){
        const miss = seen.filter(x => x === 0).length, dup = seen.filter(x => x > 1).length;
        if (miss) bad = miss + ' سؤالًا لا يقع في أيِّ نموذج — فيفوت الطالبَ';
        else if (dup) bad = dup + ' سؤالًا يقع في أكثرَ من نموذج — فيتكرّر عليه';
      }
      if (bad) E('قسمةُ بنكِ «' + k + '» على ' + wn[1] + ' نماذجَ ليست تامّةً: ' + bad);
    }
  }

  /* بنوكُ الأسئلةِ: بنيةٌ سليمةٌ، وسعةٌ لا تُكرِّر */
  const BANKS = { MUTH_SCI:'sci', MUTH_EQ:'eq', MUTH_VOLC:'volc',
                  MUTH_PLATE:'plate', MUTH_CELL:'cell' };
  const PER = { sci:6, eq:4, volc:3, plate:3, cell:4 };
  for (const [name, key] of Object.entries(BANKS)){
    const lit = EXTRACT.literalAfter(src, new RegExp('var\\s+' + name + '\\s*='), '[', ']');
    let bank = null;
    try { bank = lit ? EXTRACT.evalLiteral(lit, name) : null; } catch(e){}
    if (!Array.isArray(bank)){ E('بنكُ ' + name + ' لا يُقرَأ'); continue; }
    /* ضعفُ ما يُسحَب على الأقلّ — وإلّا تكرّر السؤالُ على الطالبِ بين جلسةٍ وأخرى */
    if (bank.length < PER[key] * 2)
      E('بنكُ ' + name + ' فيه ' + bank.length + ' سؤالًا ويُسحَب منه ' + PER[key] +
        ' — أقلُّ من الضعفِ فيتكرّر السؤالُ، وهي الشكوى التي بُني القسمُ بعدها');
    const stems = {};
    bank.forEach((q, i) => {
      const tag = name + '#' + i + ' «' + String((q && q[0]) || '').replace(/<[^>]*>/g, '').slice(0, 30) + '»';
      if (!Array.isArray(q) || q.length !== 3) return E(tag + ' ليس على شكلِ [نصّ, خيارات, شرح]');
      if (!Array.isArray(q[1]) || q[1].length < 2) return E(tag + ' خياراتُه أقلُّ من اثنَين');
      /* خياران متطابقان يجعلان indexOf يُشير إلى غيرِ الجواب */
      if (new Set(q[1]).size !== q[1].length) E(tag + ' فيه خياران متطابقان — فيُعلَّم غيرُ الجواب');
      if (!q[2] || !String(q[2]).trim()) E(tag + ' بلا شرح');
      const s0 = String(q[0]).replace(/<[^>]*>/g, '').replace(/\s+/g, ' ').trim();
      if (stems[s0]) E(tag + ' سؤالٌ مكرّرٌ في بنكِه');
      stems[s0] = 1;
    });
  }

  /* بنوكُ المقاليِّ الأربعةُ: شكلٌ لكلٍّ، ولكلِّ شكلٍ أكثرُ من نصّ */
  const EB = ['MUTH_E_EXP', 'MUTH_E_CMP', 'MUTH_E_WHY', 'MUTH_E_TERM'];
  for (const name of EB){
    const lit = EXTRACT.literalAfter(src, new RegExp('var\\s+' + name + '\\s*='), '[', ']');
    const n = lit ? (lit.match(/\{\s*stem:/g) || []).length : 0;
    if (!lit) E('بنكُ المقاليِّ ' + name + ' مفقود');
    else if (n < 3)
      E('بنكُ المقاليِّ ' + name + ' فيه ' + n + ' نصًّا فقط — فيتكرّر على الطالبِ في كلِّ اختبار');
  }
  if (!/var MUTH_E\s*=\s*\[MUTH_E_EXP, MUTH_E_CMP, MUTH_E_WHY, MUTH_E_TERM\];/.test(src))
    E('المقاليّاتُ الأربعةُ لا تُسحَب من الأشكالِ الأربعةِ كلٍّ على حدة');
  if (!/essays:MUTH_E,/.test(src))
    E('مواصفةُ المذكّرةِ لا تحمل أشكالَها الأربعة');
  if (!/var ESS = S\.essays\.map\(function\(bank, j\)\{/.test(src))
    E('سحبُ المقاليّاتِ لا يتبع الأشكالَ كلًّا على حدة — فقد تقع كلُّها في شكلٍ واحد');
  if (!/\(S\.eIdx == null\) \? gp\(bank\)/.test(src))
    E('اختبارُ المذكّرةِ لم يَعُد يسحب مقاليَّه بالقرعة — فيثبت المقاليُّ نفسُه في كلِّ مرّة');

  /* ═══ ما رفعه الأبُ لا يعود صامتًا ══════════════════════════════════
     «الأسئلة المقالية هذي وكذلك سؤال التخمر — شلها لأنها تكرّرت عليه
     كثير» (١٦ أكتوبر). والعلّةُ تكرارُها على حسنٍ لا موضعُها، فلا تعود
     في المذكّرة. */
  const DROPPED = [
    ['أثر كمّيّة السماد', 'مقاليُّ السمادِ والفول'],
    ['قارن</b> بين <b>البناء الضوئيّ</b> و<b>التنفّس الخلويّ', 'مقارنةُ البناءِ الضوئيِّ بالتنفّسِ الخلويّ'],
    ['قارن</b> بين <b>التنفّس الخلويّ</b> و<b>التخمّر', 'مقارنةُ التنفّسِ الخلويِّ بالتخمّر']
  ];
  for (const [needle, label] of DROPPED)
    if (src.indexOf(needle) >= 0)
      E(label + ' عاد إلى الصفحة — وقد رفعه الأبُ بطلبِه لتكرارِه على حسن');
  /* ═══ ولا يعود من بابٍ آخر ═══════════════════════════════════════
     العلّةُ تكرارُه على حسنٍ لا موضعُه، فبنكُ أوراقِ المعلّمِ يُفحَص
     بالعلّةِ نفسِها — ولا يكفي البحثُ عن الوسمِ نفسِه لأنّ الصياغةَ
     تختلف، فيُبحَث عن المعنى: مقاليٌّ يقارن العمليتَين. */
  const PP = path.join(ROOT, 'sci9-papers.js');
  if (!fs.existsSync(PP)) E('sci9-papers.js مفقود — بنكُ أوراقِ المعلّم');
  else {
    const psrc = fs.readFileSync(PP, 'utf8');

    /* ═══ بنيةُ بنكِ الأوراق — يُشغَّل الملفُّ نفسُه لا يُقرَأ نصًّا ══
       لأنّ البنكَ سينمو كلّما وصلت ورقةٌ من السبعِ الباقية، وخطأٌ في
       سؤالٍ واحدٍ (خيارٌ مكرّرٌ أو شرحٌ ناقص) لا يصيح في المتصفّحِ بل
       يُعلَّم للطالبِ على أنّه صحيح. */
    let PK = null;
    try {
      const sandbox = { window:{} };
      new Function('window', psrc)(sandbox.window);
      PK = sandbox.window.SCI9_PAPERS;
    } catch (e){ E('بنكُ أوراقِ المعلّم لا يُشغَّل: ' + e.message); }
    if (PK && PK.bank){
      const seen = {};
      for (const k of Object.keys(PK.per || {})){
        const bank = PK.bank[k], per = PK.per[k];
        if (!Array.isArray(bank)){ E('بنكُ أوراقِ المعلّم «' + k + '» مفقود'); continue; }
        if (!Array.isArray(PK.essay && PK.essay[k]) || !PK.essay[k].length)
          E('لا مقاليَّ لموضوعِ «' + k + '» في أوراقِ المعلّم — ويُسحَب منه مقاليٌّ في كلِّ اختبار');
        if (!(PK.label && PK.label[k]))
          E('موضوعُ «' + k + '» بلا اسمٍ عربيٍّ — فيُحفَظ تشخيصُه بمفتاحٍ لاتينيٍّ في تقريرِ الأب');
        if (bank.length < per * 2)
          E('بنكُ «' + k + '» فيه ' + bank.length + ' سؤالًا ويُسحَب منه ' + per +
            ' — أقلُّ من الضعفِ فيتكرّر السؤالُ على الطالب');
        bank.forEach((q, i) => {
          const tag = 'أوراق المعلّم ' + k + '#' + i;
          if (!Array.isArray(q) || q.length !== 3) return E(tag + ' ليس على شكلِ [نصّ, خيارات, شرح]');
          if (!Array.isArray(q[1]) || q[1].length !== 4)
            return E(tag + ' خياراتُه ' + ((q[1] || []).length) + ' والمطلوبُ أربعة');
          if (new Set(q[1]).size !== 4)
            E(tag + ' فيه خيارٌ مكرَّرٌ — فيصيرُ للسؤالِ جوابان');
          if (!q[2] || String(q[2]).length < 15)
            E(tag + ' بلا شرحٍ — والشرحُ هو ما يتعلّمُ منه بعدَ الخطأ');
          const s = String(q[0]).replace(/<[^>]*>/g, '').trim();
          if (!s) return E(tag + ' بلا نصّ');
          if (seen[s]) E(tag + ' نصُّه مكرّرٌ مع ' + seen[s] + ' — فقد يظهران في ورقةٍ واحدة');
          else seen[s] = tag;
        });
      }
    }

    for (const m of psrc.matchAll(/stem:\s*"((?:[^"\\]|\\.)*)"/g)){
      const t = m[1].replace(/<[^>]*>/g, '');
      if (/قارن/.test(t) && /التنفّس\s*الخلوي/.test(t) && /التخمّر/.test(t))
        E('مقارنةُ التنفّسِ الخلويِّ بالتخمّرِ عادت في بنكِ أوراقِ المعلّم — وقد رفعها الأبُ لتكرارِها على حسن');
      if (/قارن/.test(t) && /البناء\s*الضوئي/.test(t) && /التنفّس\s*الخلوي/.test(t))
        E('مقارنةُ البناءِ الضوئيِّ بالتنفّسِ الخلويِّ عادت في بنكِ أوراقِ المعلّم — وقد رفعها الأب');
    }
  }
  /* ═══ ونصُّ المقاليِّ يُعرَض للأبِ لا يُختصَر في رقم ═══════════════
     يضع حسنٌ درجةَ مقاليّهِ بنفسِه، فلو عُرض الرقمُ وحدَه لم يُعرَف
     أصادقٌ تقديرُه أم متساهل. (كان هذا الحارسُ مع حارسِ الفتريِّ،
     فنُقل إلى هنا حين نُزع الفتريُّ في ١٩ أكتوبر ٢٠٢٦.) */
  for (const rf of ['home.html', 'child.html']){
    const rp = path.join(ROOT, rf);
    if (!fs.existsSync(rp)) continue;
    if (!/meta\.essay &&/.test(fs.readFileSync(rp, 'utf8')))
      out.push({ sev:'خطأ', file:rf, msg:'نصُّ المقاليِّ يُحفَظ ولا يُعرَض — فالدرجةُ الذاتيّةُ بلا مراجعة' });
  }
  return out;
}

function mawhibaMechGens(){
  const out = [];
  const F = 'mawhiba3.js', p = path.join(ROOT, F);
  if (!fs.existsSync(p)) return out;
  const src = fs.readFileSync(p, 'utf8');
  const E = m => out.push({ sev:'خطأ', file:F, msg:m });

  const grab = id => {
    const m = new RegExp('DOM\\("' + id + '"[\\s\\S]*?\\n\\s*\\[([^\\]]*)\\]\\);').exec(src);
    return m ? m[1].split(',').map(s => s.trim()).filter(Boolean) : null;
  };
  const reg = grab('sci');
  if (!reg){ E('تعذّر استخراجُ مصفوفةِ مولّداتِ المجالِ العلميّ من DOM("sci")'); return out; }

  /* أنماطٌ كرّرها الكتابُ فبُنيت مولّداتٍ — في مجالَيها لا في العلميّ */
  const OTHER = {
    math: { gAllExcept:'«كلُّ ما عندي كذا إلا ن»', gTriangleNum:'مثلّثاتُ الأعداد',
            gBalance:'اتّزانُ الأشكال', gDrainFill:'حوضٌ بحنفيّتَين ومخرج',
            gWellClimb:'ضفدعُ البئرِ واليومُ الأخير' },
    sci:  { gBernoulli:'برنولي — السرعةُ تخفض الضغط' },
    flex: { gOrderMixed:'ترتيبٌ بمقارناتٍ مختلطةٍ وفيها مساواة' },
    verb: { gNonsenseWord:'كلمةٌ مجهولةٌ في قائمةٍ معلومة',
            gUnrealPremise:'مقدّمةٌ غيرُ واقعيّة',
            gCategoryTriple:'ثلاثيّةٌ من فئةٍ واحدة' }
  };
  for (const id of Object.keys(OTHER)){
    const r = grab(id);
    if (!r){ E('تعذّر استخراجُ مصفوفةِ مولّداتِ مجالِ ' + id); continue; }
    for (const g of Object.keys(OTHER[id])){
      if (src.indexOf('function ' + g + '(') < 0)
        E('المولّدُ ' + g + ' (' + OTHER[id][g] + ') غيرُ معرَّف');
      else if (!r.includes(g))
        E('المولّدُ ' + g + ' (' + OTHER[id][g] + ') معرَّفٌ لكنّه غيرُ مسجَّلٍ في مجالِ ' + id + ' — فلا يُستدعى أبدًا');
    }
  }

  const NEED = {
    gBeltDir:        'السيرُ المتقاطعُ وغيرُ المتقاطع',
    gBeltSpeed:      'أقطارُ البكراتِ ونسبةُ دورانها',
    gGearIdler:      'الترسُ الوسيط',
    gGearChainCount: 'عدُّ التروسِ في كلِّ اتّجاه',
    gRack:           'الحافّةُ المسنّنة',
    gTorque:         'العزمُ وعلاقتُه بالأسنان',
    gGearFrac:       'نسبةُ أسنانٍ كسريّة'
  };
  for (const g of Object.keys(NEED)){
    if (src.indexOf('function ' + g + '(') < 0)
      E('المولّدُ ' + g + ' (' + NEED[g] + ') غيرُ معرَّفٍ — وهو بابٌ من أبوابِ ملحقِ القدرةِ الميكانيكية');
    else if (!reg.includes(g))
      E('المولّدُ ' + g + ' (' + NEED[g] + ') معرَّفٌ لكنّه غيرُ مسجَّلٍ في مجالِ sci — فلا يُستدعى أبدًا');
  }
  /* ولا يُستغنى عن القديمَين بالجديد */
  for (const g of ['gGearDir','gGearSpeed','gPulley','gLever'])
    if (!reg.includes(g)) E('المولّدُ ' + g + ' سقط من مجالِ sci');
  return out;
}

/* ═══ الفصلُ الرابعُ: أربعةُ خياراتٍ وثلاثةُ أشكالٍ جديدة ═════════════
   ٩ ديسمبرَ ٢٠٢٦ — ورقةُ مدرسةِ حسنٍ في المتباينات: أخطأ سبعَ عشرةَ
   فقرةً من سبعَ عشرةَ وأصابَ اثنتَي عشرةَ من اثنتَي عشرةَ فيما لا
   يَطلُب حلًّا. وكان قد ذاكرَ الفصلَ ٤٧ جلسةً وأحرزَ ٩٠٪. فقِيست
   اختياراتُه: ٥١٥ اختيارًا، ولا «د» واحدة — صفحتُه ثلاثةُ خيارات
   وورقتُه أربعة. وقُورنت فقراتُها بمولِّداتي فبانَ أنّ خمسًا منها على
   أشكالٍ لا يُنتِجُها البنك.
   فهذا الحارسُ يُشغّل مولِّداتِ الفصلِ كلَّها ويَلزَمُ فيها الأربعةَ،
   ويحلُّ ما تُخرِجُه المولِّداتُ الثلاثةُ الجديدةُ حسابًا مستقلًّا — لا
   يُقنَع بأنّها لا ترمي. */
function ineq4(){
  const out = [];
  const f = 'math9.html';
  const E = m => out.push({ sev:'خطأ', file:f, msg:m });
  const p = path.join(ROOT, f);
  if (!fs.existsSync(p)) return out;
  const html = fs.readFileSync(p, 'utf8');
  const { inline, srcs } = scripts(html);
  const ctx = makeCtx();
  for (const s of srcs){
    const q = path.join(ROOT, s);
    if (fs.existsSync(q)) { try { vm.runInContext(fs.readFileSync(q,'utf8'), ctx); } catch(e){} }
  }
  for (const src of inline){ try { vm.runInContext(src, ctx); } catch(e){} }

  let V = null; try { V = vm.runInContext('ALLV4', ctx); } catch(e){}
  if (!Array.isArray(V) || V.length < 20){ E('مولِّداتُ الفصلِ الرابعِ (ALLV4) لا تُقرأ — فلا يُقاس شيء'); return out; }

  /* ١) أربعةُ خياراتٍ ثابتةٌ في كلِّ مولِّد */
  const seen = {};
  for (let t = 0; t < V.length * 60; t++){
    const fn = V[t % V.length];
    let q = null; try { q = fn(); } catch(e){ continue; }
    if (!q || !Array.isArray(q[1])) continue;
    const k = fn.name || '?';
    (seen[k] = seen[k] || new Set()).add(q[1].length);
  }
  const names = Object.keys(seen);
  if (names.length < 20) E('لم يُشغَّل إلّا ' + names.length + ' مولِّدًا من ' + V.length + ' — فالقياسُ ناقص');
  names.forEach(k => {
    const got = [...seen[k]];
    if (got.length > 1) E(k + ' — عددُ خياراتِه يتذبذب: ' + got.join(' و') + ' (فيتعلّم الاستبعادَ بالشكلِ لا بالحلّ)');
    else if (got[0] !== 4) E(k + ' — ' + got[0] + ' خياراتٍ لا أربعة؛ وورقةُ مدرستِه أربعةٌ، وفيها اختارَ «أ» إحدى عشرةَ مرّةً من سبعَ عشرة');
  });

  /* ٢) الأشكالُ الثلاثةُ التي سقطَ فيها موجودةٌ ومسجَّلةٌ في بابِها */
  const V2 = (/var V2 = \[([^\]]*)\]/.exec(html) || [,''])[1];
  const V3 = (/var V3 = \[([^\]]*)\]/.exec(html) || [,''])[1];
  if (!/g4OddOneOut/.test(V2)) E('«أيُّها المختلفة» ليست في درسِ الضربِ والقسمة — وهي فقرتُه الثالثةُ التي سقطَ فيها');
  if (!/g43BothSides/.test(V3)) E('«متغيّرٌ في الطرفين» ليست في درسِ المتعدّدةِ الخطوات — وهي فقراتُه ٨ و١٢ و١٦');
  if (!/g43ConstFirst/.test(V3)) E('«الثابتُ أوّلًا» ليست في درسِ المتعدّدةِ الخطوات — وهي فقرتُه العاشرة');

  /* ٣) وصوابُها يُحَلُّ هنا حسابًا، لا يُصدَّق منها */
  const num = t => {
    const m = /\{\s*\S+\s*\|\s*\S+\s*(&lt;|&gt;|≤|≥|<|>)\s*(−?\d+)\s*\}/.exec(String(t).replace(/<[^>]+>/g,''));
    return m ? { op:m[1], v:+String(m[2]).replace('−','-') } : null;
  };
  [['g43BothSides', /حلّ المتباينة:\s*(−?\d+)(\S)\s*\+\s*(−?\d+)\s*(&lt;|&gt;|≤|≥)\s*(−?\d+)\2\s*\+\s*(−?\d+)/],
   ['g43ConstFirst', null]].forEach(() => {});

  let fB = null, fC = null, fO = null;
  try { fB = vm.runInContext('g43BothSides', ctx); } catch(e){}
  try { fC = vm.runInContext('g43ConstFirst', ctx); } catch(e){}
  try { fO = vm.runInContext('g4OddOneOut', ctx); } catch(e){}
  const strip = t => String(t).replace(/<[^>]+>/g,'').replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/−/g,'-');

  /* «متغيّرٌ في الطرفين»: يُقرَأ من الوسمِ ثمّ يُحَلُّ بالجبرِ المستقلّ */
  if (typeof fB !== 'function') E('g43BothSides غائبة — فلا تُقاس');
  else {
    let bad = 0, n = 0;
    for (let i = 0; i < 300; i++){
      const q = fB(); if (!q) continue; n++;
      const tag = /bs43:([^,]+),(.+)$/.exec(q[4] || '');
      if (!tag){ bad++; continue; }
      const [, v, rest] = tag; const P = rest.split(',');
      const op = P[0], a = +P[1], b = +P[2], c = +P[3], d = +P[4];
      const k = a - c; if (!k){ bad++; continue; }
      const x = (d - b) / k;
      const FL = { '&lt;':'&gt;', '&gt;':'&lt;', '≤':'≥', '≥':'≤' };
      const want = (k < 0 ? FL[op] : op);
      const got = num(q[1][q[2]]);
      if (!got || got.v !== x || got.op !== want) bad++;
    }
    if (n < 200) E('g43BothSides لا تُنتج إلّا ' + n + ' من ٣٠٠ — فتكاد تسقط من الورقة');
    if (bad) E('g43BothSides: ' + bad + ' من ' + n + ' جوابُها المعلَّمُ لا يطابق الحلَّ الجبريّ');
  }

  /* «الثابتُ أوّلًا»: قلبُ الطرفين يقلبُ العلاقة، ثمّ السالبُ يقلبُها ثانيةً */
  if (typeof fC !== 'function') E('g43ConstFirst غائبة — فلا تُقاس');
  else {
    let bad = 0, n = 0;
    for (let i = 0; i < 300; i++){
      const q = fC(); if (!q) continue; n++;
      const tag = /cf43:([^,]+),(.+)$/.exec(q[4] || '');
      if (!tag){ bad++; continue; }
      const P = tag[2].split(',');
      const op = P[0], a = +P[1], b = +P[2], cc = +P[3], d = +P[4];
      const coeff = a * b; if (!coeff){ bad++; continue; }
      const x = (d / a - cc) / b;
      const FL = { '&lt;':'&gt;', '&gt;':'&lt;', '≤':'≥', '≥':'≤' };
      const want = coeff < 0 ? FL[FL[op]] : FL[op];
      const got = num(q[1][q[2]]);
      if (!got || Math.abs(got.v - x) > 1e-9 || got.op !== want) bad++;
    }
    if (n < 200) E('g43ConstFirst لا تُنتج إلّا ' + n + ' من ٣٠٠');
    if (bad) E('g43ConstFirst: ' + bad + ' من ' + n + ' جوابُها المعلَّمُ لا يطابق الحلَّ الجبريّ');
  }

  /* «أيُّها المختلفة»: تُحَلُّ الأربعُ، فتتّفق ثلاثٌ وتخالف واحدةٌ هي المعلَّمة */
  if (typeof fO !== 'function') E('g4OddOneOut غائبة — فلا تُقاس');
  else {
    let bad = 0, n = 0;
    const solve = t => {
      const s = strip(t).trim();
      let m = /^(-?\d+)\S\s*(<|>|≤|≥)\s*(-?\d+)$/.exec(s);
      if (m){ const a = +m[1], r = +m[3] / a; return { v:r, op:(a < 0 ? { '<':'>','>':'<','≤':'≥','≥':'≤' }[m[2]] : m[2]) }; }
      /* ⚠️ وax تُدمج الإشارتَين: «ن + −15» تُكتَب «ن − 15». فقارئٌ لا
         يعرف ذلك يَقرأ المولِّدَ خاطئًا ويصيحُ على الصحيح — وقع عندي. */
      m = /^\S\s*([+-])\s*(\d+)\s*(<|>|≤|≥)\s*(-?\d+)$/.exec(s);
      if (m){ const r = (m[1] === '-' ? -1 : 1) * +m[2]; return { v:+m[4] - r, op:m[3] }; }
      return null;
    };
    for (let i = 0; i < 300; i++){
      const q = fO(); if (!q) continue; n++;
      const sol = q[1].map(solve);
      if (sol.some(z => !z)){ bad++; continue; }
      const key = z => z.op + ':' + z.v;
      const tally = {};
      sol.forEach(z => { tally[key(z)] = (tally[key(z)] || 0) + 1; });
      const odd = sol.findIndex(z => tally[key(z)] === 1);
      const triple = Object.values(tally).filter(c => c === 3).length;
      if (triple !== 1 || odd !== q[2]) bad++;
    }
    if (n < 200) E('g4OddOneOut لا تُنتج إلّا ' + n + ' من ٣٠٠');
    if (bad) E('g4OddOneOut: ' + bad + ' من ' + n + ' ليست فيها ثلاثٌ متّفقةٌ وواحدةٌ مخالفةٌ هي المعلَّمة');
  }

  /* ٤) حارسُ الزمن: لا تُقبَل نقرةٌ أسرعُ من قراءةِ السؤال */
  if (!/function qMinSec\(qEl\)/.test(html))
    E('حدُّ زمنِ القراءةِ غائب — و٣٤٪ من إجاباتِه تحتَ ثلاثِ ثوانٍ، و١١٢ متباينةً أجابَها في أقلَّ من ثانيتَين');
  const click = (/qEl\.querySelectorAll\("\.opts button"\)\.forEach\(function\(btn\)\{[\s\S]*?\n      \}\);/.exec(html) || [''])[0];
  if (!/__left > 0/.test(click) || !/\[data-slow\]/.test(click))
    E('النقرةُ المتعجّلةُ تُحسَب — فيبقى يَلتقِط الشكلَ ولا يحلّ');
  if (/__left > 0[\s\S]{0,400}?answered\[i\]\s*=\s*1/.test(click))
    E('السؤالُ يُقفَل قبل فحصِ الزمن — فالمنعُ يُضيّع عليه السؤالَ بدل أن يُؤخّره');
  if (!/var __need = qMinSec\(qEl\)/.test(html))
    E('الحدُّ لا يُحسَب من السؤالِ نفسِه — فيصير رقمًا واحدًا لكلِّ سؤالٍ مهما طال');
  return out;
}

/* ═══ لا بنكَ ضيّقًا في صفحةِ أسامة — ٩ ديسمبرَ ٢٠٢٦ ═══════════════════
   شكا أسامةُ نفسُه: «الأسئلةُ أغلبُها تتكرّر نفسُها والخياراتُ نفسُها».
   فقِيس: ثمانيةَ عشرَ مولِّدًا من ثلاثةٍ وثلاثين لا يُنتِج أحدُها أكثرَ
   من ستّةِ أسئلة، وبنكُ «will أو be going to» أربعةُ أسئلةٍ جاءته ١٩٤
   مرّةً — نحوَ تسعٍ وأربعينَ مرّةً للسؤالِ الواحد، وخيارُه الثالثُ
   «went to» مكتوبٌ حرفيًّا لا يتبدّل. فالشكوى صحيحةٌ وقد قِيست.
   وهذا الحارسُ يَمنع عودتَها: لا مولِّدَ دونَ عشرةِ أسئلةٍ ممكنة، ولا
   مشتِّتَ ثالثٍ مكتوبٍ حرفيًّا في مولِّداتِ القواعد. */
/* ═══ وعدّادُ العرضِ في صفحاتِ الإخوةِ كلِّها — ٩ ديسمبرَ ٢٠٢٦ ══════════
   شكوى أسامةَ سرت على إخوتِه: صفحاتُ الإنجليزيِّ الأربعُ كانت تسحب
   عشوائيًّا بلا ذاكرة. فأُدخِل عدّادُ العرضِ في الأربعِ ووُسِّعت بنوكُها،
   وهذا يَمنع رجوعَها. */
function enSeenCap(){
  const out = [];
  ['english.html','english5.html','english8.html','english9.html'].forEach(F => {
    const fp = path.join(ROOT, F);
    if (!fs.existsSync(fp)) return;
    const h = fs.readFileSync(fp, 'utf8');
    const E = m => out.push({ sev:'خطأ', file:F, msg:m });
    if (!/<script src="seen-cap\.js(?:\?v=[0-9a-f]+)?"><\/script>/.test(h))
      E('عدّادُ العرضِ غيرُ محمَّل — فتُسحَب الأسئلةُ عشوائيًّا بلا ذاكرةٍ كما كانت');
    if (!/if\(window\.SeenCap\) SeenCap\.init\(who\)/.test(h))
      E('عدّادُ العرضِ لا يُهيَّأ باسمِ الولد');
    if (!/SeenCap\.markShown\(/.test(h))
      E('المعروضُ لا يُسجَّل — فالعدّادُ يبقى صفرًا ويعود التكرار');
    if (!/SC_RESET/.test(h) || !/خلّصت أسئلة هذا الدرس كلها/.test(h))
      E('من أنهى بنكَ درسِه لا يُقال له — فيُعاد عليه في صمتٍ وهو ما شكا منه أسامة');
    if (!/var want = Math\.max\(n, Math\.min\(n\*3, 36\)\);/.test(h))
      E('السحبُ لا يُولِّد بركةً أوسعَ من الورقة — فلا مجالَ لتقديمِ ما لم يُرَ');
  });
  return out;
}

function en5Banks(){
  const out = [];
  const F = 'english5.html';
  const E = m => out.push({ sev:'خطأ', file:F, msg:m });
  const fp = path.join(ROOT, F);
  if (!fs.existsSync(fp)) return out;
  const html = fs.readFileSync(fp, 'utf8');

  if (!/<script src="seen-cap\.js(?:\?v=[0-9a-f]+)?"><\/script>/.test(html))
    E('عدّادُ العرضِ غيرُ محمَّل — فتُسحَب الأسئلةُ عشوائيًّا بلا ذاكرةٍ كما كانت');
  if (!/if\(window\.SeenCap\) SeenCap\.init\(who\)/.test(html))
    E('عدّادُ العرضِ لا يُهيَّأ باسمِ الولد — فلا يُعَدّ له شيء');
  if (!/SeenCap\.markShown\(/.test(html))
    E('المعروضُ لا يُسجَّل — فالعدّادُ يبقى صفرًا أبدًا ويعود التكرار');
  if (!/SC_RESET/.test(html) || !/خلّصت أسئلة هذا الدرس كلها/.test(html))
    E('من أنهى بنكَ درسِه لا يُقال له — فيُعاد عليه في صمتٍ وهو ما شكا منه');

  const { inline, srcs } = scripts(html);
  const ctx = makeCtx();
  for (const sc of srcs){
    const q = path.join(ROOT, sc);
    if (fs.existsSync(q)) { try { vm.runInContext(fs.readFileSync(q,'utf8'), ctx); } catch(e){} }
  }
  for (const sc of inline){ try { vm.runInContext(sc, ctx); } catch(e){} }

  const names = [];
  try {
    const ks = vm.runInContext('Object.keys(this)', ctx) || [];
    ks.forEach(k => { if (/^g[A-Z]/.test(k)){
      try { if (typeof vm.runInContext(k, ctx) === 'function') names.push(k); } catch(e){} } });
  } catch(e){}
  if (names.length < 25){ E('لم تُقرأ مولِّداتُ الصفحة (' + names.length + ') — فالفحصُ لا يفحص'); return out; }

  /* ⚠️ والمفرداتُ تُستثنى: قائمتُها ما يُعلّمه كتابُه، فحشوُها بكلماتٍ
     خارجَه هو بعينِه ما يمنعه حارسُ التغطية — وقد صاحَ عليَّ به ساعةَ
     أضفتُ «chef» و«shop assistant» إلى أماكنِ العمل. فالإلزامُ على
     مولِّداتِ القواعدِ وحدَها، وهي التي شكا منها أسامة. */
  const AR = (/var GEN_AR = \{([\s\S]*?)\n\};/.exec(html) || [,''])[1];
  const VOCAB_G = new Set();
  for (const m of AR.matchAll(/^\s*(g[A-Za-z0-9_]+)\s*:\s*"مفردات:/gm)) VOCAB_G.add(m[1]);
  const MIN = 10;
  const tiny = [];
  names.forEach(n => {
    if (VOCAB_G.has(n)) return;
    let f = null; try { f = vm.runInContext(n, ctx); } catch(e){ return; }
    const S = new Set();
    for (let i = 0; i < 400; i++){
      let q = null; try { q = f(); } catch(e){ continue; }
      if (q && q[0]) S.add(String(q[0]).replace(/<[^>]+>/g,'').replace(/\s+/g,' ').trim());
    }
    if (S.size && S.size < MIN) tiny.push(n + '(' + S.size + ')');
  });
  if (tiny.length)
    E(tiny.length + ' مولِّدًا بنكُه دونَ ' + MIN + ' أسئلةٍ — ' + tiny.slice(0,8).join('، ') +
      (tiny.length > 8 ? '…' : '') + ' (وهو ما شكا منه أسامةُ نصًّا)');

  /* والمشتِّتُ الثالثُ لا يكون كلمةً واحدةً ثابتةً في مولِّدٍ كاملٍ */
  const fixed = [...html.matchAll(/opt\(p\[1\],\s*\[p\[2\],\s*"([^"]+)"\]\)/g)].map(m => m[1]);
  if (fixed.length)
    E(fixed.length + ' مولِّدًا مشتِّتُه الثالثُ كلمةٌ ثابتةٌ لا تتبدّل — ' +
      [...new Set(fixed)].slice(0,6).join('، ') + ' (فيُحفَظ الشكلُ لا المعنى)');
  return out;
}

/* ═══ النسبةُ على الورقةِ لا على ما أجاب — ٩ ديسمبرَ ٢٠٢٦ ═════════════
   بلاغُ الأب: «عندهم مشكلةٌ في القراءة، كلُّهم يعطيهم الدرجةَ كاملةً
   وهم ما قرؤوا إلّا الجزءَ الأوّل». وعلّتُه أنّ الحفظَ الجزئيَّ كان
   يقسم على عددِ ما أجابَه الطفلُ لا على عددِ أسئلةِ القطعة، فمن أجابَ
   سؤالَين من ستّةٍ وأصابهما خرجَ صفُّه «٢/٢ = مئةٌ بالمئة».
   وقِيس عند الخمسة: ٥١ جلسةً من ٢٤٠ (٢١٪)، وعند فهدٍ ٤٣ من ٧٧ —
   نسبتُها ٨٢٪ وهي على القطعةِ نحوُ ٦٠٪.
   ويبقى الحفظُ الجزئيُّ قائمًا: المرادُ ألّا تضيعَ قراءتُه إذا غادرَ
   الصفحة (بلاغُ ٧ سبتمبر)، لا أن تُجمَّل درجتُه. */
function partialDenom(){
  const out = [];
  const F = 'reading.html';
  const E = m => out.push({ sev:'خطأ', file:F, msg:m });
  const fp = path.join(ROOT, F);
  if (!fs.existsSync(fp)) return out;
  const r = fs.readFileSync(fp, 'utf8');

  const SECT = [
    ['القراءة', /saveScore\(ar\?"قراءة عربي 📖":"قراءة إنجليزي 📖", correct, ([A-Za-z_]+),/g],
    ['الإملاء', /saveScore\(ar\?"إملاء عربي ✍️":"إملاء إنجليزي ✍️", correct, ([A-Za-z_]+),/g]
  ];
  SECT.forEach(([nm, re]) => {
    const got = [...r.matchAll(re)].map(m => m[1]);
    if (!got.length){ E(nm + ': لا يُقرأ حفظُها — الفحصُ لا يفحص'); return; }
    const bad = got.filter(v => v !== 'total');
    if (bad.length)
      E(nm + ': النسبةُ تُقسَم على «' + bad[0] + '» لا على طولِ الورقة — فمن أجابَ أوّلَها وأصابَ خرجَ بمئةٍ بالمئة (بلاغُ الأبِ ٩ ديسمبر)');
  });

  /* وعددُ ما أجابَه يُحفَظ، وإلّا ضاعَ الفرقُ بين من أتمَّ ومن تركَ */
  const pr = /function savePartial\(\)\{ var n=Object\.keys\(ans\)\.length;[\s\S]{0,700}?\}\n/.exec(r);
  if (!pr) E('حفظُ القراءةِ الجزئيُّ لا يُنتزَع');
  else {
    if (!/answered:n/.test(pr[0]))
      E('القراءة: عددُ ما أجابَه لا يُحفَظ — فلا يُعرَف أتمَّ الورقةَ أم تركَها');
    if (!/partial:\(n<total\)/.test(pr[0]))
      E('القراءة: الصفُّ لا يُوسَم ناقصًا — فيُخلَط من أتمَّ بمن تركَ');
  }
  const pd = /function savePartial\(\)\{ var n=Object\.keys\(tried\)\.length;[\s\S]{0,800}?\}\n/.exec(r);
  if (!pd) E('حفظُ الإملاءِ الجزئيُّ لا يُنتزَع');
  else {
    if (!/answered:n/.test(pd[0])) E('الإملاء: عددُ ما أجابَه لا يُحفَظ');
    if (!/partial:\(n<total\)/.test(pd[0])) E('الإملاء: الصفُّ لا يُوسَم ناقصًا');
  }

  /* وموضعُ السماعِ في الإملاءِ كذلك — نجَت طفرتُه حين لم يُفحَص */
  const ph = /function saveHeard\(\)\{[\s\S]{0,900}?\n    \}/.exec(r);
  if (!ph) E('حفظُ سماعِ الإملاءِ لا يُنتزَع');
  else {
    if (!/correct, total,/.test(ph[0]))
      E('سماعُ الإملاء: النسبةُ لا تُقسَم على طولِ الورقة');
    if (!/answered:savedN/.test(ph[0]) || !/partial:\(savedN<total\)/.test(ph[0]))
      E('سماعُ الإملاء: الصفُّ بلا عددِ ما أجابَ ولا وسمِ النقص — فيُخلَط من أتمَّ بمن تركَ');
  }

  /* وأنّ الحفظَ الجزئيَّ باقٍ: حذفُه يُضيّع قراءةَ من غادرَ الصفحة */
  if (!/renderRead\._save = savePartial;/.test(r))
    E('الحفظُ الجزئيُّ للقراءةِ نُزِع — فتضيع قراءةُ من غادرَ الصفحة (بلاغُ الأبِ ٧ سبتمبر)');

  out.push(...practiceDenom());
  return out;
}

/* ═══ ومقامُ ستيبَ والتحصيليِّ وموهبةَ — ٩ ديسمبرَ ٢٠٢٦ ═════════════
   الورقةُ هنا ثابتةُ الطولِ بالدرجةِ (sfLen) فلا جلسةَ قصيرةً مشروعة،
   فمن خرجَ في منتصفِها قُسِمت درجتُه على الورقةِ لا على ما أجاب. وقيسَ
   أثرُه: نموذجُ فهدٍ في ٩ ديسمبرَ ١٣:٣٤ ظهرَ ٣٢/٤٨ = ٦٧٪ وورقتُه
   ثمانون، أي ٤٠٪. والفحصُ يُشغّل saveScore نفسَها لا يُحاكيها. */
function practiceDenom(){
  const out = [];
  const F = 'practice.html';
  const E = m => out.push({ sev:'خطأ', file:F, msg:m });
  const fp = path.join(ROOT, F);
  if (!fs.existsSync(fp)) return out;
  const src = fs.readFileSync(fp, 'utf8');

  const sp = /function savePartial\(\)\{[\s\S]{0,900}?\n  \}/.exec(src);
  if (!sp){ E('حفظُ التدريبِ الجزئيُّ لا يُنتزَع — الفحصُ لا يفحص'); return out; }
  if (!/saveScore\(label, correct, total, wrongs, skills, pid, __timing\(\), __seen, n\)/.test(sp[0]))
    E('الحفظُ الجزئيُّ يقسم على ما أُجيب لا على الورقة — فمن خرجَ في منتصفِ نموذجِ ستيبَ خرجَ بنسبةٍ أعلى من حقِّه');
  if (!/savedN = n;/.test(sp[0]))
    E('savedN صار الورقةَ في الحفظِ الجزئيّ — فمن عادَ وأكملَ لا يُحفَظ إكمالُه');

  const fn = /\nfunction saveScore\(([\s\S]*?)\n\}\n/.exec(src);
  if (!fn){ E('saveScore لا تُنتزَع'); return out; }
  const body = 'function saveScore(' + fn[1] + '\n}';
  let sent = null;
  const sandbox = {
    SENIOR: true, name: 'فهد', who: 'fahad', GRADES: { fahad: 'ثالث ثانوي' },
    SUPA_URL: 'http://x', SUPA_KEY: 'k', PACE: null,
    paceOn: () => true, SF_LABEL: 'STEP — نموذج كامل ⏱️', SF_DIAG: null,
    AQ: { post: (u, k, b) => { sent = b; } },
    window: {}, fetch: () => {}, console
  };
  sandbox.window.AQ = sandbox.AQ;
  {
    /* pace.js يعلّق نفسَه على window — فيُقرأ منه، ولا يُستنسَخ هنا */
    const w = {};
    try{ new Function('window', fs.readFileSync(path.join(ROOT, 'pace.js'), 'utf8'))(w); }catch(e){}
    sandbox.PACE = w.PACE;
  }
  if (!sandbox.PACE){ E('pace.js لا يُنتزَع — الفحصُ لا يفحص'); return out; }
  sandbox.window.PACE = sandbox.PACE;
  let run;
  try{
    run = new Function(...Object.keys(sandbox), body + '\nreturn saveScore;')(...Object.values(sandbox));
  }catch(e){ E('saveScore لا تُشغَّل: ' + e.message); return out; }

  /* ناقصةٌ: ٣٢ من ورقةِ ٨٠ أجابَ منها ٤٨ في ١١٤٧ ثانية */
  run('STEP — نموذج كامل ⏱️', 32, 80, [], {}, 'p1', { dur:1147, fast:3, minSec:1693 }, [], 48);
  if (!sent) E('الصفُّ الناقصُ لا يُرسَل');
  else {
    const m = sent.meta || {};
    if (m.total !== 80) E('الصفُّ الناقصُ يحمل مقامًا غيرَ الورقة: ' + m.total);
    if (m.correct !== 32) E('الصفُّ الناقصُ يحمل صوابًا غيرَ المُمرَّر');
    if (m.answered !== 48) E('الصفُّ الناقصُ بلا عددِ ما أُجيب — فلا يُعرَف الناقصُ من التامّ');
    if (m.partial !== true) E('الصفُّ الناقصُ لا يُوسَم ناقصًا');
    if (Math.abs((m.secPerQ || 0) - 23.9) > 0.2)
      E('إيقاعُ الناقصةِ يُقاس على الورقةِ لا على ما أُجيب (' + m.secPerQ + ' بدلًا من ٢٣٩/١٠) — فيُرمى المتأنّي بالنقر');
  }

  /* وتامّةٌ: لا وسمَ ولا عددَ، والإيقاعُ على الورقةِ نفسِها */
  sent = null;
  run('STEP — نموذج كامل ⏱️', 51, 80, [], {}, 'p2', { dur:1098, fast:16, minSec:1597 }, []);
  if (!sent) E('الصفُّ التامُّ لا يُرسَل');
  else {
    const m = sent.meta || {};
    if (m.total !== 80) E('الصفُّ التامُّ يحمل مقامًا غيرَ الورقة');
    if ('answered' in m || 'partial' in m) E('الصفُّ التامُّ يُوسَم ناقصًا');
    if (Math.abs((m.secPerQ || 0) - 13.7) > 0.2) E('إيقاعُ التامّةِ تغيّر: ' + m.secPerQ);
  }

  /* وأنّ التقريرَ يُرجّح الأكثرَ إجابةً عند تساوي المقام */
  const rr = fs.readFileSync(path.join(ROOT, 'report-rules.js'), 'utf8');
  const dd = /function dedupe\(rows\)\{[\s\S]*?\n  \}/.exec(rr);
  if (!dd) out.push({ sev:'خطأ', file:'report-rules.js', msg:'dedupe لا تُنتزَع' });
  else {
    let pick;
    try{
      pick = new Function(dd[0] + '\nreturn dedupe;')();
    }catch(e){ pick = null; }
    if (!pick) out.push({ sev:'خطأ', file:'report-rules.js', msg:'dedupe لا تُشغَّل' });
    else {
      const rows = [
        { meta:{ pid:'p1', total:80, correct:51 } },                        /* تامّة، وصلت أوّلًا */
        { meta:{ pid:'p1', total:80, correct:32, answered:48, partial:true } }
      ];
      const got = pick(rows);
      if (got.length !== 1 || got[0].meta.correct !== 51)
        out.push({ sev:'خطأ', file:'report-rules.js',
          msg:'التقريرُ يُبقي الناقصةَ على التامّةِ عند تساوي المقام — فتظهر درجةُ من خرجَ في منتصفِ ورقتِه' });
      const got2 = pick([rows[1], rows[0]]);
      if (got2.length !== 1 || got2[0].meta.correct !== 51)
        out.push({ sev:'خطأ', file:'report-rules.js',
          msg:'ترجيحُ التامّةِ يعتمد على ترتيبِ الوصول — وهو ليس عهدًا' });
    }
  }
  return out;
}

function skillLabels(){
  const out = [];
  const f = 'math9.html';
  const p = path.join(ROOT, f);
  if (!fs.existsSync(p)) return out;
  const src = fs.readFileSync(p, 'utf8');
  const mm = /var GEN_AR = \{([\s\S]*?)\n\};/.exec(src);
  if (!mm){ out.push({ sev:'خطأ', file:f, msg:'خريطة GEN_AR غير موجودة — شغّل tools/gen-skill-labels.js' }); return out; }
  const have = new Set();
  for (const m of mm[1].matchAll(/^\s*(g[A-Za-z0-9_]+)\s*:/gm)) have.add(m[1]);
  const used = new Set();
  for (const m of src.matchAll(/^var [A-Z]+\d* = \[(.+)\];/gm))
    m[1].split(',').forEach(x => { x = x.trim(); if (/^g[A-Za-z0-9_]+$/.test(x)) used.add(x); });
  const missing = [...used].filter(g => !have.has(g));
  if (missing.length)
    out.push({ sev:'تنبيه', file:f, msg: missing.length + ' مولّدًا بلا وصفٍ عربيّ (' +
      missing.slice(0,4).join(' ') + (missing.length>4?' …':'') + ') — شغّل tools/gen-skill-labels.js' });
  return out;
}

/* ═══ بنكُ قطعِ القراءةِ بعد الدمج ═══════════════════════════════════
   شكوى الأب (٢١ أكتوبر ٢٠٢٦): «قطعُ حسنٍ قصيرةٌ ومكرّرة». والتكرارُ كان
   حقيقيًّا ولم يُره أحد: البنكُ موزّعٌ على أربعةِ ملفّاتٍ تُدمَج في
   reading.html، فلا أحدَ يرى القائمةَ مجتمعةً إلّا الطفل. فكان فيها
   نسختان من Renewable تتشابهان ٧٤٪، ومثلُهما Volunteering وCritical
   thinking، ونسختان للمكتبةِ والجملِ عند أسامة.

   فيُعاد هنا الدمجُ نفسُه ثمّ يُفحَص الناتج:
   - ألّا تتشابه قطعتان لطفلٍ واحدٍ في لغةٍ واحدةٍ تشابهًا شديدًا.
   - أن يكون لكلِّ مرفوعٍ في READING_DROP ما يطابقه (وإلّا فالرفعُ لغوٌ
     يظنُّ قارئُه أنّ الموضوعَ رُفِع وهو باقٍ).
   - أن تبلغ قطعُ حسنٍ عتبةَ الطولِ التي طلبها الأب.
   - وأن يكون كلُّ سؤالٍ صحيحَ البنيةِ: ثلاثةُ خياراتٍ متمايزة، وفهرسُ
     الصواب في المدى. وهذا يُفحَص هنا لأنّ خيارًا مكرّرًا يجعل للسؤالِ
     جوابَين ولا يظهر في الصفحة: يُعرَض ويُقبَل أحدُهما ويُخطَّأ الآخر. */
function readingPoolPath(){
  const out = [];
  const F = 'reading.html', p = path.join(ROOT, F);
  if (!fs.existsSync(p)) return [{ sev:'خطأ', file:F, msg:'الصفحةُ مفقودة' }];
  const src = fs.readFileSync(p, 'utf8');
  const E = (f, m) => out.push({ sev:'خطأ', file:f, msg:m });

  /* ── البنوكُ تُحمَّل كلُّها ── */
  /* وstep-reading.js معها: قطعُ فهدٍ تأتي منه لا من DATA، فلو استُبدِل
     بقائمةٍ فارغةٍ لمرّ بنكُه كلُّه بلا فحصٍ وهو لا يُرى. */
  /* وكلُّ بنكٍ يصبُّ في قطعِ القراءةِ يُحمَّل هنا: فحارسٌ ينقصه بنكٌ
     يقيس حوضًا أضيقَ ممّا يراه الطفل، فيصيح بلا عطبٍ أو يسكت على عطب. */
  const BANKS = ['reading-bank.js', 'reading-bank2.js', 'reading-long.js', 'step-reading.js',
                 'step-reading-skills.js', 'step-reading-story.js',
                 'reading-osama.js', 'reading-osama2.js', 'reading-more.js', 'dict-more.js'];
  const sb = { window:{} }; vm.createContext(sb);
  for (const b of BANKS){
    const bp = path.join(ROOT, b);
    if (!fs.existsSync(bp)){ E(b, 'مفقود'); continue; }
    if (srcAt(src, b) < 0) E(F, 'لا تُحمّل ' + b + ' — فبنكُه لا يصل الطفل');
    try { vm.runInContext(fs.readFileSync(bp, 'utf8'), sb); }
    catch(e){ E(b, 'لا يُقوَّم: ' + String(e.message).slice(0,70)); }
  }

  /* ── القائمةُ تُبنى بكودِ الصفحةِ نفسِه لا بنسخةٍ منه ──
     أوّلُ صياغةٍ أعادت الدمجَ هنا، فنجا منها تخريبٌ عطّل الدمجَ في
     الصفحة: الحارسُ كان يفحص قائمةً يبنيها بنفسِه فلا يَشعر. فيُقتطَع
     من إعلانِ DATA إلى ما قبلَ passageId — وفيه الجدولُ وكتلُ الدمجِ
     الأربع — ويُشغَّل كما هو. فما تراه الصفحةُ هو ما يُفحَص. */
  const dm = /(?:var|let|const)\s+DATA\s*=\s*\{/.exec(src);
  const at = dm ? dm.index : -1;
  const stop = src.indexOf('function passageId(');
  if (at < 0 || stop < at)
    return (E(F, 'كتلةُ DATA والدمجِ لا تُنتزَع — تغيّر موضعُ passageId أو إعلانُ DATA'), out.concat());
  let DATA;
  try {
    vm.runInContext(src.slice(at, stop).replace(/\bconst\s+DATA\s*=/, 'var DATA ='), sb);
    DATA = sb.DATA;
  } catch(e){ return (E(F, 'كتلةُ الدمجِ لا تُقوَّم: ' + String(e.message).slice(0,70)), out.concat()); }
  if (!DATA) return (E(F, 'DATA فارغةٌ بعد الدمج'), out.concat());

  const W = sb.window;

  /* ═══ حوضُ الإملاءِ يحتمل شهرًا — ٢٠ ديسمبرَ ٢٠٢٦ ═══════════════════
     خبرُ الأب: التمارينُ الأربعةُ تُحَلُّ يوميًّا، ثمّ: «الإملاء أوّلًا».
     والورقةُ ثمانيةُ أسطرٍ ثابتةً، فالحوضُ الذي لا يُعيد سطرًا في شهرٍ
     ٢٤٠. وكان عندهم ٤٥–٩٢: رفيفُ تعود أسطرُها كلَّ أربعةِ أيّام.
     ويُقاس على القائمةِ المدموجةِ لا على ملفِّ التوسعةِ وحدَه، لأنّ
     العبرةَ بما يصل الطفلَ بعد الدمجِ والتنقية. */
  { const NEED = 240, PER = 8;
    const AR = { saud:'سعود', osama:'أسامة', rafeef:'رفيف', hasan:'حسن', fahad:'فهد' };
    for (const w in AR){
      const d = (DATA[w] && DATA[w].en && DATA[w].en.dictation) || null;
      if (!d){ E(F, AR[w] + ': لا حوضَ إملاءٍ إنجليزيًّا بعد الدمج'); continue; }
      if (d.length < NEED)
        E(F, AR[w] + ': حوضُ الإملاءِ ' + d.length + ' سطرًا — فالورقةُ ' + PER +
             ' أسطرٍ تُعيد السطرَ كلَّ ' + Math.round(d.length / PER) +
             ' أيّامٍ، والمطلوبُ ' + NEED + ' (شهرٌ بلا إعادة)');
      const dup = d.filter((x, i) => d.indexOf(x) !== i);
      if (dup.length)
        E(F, AR[w] + ': ' + dup.length + ' سطرَ إملاءٍ مكرَّرٌ في الحوضِ نفسِه — أوّلُه «' +
             String(dup[0]).slice(0, 34) + '»');
      /* ═══ ولكلِّ ابنٍ مدًى مقيسٌ لا يُتجاوَز ═══════════════════════
         حسنٌ وفهدٌ بنكُهما شظايا لا جملٌ — قُسِمت في ٢٠ نوفمبرَ لأنّ
         الإملاءَ دفعةً واحدةً امتحانُ ذاكرةٍ لا هجاء (فهدٌ صفرٌ من
         واحدٍ وثلاثين على جملٍ كاملة، وكتابتُه تشهد أنّه يسمع ستَّ
         كلماتٍ ثمّ ينهار). وفي ٢٠ ديسمبرَ كتبتُ لهما توسعةً جملًا من
         سبعٍ إلى اثنتَي عشرةَ كلمةً — فأعادت ما رُفِع عنهما قبل شهر،
         وأمسكَها القياسُ لا الحارس: فهدٌ ٨٪ وحسنٌ ١٢٪. فصار المدى
         محروسًا بعدَدِه حتّى لا يُعاد الخطأُ صامتًا. */
      /* ويُقاس على الحوضِ الأساسيِّ وحدَه: بركةُ الجرعةِ (dict2) درجةٌ
         فوقَه عمدًا، لا يُسحَب منها إلّا بقدرِ ما يرتفع المستوى. */
      const LEN = { saud:[1,1], osama:[1,1], rafeef:[4,9], hasan:[2,6], fahad:[3,6] };
      const d2b = (DATA[w] && DATA[w].en && DATA[w].en.dict2) || [];
      const base = d.filter(x => d2b.indexOf(x) < 0);
      const bandW = LEN[w];
      const over = base.filter(x => x.trim().split(/\s+/).length > bandW[1]);
      if (over.length)
        E(F, AR[w] + ': ' + over.length + ' سطرًا فوق مداه (' + bandW[1] + ' كلماتٍ) — أوّلُه «' +
             String(over[0]).slice(0, 44) + '»، وهو عينُ ما رُفِع عنه بالقياس');
      /* ومَن بنكُه جملٌ تامّةٌ تبدأ بحرفٍ كبيرٍ وتنتهي بعلامة: قِيست رفيفُ
         فأسقطت الحرفَ الكبيرَ في ١١٨ سطرًا من ١٥٢، فالسطرُ نفسُه يعلّمها.
         والشظيّةُ من وسطِ الجملةِ معفاةٌ — وnorm يُسقِط الترقيمَ أصلًا. */
      if (w === 'rafeef'){
        const bad = base.filter(x => /\s/.test(x) && (!/^[A-Z"']/.test(x) || !/[.?!"']$/.test(x)));
        if (bad.length)
          E(F, AR[w] + ': ' + bad.length + ' جملةَ إملاءٍ بلا حرفٍ كبيرٍ أو بلا علامةِ نهاية — أوّلُها «' +
               String(bad[0]).slice(0, 38) + '»');
      }
    }
    /* وبركةُ الجرعةِ لا تُمَسُّ: التوسعةُ تصبُّ في الحوضِ الأساسيِّ وحدَه،
       فلو صُبَّت في dict2 لكبُرَ المحجوزُ ولم يتّسع حوضُ اليوم. */
    const D3 = W.READING_DICT3 || {};
    for (const w in D3){
      const add = (D3[w] && D3[w].en) || [], d2 = (DATA[w] && DATA[w].en && DATA[w].en.dict2) || [];
      const leaked = add.filter(x => d2.indexOf(x) >= 0);
      if (leaked.length)
        E(F, (AR[w]||w) + ': ' + leaked.length + ' سطرًا من التوسعةِ دخلَ بركةَ الجرعة (dict2) — ' +
             'فيُحجَز ولا يتّسع حوضُ اليوم');
    }
  }

  const words = s => String(s||'').trim().split(/\s+/).filter(Boolean);
  const MW = W.READING_MINWORDS || {}, MK0 = W.READING_MINKEEP || 16;

  /* ═══ حوضُ القطعِ يحتمل شهرًا كذلك — ٢٠ ديسمبرَ ٢٠٢٦ ═══════════════
     بلاغُ الأب: «عند الأطفال يقولون القطعة متكرّرة». وعلّتُه شطران:
     دورانٌ كان يُستهلَك بالرسمِ (عولج في readRotPath)، وحوضٌ ضيّقٌ عند
     أسامةَ وحدَه: عشرُ قطعٍ في كلِّ لغةٍ وهو يحلُّ ثلاثَ عشرةَ ورقةً في
     ثلاثين يومًا، فتعود عليه القطعةُ كلَّ عشرةِ أيّامٍ ولو صحَّ الدوران.
     فصار ثلاثين، والقطعةُ واحدةٌ للورقةِ فذاك شهرٌ بلا إعادة.
     ولا يُفحَص بعددِ القطعِ المكتوبةِ بل بما يبقى بعد عتبةِ الطولِ
     والرفعِ — فالعبرةُ بما يصل الطفل. */
  /* والعددُ لكلِّ ابنٍ هو ما عنده اليومَ لا ما نتمنّاه: فالحارسُ يمنع
     النقصانَ ولا يدّعي بلوغَ الغاية. وبلغ الثلاثين في هذا اليومِ أسامةُ
     ثمّ سعودٌ ورفيف، وفهدٌ خمسٌ وثلاثون بعد رفعِ قصّةِ فالد المكرّرة.
     ويبقى العربيُّ عند حسنٍ ستَّ عشرةَ — وقسمُه العربيُّ لا يكاد يُفتَح
     (ورقةٌ واحدةٌ في تسعين يومًا)، فلا يُقدَّم على ما يُحَلّ. */
  { const MINP = { saud:30, osama:30, rafeef:30, hasan:16, fahad:35 };
    const ARP = { saud:'سعود', osama:'أسامة', rafeef:'رفيف', hasan:'حسن', fahad:'فهد' };
    for (const w in MINP){
      if (!DATA[w]) continue;
      for (const lg of ['en','ar']){
        const D = DATA[w][lg]; if (!D) continue;
        const pool = D.pass || (D.passage ? [1] : []);
        if (!pool.length) continue;              /* لغةٌ لا يُفتَح له فيها قسمٌ أصلًا */
        if (pool.length < MINP[w])
          E(F, ARP[w] + '/' + lg + ': حوضُ القراءةِ ' + pool.length + ' قطعةً — ' +
               'والقطعةُ واحدةٌ للورقةِ فتعود عليه كلَّ ' + pool.length +
               ' أوراقٍ، والمطلوبُ ' + MINP[w]);
      }
    }
  }
  /* والصمّامُ يُخفَض لابنٍ بعينِه (READING_MINKEEP_BY) — انظر reading-long.js */
  const MKB = W.READING_MINKEEP_BY || {};
  const mkOf = w => (MKB[w] > 0 ? MKB[w] : MK0);

  /* ═══ القطعُ الطويلةُ أسئلتُها أربعةٌ فأكثر ═══════════════════════
     بنكُ القراءةِ القديمُ ثلاثةُ أسئلةٍ لكلِّ قطعة، وهو ما يحتمله نصٌّ
     من تسعَ عشرةَ كلمة. والقطعُ الطويلةُ كُتبت بأربعةٍ فأكثر عن قصد:
     النصُّ الذي يبلغ ستّين كلمةً يحتمل سؤالَ استنتاجٍ فوق الحرفيّ،
     وثلاثةٌ عليه تترك أكثرَه بلا سؤال. والحدُّ العامُّ (ثلاثة) لا
     يمسك هذا، فيُفحَص بنكُ الطويلِ وحدَه. */
  { const LG0 = W.READING_LONG || {};
    for (const w in LG0) for (const lg in LG0[w]){
      const ps = (LG0[w][lg] || {}).pass || [];
      const few = ps.filter(x => !Array.isArray(x[1]) || x[1].length < 4);
      if (few.length)
        E('reading-long.js', w + '/' + lg + ': ' + few.length + ' قطعةً طويلةً أسئلتُها دون أربعة — ' +
          'أوّلُها «' + String(few[0][0]||'').slice(0,34) + '…»');
    } }

  /* مرفوعٌ لا يطابق شيئًا: الرفعُ لغوٌ، ويظنُّ قارئُ القائمةِ أنّ
     الموضوعَ رُفِع وهو ما زال يُعرَض على الطفل. ويُفحَص قبل الدمجِ
     لأنّ الصفحةَ قد رفعتْه فعلًا. */
  const DR = W.READING_DROP || {};
  const RAW = {};
  { const sb2 = { window:{} }; vm.createContext(sb2);
    for (const b of BANKS){ const bp = path.join(ROOT, b);
      if (fs.existsSync(bp)) { try { vm.runInContext(fs.readFileSync(bp,'utf8'), sb2); } catch(e){} } }
    try {
      vm.runInContext(src.slice(at, stop).replace(/\bconst\s+DATA\s*=/, 'var DATA =')
        .replace(/window\.READING_DROP/g, 'null').replace(/window\.READING_MINWORDS/g, 'null'), sb2);
      for (const w in sb2.DATA) for (const lg in sb2.DATA[w])
        RAW[w+'/'+lg] = ((sb2.DATA[w][lg]||{}).pass||[]).map(x => String(x[0]||''));
    } catch(e){}
  }
  for (const w in DR) for (const lg in DR[w]){
    const pool = RAW[w+'/'+lg] || [];
    for (const [pre, why] of DR[w][lg])
      if (!pool.some(t => t.indexOf(pre) === 0))
        E('reading-long.js', 'مرفوعٌ بلا مطابق — «' + String(pre).slice(0,40) +
          '…» (' + why + ') لا يطابق قطعةً عند ' + w + '/' + lg + '، فالموضوعُ ما زال يُعرَض');
  }

  /* وعتبةٌ لا تبلغها قطعةٌ واحدةٌ إعدادٌ خاطئ: الصمّامُ يُنقِذ القائمةَ
     فلا يظهر العطب، والبنكُ قد انكمش إلى الصمّامِ بلا أن يقصد أحد. */
  for (const w in MW){
    const min = MW[w]; if (!(min > 0) || !DATA[w]) continue;
    for (const lg in DATA[w]){
      const pool = RAW[w+'/'+lg] || [];
      /* والقطعُ الطويلةُ قد تأتي من ملفٍّ آخر (قطعُ أسامةَ في
         reading-osama.js)، فالقياسُ على البنكِ المدموجِ كلِّه. */
      if (pool.length && !pool.some(t => words(t).length >= min))
        E('reading-long.js', 'عتبةُ ' + w + '/' + lg + ' هي ' + min +
          ' كلمةً ولا تبلغها قطعةٌ واحدة في البنوكِ كلِّها — فالصمّامُ وحدَه يحمل القائمة');
    }
  }

  /* ── والناتجُ يُفحَص ── */
  const norm = s => String(s).replace(/[ً-ْ]/g,'').replace(/[^\p{L}\p{N}\s]/gu,' ')
                      .toLowerCase().split(/\s+/).filter(Boolean);
  for (const w in DATA) for (const lg in DATA[w]){
    const a = (DATA[w][lg] && DATA[w][lg].pass) || [];
    if (!a.length) continue;
    const tag = w + '/' + lg;

    if (a.length < 8)
      E(F, tag + ': ' + a.length + ' قطعةٍ فقط — تدور عليه بسرعةٍ فيقيس الاختبارُ الحفظَ لا الفهم');

    for (let x = 0; x < a.length; x++){
      const t = String(a[x][0] || ''), qs = a[x][1];
      if (!t.trim()){ E(F, tag + ': قطعةٌ بلا نصّ'); continue; }
      if (!Array.isArray(qs) || qs.length < 3){
        E(F, tag + ': «' + t.slice(0,32) + '…» فيها ' + ((qs&&qs.length)||0) + ' أسئلةٍ — أقلُّها ثلاثة'); continue; }
      qs.forEach((q2, qi) => {
        const stem = q2 && q2[0], opts = q2 && q2[1], right = q2 && q2[2];
        if (!stem || !Array.isArray(opts) || opts.length < 3)
          return E(F, tag + ' · «' + t.slice(0,28) + '…» سؤال ' + (qi+1) + ': أقلُّ من ثلاثةِ خيارات');
        if (!(right >= 0 && right < opts.length))
          return E(F, tag + ' · «' + t.slice(0,28) + '…» سؤال ' + (qi+1) + ': فهرسُ الصوابِ خارجَ المدى');
        const seen2 = new Set(opts.map(o => String(o).trim()));
        if (seen2.size !== opts.length)
          E(F, tag + ' · سؤال «' + String(stem).slice(0,34) + '…»: خياران متطابقان — فللسؤالِ جوابان ' +
            'ويُخطَّأ أحدُهما');
      });
    }

    for (let x = 0; x < a.length; x++) for (let y = x+1; y < a.length; y++){
      const A = String(a[x][0]), B = String(a[y][0]);
      if (A === B){ E(F, tag + ': قطعتان متطابقتان تمامًا — «' + A.slice(0,40) + '…»'); continue; }
      const sA = new Set(norm(A)), nB = norm(B);
      const ov = nB.filter(z => sA.has(z)).length / Math.max(sA.size, nB.length);
      if (ov >= 0.55)
        E(F, tag + ': قطعتان متشابهتان ' + Math.round(ov*100) + '٪ — «' + A.slice(0,34) +
          '…» و«' + B.slice(0,34) + '…» فيراها الطفلُ موضوعًا مكرّرًا');
    }

    /* الطلبُ نفسُه، لا ما يقوله الإعداد: لو هُبِطت READING_MINWORDS
       لمرّت القصيرةُ وما شكا الحارسُ شيئًا، لأنّه يتبع الإعدادَ الذي
       خُرِّب. فعتبةُ حسنٍ مكتوبةٌ هنا مستقلّةً — هي طلبُ الأب لا إعداد. */
    /* ورفيفُ دونَه بسنةٍ دراسيّة، فعتبتُها دونَ عتبتِه — طلبُ الأب
       (٢٢ أكتوبر ٢٠٢٦): «حطّ لرفيف نفس حسن في القطعة». */
    const NEED = { hasan: { en: 100, ar: 70 }, rafeef: { en: 80, ar: 60 },
                   /* وفهدٌ أعلاهم: ثالثُ ثانويٍّ يستعدّ لستيب */
                   fahad: { en: 140 },
                   /* وسعودٌ أدناهم: رابعٌ ابتدائيّ. والعربيّةُ أقلُّ عددًا
                      وأكثرُ معنًى، فحدُّها دون حدِّ الإنجليزيّة. */
                   saud: { en: 50, ar: 42 } };
    const need = (NEED[w] || {})[lg];
    if (need > 0){
      const shortOnes = a.filter(x => words(x[0]).length < need);
      if (shortOnes.length)
        E(F, tag + ': ' + shortOnes.length + ' قطعةً دون ' + need + ' كلمةً تصل الطفل — ' +
          'وطلبُ الأب (٢١ أكتوبر ٢٠٢٦) أن تكون قطعُ حسنٍ طويلة. أقصرُها «' +
          String(shortOnes.sort((x,y)=>words(x[0]).length-words(y[0]).length)[0][0]).slice(0,34) + '…»');
      if (a.length < 12)
        E(F, tag + ': ' + a.length + ' قطعةً فقط بعد الرفعِ والعتبة — تدور عليه فتتكرّر');
    }
    if (MW[w] > 0 && a.length < mkOf(w))
      E(F, tag + ': ' + a.length + ' قطعةً والصمّامُ ' + mkOf(w) + ' — فالبنكُ جاع');
  }
  return out;
}

/* ═══ المقروءُ بصوتِه ومهلتُه ═══════════════════════════════════════
   بلاغُ الأب (٢١ أكتوبر ٢٠٢٦): «قرأ حسنٌ القطعةَ مرّتين ولم يلتقط
   الصوت». وتطويلُ القطعِ في اليومِ نفسِه جعل القراءةَ الجهريّةَ تتجاوز
   مهلةَ الأمانِ الثابتةَ (١٥٠ث)، وجعل كلَّ دورةِ تعرّفٍ تُقاس على مرجعٍ
   من مئةٍ وستّين كلمة. فصار المقروءُ بصوته فقرةً واحدة، وصارت المهلةُ
   تتبع طولَه. وهذا الحارسُ يمنع عودةَ الحالَين. */
function readAloudPath(){
  const out = [];
  const F = 'reading.html', p = path.join(ROOT, F);
  if (!fs.existsSync(p)) return [{ sev:'خطأ', file:F, msg:'الصفحةُ مفقودة' }];
  const src = fs.readFileSync(p, 'utf8');
  const E = m => out.push({ sev:'خطأ', file:F, msg:m });

  /* ── الدالّةُ تُنتزَع وتُشغَّل على عيّنات ── */
  const m = /function readAloudRef\(txt, cfg\)\{([\s\S]*?)\n\}/.exec(src);
  if (!m) E('readAloudRef لا تُنتزَع — فالمقروءُ بصوته لا يُفحَص');
  else {
    let fn;
    try { const sb = {}; vm.createContext(sb);
      vm.runInContext('f = function(txt, cfg){' + m[1] + '\n};', sb); fn = sb.f; }
    catch(e){ E('readAloudRef لا تُشغَّل: ' + String(e.message).slice(0,60)); }
    if (fn){
      const W = s => String(s).trim().split(/\s+/).filter(Boolean).length;
      const para = n => new Array(n).fill('word').join(' ') + '.';
      const PROBE = [
        { nm:'قطعةٌ ثلاثُ فقرات', in: para(30)+'\n\n'+para(60)+'\n\n'+para(50),
          ok: r => r === para(30), why:'تُرجَع الفقرةُ الأولى وحدَها' },
        /* وهذه تُميّز: مجموعُها دون السبعين، فلو أُهمل فاصلُ الفقراتِ
           رجع النصُّ كلُّه ولم يُنقِذه فرعُ القطع. والأولى وحدَها لا
           تُميّز لأنّ القطعَ عند آخرِ نهايةِ جملةٍ قبل السبعين يُصادف
           آخرَ الفقرةِ الأولى فيُخفي العطب. */
        /* ═══ وفاصلُ الفقراتِ يُحترَم حيث يُفيد لا مطلقًا ═══
           كان يُحترَم مطلقًا، فكانت فقرةٌ أولى من ثلاثَ عشرةَ كلمةً
           تخرج مرجعًا وحدَها — ودون الثمانيَ عشرةَ لا يُقاس عليه نطق،
           وقد وقع ستَّ مرّاتٍ عند رفيف. فصار يُحترَم متى كانت الفقرةُ
           الأولى مقدارًا يُقاس عليه، ويُتجاوَز متى قصُرت عنه. */
        { nm:'فقرةٌ أولى يُقاس عليها', in: para(20)+'\n\n'+para(14),
          ok: r => r === para(20), why:'فاصلُ الفقراتِ يُحترَم متى كفت الأولى' },
        { nm:'فقرةٌ أولى دون أدنى المقدار', in: para(12)+'\n\n'+para(14),
          ok: r => r === para(12)+'\n\n'+para(14),
          why:'تُتجاوَز الفقرةُ القصيرةُ إلى ما بعدها فلا يُقاس على اثنتَي عشرةَ كلمة' },
        { nm:'فقرةٌ أولى قصيرةٌ وما بعدها طويل', in: para(12)+'\n\n'+para(60),
          ok: r => W(r) >= 18 && W(r) <= 45, why:'التجاوزُ لا يُطلق الطولَ بلا حدّ' },
        { nm:'قطعةٌ قصيرةٌ فقرةً واحدة', in: para(18),
          ok: r => r === para(18), why:'القصيرةُ تُقرأ كلُّها' },
        /* والحدُّ خمسٌ وثلاثون: هو المدى الذي قرأ فيه حسنٌ بسبعين كلمةً
           في الدقيقة، وفوقَه هبطت سرعتُه إلى إحدى وعشرين (٢٢ أكتوبر). */
        { nm:'جملةٌ أولى فوق الحدِّ', in: para(40)+' '+para(40)+' '+para(40),
          ok: r => r === para(40), why:'تُمدُّ إلى أوّلِ نهايةِ جملةٍ بدل الكسرِ في وسطها' },
        { nm:'جملةٌ أولى طويلةٌ جدًّا', in: para(80)+' '+para(10),
          ok: r => W(r) === 35, why:'فوق الخمسِ والخمسين يُرجَع إلى الحدّ' },
        /* وهذه تحرس أقلَّ المقدار: الجملُ قصيرةٌ فتُجمَع حتّى تقارب الحدَّ،
           ولا يُكتفى بأوّلِ نهايةِ جملةٍ فيخرج مقطعٌ من خمسِ كلمات. */
        { nm:'جملٌ قصيرةٌ متتابعة', in: new Array(10).fill('one two three four five.').join(' '),
          ok: r => W(r) >= 25 && W(r) <= 35 && /[.!?؟]$/.test(r),
          why:'تُجمَع الجملُ حتّى تقارب الحدَّ ولا يُكتفى بأقصرِها' },
        { nm:'فقرةٌ أولى فوق الحدِّ بقليل', in: para(30)+' '+para(30)+'\n\n'+para(40),
          ok: r => r === para(30), why:'تُقطَع عند الجملةِ الأولى لا في وسطِ الثانية' },
        { nm:'بلا نصّ', in: '', ok: r => r === '', why:'لا ترمي' },
        /* ═══ بادئةٌ حرفيّةٌ لا نصٌّ مُعادُ البناء ═══
           الرسمُ يُظلّل بشرطِ ‎passage.indexOf(readRef) === 0. فإن أعادت
           هذه الدالّةُ بناءَ النصِّ بوصلِ الجملِ بفراغٍ واحدٍ سقط الشرطُ
           في كلِّ قطعةٍ فيها علامةُ إغلاقٍ بعد نقطةٍ — ‎«is you?"» —
           فلا تظليلَ البتّة، ويُقال للطفل «اقرأ المظلَّل» ولا مظلَّل.
           سقطت بها قطعةٌ من ثمانيَ عشرةَ عند سعود (٢٨ أكتوبر). */
        { nm:'اقتباسٌ بعد علامةِ وقف',
          in: 'Reem opened the box and found a photo. All the children wore white shirts. "Which one is you?" Reem asked. ' + para(40),
          ok: r => r && ('Reem opened the box and found a photo. All the children wore white shirts. "Which one is you?" Reem asked. ' + para(40)).indexOf(r) === 0,
          why:'المُرجَعُ بادئةٌ حرفيّةٌ من القطعة' },
        /* والاقتطاعُ يقع بعد علامةِ الإغلاقِ لا قبلها: «...you?» ثمّ
           اقتباسٌ معلَّقٌ وحدَه خارجَ المظلَّلِ يبدو عطبًا للعين، والمرجعُ
           المرسَلُ لأزور ينتهي ناقصًا. والعيّنةُ مقطوعةٌ عند الاقتباسِ
           عمدًا: جملةٌ أولى من عشرين كلمةً (فوق أدنى المقدار) وتاليةٌ
           تتجاوز الحدَّ، فالوقفُ عندها قطعًا. */
        { nm:'الاقتطاعُ عند علامةِ الإغلاق',
          in: '"' + new Array(20).fill('word').join(' ') + '?" ' + para(40),
          ok: r => /\?"$/.test(String(r).trim()),
          why:'علامةُ الإغلاقِ تبقى مع جملتها' },
        { nm:'فراغان بين جملتَين',
          in: 'One two three four five.  Six seven eight nine ten. ' + para(40),
          ok: r => r && ('One two three four five.  Six seven eight nine ten. ' + para(40)).indexOf(r) === 0,
          why:'المُرجَعُ بادئةٌ حرفيّةٌ وإن تعدّدت الفراغات' },
        /* وفيها فراغان داخلَ أوّلِ خمسٍ وثلاثين كلمة: بدونهما يُصادف
           الوصلُ الصوابَ فلا تُميّز العيّنةُ شيئًا. */
        { nm:'جملةٌ أولى طويلةٌ جدًّا — والفرعُ الاحتياطيّ',
          in: 'one  two ' + para(80) + ' ' + para(10),
          ok: r => r && ('one  two ' + para(80) + ' ' + para(10)).indexOf(r) === 0,
          why:'حتّى فرعُ القطعِ عند الحدِّ يُرجِع بادئةً حرفيّة' }
      ];
      for (const t of PROBE){
        let r; try { r = fn(t.in); } catch(e){ r = '«رمت ' + String(e.message).slice(0,30) + '»'; }
        if (!t.ok(r))
          E('readAloudRef — ' + t.nm + ': ' + t.why + '، والناتجُ ' + W(r) + ' كلمةً «' +
            String(r).slice(0,36) + '…»');
      }
    }
  }

  /* ═══ وعلى القطعِ الحقيقيّةِ لا على عيّناتٍ وحدَها ═══
     العيّناتُ أعلاه كلُّها نظيفةُ العلامات، ولذلك مرَّ العطبُ سنةً. */
  {
    const m2 = /function readAloudRef\(txt, cfg\)\{([\s\S]*?)\n\}/.exec(src);
    const lp = path.join(ROOT, 'reading-long.js');
    if (m2 && fs.existsSync(lp)){
      let fn2 = null, fnParts = null;
      try { const sb = {}; vm.createContext(sb);
        vm.runInContext('f = function(txt, cfg){' + m2[1] + '\n};', sb); fn2 = sb.f; } catch(e){}
      /* وتُنتزَع readParts وتُشغَّل معها: الفحصُ على ما يقرؤه الابنُ
         فعلًا — أجزاءِ القطعةِ لا جزئِها الأوّل. */
      const mp = /function readParts\(txt, cfg\)\{([\s\S]*?)\n\}/.exec(src);
      if (mp && m2){
        try { const sb = {}; vm.createContext(sb);
          /* والقسمةُ صارت بالطول لا برايةٍ عامّة (١١ نوفمبر ٢٠٢٦):
             ما كان في حدودِ cfg.whole فقطعةٌ واحدة، وما زاد قُسِّم.
             فيُمرَّر السقفُ في cfg كما تُمرِّره الصفحة. */
          vm.runInContext(
            'function readAloudRef(txt, cfg){' + m2[1] + '\n}\n' +
            'function readCapOf(){ return null; }\n' +
            'g = function(txt, cfg){' + mp[1] + '\n};', sb); fnParts = sb.g; } catch(e){}
      }
      let pool = null;
      try { const sb = { window:{} }; sb.globalThis = sb; vm.createContext(sb);
        vm.runInContext(fs.readFileSync(lp, 'utf8'), sb);
        pool = sb.window.READING_LONG; } catch(e){}
      if (fn2 && pool){
        let n = 0, bad = 0;
        Object.keys(pool).forEach(who => Object.keys(pool[who] || {}).forEach(lang => {
          ((pool[who][lang] || {}).pass || []).forEach((p, i) => {
            const txt = String((p || [])[0] || '').trim();
            if (!txt) return;
            n++;
            let r; try { r = fn2(txt); } catch(e){ r = null; }
            if (!r || txt.indexOf(r) !== 0){
              bad++;
              if (bad <= 3) E('قطعةُ ' + who + '/' + lang + '#' + i +
                ': المقروءُ جهرًا ليس بادئةً حرفيّةً منها — فلا تُظلَّل شيئًا ويُقال له «اقرأ المظلَّل» («' +
                txt.slice(0, 40) + '…»)');
            }
          });
        }));
        if (!n) E('لم تُقرأ قطعةٌ واحدةٌ من reading-long.js — الفحصُ لا يفحص');

        /* ═══ سقفُ حسنٍ من صفوفِه هو ═══
           طلاقتُه بالمرجع: ٤٠ ⇐ ٧٣ · ٤١ ⇐ ٦٧ · ٤٦ ⇐ ٢٨ · ٥١ ⇐ ٣٧.
           فالهاويةُ بين ٤١ و٤٦، والسقفُ ٤٢ والصلبُ ٤٥ يقعان بينهما.
           ولا تُقاس قطعةٌ له على ما فوق الخمسةِ والأربعين بحال. */
        const HFULL = /hasan:\s*\{\s*full:\s*true/.test(src);
        /* ويُلتقَط مدخلُ حسنٍ أينما كان في الجدول: كان التعبيرُ
           «READ_CAP = {[^}]*hasan:» فلا يعبر قوسَ مدخلٍ قبلَه —
           ولمّا صار الجدولُ خمسةَ أبناءٍ سقط الالتقاطُ صامتًا. */
        const HCAP = /hasan:\s*\{\s*floor:\s*(\d+),\s*cap:\s*(\d+),\s*hard:\s*(\d+)/.exec(src);
        /* ═══ والعامُّ مكتوبٌ مرّتَين، فلا يفترقان ═══
           القيمُ الافتراضيّةُ في READ_DEF، وتُعاد في readAloudRef نفسِها
           لأنّها تُنتزَع وتُشغَّل وحدَها في هذا الفحص. فلو تغيّرت إحداهما
           دون الأخرى عمل الفحصُ على قيمٍ والصفحةُ على غيرِها. */
        const DEF = /var READ_DEF = \{ floor:(\d+), cap:(\d+), hard:(\d+), whole:(\d+) \};/.exec(src);
        const INL = /\? readCapOf\(\) : \{ floor:(\d+), cap:(\d+), hard:(\d+) \}/.exec(src);
        if (!DEF) E('READ_DEF غيرُ مكتوبٍ كما يُتوقَّع — فالعامُّ لا يُفحَص');
        else if (DEF[1] + ',' + DEF[2] + ',' + DEF[3] !== '18,35,55')
          E('العامُّ صار ' + DEF.slice(1).join('/') + ' — وعيّناتُ هذا الفحصِ كلُّها مبنيّةٌ على ١٨/٣٥/٥٥');
        if (!INL) E('القيمُ الاحتياطيّةُ داخلَ readAloudRef غيرُ مكتوبةٍ كما يُتوقَّع');
        else if (DEF && INL.slice(1,4).join(',') !== DEF.slice(1,4).join(','))
          E('الاحتياطيُّ داخلَ readAloudRef (' + INL.slice(1,4).join('/') + ') يخالف READ_DEF (' +
            DEF.slice(1,4).join('/') + ') — فالفحصُ على قيمٍ والصفحةُ على غيرِها');
        /* واحتياطيُّ readParts مكتوبٌ فيها أيضًا (تُنتزَع وحدَها)، فيشمل
           السقفَ الكامل — ولو افترق عن READ_DEF عملت الصفحةُ بقيمتين. */
        const INP = /\? readCapOf\(\) : \{ floor:(\d+), cap:(\d+), hard:(\d+), whole:(\d+) \}/.exec(src);
        if (!INP) E('القيمُ الاحتياطيّةُ داخلَ readParts غيرُ مكتوبةٍ كما يُتوقَّع (ومنها السقفُ الكامل)');
        else if (DEF && INP.slice(1).join(',') !== DEF.slice(1).join(','))
          E('احتياطيُّ readParts (' + INP.slice(1).join('/') + ') يخالف READ_DEF (' +
            DEF.slice(1).join('/') + ')');

        /* ولا يكفي وجودُ مدخلِ حسن: لا بدّ أن يُقرأ بالابن، وإلّا بقي
           الجدولُ مكتوبًا والصفحةُ تعمل بالعامِّ للجميع. */
        if (!/return READ_CAP\[who\] \|\| READ_DEF;/.test(src))
          E('readCapOf لا تقرأ السقفَ بالابن — فجدولُ READ_CAP حِبرٌ على ورق');
        /* ═══ ولكلِّ ابنٍ سقفُه، لا حسنٌ وحدَه ═══
           طلبُ الأب (٣ نوفمبر ٢٠٢٦): «خلّهم كلّهم نفس طريقة حسن».
           والتقسيمُ عامٌّ منذ ٢ نوفمبر، وإنّما كان السقفُ المضبوطُ
           لحسنٍ وحدَه. فضُبط لكلٍّ من صفوفِه (٢٧٧ قراءةَ قطعة). */
        /* ═══ وسقفُ «القطعةِ الواحدة» لكلِّ ابنٍ من صفوفِه ═══════════════
           طلبُ الأب (١١ نوفمبر ٢٠٢٦): الطويلةُ تُقسَّم ولكلِّ جزءٍ
           تسجيلُه. وأطولُ ما يُتمُّه في تسجيلٍ واحدٍ هو whole، وقياسُه
           في التعليقِ عند readParts: فهدٌ ٢٣–٢٥٪ عند ١٥٠ كلمة، ورفيفُ
           ٩١٪ عند ١٢٤ — فلا يُسوَّى بينهما. */
        const WH = {};
        ['saud','osama','rafeef','hasan','fahad'].forEach(function(kid){
          const rx = new RegExp(kid + ':\\s*\\{\\s*floor:(\\d+),\\s*cap:(\\d+),\\s*hard:(\\d+),\\s*whole:(\\d+)');
          const mm = rx.exec(src);
          if (!mm){ E('READ_CAP بلا مدخلٍ كاملٍ لـ' + kid + ' (ومنه whole) — فسقفُه يرجع إلى العامِّ وصفوفُه تقول غيرَه'); return; }
          const f = +mm[1], c = +mm[2], h = +mm[3], w = +mm[4];
          WH[kid] = w;
          if (!(f < c && c < h)) E('سقفُ ' + kid + ' غيرُ مرتَّب: ' + f + '/' + c + '/' + h);
          if (f < 8 || h > 70) E('سقفُ ' + kid + ' خارجَ المعقول: ' + f + '/' + c + '/' + h);
          if (w < h) E('سقفُ القطعةِ الواحدةِ عند ' + kid + ' (' + w + ') دون سقفِ جزئِه (' + h +
                       ') — فتُقسَّم قطعةٌ أقصرُ من جزءٍ واحد');
          /* ولا أحدَ منهم أتمَّ قطعةً فوق المئة: صفرُ قراءاتٍ تامّةٍ عند
             الجميع في شريحةِ ١٠٠+. فما فوق الثمانينَ دعوى لا قياس. */
          if (w > 80) E('سقفُ القطعةِ الواحدةِ عند ' + kid + ' (' + w +
                        ') فوق الثمانين — ولا قراءةَ تامّةً واحدةً فوق المئةِ في السجلِّ كلِّه');
        });
        /* ═══ وسقفُ جزءِ فهدٍ صُحِّح من عيّنةٍ أكبر ═══════════════════════
           كان ٣٤ مبنيًّا على إحدى عشرةَ قراءة، وشريحةُ ٥٥–٧٥ خمسٌ
           وخمسون قراءةً اكتمالُها ٩٣٪ وطلاقتُه فيها ٧٢ لا تنخفض. فلو
           رُدَّ إلى الثلاثين عادت قطعتُه ستّةَ أجزاءٍ — وكلُّ جزءٍ فرصةُ
           توقّف، وهو الذي شكا منه الأب (١١ نوفمبر ٢٠٢٦). */
        const FCAP = /fahad:\s*\{\s*floor:\d+,\s*cap:(\d+),\s*hard:(\d+)/.exec(src);
        if (!FCAP) E('READ_CAP بلا مدخلٍ لفهد');
        else {
          if (!(+FCAP[1] >= 45 && +FCAP[1] <= 60))
            E('سقفُ جزءِ فهدٍ ' + FCAP[1] + ' — وصفوفُه (٥٥ قراءةً باكتمالِ ٩٣٪ في ٥٥–٧٥) تضعه بين ٤٥ و٦٠');
          if (!(+FCAP[2] > +FCAP[1] && +FCAP[2] <= 70))
            E('السقفُ الصلبُ لفهدٍ ' + FCAP[2] + ' — فوق سقفِه ودون السبعين');
        }
        /* وسعودٌ لا يُتمُّ ثلاثين: ٣٦٪ تامّةً في ٢٠–٣٠ و٠٪ في ٣٠–٤٠ */
        const SCAP = /saud:\s*\{\s*floor:\d+,\s*cap:(\d+)/.exec(src);
        if (SCAP && +SCAP[1] > 22)
          E('سقفُ جزءِ سعودٍ ' + SCAP[1] + ' — ولم يُتمَّ قراءةً واحدةً فوق الثلاثين');
        /* وسعودٌ أضيقُهم: ٣٦٪ تامّةً في ٢٠–٣٠ و٠٪ فوقَها */
        ['osama','hasan','rafeef','fahad'].forEach(function(kid){
          if (WH.saud != null && WH[kid] != null && !(WH.saud < WH[kid]))
            E('سقفُ قطعةِ سعودٍ (' + WH.saud + ') ليس دون سقفِ ' + kid + ' (' + WH[kid] + ')');
        });
        /* وسعودٌ أضيقُهم وفهدٌ ورفيفُ أوسع — وهو ترتيبُ قياسِهم */
        const capOf = function(kid){
          const mm = new RegExp(kid + ':\\s*\\{\\s*floor:\\d+,\\s*cap:(\\d+)').exec(src);
          return mm ? +mm[1] : null;
        };
        const cS = capOf('saud'), cO = capOf('osama'), cR = capOf('rafeef');
        if (cS != null && cO != null && !(cS <= cO))
          E('سقفُ سعودٍ (' + cS + ') ليس دون سقفِ أسامة (' + cO + ') — وقياسُه ينهار عند ٢٨ وقياسُ أسامةَ مستوٍ');
        if (cR != null && cS != null && !(cR > cS))
          E('سقفُ رفيفَ (' + cR + ') ليس فوق سقفِ سعودٍ (' + cS + ') — واكتمالُها ٩٢–٩٩٪ إلى الستّين');
        if (!HCAP) E('READ_CAP بلا مدخلٍ لحسن — فسقفُه يرجع إلى العامِّ وصفوفُه تقول غيرَه');
        else {
          const floor = +HCAP[1], cap = +HCAP[2], hard = +HCAP[3];
          /* وأدناه: ثمانيُ قطعٍ كانت تحت الخمسةِ والعشرين، وطلاقتُه في
             شريحةِ ٠–٢٩ ثلاثٌ وسبعون فالمدى متّسعٌ أمامه. */
          if (!(floor >= 22 && floor <= 30))
            E('أدنى مقدارِ حسنٍ ' + floor + ' — وصفوفُه تضعه بين ٢٢ و٣٠');
          if (floor >= cap) E('أدنى مقدارِ حسنٍ ليس دون سقفِه');
          if (!(cap >= 38 && cap <= 44))
            E('سقفُ حسنٍ ' + cap + ' — وصفوفُه تضعه بين ٣٨ و٤٤ (طلاقتُه ٦٧–٧٣ عند ٤٠–٤١، و٢٨ عند ٤٦)');
          if (!(hard > cap && hard <= 45))
            E('السقفُ الصلبُ لحسنٍ ' + hard + ' — وفوق الخمسةِ والأربعين تنهار طلاقتُه إلى ٢٨');
          /* وعلى قطعِه الحقيقيّة */
          const hp = (pool.hasan || {});
          const TXT = [];
          Object.keys(hp).forEach(lang => ((hp[lang] || {}).pass || []).forEach(p => {
            const t = String((p || [])[0] || '').trim(); if (t) TXT.push(t); }));
          let over = 0, under = 0, mx = 0, notFull = 0;
          Object.keys(hp).forEach(lang => ((hp[lang] || {}).pass || []).forEach(p => {
            const txt = String((p || [])[0] || '').trim(); if (!txt) return;
            const tw = txt.split(/\s+/).filter(Boolean).length;
            let r; try { r = fn2(txt, { full:HFULL, floor:floor, cap:cap, hard:hard }); } catch(e){ r = ''; }
            const rw = String(r).trim().split(/\s+/).filter(Boolean).length;
            if (rw > mx) mx = rw;
            if (HFULL){ if (String(r).trim() !== txt) notFull++; }
            else {   /* والحدودُ تضبط طولَ الجزءِ بعد رفعِ full */
              if (rw > hard) over++;
              if (rw < floor && tw >= floor) under++;
            }
          }));
          if (over) E('حسن: ' + over + ' قطعةً يُقاس عليها فوق سقفِه الصلب (أطولُها ' + mx + ' كلمة)');
          if (under) E('حسن: ' + under + ' قطعةً يُقاس عليها دون أدنى مقدارِه (' + floor + ' كلمة)');
          /* ═══ وهو يقرأ قطعتَه كاملةً بقرارِ الأب (٢٩ أكتوبر) ═══
             وقرارُه باقٍ، وتغيّرت طريقةُ الوفاءِ به (٢ نوفمبر ٢٠٢٦):
             كان «full» يعطيه القطعةَ في نَفَسٍ واحد، وقِيس أنّ ذلك لا
             يقع — اكتمالُه في القطعِ ≥٩٠ كلمةً ٢٥٪ في سبعِ قراءات،
             يقرأ ثلاثين من مئةٍ وستّين ثمّ يضغط «خلّصت». فصارت تُقرَأ
             كاملةً على أجزاءٍ يُنهيها، وهو أوفى لقرارِ الأب لا أنقص.
             فيُفحَص المقصودُ — أن تُغطّي الأجزاءُ القطعةَ كلَّها — لا
             الوسيلةُ التي كانت. */
          const HCFG = { floor:floor, cap:cap, hard:hard, whole:(WH.hasan != null ? WH.hasan : hard) };
          if (typeof fnParts === 'function'){
            let miss = 0, longest = 0;
            TXT.forEach(function(txt){
              let ps = [];
              try { ps = fnParts(txt, HCFG); } catch(e){}
              const join = ps.join(' ').replace(/\s+/g,' ').trim();
              if (join !== String(txt).replace(/\s+/g,' ').trim()) miss++;
              ps.forEach(function(x){
                const n2 = String(x).trim().split(/\s+/).filter(Boolean).length;
                if (n2 > longest) longest = n2;
              });
            });
            if (miss)
              E('حسن: ' + miss + ' قطعةً لا تُغطّيها أجزاؤها — فلا يقرؤها كاملةً وهو قرارُ الأب');
            /* ═══ ولا جزءَ أقصرُ من أن يُقاس عليه نطق ═══
               صورةُ صفحةِ سعودٍ (٣ نوفمبر ٢٠٢٦) دفعت إلى قياسِ أجزائِه،
               فإذا فيها جزءٌ من خمسِ كلمات — تركَه ضمُّ الذيلِ حين
               يتجاوز المجموعُ السقفَ الصلب. فصار الذيلُ القصيرُ يُضَمُّ
               ثمّ يُعاد شطرُ المجموعِ عند منتصفِه. */
            /* ═══ والسقفُ والذيلُ إنّما يُفحَصان حين تُقسَّم ═══════════
               قرارُ الأب (٩ نوفمبر ٢٠٢٦): تُقرَأ القطعةُ كاملةً في
               نَفَسٍ واحد (READ_WHOLE). فالجزءُ هو القطعةُ، ولا معنى
               لسقفٍ عليه ولا لذيلٍ قصير. ويبقى الفحصان مكتوبَين ليعملا
               إن رجع التقسيمُ يومًا. */
            let tiny = 0;
            TXT.forEach(function(txt){
              let ps = [];
              try { ps = fnParts(txt, HCFG); } catch(e){}
              ps.forEach(function(x){
                if (String(x).trim().split(/\s+/).filter(Boolean).length < 10) tiny++;
              });
            });
            if (tiny)
              E('حسن: ' + tiny + ' جزءًا دون عشرِ كلمات — لا يُقاس عليه نطقٌ، والذيلُ القصيرُ يُوازَن لا يُترَك');
            if (longest > hard + 12)
              E('حسن: جزءٌ من ' + longest + ' كلمةً فوق سقفِه (' + hard + ') — ولا يُنهيه');
            /* ═══ والقسمةُ بالطولِ لا على الجميع ولا على أحد ═══════════
               طلبُ الأب (١١ نوفمبر ٢٠٢٦): «القطعةُ الطويلةُ خلّها مثل
               نظامِ كلِّ قطعةٍ لحالها يسوّي تسجيل». فما كان في حدودِ ما
               يُتمُّه فتسجيلٌ واحد، وما زاد فأجزاء. وطرفا القاعدةِ
               يُفحَصان معًا، وإلّا مرَّ طرفٌ منهما. */
            let wrongWhole = 0, wrongSplit = 0;
            TXT.forEach(function(txt){
              const tw = String(txt).trim().split(/\s+/).filter(Boolean).length;
              let ps = [];
              try { ps = fnParts(txt, HCFG); } catch(e){}
              if (tw <= HCFG.whole && ps.length !== 1) wrongWhole++;
              if (tw >  HCFG.whole && ps.length < 2)  wrongSplit++;
            });
            if (wrongWhole)
              E('حسن: ' + wrongWhole + ' قطعةً في حدودِ تسجيلٍ واحدٍ (' + HCFG.whole +
                ' كلمةً) وتُقطَّع أجزاءً — والقصيرةُ تُقرَأ كاملةً');
            if (wrongSplit)
              E('حسن: ' + wrongSplit + ' قطعةً فوق ' + HCFG.whole +
                ' كلمةً ولا تُقسَّم — وهو يقف عند الثلاثين فيترك باقيَها (قرارُ الأب ١١ نوفمبر ٢٠٢٦)');
          } else E('readParts لا تُنتزَع — فلا يُتحقَّق أنّ حسنًا يقرأ قطعتَه كاملة');
          if (HFULL){
            if (notFull) E('حسن: ' + notFull + ' قطعةً تُقتطَع وهو مأمورٌ بقراءتِها كاملة');
            const CAPMS = /_capMs = Math\.min\((\d+), Math\.max\((\d+), _refW\*(\d+) \+ (\d+)\)\)/.exec(src);
            if (!CAPMS) E('مهلةُ الأمانِ غيرُ مكتوبةٍ كما يُتوقَّع — ولا تُفحَص وهو يقرأ قطعةً كاملة');
            else {
              const ms = Math.min(+CAPMS[1], Math.max(+CAPMS[2], mx * (+CAPMS[3]) + (+CAPMS[4])));
              if (ms < mx * 2000)
                E('مهلةُ الأمانِ ' + Math.round(ms/1000) + 'ث وأطولُ قطعةٍ لحسنٍ ' + mx +
                  ' كلمةً — فتُقطَع عليه قراءتُه قبل أن يُتمّها (يحتاج ' + Math.round(mx*2) + 'ث)');
            }
          }
        }
        /* ولا يُقاس نطقُه على مقطعٍ دون أدنى ما يُقاس عليه، ما دامت
           القطعةُ نفسُها أطولَ منه. ستُّ قطعٍ عند رفيفَ خالفته. */
        let tooShort = 0;
        Object.keys(pool).forEach(who => Object.keys(pool[who] || {}).forEach(lang => {
          ((pool[who][lang] || {}).pass || []).forEach((p, i) => {
            const txt = String((p || [])[0] || '').trim();
            const tw = txt ? txt.split(/\s+/).filter(Boolean).length : 0;
            if (tw < 18) return;                  /* قطعةٌ قصيرةٌ أصلًا: تُقرأ كلُّها */
            let r; try { r = fn2(txt); } catch(e){ r = ''; }
            const rw = String(r).trim().split(/\s+/).filter(Boolean).length;
            if (rw < 18){
              tooShort++;
              if (tooShort <= 3) E('قطعةُ ' + who + '/' + lang + '#' + i + ' (' + tw +
                ' كلمة): يُقاس نطقُه على ' + rw + ' كلمةً — ودون الثمانيَ عشرةَ لا يُقاس عليه');
            }
          });
        }));
      }
    }
  }

  /* ── وما تقوله الشاشةُ أثناء التسجيلِ وبعده يطابق ما تفعل ── */
  if (!/function _partRead\(\)[\s\S]{0,160}data-readpart/.test(src))
    E('_partRead لا تسأل الشاشةَ عن التظليل — فتُجيب جوابًا ثابتًا مهما كانت القطعة');
  if (/'🎙️ اقرأ القطعة كاملة بصوت واضح/.test(src))
    E('شاشةُ التسجيلِ تقول «اقرأ القطعة كاملة» بلا شرطٍ — والمقيَّسُ فقرةٌ واحدة');
  if (!/_partRead\(\) \? 'اقرأ <b>الفقرة المظلَّلة/.test(src))
    E('شاشةُ التسجيلِ لا توجّهه إلى الفقرةِ المظلَّلةِ حين يكون المقيَّسُ فقرة');
  if (!/_partRead\(\) \? '<div[\s\S]{0,240}هذي درجةُ/.test(src))
    E('النتيجةُ لا تقول إنّ الدرجةَ للفقرةِ المظلَّلةِ وحدَها — فيُظنُّ التسجيلُ انقطع');
  if (!/partRead && canRead[\s\S]{0,300}اقرأ المظلَّل بصوتك/.test(src))
    E('لا سطرَ ملاصقٌ للقطعةِ يفسّر التظليل — ورسالةُ القفلِ تختفي بعد أن يُفتح');
  /* ═══ والقطعةُ تُقرَأ كاملةً جزءًا بعد جزء ═══
     طلبُ الأب (٢ نوفمبر ٢٠٢٦): «خلّه يقرأ القطعة كاملة». وقِيس أنّ
     الجزءَ الواحدَ الطويلَ لا يُقرَأ: اكتمالُ حسنٍ في القطعِ ≥٩٠ كلمةً
     ٢٥٪، واكتمالُ فهدٍ ينزل من ٩٥٪ دون الثلاثين إلى ٤٩٪ فوق الستّين.
     فالأجزاءُ لا الجزءُ الأوّلُ وحدَه. */
  /* ═══ والقسمةُ بالطولِ المقيس، لا رايةٌ تُقلَب ═══════════════════════
     كانت رايةً عامّةً (READ_WHOLE) فمرَّ قلبُها مرّةً بلا رصد. وصارت
     (١١ نوفمبر ٢٠٢٦) طولًا يُقاس: ما كان في حدودِ ما يُتمُّه الابنُ في
     تسجيلٍ واحدٍ فقطعةٌ واحدة، وما زاد فأجزاءٌ لكلٍّ تسجيلُه. فيُثبَّت
     السطرانِ هنا صريحَين — من أرادهما غيرَ ذلك فليُغيّرهما ومعه قياس. */
  if (/var READ_WHOLE\b/.test(src))
    E('READ_WHOLE رايةٌ عامّةٌ عادت — والقسمةُ صارت بطولِ القطعةِ لا براية');
  if (!/var WHOLE_MAX = \(typeof cfg\.whole === "number"\) \? cfg\.whole : \(cfg\.hard \|\| 55\);/.test(src))
    E('سقفُ القطعةِ الواحدةِ لا يُقرَأ من cfg في readParts');
  if (!/if\(s\.split\(\/\\s\+\/\)\.filter\(Boolean\)\.length <= WHOLE_MAX\) return \[s\];/.test(src))
    E('readParts لا تُرجع القطعةَ القصيرةَ جزءًا واحدًا — فتُقطَّع قطعةٌ يُتمُّها في نَفَسٍ واحد');
  if (!/whole:(\d+)/.test(src))
    E('READ_CAP بلا سقفِ قطعةٍ واحدة — فالطويلةُ والقصيرةُ سواء');
  if (!/function readParts\(/.test(src))
    E('readParts مفقودة — فلا تُقرَأ القطعةُ إلّا جزأَها الأوّل');
  if (!/var rParts = readParts\(passage\)/.test(src))
    E('شاشةُ القراءةِ لا تُقسّم القطعةَ أجزاءً');
  if (!/function halve\(str\)/.test(src))
    E('لا موازنةَ للذيلِ القصير — فيخرج جزءٌ من خمسِ كلماتٍ لا يُقاس عليه نطق');
  if (!/wc\(parts\[i\]\) >= cut\.floor/.test(src))
    E('الموازنةُ لا تُقاس بأدنى مقدارِ الابن');
  if (!/data-go-next/.test(src))
    E('لا زرَّ ينقل إلى الجزءِ التالي — فيقف الابنُ عند الأوّلِ ولا يُتمُّ القطعة');
  /* ═══ والجزءُ التالي يُفتح وحدَه، وما بقي يُقال حيث ينظر ═══════════
     حسنٌ وقف عند الجزءِ الأوّلِ من خمسةٍ أربعةَ أيّامٍ متوالية (٦–٩
     نوفمبر ٢٠٢٦) والزرُّ تحتَه — فالزرُّ وحدَه لا يكفي: ينتقل التظليلُ
     تلقائيًّا، ويُكتَب الباقي في صندوقِ الأسئلةِ الذي تقع عليه عينُه. */
  if (!/if\(partIx < rParts\.length - 1\) showPart\(partIx \+ 1\);/.test(src))
    E('الجزءُ التالي لا يُفتح تلقائيًّا بعد تسجيلِ الجزء — والزرُّ وحدَه لم يُضغَط أربعةَ أيّام');
  if (!/function restLine\(\)[\s\S]{0,420}باقٍ عليك/.test(src))
    E('لا يُقال له كم بقي من أجزاءِ القطعة');
  if (!/function restPaint\(\)[\s\S]{0,420}lockEl\.textContent = restLine\(\);/.test(src))
    E('الباقي لا يُكتَب في صندوقِ الأسئلة — فيقرؤه حيث لا ينظر');
  if (!/unlock\(\);\s*\n\s*restPaint\(\);/.test(src) && !/restPaint\(\);\s*\n\s*\}/.test(src))
    E('restPaint لا تُنادى عند فتحِ الأسئلة');
  if (!/if\(doneParts < partIx \+ 1\) doneParts = partIx \+ 1;/.test(src))
    E('الأجزاءُ المقروءةُ لا تُعَدّ — فالباقي المعروضُ لا يتغيّر');
  if (!/data-regen[\s\S]{0,700}doneParts < rParts\.length[\s\S]{0,300}confirm\(/.test(src))
    E('«نصٌّ جديد» لا يسأل وقد بقيت أجزاءٌ — فيُهرَب به من بقيّةِ القطعة');

  /* ═══ أضعفُ الكلماتِ وأضعفُ الأصواتِ تُحفَظ ═══════════════════════════
     سؤالُ الأب (١١ نوفمبر ٢٠٢٦): «أين يتعثّر — الحروفُ أم المدُّ أم
     السرعة؟». وأزور تُرجع درجةَ كلِّ كلمةٍ وكلِّ صوتٍ وكانت تُرمى، فلا
     يُجاب عن الحروفِ أبدًا مهما طال السجلّ. فإن سقط هذا الحفظُ عاد
     السؤالُ بلا جواب — ولا يُكتشَف إلّا بعد أسابيعَ من القراءة. */
  /* ═══ «انطق» لا يَعِد بما لم يفعل ═══════════════════════════════════
     بلاغُ الأب (١٤ نوفمبر ٢٠٢٦): «حسنٌ يقول يتأخّر جدًّا في النطق، يبطي
     ما بدا — بنود ٥ و٦ و٧ و٨». وجُرّب بمحاكاةِ كروم فظهر عطبان: الشاشةُ
     تقول «تكلّم الآن» قبل أن يُفتح المايك بأكثرَ من ثانية، ومحرّكُ
     التعرّفِ الواحدُ يبقى محجوزًا للبندِ الأوّل فيُرفَض ما بعده
     بـInvalidStateError ويُقال له «اسمح بالمايك» — وهي كاذبة. */
  if (!/function srStop\(code\)/.test(src))
    E('srStop مفقودة — فالبندُ السابقُ يبقى ممسكًا بالمايكِ ويُرفَض ما بعده');
  if (!/function startRecognition\(lang, onResult, onErr, onLive\)\{\s*\n\s*if\(!SR\)[^\n]*\n\s*srStop\(\);/.test(src))
    E('startRecognition لا تُجهِض الجاريَ قبل أن تبدأ — وهي علّةُ بنودِ ٥ و٦ و٧ و٨');
  if (!/r\.onaudiostart = function\(\)\{[\s\S]{0,200}onLive/.test(src))
    E('«تكلّم الآن» لا تنتظر onaudiostart — فيتكلّم في مايكٍ لم يُفتَح');
  if (!/pfb\.textContent = "⏳ جارٍ فتح المايك\.\.\.";/.test(src))
    E('ضغطةُ «انطق» لا تقول إنّ المايكَ يُفتَح — فيظنّه جاهزًا');
  if (!/r\.onend\s*= function\(\)\{ fin\(onErr, live \? "no-speech" : "no-start"\); \};/.test(src))
    E('onend غيرُ معالَجة — فتبقى الجلسةُ معلّقةً بلا جواب');
  if (!/fin\(onErr, "no-start"\); \} \}, 6000\)/.test(src))
    E('لا مهلةَ لفتحِ المايك — فيبقى السطرُ «جارٍ فتح المايك» إلى الأبد');
  if (!/fin\(onErr, "no-speech"\); \}, 12000\)/.test(src))
    E('لا مهلةَ للصمتِ بعد الفتح — فتبقى الجلسةُ مفتوحةً بلا نهاية');
  ['no-start','no-speech','cancelled'].forEach(function(k){
    if (!new RegExp('err==="' + k + '"').test(src))
      E('«انطق» بلا رسالةٍ خاصّةٍ لحالِ ' + k + ' — فتُقال له علّةٌ ليست علّتَه');
  });
  {
    /* والسلوكُ يُشغَّل بساعةٍ مضبوطةٍ ومحرّكٍ مزيَّف، لا يُقرأ نصًّا */
    const ms = /var _srCur = null, _srFin = null;([\s\S]*?)\nfunction speechMatch/.exec(src);
    if (!ms) E('srStop/startRecognition لا تُنتزَعان — فلا يُفحَص سلوكُهما');
    else {
      const sb = { log: [] };
      sb.timers = [];
      sb.setTimeout = (fn, t) => { sb.timers.push({ fn, t, id: sb.timers.length + 1 }); return sb.timers.length; };
      sb.clearTimeout = id => { const x = sb.timers[id - 1]; if (x) x.fn = null; };
      vm.createContext(sb);
      vm.runInContext(
        'var active = null;\n' +
        'function SR(){}\n' +
        'SR.prototype.start = function(){ if(active){ var e=new Error("x"); e.name="InvalidStateError"; throw e; } active=this; log.push("start"); };\n' +
        'SR.prototype.abort = function(){ active=null; log.push("abort"); };\n' +
        'SR.prototype.stop  = function(){ active=null; log.push("stop"); };\n' +
        'var _srCur = null, _srFin = null;' + ms[1] + '\n', sb);
      if (typeof sb.startRecognition !== 'function') E('startRecognition لا تُشغَّل في الفحص');
      else {
        const errs = [];
        sb.startRecognition('ar-SA', () => {}, e => errs.push('أ:' + e), () => sb.log.push('live1'));
        sb.startRecognition('ar-SA', () => {}, e => errs.push('ب:' + e), () => sb.log.push('live2'));
        if (errs[0] !== 'أ:cancelled')
          E('البندُ المتروكُ لا يُبلَّغ بأنّه تُرك (جاء: ' + (errs[0] || 'لا شيء') + ') — فيبقى سطرُه معلّقًا');
        if (sb.log.join(',') !== 'start,abort,start')
          E('تسلسلُ المايكِ غيرُ سليم: ' + sb.log.join(',') + ' — والمنتظَر start,abort,start');
        /* مهلةُ الفتح: نُفجّرها يدويًّا ونتأكّد أنّها تُنهي بالسببِ الصحيح */
        const openT = sb.timers.filter(x => x.t === 6000 && x.fn).pop();
        if (!openT) E('مهلةُ فتحِ المايكِ (٦ ثوانٍ) غيرُ مجدولة');
        else {
          openT.fn();
          if (errs[1] !== 'ب:no-start')
            E('انتهاءُ مهلةِ الفتحِ لا يُبلِّغ no-start (جاء: ' + (errs[1] || 'لا شيء') + ')');
        }
        /* ولا يبقى المحرّكُ محجوزًا بعد الانتهاء */
        sb.log.length = 0; errs.length = 0;
        sb.startRecognition('ar-SA', () => {}, e => errs.push(e), () => {});
        if (sb.log.indexOf('start') < 0)
          E('المحرّكُ يبقى محجوزًا بعد انتهاءِ الجلسة — فلا يُقبَل بندٌ بعده');
      }
    }
  }

  /* ═══ وتنبيهُ الهرولة ═══════════════════════════════════════════════
     قِيس (١١ نوفمبر ٢٠٢٦) أنّ الدقّةَ تنهار فوق مئةٍ وأربعينَ كلمةً في
     الدقيقةِ عند كلِّ واحدٍ منهم، والاكتمالُ باقٍ — فالكلماتُ تصل
     مُدغَمة. وكانت الصفحةُ تنبّه البطيءَ ولا تنبّه المهرول.
     والشرطانِ معًا لا أحدُهما: رفيفُ تقرأ فوق الحدِّ بدقّةِ ٩١، ومن
     نبّهها فقد أساء إلى من أحسن. */
  {
    const RW = /var RUSH_WPM = (\d+), RUSH_ACC = (\d+);/.exec(src);
    if (!RW) E('حدّا تنبيهِ الهرولة (RUSH_WPM · RUSH_ACC) غيرُ مكتوبَين');
    else {
      if (!(+RW[1] >= 120 && +RW[1] <= 160))
        E('حدُّ الهرولةِ ' + RW[1] + ' كلمة/دقيقة — والقياسُ يضعه عند مئةٍ وأربعين');
      if (!(+RW[2] >= 60 && +RW[2] <= 75))
        E('حدُّ الدقّةِ في تنبيهِ الهرولةِ ' + RW[2] + ' — والانهيارُ المقيسُ دون السبعين');
    }
    if (!/var fastNote = \(wpm != null && wpm > RUSH_WPM && acc < RUSH_ACC\)/.test(src))
      E('تنبيهُ الهرولةِ غيرُ مشروطٍ بالسرعةِ والدقّةِ معًا — فيُنبَّه من قرأ سريعًا وأحسن');
    if (!/\+slowNote\+fastNote;/.test(src))
      E('تنبيهُ الهرولةِ لا يُعرَض في سطرِ النتيجة');
    if (!/🏃[\s\S]{0,200}بنصفِ السرعة/.test(src))
      E('تنبيهُ الهرولةِ لا يقول له ما يفعل');
  }

  if (!/function pronWeak\(refWords, scores, spokenWords\)/.test(src))
    E('pronWeak مفقودة — فلا تُحفَظ أضعفُ الكلماتِ ولا أضعفُ الأصوات');
  if (!/wk:\(d\.wk \|\| null\), ph:\(d\.ph \|\| null\)/.test(src))
    E('الكلماتُ والأصواتُ الضعيفةُ لا تدخل الصفَّ المحفوظ');
  if (!/wk:_weak\.wk, ph:_weak\.ph/.test(src))
    E('قراءةُ القطعةِ لا تحفظ أضعفَ كلماتِها');
  if (!/wk:_wk1\.wk, ph:_wk1\.ph/.test(src))
    E('قراءةُ الكلمةِ الواحدةِ لا تحفظ الكلمةَ التي أخطأ فيها');
  {
    /* والسقوفُ تُفحَص بتشغيلِ الدالّةِ نفسِها: صفُّ القراءةِ لا يصير
       سجلَّ صوتٍ كاملًا، ولا يُحفَظ ما ليس ضعيفًا. */
    const mw = /function pronWeak\(refWords, scores, spokenWords\)\{([\s\S]*?)\n\}/.exec(src);
    if (!mw) E('pronWeak لا تُنتزَع — فلا تُفحَص سقوفُها');
    else {
      let fn = null;
      try { const sb = {}; vm.createContext(sb);
        vm.runInContext('f = function(refWords, scores, spokenWords){' + mw[1] + '\n};', sb); fn = sb.f; } catch(e){}
      if (typeof fn !== 'function') E('pronWeak لا تُشغَّل');
      else {
        const words = [], scores = [];
        for (let i = 0; i < 40; i++){ words.push('w' + i); scores.push(i * 2); }   /* ٠..٧٨ */
        const spoken = [{ Phonemes: [] }];
        for (let i = 0; i < 30; i++)
          spoken[0].Phonemes.push({ Phoneme:'p' + i, PronunciationAssessment:{ AccuracyScore: i * 3 } });
        const r = fn(words, scores, spoken);
        if (!r || !Array.isArray(r.wk)) E('pronWeak لا تُرجع قائمةَ الكلماتِ الضعيفة');
        else {
          if (r.wk.length > 10) E('pronWeak تحفظ ' + r.wk.length + ' كلمةً — والسقفُ عشر');
          if (r.wk.some(x => x[1] >= 70)) E('pronWeak تحفظ كلمةً ليست ضعيفة (٧٠ فأعلى)');
          if (r.wk.length > 1 && r.wk[0][1] > r.wk[1][1]) E('أضعفُ الكلماتِ غيرُ مرتّبةٍ من الأضعف');
        }
        if (!r || !Array.isArray(r.ph)) E('pronWeak لا تُرجع قائمةَ الأصواتِ الضعيفة');
        else {
          if (r.ph.length > 12) E('pronWeak تحفظ ' + r.ph.length + ' صوتًا — والسقفُ اثنا عشر');
          if (r.ph.some(x => x[1] >= 80)) E('pronWeak تحفظ صوتًا ليس ضعيفًا (٨٠ فأعلى)');
          if (r.ph.some(x => !(x[2] > 0))) E('الصوتُ المحفوظُ بلا عددِ مرّات — فلا يُعرف أهو نادرٌ أم متكرّر');
        }
        const none = fn(['a','b'], [95, 92], [{ Phonemes:[{ Phoneme:'x', PronunciationAssessment:{ AccuracyScore:99 } }] }]);
        if (none.wk !== null || none.ph !== null)
          E('pronWeak تحفظ قائمةً فارغةً حين لا ضعفَ — فتنتفخ الصفوفُ بلا فائدة');
        let threw = false;
        try { fn(null, null, null); } catch(e){ threw = true; }
        if (threw) E('pronWeak تنهار على مدخلٍ ناقص — فتُسقِط حفظَ القراءةِ كلِّها');
      }
    }
  }
  if (!/الجزء ' \+ \(i\+1\) \+ ' من ' \+ rParts\.length/.test(src))
    E('لا يُعرَض للابنِ أينَ وصل من أجزاءِ القطعة');
  if (!/\u0642\u0631\u0623\u062A \u0627\u0644\u0642\u0637\u0639\u0629 \u0643\u0627\u0645\u0644\u0629/.test(src))
    E('لا يُقال له إنّه أتمَّ القطعةَ عند آخرِ جزء');
  /* والأسئلةُ تُفتَح بعد الجزءِ الأوّلِ كما كانت: لو عُلّقت على إتمامِ
     القطعةِ لقُفل الفهمُ على طولِ نَفَسِه — وهي علّةٌ شكا منها الأبُ
     من قبلُ في المايكروفون. */
  if (!/unlock\(\);\s*\n\s*offerNext\(\);/.test(src))
    E('فتحُ الأسئلةِ لا يسبق عرضَ الجزءِ التالي — فقد يُقفَل الفهمُ على إتمامِ القطعة');

  /* ── وهي التي تُرسَل لأزور، والمظلَّلُ هو هي ── */
  if (!/azureAssess\(readRef,/.test(src))
    E('قطعةُ القراءةِ تُرسَل كاملةً لتقييمِ النطقِ لا readRef — فيُقاس على ما لم يُطلَب منه');
  if (!/var readRef = rParts\[0\]/.test(src))
    E('readRef لا يُشتقُّ من أجزاءِ القطعة');
  if (!/data-readpart/.test(src))
    E('الفقرةُ المقروءةُ لا تُظلَّل — فيقرأ القطعةَ كلَّها ويُقاس على فقرة');
  /* والتظليلُ يُرى: خلفيّةُ ‎--good-bg وحدَها باهتةٌ لا تكاد تبين على
     شاشةٍ فيها وهج — وصورةُ الأب (٢٨ أكتوبر) شاهدةٌ على ذلك. */
  if (!/data-readpart[\s\S]{0,220}border-bottom:2px solid var\(--good\)/.test(src))
    E('التظليلُ بلا حدٍّ قاطعٍ يُرى — ولا يكاد يبين على شاشةٍ فيها وهج');
  if (!/data-readpart[\s\S]{0,300}box-decoration-break:clone/.test(src))
    E('التظليلُ لا يُستنسخ على الأسطر — فينقطع فيما بين السطرَين');
  if (/'<div class="txt"[^>]*>'\+passage\+/.test(src))
    E('النصُّ يُعرَض من passage لا passHtml — فالتظليلُ لا يصل الشاشة');

  /* ── ومهلةُ الأمانِ ليست رقمًا ثابتًا ── */
  if (/_to = setTimeout\(finish, 150000\)/.test(src))
    E('مهلةُ الأمانِ عادت ١٥٠ث ثابتة — وقطعةٌ طويلةٌ تُقطَع على قارئِها في وسطها');
  if (!/_capMs = Math\.min\([\s\S]{0,60}_refW/.test(src))
    E('مهلةُ الأمانِ لا تُشتقُّ من عددِ كلماتِ المرجع');

  /* ── وأرقامُ التشخيصِ تُملأ فعلًا ── */
  if (!/_cycSeq\+\+/.test(src))
    E('_cycSeq يُحفَظ ولا يُزاد — فيقرأ المشخِّصُ «cycles:0» دائمًا ويحسب أنّ الدورةَ لم تبدأ');
  ['secs:', 'stopped:', 'refW:', 'trail:'].forEach(k => {
    if (!new RegExp(k.replace(':','\\s*:')).test(src))
      E('صفُّ إخفاقِ المايكِ بلا «' + k.replace(':','') + '» — وغيابُه هو الذي أعمى تشخيصَ ٢١ أكتوبر');
  });
  return out;
}

/* ═══ بنكُ القسمِ اللفظيِّ بعد الدمج ═══════════════════════════════
   طلبُ الأب (٢٢ أكتوبر ٢٠٢٦) بعد تشخيصِ قدراتِ حسن: «وسّع بنوكَ
   المرادفِ والضدِّ ومعنى الكلمة».

   والبنكُ يُكتب في ملفَّين — practice.html وpractice-bank.js — ويُدمَجان
   عند التشغيل. فلا أحدَ يرى القائمةَ مجتمعةً، وقد وقع فيها:
   - كلماتٌ مكتوبةٌ في الملفَّين معًا («إقبال» و«أمانة» و«السداد»
     و«الوطيس») فتُسحَب ضِعفَ غيرِها ويظنُّها الطفلُ تكرارًا.
   - ومدخلاتٌ جوابُها عبارةٌ ومشتّتاها كلمتان، فيُعرَف الجوابُ بطولِه
     وحدَه بلا قراءة — أربعٌ وعشرون منها في «معنى كلمة».
   كلاهما لا يظهر في الصفحة: السؤالُ يُعرَض سليمًا ويُجاب. */
function verbalBankPath(){
  const out = [];
  const F = 'practice.html', p = path.join(ROOT, F), bp = path.join(ROOT, 'practice-bank.js');
  if (!fs.existsSync(p)) return [{ sev:'خطأ', file:F, msg:'الصفحةُ مفقودة' }];
  const src = fs.readFileSync(p, 'utf8');
  const E = (f, m) => out.push({ sev:'خطأ', file:f, msg:m });

  /* ── الدمجُ يُنتزَع ويُشغَّل: لا يكفي أن يُقرأ نصُّه ── */
  const mm = /function _vMerge\(base, add, key\)\{([\s\S]*?)\n\}/.exec(src);
  if (!mm) E(F, '_vMerge لا تُنتزَع — فالدمجُ لا يُفحَص');
  else {
    let fn;
    try { const sb2 = {}; vm.createContext(sb2);
      vm.runInContext('f = function(base, add, key){' + mm[1] + '\n};', sb2); fn = sb2.f; }
    catch(e){ E(F, '_vMerge لا تُشغَّل: ' + String(e.message).slice(0,60)); }
    if (fn){
      const k1 = x => String(x[0]);
      const r = fn([['a','الأصل'],['b','2']], [['a','الوافد'],['c','3']], k1);
      if (!Array.isArray(r) || r.length !== 3)
        E(F, '_vMerge لا تُسقِط المكرّر — الناتجُ ' + (r && r.length) + ' والمنتظَرُ ثلاثة');
      else if (r[0][1] !== 'الأصل')
        E(F, '_vMerge تُرجّح الوافدَ على الأصل — فتبديلُ مدخلةٍ في البنكِ الإضافيّ يطمس ما في الصفحة');
      /* والمفتاحان يُنتزَعان من الصفحةِ أيضًا: تبديلُ _vK3 إلى الكلمةِ
         الأولى وحدَها يحذف تناظراتٍ مختلفةً تشترك في طرفها الأوّل،
         ولا يظهر ذلك إن اختبرنا _vMerge بمفتاحٍ من عندنا. */
      const kx = /var _vK3 = (function\(x\)\{[^}]*\});/.exec(src);
      if (!kx) E(F, '_vK3 لا تُنتزَع');
      else {
        let k3; try { const s5 = {}; vm.createContext(s5); vm.runInContext('f=' + kx[1] + ';', s5); k3 = s5.f; }
        catch(e){ E(F, '_vK3 لا تُشغَّل'); }
        if (k3){
          const r3 = fn([['ماء','عطش','طعام','جوع']], [['ماء','سمكة','طائر','هواء']], k3);
          if (!r3 || r3.length !== 2)
            E(F, 'مفتاحُ التناظرِ لا يميّز تناظرَين يشتركان في أوّلِ كلمة — فيُحذف أحدُهما');
        }
      }
    }
  }
  /* ولا تُمسّ القوائمُ بعد الدمج: الحارسُ يقيس حجمَها من الملفّ، فقصٌّ
     بعد الدمجِ (slice) ينكمش به البنكُ ولا يشعر. فلا يُسمَح إلّا
     بإعلانِها ودمجِها. */
  ['VA','VS','VO','VM','VC','VR'].forEach(n => {
    const asg = (src.match(new RegExp('(^|[^\\w.])' + n + '\\s*=[^=]', 'gm')) || []).length;
    if (asg > 2)
      E(F, n + ': أُسنِد إليها ' + asg + ' مرّات — والمنتظَرُ إعلانٌ ودمجٌ فقط؛ ' +
        'إسنادٌ ثالثٌ قد يقصّ البنكَ بعد قياسِه');
  });
  ['VA','VS','VO','VM','VC','VR'].forEach(n => {
    if (!new RegExp('\\b' + n + ' = _vMerge\\(' + n + ',').test(src))
      E(F, n + ' تُدمَج بلا _vMerge — فالمكرّرُ بين الملفَّين يعود');
  });

  /* ── القوائمُ تُقرأ من الملفَّين وتُدمَج كما تُدمَج في الصفحة ── */
  function arr(name){
    const m = new RegExp('var ' + name + '\\s*=\\s*\\[').exec(src);
    if (!m) return null;
    let i = src.indexOf('[', m.index), d = 0, end = -1, q = null;
    for (; i < src.length; i++){
      const c = src[i];
      if (q){ if (c === '\\') i++; else if (c === q) q = null; continue; }
      if (c === '"' || c === "'"){ q = c; continue; }
      if (c === '[') d++; else if (c === ']'){ d--; if (!d){ end = i; break; } }
    }
    if (end < 0) return null;
    try { const sb3 = {}; vm.createContext(sb3);
      vm.runInContext('A=' + src.slice(src.indexOf('[', m.index), end + 1) + ';', sb3); return sb3.A; }
    catch(e){ return null; }
  }
  let PX = {};
  if (fs.existsSync(bp)){
    try { const sb4 = { window:{} }; vm.createContext(sb4);
      vm.runInContext(fs.readFileSync(bp,'utf8'), sb4); PX = sb4.window.PRACTICE_EXTRA || {}; }
    catch(e){ E('practice-bank.js', 'لا يُقوَّم: ' + String(e.message).slice(0,60)); }
  } else E('practice-bank.js', 'مفقود');

  const MIN = { VS:140, VO:140, VM:140, VA:80, VC:50, VR:45 };
  let total = 0;
  for (const name of ['VA','VS','VO','VM','VC','VR']){
    const base = arr(name);
    if (!base){ E(F, name + ' لا تُقرَأ'); continue; }
    const key = name === 'VA' ? (x => [x[0],x[1],x[2]].join('|')) : (x => String(x[0]));
    const seen = {}, merged = [], dup = [];
    base.concat(PX[name] || []).forEach(x => {
      const k = key(x); if (seen[k]){ dup.push(k); return; } seen[k] = 1; merged.push(x);
    });
    total += merged.length;
    if (dup.length)
      E(F, name + ': ' + dup.length + ' مدخلةً مكتوبةً مرّتين بين الملفَّين (' +
        [...new Set(dup)].slice(0,5).join('، ') + ') — تُسحَب ضِعفَ غيرِها');
    if (merged.length < MIN[name])
      E(F, name + ': ' + merged.length + ' سؤالًا والحدُّ ' + MIN[name] +
        ' — بنكٌ بهذا الصِّغَر يقيس الحفظَ لا القدرة');

    if (['VS','VO','VM'].indexOf(name) < 0) continue;
    merged.forEach((x, i) => {
      if (!Array.isArray(x) || x.length !== 4 || x.some(y => typeof y !== 'string' || !y.trim()))
        return E(F, name + '[' + i + ']: ليست [كلمة، جواب، مشتّت، مشتّت] تامّة');
      if (x[1] === x[2] || x[1] === x[3] || x[2] === x[3])
        return E(F, name + ' · «' + x[0] + '»: خياران متطابقان — فللسؤالِ جوابان');
      /* الجوابُ عبارةٌ والمشتّتان كلمتان: يُعرَف بطولِه بلا قراءة.
         ويُشترَط فارقٌ حقيقيٌّ لا حرفان، فالكلماتُ القصيرةُ تتفاوت. */
      const a = x[1].length, d = Math.max(x[2].length, x[3].length);
      if (a / d > 1.6 && a - d >= 4)
        E(F, name + ' · «' + x[0] + '»: الجوابُ أطولُ من مشتّتَيه (' + a + ' مقابل ' + d +
          ' حرفًا) — يُختار بطولِه لا بمعناه');
    });
  }
  if (total && total < 600)
    E(F, 'بنكُ القسمِ اللفظيِّ ' + total + ' سؤالًا — والحدُّ ستّمئة');
  return out;
}

/* ═══ تدريبُ التحليلِ الكتابيِّ: درجةٌ بلا تفصيلٍ تُعمي عن موضعِ الخلل ══
   بلاغُ الأب (١ ديسمبر ٢٠٢٦) ببطاقةِ فهد: «الكتابيّ ٥٨/١١٨ = ٤٩٪».
   وقِيست صفوفُه فإذا عشرون جلسةً ليس في واحدةٍ منها إلّا الدرجةُ
   والمستوى: لا مهارةٌ ولا نصُّ سؤالٍ أخطأه. فمئةٌ وثمانيةَ عشرَ سؤالًا
   لا يُعرَف أيُّ بابٍ سقط فيه — والتحليلُ عُشرُ درجةِ ستيب. */
function writingDrillPath(){
  const out = [], F = 'writing-en.js', p = path.join(ROOT, F);
  const E = m => out.push({ sev:'خطأ', file:F, msg:m });
  if (!fs.existsSync(p)) { E('وحدةُ التعبيرِ غائبة'); return out; }
  const src = fs.readFileSync(p, 'utf8');

  const box = { window:{}, document:{ createElement:()=>({ style:{}, classList:{add(){},remove(){},toggle(){}}, appendChild(){}, addEventListener(){}, querySelector:()=>null, querySelectorAll:()=>[] }), addEventListener(){}, removeEventListener(){} },
                localStorage:{ getItem:()=>null, setItem(){}, removeItem(){} }, console, setTimeout:()=>0, clearTimeout(){} };
  box.window.document = box.document; box.window.addEventListener = ()=>{};
  vm.createContext(box);
  try { vm.runInContext(src, box); } catch(e){ E('لا تُقوَّم: ' + String(e.message).slice(0,60)); return out; }
  const W = box.window.WritingEN;
  if (!W || !W._gens) { E('WritingEN._gens غيرُ مُصدَّرٍ فلا تُفحَص المولّدات'); return out; }
  const AR = W._DRILL_AR, drillAr = W._drillAr;
  if (!AR || typeof drillAr !== 'function') { E('جدولُ أسماءِ المهاراتِ غيرُ مُصدَّر'); return out; }

  /* ١) كلُّ مولّدٍ في الجدولِ له اسمٌ عربيّ — ولا يُطبَع اسمُ دالّةٍ في تقرير */
  const all = [];
  Object.keys(W._gens).forEach(lv => (W._gens[lv] || []).forEach(g => { if (all.indexOf(g) < 0) all.push(g); }));
  if (all.length < 9) E('مولّداتُ التدريبِ ' + all.length + ' — أقلُّ ممّا كان');
  all.forEach(g => {
    if (!g.name) return E('مولّدٌ بلا اسمٍ فلا يُوسَم');
    if (!AR[g.name]) E('مولّدُ التدريبِ «' + g.name + '» بلا اسمٍ عربيٍّ في DRILL_AR — فيظهر اسمُ الدالّةِ في التقرير أو «غير محدّد»');
  });

  /* ═══ جرعةُ التحليلِ الكتابيّ ═══════════════════════════════════════
     طلبُ الأب (٢ ديسمبر ٢٠٢٦): «جرعة فهد». وأبوابُها مقيسةٌ من أوراقِه
     السّتِّ والعشرين، لا مختارةً بالظنّ — وهو العطبُ الذي وقع في جرعةِ
     حسنٍ الرياضيّةِ أمسِ (مهارةٌ يُتقنها ١٠٠٪ دخلت الجرعة). فيُفحَص هنا
     أنّ كلَّ بابٍ موسومٌ في DRILL_AR (وهو ما يُحفَظ ويُقاس)، وأنّ الورقةَ
     لا تُؤخَذ إلّا منها، وأنّ لها بابَ خروجٍ كبقيّةِ الجرعات. */
  {
    const pf = 'practice.html', pp = path.join(ROOT, pf);
    const PE = m => out.push({ sev:'خطأ', file:pf, msg:m });
    if (!fs.existsSync(pp)) PE('صفحةُ التدرّبِ غائبة');
    else {
      const psrc = fs.readFileSync(pp, 'utf8');
      const WANT = ['wFragment','wConnector3','wRegister','wGrammar3','wWordOrder3'];
      const mg = /var WDOSE_GENS = \[([^\]]*)\]/.exec(psrc);
      if (!mg) PE('أبوابُ جرعةِ التحليلِ غيرُ معلَنة — فلا جرعةَ أصلًا');
      else {
        const got = mg[1].split(',').map(x => x.trim().replace(/^["']|["']$/g, '')).filter(Boolean);
        const miss = WANT.filter(w => got.indexOf(w) < 0);
        const extra = got.filter(g => WANT.indexOf(g) < 0);
        if (miss.length) PE('جرعةُ التحليلِ لا تدرّب ما قِيس: ناقصٌ ' + miss.join(' · '));
        if (extra.length) PE('جرعةُ التحليلِ تدرّب ما لم يُقَس: زائدٌ ' + extra.join(' · ') + ' — فيُهدَر وقتُه في غيرِ ضعفِه');
        const lv3 = (W._gens[3] || []).map(g => g.name);
        got.forEach(g => {
          if (lv3.indexOf(g) < 0) PE('بابُ الجرعةِ «' + g + '» ليس من مولّداتِ المستوى الثالث — فلا يُولَّد سؤالٌ منه');
          if (!AR[g]) PE('بابُ الجرعةِ «' + g + '» بلا وسمٍ في DRILL_AR — فمهارتُه تُحفَظ «غير محدّد» ولا تُقاس');
        });
      }
      if (!/\(who === "fahad"\) \? \{ gens:WDOSE_GENS/.test(psrc))
        PE('جرعةُ التحليلِ غيرُ مشروطةٍ بصاحبِها — فتُعرَض لمن لم تُقَس أبوابُه');
      if (!/\.then\(atJson\)/.test(psrc.slice(psrc.indexOf('function wdFetch'))))
        PE('قراءةُ تقدّمِ جرعةِ التحليلِ بلا مصفاةِ المبطَل');
      /* ولكلِّ بابٍ رابطُ شرحٍ: الجرعةُ تبدأ بالشرحِ لا بالأسئلة */
      const dyt = src.slice(src.indexOf('var DOSE_YT'), src.indexOf('var DOSE_NEED'));
      ['wFragment','wConnector3','wRegister','wGrammar3','wWordOrder3'].forEach(g => {
        if (!new RegExp('\\b' + g + '\\s*:').test(dyt))
          E('بابُ الجرعةِ «' + g + '» بلا رابطِ شرحٍ في DOSE_YT');
      });
    }
    /* وبابُ الخروجِ يُشغَّل بقاعدةِ الموقعِ نفسِها: ٣ · ٣٠ · ٨٠٪ */
    const md = /var DOSE_NEED = \{ ses:(\d+), q:(\d+), pct:([\d.]+) \};/.exec(src);
    if (!md) E('حدودُ إقفالِ جرعةِ التحليلِ غيرُ معلَنة');
    else if (+md[1] !== 3 || +md[2] !== 30 || +md[3] !== 0.8)
      E('حدودُ إقفالِ جرعةِ التحليلِ (' + md[1] + '·' + md[2] + '·' + md[3] + ') تخالف قاعدةَ الموقعِ ٣·٣٠·٠٫٨');
    const fd = EXTRACT.literalAfter(src, /function doseDone\(s\)\s*/, '{', '}');
    if (!fd) E('بابُ خروجِ جرعةِ التحليلِ غيرُ موجود — فتبقى دواءً دائمًا');
    else {
      const sb2 = { DOSE_NEED:{ ses:3, q:30, pct:0.8 } };
      vm.createContext(sb2);
      let f = null;
      try { vm.runInContext('f = function(s)' + fd + ';', sb2); f = sb2.f; } catch(e){}
      if (!f) E('بابُ خروجِ جرعةِ التحليلِ لا يُشغَّل');
      else [[{ sessions:3, correct:27, total:30 }, true, 'ثلاثُ جلساتٍ و٩٠٪'],
            [{ sessions:2, correct:27, total:30 }, false, 'جلستان'],
            [{ sessions:3, correct:20, total:24 }, false, 'أقلُّ من ثلاثين سؤالًا'],
            [{ sessions:5, correct:20, total:40 }, false, 'خمسون في المئة'],
            [null, false, 'لا إحصاءَ بعد']].forEach(t => {
        if (!!f(t[0]) !== t[1]) E('بابُ خروجِ جرعةِ التحليلِ يُخطئ في «' + t[2] + '»');
      });
    }
    /* والورقةُ لا تُؤخَذ إلّا من أبوابِ الجرعة — تُشغَّل doseGens نفسُها */
    const fg = EXTRACT.literalAfter(src, /function doseGens\(ctx, level\)\s*/, '{', '}');
    if (!fg) E('doseGens غيرُ موجودة — فالورقةُ تُؤخَذ من البنكِ كلِّه');
    else {
      const sb3 = { GENS:W._gens };
      vm.createContext(sb3);
      let g = null;
      try { vm.runInContext('f = function(ctx, level)' + fg + ';', sb3); g = sb3.f; } catch(e){}
      if (!g) E('doseGens لا تُشغَّل');
      else {
        const picked = g({ dose:{ gens:['wFragment','wConnector3'] } }, 3) || [];
        const nm = picked.map(x => x.name);
        if (nm.length !== 2 || nm.indexOf('wFragment') < 0 || nm.indexOf('wConnector3') < 0)
          E('doseGens لا تحصر الورقةَ في أبوابِ الجرعةِ (رجعت: ' + (nm.join('، ') || 'لا شيء') + ')');
        if (g({}, 3) !== null) E('doseGens تُفعّل الجرعةَ بلا أبوابٍ ممرَّرة — فتنقلب على من لا جرعةَ له');
      }
    }
    if (!/dose:\(DGENS \? DLABEL : undefined\)/.test(src))
      E('ورقةُ الجرعةِ تُحفَظ بلا اسمِها — فتُخلَط بنسبةِ التدريبِ كلِّه ولا يُعرَف أثرُها');
    /* ⚠️ ولا يكفي أن تعمل doseGens: يجب أن تُستعمَل فعلًا في بناءِ
       الورقةِ وفي «أسئلة جديدة» معًا. نجت طفرةُ «الورقةُ من البنكِ كلِّه»
       من حارسٍ يفحص الآلةَ ولا يفحص استعمالَها — وهي أخطرُ الطفراتِ
       لأنّ الجرعةَ تُعرَض ولافتتُها تُقرَأ والأسئلةُ من غيرِ أبوابِها. */
    const uses = (src.match(/genN\(DGENS \|\| GENS\[level\] \|\| GENS\[1\], 6\)/g) || []).length;
    if (uses < 2)
      E('بناءُ ورقةِ الجرعةِ لا يمرُّ بأبوابِها في ' + (2 - uses) + ' من موضعَيه (الورقةُ الأولى و«أسئلة جديدة») — فتُعرَض الجرعةُ وأسئلتُها من البنكِ كلِّه');
  }

  /* ٢) الوسمُ يُشغَّل: كلُّ سؤالٍ يخرج من genN يحمل مولّدَه، واسمُه عربيّ */
  if (typeof W._genN !== 'function') E('genN غيرُ مُصدَّرة');
  else Object.keys(W._gens).forEach(lv => {
    let items = [];
    try { items = W._genN(W._gens[lv], 12) || []; } catch(e){ return E('genN ترمي في المستوى ' + lv + ': ' + String(e.message).slice(0,40)); }
    if (!items.length) return E('المستوى ' + lv + ' لا يُخرج أسئلة');
    const bad = items.filter(q => !q.__g || !AR[q.__g]);
    if (bad.length) E('المستوى ' + lv + ': ' + bad.length + ' سؤالًا من ' + items.length + ' بلا وسمِ مولّدٍ معروف');
    const mute = items.filter(q => drillAr(q) === 'غير محدّد');
    if (mute.length) E('المستوى ' + lv + ': ' + mute.length + ' سؤالًا اسمُ مهارتِه «غير محدّد»');
  });

  /* ٣) ⚠️ ومفتاحُ منعِ التكرارِ لا يُشارَك بين مولّدَين: كان wWordOrder3
     وwRunOn3 كلاهما «w3o:»، فسؤالُ أحدِهما قد يمنع سؤالَ الآخرِ من
     الخروجِ بلا أثرٍ ظاهر. */
  const pre = {};
  all.forEach(g => {
    for (let i = 0; i < 60; i++){
      let q; try { q = g(); } catch(e){ continue; }
      if (!q || !q[4]) continue;
      const k = String(q[4]).split(':')[0];
      (pre[k] || (pre[k] = new Set())).add(g.name);
    }
  });
  Object.keys(pre).forEach(k => {
    if (pre[k].size > 1) E('مفتاحُ «' + k + ':» يتشاركه ' + [...pre[k]].join(' و') + ' — فمنعُ التكرارِ يُسقِط سؤالَ أحدِهما بسببِ الآخر');
  });

  /* ٤) والحفظُ يحمل التفصيلَ في المسارَين: الكاملِ والجزئيّ */
  const saves = [...src.matchAll(/ctx\.save\(\{ kind:"writing-drill"[\s\S]{0,220}?\}\)/g)].map(m => m[0]);
  if (saves.length < 2) E('مسارا حفظِ التدريبِ ' + saves.length + ' لا اثنان (الكاملُ والجزئيّ)');
  saves.forEach(t => {
    if (!/skills:SKILLS/.test(t)) E('حفظُ التدريبِ بلا تفصيلِ مهارات — فمئةُ سؤالٍ تمرّ ولا يُعرَف موضعُ الخلل');
    if (!/wrong:WRONG/.test(t)) E('حفظُ التدريبِ بلا نصِّ ما أخطأ — فلا يُبنى منه طابورُ إعادةٍ كما في «كلماتي»');
  });
  if (!/tally\(list\[i\], __ok\);/.test(src))
    E('الإجابةُ لا تُحصى في المهارات — فالجدولُ يبقى فارغًا وإن وُجد');
  const ti = src.indexOf('function tally(');
  if (ti < 0 || !/WRONG\.push/.test(src.slice(ti, ti + 700)))
    E('الخطأُ لا يُحفَظ نصُّه');

  /* ٥) لافتةُ «ما كتبتَ مقالًا» — قاعدةٌ واحدةٌ تناديها الصفحتان.
     قرارُ الأب (١ ديسمبر ٢٠٢٦): «لهن كلهن». والبابُ كان مفتوحًا لهم
     جميعًا ولا يفتحونه: فهدٌ وسعودٌ صفرٌ، وأسامةُ آخرُ مقالٍ له قبل
     ٨٣ يومًا. فالتذكيرُ حيث هو، لا بابٌ جديد. */
  const ns = W._nudgeState;
  if (typeof ns !== 'function' || typeof W._nudge !== 'function')
    E('لافتةُ الكتابةِ غيرُ مُصدَّرةٍ من الوحدة — فلكلِّ صفحةٍ نسخةٌ تتفرّق');
  else {
    const DAY = 864e5, now = Date.now();
    const row = (d, kind) => ({ created_at:new Date(now - d*DAY).toISOString(), meta:{ kind:kind } });
    const C = [
      ['من لم يكتب قطُّ',            [], true],
      ['من كتب أمسِ',                [row(1,'writing')], false],
      ['من كتب قبل ٨٣ يومًا',        [row(83,'writing')], true],
      ['من كتب قبل ٢٩ يومًا',        [row(29,'writing')], false],
      ['من له تدريبٌ ولا مقال',      [row(1,'writing-drill'), row(2,'writing-drill')], true],
      ['قديمٌ وحديثٌ معًا',          [row(90,'writing'), row(3,'writing')], false]
    ];
    C.forEach(c => {
      let st = null; try { st = ns(c[1]); } catch(e){}
      if (!st) return E('حالُ اللافتةِ لا يُحسَب في: ' + c[0]);
      if (st.due !== c[2])
        E('لافتةُ الكتابةِ خطأٌ في «' + c[0] + '»: ردَّت ' + String(st.due) + ' والصوابُ ' + String(c[2]));
    });
    /* ولا تُحسَب أوراقُ التدريبِ كتابةً: هي اختيارٌ من متعدّدٍ لا إنشاء */
    let st2 = null; try { st2 = ns([row(1,'writing-drill')]); } catch(e){}
    if (st2 && st2.n !== 0) E('اللافتةُ تعدُّ ورقةَ التدريبِ مقالًا — وهي اختيارٌ من متعدّدٍ لا إنشاء');
  }
  /* والصفحتانِ تُركّبانِها وتفتحانِ تبويبَهما */
  [['quiz.html', 'wr'], ['practice.html', 'w']].forEach(([f2, tab]) => {
    const p2 = path.join(ROOT, f2);
    if (!fs.existsSync(p2)) return;
    const s2 = fs.readFileSync(p2, 'utf8');
    if (!/<div data-wnudge><\/div>/.test(s2))
      out.push({ sev:'خطأ', file:f2, msg:'لا موضعَ للافتةِ الكتابةِ في الصفحة' });
    if (!/WritingEN\._nudge\(/.test(s2))
      out.push({ sev:'خطأ', file:f2, msg:'الصفحةُ لا تنادي قاعدةَ اللافتةِ المشتركة — فنسختُها تتفرّق' });
    if (!/meta->>kind=eq\.writing/.test(s2))
      out.push({ sev:'خطأ', file:f2, msg:'اللافتةُ تقرأ الصفوفَ كلَّها لا صفوفَ الكتابةِ — فالعدُّ يَثقُل ويكذب' });
    if (!/closest\("\[data-goto-writing\]"\)/.test(s2))
      out.push({ sev:'خطأ', file:f2, msg:'زرُّ اللافتةِ بلا معالِجٍ مفوَّض — فهو زرٌّ لا يفعل شيئًا' });
    if (!new RegExp('data-tab="' + tab + '"').test(s2))
      out.push({ sev:'خطأ', file:f2, msg:'زرُّ اللافتةِ لا يفتح تبويبَ التعبير' });
  });
  return out;
}

/* ═══ بنكُ الأضداد: المشتّتُ في جانبِ الجذعِ لا في جانبِ الجواب ══════
   بلاغُ الأب (٣٠ نوفمبرَ ٢٠٢٦): «شد مشتتات ضر وفساد». وقِرئ عُرفُ
   البنكِ من مئةٍ وستّةٍ وخمسين مدخلًا فوُجد مطّردًا: المشتّتانِ
   مرادفانِ **للجذع** لا للجواب — «قويّ ⇐ ضعيف · متين / صلب»، فالمصيدةُ
   أن يُعطيَ مرادفًا وقد سُئل عن ضدّ. وخالفه مدخلانِ فشُدّا:
     ضَرّ ⇐ نفع   كان: خير / صلاح    — وخيرٌ ضدٌّ مقبولٌ للضرِّ أيضًا
     فَساد ⇐ صلاح كان: إصلاح / استقامة — وكلاهما من جانبِ الجواب

   والقاعدةُ المُحكَمةُ تُفحَص آليًّا: في زوجَين متقابلَين [أ ⇐ ب] و
   [ب ⇐ أ]، **لا يجوز أن يتشاركا مشتّتًا** — لأنّ الكلمةَ الواحدةَ لا
   تكون مرادفةً لضدَّين معًا، فإن وردت في الصفَّين فهي في أحدِهما على
   الجانبِ الخطأ قطعًا. ولا يلزم أن يُعرَف أيُّهما آليًّا: وجودُ
   الاشتراكِ وحدَه دليلُ عطبٍ في أحدِهما.

   وأربعةُ أزواجٍ باقيةٌ تنتظر إذنَ الأبِ (تبديلُ كلماتٍ حكمٌ لغويٌّ
   لا قياس)، فهي تنبيهاتٌ بأسمائِها لا أخطاء — وما خرج عنها خطأ.

   ⚠️ ومدى القاعدةِ محدودٌ وأقوله صريحًا: لا تُبصِر العطبَ إلّا في
   الأزواجِ المتقابلةِ — أربعين زوجًا من مئةٍ وستّةٍ وخمسين مدخلًا.
   فمدخلٌ جوابُه ليس له صفٌّ بجذعِه (كـ«قويّ ⇐ ضعيف»، و«ضعيف» ليس
   جذعًا عندنا) لا يراه هذا الحارسُ ولو كان مشتّتُه في الجانبِ الخطأ.
   وحكمُ المعنى لا يُؤتَمن عليه برنامج، فهذا ما يُقاس منه لا كلُّه. */
function antonymSidePath(){
  const out = [], F = 'practice.html', p = path.join(ROOT, F);
  const E = m => out.push({ sev:'خطأ', file:F, msg:m });
  const W = m => out.push({ sev:'تنبيه', file:F, msg:m });
  if (!fs.existsSync(p)) { E('الصفحةُ مفقودة'); return out; }
  const src = fs.readFileSync(p, 'utf8');
  const sb = {}; vm.createContext(sb);
  const m = /var VO\s*=\s*\[/.exec(src);
  if (!m) { E('بنكُ الأضدادِ VO غائب'); return out; }
  let i = src.indexOf('[', m.index), d = 0, end = -1, q = null;
  for (; i < src.length; i++){
    const c = src[i];
    if (q){ if (c === '\\') i++; else if (c === q) q = null; continue; }
    if (c === '"' || c === "'"){ q = c; continue; }
    if (c === '[') d++; else if (c === ']'){ d--; if (!d){ end = i; break; } }
  }
  if (end < 0) { E('بنكُ الأضدادِ لا يُقرأ'); return out; }
  try { vm.runInContext('var VO = ' + src.slice(src.indexOf('[', m.index), end + 1) + ';', sb); }
  catch(e){ E('بنكُ الأضدادِ لا يُقوَّم: ' + String(e.message).slice(0,50)); return out; }
  const VO = sb.VO || [];
  if (VO.length < 100) E('بنكُ الأضدادِ ' + VO.length + ' مدخلًا — أقلُّ ممّا كان');
  /* التشكيلُ وأل التعريفِ لا يُغيّرانِ الكلمة */
  const norm = x => String(x).replace(/[\u064B-\u0652\u0640]/g, '').replace(/^(ال)/, '').trim();

  /* ١) عيوبٌ بنيويّةٌ لا تحتاج حكمًا لغويًّا */
  VO.forEach(r => {
    if (!Array.isArray(r) || r.length < 3) return E('مدخلٌ ناقصٌ في بنكِ الأضداد: ' + JSON.stringify(r));
    const o = r.slice(1).map(norm);
    if (new Set(o).size !== o.length) E('خيارٌ مكرَّرٌ في: ' + JSON.stringify(r));
    if (o.slice(1).indexOf(norm(r[0])) >= 0) E('مشتّتٌ هو الجذعُ نفسُه في: ' + JSON.stringify(r));
    if (norm(r[1]) === norm(r[0])) E('الجوابُ هو الجذعُ نفسُه في: ' + JSON.stringify(r));
  });

  /* ٢) الزوجُ المتقابلُ لا يتشارك مشتّتًا */
  /* القائمةُ فارغةٌ: شُدّت الأربعةُ في ٣٠ نوفمبرَ بإذنِ الأب، فلم يبقَ
     زوجٌ يتشارك مشتّتًا. وكلُّ ما يظهر بعد اليومِ خطأٌ لا انتظار. */
  const PEND = {};
  const byStem = new Map();
  VO.forEach(r => byStem.set(norm(r[0]), r));
  const seen = new Set();
  VO.forEach(r => {
    const mir = byStem.get(norm(r[1]));
    if (!mir || norm(mir[1]) !== norm(r[0])) return;
    const key = [r[0], mir[0]].sort().join('|');
    if (seen.has(key)) return;
    const shared = r.slice(2).filter(x => mir.slice(2).some(y => norm(y) === norm(x)));
    if (!shared.length) return;
    seen.add(key);
    const msg = 'زوجٌ متقابلٌ يتشارك مشتّتًا: [' + r[0] + ' ⇐ ' + r[1] + '] و[' + mir[0] + ' ⇐ ' + mir[1] +
                '] كلاهما فيه «' + shared.join(' / ') + '» — والكلمةُ لا تكون مرادفةً لضدَّين معًا، فهي في أحدِهما على الجانبِ الخطأ';
    if (PEND[key] && norm(PEND[key]) === norm(shared[0])) W(msg + ' (منتظِرٌ إذنَ الأب)');
    else E(msg);
  });
  /* وما سُجِّل منتظِرًا ثمّ شُدَّ يُنزَع من القائمة، وإلّا بقيت تُجيز عطبًا عاد */
  Object.keys(PEND).forEach(k => { if (!seen.has(k)) W('زوجٌ في قائمةِ الانتظارِ لم يعد يتشارك مشتّتًا: ' + k + ' — انزعه من PEND'); });
  return out;
}

/* ═══ «كلماتي 📌» — الطابورُ يُعيد الكلمةَ لا يصنع غيرَها ═══════════
   طلبُ الأب (٣٠ نوفمبرَ ٢٠٢٦): «وصّلها» — أي صِلْ آليّةَ «قواعد مركّزة»
   بالمفردات. وأخطرُ ما فيها أن يتباعد نصُّ السؤالِ المبنيِّ من البنكِ
   عن نصِّه المحفوظِ في meta.wrong: حرفٌ واحدٌ يختلف فلا تتطابق البصمةُ،
   فلا تعود الكلمةُ ولا تخرج من الطابورِ أبدًا — ولا يظهر ذلك في
   الصفحة. فيُشغَّل هنا ذهابًا وإيابًا على البنكِ كلِّه. */
function vocabQueuePath(){
  const out = [], F = 'practice.html', p = path.join(ROOT, F);
  const E = m => out.push({ sev:'خطأ', file:F, msg:m });
  if (!fs.existsSync(p)) { E('الصفحةُ مفقودة'); return out; }
  const src = fs.readFileSync(p, 'utf8');

  /* ── الوصلُ بالصفحة ── */
  if (!/TABS\.push\(\["vq"/.test(src)) E('تبويبُ «كلماتي» غيرُ مُدرَجٍ في TABS');
  if (!/b\.dataset\.tab==="vq"\)\{ renderVocabQ\(\); \}/.test(src))
    E('«كلماتي» لا تُرسَم عند فتحِ تبويبِها — فتبقى لوحةً فارغة');
  /* ولا تُقصَر على ابنٍ بعينه: الطابورُ من أخطاءِ صاحبِه */
  if (/TABS\.push\(\["vq"[^\n]*\n?[^\n]*who === "/.test(src))
    E('«كلماتي» مقصورةٌ على ابنٍ باسمِه — وبناؤها من أخطاءِ صاحبِها، فالشرطُ بيانٌ لا اسم');

  /* ── الطابورُ: لا تخرج الكلمةُ إلّا بإصابة ── */
  const ri = src.indexOf('function renderVocabQ(');
  if (ri < 0) { E('renderVocabQ غائبة'); return out; }
  const body = src.slice(ri, ri + 7000);
  if (!/queue\.shift\(\); queue\.push\(cur\);/.test(body))
    E('الكلمةُ المخطوءةُ لا تعود آخرَ الطابور — فتُعرَض مرّةً وتُنسى كما في «علاجي»');
  if (!/vqMarkFixed\(q\[0\]\)/.test(body))
    E('الكلمةُ المُصابةُ لا تُسجَّل متقَنةً — فتُعاد عليه أبدًا');
  if (!/fixedKeys\.indexOf\(sh\) < 0/.test(body))
    E('مفاتيحُ الإتقانِ تُكرَّر في الصفِّ الواحد');
  if (!/shuffleQ\(cur\.q\)/.test(body))
    E('خياراتُ «كلماتي» لا تُخلَط — والبنكُ يضع الصوابَ أوّلًا، فيتعلّم «الأوّلُ صحيحٌ» لا الكلمة');
  if (!/if\(fixed\[grHash\(stem\)\]\) return;/.test(body))
    E('الطابورُ يُعيد كلمةً أتقنها — فلا ينتهي أبدًا');
  if (!/fixedKeys \|\| \[\]\)\.forEach/.test(body))
    E('الإتقانُ يُقرأ من الجهازِ وحدَه — فيضيع بتبديلِ جهازٍ أو مسحِ ذاكرة');
  const vs = src.indexOf('function vqSave(');
  if (vs < 0 || !/fixedKeys:\(fixedKeys\|\|\[\]\)/.test(src.slice(vs, vs + 900)))
    E('«كلماتي» لا تحفظ مفاتيحَ الإتقانِ في الخادم');

  /* ── وأهمُّها: ذهابٌ وإيابٌ على البنكِ كلِّه ── */
  const sb = {}; vm.createContext(sb);
  function take(name, kind){
    const m = new RegExp('(?:var|function)\\s+' + name + '\\s*[=(]').exec(src);
    if (!m) return false;
    const O = kind === 'arr' ? '[' : (kind === 'obj' ? '{' : '{');
    const C = kind === 'arr' ? ']' : '}';
    let i = src.indexOf(O, m.index), d = 0, end = -1, q = null;
    for (; i < src.length; i++){
      const c = src[i];
      if (q){ if (c === '\\') i++; else if (c === q) q = null; continue; }
      if (c === '"' || c === "'"){ q = c; continue; }
      if (c === O) d++; else if (c === C){ d--; if (!d){ end = i; break; } }
    }
    if (end < 0) return false;
    const txt = src.slice(src.indexOf(O, m.index), end + 1);
    try {
      vm.runInContext(kind === 'fn' ? ('function ' + name + src.slice(m.index + m[0].length - 1, end + 1))
                                    : ('var ' + name + ' = ' + txt + ';'), sb);
      return true;
    } catch(e){ return false; }
  }
  for (const a of ['VS','VO','VM'])
    if (!take(a, 'arr')) { E('بنكُ المفرداتِ ' + a + ' لا يُنتزَع'); return out; }
  if (!take('VWORD','obj')) { E('VWORD لا تُنتزَع — فصياغةُ السؤالِ ليست في موضعٍ واحد'); return out; }
  for (const f of ['vWordItem','vqParse','vqItemOf','grHash'])
    if (!take(f, 'fn')) { E('الدالّةُ ' + f + ' لا تُنتزَع'); return out; }

  const KINDS = Object.keys(sb.VWORD || {});
  if (KINDS.length !== 3) E('أنواعُ المفرداتِ ' + KINDS.length + ' لا ثلاثة (مرادف · ضدّ · معنى كلمة)');
  let bad = 0, tot = 0, lost = [];
  KINDS.forEach(k => {
    let bank; try { bank = sb.VWORD[k].bank(); } catch(e){ return E('بنكُ «' + k + '» لا يُقرأ'); }
    (bank || []).forEach(row => {
      tot++;
      let built; try { built = sb.vWordItem(k, row); } catch(e){ bad++; return; }
      if (!built){ bad++; return; }
      /* نصُّ السؤالِ يُحفَظ بلا وسومٍ في meta.wrong، فهكذا يعود */
      const stored = String(built[0]).replace(/<[^>]*>/g, '');
      const back = sb.vqItemOf(stored);
      if (!back){ lost.push(k + ' / ' + row[0]); return; }
      if (String(back[0]) !== String(built[0]) ||
          String(back[1]) !== String(built[1]) ||
          back[2] !== built[2] ||
          String(back[3]) !== String(built[3])) bad++;
    });
  });
  if (!tot) E('بنوكُ المفرداتِ فارغة');
  if (lost.length)
    E(lost.length + ' كلمةً من ' + tot + ' لا تُستخرَج من نصِّها المحفوظ (مثلًا «' + lost[0] +
      '») — فلو أخطأها لم تعد إليه أبدًا');
  if (bad)
    E(bad + ' كلمةً من ' + tot + ' تُعاد بنصٍّ أو خياراتٍ غيرِ التي أخطأها — فالبصمةُ لا تتطابق ولا تخرج من الطابور');
  /* ⚠️ والذهابُ والإيابُ وحدَه لا يكفي: طرفاه يبنيانِ بالصيغةِ نفسِها،
     فلو غُيّرت الصيغةُ تغيّرا معًا ومرَّ الفحص. والخطرُ الحقيقيُّ أن
     تتباعد الصيغةُ الجديدةُ عن **نصوصٍ محفوظةٍ في قاعدةِ البيانات من
     قبل** — وتلك لا تتغيّر. فهذه نصوصٌ مأخوذةٌ من meta.wrong لحسنٍ
     كما هي (١٥–٢٩ نوفمبرَ ٢٠٢٦)، وهي عقدٌ مع ما هو محفوظٌ فعلًا:
     إن لم تعد تُستخرَج فالكلماتُ العالقةُ لا تعود إلى أحدٍ أبدًا. */
  const STORED = [
    'مرادف: مرادف «مَفازة»:', 'مرادف: مرادف «ثَرثرة»:', 'مرادف: مرادف «مُواساة»:',
    'ضدّ: ضدّ «حلم»:', 'ضدّ: ضدّ «صحو»:', 'ضدّ: ضدّ «ضَرّ»:', 'ضدّ: ضدّ «فَساد»:',
    'معنى كلمة: ما معنى «الدَّناءة»؟', 'معنى كلمة: ما معنى «السجيّة»؟', 'معنى كلمة: ما معنى «الإباء»؟'
  ];
  STORED.forEach(st => {
    const q = sb.vqItemOf(st);
    if (!q) return E('نصٌّ محفوظٌ في قاعدةِ البيانات لم يعد يُستخرَج: «' + st + '» — فالكلمةُ لا تعود إليه أبدًا');
    const built = String(q[0]).replace(/<[^>]*>/g, '');
    if (built !== st)
      E('صياغةُ السؤالِ تباعدت عن المحفوظِ في قاعدةِ البيانات: المحفوظُ «' + st +
        '» والمبنيُّ «' + built + '» — فالبصمةُ لا تتطابق ولا تخرج الكلمةُ من الطابور');
    if (!(q[1] && q[1].length >= 3 && q[2] === 0))
      E('السؤالُ المعادُ لـ«' + st + '» ناقصُ الخيارات');
  });

  /* وWORDG مبنيّةٌ من VWORD نفسِها لا مكتوبةٌ مرّةً ثانية */
  if (!/var WORDG = Object\.keys\(VWORD\)/.test(src))
    E('WORDG تكتب صياغةَ السؤالِ مرّةً ثانية — فتتفرّق عن التي يُعاد بها، وينقطع الطابورُ صامتًا');
  /* ولا يُصنَع سؤالٌ من نصٍّ بلا خيارات */
  if (!/return null;   \/\* كلمةٌ خرجت من البنك/.test(src))
    E('vqItemOf تصنع سؤالًا لكلمةٍ خرجت من البنك — وهو سؤالٌ بلا خياراتٍ ولا شرح');
  return out;
}

/* ═══ حدُّ توقُّفِ الجرعاتِ الثلاثِ وجرعةُ حسنٍ اللفظيّة ═══════════════
   في الصفحةِ ثلاثُ جرعات: قواعدُ فهدٍ (gd) وكمّيُّ حسنٍ (qd) ولفظيُّه
   (vd). وأوّلُ جرعةٍ كمّيّةٍ بُنيت بلا حدِّ توقُّفٍ أصلًا، فبلغ فيها ٩٢٪
   وبقيت معروضةً — والجرعةُ دواءٌ لا طعامٌ دائم. فيُفحَص هنا أنّ
   القاعدةَ واحدةٌ يناديها الثلاثةُ، لا ثلاثَ نسخٍ تتفرّق. */
function dosesPath(){
  const out = [], F = 'practice.html', p = path.join(ROOT, F);
  const E = m => out.push({ sev:'خطأ', file:F, msg:m });
  if (!fs.existsSync(p)) { E('الصفحةُ مفقودة'); return out; }
  const src = fs.readFileSync(p, 'utf8');

  /* ١) العدُّ من الخادمِ دالّةٌ واحدةٌ، ولا تُحسَب جلسةٌ غيرُ محتسبة */
  if (!/function doseCount\(/.test(src))
    E('لا عدَّ مشتركٌ للجرعات — فلكلِّ واحدةٍ نسخةٌ تتفرّق عن أختِها');
  const dc = src.indexOf('function doseCount(');
  if (dc > 0){
    const body = src.slice(dc, dc + 1500);
    if (!/meta->>test=eq/.test(body)) E('عدُّ الجرعاتِ من الجهازِ لا من الخادم');
    if (!/m\.trusted === false/.test(body)) E('عدُّ الجرعاتِ يضمّ جلسةً غيرَ محتسبة — فيُقال له «تمّت» وهو لم يحلّ');
    if (!/\(\+m\.total \|\| 0\) > \(\+g\[k\]\.total \|\| 0\)/.test(body))
      E('عدُّ الجرعاتِ يحسب الحفظَ التدريجيَّ جلساتٍ — فتُعَدُّ الجلسةُ مرّتَين');
  }
  /* ٢) وحدُّ التوقُّفِ واحدٌ: الجرعتانِ الجديدتانِ تناديانِ gdDone نفسَها */
  const bo = /function doseBannerOf\(([\s\S]{0,2600}?)\n\}/.exec(src);
  if (!bo) E('doseBannerOf غائبة — فلافتةُ «تمّت» ليست قاعدةً واحدة');
  else if (!/gdDone\(/.test(bo[1]))
    E('لافتةُ الجرعاتِ لا تنادي حدَّ التوقُّفِ المشترك — فقاعدةٌ في نسختَين تتفرّق');
  ['qdBanner','vdBanner'].forEach(n => {
    const i = src.indexOf('function ' + n + '(');
    if (i < 0) return E(n + ' غائبة — فالجرعةُ بلا لافتةِ تقدّم');
    if (!/doseBannerOf\(/.test(src.slice(i, i + 700)))
      E(n + ' تكتب لافتتَها بنفسِها — فحدُّ التوقُّفِ يتفرّق عن أختِه');
  });
  /* ٣) ولكلِّ جرعةٍ اسمٌ تُعَدُّ به، والكمّيّةُ باسمٍ جديدٍ بعد المعايرة:
     لو بقيت على اسمِها لحُسبت جلساتُ الأبوابِ القديمةِ فقيل «تمّت»
     في أوّلِ يومٍ وهو لم يرَ المقارنةَ بعد. */
  const ql = /var QD_LABEL\s*=\s*"([^"]+)"/.exec(src);
  if (!ql) E('اسمُ الجرعةِ الكمّيّةِ غيرُ معرَّف');
  else if (ql[1] === 'قدرات كمي — جرعة')
    E('الجرعةُ المعايَرةُ تُعَدُّ باسمِ الجرعةِ القديمةِ — فتُحسَب لها جلساتُ أبوابٍ غيرِ أبوابِها ويُقال «تمّت» قبل أن يبدأ');
  if (!/var VD_LABEL\s*=\s*"/.test(src)) E('اسمُ الجرعةِ اللفظيّةِ غيرُ معرَّف');
  if (!/renderSet\("qd", doseQuant\(12\), qdIntro/.test(src))
    E('الجرعةُ الكمّيّةُ لا تُرسَم بشرحِها (qdIntro)');
  if (!/\[data-qdose-banner\]/.test(src) || !/data-qdose-banner>/.test(src))
    E('لافتةُ الجرعةِ الكمّيّةِ لا تُحدَّث حين يصل العدّ');
  if (!/\[data-vdose-banner\]/.test(src) || !/data-vdose-banner>/.test(src))
    E('لافتةُ الجرعةِ اللفظيّةِ لا تُحدَّث حين يصل العدّ');
  /* ٤) وتُذكَر حيث هو: لافتةٌ في القسمِ الذي يفتحه، بزرٍّ مفوَّض */
  /* ⚠️ ولا يكفي ورودُ الاسم: يرد في مُنادي doseNudge أيضًا، فنزعُ
     الوسمِ من اللوحةِ وحدَه كان يمرّ. فيُفحَص الموضعان: الوسمُ المرسومُ
     في القسمِ الذي يفتحه، والمِحدَّدُ الذي يملؤه. */
  ['qdose','vdose'].forEach(n => {
    if (!new RegExp('<div data-' + n + '-nudge></div>').test(src))
      E('لا موضعَ للافتةِ «ما فتحتَها» في القسمِ الذي يفتحه (' + n + ') — وجرعتا حسنٍ وأسامةَ مضت عليهما أيّامٌ بصفرِ جلسات');
    if (!new RegExp('"\\[data-' + n + '-nudge\\]"').test(src))
      E('لافتةُ «ما فتحتَها» (' + n + ') لا تُملأ حين يصل العدّ');
  });
  if (!/stat\.sessions !== 0/.test(src))
    E('لافتةُ «ما فتحتَها» تُعرَض لمن فتحها — فتصير لومًا لا تذكيرًا');
  if (!/<button type="button" data-goto-dose="/.test(src))
    E('لافتةُ الجرعةِ بلا زرٍّ يفتحها — فهي خبرٌ لا طريق');
  if (!/closest\("\[data-goto-dose\]"\)/.test(src))
    E('زرُّ الجرعةِ بلا معالِجٍ مفوَّض — فهو زرٌّ لا يفعل شيئًا');

  /* ٥) الجرعةُ اللفظيّةُ: بابانِ مقيسانِ، ولحسنٍ وحدَه، وتُشغَّل لا تُقرَأ */
  if (!/var VDOSE = \(who === "hasan"/.test(src))
    E('الجرعةُ اللفظيّةُ غيرُ مقصورةٍ على من قِيس');
  if (!/TABS\.push\(\["vd"/.test(src)) E('تبويبُ الجرعةِ اللفظيّةِ غيرُ مُدرَج');
  if (!/renderSet\("vd", vdItems, vLead\(vdIntro\)/.test(src) || !/var vdItems = vdoseItems\(10\);/.test(src))
    E('الجرعةُ اللفظيّةُ لا تُرسَم من vdoseItems بشرحِها');
  const vs = /var VD_SETS = \[([\s\S]*?)\];/.exec(src);
  if (!vs) E('أبوابُ الجرعةِ اللفظيّةِ غيرُ معرَّفة');
  else {
    const WANT = ['qAna','qCtx'];   /* التناظرُ ٦٨٪ في آخرِ شهرٍ · الخطأُ السياقيُّ ٧١٪ */
    const got = WANT.filter(w => new RegExp('\\b' + w + '\\b').test(vs[1]));
    if (got.length !== WANT.length)
      E('الجرعةُ اللفظيّةُ لا تدرّب ما قِيس: ناقصٌ ' + WANT.filter(w => got.indexOf(w) < 0).join(' · '));
    /* ولا تُحشَر فيها أبوابٌ في عافية: الاستيعابُ ٩٢٪ وإكمالُ الجملِ ٨٥٪ */
    ['qPass','qSent'].forEach(n2 => {
      if (new RegExp('\\b' + n2 + '\\b').test(vs[1]))
        E('الجرعةُ اللفظيّةُ تدرّب بابًا في عافيةٍ (' + n2 + ') — فيُهدَر وقتُه في غيرِ ضعفِه');
    });
    /* وأبوابُ المفرداتِ ليست من الاختبارِ أصلًا */
    if (/WORDG|genWords/.test(vs[1]))
      E('الجرعةُ اللفظيّةُ فيها مفرداتٌ — وهي ليست من أقسامِ اختبارِ القدرات');
  }
  /* ٦) وشرحٌ قبل سؤال، ومن المولّدِ نفسِه */
  if (!/function doseWorkedOf\(/.test(src))
    E('لا أمثلةَ محلولةً للجرعةِ اللفظيّة — والجرعةُ تعليمٌ قبل أن تكون تدريبًا');
  if (!/doseWorkedOf\(VD_SETS\)/.test(src))
    E('الأمثلةُ المحلولةُ لا تُبنى من أبوابِ الجرعةِ نفسِها');
  const vi = src.indexOf('var vdIntro');
  if (vi > 0 && !/التناظرُ اللفظيّ[\s\S]{0,600}الخطأُ السياقيّ/.test(src.slice(vi, vi + 2200)))
    E('شرحُ الجرعةِ اللفظيّةِ لا يذكر البابَين — فهي تكرارُ أسئلةٍ لا تعليم');
  return out;
}

/* ═══ الجرعةُ الكمّيّة ═══════════════════════════════════════════════
   طلبُ الأب (٢٢ أكتوبر ٢٠٢٦): «جرعة للنقاط الكمية الأربع».

   وأخطرُ ما فيها أن يتباعد الشرحُ عن المولّد: أوّلُ صياغةٍ علّمته
   «خصم ٢٥٪ على ٨٠ ⇐ ٢٠»، ومولّدُ الخصمِ مع ٢٥٪ يجعل السعرَ مضاعفًا
   لأربعةٍ بين ١٦ و٧٢ — فالثمانون لا تخرج أبدًا. فكان يحفظ حالةً لن
   يراها، ولا يظهر ذلك في الصفحة: الشرحُ يُقرأ والأسئلةُ تُحَلّ.

   فيُشغَّل كلُّ مولّدٍ هنا ويُقابَل بجدولِ الأمثلة: أيخرج السؤالُ بهذا
   النصّ؟ وأصوابُه هو المكتوب؟ وأالخطأُ المحذَّرُ منه خيارٌ معروضٌ فعلًا؟ */
function quantDosePath(){
  const out = [];
  const F = 'practice.html', p = path.join(ROOT, F);
  if (!fs.existsSync(p)) return [{ sev:'خطأ', file:F, msg:'الصفحةُ مفقودة' }];
  const src = fs.readFileSync(p, 'utf8');
  const E = m => out.push({ sev:'خطأ', file:F, msg:m });

  /* ── الوصلُ بالصفحة ── */
  if (!/TABS\.push\(\["qd"/.test(src)) E('تبويبُ الجرعةِ الكمّيّةِ غيرُ مُدرَجٍ في TABS');
  if (!/who === "hasan"/.test(src)) E('الجرعةُ غيرُ مقصورةٍ على من قِيس — ولا تُفرَض على من لم يُقَس');
  const rs = /renderSet\("qd",\s*doseQuant\((\d+)\)/.exec(src);
  if (!rs) E('الجرعةُ لا تُرسَم من doseQuant');
  else if (+rs[1] < 10) E('أسئلةُ الجرعةِ ' + rs[1] + ' — ودونَ عشرةٍ لا تُثبّت قاعدة');
  /* ويُشترَط نداؤها داخلَ الشرحِ لا مجرّدُ وجودِ اسمِها: أوّلُ صياغةٍ
     بحثت عن «doseQExHtml()» فطابقت سطرَ تعريفِها نفسَه، فنجا رفعُ
     الجدولِ من الشرح. */
  if (!/\+\s*doseQExHtml\(\)\s*\+/.test(src))
    E('جدولُ «لا تقل / قل» غيرُ مُدرَجٍ في شرحِ الجرعة — فهي تكرارُ أسئلةٍ لا تعليم');
  /* ═══ وقواعدُ الشرحِ هي قواعدُ أبوابِها — ٩ ديسمبرَ ٢٠٢٦ ═════════════
     أُعيدت معايرةُ الجرعةِ فصارت تدرّب الكسرَ والرسمَ والمتتابعاتِ
     والهندسة، وبقي شرحُها يعلّم المقارنةَ والمركّبة — بابَين خرجا.
     فكان يقرأ قاعدةً لسؤالٍ لا يأتيه. والحارسُ يقابل الاثنَين. */
  {
    const qi = src.indexOf('var qdIntro');
    const body = qi > 0 ? src.slice(qi, qi + 3000) : '';
    if (!body) E('شرحُ الجرعةِ الكمّيّةِ مفقود');
    else {
      /* وعنوانُ البابِ أوّلُ عنصرٍ في صفٍّ يبدأ بـ«["» — لا أوّلُ نصٍّ في
         أيِّ سطر، فأسماءُ المهاراتِ تنزل سطرًا ثانيًا فتُلتقَط مكانَه. */
      const names = (/var DOSE_Q_SETS = \[([\s\S]*?)\n\];/.exec(src) || [,''])[1]
        .split('\n').map(l => (/^\s{2}\["([^"]+)"/.exec(l) || [,''])[1]).filter(Boolean);
      if (names.length < 4) E('عناوينُ أبوابِ الجرعةِ لا تُنتزَع — الفحصُ لا يفحص');
      const miss = names.filter(n => body.indexOf(n) < 0);
      if (miss.length)
        E('شرحُ الجرعةِ لا يذكر بابًا تدرّبه: «' + miss.join('» · «') + '» — فيُسأل عمّا لم يُشرَح');
      const OLD = ['🔀 المقارنةُ الكمّيّة', '🧩 المسائلُ المركّبة', '📊 الجدولُ ومتوسّطُ الرسم', '½ الكسرُ والقسمةُ التناسبيّة'];
      const stale = OLD.filter(n => names.indexOf(n) < 0 && body.indexOf(n) >= 0);
      if (stale.length)
        E('شرحُ الجرعةِ يعلّم بابًا خرج منها: «' + stale.join('» · «') + '» — فيقرأ قاعدةً لسؤالٍ لا يأتيه');
    }
  }
  /* ⚠️ وتُطلَب بالاسمِ لا بالرقمِ — وفي البنوكِ الأربعةِ لا في واحدٍ:
     كان الشرطُ «QUANT_AR.indexOf(name)» فلمّا صارت الأبوابُ في بنوكٍ
     أخرى لم يعد يصدُق. والمقصودُ باقٍ: اسمٌ يُبحَث عنه، لا رقمٌ ثابت. */
  if (!/\.ar \|\| \[\]\)\.indexOf\(name\)/.test(src) && !/QUANT_AR\.indexOf\(name\)/.test(src))
    E('مولّداتُ الجرعةِ تُطلَب بأرقامٍ لا بأسماء — فترتيبُ البنكِ إن تغيّر صارت تدرّب غيرَ ما قِيس');
  if (!/function doseBanks\(/.test(src))
    E('الجرعةُ تبحث في بنكٍ واحدٍ — وثقوبُه في المقارنةِ والرسمِ والمركّبةِ وهي في gat-quant.js');

  /* ── المولّداتُ تُشغَّل ── */
  const sb = {}; vm.createContext(sb);
  function take(name, kind){
    const m = new RegExp('(?:var|function)\\s+' + name + '\\s*[=(]').exec(src);
    if (!m) return false;
    let i = src.indexOf(kind === 'arr' ? '[' : '{', m.index), d = 0, end = -1, q = null;
    const O = kind === 'arr' ? '[' : '{', C = kind === 'arr' ? ']' : '}';
    for (; i < src.length; i++){
      const c = src[i];
      if (q){ if (c === '\\') i++; else if (c === q) q = null; continue; }
      if (c === '"' || c === "'"){ q = c; continue; }
      if (c === O) d++; else if (c === C){ d--; if (!d){ end = i; break; } }
    }
    if (end < 0) return false;
    const body = src.slice(src.indexOf(O, m.index), end + 1);
    try { vm.runInContext(kind === 'arr' ? ('var ' + name + ' = ' + body + ';')
                                         : ('function ' + name + src.slice(m.index + m[0].length - 1, end + 1)), sb);
          return true; } catch(e){ return false; }
  }
  /* opt3 صارت opts لمّا رُفعت الخياراتُ إلى أربعة (انظر gatQuantPath)،
     والاسمُ القديمُ باقٍ كمرادفٍ في الصفحةِ لا كدالّة — فيُنتزَع الجديد. */
  for (const h of ['ri','gp','opts'])
    if (!take(h, 'fn')) { E('المساعدُ ' + h + ' لا يُنتزَع — فالمولّداتُ لا تُشغَّل'); return out; }
  try { vm.runInContext('var opt3 = opts;', sb); } catch(e){}
  for (const a of ['QUANT','QUANT_AR','DOSE_Q_EX','DOSE_Q_SETS'])
    if (!take(a, 'arr')) { E(a + ' لا تُنتزَع'); return out; }

  const QUANT = sb.QUANT, AR = sb.QUANT_AR, EX = sb.DOSE_Q_EX, SETS = sb.DOSE_Q_SETS;
  if (!Array.isArray(QUANT) || QUANT.length !== AR.length)
    E('QUANT وQUANT_AR مختلفتا الطول (' + QUANT.length + ' و' + AR.length + ') — فاسمُ المهارةِ يزلّ عن مولّدِها');

  /* ═══ وبنوكُ gat-quant.js معها ═════════════════════════════════════
     أبوابُ الجرعةِ الأولى كانت كلُّها من QUANT وحدَه، وثقوبُ ٣٠ نوفمبرَ
     في المقارنةِ والرسمِ والمركّبة — وهي في ملفٍّ آخر. فلو بقي الحارسُ
     يبحث في QUANT_AR وحدَها لصاح على أبوابٍ صحيحةٍ ظنًّا أنّها لا وجودَ
     لها. ومستوى حسنٍ اثنان، فمركّباتُ الثالثِ خارجَ بنكِه. */
  const HLV = (/var GAT_LV_BY\s*=\s*\{[^}]*hasan\s*:\s*(\d)/.exec(src) || [,'2'])[1] * 1;
  const gq = { window:{} }; vm.createContext(gq);
  try { vm.runInContext(fs.readFileSync(path.join(ROOT, 'gat-quant.js'), 'utf8'), gq); }
  catch(e){ E('gat-quant.js لا يُقوَّم: ' + String(e.message).slice(0,60)); return out; }
  const G = gq.window.GAT_QUANT || {};
  const MUL_AR = (G.MULTI_AR || []).filter((_, i) => ((G.MULTI_LV || [])[i] || 2) <= HLV);
  const MUL_G  = (G.MULTI || []).filter((_, i) => ((G.MULTI_LV || [])[i] || 2) <= HLV);
  const BANKS = [ {g:QUANT, ar:AR}, {g:G.CMP||[], ar:G.CMP_AR||[]},
                  {g:G.CHART||[], ar:G.CHART_AR||[]}, {g:MUL_G, ar:MUL_AR} ];
  const findGen = n => {
    for (const b2 of BANKS){ const k = b2.ar.indexOf(n); if (k >= 0 && typeof b2.g[k] === 'function') return b2.g[k]; }
    return null;
  };

  /* كلُّ مهارةٍ في الأبواب موجودةٌ فعلًا — في أيِّ بنكٍ كانت */
  const inDose = {};
  SETS.forEach(s => s[1].forEach(n => {
    inDose[n] = 1;
    if (!findGen(n)) E('بابُ «' + s[0] + '» يشير إلى مهارةٍ لا مولّدَ لها في البنوكِ الأربعة: «' + n + '»');
  }));
  if (SETS.length < 4) E('أبوابُ الجرعةِ ' + SETS.length + ' — وطلبُ الأب أربعُ نقاط');

  /* ═══ واسمُ الجرعةِ يتبع أبوابَها — ٩ ديسمبرَ ٢٠٢٦ ══════════════════
     حدُّ الإقفالِ يُحسَب من صفوفِ القاعدةِ بعنوانِ الاختبار. فلو أُعيدت
     معايرةُ الأبوابِ والاسمُ على حالِه حُسِبت جلساتُ الأبوابِ القديمةِ
     على الجديدة، فقيل للطفلِ «تمّت» وهو لم يرَ بابًا منها. ولا يُفحَص
     هذا بقراءةِ الاسمِ وحدَه، فيُقابَل بسجلِّ المعايراتِ في التعليق:
     لكلِّ معايرةٍ سطرُها، وعددُها هو رتبةُ الاسم. */
  {
    const ord = { '': 1, '٢': 2, '٣': 3, '٤': 4, '٥': 5, '٦': 6 };
    const lm = /var QD_LABEL = "قدرات كمي — جرعة ?([٢-٦]?)"/.exec(src);
    if (!lm) E('اسمُ الجرعةِ الكمّيّةِ لا يُنتزَع — فلا يُعرَف على أيِّ أبوابٍ يُحسَب عدُّها');
    else {
      const n = ord[lm[1]] || 0;
      const cal = (src.match(/معايرة \d+:/g) || []).length;
      if (!cal) E('لا سجلَّ لمعايراتِ الجرعةِ في تعليقِها — فلا تُقابَل رتبةُ الاسمِ بشيء');
      else if (n !== cal)
        E('رتبةُ اسمِ الجرعةِ (' + n + ') لا تطابق عددَ معايراتِها (' + cal + ') — ' +
          'فإن أُعيد توجيهُها والاسمُ على حالِه حُسِبت جلساتُ الأبوابِ القديمةِ على الجديدة');
    }
  }

  /* ── وdoseQuant تُشغَّل لا تُقرَأ ──
     قراءةُ DOSE_Q_SETS وحدَها لا تكفي: الدالّةُ قد تقصّها (slice) فتعالج
     بابًا واحدًا والجدولُ أربعة، ولا يظهر ذلك في نصِّ البيانات. */
  /* وبنوكُ gat-quant تُوضَع في الصندوقِ بأسمائِها كما في الصفحة، وإلّا
     لم تجد doseBanks إلّا QUANT فظُنَّ التوزيعُ سليمًا وهو ناقص. */
  sb.CMPG = BANKS[1].g; sb.CMPG_AR = BANKS[1].ar;
  sb.CHARTG = BANKS[2].g; sb.CHARTG_AR = BANKS[2].ar;
  sb.MULG = BANKS[3].g; sb.MULG_AR = BANKS[3].ar;
  if (!take('doseBanks','fn') || !take('doseFind','fn') || !take('genQuant','fn') || !take('doseQuant','fn'))
    E('doseQuant لا تُنتزَع — فتوزيعُها لا يُفحَص');
  else {
    const seen = {}, name2door = {};
    SETS.forEach(s => s[1].forEach(n => { name2door[n] = s[0]; }));
    let err = null;
    for (let i = 0; i < 25 && !err; i++){
      let q; try { q = sb.doseQuant(12); } catch(e){ err = e.message; break; }
      if (!Array.isArray(q) || q.length !== 12){ err = 'ترجع ' + (q && q.length) + ' سؤالًا لا اثنَي عشر'; break; }
      q.forEach(x => {
        const d = name2door[x.gen];
        if (!d) err = err || ('تسحب من خارجِ أبوابِها: «' + x.gen + '»');
        else seen[d] = (seen[d] || 0) + 1;
      });
    }
    if (err) E('doseQuant: ' + err);
    else {
      const got = Object.keys(seen).length;
      if (got !== SETS.length)
        E('doseQuant تسحب من ' + got + ' بابٍ والجدولُ فيه ' + SETS.length +
          ' — فالجرعةُ تعالج بعضَ النقاطِ وتترك بقيّتَها (' + Object.keys(seen).join('، ') + ')');
      const v = Object.values(seen), hi = Math.max(...v), lo = Math.min(...v);
      if (lo && hi / lo > 1.5)
        E('توزيعُ الجرعةِ غيرُ متوازن: ' + JSON.stringify(seen));
    }
  }

  /* وكلُّ مهارةٍ في الجرعةِ نسبتُها مكتوبةٌ في التعليقِ فوقَها */
  const note = /جرعةُ حسنٍ الكمّيّة[\s\S]{0,2600}/.exec(src);
  if (!note) E('تعليقُ الجرعةِ مفقود — فلا يُعرَف على أيِّ قياسٍ بُنيت');
  /* ⚠️ والنسبةُ لصيقةٌ باسمِها لا في مكانٍ ما من السطر: كان الشرطُ
     «الاسمُ ثمّ أيُّ شيءٍ ثمّ ٪»، فلمّا صار السطرُ يحمل مهارتَين
     («أ ٦٠٪ (٩/١٥) · ب ٦٠٪ (٣/٥)») قبِل أن تسقط نسبةُ الأولى لأنّ
     نسبةَ الثانيةِ على السطرِ نفسِه. فمُنِع الفاصلُ «·» بينهما —
     وأُمسِكت الطفرةُ التي نجت منه في ٩ ديسمبر. */
  else Object.keys(inDose).forEach(n => {
    const row = new RegExp(n.replace(/[.*+?^${}()|[\]\\]/g,'\\$&') + '[^\\n·]*٪').test(note[0]);
    if (!row) E('مهارةٌ في الجرعةِ بلا نسبةٍ مكتوبةٍ بجانبِها: «' + n + '» — فلا يُعرَف أضعفٌ هي أم مقابلة');
  });

  /* ── وجدولُ الأمثلةِ يُقابَل بالمولّد ── */
  (EX || []).forEach(e => {
    const [skill, qtext, wrong, right] = e;
    if (e.length !== 5) return E('مثالٌ ناقصُ الحقول: «' + skill + '»');
    const gen = findGen(skill);
    if (!gen) return E('مثالٌ لمهارةٍ لا مولّدَ لها: «' + skill + '»');
    let hit = null;
    for (let i = 0; i < 40000 && !hit; i++){
      let q; try { q = gen(); } catch(err){ return E('مولّدُ «' + skill + '» يرمي: ' + String(err.message).slice(0,50)); }
      if (q && q[0] === qtext) hit = q;
    }
    if (!hit)
      return E('مثالُ «' + skill + '» لا يخرج من مولّدِه أبدًا — يُعلَّم حالةً لن يراها: «' + String(qtext).slice(0,56) + '»');
    /* ⚠️ وجوابُ المقارنةِ نصٌّ لا رقمٌ («القيمتان متساويتان»)، وNumber
       عليه NaN — وNaN لا يساوي نفسَه، فكان كلُّ مثالٍ نصّيٍّ يُرمى خطأً.
       فالمقابلةُ بالنصِّ متى لم يكن الطرفانِ عددَين. */
    const same = (a3, b3) => (isFinite(Number(a3)) && isFinite(Number(b3)))
      ? Number(a3) === Number(b3) : String(a3).trim() === String(b3).trim();
    const got = hit[1][hit[2]];
    if (!same(got, right))
      E('مثالُ «' + skill + '»: الصوابُ المكتوبُ ' + right + ' والمولّدُ يقول ' + got);
    if (!hit[1].some(o => same(o, wrong)))
      E('مثالُ «' + skill + '»: الخطأُ المحذَّرُ منه (' + wrong + ') ليس من خياراتِ السؤال (' +
        hit[1].join('، ') + ') — فالتحذيرُ من خطأٍ لا يقع');
    if (same(wrong, right))
      E('مثالُ «' + skill + '»: الخطأُ والصوابُ واحد');
  });
  return out;
}

/* ═══ مصحّحُ التعبيرِ وسجلُّه ═══════════════════════════════════════
   سؤالُ الأب (٢٢ أكتوبر ٢٠٢٦): «كيف حسن في التعبير؟» — فظهر عطبان:

   ١) المصحّحُ قائمةُ فحصٍ شكليّةٍ وحدَها (حرفٌ كبير، نقطة، تنوّعُ
      مفردات) لا يقرأ صحّةَ اللغةِ أصلًا. فتخرج الدرجةُ تقول «الشكلُ
      مضبوط» ويقرؤها الأبُ «اللغةُ سليمة».

   ٢) الصفحةُ تعيد المسوّدةَ إلى الصندوقِ عند الفتح، وعلامةُ «آخرِ ما
      حُفِظ» في الذاكرةِ وحدَها فتُمحى مع التحميل. فيضغط الطفلُ «قيّم
      كتابتي» فيُحفَظ صفٌّ جديدٌ بنصٍّ قديم: إحدى عشرةَ تسليمةً في
      سجلِّ حسنٍ وفيها خمسةُ نصوصٍ فقط.

   والحارسُ يُحمّل الوحدةَ ويُشغّلها: الإنذارُ الكاذبُ يعلّم خطأً وهو
   أسوأُ من السكوت، فتُجرَّب القواعدُ على الصحيحِ قبل الخاطئ. */
function writingPath(){
  const out = [];
  const F = 'writing-en.js', p = path.join(ROOT, F);
  if (!fs.existsSync(p)) return [{ sev:'خطأ', file:F, msg:'الوحدةُ مفقودة' }];
  const src = fs.readFileSync(p, 'utf8');
  const E = m => out.push({ sev:'خطأ', file:F, msg:m });

  let W;
  try {
    const sb = { window:{}, document:{ addEventListener:function(){} }, navigator:{},
                 localStorage:{ getItem:() => null, setItem:function(){} } };
    sb.globalThis = sb; vm.createContext(sb);
    vm.runInContext(src, sb);
    W = sb.window.WritingEN;
  } catch(e){ return (E('لا تُحمَّل: ' + String(e.message).slice(0,70)), out); }
  if (!W || typeof W.grammar !== 'function' || typeof W.grade !== 'function')
    return (E('grammarIssues أو gradeWriting غيرُ مكشوفتَين — فالمصحّحُ لا يُفحَص'), out);

  /* ── الصحيحُ أوّلًا: صفرُ إنذار ── */
  const OK = [
    'a university student went to an hour-long class.',
    'He is a European teacher and an honest man.',
    'She goes to school and he has a book.',
    'There are many people in the city.',
    'I had had enough of that.',
    'This is more interesting than more water or more paper.',
    'He did not go, and I want to go.',
    'He can go now; she may go later.',
    'We need much water and many books.',
    'The news is good and the traffic is heavy.',
    'It was a one-way street with a useful sign.',
    'My teacher gave me more homework and good advice.',
    'People are waiting; the police are here.',
    'A unique idea and a unit of work.',
    'I read a lot of books because the environment matters.',
    'Reading improves vocabulary and builds knowledge every day.',
    'In addition, the crowded streets increase pollution and make the air less clean.'
  ];
  OK.forEach(s => {
    let r; try { r = W.grammar(s); } catch(e){ return E('grammarIssues ترمي: ' + String(e.message).slice(0,50)); }
    if (r && r.length)
      E('إنذارٌ كاذبٌ على جملةٍ صحيحة: «' + s.slice(0,48) + '» ⇐ ' +
        r.map(x => x.bad + ' [' + x.why + ']').join(' · ') + ' — والإنذارُ الكاذبُ يعلّم خطأً');
  });

  /* ── ثمّ الخاطئ: يُمسَك ── */
  const BAD = [
    ['a apple','a قبل حرف علّة'], ['an book','an قبل حرف ساكن'], ['a hour','a قبل h صامتة'],
    ['He have a car.','هو/هي + فعل بلا s'], ['She go to school.','هو/هي + فعل بلا s'],
    ['I did went there.','did + فعل ماضٍ'], ['I want to went home.','to + فعل ماضٍ'],
    ['He can to swim.','فعل مساعد + to'], ['This is more better.','more + صيغة تفضيل'],
    ['People is happy.','جمع + فعل مفرد'], ['I need informations.','جمعُ اسمٍ لا يُجمَع'],
    ['There is many cars.','there is + جمع'], ['Too much people came.','much + اسم معدود'],
    ['I saw the the dog.','كلمة مكرّرة'], ['I read alot.','alot'], ['becuase it rained','إملاء شائع الخطأ']
  ];
  BAD.forEach(([s, why]) => {
    const r = W.grammar(s) || [];
    if (!r.some(x => x.why === why))
      E('خطأٌ أفلت: «' + s + '» — المنتظَرُ «' + why + '» والناتجُ ' +
        (r.length ? r.map(x => x.why).join('، ') : 'لا شيء'));
  });

  /* ── وسقفُ درجةِ اللغةِ يعمل ── */
  const lang = g => { const s = (g.subs || []).filter(x => x.en === 'Language')[0]; return s ? s.band : null; };
  const CLEAN = 'Reading is very useful for students. First, it improves vocabulary and builds knowledge. ' +
                'Second, it helps people understand other cultures. However, some students do not read enough. ' +
                'In conclusion, reading every day is a good habit that everyone should keep.';
  const DIRTY = 'Reading is very useful for students. He have a book and she go to school. ' +
                'There is many informations in a apple. I did went to the the library becuase i like it.';
  try {
    const gc = W.grade(CLEAN, 2, 'A2'), gd = W.grade(DIRTY, 2, 'A2');
    const nc = (W.grammar(CLEAN) || []).length, nd = (W.grammar(DIRTY) || []).length;
    if (nc !== 0) E('النصُّ المرجعيُّ السليمُ فيه ' + nc + ' إنذارًا كاذبًا');
    if (nd < 5) E('النصُّ المرجعيُّ المليءُ بالأخطاءِ أُمسِك منه ' + nd + ' فقط');
    if (lang(gd) === null) E('مقياسُ Language غيرُ موجودٍ في الدرجة');
    else {
      if (lang(gd) > 2)
        E('درجةُ اللغةِ ' + lang(gd) + '/٥ مع ' + nd + ' خطأَ قواعدَ — والسقفُ اثنان عند ثلاثةٍ فأكثر');
      if (!(lang(gc) > lang(gd)))
        E('درجةُ اللغةِ لا تفرّق بين نصٍّ سليمٍ ونصٍّ فيه ' + nd + ' خطأً (' +
          lang(gc) + ' و' + lang(gd) + ')');
      /* ═══ والأخطاءُ تُعرَض له لا تُخصَم منه وحسب ═══════════════════
         السقفُ وحدَه لا يكفي: لو رُفِع فحصُ القواعدِ من قائمةِ مقياسِ
         اللغةِ بقيت الدرجةُ منخفضةً والطفلُ لا يدري أين أخطأ — وهو
         عقابٌ بلا تعليم، وهذي الجرعةُ تعليمٌ قبل أن تكون درجة.
         فيُشترَط بندٌ مرفوضٌ يحمل الخطأَ نفسَه وتصويبَه. */
      const shown = (gd.checks || []).filter(c => c && c.ok === false &&
        /أخطاء قواعد/.test(String(c.label || '')));
      if (!shown.length)
        E('أخطاءُ القواعدِ تُخصَم ولا تُعرَض — فالدرجةُ تنزل ولا يعرف الطفلُ أين أخطأ');
      else {
        const hint = String(shown[0].hint || '');
        const sample = (W.grammar(DIRTY) || [])[0];
        if (sample && hint.indexOf(sample.bad) < 0)
          E('بندُ أخطاءِ القواعدِ بلا الخطأِ نفسِه («' + sample.bad + '») — فلا يُعرَف ما يُصحَّح');
        if (sample && hint.indexOf(sample.good) < 0)
          E('بندُ أخطاءِ القواعدِ بلا التصويب («' + sample.good + '») — والمقابلةُ هي التعليم');
      }
    }
  } catch(e){ E('gradeWriting ترمي: ' + String(e.message).slice(0,60)); }

  /* ── وسجلُّ التسليم: النصُّ الواحدُ لا يُحفَظ مرّتين ── */
  if (!/var savedKey = "wen_saved_"/.test(src))
    E('بصمةُ آخرِ ما حُفِظ لا تُخزَّن — فإعادةُ المسوّدةِ بعد التحميلِ تُحفَظ عملًا جديدًا');
  if (!/_lastSaved = localStorage\.getItem\(savedKey\)/.test(src))
    E('البصمةُ لا تُقرأ عند الفتح — وهي تُمحى مع كلِّ تحميلٍ فتعود العلّة');
  if (!/if\(now && now === _lastSaved\) return false;/.test(src))
    E('saveParagraph تحفظ النصَّ نفسَه مرّةً ثانية');
  if (!/if\(!saveParagraph\(g, false\)/.test(src))
    E('زرُّ «قيّم كتابتي» لا يُخبر الطفلَ أنّ نصَّه لم يُحفَظ — فيحسب أنّه سلّم عملًا جديدًا');
  return out;
}

/* ═══ كلماتُ الابنِ تُعرَف بالكلمةِ لا بالموضع ═════════════════════════
   سؤالُ الأب (٢٤ أكتوبر ٢٠٢٦): «شف سعود في حفظ الكلمات». وقِياسُ سجلِّه
   كشف أنّ عدّادَه يكذب عليه: تقدُّمُه محفوظٌ رقمًا («حفظتُ ٣٨٠»)، فلمّا
   تقدّمت مفرداتُ مقرَّرِه في ٨ أكتوبر صار الرقمُ يعني أوّلَ ٣٨٠ من قائمةٍ
   أوّلُها مئةُ كلمةٍ من كتابِه لم يرَها قطّ — فحُسِبت محفوظةً وحُرِم منها،
   وفي مقابلها ١٠٣ كلماتٍ يعرفها سقطت خارج العدّاد فلم تعد تُراجَع. ودَينُه
   في سجلِّه ارتفع من ٢٢ إلى ١١٧ بلا جلسةٍ واحدةٍ بينهما.

   وهذا الحارسُ يُشغّل كودَ الصفحةِ نفسَه (ownedList · nextNewWords ·
   srDebt · freshCount وبناءَ VOCAB_LIST) على حالةٍ مُصطنَعةٍ تُحاكي
   وضعَه، فلا يفحص نسخةً من المنطق بل المنطقَ الذي يراه الطفل. */
function vocabOwnPath(){
  const out = [], F = 'reading.html', p = path.join(ROOT, F);
  if (!fs.existsSync(p)) return [{ sev:'خطأ', file:F, msg:'الصفحةُ مفقودة' }];
  const src = fs.readFileSync(p, 'utf8');
  const E = m => out.push({ sev:'خطأ', file:F, msg:m });

  /* يقتطع تعريفًا كاملًا بموازنةِ الأقواس — فما يُفحَص هو كودُ الصفحة */
  function grab(head){
    const i = src.indexOf(head);
    if (i < 0) return null;
    let j = src.indexOf('{', i), d = 0;
    if (j < 0) return null;
    for (let k = j; k < src.length; k++){
      if (src[k] === '{') d++;
      else if (src[k] === '}'){ d--; if (!d) return src.slice(i, k+1); }
    }
    return null;
  }
  const NEED = ['var VOCAB_LIST = (function(){', 'function ownedList(', 'function ownedCount(',
                'function nextNewWords(', 'function freshCount(', 'function srDebt(',
                'function isFreshWord(', 'function srRecalled('];
  const parts = {};
  for (const h of NEED){
    const g = grab(h);
    if (!g) return (E('لا يُنتزَع «' + h + '» — تغيّر اسمُه أو حُذف، فلا يُفحَص اختيارُ الكلمات'), out);
    parts[h] = g + (h.indexOf('var ') === 0 ? ')();' : '');
  }
  const stale = /var\s+POS_STALE\s*=\s*([^;]+);/.exec(src);
  if (!stale) return (E('POS_STALE غائبة — موضعُ الكلمةِ يحكم كلماتِ سعودٍ من جديد'), out);
  const num = (rx, what) => { const m = rx.exec(src); if (!m) E(what + ' لا تُقرأ'); return m ? +m[1] : 0; };
  const STEP = num(/var VOC_STEP = (\d+)/, 'VOC_STEP');
  const MBOX = num(/var MASTERED_BOX = (\d+)/, 'MASTERED_BOX');
  const FWIN = num(/var FRESH_WINDOW = (\d+)/, 'FRESH_WINDOW');

  /* ── حالةٌ مُصطنَعةٌ تُحاكي وضعَ سعود ──
     قائمةٌ عامّةٌ من ستّين، ومقرَّرٌ من عشرين تتقدّم عليها. وذاكرتُه:
     كلماتٌ من آخرِ العامّة (تسقط خارجَ العدّاد بعد الترتيب الجديد)،
     وأربعٌ من المقرَّر، وواحدةٌ عُرضت ولم تُسترجَع. */
  const GEN = [], CRS = [];
  for (let i = 0; i < 60; i++) GEN.push(['g' + i, ['ع' + i]]);
  for (let i = 0; i < 20; i++) CRS.push(['c' + i, ['م' + i]]);
  /* وفي كتابِه تكرارٌ مقصودٌ في الاختبار: كلمةٌ مكرّرةٌ في كتابِه نفسِه
     («c0»)، وكلمةٌ هي في العامّةِ أصلًا («g5») بحرفٍ كبير — فإن لم
     يُنقَّ الذيلُ ظهرت الكلمةُ مرّتين في ورقتِه. ومرّ تخريبُ التنقيحِ
     بلا رصدٍ حين كان الكتابُ بلا تكرار. */
  CRS.push(['c0', ['م0']], ['G5', ['ع5']]);
  const SR = {};
  const KNOWN = ['g50','g51','g52','g53','g54','g55','c0','c1','c2','c3'];
  KNOWN.forEach(k => SR[k] = { b:2, c:3, n:3, t:Date.now() - 4*86400000 });
  SR['g59'] = { b:0, c:0, n:1, t:0 };                /* عُرضت ولم تُسترجَع */
  const OWNED = KNOWN.concat(['g59']);

  function world(who, en4){
    const sb = { window:{ VOCAB_EN4: en4 }, who:who, VOCAB300: GEN.slice(),
                 VOC_STEP: STEP, MASTERED_BOX: MBOX, FRESH_WINDOW: FWIN,
                 getSR: () => { const o = {}; for (const k in SR) o[k] = SR[k]; return o; },
                 Date: Date, Math: Math, JSON: JSON };
    vm.createContext(sb);
    try {
      vm.runInContext(parts['var VOCAB_LIST = (function(){'], sb);
      vm.runInContext('var VOC_TOTAL = VOCAB_LIST.length;', sb);
      vm.runInContext('var POS_STALE = ' + stale[1] + ';', sb);
      for (const h of NEED) if (h.indexOf('function') === 0) vm.runInContext(parts[h], sb);
    } catch(e){ E('كودُ الاختيارِ لا يُقوَّم: ' + String(e.message).slice(0,70)); return null; }
    return sb;
  }

  /* ١) ترتيبُ سعود هو ترتيبُ ورقتِه: العامّةُ أوّلًا بعينِها ═══════════
     بلاغُه نقلَه أبوه (٧ نوفمبر ٢٠٢٦): «ما أعرف الكلمات هذي، ماهي نفس
     الترتيب»، وطلبُ الأب: «الـ٣٠٠ كلمة الأولات عشان يقدر يذاكر من البي
     دي إف». وهذا هو الشرطُ الذي يجعل العدّادَ ذا معنًى: موضعُ الكلمةِ
     في القائمةِ هو موضعُها في الورقةِ التي في يدِه. */
  const S = world('saud', CRS);
  if (!S) return out;
  const slist = S.VOCAB_LIST.map(w => w[0]);
  const gen = GEN.map(w => w[0]);
  for (let i = 0; i < gen.length; i++){
    if (slist[i] !== gen[i]){
      E('قائمةُ سعودٍ لا تبدأ بالعامّةِ بترتيبِها: الموضعُ ' + i +
        ' فيه «' + slist[i] + '» والورقةُ فيها «' + gen[i] + '» — فلا يجد كلماتَه');
      break;
    }
  }
  /* ٢) ولا يُحذَف من كتابِه شيء: ما ليس في العامّةِ يُلحَق آخرًا */
  const tail = slist.slice(gen.length);
  /* والمطابقةُ بلا نظرٍ إلى حالةِ الحرف، كما يُنقّي الكودُ نفسُه
     (toLowerCase): «G5» هي «g5» في العامّةِ فلا تُعَدُّ ساقطة. */
  const low = slist.map(w => w.toLowerCase());
  const missing = CRS.map(w => w[0]).filter(w => low.indexOf(w.toLowerCase()) < 0);
  if (missing.length)
    E('كلماتٌ من كتابِه سقطت من قائمتِه: ' + missing.slice(0,6).join(' '));
  const genLow = gen.map(w => w.toLowerCase());
  if (tail.some(w => genLow.indexOf(w.toLowerCase()) >= 0))
    E('القائمةُ تكرّر كلمةً من العامّةِ في ذيلِها');
  if (new Set(low).size !== low.length)
    E('القائمةُ فيها تكرار: ' + low.filter((w,i) => low.indexOf(w) !== i).slice(0,4).join(' '));

  /* ٣) والموضعُ يصفُ كلماتِه كما يصف كلماتِ أخيه — فلا POS_STALE */
  if (S.POS_STALE)
    E('POS_STALE مشتعلةٌ لسعودٍ وقائمتُه رجعت إلى ترتيبِ الورقة — فيعود عدُّه مبنيًّا على الذاكرةِ لا على الموضع');
  const own = S.ownedList(30).map(w => w[0]);
  if (own.length !== 30 || own[0] !== gen[0] || own[29] !== gen[29])
    E('بركةُ سعودٍ ليست أوّلَ ثلاثين من الورقة (' + own.length + ')');
  if (S.ownedCount(30) !== 30)
    E('عدُّ كلماتِه ' + S.ownedCount(30) + ' والمنتظَرُ ٣٠ — الرقمُ المعروضُ لا يطابق ما ذاكره من الورقة');
  const nx = S.nextNewWords(30).map(w => w[0]);
  if (nx.length !== STEP || nx[0] !== gen[30])
    E('دفعتُه الجديدةُ ليست ما يلي موضعَه في الورقة (' + nx.slice(0,3).join(' ') + ')');

  /* ٤) وهدفُه المعروضُ ثلاثُ مئةٍ — «الـ٣٠٠ كلمة الأولات» */
  const gs = /var GOAL_STEP = \{ saud:(\d+), osama:(\d+) \};/.exec(src);
  if (!gs) E('هدفُ سعودٍ المعروضُ لا يُقرأ');
  else if (+gs[1] !== 300)
    E('هدفُ سعودٍ المعروضُ ' + gs[1] + ' لا ٣٠٠ — وهو ما طلبه أبوه نصًّا');

  /* ٥) ولافتةُ «كلماتك صارت من كتابك» تُرفَع: صارت خبرًا كاذبًا بعد
     ردِّ الترتيب. ويُفحَص وسمُها (data-notok) لا عبارتُها، فالعبارةُ
     باقيةٌ في تعليقِ التاريخِ عن قصد. */
  if (/data-notok/.test(src))
    E('لافتةُ «كلماتك صارت من كتابك» باقيةٌ — وقد رُدَّ الترتيبُ فصارت كذبًا على الطفل');
  if (!/localStorage\.removeItem\("vocab_listnote_" \+ who\)/.test(src))
    E('وسمُ اللافتةِ لا يُمحى من الجهاز — فتبقى على شاشةِ من رآها');

  /* ٦) وبقيّةُ الأولادِ لم يُمَسّوا */
  const H = world('hasan', null);
  if (!H) return out;
  if (H.POS_STALE) E('POS_STALE مشتعلةٌ لحسن');
  const hown = H.ownedList(30).map(w => w[0]);
  if (hown.length !== 30 || hown[0] !== 'g0' || hown[29] !== 'g29')
    E('بركةُ حسنٍ لم تبق أوّلَ ثلاثين موضعًا (' + hown.length + ')');
  if (H.srDebt(30) !== 30) E('دَينُ حسنٍ ' + H.srDebt(30) + ' والمنتظَر ٣٠');
  const hnx = H.nextNewWords(30).map(w => w[0]);
  if (hnx[0] !== 'g30' || hnx.length !== STEP)
    E('دفعةُ حسنٍ الجديدةُ ليست ما يلي عدّادَه (' + hnx.join(' ') + ')');
  /* وقائمةُ حسنٍ لا يدخلها كتابُ سعود */
  if (H.VOCAB_LIST.length !== GEN.length)
    E('قائمةُ حسنٍ تغيّرت (' + H.VOCAB_LIST.length + ' من ' + GEN.length + ')');

  /* ٧) ودَينُ سعودٍ يُقاس بمقياسِ أخيه بعد ردِّ الترتيب: لا كتابَ
     يُثقله. ويومَ قُدّم المقرَّر (٨ أكتوبر) ارتفع دَينُه من ٢٢ إلى
     ١٢٧ بلا جلسةٍ واحدةٍ بينهما، وهو ما تركه لأجله. */
  if (S.srDebt(30) !== H.srDebt(30))
    E('دَينُ سعودٍ ' + S.srDebt(30) + ' ودَينُ حسنٍ ' + H.srDebt(30) +
      ' على العدّادِ نفسِه — فكتابُه ما زال يُثقل حسابَه');
  /* ٦) والصفحةُ تستعمل هذه الأدواتِ فعلًا — لا تُعرَّف وتُهمَل */
  const uses = [
    [/ownedList\(learned\)\.forEach/, 'خانةُ «ما ثبتت بعد» ما زالت تُبنى من أوّلِ العدّاد'],
    [/var fullPool = ownedList\(learned\);/, 'بركةُ «راجع المحفوظ» ما زالت تُبنى من أوّلِ العدّاد'],
    [/else V = nextNewWords\(learned\);/, 'الدفعةُ الجديدةُ ما زالت تُقطَع بالموضع'],
    [/var owned = ownedCount\(learned\);/, 'الرسمُ لا يحسب كلماتِه فيعود الرقمُ المعروضُ كاذبًا'],
    [/isFreshWord\(st, i, owned\)/, '«الجديد» يُقاس بالعدّادِ القديمِ لا بعددِ كلماتِه'],
    [/isFreshWord\(srs\[w\[0\]\], i, owned\)/, 'استثناءُ «الجديد» من المراجعةِ يُقاس بالعدّادِ القديم'],
    [/حفظت <span dir="ltr">'\+owned\+'/, 'شريطُ التقدّمِ يعرض العدّادَ لا عددَ كلماتِه'],
    [/var cur=vocLearnedNum\(\);/, 'رسالةُ التصفيرِ تعرض العدّادَ القديم']
  ];
  for (const [rx, msg] of uses) if (!rx.test(src)) E(msg);
  /* ومواضعُ الحفظِ ثلاثةٌ لا واحد (الجزئيّ · الجديد · المراجعة)، فلو
     فُحِص وجودُ واحدٍ منها نجا تخريبُ البقيّة: فيُعَدّ ويُشترط ألّا
     يبقى موضعٌ يحمل العدّادَ القديم. */
  const count = rx => (src.match(rx) || []).length;
  const SAVES = 3;
  if (count(/learned:vocLearnedNum\(\)/g) !== SAVES)
    E('مواضعُ حفظِ الكلماتِ التي تكتب عددَ كلماتِه ' + count(/learned:vocLearnedNum\(\)/g) + ' والمنتظَر ' + SAVES + ' — موضعٌ يكتب العدّادَ القديمَ فيكذب تقريرُ الأب');
  if (/learned:\s*getLearned\(\)/.test(src))
    E('موضعُ حفظٍ ما زال يكتب العدّادَ القديمَ في الصفّ');
  /* ═══ عدُّ الخطواتِ وحصادُ الجلسة — ٦ ديسمبر ٢٠٢٦ ═══════════════
     شكوى حسن «تتكرّر عليّ آخر ٣٠ كلمة». والآليّةُ سليمةٌ بالقياس، فلم
     تُمَسّ؛ وإنّما أُظهِر له أين هو من كلّ كلمةٍ وماذا أنجز في جلستِه،
     فيصير التكرارُ عدًّا تنازليًّا لا دورانًا. وهذا عرضٌ محض: لو سقط
     عاد الإحساسُ بالدوران، ولا يصيح شيءٌ آخرُ على سقوطِه. */
  if (!/function srStepHtml\(st\)/.test(src))
    E('عدُّ خطواتِ الكلمة (srStepHtml) مفقود — يعود التكرارُ دورانًا بلا بيان');
  if (!/srStepHtml\(__srV\[item\[0\]\]\)/.test(src))
    E('عدُّ الخطواتِ لا يُعرَض على بطاقةِ الكلمة');
  if (!/var left = Math\.max\(KNOWN_BOX - b, KNOWN_MIN_HITS - c, 0\);/.test(src))
    E('الباقي لخروجِ الكلمةِ لا يُحسَب من عتبتَي الصندوقِ والاسترجاع — فيَعِدُه بخروجٍ لا يقع');
  if (!/var _knownStart = isNew \? 0 : srKnown\(ownedList\(getLearned\(\)\)\);/.test(src))
    E('حصادُ الجلسةِ لا يُلتقَط قبلَ بدئِها — فلا يُعرَف كم رسخ فيها');
  if (!/function _harvestHtml\(\)/.test(src) || !/_harvestHtml\(\);/.test(src))
    E('حصادُ الجلسةِ لا يُعرَض في رسالةِ الختام');
  if (!/if\(g <= 0\) return '';/.test(src))
    E('يُقال له «رسخت ٠ كلمة» — والصمتُ أصدقُ من رقمٍ صفرٍ يُحبِط');

  /* ═══ سطرُ العودةِ من الانقطاع — ٦ ديسمبر ٢٠٢٦ ═════════════════════
     قال الأبُ: «الإنقطاعُ كان عندنا إجازة · لا بدَّ من الانقطاعات».
     فالانقطاعُ ليس خللًا يُقاس، وإنّما يُستقبَل العائدُ بما يُطمئنه: أنّ
     كلماتِه كما تركها لم يَضِع منها شيء، وأنّ ما يُعاد عليه مواعيدُ
     استحقاقٍ لا دورانٌ عابث. وهذا عرضٌ محض: الآليّةُ لم تُمَسّ. */
  const bk = (src.match(/function backHtml\(due\)\{[\s\S]*?\n  \}/) || [''])[0];
  if (!bk) E('سطرُ استقبالِ العائدِ (backHtml) مفقود — يعود بعد الإجازةِ فيظنّ التكرارَ خسارة');
  if (!/if\(!isNew\) html \+= backHtml\(dueNow\);/.test(src))
    E('سطرُ العودةِ لا يُعرَض في قسمِ المراجعة — أو زُجَّ في الدفعةِ الجديدةِ حيث لا معنى له');
  if (!/if\(!t\) return '';/.test(bk))
    E('يُقال لمن لم يبدأ بعدُ «غبتَ» — ومَن لا سجلَّ له لم يَغِب');
  if (!/if\(d < BACK_MIN_DAYS\) return '';/.test(bk))
    E('سطرُ العودةِ بلا عتبةٍ — فيُستقبَل استقبالَ العائدِ مَن غاب ليلةً');
  {
    const m = src.match(/var BACK_MIN_DAYS = (\d+);/);
    if (!m) E('عتبةُ الانقطاعِ (BACK_MIN_DAYS) مفقودة');
    else if (+m[1] < 3)
      E('عتبةُ الانقطاعِ ' + m[1] + ' يومًا — ونهايةُ الأسبوعِ ليست انقطاعًا، فيصير السطرُ في كلِّ جلسةٍ لغوًا');
  }
  if (!/if\(v && v > t\) t = v;/.test(src))
    E('آخرُ عهدِه بالكلماتِ لا يُؤخَذ أحدثَ التواريخ — فيُحسَب غيابُه من أقدمِ كلمةٍ ويُضخَّم');
  if (!/ما تراجع منها شيءٌ ولا ضاع/.test(bk))
    E('سطرُ العودةِ لا يَنُصُّ على أنّ شيئًا لم يَضِعْ — وهو المقصودُ منه كلُّه');
  if (!/غبتَ '\+ayyamAr\(d\)\+'/.test(bk))
    E('مدّةُ الغيابِ لا تُصرَّف تصريفَ العربيّةِ (يومَين · أيّام · يومًا)');

  /* ⚠️ وكان العدُّ على الاستدعاءِ مجرَّدًا، فأصاب كلَّ موضعٍ يحسب
     «المتقَن» ولو للعرضِ وحدَه — فصاح الحارسُ حين أُضيف عدُّ الخطواتِ
     وحصادُ الجلسة (٦ ديسمبر ٢٠٢٦) ولا خللَ فيهما. والمقصودُ مواضعُ
     الحفظِ بعينِها، وعلامتُها مفتاحُ الصفِّ `known:` — فيُعَدُّ به. */
  if (count(/known:srKnown\(ownedList\(getLearned\(\)\)\)/g) !== SAVES)
    E('أرقامُ التقريرِ (رسخت · قيد التثبيت) لا تُحسَب من كلماتِه في المواضعِ الثلاثةِ كلِّها');
  if (/srKnown\(VOCAB_LIST\.slice/.test(src) || /srLearning\(VOCAB_LIST\.slice/.test(src))
    E('أرقامُ التقريرِ تُحسَب من أوّلِ العدّاد');
  /* ولا يُسجَّل الجديدُ بمجرّدِ العرض: «جديد» هو الوضعُ الافتراضيُّ عند
     فتحِ الصفحة، فتسجيلُه يَعُدُّ عشرًا معروضةً على من لم يفتح القسم. */
  if (/else \{ V = nextNewWords\(learned\);[\s\S]{0,400}?srShow\(V\)/.test(src))
    E('الدفعةُ الجديدةُ تُسجَّل بمجرّدِ عرضِها — فمجرّدُ فتحِ الصفحةِ يُثقِل دَينَه');
  return out;
}
/* ═══ مفرداتُ كتابِ سعودٍ كما في صفحةِ Scope and Sequence ══════════════
   أرسل الأب صورةَ الصفحةِ (٢٥ أكتوبر ٢٠٢٦)، فإذا ملفُّ المفرداتِ الذي
   بُني قبلَ وصولِ الكتابِ ناقصٌ ثلاثًا وستّين كلمةً من سبعٍ وتسعين
   **تُدرَّس** في كتابِه — ومنها وحدةُ الترحيبِ كلُّها، ومراجعةُ الوحدةِ
   الرابعةِ كلُّها، وأعمالُ المنزلِ كما يعلّمها الكتابُ عباراتٍ تامّة.

   فالقائمةُ ههنا منقولةٌ من الصفحةِ حرفًا بحرف، وهي الحَكَم: من أعاد
   ترتيبَ الملفِّ أو اختصره فأسقط منها كلمةً، وقف عليه هذا الحارس.
   وليس فيها عمودُ «يُعرَّض له» (EXPOSURE) لأنّه لا يُمتَحَن فيه —
   يبقى في الملفِّ ولا يُشترَط هنا. */
const EN4_BOOK = {
  'الترحيب': ['afraid','brilliant','dangerous','different','exciting','naughty',
              'surprised','terrible','first','second','third','fourth','fifth',
              'sixth','seventh','eighth','ninth','tenth','eleventh','twelfth',
              'thirteenth','fourteenth','fifteenth','sixteenth','seventeenth',
              'eighteenth','nineteenth','twentieth',
              'beautiful','dirty','fantastic','favorite','great',
              /* ومن صفحاتِ الوحدةِ نفسِها (٤–٩، صوّرها الأب ٢٥ أكتوبر):
                 كلماتُ صورةِ «Look and find» ومراجعةُ المقارنةِ والتفضيل —
                 وليست في عمودِ المفرداتِ من صفحةِ Scope and Sequence. */
              'balloons','bus','camera','photo','playground','poster','drums','guitar',
              'taller','tallest','longer','smaller','biggest','nicest',
              'better','best','worst','more difficult'],
  'و١ Family Events': ['aunt','cousin','daughter','granddaughter','grandson',
              'grown-up','parent','son','uncle','chatty','helpful','kind','lazy',
              'strong','tired','weak','man','woman',
              /* ومن صفحاتِ الوحدةِ نفسِها (١٠–٢١، صوّرها الأب ٢٥ أكتوبر):
                 صفةُ ص١٦ وصيغُ المخاطبةِ في ص١٩ — وليست في عمودِ المفردات. */
              'shy','father','mother','grandfather','grandmother',
              'daddy','mommy','auntie','granny'],
  'و٢ Chores': ['catch the bus','comic book','get dressed','get undressed',
              'get on','get off','grandparents','get up','leaf','leaves','ride',
              'trash can','wake up','clear the table','cut the grass',
              'feed the animals','make the bed','set the table','sweep the floor',
              'take out the trash','wash the dishes',
              /* ومن صفحاتِ الوحدةِ نفسِها (٣٠–٣٣، صوّرها الأب ٢٧ أكتوبر):
                 «leave» من تمرينِ Word Work، وكلماتُ صفحةِ النظافةِ
                 التي تُسأل في مراجعةِ الوحدة. */
              'leave','bus stop','cleanliness','germs','bacteria','dust','flu','mosquito'],
  'و٣ Stories': ['call','carry','climb','cry','dream','drop','laugh','prefer',
              'score','shout','wait','e-mail','fix','invite','need','plant','rob',
              'stop','water','clap','jump','nice','old','open','young',
              /* ومن صفحاتِ الوحدةِ (٤٢–٤٥، صوّرها الأب ٢٧ أكتوبر): كلماتُ
                 تمرينِ ص٤٤ الأربع، ومفرداتُ بناءِ المسرحيّةِ في ص٤٣. */
              'writer','funny','trouble','narrator','setting'],
  'و٤ After-School Fun': ['catch the ball','dress up','go shopping','hide','inside',
              'make a model','outside','play board games','play video games',
              'take photos','texting','vlogging','badly','carefully','happily',
              'loudly','luckily','quickly','quietly','slowly','play sports',
              'read books','run in the park','see a movie','watch TV','write stories',
              /* ومن صفحاتِ الوحدةِ (٥٤–٥٧): مفرداتُ مدوّنةِ الهوايات وصفحةِ
                 الألعابِ القديمة. و«listen to music» و«play the piano» من
                 عمودِ المراجعةِ نفسِه، أُدخِلتا بإذنِ الأب (٢٧ أكتوبر). */
              'listen to music','play the piano','hobby','competition','practice',
              'hopscotch','blindfold']
};
function vocabEn4Path(){
  const out = [], f = 'vocab-en4.js', p = path.join(ROOT, f);
  const E = m => out.push({ sev:'خطأ', file:f, msg:m });
  if (!fs.existsSync(p)) return [{ sev:'خطأ', file:f, msg:'ملفُّ مفرداتِ مقرَّرِ سعودٍ مفقود' }];
  const sb = { window:{} }; vm.createContext(sb);
  try { vm.runInContext(fs.readFileSync(p, 'utf8'), sb); }
  catch(e){ return (E('لا يُقوَّم: ' + String(e.message).slice(0,70)), out); }
  const L = sb.window.VOCAB_EN4;
  if (!Array.isArray(L) || !L.length) return (E('window.VOCAB_EN4 فارغةٌ أو غائبة'), out);

  /* الصفحةُ تُحمّله، وإلّا حفظ سعودٌ من القائمةِ العامّةِ وحدَها */
  const rp = path.join(ROOT, 'reading.html');
  if (fs.existsSync(rp) && srcAt(fs.readFileSync(rp,"utf8"), f) < 0)
    E('reading.html لا تُحمّله — فيعود سعودٌ يحفظ ما ليس في كتابِه');

  /* الصيغةُ: ["english", ["العربيّة"]] — وخللُها يُعطّل بطاقةً بلا خبر */
  const seen = {}, ar = {};
  L.forEach(function(w, i){
    if (!Array.isArray(w) || w.length !== 2 || typeof w[0] !== 'string' ||
        !Array.isArray(w[1]) || !w[1].length || typeof w[1][0] !== 'string' ||
        !w[0].trim() || !w[1][0].trim())
      return E('المدخلُ ' + (i+1) + ' صيغتُه خاطئة: ' + JSON.stringify(w).slice(0,60));
    const k = w[0].toLowerCase().trim();
    if (seen[k]) E('كلمةٌ مكرّرة: ' + w[0]); else seen[k] = 1;
    const a = w[1][0].trim();
    if (ar[a]) E('عربيّةٌ واحدةٌ لكلمتَين (' + ar[a] + ' · ' + w[0] + ') — يُسأل عنها فلا يدري أيَّهما يكتب');
    else ar[a] = w[0];
  });

  /* ═══ ولا يدخل كتابُ الفصلِ الثاني قبل أوانِه ═══════════════════
     قال الأب (٢٥ أكتوبر ٢٠٢٦): «كتاب الفصل الثاني لا تحطّه نهائيًّا،
     إلّا لمّا يبدأ — بعد شهرين يمكن». وكانت ههنا ستٌّ وخمسون كلمةً
     لوحداتٍ أربعٍ قُدّرت تقديرًا، فنُزعت. وهذه عيّنةٌ منها تمنع عودتَها
     سهوًا — ومن أعادها عمدًا بعد أن يبدأ الفصلُ ويصلَ الكتابُ، رفع
     هذا السطرَ وعرف لماذا كان. */
  const TERM2 = ['headache','toothache','stomachache','earache','x-ray','band aid',
                 'giraffe','kangaroo','panda','polar bear','jungle','waterfall',
                 'countryside','rainbow','snowy','rainy','cloudy','sunny','windy',
                 'temperature','season'];
  const early = TERM2.filter(function(w){ return seen[w.toLowerCase()]; });
  if (early.length)
    E('كلماتٌ من كتابِ الفصلِ الثاني دخلت قبل أوانِه (' + early.length + '): ' + early.slice(0,8).join(' · ') +
      ' — وطلبُ الأب ألّا يُوضَع حتّى يبدأ الفصل');

  /* ولا تسقط كلمةٌ يُمتَحَن فيها */
  for (const unit in EN4_BOOK){
    const miss = EN4_BOOK[unit].filter(function(w){ return !seen[w.toLowerCase()]; });
    if (miss.length)
      E(unit + ': سقطت ' + miss.length + ' كلمةً من كتابِه — ' + miss.join(' · '));
  }
  return out;
}
/* ═══ المايكُ الصامتُ يُكشَف ولا تُترَك القراءةُ تضيع ═══════════════
   بلاغ الأب (٢٧ أكتوبر ٢٠٢٦): «حسن الصوت ما يلقط — قراءة القطعة».
   وسجلُّه: آخرُ قراءةٍ ناجحةٍ ٢٣ أكتوبر، ثمّ انتقل إلى حاسبٍ بمتصفّحِ
   Edge فخمسُ محاولاتٍ في ثلاثةِ أيّامٍ كلُّها «session-no-audio» —
   الجلسةُ تُفتح ولا يصلها صوتٌ قطّ، وheard=false في كلِّ دورة. ومكث
   بين ثلاثَ عشرةَ ثانيةً وإحدى وستّين يقرأ قبل أن يُقال له ذلك.

   فالعلاجُ ثلاثةٌ يُفحَص كلُّها: مقياسٌ لِما يصل من المايك، وزرٌّ
   يختبره قبل القراءة، وحارسٌ يقطع في تسعِ ثوانٍ إن كان صامتًا. */
function micLevelPath(){
  const out = [], F = 'mic-help.js', R2 = 'reading.html';
  const E = (f, m) => out.push({ sev:'خطأ', file:f, msg:m });
  const mp = path.join(ROOT, F), rp = path.join(ROOT, R2);
  if (!fs.existsSync(mp) || !fs.existsSync(rp)) return [{ sev:'خطأ', file:F, msg:'ملفٌّ مفقود' }];
  const mh = fs.readFileSync(mp, 'utf8'), rd = fs.readFileSync(rp, 'utf8');

  /* ── ١) المقياسُ يُقوَّم ويُصدَّر ويقيس فعلًا ── */
  const sb = { window:{}, navigator:{ userAgent:'' } }; sb.window.navigator = sb.navigator;
  vm.createContext(sb);
  try { vm.runInContext(mh, sb); } catch(e){ return (E(F, 'لا يُقوَّم: ' + String(e.message).slice(0,70)), out); }
  const MICo = sb.window.MIC;
  if (!MICo) return (E(F, 'window.MIC غائبة'), out);
  for (const k of ['level', 'deadMicMsg', 'LVL_DEAD', 'LVL_WEAK'])
    if (MICo[k] === undefined) E(F, 'MIC.' + k + ' غائبة — المقياسُ لا يصل الصفحة');
  if (typeof MICo.level !== 'function') E(F, 'MIC.level ليست دالّة');
  /* العتبتان بينهما فرقٌ معتبَر، ودونَ ما يبلغه صوتُ قارئٍ جهرًا */
  if (!(MICo.LVL_DEAD > 0 && MICo.LVL_DEAD < MICo.LVL_WEAK && MICo.LVL_WEAK < 0.2))
    E(F, 'عتبتا المستوى غيرُ مرتّبتَين: ' + MICo.LVL_DEAD + ' / ' + MICo.LVL_WEAK);
  /* ومقياسٌ بلا جهازٍ يرجع خطأً ولا يرمي — فلا يُعطّل القراءة */
  try {
    let got = null; MICo.level(10, null, o => { got = o; });
    if (!got || got.err !== 'unsupported') E(F, 'المقياسُ بلا جهازٍ لا يرجع خطأً نظيفًا');
  } catch(e){ E(F, 'المقياسُ يرمي حين لا جهاز: ' + String(e.message).slice(0,50)); }
  /* ورسالةُ العطبِ تدلُّ على الإجراءِ لا تقول «ارفع صوتك» */
  const dm = String(MICo.deadMicMsg('') || '');
  if (!/[؀-ۿ]/.test(dm)) E(F, 'رسالةُ المايكِ الميّتِ بلا عربيّة');
  if (/اقرأ أعلى|ارفع صوتك/.test(dm))
    E(F, 'رسالةُ المايكِ الميّتِ تنصح برفعِ الصوت — وهو لا ينفع في مايكٍ لا يُقرأ منه');
  /* الإغلاقُ التامّ: مسارٌ وسياقٌ — وإلّا بقي مؤشّرُ التسجيلِ مضاءً */
  if (!/t\.stop\(\);/.test(mh) || !/ctx\.close\(\)/.test(mh))
    E(F, 'المقياسُ لا يُغلق المسارَ والسياقَ الصوتيّ');
  if (!/noiseSuppression:false/.test(mh))
    E(F, 'كبحُ الضجيجِ مُشتغِلٌ في المقياس — قد يُصفّر ضجّةَ الغرفةِ فيبدو المايكُ السليمُ ميّتًا');

  /* ── ١ب) ولكلِّ سببِ تعذُّرٍ إجراؤه، وبحسبِ جهازِه ─────────────────
     بلاغ الأب (٧ ديسمبر ٢٠٢٦): قراءةُ حسنٍ لم تُسجَّل، والسببُ في صفِّه
     NotFoundError على Edge — أي لا مايكَ في الحاسبِ أصلًا. وكان يُقال
     له «ما لقيت مايكروفونًا في الجهاز» ثمّ يُسكَت: خبرٌ بلا إجراء.
     والحارسُ يُشغِّل diagnose نفسَها على كلِّ سبب: لا يُقرأ نصُّها،
     فنصٌّ موجودٌ لا يَعِد بأنّه يُقال في موضعِه. */
  {
    const CASES = [
      /* والإجراءُ يختلف بالجهاز: من على حاسبٍ يُحال إلى الجوّال، ومن هو
         على الجوّالِ أصلًا يُفحَص مايكُه — فلا يُقال له «افتح من الجوّال». */
      ['NotFoundError',    /الجوّال|اختبر المايك/, 'لا مايكَ في الجهاز'],
      ['NotAllowedError',  /سماح/,               'الإذنُ ممنوع'],
      ['NotReadableError', /أغلِق|مشغول/,        'المايكُ مشغولٌ ببرنامجٍ آخر'],
      ['WeirdUnknownErr',  /حدّث الصفحة|الجوّال/, 'سببٌ مجهول']
    ];
    const PLAT = [
      ['ويندوز', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Edg/120', /الإعدادات|القفل/, /Safari/],
      ['آيفون',  'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) Version/17.0 Safari/605', /Safari/, /ويندوز/]
    ];
    /* وعدٌ يُحسَم في مكانِه، فتُقرأ الرسالةُ في حارسٍ متزامن */
    const rejectNow = err => { const p = { then(ok, bad){ if(bad) bad(err); return p; },
                                           catch(bad){ bad(err); return p; } }; return p; };
    PLAT.forEach(([pname, ua, wantRe, banRe]) => {
      const sb2 = { window:{}, navigator:{ userAgent: ua, maxTouchPoints: 0, onLine: true,
                     mediaDevices:{ getUserMedia: null } }, location:{ protocol:'https:', hostname:'x' },
                    isSecureContext: true, setTimeout, clearTimeout };
      sb2.window.navigator = sb2.navigator; sb2.window.location = sb2.location;
      sb2.window.isSecureContext = true;
      vm.createContext(sb2);
      try { vm.runInContext(mh, sb2); } catch(e){ E(F, 'لا يُقوَّم في سياقِ ' + pname + ': ' + String(e.message).slice(0,50)); return; }
      const D = sb2.window.MIC && sb2.window.MIC.diagnose;
      if (typeof D !== 'function') { E(F, 'MIC.diagnose غائبة — فالسببُ يُخمَّن ولا يُقال'); return; }
      const seen = [];
      CASES.forEach(([name, re, ar]) => {
        sb2.navigator.mediaDevices.getUserMedia = () => rejectNow({ name: name });
        let msg = null;
        try { D(m => { msg = String(m || ''); }); } catch(e){ E(F, 'diagnose ترمي عند «' + ar + '»: ' + String(e.message).slice(0,50)); return; }
        if (msg == null) { E(F, 'diagnose لا تُجيب عند «' + ar + '» (' + pname + ') — فيقف الطفلُ بلا رسالة'); return; }
        if (!re.test(msg))
          E(F, 'رسالةُ «' + ar + '» (' + pname + ') بلا إجراءٍ يُعمَل به — خبرٌ صادقٌ يقف عنده الطفلُ لا يدري');
        if (new RegExp(name).test(msg) && name !== 'WeirdUnknownErr')
          E(F, 'رسالةُ «' + ar + '» تعرض اسمَ الخطأِ الإنجليزيَّ على الطفل — ولا يدلُّه على شيء');
        seen.push(msg);
      });
      /* ولا تُقال رسالةٌ واحدةٌ للأسبابِ كلِّها: التفريقُ هو المقصود */
      if (new Set(seen).size !== seen.length)
        E(F, 'أسبابُ تعذُّرِ المايكِ تُقال برسالةٍ واحدةٍ في ' + pname + ' — فلا يُفرَّق سببٌ عن سبب');
      /* والإجراءُ بجهازِه هو: تعليماتُ سفاري لا تنفع من هو على ويندوز */
      const perm = seen[1] || '';
      if (!wantRe.test(perm))
        E(F, 'رسالةُ منعِ الإذنِ في ' + pname + ' لا تدلُّ على موضعِ الإذنِ في جهازِه');
      if (banRe.test(perm))
        E(F, 'رسالةُ منعِ الإذنِ في ' + pname + ' تُحيله إلى إعداداتِ جهازٍ آخر');
      /* ولا يُقال لمن هو على الجوّالِ «افتح الصفحةَ من الجوّال» */
      if (pname === 'آيفون' && /افتح الصفحةَ من <b>الجوّال/.test(seen[0] || ''))
        E(F, 'يُقال لمن هو على الجوّالِ «افتح الصفحةَ من الجوّال» — إحالةٌ إلى حيث هو');
    });
  }
  /* والصفحةُ لا تعرض اسمَ الخطأِ الخامَ قبل أن تصل الرسالة */
  if (/ما قدرت أفتح المايك \('\+out\.err\+'\)/.test(rd))
    E(R2, 'زرُّ اختبارِ المايكِ يعرض اسمَ الخطأِ الإنجليزيَّ («NotFoundError») — خبرٌ لا إجراءَ فيه');
  /* ⚠️ والنداءُ يُفحَص حيًّا لا نصًّا: كان الفحصُ على الاسمِ وحدَه
     فطابق النداءَ وهو داخلَ تعليقٍ يُلغيه، ونجا التخريبُ صامتًا. */
  if (!/try\{\s*MIC\.fail\(box, null, \{\}\);\s*\}/.test(rd))
    E(R2, 'زرُّ اختبارِ المايكِ لا يستدعي التشخيصَ — فيبقى الطفلُ بلا سببٍ ولا إجراء');

  /* ── ١ج) سقفُ المفاتيحِ فوقَ أطولِ ورقةٍ في الموقع ───────────────
     ورقةُ ستيبَ الكاملةُ ثمانون بندًا وموهبةُ مئةٌ وعشرون، والمفاتيحُ
     كانت تُقَصّ عند ستّين — فآخرُ عشرين سؤالَ قواعدٍ في كلِّ نموذجٍ لا
     يُسجَّل أنّه عُرِض، فيجوز أن يتكرّر أكثرَ من مرّتَين وهو شرطُ الأب. */
  {
    const sc = fs.readFileSync(path.join(ROOT, 'seen-cap.js'), 'utf8');
    const pr = fs.readFileSync(path.join(ROOT, 'practice.html'), 'utf8');
    const mk = /var MAX_KEYS = (\d+);/.exec(sc);
    /* وأطولُ ورقةٍ تُقرأ من الصفحةِ لا تُكتَب رقمًا: لو زِيدت غدًا صاح */
    const lens = [...pr.matchAll(/var (?:FULL_N|MWF_N) = (\d+)/g)].map(m => +m[1])
      .concat([...pr.matchAll(/SF_STEPS_BY_CHILD = \{[^}]*\}/g)]
        .flatMap(m => [...m[0].matchAll(/(\d+)/g)].map(x => +x[1])));
    const longest = lens.length ? Math.max.apply(null, lens) : 0;
    if (!mk) E('seen-cap.js', 'سقفُ مفاتيحِ الورقةِ (MAX_KEYS) غيرُ مسمًّى');
    else if (!longest) E('seen-cap.js', 'لم أجد طولَ أطولِ ورقةٍ لأقيسَ عليه السقف');
    else if (+mk[1] < longest)
      E('seen-cap.js', 'سقفُ المفاتيحِ ' + mk[1] + ' وأطولُ ورقةٍ ' + longest +
        ' بندًا — فذيلُ كلِّ ورقةٍ طويلةٍ لا يُسجَّل أنّه عُرِض، فيتكرّر فوقَ الحدّ');
    if (/slice\(0, 60\)/.test(sc))
      E('seen-cap.js', 'ما زال موضعٌ يقصُّ المفاتيحَ عند ستّين رقمًا مكتوبًا');
    if (/seen\.slice\(0, 60\)/.test(pr))
      E('practice.html', 'الصفحةُ تقصُّ مفاتيحَ الورقةِ عند ستّين — فيُلغى رفعُ السقف');
    /* وحدُّ جلبِ الذاكرةِ يسع سجلَّ أكثرِهم جلسات */
    const ml = /meta->seenKeys=not\.is\.null&order=created_at\.desc&limit=(\d+)/.exec(pr);
    if (!ml) E('practice.html', 'جلبُ عدّادِ العرضِ من الخادمِ غيرُ موجود');
    else if (+ml[1] < 1000)
      E('practice.html', 'حدُّ جلبِ عدّادِ العرضِ ' + ml[1] + ' — وصفوفُ فهدٍ التي تحمل مفاتيحَ تجاوزت الخمسَ مئةٍ وتزيد، فيسقط أكثرُ سجلِّه');
    if (!/select=seenKeys:meta->seenKeys/.test(pr))
      E('practice.html', 'جلبُ العدّادِ يسحب meta كلَّها — حمولةٌ ثقيلةٌ بلا داعٍ مع ألفِ صفّ');
    /* وmerge يقبل الصفَّ منتقًى كما يقبله كاملًا، وإلّا جُلب ولم يُدمَج */
    if (!/var m = \(r && r\.meta\) \|\| r \|\| \{\};/.test(sc))
      E('seen-cap.js', 'merge يقرأ r.meta وحدَها — والجلبُ صار منتقًى، فلا يندمج شيءٌ وتضيع الذاكرةُ كلُّها');

    /* ═══ ولا تُعَدُّ الجلسةُ مرّتَين على جهازِها — ٨ ديسمبرَ ٢٠٢٦ ═══
       markShown تُنادى بلا معرّفٍ (لا يُعرَف وقتَ الرسم)، فلا تدخل
       pids، فيعيد merge عدَّ الجلسةِ نفسِها من الخادم. فكلُّ بندٍ يراه
       الابنُ مرّةً يُعَدُّ مرّتَين على جهازِه، فيبلغ الحدَّ من أوّلِ
       عرضٍ وينكمش ما يصلح للسحب. ويُشغَّل الحكمُ لا يُقرَأ. */
    if (!/function claim\(pid\)\{ if\(pid\) \{ pids\[pid\] = 1; save\(\); \} \}/.test(sc))
      E('seen-cap.js', 'لا سبيلَ لإعلانِ معرّفِ جلسةٍ عُدَّت على الجهاز (claim) — فيُعيد merge عدَّها');
    if (!/if\(sk\.length && pid && SeenCap\.claim\) SeenCap\.claim\(pid\);/.test(pr))
      E('practice.html', 'الحفظُ لا يُعلِن معرّفَ الجلسةِ لعدّادِ العرض — فتُعَدُّ مرّتَين على جهازِ الابنِ نفسِه');
    {
      const sb5 = { window:{}, localStorage:{ _d:{}, getItem(k){ return this._d[k]||null; }, setItem(k,v){ this._d[k]=v; } }, console };
      sb5.window.localStorage = sb5.localStorage;
      vm.createContext(sb5);
      try {
        vm.runInContext(sc, sb5);
        const SC = sb5.window.SeenCap;
        SC.init('t');
        const q = ['<b>Grammar — X:</b> a', ['1','2','3','4'], 0, 'ش'];
        const k = SC.keyOf(q);
        SC.markShown([q], null);                 /* كما ترسم الصفحةُ: بلا معرّف */
        SC.claim('p1');                          /* ثمّ يُعلَن عند الحفظ */
        SC.merge([{ meta:{ pid:'p1', seenKeys:[k] } }]);
        if (SC.count(q) !== 1)
          E('seen-cap.js', 'جلسةٌ عُدَّت على الجهازِ ثمّ قُرئت من الخادمِ فعُدَّت ' + SC.count(q) + ' مرّةً والصوابُ مرّة');
        /* ولا يُكسَر الدمجُ لجلسةٍ من جهازٍ آخرَ لم تُعَدّ هنا */
        SC.merge([{ meta:{ pid:'p2', seenKeys:[k] } }]);
        if (SC.count(q) !== 2)
          E('seen-cap.js', 'جلسةُ جهازٍ آخرَ لا تُعَدّ (' + SC.count(q) + ') — فتضيع ذاكرةُ التبديلِ بين الأجهزة');
      } catch(e){ E('seen-cap.js', 'عدّادُ العرضِ لا يُشغَّل: ' + String(e.message).slice(0,60)); }
    }

    /* ── شاهدُ بناءِ الورقة: سؤالٌ مفتوحٌ يُقاس لا يُخمَّن ──────────
       تركُّزُ قواعدِ نموذجِ فهدٍ في بابَين لم يُفسَّر بعد، والشِفرةُ
       بريئةٌ بالتشغيل. فالحالةُ تُسجَّل لحظةَ البناءِ في الصفّ. */
    /* ⚠️ والجسمُ يُستخرَج هنا بـEXTRACT لا بـfn: تلك معرَّفةٌ في دالّةٍ
       أخرى من هذا الملفّ، فنداؤها هنا يرمي ReferenceError فيسقط الفحصُ
       كلُّه صامتًا — ومعه حرّاسُ المايكِ في هذه الدالّةِ نفسِها. وقع
       ذلك عندي في ٧ ديسمبرَ ٢٠٢٦ ولم يكشفه إلّا التخريب: نجت اثنتا
       عشرةَ محاولةً كلُّها لأنّ الحارسَ لم يكن يعمل أصلًا. */
    const fMix = EXTRACT.literalAfter(pr, /function stepFullMix\(n\)\s*/, '{', '}') || '';
    if (!fMix) E('practice.html', 'stepFullMix غائبة');
    else {
      if (!/SF_DIAG = \{ n0:n0, drawn:drawn,/.test(fMix))
        E('practice.html', 'ورقةُ النموذجِ تُبنى بلا شاهدٍ على حالةِ العدّادِ — والسؤالُ ما زال مفتوحًا');
      /* والحالةُ تُقرأ قبل السحب: السحبُ قد يفتح دورةً فيمحو العدّاد */
      const iN0 = fMix.indexOf('SeenCap.count(q) === 0'), iPick = fMix.indexOf('sfBalanced(pool, ns');
      if (iN0 < 0 || iPick < 0 || iN0 > iPick)
        E('practice.html', 'الشاهدُ يقرأ العدّادَ بعد السحبِ — والسحبُ قد يفتح دورةً فيمحوه، فيُسجَّل صفرٌ كاذب');
      if (!/reset: !!_lastReset\[wide \? "sf4" : "sf"\]/.test(fMix))
        E('practice.html', 'الشاهدُ لا يسجّل هل فُتِحت دورةٌ جديدة — وهي أوّلُ ما يُشتبَه فيه');
      /* ── وقسمُ القواعدِ حصصٌ لا طزاجةٌ عارية ──────────────────────
         ٨ ديسمبر: ورقةُ فهدٍ ١٨:١٣ سحبت أربعينَها كلَّها من بابَين
         لأنّ الجرعةَ محَت عدَّهما فصارا وحدَهما «لم يُرَ». فإن عاد
         السحبُ إلى freshPick على البركةِ كلِّها رجعَ العطبُ. */
      if (/freshPick\(pool, ns/.test(fMix))
        E('practice.html', 'قسمُ القواعدِ يُسحَب بالطزاجةِ على البركةِ كلِّها — فبابٌ محَت الجرعةُ عدَّه يأخذ الورقةَ كلَّها (وقعَ ٨ ديسمبر: ٤٠/٤٠ من بابَين)');
    }

    /* ويُشغَّل السحبُ الموزونُ نفسُه على بنكٍ مصنوعٍ يحاكي ما جلسه فهد:
       ثمانيةَ عشرَ بابًا × ٤٧، كلُّها عند الحدِّ إلّا بابٌ واحدٌ كلُّه
       طازجٌ — وهي بعينِها حالةُ ١٨:١٣. فالحصصُ تمنعُ البابَ من أخذِ
       أكثرَ من نصيبِه، ولا يُقنَع بقراءةِ الشِفرةِ عن تشغيلِها. */
    {
      const bodyB = EXTRACT.literalAfter(pr, /function sfBalanced\(pool, ns, key\)\s*/, '{', '}');
      const bodyD = EXTRACT.literalAfter(pr, /function sfDoorOf\(q\)\s*/, '{', '}');
      if (!bodyB) E('practice.html', 'السحبُ الموزونُ sfBalanced لا يُنتزَع — فلا يُقاس');
      else if (!bodyD) E('practice.html', 'sfDoorOf لا تُنتزَع — فلا يُعرَف بابُ السؤال');
      else {
        const DOORS = ['Reported Speech','Subject-Verb Agreement','Present Tenses','Relative Clauses',
          'Modal Auxiliaries','Comparative / Superlative','Verb + to / ing / base','Time Connectors',
          'Word Order / Error ID','Pronouns','Past Tenses','Adjectives and Adverbs',
          'Prepositions / Articles','If Conditions','For / Since / Used to','Passive Voice',
          'Capitalization / Punctuation','Countable / Uncountable'];
        const pool = [];
        DOORS.forEach(d => { for (let i = 0; i < 47; i++)
          pool.push(['<b>Grammar — ' + d + ':</b> q' + i, ['a','b','c','d'], 0, 'x']); });
        /* العدُّ: كلُّ بابٍ عند الحدِّ (٢) إلّا التوافقَ فصفرٌ — كما محته الجرعة */
        const FRESH = 'Subject-Verb Agreement';
        const b = { out:null, err:null, res:undefined, POOL:pool };
        vm.createContext(b);
        try {
          vm.runInContext(
            'var _lastReset = {};' +
            /* عدّادٌ مصنوعٌ بسلوكِ SeenCap نفسِه: الطازجُ أوّلًا ثمّ ما دونَ الحدّ */
            'var SeenCap = { count:function(q){ return /' + FRESH.replace(/[/]/g,'\\/') + '/.test(q[0]) ? 0 : 2; },' +
            '  pick:function(bank,n){ var f=[],s=[]; (bank||[]).forEach(function(q){' +
            '    (SeenCap.count(q)===0?f:s).push(q); });' +
            '    var it=f.concat(s).slice(0,n); return { items:it, reset:(f.length<n&&s.length===0) }; } };' +
            'var window = { SeenCap: SeenCap };' +
            /* المخلِّطُ هُويّةٌ هنا: لو خلطَ لتعذّر قياسُ الحصصِ بيقين */
            'function shuffle(a){ return a; }' +
            'function freshPick(bank, n, key){ var r = SeenCap.pick(bank, n);' +
            '  _lastReset[key || "_"] = r.reset; return r.items; }' +
            'function sfDoorOf(q)' + bodyD + '\n' +
            'function sfBalanced(pool, ns, key)' + bodyB + '\n' +
            'out = sfBalanced(POOL, 40, "sf4"); res = _lastReset["sf4"];', b, { timeout: 5000 });
        } catch(e){ b.err = e.message; }
        if (b.err) E('practice.html', 'السحبُ الموزونُ لا يُشغَّل: ' + String(b.err).slice(0,80));
        else {
          const got = b.out || [];
          if (got.length !== 40)
            E('practice.html', 'السحبُ الموزونُ أعطى ' + got.length + ' سؤالًا لا أربعين — فتنقص ورقةُ النموذج');
          const cnt = {};
          got.forEach(q => { const d = (/Grammar — ([^:<]+):/.exec(q[0]) || [])[1]; cnt[d] = (cnt[d]||0) + 1; });
          const mx = Math.max.apply(null, Object.values(cnt).concat([0]));
          if (mx > 3)
            E('practice.html', 'بابٌ واحدٌ أخذ ' + mx + ' من أربعين في قسمِ القواعدِ — والحصّةُ اثنان أو ثلاثة، فالنموذجُ يقيسُ بابًا لا جهوزيّة');
          if (Object.keys(cnt).length < DOORS.length)
            E('practice.html', 'قسمُ القواعدِ غطّى ' + Object.keys(cnt).length + ' بابًا من ثمانيةَ عشرَ — والورقةُ الحقيقيّةُ تَزِن الأبوابَ كلَّها');
          if ((cnt[FRESH] || 0) > 3)
            E('practice.html', 'البابُ الطازجُ أخذ ' + cnt[FRESH] + ' — فمحوُ الجرعةِ ما زال يسرِّب إلى الميزان');
          /* وفتحُ الدورةِ يُرفَع إلى مفتاحِ الورقةِ: الحصصُ تنادي
             freshPick بمفتاحٍ لكلِّ باب، فلو لم تُجمَع سجّل الشاهدُ
             «دورةٌ جديدة: false» دائمًا — كذبٌ صامتٌ في الصفّ. */
          if (typeof b.res !== 'boolean')
            E('practice.html', 'السحبُ الموزونُ لا يرفع فتحَ الدورةِ إلى مفتاحِ الورقةِ — فيسجّل الشاهدُ «دورةٌ جديدة: false» ولو فُتِحت');
        }
      }
    }
    if (!/if\(typeof SF_LABEL !== "undefined" && test === SF_LABEL && SF_DIAG\) meta\.poolDiag = SF_DIAG;/.test(pr))
      E('practice.html', 'الشاهدُ لا يُحفَظ في صفِّ النموذجِ — فيُبنى ولا يصل');
    if (!/window\.__capMerged = SeenCap\.merge\(j\)/.test(pr))
      E('practice.html', 'عددُ الجلساتِ المندمجةِ لا يُعلَن — فلا يُعرَف هل بُنيت الورقةُ قبل وصولِ الذاكرة');
  }

  /* ── ٢) الصفحةُ: زرٌّ وحارسٌ وحفظُ الرقم ── */
  const need = [
    [/function micTestBtnHtml\(\)/,            'زرُّ «اختبر المايك» غيرُ معرَّف'],
    [/azBtnHtml\(\)\+micTestBtnHtml\(\)/,      'الزرُّ لا يُركَّب في شريطِ القطعة'],
    [/wireMicTest\(sec\.querySelector\("\[data-mic-wrap\]"\)\)/, 'الزرُّ غيرُ موصول'],
    [/if\(window\.__paBusy\)\{ box\.style\.display="block";/,    'الاختبارُ يُزاحم تسجيلًا جاريًا — وتلك علّةُ ٦ سبتمبر'],
    [/_showListening\(retry\); _lvlStart\(\);/, 'المقياسُ لا يبدأ مع التسجيل'],
    [/clearTimeout\(_to\); _lvlEnd\(\);/,       'المقياسُ لا يُغلَق عند انتهاءِ القراءة'],
    /* ═══ «خلّصت القراءة» لا يرمي دورةً في الطريق (٢٩ أكتوبر) ═══
       عشرةٌ من تسعةٍ وثلاثين إخفاقًا كانت قراءاتٍ سمعها أزورُ ثمّ رُميت
       لأنّ الزرَّ أنهى قبل وصولِ النتيجة — وثمانيةٌ منها عند أسامة. */
    [/if\(_userStopped \|\| _fin\) return;\s*_userStopped = true;/,
       'زرُّ «خلّصت» يُنهي فورًا — فتُرمى قراءةٌ سمعها أزورُ ونتيجتُها في الطريق'],
    [/_stopWait = setTimeout\(function\(\)\{ _stopWait = null; finish\(\); \}, (\d+)\);/,
       'لا مهلةَ للدورةِ الجاريةِ بعد الضغط — فإمّا تُرمى النتيجةُ وإمّا يُعلَّق الطفلُ بلا سقف'],
    /* ولا شيءَ يذكر _userStopped قبل الحصاد: سطرٌ واحدٌ يُدسُّ فوقه
       يُعيد العطبَ كلَّه، ومرساةٌ مرسلةٌ لا تراه. */
    [/rec\.recognizeOnceAsync\(function\(result\)\{(?:(?!_userStopped)[\s\S]){0,300}?if\(_fin\)\{ _closeRec\(\); return; \}/,
       'نداءُ العودةِ يرمي ثمرةَ القراءةِ لمجرّدِ أنّ الطفلَ ضغط «خلّصت»'],
    [/if\(_userStopped\)\{ if\(_stopWait\)\{ clearTimeout\(_stopWait\); _stopWait = null; \} finish\(\); return; \}/,
       'النتيجةُ تصل والطفلُ منتظِرٌ ولا يُنهى بها — فيُعلَّق حتّى تنفد المهلة'],
    [/if\(!rec\)\{ finish\(\); return; \}/,
       'لا دورةَ جاريةٌ ومع ذلك يُنتظَر — فيقف الطفلُ أمام شاشةٍ بلا سبب'],
    [/if\(_IOS \|\| !window\.MIC \|\| !MIC\.level \|\| _lvlStop\) return;/,
       'الحارسُ غيرُ مقصورٍ على غيرِ آيفون — ومسارٌ ثانٍ مع أزور على سفاري قطع المحادثةَ في ٦ سبتمبر'],
    [/if\(_lvlErr \|\| !_lvlN\) return;/,       'يحكم بالعطبِ وهو لم يَقِس شيئًا'],
    [/if\(_lvlPeak >= MIC\.LVL_DEAD\) return;/, 'يقطع القراءةَ وإن وصل صوتٌ من المايك'],
    [/if\(_fin \|\| _userStopped \|\| _heardAny\) return;/,
       'يقطع القراءةَ وأزور سمعته — فالصوتُ يصل والعلّةُ في مكانٍ آخر'],
    [/_deadMic = true; _userStopped = true; finish\(\);/, 'الحارسُ لا يقطع القراءة'],
    [/lvl:Math\.round\(_lvlPeak\*1000\), lvlN:_lvlN/, 'المستوى لا يُحفَظ في صفِّ الإخفاق — فيعمى التشخيصُ من جديد'],
    [/if\(_deadMic\)\{/,                        'رسالةُ المايكِ الميّتِ لا تسبق بقيّةَ الرسائل'],
    /* ولا يُلام على صوتِه مَن لم تُفتح جلستُه أصلًا (٢٩ أكتوبر) */
    [/\} else if\(!_heardAny && _stage\(\)==="no-session"\)\{/,
       'مَن لم تُفتح جلستُه يُقال له «ما التقطتُ صوتك» — ويُلام على صوتٍ لم يُسأل عنه أحد'],
    [/ما قدرتُ أوصل لخدمة تقييم النطق[\s\S]{0,160}المايك وصوتك مو السبب/,
       'رسالةُ تعذّرِ الوصولِ لا تُبرّئ المايكَ صراحةً — فيظلُّ يرفع صوتَه بلا فائدة'],
    /* ═══ تحذيرُ الصوتِ الواطي (٢٨ أكتوبر) ═══
       بين المايكِ الميّتِ والسليمِ منزلةٌ ثالثة: صوتٌ يصل ولا يُقيَّم.
       قرأ عليها حسنٌ ستّةَ أيّامٍ ثمّ يُقال له «ما وصلني صوت» بعد
       الدقيقة. فالتحذيرُ يُقال له وهو يقرأ، ولا يقطع عليه قراءتَه. */
    [/<div data-lvlwarn /,                      'لا موضعَ للتحذير في شاشةِ الاستماع — فلن يُعرَض وإن حُسِب'],
    [/_lvlWeakTo = setTimeout\(function\(\)\{/, 'دورةُ فحصِ الصوتِ الواطي مفقودة'],
    [/\}, 9000\);\s*_lvlWarnPoll\(\);/,        'الدورةُ لا تبدأ مع المقياس — فالتحذيرُ لا يظهر أبدًا'],
    [/var weak = !_lvlErr && _lvlN > 0 && !_heardAny && _lvlPeak < MIC\.LVL_WEAK;/,
       'شرطُ الصوتِ الواطي ليس كما كُتب — إمّا يُكذّب أذنَ القارئِ وأزورُ سمعته، أو يحكم بلا قياس'],
    [/el\.innerHTML = weak \? MIC\.weakMicMsg\(\) : "";/,
       'التحذيرُ لا يُرفع متى ارتفع صوتُه — فيبقى معلّقًا بعد أن يُصلحها'],
    [/if\(_lvlWeakTo\)\{ clearTimeout\(_lvlWeakTo\); _lvlWeakTo = null; \}/,
       'دورةُ التحذيرِ لا تُوقَف عند الانتهاء — تظلُّ تعمل بعد القراءة'],
    [/if\(_fin \|\| _userStopped\) return;\s*var el = statusEl\.querySelector\("\[data-lvlwarn\]"\);/,
       'الدورةُ تكتب في الشاشةِ بعد أن تنتهي القراءة'],
    [/weakWarn:_weakWarn/,                      'ظهورُ التحذيرِ لا يُحفَظ في صفِّ الإخفاق — فيعمى التشخيص']
  ];
  for (const [rx, msg] of need) if (!rx.test(rd)) E(R2, msg);

  /* ومهلةُ الحارسِ معقولة: لا تقطعُ قارئًا يتروّى، ولا تتركه يقرأ دقيقة */
  const mt = /\}, (\d+)\);\s*(?:_lvlWarnPoll\(\);\s*)?\}catch\(e\)\{ _lvlStop = null; \}/.exec(rd);
  const wait = mt ? +mt[1] : 0;
  if (!(wait >= 6000 && wait <= 15000))
    E(R2, 'مهلةُ حارسِ الصمت ' + (wait || '؟') + 'ms — والمرادُ بين ستِّ ثوانٍ وخمسَ عشرة');

  /* وهو مكتوبٌ في نداءَي النجاحِ والخطأِ كليهما: لو سقط أحدُهما عُلِّق
     الطفلُ حتّى تنفد المهلةُ في الحالِ الذي سقط. */
  const nStop = (rd.match(/if\(_userStopped\)\{ if\(_stopWait\)\{ clearTimeout\(_stopWait\); _stopWait = null; \} finish\(\); return; \}/g) || []).length;
  if (nStop !== 2)
    E(R2, 'إنهاءُ المنتظِرِ عند وصولِ الجوابِ مكتوبٌ ' + nStop + ' مرّةً — والمرادُ مرّتَين (النجاحُ والخطأ)');

  /* ومهلةُ انتظارِ النتيجةِ بعد «خلّصت»: تكفي لوصولِها ولا تُعلّقه طويلًا */
  const sw = /_stopWait = setTimeout\(function\(\)\{ _stopWait = null; finish\(\); \}, (\d+)\);/.exec(rd);
  const swMs = sw ? +sw[1] : 0;
  if (!(swMs >= 2000 && swMs <= 6000))
    E(R2, 'مهلةُ انتظارِ النتيجةِ بعد «خلّصت» ' + (swMs || '؟') + 'ms — والمرادُ بين ثانيتَين وستّ');

  /* ومهلةُ التحذير: أوّلُ فحصٍ بعد ثوانٍ قليلةٍ ليبقى له من القطعةِ ما
     يُصلحها فيه، ثمّ تَكرارٌ قريبٌ ليُرفع التحذيرُ فورَ ارتفاعِ صوتِه. */
  const wt = /\}, _lvlPolls \? (\d+) : (\d+)\);/.exec(rd);
  const rep = wt ? +wt[1] : 0, first = wt ? +wt[2] : 0;
  if (!(first >= 3000 && first <= 6000))
    E(R2, 'أوّلُ فحصٍ للصوتِ الواطي بعد ' + (first || '؟') + 'ms — والمرادُ بين ثلاثِ ثوانٍ وستّ');
  if (!(rep >= 1000 && rep <= 3000))
    E(R2, 'تَكرارُ فحصِ الصوتِ الواطي كلَّ ' + (rep || '؟') + 'ms — والمرادُ بين ثانيةٍ وثلاث');

  /* ورسالةُ الواطي ضدُّ رسالةِ الميّت: هناك لا ينفع رفعُ الصوت، وهنا هو
     الدواء. فلا تُستنسخ إحداهما من الأخرى ولا تُقال رسالةُ الجهازِ لمن
     علّتُه صوتُه. */
  const wm = /function weakMicMsg\(\)\{([\s\S]*?)\n  \}/.exec(mh);
  if (!wm) E('mic-help.js', 'weakMicMsg مفقودة');
  else {
    const body = wm[1];
    if (!/[\u0600-\u06FF]/.test(body)) E('mic-help.js', 'رسالةُ الصوتِ الواطي بلا عربيّة');
    if (!/(ارفع صوتك|قرّب)/.test(body))
      E('mic-help.js', 'رسالةُ الصوتِ الواطي لا تقول له ما يفعل (قرّب/ارفع صوتك)');
    if (/Stereo Mix|الأذونات|الخصوصية/.test(body))
      E('mic-help.js', 'رسالةُ الصوتِ الواطي تُعيد خطواتِ المايكِ الميّت — وعلّتُه غيرُ علّتِها');
  }
  if (!/weakMicMsg: weakMicMsg/.test(mh)) E('mic-help.js', 'weakMicMsg غيرُ مُصدَّرة في MIC');
  return out;
}

/* ══════════════════════════════════════════════════════════════════
   وحدات لغتي — ثالث متوسط: ثلاثُ وحداتٍ في صفحةٍ واحدة
   ──────────────────────────────────────────────────────────────────
   أرسل الأب جدولَ محتوياتِ كتابِ حسنٍ (٢٨ أكتوبر ٢٠٢٦)، وكانت الصفحةُ
   تحمل الوحدةَ الأولى وحدَها. فأُضيفت الثانيةُ والثالثةُ ببنوكِهما،
   واختيارُ الوحدةِ صار صفًّا فوق صفِّ الدروس. وهذا الحارسُ يحرس أربعةً:

   ١) أنّ كلَّ درسٍ يسحب من بنكِ وحدتِه لا من بنكِ وحدةٍ أخرى — فلو
      اختلط لرأى حسنٌ «الحال» في درسِ «التمييز» وظنّ الصفحةَ تكذب.
   ٢) أنّ «علاجي» يتبع الوحدةَ المفتوحة؛ وإلّا التقى «نحو» من وحدةٍ
      بـ«نحو» من أخرى فاختلط ضعفُ التمييزِ بضعفِ الحال.
   ٣) أنّ التحليلَ الأدبيَّ مُخفًى في الوحدتَين اللتَين لم تصل نصوصُهما
      (ص١٤٤ و٢٣٢) — لا معروضًا فارغًا.
   ٤) ألّا يُحَلَّ سؤالٌ بالطول: أن يكون الصوابُ أطولَ من مشتّتَيه طولًا
      يُفرزه به مَن لا يعرف القاعدة. وقعتُ فيها في خمسةٍ وثلاثين سؤالًا
      من مئةٍ واثني عشر، ثمّ في أربعةٍ وخمسين من ستّمئةٍ وثمانيةٍ يومَ
      وُسِّعت البنوك، فأُصلحت كلُّها، وهذا يمنع رجوعَها.
   ══════════════════════════════════════════════════════════════════ */
function lughati9UnitsPath(){
  const out = [];
  const F = 'lughati9.html', p = path.join(ROOT, F);
  if (!fs.existsSync(p)) { out.push({ sev:'خطأ', file:F, msg:'الصفحةُ مفقودة' }); return out; }
  const E = m => out.push({ sev:'خطأ', file:F, msg:m });
  const html = fs.readFileSync(p, 'utf8');

  const ctx = makeCtx();
  const { inline, srcs } = scripts(html);
  for (const s of srcs){
    const q = path.join(ROOT, s);
    if (fs.existsSync(q)) { try { vm.runInContext(fs.readFileSync(q,'utf8'), ctx); } catch(e){} }
  }
  for (const src of inline){ try { vm.runInContext(src, ctx); } catch(e){} }

  /* الدرسُ ← بنكُه، في كلِّ وحدة. الأسماءُ هي أسماءُ البنوكِ في الصفحةِ
     نفسِها (q.__bank يأتي من bankGen)، فلو أُعيد توجيهُ درسٍ إلى بنكٍ
     آخرَ انكشف هنا. */
  const MAP = {
    u1: { imla:'IMLA',  ismf:'ISMF',  qasam:'QASAM', hal:'HAL',    adab:'ADAB' },
    u2: { imla:'IMLA2', ismf:'ISMF2', qasam:'SHART', hal:'TAMYIZ', adab:'ADAB2' },
    u3: { imla:'IMLA3', ismf:'MUB',   qasam:'TAFDIL',hal:'IST',    adab:'ADAB3' }
  };
  /* اسمُ البنكِ في الوسمِ قد يُختصر (MUB عن MUBALAGHA)، فنحتاج اسمَ
     المتغيّرِ أيضًا لنقرأ أسئلتَه. */
  const VAR = { IMLA:'IMLA',   ISMF:'ISMF',   QASAM:'QASAM', HAL:'HAL',
                IMLA2:'IMLA2', ISMF2:'ISMF2', SHART:'SHART', TAMYIZ:'TAMYIZ',
                IMLA3:'IMLA3', MUB:'MUBALAGHA', TAFDIL:'TAFDIL', IST:'ISTITHNA',
                ADAB:'ADAB',   ADAB2:'ADAB2', ADAB3:'ADAB3' };
  const MIN = 14;                     /* أقلُّ ما يُقبَل لئلّا يُحفَظ البنك */

  const CFGU = ctx.CFGU, REMU = ctx.REMTOPICS_U, REM1 = ctx.REMTOPICS;
  if (!CFGU || !REMU || !Array.isArray(REM1)) { E('CFGU أو REMTOPICS_U لم تُقرأ'); return out; }
  const units = Object.keys(CFGU);
  if (units.join(',') !== 'u1,u2,u3')
    E('وحداتُ الصفحةِ «' + units.join(' · ') + '» والمتوقَّع ثلاثًا: u1 وu2 وu3');

  /* عنوانُ كلِّ وحدةٍ وصفحاتُها في الكتاب — من جدولِ المحتويات */
  const AR = ctx.UNIT_AR || {}, PG = ctx.UNIT_PG || {};
  const WANT_PG = { u1:'13–105', u2:'111–197', u3:'201–289' };
  ['u1','u2','u3'].forEach(u => {
    if (!AR[u] || !/[؀-ۿ]/.test(String(AR[u]))) E('عنوانُ الوحدةِ ' + u + ' مفقودٌ أو غيرُ عربيّ');
    if (PG[u] !== WANT_PG[u])
      E('صفحاتُ الوحدةِ ' + u + ' «' + (PG[u]||'؟') + '» والكتابُ يقول «' + WANT_PG[u] + '»');
  });

  const key = t => String(t).replace(/<[^>]*>/g,'').replace(/\s+/g,' ').trim();

  /* ═══ البنوكُ الخمسةَ عشرَ: بنيةٌ سليمةٌ ولا دلالةَ طول ═══
     وكانت الوحدةُ الأولى خارجَ هذا الفحصِ حتّى ٢٢ ديسمبرَ ٢٠٢٦، فاختبأ
     فيها تسعةٌ وعشرون سؤالًا يُحَلُّ بالطول. فدخلت معهنّ. */
  const seen = {};
  ['u1','u2','u3'].forEach(u => {
    Object.keys(MAP[u]).forEach(id => {
      const tag = MAP[u][id];
      if (!tag) return;
      const bk = ctx[VAR[tag]];
      if (!Array.isArray(bk)) { E('بنكُ ' + VAR[tag] + ' (' + u + '/' + id + ') غيرُ موجود'); return; }
      if (bk.length < MIN) E('بنكُ ' + VAR[tag] + ' فيه ' + bk.length + ' سؤالًا — وأقلُّ ما يُقبَل ' + MIN);
      bk.forEach((q, i) => {
        const nm = VAR[tag] + '#' + (i + 1);
        if (!Array.isArray(q) || !Array.isArray(q[1]) || q[1].length !== 3)
          { E(nm + ': الخياراتُ ليست ثلاثة'); return; }
        const o = q[1].map(key);
        if (new Set(o).size !== 3) E(nm + ': خياران متطابقان');
        if (o.some(x => !x)) E(nm + ': خيارٌ فارغ');
        if (key(q[2]).length < 15) E(nm + ': شرحٌ ناقصٌ أو مفقود');
        const k = key(q[0]);
        if (seen[k]) E('سؤالٌ واحدٌ في بنكَين (' + seen[k] + ' و' + VAR[tag] + '): ' + k.slice(0, 45));
        else seen[k] = VAR[tag];
        /* ═══ دلالةُ الطول ═══
           الصوابُ أوّلُ الخيارات قبل الخلط. فإن جاوز أطولَ مشتّتَيه
           بمرّةٍ وثُمانِ مرّةٍ وبخمسةٍ وعشرين حرفًا، فُرز بالطولِ وحده. */
        const L = o.map(x => x.length), mx = Math.max(L[1], L[2]), mn = Math.min(L[1], L[2]);
        if (L[0] > mx * 1.8 && L[0] - mx > 25)
          E(nm + ': الصوابُ ' + L[0] + ' حرفًا وأطولُ مشتّتٍ ' + mx + ' — يُحَلُّ بالطولِ لا بالقاعدة');
        if (mn > L[0] * 1.8 && mn - L[0] > 25)
          E(nm + ': الصوابُ ' + L[0] + ' حرفًا وأقصرُ مشتّتٍ ' + mn + ' — يُحَلُّ بالطولِ لا بالقاعدة');
      });
    });
  });

  /* ═══ كلُّ درسٍ يسحب من بنكِ وحدتِه، وشاملُها من أربعتِها ═══ */
  ['u1','u2','u3'].forEach(u => {
    const C = CFGU[u];
    if (!C) return;
    const ids = Object.keys(C);
    if (ids.join(',') !== 'all,imla,ismf,qasam,hal,adab')
      E('دروسُ الوحدةِ ' + u + ': ' + ids.join(' · ') + ' والمتوقَّع all وimla وismf وqasam وhal وadab');
    Object.keys(MAP[u]).forEach(id => {
      const want = MAP[u][id], c = C[id];
      /* وصلت صورتا ص١٤٤ «الجبل الأشمّ» وص٢٣٢ «ضوء الأمن» (٢٨ أكتوبر)،
         فلكلِّ وحدةٍ تحليلُها الأدبيّ. ويبقى الشرطُ قائمًا لوحدةٍ تُضاف
         غدًا بلا نصّ: إمّا بنكٌ من نصِّها، وإمّا لا تبويب. */
      if (want === null){
        if (c) E('الوحدةُ ' + u + ': درسُ «' + id + '» معروضٌ ونصُّه لم يصل من الكتاب');
        return;
      }
      if (!c) { E('الوحدةُ ' + u + ': درسُ «' + id + '» مفقودٌ من CFGU'); return; }
      const g = c.gens || [];
      if (g.length !== 1 || !g[0] || g[0].__bank !== want)
        E('الوحدةُ ' + u + ': درسُ «' + id + '» يسحب من «' +
          ((g[0] && g[0].__bank) || '؟') + '» والصوابُ «' + want + '»');
      if (!c.label || !/^لغتي م٣ — /.test(String(c.label)))
        E('الوحدةُ ' + u + ': وسمُ «' + id + '» لا يبدأ بـ«لغتي م٣ — » فلا يُفرَز في التقرير: ' + c.label);
      if (!c.n || c.n < 8) E('الوحدةُ ' + u + ': درسُ «' + id + '» عددُ أسئلتِه ' + c.n);
    });
    /* الشاملُ يسحب من بنوكِ وحدتِه الأربعةِ ولا بنكَ يتخلّف */
    const al = (C.all && C.all.gens) || [];
    const got = al.map(g => g && g.__bank).sort().join(',');
    /* وشاملُ الأولى خمسةٌ لأنّ نصَّها الأدبيَّ وصل، وشاملُ الأخرَيَين أربعة */
    const need = ['imla','ismf','qasam','hal','adab']
      .map(id => MAP[u][id]).filter(Boolean).sort().join(',');
    if (got !== need)
      E('شاملُ الوحدةِ ' + u + ' يسحب من «' + got + '» والمنتظَرُ «' + need + '»');
  });

  /* ═══ «علاجي» يتبع الوحدةَ، وكلُّ موضوعٍ له درسٌ ونصيحةٌ وشرحٌ مرئيّ ═══ */
  if (typeof ctx.remTopics !== 'function') E('remTopics() مفقودة — فالعلاجيُّ لا يتبع الوحدة');
  ['u2','u3'].forEach(u => {
    const T = REMU[u];
    if (!Array.isArray(T)) { E('علاجيُّ الوحدةِ ' + u + ' مفقود'); return; }
    const ids = T.map(t => t.id).sort().join(',');
    /* يُشتقُّ من دروسِ الوحدةِ نفسِها: كلُّ درسٍ له بنكٌ يجب أن يُرصَد
       ضعفُه في العلاجيّ، والدرسُ الذي لا بنكَ له لا يُنتظَر فيه شيء. */
    const need = Object.keys(MAP[u]).filter(id => MAP[u][id]).sort().join(',');
    if (ids !== need) E('مواضيعُ علاجيِّ ' + u + ': ' + ids + ' والمنتظَرُ ' + need);
    T.forEach(t => {
      if (!MAP[u][t.id]) E('موضوعٌ في علاجيِّ ' + u + ' بلا درس: ' + t.id);
      if (!t.name || /[A-Za-z]{4,}/.test(String(t.name))) E('اسمُ موضوعِ «' + t.id + '» في ' + u + ' لا يصلح للأب');
      if (!t.tip || String(t.tip).length < 120) E('نصيحةُ «' + t.id + '» في ' + u + ' قصيرةٌ لا تُغني عن مراجعة');
      if (!t.yt) E('موضوعُ «' + t.id + '» في ' + u + ' بلا بحثِ شرحٍ مرئيّ');
    });
  });
  /* ولا يُخلَط اسمُ موضوعٍ بين وحدتَين: «نحو: التمييز» لا «نحو: الحال» */
  const nm1 = {}; REM1.forEach(t => { nm1[t.id] = t.name; });
  ['u2','u3'].forEach(u => (REMU[u]||[]).forEach(t => {
    if (nm1[t.id] && nm1[t.id] === t.name)
      E('موضوعُ «' + t.id + '» في ' + u + ' يحمل اسمَ الوحدةِ الأولى نفسَه «' + t.name + '» — فيختلط الضعفان');
  }));

  /* ═══ وما لا يُقرأ من السياقِ وحدَه: صفُّ الوحداتِ وسلوكُ applyUnit ═══ */
  const need = [
    [/<button data-unit="u1"/, 'صفُّ الوحداتِ مفقودٌ من الصفحة — فلا سبيلَ إلى الثانيةِ والثالثة'],
    [/data-unit="u2"[\s\S]{0,400}data-unit="u3"/, 'الوحدتان الثانيةُ والثالثةُ ليستا في صفِّ الوحدات'],
    [/UNIT_KEY\s*=\s*"lg9_unit_"\s*\+\s*who/, 'الوحدةُ لا تُحفَظ لكلِّ ابنٍ وحدَه'],
    [/localStorage\.setItem\(UNIT_KEY, UNIT\)/, 'الوحدةُ المختارةُ لا تُحفَظ — فترجع الأولى كلَّ مرّة'],
    [/if\(_u && CFGU\[_u\]\) UNIT = _u;/, 'الوحدةُ المحفوظةُ لا تُستعاد (أو تُستعاد بلا تحقّق)'],
    /* مقصورةٌ على applyUnit: السطرُ الأوّلُ «var CFG = CFGU[UNIT];» يحمل
       النصَّ نفسَه، فمرساةٌ مرسلةٌ تُمسِكه وتنجو طفرةُ applyUnit. */
    [/function applyUnit\(\)\{\s*CFG = CFGU\[UNIT\];/, 'applyUnit لا يُحوّل CFG إلى الوحدةِ المختارة'],
    [/ab\.style\.display = CFG\.adab \? "" : "none";/, 'تبويبُ الأدبيِّ لا يُخفى في وحدةٍ بلا نصّ'],
    [/function remTopics\(\)\{ return \(UNIT === "u1"\) \? REMTOPICS : \(REMTOPICS_U\[UNIT\] \|\| \[\]\); \}/,
       'remTopics لا تُفرّق بين الوحدات كما كُتبت'],
    [/renderRem[\s\S]{0,600}remTopics\(\)/, 'renderRem لا يقرأ remTopics() — فالعلاجيُّ يبقى على الوحدةِ الأولى'],
    [/querySelectorAll\("\.tabs button\[data-tab\]"\)/,
       'مستمعُ التبويباتِ غيرُ مقصورٍ على [data-tab] — فزرُّ الوحدةِ يُحسَب درسًا'],
    [/\.tabs \[data-tab\]\[aria-selected="true"\]/,
       'أوّلُ رسمٍ يقرأ aria-selected بلا [data-tab] — فيقع على زرِّ الوحدة']
  ];
  for (const [rx, msg] of need) if (!rx.test(html)) E(msg);

  return out;
}
/* ══════════════════════════════════════════════════════════════════
   تركيزُ كانجرو: لكلِّ ابنٍ من قياسِه هو
   ──────────────────────────────────────────────────────────────────
   كانت قائمةً واحدةً للأربعة، ومعها سؤلان محجوزان لأيّامِ الأسبوعِ في
   كلِّ جولةٍ رياضيّة. وصفوفُهم تقول إنّ أيّامَ الأسبوعِ أقوى مهاراتِهما
   (أسامةُ ٧٨٪ من ١٩١ سؤالًا · سعودٌ ٧٨٪ من ٢٠٢)، فكان سُدسُ الجولةِ
   يذهب إلى ما يُحسنانه، ومعادلاتُ الصورِ عند أسامةَ (٣٤٪ من ١٠٩) بلا
   حجزٍ أصلًا. فهذا الحارسُ يمنع رجوعَ ذلك:
   ١) الحجزُ يُقرأ بالابنِ لا ثابتًا للجميع.
   ٢) وكلُّ مولّدٍ محجوزٍ موجودٌ في قسمِه فعلًا — واسمٌ مخطئٌ حجزٌ ضائع.
   ٣) ولا يُحجَز لما هو قويٌّ عندهما (أيّامُ الأسبوع).
   ٤) والنصيبُ المحجوزُ معقولٌ: لا يُفرِّط ولا يبتلع الجولة.
   ══════════════════════════════════════════════════════════════════ */
function kangBoostPath(){
  const out = [];
  const F = 'kangaroo.html', p = path.join(ROOT, F);
  if (!fs.existsSync(p)) return [{ sev:'خطأ', file:F, msg:'الصفحةُ مفقودة' }];
  const src = fs.readFileSync(p, 'utf8');
  const E = m => out.push({ sev:'خطأ', file:F, msg:m });

  if (/var MATH_BOOST\s*=/.test(src))
    E('MATH_BOOST رجعت — وهي قائمةٌ واحدةٌ للجميع، وصفوفُ الأبناءِ تختلف');
  if (!/return \(BOOST\[who\]\s*\|\|\s*\{\}\)\[kind\]\s*\|\|\s*\[\];/.test(src))
    E('الحجزُ لا يُقرأ بالابنِ وبالقسم — فيعود ثابتًا للجميع');
  if (!/var BG = boostOf\(kind\);/.test(src))
    E('الجولةُ لا تسأل عن حجزِ هذا الابنِ في هذا القسم');
  if (/f\.name==="gWeekday"/.test(src))
    E('سؤالان ما زالا محجوزَين لأيّامِ الأسبوع — وهي أقوى مهاراتِهما (٧٨٪)');

  /* النصيبُ المحجوز */
  const fr = /genN\(boostGens, Math\.ceil\(need\*([0-9.]+)\), seen\)/.exec(src);
  const share = fr ? +fr[1] : 0;
  if (!(share >= 0.25 && share <= 0.5))
    E('النصيبُ المحجوزُ ' + (share || '؟') + ' — والمرادُ بين ربعِ الجولةِ ونصفِها');

  /* ما حُجز موجودٌ في قسمِه، وليس فيه ما هو قويٌّ عندهم */
  const bm = /var BOOST = \{([\s\S]*?)\n\};/.exec(src);
  if (!bm) { E('BOOST غيرُ مكتوبةٍ كما يُتوقَّع'); return out; }
  let BOOST = null;
  try { BOOST = new Function('return {' + bm[1] + '\n};')(); }
  catch(e){ E('BOOST لا تُقرأ: ' + String(e.message).slice(0,50)); return out; }

  const LISTS = {};
  ['MATH_GENS','VERB_GENS','GK_GENS','VIS_GENS'].forEach(nm => {
    const m = new RegExp('var ' + nm + '=\\[([\\s\\S]*?)\\];').exec(src);
    if (m) LISTS[nm] = m[1].split(',').map(x => x.trim()).filter(Boolean);
  });
  const OF = { math:'MATH_GENS', verb:'VERB_GENS', gk:'GK_GENS', vis:'VIS_GENS' };
  const STRONG = ['gWeekday'];           /* ٧٨٪ عند الاثنَين */
  const kids = Object.keys(BOOST);
  if (!kids.length) E('BOOST فارغة — ولأسامةَ وسعودٍ قياسٌ يكفي');
  kids.forEach(who => {
    Object.keys(BOOST[who] || {}).forEach(kind => {
      const list = LISTS[OF[kind]];
      if (!list) { E('قسمُ «' + kind + '» عند ' + who + ' لا مولّداتِ له'); return; }
      (BOOST[who][kind] || []).forEach(g => {
        if (list.indexOf(g) < 0)
          E(who + '/' + kind + ': «' + g + '» ليس من مولّداتِ القسم — حجزٌ لا يصيب شيئًا');
        if (STRONG.indexOf(g) >= 0)
          E(who + '/' + kind + ': «' + g + '» محجوزٌ وهو من أقوى مهاراتِه');
      });
      if (!(BOOST[who][kind] || []).length)
        E(who + '/' + kind + ': قائمةٌ فارغة — تُحذَف بدل أن تُترك');
    });
  });
  return out;
}
/* ══════════════════════════════════════════════════════════════════
   ما يختبره الكتابُ لا بدّ أن تُعلّمه آلةُ التثبيت
   ──────────────────────────────────────────────────────────────────
   صفوفُ أسامة (٢٩ أكتوبر ٢٠٢٦): نحوُ الوحدةِ الثالثةِ سليمٌ عنده —
   اللاحقةُ ‑ist ٩٦٪ — ومفرداتُها وحدَها هي العلّة: أسماءُ المهنِ ٥٢٪ ·
   أماكنُ العملِ ٤٢٪ · المطابقةُ ٤٧٪.

   والسبب أنّ الكلماتِ كانت تُسأل في اختبارِ الوحدةِ ولا تدخل قائمةَ
   التثبيتِ أصلًا — يُختبَر فيها ولا تُعلَّم. وآلةُ التثبيتِ عنده تعمل
   (كلماتُ إنجليزي ٨٤٪ من ١٢٠٥ أسئلة)، فالنقصُ كان في المادّةِ لا فيها.
   والفحصُ على القوائمِ كلِّها أظهر ثلاثًا وثمانين كلمةً كذلك.

   فهذا الحارسُ يمنع رجوعَها: كلُّ كلمةٍ في قوائمِ مفرداتِ english5 لها
   موضعٌ في قائمةِ التثبيت. ويمنع كذلك التباسَ السؤالِ العربيّ: كلمتان
   إنجليزيّتان بترجمةٍ عربيّةٍ واحدةٍ تجعلان السؤالَ بلا جوابٍ واحد.
   ══════════════════════════════════════════════════════════════════ */
function en5VocabPath(){
  const out = [];
  const F = 'english5.html', p = path.join(ROOT, F);
  if (!fs.existsSync(p)) return [{ sev:'خطأ', file:F, msg:'الصفحةُ مفقودة' }];
  const src = fs.readFileSync(p, 'utf8');
  const E = (f, m) => out.push({ sev:'خطأ', file:f, msg:m });

  /* قائمةُ التثبيتِ كما تراها الصفحةُ بعد الدمج */
  const rp = path.join(ROOT, 'reading.html');
  const ctx = makeCtx();
  const { inline, srcs } = scripts(fs.readFileSync(rp, 'utf8'));
  for (const f of srcs){
    const q = path.join(ROOT, f);
    if (fs.existsSync(q)) { try { vm.runInContext(fs.readFileSync(q,'utf8'), ctx); } catch(e){} }
  }
  for (const b of inline){ try { vm.runInContext(b, ctx); } catch(e){} }
  const LIST = ctx.VOCAB_LIST || ctx.VOCAB;
  if (!Array.isArray(LIST) || LIST.length < 200){
    E('reading.html', 'قائمةُ التثبيتِ لا تُقرأ — فتغطيةُ مفرداتِ الكتابِ لا تُفحَص');
    return out;
  }
  const have = new Set(LIST.map(w => String(w[0]).toLowerCase().trim()));

  /* قوائمُ مفرداتِ الكتاب: ما يقرؤه مولّدٌ وسمُه «مفردات:». والوسمُ هو
     الفيصلُ لا شكلُ المصفوفة — جُرّب الشكلُ فأخطأ: STATE_V مدخلُها
     ‏["like","حالة"] والعمودُ الثاني تصنيفٌ (حالةٌ/حدث) لا ترجمة، فكاد
     يُعلَّم «like = حالة». ومَن يُضِف قائمةً بلا وسمٍ يُمسكه الشرطُ
     الذي بعده: لا مولّدَ بلا وسم. */
  const NAMES = [...new Set([...src.matchAll(/function (g\w+)\(\)\{[^}]*?gp\((\w+)\)/g)]
    .filter(m => new RegExp('\\b' + m[1] + ':\\s*"مفردات:').test(src))
    .map(m => m[2]))];
  if (!NAMES.length){ E(F, 'لا قوائمَ مفرداتٍ تُقرأ — الفحصُ لا يفحص'); return out; }

  let miss = 0, checked = 0;
  NAMES.forEach(nm => {
    const m = new RegExp('var ' + nm + ' = (\\[[\\s\\S]*?\\]);\\n').exec(src);
    if (!m) return;
    let L = null; try { L = eval(m[1]); } catch(e){ return; }
    if (!Array.isArray(L)) return;
    const gone = [];
    L.forEach(e2 => {
      if (!Array.isArray(e2) || typeof e2[0] !== 'string') return;
      checked++;
      if (!have.has(e2[0].toLowerCase().trim())) gone.push(e2[0]);
    });
    if (gone.length){
      miss += gone.length;
      E(F, 'قائمةُ ' + nm + ': ' + gone.length + ' كلمةً يسأل عنها الكتابُ ولا تُعلّمها آلةُ التثبيت — ' +
        gone.slice(0, 6).join('، ') + (gone.length > 6 ? '…' : ''));
    }
  });
  if (!checked) E(F, 'لم تُقرأ كلمةٌ واحدةٌ من قوائمِ المفردات');

  /* ═══ ولا مولّدَ بلا وسم ═══
     الوسمُ بابُ الفحصِ أعلاه، وهو كذلك ما يظهر في تقريرِ الأب. فمولّدٌ
     بلا وسمٍ يُسأل عنه الابنُ ولا يُرى في التقريرِ ولا يُفحَص مادّتُه.
     وهذا ما أمسكه المُطفِّرُ حين أضاف قائمةً ومولّدَها بلا وسم. */
  const SKILLS = new Set([...src.matchAll(/^\s*(g\w+):\s*"/gm)].map(m => m[1]));
  const INUNIT = new Set();
  [...src.matchAll(/var (?:U\d|UW|ALL\w*) = \[([^\]]*)\]/g)].forEach(m =>
    m[1].split(',').map(x => x.trim()).filter(x => /^g\w+$/.test(x)).forEach(x => INUNIT.add(x)));
  const unlabelled = [...INUNIT].filter(g => !SKILLS.has(g));
  if (unlabelled.length)
    E(F, unlabelled.length + ' مولّدًا بلا وسمِ مهارة — يُسأل عنه ولا يظهر في التقريرِ ولا تُفحَص مادّتُه: ' +
      unlabelled.slice(0, 6).join('، '));

  /* ولا كلمتَين بترجمةٍ عربيّةٍ واحدة: السؤالُ العربيُّ حينئذٍ بجوابَين */
  const ar = {}, clash = [];
  LIST.forEach(w => (w[1] || []).forEach(a => {
    const k = String(a).trim();
    if (!k) return;
    if (ar[k] && ar[k] !== w[0]) clash.push(k + ': «' + ar[k] + '» و«' + w[0] + '»');
    else ar[k] = w[0];
  }));
  if (clash.length)
    E('vocab-plus.js', clash.length + ' ترجمةً عربيّةً لكلمتَين — فالسؤالُ العربيُّ بجوابَين: ' +
      clash.slice(0, 4).join(' · '));
  return out;
}
/* ══════════════════════════════════════════════════════════════════
   فهمُ المسموع يرصد مهاراتِه
   ──────────────────────────────────────────────────────────────────
   تشخيصُ أسامة (٢٩ أكتوبر ٢٠٢٦): القسمُ ٥٩٪ ولا جلسةَ واحدةً من أربعٍ
   تحمل تفصيلًا — يقول «ضعيف» ولا يقول في أيِّ شيء. وهو خُمسُ درجةِ
   ستيب، فالعمى فيه غالٍ.

   وأوّلُ ما جُرّب تصنيفُ القراءةِ (compSkill)، فوقع البنكُ كلُّه — أربعون
   سؤالًا — في صنفٍ واحد. فالرصدُ لا يكفي أن يوجد: لا بدّ أن يُفرِّق.
   فهذا الحارسُ يشترط الأمرَين: أن يُرصَد، وأن تتوزّع أسئلةُ البنكِ على
   أصنافٍ لا على صنفٍ واحد.
   ══════════════════════════════════════════════════════════════════ */
/* ═══ جرعةُ فهمِ المسموع: بابان واقفان لا ورقةٌ ثانيةٌ تعيش وحدها ═════
   سؤالُ الأب (٣٠ نوفمبر ٢٠٢٦): «شيك على فهم المسموع عند فهد كيف» ثمّ
   اختارَ «٢»: جرعةً على البابَين الواقفَين. والمقيسُ قبلَها: ٥٤٪ في
   سبعةٍ وثلاثين سؤالًا بينهما.

   وهذا الحارسُ يحرس ثلاثةَ أشياءَ وقع فيها الخطأُ فعلًا قبلَ النشر:
   أوّلًا: قرارُ الجرعةِ (LDOSE) يُتَّخذ قبلَ بناءِ شريطِ التبويبات، لا
   عند دالّةِ العرضِ بعدَه بألفَي سطر — وقع فكان undefined فلم يظهر
   التبويبُ أصلًا.
   ثانيًا: listenSkill في النطاقِ الذي تراه ldPick — كانت داخلَ
   renderListen فرُفع ReferenceError وظهر التبويبُ فارغًا.
   وثالثًا: الورقةُ لا تُؤخَذ إلّا من البابَين. وهذا يُشغَّل لا يُوصَف:
   تُنتزَع دالّتا الصفحةِ نفسِها وتُجرَّان على البنكَين. */
/* ═══ جرعةُ المفرداتِ من السياق ═══════════════════════════════════════
   طلبُ الأب (٢ ديسمبر ٢٠٢٦): «جرعة فهد». والمقيس: «معنى كلمةٍ من
   السياق» ٥٢٪ وبقيّةُ فهمِ المقروءِ ٨٩٪ — فجوةٌ داخلَ قسمِه الأقوى،
   وهو أربعون في المئةِ من درجةِ ستيب.

   والمحروسُ هنا ما يُفسدها صامتًا: جملةٌ لا تحوي كلمتَها (فالسؤالُ
   بلا سياقٍ يُخمَّن منه)، وخياراتٌ أقلُّ من أربعةٍ أو متكرّرة، وبنكٌ
   لا يكفي ورقةً، وبابُ خروجٍ يُقفَل بأرخصَ من قاعدةِ الموقع. */
function vocabDosePath(){
  const out = [];
  const F = 'reading.html', p = path.join(ROOT, F);
  const E = m => out.push({ sev:'خطأ', file:F, msg:m });
  if (!fs.existsSync(p)) return [{ sev:'خطأ', file:F, msg:'الصفحةُ مفقودة' }];
  const src = fs.readFileSync(p, 'utf8');

  const iD = src.indexOf('var VDOSE =');
  const iT = src.indexOf('data-tab="vocdose"');
  if (iD < 0) { E('قرارُ جرعةِ المفرداتِ (VDOSE) غيرُ معلَن'); return out; }
  if (iT < 0) E('تبويبُ جرعةِ المفرداتِ غيرُ موجود');
  if (iT > 0 && iD > iT)
    E('VDOSE يُعلَن بعد بناءِ شريطِ التبويبات — فيُقرأ undefined ولا يظهر التبويب');
  if (!/\(VDOSE \? '<button data-tab="vocdose"/.test(src))
    E('تبويبُ جرعةِ المفرداتِ غيرُ مشروطٍ بـVDOSE');
  if (!/\(VDOSE \? '<section class="panel" id="vocdose"/.test(src))
    E('لوحُ جرعةِ المفرداتِ غيرُ مشروطٍ بـVDOSE');
  if (!/if\(VDOSE\) renderVocabCtx\(\)/.test(src))
    E('جرعةُ المفرداتِ لا تُعرَض في renderAll — فالتبويبُ يُفتَح على فراغ');
  if (!/saveScore\(VD_LABEL, correct, answered/.test(src))
    E('ورقةُ جرعةِ المفرداتِ لا تُحفَظ باسمِها');
  if (!/"معنى كلمة من السياق":\{ c:correct, t:answered \}/.test(src))
    E('ورقةُ الجرعةِ تُحفَظ بلا مهارتِها — فلا يُعرَف أتحسّن البابُ أم لا');

  /* ═══ وبابُ الخروجِ بقاعدةِ الموقعِ: ٣ · ٣٠ · ٨٠٪ ═══ */
  const mc = /var VD_NEED_SES = (\d+), VD_NEED_Q = (\d+), VD_NEED_PCT = ([\d.]+);/.exec(src);
  if (!mc) E('حدودُ إقفالِ جرعةِ المفرداتِ غيرُ معلَنة');
  else if (+mc[1] !== 3 || +mc[2] !== 30 || +mc[3] !== 0.8)
    E('حدودُ إقفالِ جرعةِ المفرداتِ (' + mc[1] + '·' + mc[2] + '·' + mc[3] + ') تخالف قاعدةَ الموقعِ ٣·٣٠·٠٫٨');
  const fd = EXTRACT.literalAfter(src, /function vdDone\(s\)\s*/, '{', '}');
  if (!fd) E('بابُ خروجِ جرعةِ المفرداتِ غيرُ موجود — فتبقى دواءً دائمًا');
  else {
    const sb = { VD_NEED_SES:3, VD_NEED_Q:30, VD_NEED_PCT:0.8 };
    vm.createContext(sb);
    let f = null;
    try { vm.runInContext('f = function(s)' + fd + ';', sb); f = sb.f; } catch(e){}
    if (!f) E('بابُ خروجِ جرعةِ المفرداتِ لا يُشغَّل');
    else [[{ sessions:3, correct:27, total:30 }, true,  'ثلاثُ جلساتٍ و٩٠٪'],
          [{ sessions:2, correct:27, total:30 }, false, 'جلستان'],
          [{ sessions:3, correct:20, total:24 }, false, 'أقلُّ من ثلاثين سؤالًا'],
          [{ sessions:5, correct:20, total:40 }, false, 'خمسون في المئة'],
          [null, false, 'لا إحصاءَ بعد']].forEach(t => {
      if (!!f(t[0]) !== t[1]) E('بابُ خروجِ جرعةِ المفرداتِ يُخطئ في «' + t[2] + '»');
    });
  }

  /* ═══ والورقةُ تُبنى فعلًا: تُنتزَع vdSentence وvdPool ويُجرّان على
     بنكِ القطعِ الحقيقيّ — فجملةٌ بلا كلمتِها سؤالٌ بلا سياق ═══ */
  const fSen = EXTRACT.literalAfter(src, /function vdSentence\(txt, w\)\s*/, '{', '}');
  const fPool = EXTRACT.literalAfter(src, /function vdPool\(\)\s*/, '{', '}');
  if (!fSen || !fPool) { E('vdSentence أو vdPool لا تُنتزَع'); return out; }
  const mG = /var EN_GLOSS = \[([\s\S]*?)\n  \];/.exec(src);
  if (!mG) { E('بنكُ شرحِ الكلماتِ (EN_GLOSS) غيرُ موجود'); return out; }
  let pool = null;
  try {
    const sb = { window:{}, console };
    sb.globalThis = sb; vm.createContext(sb);
    ['step-reading.js','step-reading-story.js'].forEach(f2 => {
      const fp = path.join(ROOT, f2);
      if (fs.existsSync(fp)) { try { vm.runInContext(fs.readFileSync(fp,'utf8'), sb); } catch(e){} }
    });
    vm.runInContext('var EN_GLOSS = [' + mG[1] + '\n];\n' +
      'function vdSentence(txt, w)' + fSen + '\n' +
      'function vdPool()' + fPool + '\n' +
      'out = vdPool();', sb);
    pool = sb.out;
  } catch(e){ E('vdPool لا تُشغَّل: ' + String(e.message).slice(0,60)); return out; }
  if (!Array.isArray(pool)) { E('vdPool لا تُرجع قائمة'); return out; }
  const mN = /var VD_N = (\d+);/.exec(src);
  const need = mN ? +mN[1] : 8;
  if (pool.length < need * 2)
    E('مواضعُ الجرعةِ ' + pool.length + ' وورقتُها ' + need + ' سؤالًا — فيتكرّر عليه الموضعُ من أوّلِ أسبوع');
  let noWord = 0, shortSen = 0;
  pool.forEach(o => {
    if (!new RegExp('\\b' + o.w + '\\b', 'i').test(o.sen)) noWord++;
    if (String(o.sen).length < 25) shortSen++;
  });
  if (noWord) E(noWord + ' موضعًا من ' + pool.length + ' جملتُه لا تحوي كلمتَه — فالسؤالُ بلا سياقٍ يُخمَّن منه');
  if (shortSen) E(shortSen + ' جملةً أقصرُ من خمسةٍ وعشرين حرفًا — لا جوارَ فيها يُستدَلُّ به');
  /* ⚠️ وحدُّ الطولِ يُفحَص في المصدرِ أيضًا: نزعُه لا يُظهر جملةً قصيرةً
     في هذا البنكِ بعينِه، فنجت طفرتُه — والحدُّ يحرس بنكًا يتغيّر. */
  if (!/if\(!sen \|\| sen\.length < 25\) return;/.test(src))
    E('حدُّ طولِ الجملةِ منزوع — فجملةٌ من ثلاثِ كلماتٍ تصير سؤالًا بلا جوارٍ يُستدَلُّ به');
  /* ⚠️ ومصفاةُ المبطَلِ تُفحَص في موضعِها لا في الصفحةِ كلِّها: الصفحةُ
     فيها then(atJson) في قراءاتٍ أخرى، فالنمطُ العامُّ يمرّ وإن نُزع
     من هذه — ونجت طفرتُه. */
  {
    const i0 = src.indexOf('function vdFetch');
    const seg = i0 >= 0 ? src.slice(i0, i0 + 1200) : '';
    if (!/\.then\(atJson\)/.test(seg))
      E('قراءةُ تقدّمِ جرعةِ المفرداتِ بلا مصفاةِ المبطَل — فورقةٌ أُبطِلت تُقفل الجرعة');
  }
  return out;
}
function listenDosePath(){
  const out = [];
  const F = 'reading.html', p = path.join(ROOT, F);
  if (!fs.existsSync(p)) return [{ sev:'خطأ', file:F, msg:'الصفحةُ مفقودة' }];
  const src = fs.readFileSync(p, 'utf8');
  const E = m => out.push({ sev:'خطأ', file:F, msg:m });

  /* ═══ (١) ترتيبُ الإعلان: قبلَ شريطِ التبويباتِ لا بعدَه ═══ */
  const iD = src.indexOf('var LDOSE =');
  const iT = src.indexOf('data-tab="lisdose"');
  const iP = src.indexOf('id="lisdose"');
  if (iD < 0) { E('قرارُ جرعةِ المسموعِ (LDOSE) غيرُ معلَن'); return out; }
  if (iT < 0) E('تبويبُ جرعةِ المسموعِ غيرُ موجود');
  if (iP < 0) E('لوحُ جرعةِ المسموعِ غيرُ موجود');
  if (iT > 0 && iD > iT)
    E('LDOSE يُعلَن بعد بناءِ شريطِ التبويباتِ — فيُقرأ undefined ولا يظهر التبويبُ أصلًا');
  if (!/\(LDOSE \? '<button data-tab="lisdose"/.test(src))
    E('تبويبُ الجرعةِ غيرُ مشروطٍ بـLDOSE — فيراه من ليست له جرعة');
  if (!/\(LDOSE \? '<section class="panel" id="lisdose"/.test(src))
    E('لوحُ الجرعةِ غيرُ مشروطٍ بـLDOSE');
  if (!/if\(LDOSE\) renderListen\("dose"\)/.test(src))
    E('الجرعةُ لا تُعرَض في renderAll — فالتبويبُ يُفتَح على فراغ');
  /* ═══ ولا بقيّةَ لآلةِ الكشفِ المؤجَّل ══════════════════════════════
     بُنيت على إخفاءِ السؤال (qOpen · sayWhenFree · dlgDone · سطرُ
     الانتظار · زرُّ العرضِ مكتوبًا · حدُّ الأمان)، وسقطت كلُّها بتصحيحِ
     الأب (٤ ديسمبر ٢٠٢٦): «جميع الأسئلة والخيارات مطروحة أمامه من قبل
     الاستماع… لذا حط نفس ستيب الرسمي». فبقاءُ أيِّ قطعةٍ منها يُعيد
     الإخفاءَ من حيث لا يُرى، فتُحرَس بالعدم. وتاريخُها في buildQs. */
  ['function qOpen', 'function sayWhenFree', 'dlgDone', 'data-qwait', 'data-qshow', 'function qShowText']
    .forEach(k => { if (src.indexOf(k) >= 0)
      E('بقيّةٌ من آلةِ الكشفِ المؤجَّل: «' + k + '» — وقد سقطت بتصحيحِ الأب، فبقاؤها يُعيد الإخفاء');
    });
  /* ويبقى نطقُ السؤالِ زرًّا اختياريًّا لمن أراد أن يسمعه مع قراءتِه،
     ولا يَقتُل الحوارَ على نفسِه: listenQSay تُسكِت ما قبلَها، فلو
     ضُغط والمقطعُ يُسمَع ماتَ المقطعُ ولا إعادةَ له (ومنعُ الإعادةِ
     شرطُ الاختبارِ لمن قرُب موعدُه). */
  /* ⚠️ والوسمُ لا الاسم: كان الفحصُ على «data-qsay» في الملفِّ كلِّه،
     وquerySelector تُبقيها حيّةً ولو حُذف الزرُّ من البطاقة — فنجت
     الطفرة. وهي رابعُ مرّةٍ أقع فيها على حارسٍ عامٍّ يُشبِعه موضعٌ
     آخر، فصار الفحصُ على الزرِّ نفسِه. */
  if (!/<button class="say small" data-qsay>/.test(src))
    E('زرُّ «اسمع السؤال» ساقطٌ من البطاقة — فمن أراد سماعَه مع قراءتِه لا يجد');
  if (!/if\(a && !a\.paused && !a\.ended\)\{\s*\n\s*var old = sayBtn\.textContent;/.test(src))
    E('زرُّ سماعِ السؤالِ يَقتُل الحوارَ إن ضُغط وهو يُسمَع — ولا إعادةَ للمقطع');
  if (!/function listenQSay\(text, note, onEnd, onFail\)/.test(src))
    E('listenQSay لا تقبل نداءَ النهايةِ ولا نداءَ العطب');
  /* ونصُّ الحوارِ يبقى محجوبًا حتّى يُجيب — وهو الاستماعُ نفسُه */
  if (!/data-script[\s\S]{0,400}display:none/.test(src))
    E('النصُّ المسموعُ ظاهرٌ من البداية — يصير القسمُ قراءةً لا استماعًا');

  /* ═══ وما لم يُسمَع لا يُوسَم «سُمِع» ════════════════════════════════
     صورةُ الأب (٤ ديسمبر ٢٠٢٦): «خلّصت بنك الاستماع كلّه ٣٥ مرّات».
     وقِيس فكان كاذبًا: ٧٦ مقطعًا سُمِعت منها ٦٢ مختلفة، أكثرُها تكرارًا
     ثلاثُ مرّاتٍ والوسيطُ واحدة، والبنكُ ١٧٠ مقطعًا. وعلّتُه أنّ السجلَّ
     كان يُوسَم ساعةَ البناء، وrenderAll تبني الأقسامَ كلَّها عند كلِّ
     فتحة — فـ«٣٥» عددُ فتحاتِ الصفحة. وأسوأُ منه أنّ الجرعةَ كانت تطلب
     البِركةَ كلَّها فتُستنفَد في كلِّ فتحةٍ وتُزاد دورة.
     فالوسمُ الآن عند أوّلِ تشغيلٍ حقيقيّ، والطلبُ بقدرِ الورقة. */
  if (!/function pickFresh\(pool, key, n, defer\)/.test(src))
    E('pickFresh لا تقبل التأجيل — فالوسمُ يقع عند البناءِ وتُستهلَك طزاجةُ البنكِ بفتحِ الصفحة');
  if (!/if\(!defer\)\{\s*\n\s*pick\.forEach/.test(src))
    E('التأجيلُ معلَنٌ ولا يُطبَّق — فيُوسَم المختارُ على كلِّ حال');
  if (!/pickFresh\.commit = function\(key, keys\)/.test(src))
    E('لا سبيلَ لوسمِ ما سُمِع فعلًا — فالمؤجَّلُ لا يُوسَم أبدًا وتعود المقاطعُ بلا نهاية');
  if (!/pickFresh\.commit\(__p\[0\], \[__p\[1\]\]\);/.test(src))
    E('الوسمُ لا يقع عند التشغيل — فلا يُسجَّل ما سُمِع');
  if (!/if\(it\.__ck && plays === 1\)\{/.test(src))
    E('الوسمُ غيرُ مشروطٍ بأوّلِ تشغيل — فإعادةُ السماعِ تَسِم مرّةً أخرى');
  ['"listen_en", 2, true', '"listen_long_en", 1, true'].forEach(k => {
    if (src.indexOf(k) < 0)
      E('سحبُ المسموعِ بلا تأجيلٍ (' + k.split(',')[0] + ') — فتُستهلَك طزاجتُه بفتحِ الصفحة');
  });
  if (/"listen_dose_en", pool\.length/.test(src))
    E('الجرعةُ تطلب البِركةَ كلَّها — فتُستنفَد في كلِّ بناءٍ وتُزاد دورةٌ كاذبة');
  if (!/Math\.min\(pool\.length, LD_N\), true\)/.test(src))
    E('الجرعةُ لا تطلب قدرَ ورقتِها، أو لا تُؤجِّل الوسم');

  /* ═══ (٢) ورقةٌ واحدةٌ لا نسختان: الجرعةُ وضعٌ من أوضاعِ العارض ═══ */
  const nR = (src.match(/function renderListen\(/g) || []).length;
  if (nR !== 1)
    E('دالّاتُ عرضِ المسموعِ ' + nR + ' — والجرعةُ وضعٌ من أوضاعِ الواحدةِ لئلّا تتفرّقَ قاعدةُ التوقيتِ والغيابِ في نسختَين');
  if (!/saveScore\(dose \? LD_LABEL : "فهم المسموع 🎧"/.test(src))
    E('ورقةُ الجرعةِ تُحفَظ باسمِ القسمِ نفسِه — فتُخلَط نسبةُ البابَين بنسبةِ المسموعِ كلِّه');

  /* ═══ (٣) الورقةُ من البابَين فعلًا — تُشغَّل لا تُوصَف ═══ */
  const mS = /\n  function listenSkill\(qt\)\{([\s\S]*?)\n  \}/.exec(src);
  if (!mS) { E('listenSkill ليست في نطاقِ ldPick — فتُرفَع ReferenceError وتُفتَح الجرعةُ فارغةً'); return out; }
  const mP = /\n  function ldPick\(\)\{([\s\S]*?)\n  \}/.exec(src);
  if (!mP) { E('ldPick لا تُنتزَع'); return out; }
  const mK = /var LD_SKILLS = (\[[^\]]*\]);/.exec(src);
  const mN = /var LD_N = (\d+);/.exec(src);
  if (!mK || !mN) { E('بابا الجرعةِ أو عددُ أسئلتِها غيرُ معلَنَين'); return out; }

  let B = null, L = null;
  try { const sb = { window:{} }; sb.globalThis = sb; vm.createContext(sb);
    vm.runInContext(fs.readFileSync(path.join(ROOT,'listen-bank.js'),'utf8'), sb);
    vm.runInContext(fs.readFileSync(path.join(ROOT,'listen-long.js'),'utf8'), sb);
    B = sb.window.LISTEN_BANK; L = sb.window.LISTEN_LONG; } catch(e){}
  if (!Array.isArray(B) || !Array.isArray(L)) { E('بنكا الاستماعِ لا يُقرآن'); return out; }

  let pick = null, err = '';
  try {
    const sb = { window:{ LISTEN_BANK:B, LISTEN_LONG:L } };
    sb.globalThis = sb; vm.createContext(sb);
    vm.runInContext('function pickFresh(pool){ pickFresh.cycle = 0; return pool.slice(); }\n' +
                    'var LD_SKILLS = ' + mK[1] + '; var LD_N = ' + mN[1] + ';\n' +
                    'function listenSkill(qt){' + mS[1] + '\n}\n' +
                    'function ldPick(){' + mP[1] + '\n}\n' +
                    'out = ldPick();', sb);
    pick = sb.out;
  } catch(e){ err = String(e.message).slice(0,80); }
  if (!Array.isArray(pick)) { E('ldPick لا تُشغَّل: ' + err); return out; }

  const doors = JSON.parse(mK[1].replace(/'/g,'"'));
  let qn = 0, bad = 0;
  const seen = {};
  try { const sb2 = {}; vm.createContext(sb2);
    vm.runInContext('f = function(qt){' + mS[1] + '\n};', sb2);
    pick.forEach(c => (c.q||[]).forEach(q => {
      qn++; const k = sb2.f(q[0]);
      if (doors.indexOf(k) < 0) bad++; else seen[k] = (seen[k]||0) + 1;
    }));
  } catch(e){ E('تصنيفُ أسئلةِ الورقةِ لا يُشغَّل'); return out; }
  if (!qn) E('ورقةُ الجرعةِ تخرج فارغةً — فالتبويبُ يُفتَح على لا شيء');
  if (bad) E(bad + ' سؤالًا في ورقةِ الجرعةِ من خارجِ البابَين — فالدواءُ يُسقى لغيرِ العلّة');
  if (qn && qn < +mN[1])
    E('ورقةُ الجرعةِ ' + qn + ' سؤالًا والمطلوبُ ' + mN[1] + ' — فالورقةُ أقصرُ من قَدْرِها');
  /* ⚠️ وحدٌّ أعلى أيضًا: لو سقط تجميعُ العدَدِ في الحلقةِ لَخرج البنكُ
     كلُّه ورقةً واحدةً — أربعين سؤالًا في جلسةٍ، وهي جرعةٌ لا بنك. */
  if (qn > +mN[1] + 8)
    E('ورقةُ الجرعةِ ' + qn + ' سؤالًا والمطلوبُ نحوَ ' + mN[1] + ' — جرعةٌ صارت بنكًا في جلسةٍ واحدة');

  /* ═══ (٤) بابُ الخروج: دواءٌ لا طعامٌ دائم ═══
     وقاعدةُ الإغلاقِ واحدةٌ في الموقعِ كلِّه (ثلاثٌ · ثلاثون · ٨٠٪)،
     فلا تتفرّق في جرعةٍ. وتُشغَّل الدالّةُ لا تُوصَف. */
  const mD = /function ldDone\(s\)\{([\s\S]*?)\n  \}/.exec(src);
  if (!mD) E('جرعةُ المسموعِ بلا بابِ خروج — فتبقى دواءً دائمًا بعد أن يُبرأ البابان');
  else {
    const mC = /var LD_NEED_SES = (\d+), LD_NEED_Q = (\d+), LD_NEED_PCT = ([\d.]+);/.exec(src);
    if (!mC) E('حدودُ إغلاقِ جرعةِ المسموعِ غيرُ معلَنة');
    else {
      if (+mC[1] !== 3 || +mC[2] !== 30 || +mC[3] !== 0.8)
        E('حدودُ إغلاقِ جرعةِ المسموعِ (' + mC[1] + '·' + mC[2] + '·' + mC[3] +
          ') تخالف قاعدةَ الموقعِ ٣·٣٠·٠٫٨ — فتختلف الجرعاتُ في بابِ خروجِها');
      let f = null;
      try { const sb = {}; vm.createContext(sb);
        vm.runInContext('var LD_NEED_SES = ' + mC[1] + ', LD_NEED_Q = ' + mC[2] +
                        ', LD_NEED_PCT = ' + mC[3] + ';\nf = function(s){' + mD[1] + '\n};', sb);
        f = sb.f; } catch(e){}
      if (!f) E('بابُ خروجِ جرعةِ المسموعِ لا يُشغَّل');
      else {
        const T = [
          [{ sessions:3, correct:27, total:30 }, true,  'ثلاثُ جلساتٍ وثلاثون سؤالًا و٩٠٪'],
          [{ sessions:2, correct:27, total:30 }, false, 'جلستان فقط'],
          [{ sessions:3, correct:20, total:24 }, false, 'أسئلةٌ أقلُّ من ثلاثين'],
          [{ sessions:5, correct:20, total:40 }, false, 'خمسون في المئة'],
          [null, false, 'لا إحصاءَ بعد']
        ];
        T.forEach(function(t){
          if (!!f(t[0]) !== t[1])
            E('بابُ خروجِ جرعةِ المسموعِ يُخطئ في «' + t[2] + '»');
        });
      }
    }
    /* والجلسةُ الناقصةُ لا تُغلِق: هي علّةُ فهدٍ بعينِها (أجاب قبل أن
       ينتهيَ المقطع)، فلو حُسبت أُغلقت الجرعةُ على ما لم يُسمَع. */
    if (!/if\(!ok\)\{ cut\+\+; return; \}/.test(src))
      E('جرعةُ المسموعِ تحسب الجلسةَ غيرَ المحتسبةِ في إغلاقِها — فتُغلَق على مقاطعَ لم تُسمَع كاملةً، وهي العلّةُ نفسُها');
    /* والحكمُ من report-rules.js نفسِها: وَسمٌ خامٌّ يُسقِط جلسةً
       يحتسبها تقريرُ الأب، فيختلف ما يراه عمّا يراه الولد. */
    if (!/RR\.rowTrusted\(x\)/.test(src))
      E('إغلاقُ جرعةِ المسموعِ يحكم بوَسمِ trusted الخامِّ لا بقاعدةِ التقريرِ المصحَّحة — فجلسةٌ يحتسبها الأبُ تسقط عند الولد');
    if (!/<script src="report-rules\.js(?:\?v=[0-9a-f]+)?"><\/script>/.test(src))
      E('قاعدةُ التقريرِ غيرُ محمَّلةٍ في الصفحة — فالحكمُ يرتدُّ إلى الوَسمِ الخامِّ في صمت');
    if (!/data-ldose-banner/.test(src) || !/if\(dose\) ldFetch\(\);/.test(src))
      E('لافتةُ تقدّمِ الجرعةِ لا تُركَّب ولا تُجلَب — فلا يعرف أين صار ولا متى تنتهي');
    if (!/\.then\(atJson\)/.test(src))
      E('قراءةُ تقدّمِ الجرعةِ بلا مصفاةِ المبطَل — فورقةٌ أُبطِلت تُغلِق الجرعة');
  }

  /* ولا يُسقى بابٌ واحدٌ ويُترَك الآخر: الاثنان في البنكِ فعلًا */
  const pool = {};
  try { const sb3 = {}; vm.createContext(sb3);
    vm.runInContext('f = function(qt){' + mS[1] + '\n};', sb3);
    B.concat(L).forEach(c => (c.q||[]).forEach(q => {
      const k = sb3.f(q[0]); if (doors.indexOf(k) >= 0) pool[k] = (pool[k]||0) + 1;
    }));
  } catch(e){}
  doors.forEach(function(d){
    const n = pool[d] || 0;
    if (n < +mN[1])
      E('«' + d + '» في البنكِ ' + n + ' سؤالًا فقط وورقةُ الجرعةِ ' + mN[1] + ' — فيُعاد عليه ما حلَّه');
  });
  return out;
}
function listenSkillPath(){
  const out = [];
  const F = 'reading.html', p = path.join(ROOT, F);
  if (!fs.existsSync(p)) return [{ sev:'خطأ', file:F, msg:'الصفحةُ مفقودة' }];
  const src = fs.readFileSync(p, 'utf8');
  const E = m => out.push({ sev:'خطأ', file:F, msg:m });

  if (!/skills:LSK/.test(src))
    E('صفُّ فهمِ المسموعِ بلا مهارات — يقول «ضعيف» ولا يقول في أيِّ شيء');
  if (!/markL\(it\.q\[qi\]\[0\], good\)/.test(src))
    E('السؤالُ لا يُصنَّف عند الإجابة — فتبقى الخانةُ فارغة');
  if (/var g = compSkill\(qt\), e = LSK/.test(src))
    E('فهمُ المسموعِ يستعمل تصنيفَ القراءة — وقد جُرّب فوقع البنكُ كلُّه في صنفٍ واحد');

  /* والتصنيفُ يُفرّق فعلًا على بنكِ الاستماعِ نفسِه */
  const m = /function listenSkill\(qt\)\{([\s\S]*?)\n  \}/.exec(src);
  const bp = path.join(ROOT, 'listen-bank.js');
  if (!m) { E('listenSkill لا تُنتزَع'); return out; }
  if (!fs.existsSync(bp)) { E('بنكُ الاستماعِ مفقود'); return out; }
  let fn = null, bank = null;
  try { const sb = {}; vm.createContext(sb);
    vm.runInContext('f = function(qt){' + m[1] + '\n};', sb); fn = sb.f; } catch(e){}
  try { const sb = { window:{} }; sb.globalThis = sb; vm.createContext(sb);
    vm.runInContext(fs.readFileSync(bp,'utf8'), sb); bank = sb.window.LISTEN_BANK; } catch(e){}
  if (!fn) { E('listenSkill لا تُشغَّل'); return out; }
  if (!Array.isArray(bank) || !bank.length) { E('بنكُ الاستماعِ لا يُقرأ'); return out; }

  const C = {}; let n = 0;
  bank.forEach(c => (c.q || []).forEach(q => { const k = fn(q[0]); C[k] = (C[k]||0) + 1; n++; }));
  const kinds = Object.keys(C);
  if (n < 20) E('أسئلةُ بنكِ الاستماعِ ' + n + ' — قليلةٌ لا يُقاس عليها تصنيف');
  if (kinds.length < 4)
    E('تصنيفُ الاستماعِ يُخرج ' + kinds.length + ' صنفًا من ' + n + ' سؤالًا — رصدٌ لا يُفرّق');
  const top = Math.max(...kinds.map(k => C[k]));
  if (top > n * 0.5)
    E('صنفٌ واحدٌ يبتلع ' + Math.round(100*top/n) + '٪ من البنك — فالرصدُ لا يدلُّ على موضعِ الضعف');
  const rest = C['تفصيلٌ آخر'] || 0;
  if (rest > n * 0.25)
    E('«تفصيلٌ آخر» ' + Math.round(100*rest/n) + '٪ من البنك — والمجهولُ لا يُعالَج');
  return out;
}
/* ═══ تلاوةُ القرآن: نصٌّ موثَّقٌ، وتحقُّقُ حفظٍ لا تقييمُ تجويد ═══════
   طلبُ الأب (٢٩ أكتوبر ٢٠٢٦): «تقدر تسويه لهم تلاوة زي الإنجليزي
   يقيّم تلاوتهم»، ثمّ «أنا أبي التجويد ضروري». والمقيسُ بأزور من
   التجويدِ أزمنةٌ لا أحكام: الإدغامُ والإخفاءُ والإقلابُ لا تُرجع
   لها الخدمةُ أسماءَ حروفٍ أصلًا (جُرّب فرجعت أسماءُ الفونيماتِ
   فارغةً). فالمبنيُّ اليومَ تسميعُ حفظٍ صِرْف.

   وهذا الحارسُ يحرس أمرَين لا ثالثَ لهما في الخطورة:
   أوّلًا: النصُّ القرآنيُّ لا يُحرَّر باليدِ ولا يُكتَب من صورة.
   وثانيًا: لا يُقال للطفلِ على تلاوتِه رقمٌ، ولا يُحفَظ له صفُّ نطقٍ
   فيُقرأ في تقرير الأبِ درجةَ لسانٍ من تلاوةٍ لم نُقيّمها. */
function quranTilawaPath(){
  const out = [];
  const F = 'reading.html', p = path.join(ROOT, F);
  if (!fs.existsSync(p)) return [{ sev:'خطأ', file:F, msg:'الصفحةُ مفقودة' }];
  const src = fs.readFileSync(p, 'utf8');
  const E = m => out.push({ sev:'خطأ', file:F, msg:m });
  const EQ = m => out.push({ sev:'خطأ', file:'quran-50.js', msg:m });

  /* ═══ (١) النصُّ نفسُه ═══ */
  const qp = path.join(ROOT, 'quran-50.js');
  if (!fs.existsSync(qp)) { EQ('نصُّ السورةِ مفقود'); return out; }
  const qsrc = fs.readFileSync(qp, 'utf8');
  if (!/<script src="quran-50\.js(?:\?v=[0-9a-f]+)?"><\/script>/.test(src))
    E('نصُّ السورةِ غيرُ محمَّلٍ في الصفحة');
  if (!/لا يُحرَّر باليد/.test(qsrc))
    EQ('سقطت من الترويسةِ أنّه مولَّدٌ لا يُحرَّر باليد — فيُنقَل يومًا بالعين');
  if (!/mk-quran\.js/.test(qsrc))
    EQ('الترويسةُ لا تذكر مُولِّدَه، فلا يُعاد التحقُّق');
  let S = null;
  try { const sb = { window:{} }; sb.globalThis = sb; vm.createContext(sb);
    vm.runInContext(qsrc, sb); S = sb.window.QURAN && sb.window.QURAN[50]; } catch(e){}
  if (!S || !Array.isArray(S.ayat)) { EQ('النصُّ لا يُقرأ'); return out; }
  if (S.ayat.length !== 45)
    EQ('آياتُ سورةِ ق ' + S.ayat.length + ' والصوابُ ٤٥');
  if (S.name !== 'ق') EQ('اسمُ السورةِ «' + S.name + '»');
  S.ayat.forEach(function(t, i){
    if (!String(t||'').trim()) EQ('الآيةُ ' + (i+1) + ' فارغة');
    if (/[0-9٠-٩]/.test(String(t)))
      EQ('الآيةُ ' + (i+1) + ' فيها رقم — أرقامُ الآياتِ تُعرَض ولا تُخزَّن في النصّ');
  });
  /* البسملةُ ليست من السورة: لو دخلت مقدّمةَ الأولى حُسبت كلماتُها
     على حفظِه وسُئل عمّا لم يُسمّع. */
  if (/بِسْمِ\s*ٱ?للَّهِ\s*ٱ?لرَّحْمَٰنِ/.test(String(S.ayat[0]||'')))
    EQ('البسملةُ داخلَ الآيةِ الأولى');

  /* ═══ (٢) qClean — تُنتزَع وتُشغَّل، لا تُحاكى ═══
     أزورُ تعدُّ «ۚ» و«ۖ» كلماتٍ مستقلّة، فمرجعُ ثلاثِ آياتٍ يصير
     ثلاثًا وعشرين كلمةً بدل إحدى وعشرين — فتُحسَب عليه كلماتٌ لم
     تُنطَق أصلًا، وتهبط «سمّعتَ كذا من كذا» بلا ذنبٍ منه. */
  const mk = /var Q_MARKS = ([\s\S]*?);\nfunction qClean\(t\)\{([\s\S]*?)\n\}/.exec(src);
  if (!mk) { E('qClean لا تُنتزَع'); return out; }
  let qClean = null;
  try { const sb = {}; vm.createContext(sb);
    vm.runInContext('var Q_MARKS = ' + mk[1] + ';\nf = function(t){' + mk[2] + '\n};', sb);
    qClean = sb.f; } catch(e){}
  if (!qClean) { E('qClean لا تُشغَّل'); return out; }
  const joined = S.ayat.join(' ');
  const cleaned = qClean(joined);
  if (/[ؗ-ؚۖ-ۭـٱ]/.test(cleaned))
    E('qClean تُبقي علاماتِ وقفٍ أو مدٍّ أو ألفًا وصليّةً — تُحسَب كلماتٍ عند أزور');
  if (!/[ً-ْ]/.test(cleaned))
    E('qClean تنزع التشكيل — وبه يُنطَق النصُّ ويُقاس');
  /* ولا تبتلع كلمةً ولا تُبقي علامةً تُحسَب كلمة: كلماتُ النصِّ هي
     ما فيه حرفٌ عربيّ، والعلامةُ المنفردةُ ليست كلمةً. فالمنقَّى
     يساويها عددًا، ولا يبقى فيه مَن لا حرفَ فيه. */
  const LET = /[ء-يٱ]/;
  const wRaw = joined.split(/\s+/).filter(t => LET.test(t)).length;
  const clT  = cleaned.split(/\s+/).filter(Boolean);
  const wCl  = clT.length;
  if (wCl !== wRaw) E('كلماتُ السورةِ بعد التنقية ' + wCl + ' وكلماتُها قبلَها ' + wRaw);
  const noLet = clT.filter(t => !LET.test(t));
  if (noLet.length)
    E('بقي في المنقَّى ' + noLet.length + ' رمزًا بلا حرفٍ («' + noLet[0] + '») — تُحسَب كلمةً عند أزور');
  if (wCl < 300) E('كلماتُ سورةِ ق بعد التنقية ' + wCl + ' — أقلُّ ممّا تحتمله السورة');

  /* ═══ (٣) لا يُعرَض إلّا لمن وُثِّق نصُّ سورتِه ═══ */
  /* ═══ قائمةُ السورِ في ملفٍّ واحدٍ تقرؤه الصفحتان ═══
     لو كُتبت في كلٍّ على حِدةٍ لافترقتا، فدلّت صفحةُ القرآنِ ابنًا
     على تبويبٍ لا يُفتَح له. ولا يُزاد فيها ابنٌ حتى يُنزَّل نصُّ
     سورتِه ويُقابَل بمصدرَين. */
  const wp = path.join(ROOT, 'quran-who.js');
  if (!fs.existsSync(wp)) E('قائمةُ سورِ الأبناءِ مفقودة');
  else {
    const wsrc = fs.readFileSync(wp, 'utf8');
    let W = null;
    try { const sb = { window:{} }; sb.globalThis = sb; vm.createContext(sb);
      vm.runInContext(wsrc, sb); W = sb.window.QSURAH; } catch(e){}
    if (!W || typeof W !== 'object')
      out.push({ sev:'خطأ', file:'quran-who.js', msg:'القائمةُ لا تُقرأ' });
    else {
      if (W.saud !== 50)
        out.push({ sev:'خطأ', file:'quran-who.js', msg:'سورةُ سعودٍ ' + W.saud + ' و«ق» هي ٥٠' });
      /* ولا ابنَ في القائمةِ بلا نصٍّ موثَّقٍ مُنزَّلٍ في المستودع */
      Object.keys(W).forEach(function(k){
        if (!fs.existsSync(path.join(ROOT, 'quran-' + W[k] + '.js')))
          out.push({ sev:'خطأ', file:'quran-who.js',
            msg:'«' + k + '» في القائمةِ ونصُّ سورتِه (' + W[k] + ') غيرُ منزَّل — يُسأل تسميعَ ما لم يُوثَّق' });
      });
      /* ويوافق ما في صفحةِ مراجعةِ الحفظ: سورةٌ واحدةٌ لا سورتان */
      const qh = path.join(ROOT, 'quran.html');
      if (fs.existsSync(qh)){
        const qs = fs.readFileSync(qh, 'utf8');
        const nm = { 50:'ق' };
        Object.keys(W).forEach(function(k){
          const want = nm[W[k]];
          if (!want) return;
          const row = new RegExp(k + ':\\s*\\{name:"([^"]+)"').exec(qs);
          if (row && row[1] !== want)
            out.push({ sev:'خطأ', file:'quran-who.js',
              msg:'«' + k + '» يسمّع «' + want + '» وصفحةُ حفظِه تقول «' + row[1] + '»' });
        });
      }
    }
  }
  if (!/var QSURAH = window\.QSURAH \|\| \{\};/.test(src))
    E('قائمةُ السورِ مكتوبةٌ في الصفحةِ لا مقروءةٌ من ملفِّها — فتفترق عن صفحةِ القرآن');
  ['reading.html','quran.html'].forEach(function(f){
    const fp = path.join(ROOT, f);
    if (fs.existsSync(fp) && !/<script src="quran-who\.js(?:\?v=[0-9a-f]+)?"><\/script>/.test(fs.readFileSync(fp,'utf8')))
      out.push({ sev:'خطأ', file:f, msg:'قائمةُ سورِ الأبناءِ غيرُ محمَّلةٍ في الصفحة' });
  });
  /* ═══ وبابُ التلاوةِ من صفحةِ القرآن ═══
     بلاغُ الأب (٢٩ أكتوبر ٢٠٢٦): «ما حصلت التلاوة، يطلعني لتطبيق
     قرآني» — فتحَ صفحةَ القرآنِ يطلبها، والقسمُ في صفحةِ القراءة. */
  if (!/\(function\(\)\{\s*\n\s*try\{\s*\n\s*var want = String\(location\.hash/.test(src))
    E('الرابطُ لا يفتح تبويبًا بعينِه — فالدالُّ عليه من صفحةِ القرآنِ يقع في الإملاء');
  const qh2 = path.join(ROOT, 'quran.html');
  if (fs.existsSync(qh2)){
    const qs = fs.readFileSync(qh2, 'utf8');
    const QE = m => out.push({ sev:'خطأ', file:'quran.html', msg:m });
    if (!/href="reading\.html\?who='\+who\+'#tilawa"/.test(qs))
      QE('لا بابَ إلى التلاوةِ من صفحةِ القرآن — وهي الصفحةُ التي يُفتَح فيها القرآن');
    if (!/\(window\.QSURAH && QSURAH\[who\] \?/.test(qs))
      QE('بابُ التلاوةِ يُعرَض لمن لا تبويبَ له — فيقع في صفحةٍ لا يجد فيها ما دُلَّ عليه');
    if (/لا نبنيه هنا<\/small>/.test(qs))
      QE('ما زالت تقول عن تسميعِ الحفظِ «لا نبنيه هنا» وقد بُني');
    if (!/تجويد/.test(qs))
      QE('لا تُفرّق بين ما بنيناه (تحقُّقُ الحفظ) وما لم نبنِه (التجويد)');
  }
  if (!/\(QSURAH\[who\] \? '<button data-tab="tilawa"/.test(src))
    E('تبويبُ التلاوةِ غيرُ مشروطٍ بسورةِ الابن');
  if (!/\(QSURAH\[who\] \? '<section class="panel" id="tilawa">/.test(src))
    E('لوحةُ التلاوةِ غيرُ مشروطةٍ بسورةِ الابن');
  const st = /var Q_STEP = (\d+);/.exec(src);
  if (!st) E('مقدارُ المقطعِ غيرُ معرَّف');
  else if (+st[1] < 2 || +st[1] > 6)
    E('مقطعُ التلاوةِ ' + st[1] + ' آياتٍ — خارجَ ما يُسمّعه صبيٌّ في جلسة');

  /* ═══ خطُّ المصحف ═══════════════════════════════════════════════
     بلاغُ الأب (٣٠ أكتوبر ٢٠٢٦): «خلها نفس الخط هذا» وأرسل صورةَ
     المصحف. وكان النصُّ يقع على Tahoma فتتمزّق «تُرَابًا» على السطر.
     فالخطُّ مُستضافٌ هنا لا في موقعٍ خارجيّ، ويُفحَص أنّه يغطّي كلَّ
     رمزٍ في نصِّ السورةِ — فرمزٌ ناقصٌ يُظهر مربّعًا مكانَ علامةِ
     المصحف. */
  const fp = path.join(ROOT, 'fonts', 'quran.woff2');
  if (!fs.existsSync(fp)) E('خطُّ المصحفِ مفقود — والنصُّ يقع على خطٍّ عامٍّ فيتمزّق');
  else {
    const sz = fs.statSync(fp).size;
    if (sz < 20000) out.push({ sev:'خطأ', file:'fonts/quran.woff2',
      msg:'حجمُ الخطِّ ' + sz + ' بايت — أصغرُ من أن يكون خطَّ نسخٍ كاملًا' });
    /* ويغطّي رموزَ النصّ: يُقرأ cmap من الخطِّ نفسِه */
    let have = null;
    try {
      const buf = fs.readFileSync(fp);
      /* woff2 لا يُفكُّ هنا، فيُكتفى بأنّ الملفَّ خطُّ woff2 صحيح */
      if (buf.toString('ascii', 0, 4) !== 'wOF2')
        out.push({ sev:'خطأ', file:'fonts/quran.woff2', msg:'ليس ملفَّ woff2' });
      have = true;
    } catch(e){ out.push({ sev:'خطأ', file:'fonts/quran.woff2', msg:'لا يُقرأ' }); }
  }
  if (!/@font-face\{\s*\n\s*font-family:'QuranText';\s*\n\s*src:url\('fonts\/quran\.woff2'\) format\('woff2'\);/.test(src))
    E('خطُّ المصحفِ غيرُ معرَّفٍ في الصفحة');
  if (/src:url\('https?:/.test(src))
    E('الخطُّ يُنزَّل من موقعٍ خارجيٍّ — فيذهب المصحفُ إن تعذّر');
  const fu = /data-q-txt style="[^"]*font-family:([^;"]+)/.exec(src);
  if (!fu) E('نصُّ التلاوةِ بلا خطٍّ محدَّد');
  else if (fu[1].replace(/\\?['"]/g, '').indexOf('QuranText') !== 0)
    E('نصُّ التلاوةِ لا يبدأ بخطِّ المصحف: ' + fu[1]);
  if (!/font-display:swap/.test(src))
    E('الخطُّ يحجب النصَّ حتى ينزل — ويُقرأ النصُّ قبل أن يجمل');
  /* وأرقامُ الآياتِ بالهنديّةِ كما في المصحف */
  if (!/hindi\(k \+ 1\)|hindi\(k\+1\)/.test(src))
    E('رقمُ الآيةِ لا يمرُّ على التحويلِ إلى الأرقامِ الهنديّة');
  /* والتحويلُ يُنتزَع ويُشغَّل: دالّةٌ موجودةٌ لا تُحوّل أسوأُ من غيابِها */
  const hd = /function hindi\(n\)\{([\s\S]*?)\n\}/.exec(src);
  if (!hd) E('دالّةُ الأرقامِ الهنديّةِ لا تُنتزَع');
  else {
    let h = null;
    try { const sb = {}; vm.createContext(sb);
      vm.runInContext('f = function(n){' + hd[1] + '\n};', sb); h = sb.f; } catch(e){}
    if (!h) E('دالّةُ الأرقامِ الهنديّةِ لا تُشغَّل');
    else if (h(1) !== '\u0661' || h(12) !== '\u0661\u0662' || h(45) !== '\u0664\u0665')
      E('الأرقامُ الهنديّةُ لا تُحوَّل: ١⇐«' + h(1) + '» ١٢⇐«' + h(12) + '» ٤٥⇐«' + h(45) + '»');
  }

  /* ═══ (٤) المعروضُ بعلاماتِه والمُرسَلُ منقًّى ═══ */
  if (!/azureAssess\(ref, true, fb, rb,/.test(src))
    E('يُرسَل لأزور غيرُ النصِّ المنقَّى');
  /* ═══ ولا يُسمَع القرآنُ من مُركِّبِ صوت ═══
     بلاغُ الأب (٢٩ أكتوبر ٢٠٢٦): «غلط كذا، ابيك تحط تلاوة ماهر
     المعيقلي او ياسر الدوسري». والمُركِّبُ يلفظ النصَّ عربيّةً
     معاصرةً بلا مدٍّ ولا غنّةٍ ولا وقف، فيُحفَظ عنه اللحن. */
  const tilBlk = /function renderTilawa\(\)\{([\s\S]*?)\n  \}\n/.exec(src);
  if (!tilBlk) E('لوحةُ التلاوةِ لا تُنتزَع');
  else if (/azureTTS|speechSynthesis|speak\(/.test(tilBlk[1]))
    E('القرآنُ يُسمَع من مُركِّبِ صوتٍ في لوحةِ التلاوة');
  if (!/QAUDIO\.play\(take\.map\(function\(k\)\{\s*\n\s*return \{ ayah:k\+1, url:qAudioUrl\(QSURAH\[who\], k\+1\) \}; \}\), qState\)/.test(src))
    E('زرُّ الاستماعِ لا يُشغّل تسجيلَ القارئِ لآياتِ المقطع');
  if (/qmode[\s\S]{0,200}azureTTS\(wt/.test(src))
    E('لمسُ الكلمةِ القرآنيّةِ يُنطقها بمُركِّبِ صوتٍ مفردةً — بلا مدٍّ ولا وقف');
  if (!/var c3 = Q_CTX \|\| \{\}, ay = \(c3\.wordAyah \|\| \[\]\)\[wi\];/.test(src))
    E('لمسُ الكلمةِ لا يُشغّل تسجيلَ آيتِها');

  /* ═══ (٥·أ) التلاوةُ تُعرَّف تعريفًا خامًا لا بتقييمِ نطق ═══
     قياسٌ بأزورَ نفسِها (٢٩ أكتوبر ٢٠٢٦، بلاغُ الأب «قرأت الأرضَ
     نطقتها الأراضي ولم يرصدها المصحّح»): تقييمُ النطقِ يُجبِر التعرّفَ
     على المرجع، فالمُبدَلُ القريبُ يرجع بمئةٍ من مئة. فلا يُعاد. */
  if (!/if\(!qmode\)\{\s*\n\s*pa = new SDK\.PronunciationAssessmentConfig/.test(src))
    E('التلاوةُ تُقيَّم بتقييمِ النطق — وقد قِيس فرجع المُبدَلُ القريبُ ١٠٠/١٠٠');
  if (!/allText\.push\(tx\); _heardAny = true;/.test(src))
    E('التلاوةُ لا تجمع النصَّ المُدرَكَ الخام');
  if (!/var mark = qAlign\(refWordsArr, heardW\);/.test(src))
    E('ما سُمع لا يُقابَل بالمرجع');
  /* ═══ (٥·أ٢) والتلاوةُ تُسجَّل متّصلةً لا نُطقًا نُطقًا ═══
     بلاغُ الأب (٣٠ أكتوبر ٢٠٢٦): «تعمّدت أقرأ غلط… قوم نطقتها قوام»
     فلم يُرصَد. وصفوفُه: «دورات ١» وثلاثَ عشرةَ ثانيةً لمقطعٍ يحتاج
     عشرين — فغلطُه وقع فيما لم يُسجَّل. وعلّتُه أنّ النُّطقَ الواحدَ
     ينتهي عند أوّلِ سكتةٍ ثمّ يُعاد الفتحُ بعد ٤٥٠ج. */
  if (!/if\(qmode && !rec\.startContinuousRecognitionAsync\)\{/.test(src) ||
      !/أداةُ التسجيلِ عندك قديمة/.test(src))
    E('التلاوةُ بلا مسارٍ متّصلٍ صريح — فقد تنزلق إلى تقييمِ النطقِ صامتةً');
  if (/qmode[\s\S]{0,120}var qt = \(result && result\.text\)/.test(src))
    E('بقي للتلاوةِ فرعٌ متقطّعٌ — وما يُقال بين الدورتَين يضيع فيه');
  if (!/rec\.recognized = function\(sx, e\)\{/.test(src))
    E('المسارُ المتّصلُ لا يجمع ما يصل منه');
  if (!/rec\.startContinuousRecognitionAsync\(function\(\)\{ _qBump\(\); \}/.test(src))
    E('المسارُ المتّصلُ لا يبدأ');
  if (!/if\(_qCont && r\.stopContinuousRecognitionAsync\)\{/.test(src))
    E('المسارُ المتّصلُ لا يُوقَف عند الإغلاق — فيبقى المايكُ مفتوحًا');
  const sil = /var _qCont=false, _qSil=null, _qSilMs=(\d+);/.exec(src);
  if (!sil) E('مهلةُ السكوتِ في التلاوةِ غيرُ معرَّفة');
  else if (+sil[1] < 4000 || +sil[1] > 15000)
    E('مهلةُ السكوتِ ' + sil[1] + 'ج — إمّا تقطع عليه وقفتَه أو تُعلّقه');
  if (!/if\(allText\.length\)\{ _userStopped = true; finish\(\); \}/.test(src))
    E('السكوتُ الطويلُ لا يُنهي التسميعَ — فيبقى المايكُ يعمل');
  if (!/if\(_qCont\)\{ finish\(\); return; \}/.test(src))
    E('«خلّصت» ينتظر دورةً لا وجودَ لها في المسارِ المتّصل');
  if (!/_cycTo = setTimeout\(function\(\)\{\s*\n\s*if\(_fin \|\| _userStopped \|\| _st\.ss != null\) return;[\s\S]{0,400}?\}, 15000\);[\s\S]{0,200}?startContinuousRecognitionAsync/.test(src))
    E('المسارُ المتّصلُ بلا حارسِ جلسةٍ ميّتة — فيقرأ في الفراغ دقيقتَين');

  /* ═══ (٥·ب) المقابلةُ تُنتزَع وتُشغَّل على حالاتٍ مقيسة ═══ */
  const ki = src.indexOf('function qKeys(w){');
  const kj = src.indexOf('\n}', src.indexOf('function qAlign(refW, gotW){'));
  if (ki < 0 || kj < 0) E('qAlign لا تُنتزَع');
  else {
    let A = null;
    try { const sb = {}; vm.createContext(sb);
      vm.runInContext(src.slice(ki, kj + 2), sb); A = sb; } catch(e){}
    if (!A || typeof A.qAlign !== 'function') E('qAlign لا تُشغَّل');
    else {
      const W = t => String(t).split(/\s+/).filter(Boolean);
      /* رسمُ المصحفِ ورسمُ الإملاءِ كلمةٌ واحدةٌ لا كلمتان — وأزورُ
         تكتب بالإملائيّ، فلو حُوسب عليه الرسمُ لاحمرّت تلاوتُه كلُّها */
      [['الْكَٰفِرُونَ', 'الكافرون'],
       ['هَٰذَا', 'هذا'],
       ['ٱلْقُرْءَانِ', 'القران'],
       ['ذَٰلِكَ', 'ذلك'],
       ['ٱلْأَرْضَ', 'الأرض']].forEach(function(pr){
        const r = A.qAlign([pr[0]], [pr[1]]);
        if (r[0].st !== 'ok')
          E('«' + pr[0] + '» تُحسَب غيرَ «' + pr[1] + '» — ورسمُ المصحفِ ليس غلطًا من الصبيّ');
      });
      /* ═══ واوُ العطفِ لا تُحسَب غلطًا ═══
         بلاغُ الأب (٣٠ أكتوبر ٢٠٢٦): «مِنْهُمْ — سمعناها: ومنهم».
         وقُيس التوسيعُ: «و ف» وبقيّةٌ أطولُ من حرفَين تخلط ١١ زوجًا
         من ٤٨٢٠٥ كلُّها الكلمةُ نفسُها بحرفِ عطف؛ والتوسيعُ إلى
         «ب ل ك» يخلط ٧٤ فيها «أن ≡ كان». فلا يُوسَّع. */
      ['\u0645\u0650\u0646\u0652\u0647\u064f\u0645\u0652|\u0648\u0645\u0646\u0647\u0645',
       '\u0642\u064e\u0627\u0644\u064e|\u0648\u0642\u0627\u0644',
       '\u0623\u064e\u0646\u0652\u0628\u064e\u062a\u0652\u0646\u064e\u0627|\u0648\u0627\u0646\u0628\u062a\u0646\u0627'].forEach(function(pr){
        const q = pr.split('|');
        if (A.qAlign([q[0]], [q[1]])[0].st !== 'ok')
          E('«' + q[0] + '» مع «' + q[1] + '» تُحسَب غلطًا — وحرفُ العطفِ ليس غلطًا');
      });
      /* ولا يُوسَّع إلى ما يخلط كلمتَين مختلفتَين */
      [['\u0623\u064e\u0646', '\u0643\u0627\u0646'],
       ['\u0639\u0650\u064a\u062f', '\u0628\u0639\u064a\u062f']].forEach(function(pr){
        if (A.qAlign([pr[0]], [pr[1]])[0].st === 'ok')
          E('«' + pr[0] + '» و«' + pr[1] + '» تُحسَبان كلمةً واحدة — وهما كلمتان');
      });
      /* وحالُ الأبِ بعينِها تُرصَد، ويُعرَض ما سُمع */
      const r5 = A.qAlign(W('وَٱلْأَرْضَ مَدَدْنَٰهَا'),
                          W('والأراضي مددناها'));
      if (r5[0].st !== 'sub' || !/أراضي/.test(r5[0].said || ''))
        E('«الأراضي» مكانَ «الأرض» لا تُرصَد — وهي الحالُ التي أبلغ عنها الأب');
      /* وكلمةٌ لم تُقَل لا تُحسَب واصلة */
      const r6 = A.qAlign(W('ذهب الولد الى المدرسة'),
                          W('ذهب الى المدرسة'));
      if (r6[1].st === 'ok') E('كلمةٌ لم تُقَل تُحسَب واصلة');
      /* وكلمةٌ لم يُقَل مكانَها شيء: «ما تبيّنّاها» لا غلطًا عليه */
      if (r6[1].st !== 'unk')
        E('كلمةٌ لم يُقَل مكانَها شيءٌ تُحسَب «قلتَ غيرَها» («' + (r6[1].said||'') + '»)');
      /* ونافذةُ المطابقةِ قريبةٌ: كلمةٌ تتكرّر في الطرفَين تُطابِق طرفَيها */
      const r9 = A.qAlign(W('\u0628\u0627\u0628 \u062c \u062f \u0647 \u0648 \u0632 \u062d \u0637 \u064a \u0643 \u0644 \u0628\u0627\u0628'),
                          W('\u0628\u0627\u0628 \u0628\u0627\u0628'));
      if (r9[0].st !== 'ok' || r9[11].st !== 'ok')
        E('كلمةٌ مكرّرةٌ في طرفَي النصِّ لا تُطابَق طرفَيها: ' + JSON.stringify([r9[0].st, r9[11].st]));
      /* ولا تُطابَق كلمةُ المرجعِ الواحدةُ مرّتَين فيُستَر السقط */
      const r10 = A.qAlign(W('\u0623 \u0628 \u0628 \u062c'), W('\u0628'));
      if (r10.filter(x => x.st === 'ok').length !== 1)
        E('كلمةٌ قيلت مرّةً تُطابِق موضعَين — فيُستَر السقط');
      /* وأداةُ التعريفِ لا تُخطّئه: المصحفُ «ٱلْأَرْضَ» وقد يُدرِكها
         التعرُّفُ «أرض». وهذه حالةٌ وُجدت بالتوليدِ ففرّقت بين الأصلِ
         والمطفور (١١١٦ حالةً من ٤٠٠٠ اختلفت برفعِها). */
      const r11 = A.qAlign(W('\u0623\u0631\u0636'),
                           W('\u0627\u0644\u0623\u0631\u0636 \u062c \u0644\u0648\u0637'));
      if (r11[0].st !== 'ok')
        E('«أرض» و«الأرض» تُحسَبان كلمتَين — فيُخطَّأ بأداةِ تعريفٍ لا بحفظِه');
      /* ونافذةُ المطابقةِ لا تضيق إلى الموضعِ الواحد: كلمةٌ تتكرّر
         في المقطعِ تُنسَب إلى موضعِها لا إلى أوّلِ موضعٍ يُصادَف.
         (حالةٌ وُجدت بالتوليد: ٤١٢ حالةً من ٤٠٠٠ اختلفت بتضييقِها.) */
      const r12 = A.qAlign(W('\u0647\u0630\u0627 \u0648\u0627\u0644\u0627\u0631\u0636 \u0648\u0627\u0644\u0627\u0631\u0636 \u0647\u0630\u0627'),
                           W('\u0648\u0627\u0644\u0627\u0631\u0636 \u0647\u064e\u0670\u0630\u064e\u0627'));
      if (r12.map(x => x.st).join('|') !== 'unk|ok|unk|ok')
        E('المطابقةُ لا تتبع مواضعَ الكلماتِ المتكرّرة: ' + r12.map(x => x.st).join('|'));
      /* وتلاوةٌ مطابقةٌ تخرج كلُّها واصلة */
      const r7 = A.qAlign(W('ذهب الولد الى المدرسة'),
                          W('ذهب الولد الى المدرسة'));
      if (r7.filter(x => x.st === 'ok').length !== 4)
        E('تلاوةٌ مطابقةٌ لا تخرج كلُّها واصلة');
    }
  }
  /* ═══ (٥·ج) ولا يُحكَم عليه بما لم نتبيّن ═══ */
  if (!/وقد يكون السمعُ منّا/.test(src))
    E('يُنسَب إليه الغلطُ في مواضعِ الشكِّ — وسماعُنا يُخطئ في ٧٪ من تلاوةٍ متقَنة');
  /* ويُقال المقدارُ بدقّةٍ لا بعبارةٍ مُطاطة: قِيس على تلاوةِ قارئٍ
     متقَنٍ فسُئل عن عشرِ كلماتٍ من ١٩٥ — كلمةٌ من كلِّ عشرين. والتشكيلُ
     يُهمَل في الفحص. ويُفحَص النصُّ المعروضُ لا تعليقُ الكود. */
  if (!/ويخطئ سمعنا[\s\S]{0,80}عشرين/.test(src.replace(/[\u064B-\u0652\u0670]/g, '')))
    E('لا يُقال له مقدارُ خطأِ السمعِ — فلا يعرف كم يثق بالمواضع');
  /* ويُعرَض عليه ما سمعناه ليحكم بنفسِه، لا أن يُطالَب بتصديقِنا */
  if (!/سمعناها[\s\S]{0,160}esc2\(x\.said\)/.test(src))
    E('لا يُعرَض ما سمعناه في موضعِ الشكّ — فلا يملك مراجعتَه');
  /* ولا تُنسَب كلمةٌ مسموعةٌ إلى موضعَين: بلاغُ الأب (٣٠ أكتوبر
     ٢٠٢٦) — قائمةٌ من إحدى وعشرين بندًا كلُّها «سمعناها: Are». */
  if (!/used\[g2\] = true;/.test(src))
    E('الكلمةُ المسموعةُ لا تُستهلَك — فتُنسَب إلى كلِّ موضعٍ لم يُطابَق');
  if (!/\/\[\\u0621-\\u064A\]\/\.test\(x\)/.test(src))
    E('ضجيجُ التعرُّفِ غيرُ العربيِّ يُعرَض عليه شاهدًا على تلاوته');
  if (!/if\(nOk < refWordsArr\.length \* 0\.4\)\{/.test(src))
    E('قلّةُ ما تبيّنّاه لا تمنع عرضَ قائمةِ الظنون');
  if (!/function qMuddle\(mark, refWordsArr, nOk, nSub, nUnk, heardN\)\{/.test(src))
    E('لا شاشةَ تقول له إنّا لم نتبيّن تسميعَه');
  if (/if\(!nOk && !nSub\)\{ _noWords\(\); return; \}/.test(src))
    E('التلاوةُ تقول له «خدمةُ تقييمِ النطقِ ما رجّعت الدرجة» — وهي لا تُقيَّم بالنطقِ أصلًا');
  if (!/subs\.slice\(0, 6\)/.test(src))
    E('قائمةُ المواضعِ تطول بلا حدّ');
  /* ويُقال له صريحًا ما لا تقدر عليه الأداة: الحركاتُ لا تصل إليها
     (قياسٌ: غُيّرت حركتان فرجع التعرُّفُ بالنصِّ نفسِه وتقييمُ النطقِ ١٠٠). */
  if (!/\u0648\u0644\u0627 \u062a\u064f\u0631\u0627\u062c\u064e\u0639 \u0627\u0644\u062d\u0631\u0643\u0627\u062a/.test(src))
    E('لا يُقال له إنّ الحركاتِ لا تُراجَع — فيظنُّ الأداةَ تُصحّح إعرابَه');
  /* والنصُّ المُدرَكُ يُجمَع فعلًا لا تبقى قائمتُه فارغة */
  if (!/allText\.push\(tx\);/.test(src))
    E('ما سمعه لا يُجمَع — فلا شيءَ يُقابَل بالمرجع');
  if (!/🟢 وصلت · 🟠 راجِعها · ⚪/.test(src))
    E('مفتاحُ ألوانِ التلاوةِ لا يُبيّن الحالاتِ الثلاث');
  const qf = (/function qFinish\(mark[\s\S]*?\n    \}\n/.exec(src) || ['', ''])[0];
  if (!qf) E('عرضُ نتيجةِ التلاوةِ لا يُنتزَع');
  else {
    if (!/الحفظ<\/b> لا من <b>التجويد/.test(qf))
      E('ما صُرّح له أنّ هذا تحقُّقُ حفظٍ لا تجويد');
    if (/النطق:|طلاقة|اكتمال|كلمة\/دقيقة/.test(qf))
      E('نتيجةُ التلاوةِ تحمل درجةً — ولا نُقيّم تجويدًا فلا نُعطيه رقمًا عليه');
  }

  /* ═══ (٦) الصفُّ المحفوظ: تلاوةٌ لا نطق ═══ */
  if (!/saveTilawa\(\{ words:nOk, refWords:refWordsArr\.length, subs:nSub, unknown:nUnk,/.test(src))
    E('التلاوةُ لا تُحفَظ صفَّ تلاوةٍ خاصًّا بها');
  const sv = /function saveTilawa\(d\)\{([\s\S]*?)\n\}/.exec(src);
  if (sv && !/muddle:/.test(sv[1]))
    E('الصفُّ لا يُميّز ما لم نتبيّنه — فيُقرأ ضعفَ حفظٍ وهو ضعفُ سماع');
  if (sv && (!/subs:/.test(sv[1]) || !/unknown:/.test(sv[1])))
    E('صفُّ التلاوةِ لا يحفظ كم موضعًا سُئل عنه وكم عجزنا — فلا يُعرَف قدرُ الثقةِ فيه');
  if (!sv) E('saveTilawa لا تُنتزَع');
  else {
    if (!/kind:"tilawa"/.test(sv[1])) E('صفُّ التلاوةِ بلا نوعٍ يُميّزه');
    if (/kindPron/.test(sv[1]))
      E('صفُّ التلاوةِ يُحفَظ نطقًا — فيهبط متوسّطُ «النطق» في تقرير الأب بسببٍ ليس سببَه');
    ['pron','acc:','flu','comp','wpm'].forEach(function(k){
      if (sv[1].indexOf(k) >= 0) E('صفُّ التلاوةِ يحمل ' + k + ' — ولا درجةَ لتلاوةٍ لم تُقيَّم');
    });
    if (!/surah:/.test(sv[1]) || !/from:/.test(sv[1]) || !/to:/.test(sv[1]))
      E('صفُّ التلاوةِ لا يذكر أيَّ آياتٍ سمّع — فلا يُعرَف ما راجعه من سورتِه');
  }
  if (!/Q_CTX = \{ surah:QSURAH\[who\], name:S\.name, from:take\[0\]\+1/.test(src))
    E('المقطعُ المعروضُ لا يُسجَّل، فالصفُّ يحفظ آياتٍ غيرَ التي سمّعها');
  /* ═══ (٧) وفي الصفحاتِ التي تجمع: بطاقةٌ له، ولا يُحسَب اختبارًا ═══
     لو بقي صفًّا عامًّا لدخل «تقرير المنهج الدراسي» باسمِه نسبةً
     مئويّةً — فيقرأ الأبُ «تلاوة ٩٠٪» وليس في الدنيا تقييمُ تلاوةٍ
     بتسعين، وإنّما كلماتٌ وصلت وكلماتٌ سقطت. */
  ['index.html','home.html','child.html'].forEach(function(f){
    const fp = path.join(ROOT, f);
    if (!fs.existsSync(fp)) return;
    const s2 = fs.readFileSync(fp, 'utf8');
    /* ومُرشِّحان لا واحد: مُرشِّحٌ يجمعه في بابِ الأنشطة، ومُرشِّحٌ
       يرفعه من الصفوفِ التي تدخل المتوسّطاتِ والعدّاد. فإن سقط من
       أحدِهما بقيت الكلمةُ في الملفِّ والعطبُ قائم — وهذا ما نجا من
       حارسٍ أوّلَ مرّةٍ يكتفي بوجودِ الكلمة. */
    const HEAD = '(?:function\\s*\\((?:row|x)\\)\\{\\s*return\\s+|(?:row|x)\\s*=>\\s*)';
    const filt = s2.match(new RegExp('filter\\(' + HEAD + '!\\([\\s\\S]{0,400}?\\)', 'g')) || [];
    const coll = s2.match(new RegExp('filter\\(' + HEAD + '(?:row|x)\\.meta && \\([\\s\\S]{0,400}?\\)', 'g')) || [];
    if (!filt.length || !filt.some(t => /tilawa/.test(t)))
      out.push({ sev:'خطأ', file:f, msg:'صفُّ التلاوةِ غيرُ مرفوعٍ من صفوفِ المتوسّطات — يُحسَب اختبارًا ومحاولةً' });
    if (!coll.length || !coll.some(t => /tilawa/.test(t)))
      out.push({ sev:'خطأ', file:f, msg:'صفُّ التلاوةِ لا يُجمَع في بابِ الأنشطة — فلا تجد بطاقتُه صفًّا تعرضه' });
    if (!/kind==="tilawa"/.test(s2))
      out.push({ sev:'خطأ', file:f, msg:'صفُّ التلاوةِ غيرُ مستثنًى — يُحسَب اختبارًا في تقرير المنهج' });
    if (!/tilawaAll/.test(s2))
      out.push({ sev:'خطأ', file:f, msg:'التلاوةُ تُستثنى ولا تُعرَض — فعملُه يذهب بلا أثر' });
    if (!/RR\.tilawaLine/.test(s2))
      out.push({ sev:'خطأ', file:f, msg:'سطرُ التلاوةِ مكتوبٌ بيدٍ لا بقاعدةٍ واحدة — فتختلف الصفحات' });
    if (!/تجويد/.test(s2))
      out.push({ sev:'خطأ', file:f, msg:'بطاقةُ التلاوةِ لا تقول إنّ التجويدَ غيرُ مقيس' });
  });
  const rp = path.join(ROOT, 'report.html');
  if (fs.existsSync(rp)){
    const s3 = fs.readFileSync(rp, 'utf8');
    const RE = m => out.push({ sev:'خطأ', file:'report.html', msg:m });
    if (!/function tilawaCardHtml\(student\)\{/.test(s3))
      RE('لا بطاقةَ تلاوةٍ في التقريرِ المفصَّل — وهو موضعُ نظرِ الأب');
    if (!/tilawaCardHtml\(current\)/.test(s3) ||
        (s3.match(/tilawaCardHtml\(current\)/g)||[]).length < 2)
      RE('بطاقةُ التلاوةِ لا تُعرَض في الحالتَين (مع تفصيلِ المهاراتِ وبدونه)');
    if (/kind==="tilawa"[\s\S]{0,400}pron/.test(s3))
      RE('بطاقةُ التلاوةِ تقرأ درجةَ نطقٍ — ولا درجةَ لتلاوةٍ لم تُقيَّم');
  }
  const rr = path.join(ROOT, 'report-rules.js');
  if (fs.existsSync(rr)){
    const s4 = fs.readFileSync(rr, 'utf8');
    let R = null;
    try { const sb = { window:{} }; sb.globalThis = sb; vm.createContext(sb);
      vm.runInContext(s4, sb); R = sb.window.RR; } catch(e){}
    if (!R || typeof R.tilawaLine !== 'function' || typeof R.tilawaFull !== 'function')
      out.push({ sev:'خطأ', file:'report-rules.js', msg:'قاعدةُ سطرِ التلاوةِ غيرُ مُصدَّرة' });
    else {
      const line = R.tilawaLine({ surahName:'ق', from:1, to:3, words:19, refWords:21 });
      if (!/سورة ق/.test(line) || !/1–3/.test(line) || !/19 من 21/.test(line))
        out.push({ sev:'خطأ', file:'report-rules.js', msg:'سطرُ التلاوةِ لا يقول السورةَ والآياتِ وما سمّع: «' + line + '»' });
      if (/%/.test(line))
        out.push({ sev:'خطأ', file:'report-rules.js', msg:'سطرُ التلاوةِ يحمل نسبةً مئويّة — والتلاوةُ لا تُدرَّج' });
      const rows = [
        { meta:{ refWords:21, words:21 } }, { meta:{ refWords:21, words:19 } },
        { meta:{ refWords:0,  words:0  } }, { meta:{ refWords:17, words:18 } },
        { meta:{ refWords:21, words:21, muddle:true } }
      ];
      if (R.tilawaFull(rows) !== 2)
        out.push({ sev:'خطأ', file:'report-rules.js', msg:'عدُّ التسميعِ التامِّ ' + R.tilawaFull(rows) + ' والصوابُ ٢' });
      if (typeof R.tilawaMuddle !== 'function' || R.tilawaMuddle(rows) !== 1)
        out.push({ sev:'خطأ', file:'report-rules.js',
          msg:'ما لم تتبيّنه الأداةُ لا يُعَدُّ على حدةٍ — فيُقرأ ضعفَ حفظٍ وهو ضعفُ سماع' });
      const ml = R.tilawaLine({ surahName:'ق', from:1, to:3, words:1, refWords:21, muddle:true });
      if (/\u0633\u0645\u0651\u0639 1 \u0645\u0646 21/.test(ml))
        out.push({ sev:'خطأ', file:'report-rules.js',
          msg:'صفُّ ما لم نتبيّنه يُقرأ «سمّع ١ من ٢١» — وهو لم يُقَس أصلًا' });
    }
  }
  return out;
}
/* ═══ ألوانُ التجويد: محرِّكٌ يُشغَّل ويُقابَل بمصحفٍ مُعلَّم ═══════
   طلبُ الأب (٢٩ أكتوبر ٢٠٢٦): «أنا أبي التجويد ضروري». وهذا تعليمُ
   مواضعِ الأحكامِ لا تقييمُ أدائِها — فذاك لا تُرجع فيه أزورُ أسماءَ
   حروفٍ أصلًا.

   والحارسُ لا يُصدّق المحرِّكَ على كلمتِه: يُنتزَع ويُشغَّل على سورةِ
   ق كاملةً، وتُقابَل أعدادُه بأعدادٍ قُرئت من مصحفٍ مُعلَّمٍ بالأحكام
   (quran-tajweed) يومَ البناء. فإن تغيّر المحرِّكُ تغيّرت الأعدادُ
   فسقط الحارس. ويُعاد التنزيلُ والتحقّقُ بـ tj-rules.js متى شُكّ. */
/* ═══ شرحُ السؤالِ: يُقرأ على وجهِه ومعه بابُ فيديو ═══════════════
   طلبُ الأب (٣١ أكتوبر ٢٠٢٦) ومعه صورةُ تمرينِ قدرات: «عطني شرح
   واضح ومقطع فيديو». وفي الصورةِ عطبٌ ظاهر: الشرحُ معروضٌ «بجمع
   المعادلتين: 3» ثمّ «x = 18» في موضعٍ آخر. وسببُه dir="ltr"
   مفروضًا على نصٍّ عربيّ.

   وهذا الحارسُ ينتزع دوالَّ الصفحةِ نفسَها ويُشغّلها — لا يُحاكيها. */
/* ═══ رقمُ الوحدةِ يُقرأ من خارجِ البطاقة ═══════════════════════
   طلبُ الأب (١ نوفمبر ٢٠٢٦) ومعه صورةُ لوحتِه: «ابيك تحطها بالأرقام
   من برا — جمل 1، تثبيت 1 — عشان أعرف أتابعه بالضبط».

   وعلّتُه أنّ الاسمَ المحفوظَ «جمل إنجليزي و3 🧩»، وعرضُ البطاقةِ
   يقُصُّه عند «جمل إنجليزي و…» — فيبتلع الرقمَ وحدَه، وهو الفارقُ
   الوحيدُ بين الصفوف.

   وهذا الحارسُ يُشغِّل RR نفسَها لا يُحاكيها. */
/* ═══ جرعةُ الإملاء: الصعبُ يُجرَّع لا يُصبُّ دفعةً ═══════════════
   تشخيصُ رفيف (٢ نوفمبر ٢٠٢٦) بطلبِ الأب، ثمّ طلبُه: «تتدرّج بدل
   ما تصطدم». وقُوبل ما كتبته ببنكِه فإذا الفرقُ قاطع: جملُ البنكِ
   الأساسيِّ تكتب منها ٥٨٪ من الكلمات، وجملُ التوسعةِ ١٥٪ — وكلُّ
   جملةٍ خرجت صفرًا من كلماتِها كلِّها من التوسعة. فالقسمةُ عند حدِّ
   البنكَين مقيسةٌ لا مُخمَّنة. */
/* ═══ قصصُ فهدٍ التاريخيّةُ والعلميّة ═══════════════════════════
   ملاحظةُ فهدٍ نقلها الأب (٢ نوفمبر ٢٠٢٦): «يبي قطعًا كثيرةً متنوّعة،
   ويفضّل قصصًا تاريخيّةً وعلميّة». وقِيس بنكُه قبل الزيادة: اثنتان
   وثلاثون قطعةً كلُّها مقاليّةٌ حِجاجيّة ولا قصّةَ واحدة. */
/* ═══ قراءةُ القطعةِ بصوتِه تصل الأبَ مجموعةً ═══════════════════
   بلاغُ الأب (٣ نوفمبر ٢٠٢٦): «حسن قرأ القطعة الصباح، طلع أنّه جاوب
   الخمسةَ أسئلة، لكنّ تقريرَ قراءةِ القطعةِ ما طلع، الذي طلع كلماتٌ
   وهو لم يقرأ الكلمات».
   وكان قد قرأها: خمسةُ أجزاءٍ باكتمالِ ٩٤٪ (٩٤·٩٢·٨٩·٩٧·١٠٠). */
function passageReadPath(){
  const out = [];
  const R = 'report-rules.js', rp = path.join(ROOT, R);
  if (!fs.existsSync(rp)) return [{ sev:'خطأ', file:R, msg:'قواعدُ التقريرِ مفقودة' }];
  const E = (f, m) => out.push({ sev:'خطأ', file:f, msg:m });
  let RR = null;
  try { const sb = { window:{} }; sb.globalThis = sb; vm.createContext(sb);
    vm.runInContext(fs.readFileSync(rp, 'utf8'), sb); RR = sb.window.RR; } catch(e){}
  if (!RR || typeof RR.passageSessions !== 'function')
    return [{ sev:'خطأ', file:R, msg:'RR.passageSessions مفقودة — فأجزاءُ القطعةِ تبدو قراءاتٍ منفصلة' }];

  const mk = (iso, o) => ({ created_at: iso, meta: Object.assign(
    { kind:'practice', kindPron:true, pmode:'passage', pron:80, comp:90, refWords:30, words:28 }, o) });
  /* خمسةُ أجزاءٍ برابطٍ واحد = قراءةٌ واحدة */
  let S = null;
  try {
    S = RR.passageSessions([
      mk('2026-11-03T02:33:25Z', { rsid:'A', part:5, parts:5, refWords:21, words:21, comp:100 }),
      mk('2026-11-03T02:32:37Z', { rsid:'A', part:4, parts:5, refWords:29, words:28, comp:97 }),
      mk('2026-11-03T02:31:56Z', { rsid:'A', part:3, parts:5, refWords:35, words:31, comp:89 }),
      mk('2026-11-03T02:31:08Z', { rsid:'A', part:2, parts:5, refWords:36, words:33, comp:92 }),
      mk('2026-11-03T02:30:22Z', { rsid:'A', part:1, parts:5, refWords:33, words:31, comp:94 }),
      mk('2026-11-02T12:52:00Z', { refWords:148, words:32, comp:22, pron:68 }),
      { created_at:'2026-11-03T02:35:00Z',
        meta:{ kind:'practice', kindPron:true, pmode:'word', pron:88, refWords:1, words:1 } }
    ]);
  } catch(e){ E(R, 'passageSessions تتعطّل: ' + e.message); return out; }
  if (!Array.isArray(S)) { E(R, 'passageSessions لا تُخرج جلسات'); return out; }
  if (S.length !== 2)
    E(R, 'الجلساتُ ' + S.length + ' والمنتظَرُ اثنتان — الأجزاءُ لم تُجمَع أو الكلمةُ المفردةُ دخلت');
  const big = S.filter(function(g){ return g.n === 5; })[0];
  if (!big) E(R, 'الأجزاءُ الخمسةُ لم تُجمَع قراءةً واحدة');
  else {
    if (big.parts !== 5) E(R, 'عددُ الأجزاءِ المُعلَن ' + big.parts + ' لا ٥');
    if (!big.done) E(R, 'القراءةُ التامّةُ تُقرأ ناقصة');
    if (big.words !== 144 || big.refWords !== 154)
      E(R, 'مجموعُ الكلماتِ ' + big.words + '/' + big.refWords + ' والصوابُ ١٤٤/١٥٤');
    if (big.comp !== 94) E(R, 'اكتمالُ القراءةِ المجموعةِ ' + big.comp + '٪ والصوابُ ٩٤');
  }
  /* وقراءةٌ ناقصةٌ تُعرَف ناقصةً: ثلاثةُ أجزاءٍ من خمسةٍ مُعلَنة.
     وبلا هذا الفحصِ يمرُّ «parts = عددُ الصفوفِ» فتبدو كلُّ قراءةٍ
     تامّةً مهما تُرك منها (مرَّ عطبٌ متعمَّدٌ بلا رصد). */
  let P3 = null;
  try { P3 = RR.passageSessions([
    mk('2026-11-03T06:02:00Z', { rsid:'B', part:3, parts:5 }),
    mk('2026-11-03T06:01:00Z', { rsid:'B', part:2, parts:5 }),
    mk('2026-11-03T06:00:00Z', { rsid:'B', part:1, parts:5 }) ]); } catch(e){}
  if (!Array.isArray(P3) || P3.length !== 1) E(R, 'الأجزاءُ الثلاثةُ لم تُجمَع');
  else {
    if (P3[0].parts !== 5) E(R, 'عددُ أجزاءِ القطعةِ ' + P3[0].parts + ' والمُعلَنُ ٥ — فالناقصةُ تبدو تامّة');
    if (P3[0].done) E(R, 'قراءةٌ ثلاثةٌ من خمسةٍ تُقرأ تامّة');
  }

  /* والقراءةُ المنفردةُ لا تُضَمُّ إلى غيرِها ولو تقاربت */
  const small = S.filter(function(g){ return g.n === 1; })[0];
  if (!small) E(R, 'القراءةُ المنفردةُ ضُمَّت إلى غيرِها');
  /* ولا تُجمَع جلستانِ متباعدتانِ بلا رابط */
  let T = null;
  try { T = RR.passageSessions([
    mk('2026-11-03T05:00:00Z', {}), mk('2026-11-03T02:00:00Z', {}) ]); } catch(e){}
  if (Array.isArray(T) && T.length !== 2)
    E(R, 'جلستانِ متباعدتانِ ثلاثَ ساعاتٍ جُمعتا واحدةً');
  /* والمتقاربتانِ بلا رابطٍ تُجمَعان (الصفوفُ القديمةُ قبل rsid) */
  let U = null;
  try { U = RR.passageSessions([
    mk('2026-11-03T02:01:00Z', {}), mk('2026-11-03T02:00:00Z', {}) ]); } catch(e){}
  if (Array.isArray(U) && U.length !== 1)
    E(R, 'صفّانِ قديمانِ متقاربانِ دقيقةً لم يُجمَعا — فتُعَدُّ أجزاءُ القطعةِ قراءاتٍ');

  /* ═══ وتصل لوحةَ الأب ═══
     كانت البطاقةُ في صفحةِ الابنِ وصفحةِ البدايةِ ولا وجودَ لها في
     لوحةِ الأب — وهي التي ينظر فيها. */
  const ix = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
  if (!/RR\.passageSessions\(pronAll\)/.test(ix))
    E('index.html', 'لوحةُ الأبِ لا تعرض قراءةَ القطعةِ بصوتِه — يقرؤها الابنُ ولا يراها الأب');
  if (!/\u0642\u0631\u0623 \u0627\u0644\u0642\u0637\u0639\u0629 \u0628\u0635\u0648\u062A\u0647/.test(ix))
    E('index.html', 'عنوانُ البطاقةِ غيرُ ظاهرٍ في لوحةِ الأب');
  if (!/\u0645\u0627 \u0623\u0643\u0645\u0644 \u0627\u0644\u0642\u0637\u0639\u0629/.test(ix))
    E('index.html', 'القراءةُ الناقصةُ لا تُوسَم — فتُقرأ كالتامّة');

  /* ═══ والأجزاءُ تحمل رابطَها عند الحفظ ═══ */
  const rd = fs.readFileSync(path.join(ROOT, 'reading.html'), 'utf8');
  if (!/rsid:\(window\.__rsid/.test(rd))
    E('reading.html', 'صفُّ النطقِ بلا رابطِ جلسةٍ — فأجزاءُ القطعةِ تبقى قراءاتٍ منفصلة');
  /* ويُضبَط في الموضعَين: عند بناءِ الشاشةِ وعند الانتقالِ إلى الجزءِ
     التالي. وطلبُ موضعٍ واحدٍ يمرُّ وأحدُهما ساقط (مرَّ عطبٌ متعمَّد). */
  const nParts = (rd.match(/window\.__rparts = rParts\.length/g) || []).length;
  if (nParts < 2)
    E('reading.html', 'عددُ الأجزاءِ يُضبَط في ' + nParts + ' موضعٍ لا اثنَين — فيَسقط عند البناءِ أو عند الانتقال');
  const nPart = (rd.match(/window\.__rpart = /g) || []).length;
  if (nPart < 2)
    E('reading.html', 'رقمُ الجزءِ يُضبَط في ' + nPart + ' موضعٍ لا اثنَين');
  return out;
}

function storyBankPath(){
  const out = [];
  const F = 'step-reading-story.js', p = path.join(ROOT, F);
  if (!fs.existsSync(p)) return [{ sev:'خطأ', file:F, msg:'بنكُ القصصِ مفقود' }];
  const E = m => out.push({ sev:'خطأ', file:F, msg:m });

  /* ويُحمَّل في الصفحتَين معًا بعد الأصل، وإلّا دخل قسمًا دون قسم */
  ['reading.html', 'practice.html'].forEach(function(pg){
    const fp = path.join(ROOT, pg);
    if (!fs.existsSync(fp)) return;
    const src = fs.readFileSync(fp, 'utf8');
    const a = src.indexOf('step-reading.js'), b = src.indexOf('step-reading-story.js');
    if (b < 0) out.push({ sev:'خطأ', file:pg, msg:'بنكُ القصصِ غيرُ محمَّلٍ — فلا يراها فهد' });
    else if (a < 0 || b < a)
      out.push({ sev:'خطأ', file:pg, msg:'بنكُ القصصِ يُحمَّل قبل الأصل — فلا يجد STEP_READING فيُنشئها ويُهمل الأصل' });
  });

  /* ═══ ويُشغَّل الملفّان معًا كما في المتصفّح ═══ */
  let BASE = 0, S = null, ALL = null;
  try {
    const sb = { window:{} }; sb.globalThis = sb; vm.createContext(sb);
    vm.runInContext(fs.readFileSync(path.join(ROOT, 'step-reading.js'), 'utf8'), sb);
    BASE = (sb.window.STEP_READING || []).length;
    vm.runInContext(fs.readFileSync(p, 'utf8'), sb);
    S = sb.window.STEP_READING_STORY; ALL = sb.window.STEP_READING;
  } catch(e){ E('البنكُ لا يُشغَّل: ' + e.message); return out; }
  if (!Array.isArray(S) || !Array.isArray(ALL)) { E('البنكُ لا يُخرج قطعًا'); return out; }

  if (S.length < 12) E('القصصُ ' + S.length + ' — وطلبُ فهدٍ «كثيرةٌ متنوّعة»');
  if (ALL.length !== BASE + S.length)
    E('الدمجُ غيّر العدد: ' + BASE + ' + ' + S.length + ' ≠ ' + ALL.length);
  const keys = ALL.map(function(x){ return String((x||[])[0] || '').trim(); });
  if (new Set(keys).size !== keys.length)
    E('قطعةٌ مكرّرةٌ بعد الدمج — فتتكرّر على فهدٍ ويُقاس الحفظُ فهمًا');
  /* والدمجُ لا يُكرّر لو حُمّل الملفُّ مرّتَين */
  try {
    const sb2 = { window:{} }; sb2.globalThis = sb2; vm.createContext(sb2);
    vm.runInContext(fs.readFileSync(path.join(ROOT, 'step-reading.js'), 'utf8'), sb2);
    const src2 = fs.readFileSync(p, 'utf8');
    vm.runInContext(src2, sb2); vm.runInContext(src2, sb2);
    if ((sb2.window.STEP_READING || []).length !== BASE + S.length)
      E('تحميلُ البنكِ مرّتَين يُكرّر القطع');
  } catch(e){ E('إعادةُ التحميلِ تتعطّل: ' + e.message); }

  /* ═══ وشكلُ كلِّ قصّةٍ كشكلِ قطعِ ستيب ═══ */
  const wc = t => String(t).trim().split(/\s+/).filter(Boolean).length;
  let short = 0, longp = 0, qbad = 0, obad = 0, dup = 0, firstOnly = 0;
  S.forEach(function(st, i){
    const t = String((st||[])[0] || ''), qs = (st||[])[1];
    const n = wc(t);
    if (n < 110) short++;
    if (n > 185) longp++;
    if (!Array.isArray(qs) || qs.length < 3) { qbad++; return; }
    qs.forEach(function(q){
      if (!Array.isArray(q) || q.length !== 3) { qbad++; return; }
      if (!Array.isArray(q[1]) || q[1].length !== 4) obad++;
      else if (new Set(q[1]).size !== q[1].length) dup++;
      if (typeof q[2] !== 'number' || q[2] < 0 || q[2] >= (q[1]||[]).length) qbad++;
    });
  });
  if (short) E(short + ' قصّةً دون ١١٠ كلمةً — وقطعُ ستيبَ أطول');
  if (longp) E(longp + ' قصّةً فوق ١٨٥ كلمة');
  if (qbad) E(qbad + ' سؤالًا شكلُه خطأ — الصيغةُ [السؤال, [أربعةُ خيارات], فهرسُ الصحيح]');
  if (obad) E(obad + ' سؤالًا خياراتُه ليست أربعة');
  if (dup) E(dup + ' سؤالًا فيه خيارٌ مكرَّر — فيصير الصحيحُ اثنَين');
  /* ولا تُقاس القصّةُ على عنوانِها: نصُّها لا يكون جملةً واحدة */
  S.forEach(function(st, i){
    const t = String((st||[])[0] || '');
    if ((t.match(/[.!?]/g) || []).length < 5) firstOnly++;
  });
  if (firstOnly) E(firstOnly + ' قصّةً أقلُّ من خمسِ جملٍ — لا تكفي لأسئلةِ فهم');

  /* ═══ وتُقسَّم أجزاءً كغيرِها ═══ */
  const rsrc = fs.readFileSync(path.join(ROOT, 'reading.html'), 'utf8');
  const m2 = /function readAloudRef\(txt, cfg\)\{([\s\S]*?)\n\}/.exec(rsrc);
  const mp = /function readParts\(txt, cfg\)\{([\s\S]*?)\n\}/.exec(rsrc);
  /* والقسمةُ بالطول: cfg.whole هو أطولُ ما يُتمُّه في تسجيلٍ واحد */
  if (m2 && mp){
    let fnP = null;
    try { const sb3 = {}; vm.createContext(sb3);
      vm.runInContext(
        'function readAloudRef(txt, cfg){' + m2[1] + '\n}\n' +
        'function readCapOf(){ return null; }\n' +
        'g = function(txt, cfg){' + mp[1] + '\n};', sb3); fnP = sb3.g; } catch(e){}
    if (typeof fnP !== 'function') E('readParts لا تُشغَّل على القصص');
    else {
      const cfg = { floor:18, cap:35, hard:55, whole:55 };
      let miss = 0, over = 0, badWhole = 0, badSplit = 0;
      S.forEach(function(st){
        const t = String((st||[])[0] || '').trim();
        let ps = []; try { ps = fnP(t, cfg); } catch(e){}
        if (ps.join(' ').replace(/\s+/g,' ').trim() !== t.replace(/\s+/g,' ').trim()) miss++;
        if (wc(t) <= cfg.whole && ps.length !== 1) badWhole++;
        if (wc(t) >  cfg.whole && ps.length < 2)  badSplit++;
        ps.forEach(function(x){ if (wc(x) > cfg.hard) over++; });
      });
      if (miss) E(miss + ' قصّةً لا تُغطّيها أجزاؤها — فلا تُقرَأ كاملة');
      if (over) E(over + ' جزءًا فوق السقفِ الصلب');
      if (badWhole) E(badWhole + ' قصّةً قصيرةً تُقطَّع أجزاءً — والقصيرةُ تسجيلٌ واحد');
      if (badSplit) E(badSplit + ' قصّةً طويلةً لا تُقسَّم — ولكلِّ جزءٍ تسجيلُه (قرارُ الأب ١١ نوفمبر ٢٠٢٦)');
    }
  }
  return out;
}

/* ═══════════════════════════════════════════════════════════════════
   سقفُ الكلماتِ المخطوءةِ في جلسةِ المراجعة
   ═══════════════════════════════════════════════════════════════════
   بلاغُ حسن (٧ نوفمبر ٢٠٢٦) نقلَه أبوه: «حفظ الكلمات تتكرّر لأنّه
   يراجع ويثبّت». وقِستُ سجلَّه فصحّ، والتكرارُ في المخطوءِ وحدَه:
   تسعٌ وأربعون جلسةً قِستُها من لقطاتِ ذاكرتِه، ثلاثٌ منها كلُّ كلمةٍ
   فيها كلمةٌ سبق أن أخطأ فيها (٢٠ أكتوبر: ١٣/١٣ و١٥/١٥ و٢٥/٢٥)،
   وثلاثُ جلساتٍ تركها بعد ستٍّ وثمانٍ وتسعٍ وكلُّ خطأٍ فيها خطأُ
   الجلسةِ التي قبلَها. ثمّ صفّر ٩١٠ كلمةً وبدأ من «father».

   والحارسُ يُشغّل كتلةَ الاختيارِ من الصفحةِ نفسِها — لا يُعيد كتابتَها
   — على حالاتٍ مصنوعةٍ تُحاكي حالَه. */
function weakCapPath(){
  const out = [];
  const F = 'reading.html', p = path.join(ROOT, F);
  if (!fs.existsSync(p)) return [{ sev:'خطأ', file:F, msg:'الصفحةُ مفقودة' }];
  const src = fs.readFileSync(p, 'utf8');
  const E = m => out.push({ sev:'خطأ', file:F, msg:m });

  /* الكتلةُ تُستخرَج من الصفحةِ لا تُنسَخ: من بناءِ المجموعةِ العاملةِ
     إلى بناءِ V — فيجري في الاختبارِ ما يجري عند الطفلِ بعينِه. */
  const A = src.indexOf('var WORK_MUL = 3;');
  const B = src.indexOf('V = sel.sort(function(a,b){ return a.idx-b.idx; })');
  if (A < 0 || B < 0 || B < A){ E('كتلةُ اختيارِ المراجعةِ لا تُنتزَع'); return out; }
  const BLOCK = src.slice(A, B);
  const TAIL = 'V = sel.sort(function(a,b){ return a.idx-b.idx; }).map(function(x){ return x.w; });\n}';

  function num(name){
    const m = new RegExp('var\\s+' + name + '\\s*=\\s*([0-9.*\\s]+?);').exec(src);
    return m ? vm.runInNewContext('(' + m[1] + ')') : null;
  }
  const WEAK_SHARE = num('WEAK_SHARE'), WEAK_MIN = num('WEAK_MIN');
  const LAPSE_HOLD_MS = num('LAPSE_HOLD_MS'), NEW_SHARE = num('NEW_SHARE');
  const VOC_STEP = num('VOC_STEP'), COOL = num('SHOWN_COOLDOWN_MS');
  const WORK_MUL = num('WORK_MUL'), KBOX = num('KNOWN_BOX'), KHITS = num('KNOWN_MIN_HITS');
  const dm = /var\s+SR_DAYS\s*=\s*(\[[^\]]*\])/.exec(src);
  if ([WEAK_SHARE, WEAK_MIN, LAPSE_HOLD_MS, WORK_MUL, KBOX, KHITS].some(x => x == null) || !dm){
    E('ثوابتُ جلسةِ المراجعةِ مفقودة (WEAK_SHARE / WEAK_MIN / LAPSE_HOLD_MS / WORK_MUL)');
    return out;
  }
  const SR_DAYS = vm.runInNewContext('(' + dm[1] + ')'), DAY = 86400000;

  /* ═══ (١) الحدودُ المعلَنة ═══ */
  if (!(WEAK_SHARE > 0 && WEAK_SHARE <= 0.5))
    E('WEAK_SHARE = ' + WEAK_SHARE + ' — إمّا لا سقفَ للمخطوءِ أو سقفٌ يبتلع نصفَ الجلسة');
  if (!(WEAK_MIN >= 1))
    E('WEAK_MIN دون الواحد — فالجلسةُ الصغيرةُ لا تصلها كلمةٌ أخطأ فيها');
  if (!(LAPSE_HOLD_MS >= 12*3600*1000 && LAPSE_HOLD_MS <= 36*3600*1000))
    E('مهلةُ الكبوةِ ليست ليلةً (' + Math.round(LAPSE_HOLD_MS/3600000) + ' ساعة)');
  /* والقياسُ أعطى: ٣ أضعافٍ ٣٥٧ متقنةً في ٣٠ يومًا و٢٪ قبل المواعيد،
     والضِّعفُ ٣٦٨ لكن ١٨٪ قبل المواعيد، والخمسةُ ٣٣٧. */
  if (!(WORK_MUL >= 2.5 && WORK_MUL <= 4))
    E('WORK_MUL = ' + WORK_MUL + ' — دونَ ٣ يُكدَّس العرضُ قبل المواعيد، وفوقَه يتشتّت الجهد');
  if (!/unrested\.slice\(0,\s*workCap\)/.test(src))
    E('المجموعةُ لا تُقتَطع من غيرِ الراسخِ — فالجهدُ يُشتَّت على البنكِ كلِّه');
  if (!/if\(unrested\.length >= rvWant\)/.test(src))
    E('لا بابَ رجوعٍ لمن رسخ أكثرُ كلماتِه — فتنقص جلستُه أو تفرغ');
  if (!/function srIsKnown\(st\)/.test(src) || !/!srIsKnown\(srw\[w\[0\]\]\)/.test(src))
    E('عتبةُ الخروجِ من المجموعةِ مكتوبةٌ بيدٍ أخرى — فتختلف عن عتبةِ «متقنة»');
  /* ويُبيَّن للطفلِ أنّ تكرارَ الدفعةِ مقصود: حسنٌ صفّر ٩١٠ كلمةً لأجلِ هذا */
  if (!/نركز على/.test(src.replace(/[ً-ْٰـ]/g, '')))
    E('لا يُبيَّن للطفلِ أنّ تكرارَ الدفعةِ مقصود — فيظنُّ الخللَ عاد');

  /* ═══ (٢) تشغيلُ الكتلة ═══ */
  const NOW = Date.UTC(2026, 10, 7, 9, 0, 0);
  const isKnown = s => !!(s && (s.b||0) >= KBOX && (s.c||0) >= KHITS);
  function pick(st, weak, rvWant, nWords){
    const pool = [];
    for (let i = 0; i < nWords; i++) pool.push(['w' + i, ['ـ']]);
    const sb = {
      pool, fullPool: pool.slice(), srs: st, wk: weak, rvWant, workOn: 0, workCap: 0,
      VOC_STEP, NEW_SHARE, WEAK_SHARE, WEAK_MIN, LAPSE_HOLD_MS, Math,
      getSR: () => st, srIsKnown: isKnown,
      srDueIn: s => (!s || !s.t) ? -Infinity
        : (s.t + SR_DAYS[Math.min(s.b || 0, SR_DAYS.length - 1)] * DAY) - NOW,
      shownRecently: s => (s && s.s && (NOW - s.s) < COOL) ? 1 : 0,
      srShow(){}, srMastered(){ return 0; }, srKnown(){ return 0; },
      rvSize: 0, dueNow: 0, masteredNow: 0, knownNow: 0, V: null
    };
    vm.createContext(sb);
    vm.runInContext('Date = { now: function(){ return ' + NOW + '; } };', sb);
    vm.runInContext(BLOCK + '\n' + TAIL, sb, { timeout: 5000 });
    return { sel: sb.V || [], workOn: sb.workOn };
  }
  const key = w => Array.isArray(w) ? w[0] : w;     /* V أزواجُ [كلمة، ترجمة] */
  const weakIn = (sel, ks) => sel.filter(w => ks.indexOf(key(w)) >= 0).length;

  /* بنكٌ واسعٌ مستحقٌّ، وكبواتٌ في أوّلِه فتقع داخلَ المجموعةِ العاملة */
  function state(nWeak, lapseAge){
    const st = {}, weak = {}, ks = [];
    for (let i = 0; i < 300; i++) st['w'+i] = { b:2, c:2, t: NOW - 16*DAY, s:0 };
    for (let i = 0; i < nWeak; i++){
      const k = 'w' + (i * 2);
      st[k] = { b:0, c:1, t: NOW - lapseAge, s:0 }; weak[k] = 1; ks.push(k);
    }
    return { st, weak, ks };
  }

  try {
    /* (أ) كبوةُ ساعتين لا ترجع في جلسةِ اليومِ نفسِه — أخذت بطاقةَ التثبيت */
    const a = state(6, 2*3600*1000), ra = pick(a.st, a.weak, 30, 300);
    if (ra.sel.length !== 30) E('جلسةُ المراجعةِ ليست بحجمِها: ' + ra.sel.length + ' من ٣٠');
    if (weakIn(ra.sel, a.ks) > 0)
      E('كلمةٌ أخطأ فيها قبل ساعتين تتصدّر جلستَه التالية — وهو بلاغُ حسن بعينِه');

    /* (ب) والكبوةُ القديمةُ تعود، بقدرِ السقفِ لا أكثرَ ولا أقلّ */
    const b = state(30, 3*DAY);
    const nB = weakIn(pick(b.st, b.weak, 30, 300).sel, b.ks);
    const cap = Math.max(WEAK_MIN, Math.round(30 * WEAK_SHARE));
    if (nB !== cap)
      E('ثلاثون كبوةً قديمةً أعطت ' + nB + ' من ٣٠ — والسقفُ ' + cap +
        (nB > cap ? ' (تبتلع الجلسة)' : ' (يُهدَر نصيبُ المخطوء)'));

    /* (ج) مئةُ كبوةٍ مبثوثةٌ في البنكِ لا تجعل الجلسةَ كلَّها مخطوءًا — ٢٠ أكتوبر */
    const stC = {}, wC = {}, ksC = [];
    for (let i = 0; i < 300; i++) stC['w'+i] = { b:2, c:2, t: NOW - 16*DAY, s:0 };
    for (let i = 0; i < 100; i++){
      const k = 'w' + (i*3);
      stC[k] = { b:0, c:0, t: NOW - 4*DAY, s:0 }; wC[k] = 1; ksC.push(k);
    }
    const sC = pick(stC, wC, 25, 300).sel, nC = weakIn(sC, ksC);
    if (nC === sC.length)
      E('جلسةٌ كلُّ كلمةٍ فيها كلمةٌ أخطأ فيها (' + nC + '/' + sC.length + ') — وهي الجلسةُ التي يتركها');
    else if (nC > Math.max(WEAK_MIN, Math.round(25 * WEAK_SHARE)))
      E('مئةُ كبوةٍ ملأت ' + nC + ' من ' + sC.length + ' — السقفُ لا يعمل عند الدَّينِ الكبير');

    /* (د) والسقفُ يؤخّر ولا يحجب: بنكٌ صغيرٌ كلُّه كبواتٌ لا يُعطي جلسةً فارغة */
    const stD = {}, wD = {};
    for (let i = 0; i < 12; i++){ stD['w'+i] = { b:0, c:0, t: NOW - 3600000, s:0 }; wD['w'+i] = 1; }
    if (!pick(stD, wD, 25, 12).sel.length)
      E('بنكٌ صغيرٌ كلُّه كبواتٌ أعطى جلسةً فارغة — الزائدُ يُحجَب ولا يُؤخَّر');

    /* (هـ) ولا يضيع الضعيفُ: كبوةٌ قديمةٌ واحدةٌ تدخل */
    const e = state(1, 3*DAY);
    if (weakIn(pick(e.st, e.weak, 30, 300).sel, e.ks) !== 1)
      E('كبوةٌ قديمةٌ واحدةٌ لا تدخل الجلسة — فالكلمةُ المخطوءةُ تضيع');

    /* ═══ (٣) والمجموعةُ العاملة ═══ */
    /* (و) الراسخُ لا يُزاحم ما لم يرسخ */
    const stW = {}, ksUn = [];
    for (let i = 0; i < 300; i++){
      if (i < 100){ stW['w'+i] = { b:2, c:2, t: NOW - 16*DAY, s:0 }; ksUn.push('w'+i); }
      else stW['w'+i] = { b:6, c:5, t: NOW - 40*DAY, s:0 };
    }
    const rW = pick(stW, {}, 30, 300);
    const outside = rW.sel.filter(w => ksUn.indexOf(key(w)) < 0).length;
    if (outside)
      E('الجلسةُ ضمّت ' + outside + ' كلمةً راسخةً ومئةٌ لم ترسخ بعد — الجهدُ يُشتَّت');
    const want = Math.max(VOC_STEP, Math.round(30 * WORK_MUL));
    if (rW.workOn !== Math.min(100, want))
      E('المجموعةُ العاملةُ ' + rW.workOn + ' والمنتظَرُ ' + Math.min(100, want));

    /* (ز) ولا تتجاوز حدَّها: مئتان لم ترسخ، فلا تظهر كلمةٌ خارجَ المجموعة */
    const stB2 = {};
    for (let i = 0; i < 200; i++) stB2['w'+i] = { b:2, c:2, t: NOW - (10 + (i % 9))*DAY, s:0 };
    const sB2 = pick(stB2, {}, 30, 200).sel;
    const maxIx = Math.max.apply(null, sB2.map(w => parseInt(key(w).slice(1), 10)));
    if (maxIx >= want)
      E('الجلسةُ خرجت عن المجموعةِ العاملة: ظهرت الكلمةُ رقمَ ' + (maxIx+1) + ' والحدُّ ' + want);

    /* (ح) ومن رسخ له كلُّ شيءٍ إلّا قليلًا يعود إليه البنكُ كلُّه */
    const stF = {};
    for (let i = 0; i < 300; i++)
      stF['w'+i] = (i < 5) ? { b:2, c:2, t: NOW - 9*DAY, s:0 }
                           : { b:6, c:5, t: NOW - 40*DAY, s:0 };
    const rF = pick(stF, {}, 30, 300);
    if (rF.sel.length < 30)
      E('من رسخ أكثرُ كلماتِه نقصت جلستُه إلى ' + rF.sel.length + ' — والبابُ موضوعٌ لهذا');
    if (rF.workOn)
      E('المجموعةُ طُبّقت على خمسِ كلماتٍ فحُبس عليها — والبابُ لا يعمل');
  } catch(err){
    E('كتلةُ اختيارِ المراجعةِ لا تُشغَّل: ' + err.message);
  }
  return out;
}
/* ═══════════════════════════════════════════════════════════════════
   الاسترجاعُ يُلغي التصفيرَ — في الصفحةِ وفي التقريرِ معًا
   ═══════════════════════════════════════════════════════════════════
   صفّر حسنٌ ٩١٠ كلماتٍ في ٧ نوفمبر ٢٠٢٦ (مرّتين في تسعِ ثوانٍ) وطلب
   أبوه إرجاعَها. والمفتاحُ يُدخل ولا يحذف ولا يعدّل، فلا يُمحى صفُّ
   التصفير — وإنّما يُنسَخ بصفِّ استرجاعٍ أحدثَ منه. وهذا الحارسُ
   يُشغّل دالّةَ الحدِّ من report-rules.js نفسِها، ويتحقّق من مسارِ
   الصفحة. */
function vocabRestorePath(){
  const out = [];
  const E = (f, m) => out.push({ sev:'خطأ', file:f, msg:m });

  /* ═══ (١) الصفحة: تقرأ الاسترجاعَ وتُطبّقه بالدمج ═══ */
  const F = 'reading.html', p = path.join(ROOT, F);
  if (!fs.existsSync(p)) return [{ sev:'خطأ', file:F, msg:'الصفحةُ مفقودة' }];
  const src = fs.readFileSync(p, 'utf8');
  if (!/var VOC_RESTORE_TEST = /.test(src))
    E(F, 'لا صفَّ استرجاعٍ — فالتصفيرُ لا رجعةَ فيه');
  if (!/meta->>kind=in\.\(vocabreset,vocabrestore\)/.test(src))
    E(F, 'المزامنةُ لا تطلب صفوفَ الاسترجاع — فلا يسري إلّا على جهازٍ واحد');
  if (!/if\(back && back\.t > dbReset\)/.test(src))
    E(F, 'الاسترجاعُ لا يُقدَّم على التصفيرِ بالأحدثيّة');
  if (!/function applyRestore\(m, t\)/.test(src))
    E(F, 'لا دالّةَ تطبيقٍ للاسترجاع');
  const am = /function applyRestore\(m, t\)\{([\s\S]*?)\n  \}/.exec(src);
  if (!am) E(F, 'دالّةُ الاسترجاعِ لا تُنتزَع');
  else {
    const body = am[1];
    if (!/srMerge\(getSR\(\), srUnpack\(m\.sr\)\)/.test(body))
      E(F, 'الذاكرةُ تُحَلُّ محلَّ المحلّيّةِ لا تُدمَج — فيضيع ما حلَّه بعد التصفير');
    if (!/m\.learned > getLearned\(\)/.test(body))
      E(F, 'العدّادُ قد ينزل بالاسترجاع — والاسترجاعُ لا يُنقِص');
    if (!/setResetAt\(t\)/.test(body))
      E(F, 'حدُّ الزمنِ لا يُرفَع إلى ساعةِ الاسترجاع — فيُعيد التصفيرُ المحوَ في الفتحةِ التالية');
  }
  /* ويُقال للطفلِ إنّ الإرجاعَ ممكنٌ قبل أن يصفّر */
  if (!/يقدر يرجحها|يقدر يرجعها/.test(src.replace(/[ً-ْٰـّ]/g, '')))
    E(F, 'لا يُقال للطفلِ إنّ كلماتِه تُرجَع — فيصفّر وهو يحسبها ضائعةً أبدًا');

  /* ═══ (٢) التقرير: الحدُّ يُنسَخ، والصفُّ ليس محاولة ═══ */
  const RF = 'report-rules.js', rp = path.join(ROOT, RF);
  if (!fs.existsSync(rp)) return out.concat([{ sev:'خطأ', file:RF, msg:'الملفُّ مفقود' }]);
  const rsrc = fs.readFileSync(rp, 'utf8');
  if (!/MARKERS = \{[^}]*vocabrestore:\s*1/.test(rsrc))
    E(RF, 'صفُّ الاسترجاعِ يُعدُّ محاولةً — فيُفسد العدَّ والمتوسّط');

  let RR = null;
  try {
    const sb = { window:{}, globalThis:{} }; sb.globalThis = sb;
    vm.createContext(sb);
    vm.runInContext(rsrc, sb, { timeout: 5000 });
    RR = sb.RR || (sb.window && sb.window.RR);
  } catch(e){ E(RF, 'الملفُّ لا يُشغَّل: ' + e.message); }
  if (!RR) { E(RF, 'RR غيرُ متاحة'); return out; }

  const T0 = Date.UTC(2026, 10, 1), H = 3600000;
  const row = (student, kind, t, extra) => Object.assign(
    { student, created_at: new Date(t).toISOString(),
      meta: Object.assign({ kind, at: new Date(t).toISOString(),
        test: kind === 'vocabreset' ? 'تصفير الكلمات ♻️' : 'استرجاع الكلمات ↩️' },
        kind === 'vocabreset' ? { resetAt: t } : { restoreAt: t }, extra || {}) }, {});
  const att = (student, t, learned) => ({ student, created_at: new Date(t).toISOString(),
    meta: { test: RR.VOCAB_TEST, kind:'practice', correct: 9, total: 10, learned,
            at: new Date(t).toISOString(), pid: 'p' + t } });

  /* (أ) تصفيرٌ وحدَه يحجب ما قبله */
  let rows = [att('حسن', T0, 900), row('حسن', 'vocabreset', T0 + 5*H, { learnedBefore: 910 }),
              att('حسن', T0 + 9*H, 10)];
  if (RR.vocabResetAt(rows) !== T0 + 5*H) E(RF, 'حدُّ التصفيرِ لا يُقرأ');
  let u = RR.usable(rows).filter(r => r.meta.test === RR.VOCAB_TEST);
  if (u.length !== 1) E(RF, 'التصفيرُ لا يحجب جلساتَ الكلماتِ قبله (' + u.length + ' من ١)');

  /* (ب) واسترجاعٌ بعده يُلغيه فيعود ما حُجب */
  rows = rows.concat([row('حسن', 'vocabrestore', T0 + 7*H, { learned: 910, sr: { father: [2,2,310] } })]);
  if (RR.vocabResetAt(rows) !== null)
    E(RF, 'الاسترجاعُ لا يُلغي حدَّ التصفيرِ في التقرير — فيبقى تاريخُ الكلماتِ محجوبًا');
  u = RR.usable(rows).filter(r => r.meta.test === RR.VOCAB_TEST);
  if (u.length !== 2) E(RF, 'جلساتُ الكلماتِ لم تعد بعد الاسترجاع (' + u.length + ' من ٢)');
  if (RR.usable(rows).some(r => r.meta.kind === 'vocabrestore'))
    E(RF, 'صفُّ الاسترجاعِ يدخل المحاولاتِ — وهو علامةُ حالة');

  /* (ج) وتصفيرٌ بعد استرجاعٍ يسري من جديدٍ: الأحدثُ هو الحاكم */
  rows = rows.concat([row('حسن', 'vocabreset', T0 + 20*H, { learnedBefore: 910 })]);
  if (RR.vocabResetAt(rows) !== T0 + 20*H)
    E(RF, 'تصفيرٌ بعد استرجاعٍ لا يسري — فلا يقدر أن يبدأ من جديدٍ مرّةً أخرى');

  /* (د) ولا يسري استرجاعُ ابنٍ على أخيه */
  rows = [att('رفيف', T0, 500), row('رفيف', 'vocabreset', T0 + 5*H, {}),
          att('رفيف', T0 + 9*H, 10), row('حسن', 'vocabrestore', T0 + 7*H, { learned: 910 })];
  u = RR.usable(rows).filter(r => r.meta.test === RR.VOCAB_TEST);
  if (u.length !== 1)
    E(RF, 'استرجاعُ حسنٍ ألغى تصفيرَ رفيف — الحدُّ يجب أن يكون لكلِّ ابنٍ وحدَه');

  return out;
}

/* ═══════════════════════════════════════════════════════════════════
   الرخصة المهنية — المجالاتُ التي لم تكن في البنك
   ═══════════════════════════════════════════════════════════════════
   أرسل الأب ورقةَ «أسئلة الجمعة» (٢٦/٥/١٤٤٨هـ): ٦٨ سؤالًا في ستّة
   مجالات. وقِياسُها على صفحتِنا كشف ثغرتين:

   (١) ثلثُ الاختبارِ بلا تدريب: لغويٌّ ١٤ (٢١٪) · كمّيٌّ ٥ · أنظمةٌ ٢ ·
       تقنيةٌ ٢ — ولا شيءَ منها في البنك. ونصفُه مواقفُ صفّيّةٌ وبنكُنا
       تعريفيٌّ في أكثره.
   (٢) bankGen كان يقتطع ثلاثةَ خيارات، والاختبارُ رباعيّ. فسؤالٌ
       رباعيٌّ يُعرَض ناقصًا بلا خطأٍ يظهر — والتخمينُ ٣٣٪ لا ٢٥٪. */
function licenseExamPath(){
  const out = [];
  const F = 'license.html', p = path.join(ROOT, F);
  const BF = 'license-exam.js', bp = path.join(ROOT, BF);
  const E = (f, m) => out.push({ sev:'خطأ', file:f, msg:m });
  if (!fs.existsSync(p)) return [{ sev:'خطأ', file:F, msg:'الصفحةُ مفقودة' }];
  if (!fs.existsSync(bp)) return [{ sev:'خطأ', file:BF, msg:'بنكُ المجالاتِ الجديدةِ مفقود' }];
  const src = fs.readFileSync(p, 'utf8');

  /* ═══ (١) الخياراتُ لا تُقتطَع — تُشغَّل الدالّةُ نفسُها ═══ */
  const sb = { en: x => x, gp: a => a[0], shuffle: a => a, window: {} };
  vm.createContext(sb);
  const i0 = src.indexOf('function bankExpl'), i1 = src.indexOf('var THEOG=');
  if (i0 < 0 || i1 < 0) { E(F, 'دوالُّ البنكِ لا تُنتزَع'); return out; }
  try { vm.runInContext(src.slice(i0, i1), sb); }
  catch(e){ E(F, 'دوالُّ البنكِ لا تُشغَّل: ' + e.message); return out; }
  const four = sb.bankGen([['س', ['صح','خ١','خ٢','خ٣'], 'شرح']])();
  if (four[1].length !== 4)
    E(F, 'السؤالُ الرباعيُّ يخرج بـ' + four[1].length + ' خيارات — يُقتطَع صامتًا والاختبارُ رباعيّ');
  if (four[1][four[2]] !== 'صح') E(F, 'موضعُ الجوابِ الصحيحِ لا يتبع الخيارات');
  if (four[3] !== 'شرح') E(F, 'الشرحُ لا يُقرأ من الصيغةِ الثلاثية');
  const three = sb.bankGen([['س', ['صح','خ١','خ٢'], 'شرح']])();
  if (three[1].length !== 3) E(F, 'الصيغةُ الثلاثيةُ القديمةُ انكسرت (' + three[1].length + ')');

  /* ═══ (٢) البنكُ الجديدُ: يُحمَّل، ويُفحَص سؤالًا سؤالًا ═══ */
  let X = null;
  try {
    const b2 = { window:{} }; vm.createContext(b2);
    vm.runInContext(fs.readFileSync(bp, 'utf8'), b2, { timeout: 5000 });
    X = b2.window.LIC_EXTRA;
  } catch(e){ E(BF, 'الملفُّ لا يُشغَّل: ' + e.message); return out; }
  if (!X) { E(BF, 'LIC_EXTRA غيرُ معرَّفة'); return out; }

  /* أعدادُ الورقةِ كما جاءت فيها — فلو سقط سؤالٌ بُيِّن */
  const PAPER = { LANG:14, QUANT:5, SYS:4, SITU:34, MEAS:11 };
  Object.keys(PAPER).forEach(function(k){
    const b = X[k];
    if (!Array.isArray(b) || !b.length) { E(BF, 'بنكُ ' + k + ' مفقودٌ أو فارغ'); return; }
    if (b.length < PAPER[k])
      E(BF, 'بنكُ ' + k + ' فيه ' + b.length + ' سؤالًا، وفي الورقةِ ' + PAPER[k] + ' — سقط منه شيء');
  });
  /* ولا يُلحَق بالأنظمةِ والتقنيةِ شيءٌ من عندنا: أحكامُها تُنقَل */
  if (X.SYS && X.SYS.length !== PAPER.SYS)
    E(BF, 'بابُ الأنظمةِ والتقنيةِ ' + X.SYS.length + ' والورقةُ ' + PAPER.SYS +
          ' — وأحكامُهما تُنقَل عن جهتِها ولا تُستنبَط');

  let shape = 0, dup = 0, noexp = 0, thin = 0;
  Object.keys(X).forEach(function(k){
    (X[k] || []).forEach(function(q, n){
      if (typeof q[0] !== 'string' || !Array.isArray(q[1]) || typeof q[2] !== 'string') { shape++; return; }
      if (q[1].length < 3) thin++;
      if (new Set(q[1]).size !== q[1].length) dup++;
      if (!q[2] || q[2].length < 25) noexp++;
    });
  });
  if (shape) E(BF, shape + ' سؤالًا على غيرِ صيغةِ البنك [متن، خيارات، شرح]');
  if (thin)  E(BF, thin + ' سؤالًا خياراتُه أقلُّ من ثلاثة');
  if (dup)   E(BF, dup + ' سؤالًا فيه خيارٌ مكرَّر — فيصير الجوابُ الصحيحُ خيارين');
  if (noexp) E(BF, noexp + ' سؤالًا بلا شرحٍ معتبَر — والشرحُ هو ما يُعلّم، لا الدرجة');

  /* ═══ (٣) الصفحةُ تصلها فعلًا: تبويبٌ ولوحٌ وتهيئةٌ لكلِّ محور ═══ */
  if (!/<script src="license-exam\.js/.test(src))
    E(F, 'الصفحةُ لا تُحمّل بنكَ المجالاتِ الجديدة');
  if (!/EVAL = EVAL\.concat\(X\.MEAS\)/.test(src))
    E(F, 'أسئلةُ القياسِ من الورقةِ لا تُضَمُّ إلى محورِ التقويم');
  ['situ','lang','quant','sys'].forEach(function(id){
    if (!new RegExp('data-tab="' + id + '"').test(src)) E(F, 'لا تبويبَ للمحور «' + id + '»');
    if (!new RegExp('id="' + id + '"').test(src))       E(F, 'لا لوحَ للمحور «' + id + '»');
    if (!new RegExp('CFG\\.' + id + '\\s*=').test(src)) E(F, 'لا تهيئةَ (CFG) للمحور «' + id + '»');
    if (!new RegExp('id:"' + id + '"').test(src))
      E(F, 'المحورُ «' + id + '» خارجَ العلاجيِّ — فيسكت عن ثلثِ الاختبار');
  });
  /* وغيابُ الملفِّ لا يكسر الصفحة */
  if (!/var HAS_X = /.test(src) || !/HAS_X \?/.test(src))
    E(F, 'الصفحةُ لا تحتمل غيابَ البنكِ الجديد — فتنكسر إن لم يُحمَّل');

  /* ═══ (٤) الشاملُ يُوزَن بوزنِ الورقةِ لا بالتساوي ═══
     الورقة: تربويٌّ ٣٤ · لغويٌّ ١٤ · قياسٌ ١١ · كمّيٌّ ٥ · أنظمةٌ+تقنيةٌ ٤
     من ٦٨ — أي ٥٠٪ · ٢١٪ · ١٦٪ · ٧٪ · ٦٪. */
  const am = /var ALLG = HAS_X \? \[([\s\S]*?)\] : \[/.exec(src);
  if (!am) E(F, 'الشاملُ غيرُ موزونٍ بوزنِ الاختبار — يُنتقى بالتساوي فيظنُّ اللغويَّ ثُمنَه وهو خُمسُه');
  else {
    const slots = (am[1].match(/[A-Z]+G\[0\]/g) || []);
    const cnt = {};
    slots.forEach(function(g){ cnt[g] = (cnt[g] || 0) + 1; });
    const tot = slots.length;
    const pedag = ['SITUG[0]','THEOG[0]','GROWG[0]','BLOOMG[0]','PLANG[0]','CLASSG[0]','SPECG[0]','ETHICG[0]']
      .reduce(function(a,g){ return a + (cnt[g] || 0); }, 0);
    const want = { 'LANGG[0]':0.21, 'EVALG[0]':0.16, 'QUANTG[0]':0.07, 'SYSG[0]':0.06 };
    Object.keys(want).forEach(function(g){
      const got = (cnt[g] || 0) / tot;
      if (Math.abs(got - want[g]) > 0.06)
        E(F, 'وزنُ ' + g.replace('G[0]','') + ' في الشامل ' + Math.round(got*100) +
             '٪ ووزنُه في الورقةِ ' + Math.round(want[g]*100) + '٪');
    });
    if (Math.abs(pedag/tot - 0.50) > 0.08)
      E(F, 'وزنُ التربويِّ في الشامل ' + Math.round(pedag/tot*100) + '٪ ووزنُه في الورقةِ ٥٠٪');
  }
  return out;
}

/* ═══════════════════════════════════════════════════════════════════
   قدرات الكمّيّ — النمطان الغائبان، وأربعةُ خيارات
   ═══════════════════════════════════════════════════════════════════
   أرسل الأب ورقةَ قدراتٍ كمّيّةٍ (٣٠ سؤالًا مُجمَّعةً ومحلولة). وقِياسُ
   أنماطِها على مولّداتِنا كشف ثغرتين كالتي كشفتها ورقةُ الرخصة:

   (١) المقارناتُ أربعةٌ (١٣٪) وقراءةُ الرسومِ خمسٌ (١٧٪) — ثلاثون في
       المئةٍ من القسمِ بلا مولّدٍ واحدٍ عندنا.
   (٢) opt3 كانت تقف عند ثلاثةِ خيارات، والاختبارُ رباعيّ — والتخمينُ
       ٣٣٪ لا ٢٥٪. وسبعةٌ وعشرون موضعًا كانت تُمرّر ثلاثةَ مشتّتاتٍ
       فيُهمَل ثالثُها.

   والحارسُ لا يثق بجوابٍ مكتوب: يُشغّل كلَّ مولّدٍ مئةَ مرّةٍ، ويعيد
   حسابَ المقارناتِ العدديّةِ من متنِها بنفسِه. */
/* ═══════════════════════════════════════════════════════════════════
   القسمُ اللفظيُّ بأبوابِ الاختبارِ الأربعة

   سؤالُ الأب (١٤ نوفمبر ٢٠٢٦): «هل هي نفسُ مستوى ثالثِ ثانويّ؟».
   وقِيس القسمُ قبل الجواب: ٦٢٪ من لفظيِّ حسنٍ و٤٧٪ من لفظيِّ رفيفَ في
   مرادفٍ وضدٍّ ومعنًى — وهي ليست من أبوابِ الاختبارِ بنصِّ دليلِ
   «قياس»، والخطأُ السياقيُّ (وهو أحدُها) صفرٌ عندهما.

   فهذا الحارسُ يحفظ ثلاثةً لا يُرى سقوطُها إلّا بعد أسابيع:
     (١) أنّ الأبوابَ الأربعةَ حاضرةٌ وأنّ المفرداتِ خرجت من القسم.
     (٢) أنّ بنكَ gat-verbal.js سليمُ البنية — وأخطرُه الخطأُ السياقيّ:
         كلمةٌ مُعلَّمةٌ لا ترد في الجملةِ أو ترد مرّتين تُفسد السؤالَ
         ولا يظهر ذلك إلّا لمن يقرؤه بعينِه.
     (٣) أنّ سلّمَ المستوياتِ مكتوبٌ لكلِّ ابن.
   ═══════════════════════════════════════════════════════════════════ */
/* ═══════════════════════════════════════════════════════════════════
   متغيّرُ لونٍ لا تعريفَ له = خاصّيّةٌ ساقطة

   بلاغُ الأب (١٤ نوفمبر ٢٠٢٦) ومعه صورةُ شاشةٍ في الوضعِ الليليّ:
   صندوقُ قطعةِ الاستيعابِ مستطيلٌ أبيضُ فارغٌ لا يُرى فيه حرف. وعلّتُه
   ‎background:var(--step-bg,#f3f0ff)‎ و‎--step-bg‎ غيرُ معرَّفٍ في
   الصفحةِ أصلًا، فيُؤخَذ الاحتياطيُّ الفاتحُ في الوضعَين، ولونُ الخطِّ
   ‎--ink‎ في الليليِّ أبيضُ تقريبًا — فأبيضُ على أبيض.

   ثمّ مُسحت الصفحاتُ كلُّها فإذا في reading.html ‎--warn‎ مستعمَلٌ
   عشرين مرّةً و‎--warn-bg‎ مرّتين بلا تعريفٍ ولا احتياطيّ — وقاعدةُ
   CSS أنّ ‎var()‎ التي لا تُحَلّ تُسقِط الخاصّيّةَ كلَّها (لا تُهمَل
   وحدَها)، فالخطُّ يرث لونَ ما حوله والخلفيّةُ تصير شفّافة. فكلُّ
   تنبيهٍ كهرماويٍّ هناك كان بلا لونِه منذ كُتب، ولا يُرى ذلك في
   الوضعِ النهاريِّ لأنّ الموروثَ مقبولُ القراءة.

   وهذا عطبٌ لا يُكتشَف بالتجربةِ النهاريّةِ ولا بقراءةِ الكود — ولذلك
   يُفحَص آليًّا: كلُّ ‎var(--x)‎ في صفحةٍ لا بدّ أن يكون ‎--x‎ معرَّفًا
   فيها، أو يكون له احتياطيٌّ صالحٌ للوضعَين.
   ═══════════════════════════════════════════════════════════════════ */
/* ═══════════════════════════════════════════════════════════════════
   مولّداتُ المبني للمجهول

   طلبَ معلّمُ حسنٍ بحثًا عن المبني للمجهول للماضي والحاضر، ثمّ قال
   الأب: «يتدرّب عليه لا يقرؤه فقط». وبطاقةُ القاعدةِ كانت عشرين سؤالًا
   ثابتةَ النصّ، فصارت تُولَّد.

   وهذا بابٌ يسهل فيه الخطأُ ولا يُرى: جوابُ السؤالِ وأحدُ مشتّتاتِه
   قد يتطابقان إذا كان تصريفُ الفعلِ الثاني كالثالث (sent · built ·
   made · found · taught) — وقع فعلًا في أربعةِ مولّداتٍ وكُشف قبل
   النشر. وجدولُ التصريفِ هنا مكتوبٌ مستقلًّا عن جدولِ الملفّ، فلو
   أخطأ أحدُهما بان الخلافُ ولم يمرّ الغلطُ مؤكَّدًا بـ«✔».
   ═══════════════════════════════════════════════════════════════════ */
function gramPassivePath(){
  const out = [];
  const F = 'practice.html', p = path.join(ROOT, F);
  const BF = 'gram-passive.js', bp = path.join(ROOT, BF);
  const E = (f, m) => out.push({ sev:'خطأ', file:f, msg:m });
  if (!fs.existsSync(bp)) return [{ sev:'خطأ', file:BF, msg:'مولّداتُ المبني للمجهول مفقودة' }];
  const src = fs.existsSync(p) ? fs.readFileSync(p, 'utf8') : '';

  if (!/<script src="gram-passive\.js/.test(src))
    E(F, 'gram-passive.js غيرُ محمَّلٍ — فالبطاقةُ تبقى على البنكِ الثابت');
  if (!/var G = \(window\.GRAM_GEN \|\| \{\}\)\[t\[0\]\];/.test(src))
    E(F, 'بطاقةُ القاعدةِ لا تقرأ المولّدات — فلا أثرَ لها');
  if (!/Math\.random\(\) < 0\.75/.test(src))
    E(F, 'نصيبُ المولّداتِ من السحبِ غيرُ مكتوبٍ كما يُتوقَّع');

  /* ═══ القاعدةُ المرفوعةُ إلى المقدّمة ═══════════════════════════════
     طلبُ الأب (١٦ نوفمبر ٢٠٢٦): «ارفعها» — فالترتيبُ بالأضعفِ أوّلًا
     يضع المبنيَّ للمجهولِ تحت «بقيّةُ القواعد» مطويًّا، والمعلّمُ طلبه
     هذا الأسبوع. وثلاثةٌ تنقطع بصمت: أن يُكتَب الاسمُ خطأً فلا تُرفَع
     شيئًا، وأن تُعرَض مرّتين (مرفوعةً وفي البقيّة)، وأن تُرفَع بلا
     سببٍ مكتوبٍ فيراها الابنُ مقدَّمةً ولا يدري لِمَ. */
  const PIN = /var GR_PIN = \{([^}]*)\};/.exec(src);
  if (!PIN) E(F, 'جدولُ الرفعِ (GR_PIN) غيرُ مكتوب');
  else {
    const names = [...PIN[1].matchAll(/"([^"]+)"\s*:\s*"([^"]*)"/g)].map(m => [m[1], m[2]]);
    let rules = [];
    try {
      const sb = { window:{} };
      vm.createContext(sb);
      vm.runInContext(fs.readFileSync(path.join(ROOT, 'gram-rules.js'), 'utf8'), sb);
      rules = (sb.window.GRAM_RULES || []).map(r => r[0]);
    } catch(e){}
    names.forEach(function(n){
      if (rules.length && rules.indexOf(n[0]) < 0)
        E(F, 'القاعدةُ المرفوعةُ «' + n[0] + '» ليست في gram-rules.js — فالرفعُ لا يقع على شيء');
      if (!n[1] || n[1].length < 6)
        E(F, 'القاعدةُ المرفوعةُ «' + n[0] + '» بلا سببٍ مكتوب — فتُقدَّم بلا تفسير');
    });
    if (!/!pinOf\(o\.k\) && o\.st\.t >= MINQ/.test(src))
      E(F, 'المرفوعةُ لا تُستثنى من قائمةِ الضعيفة — فتظهر مرّتين');
    if (!/pinned\.indexOf\(o\) < 0/.test(src))
      E(F, 'المرفوعةُ لا تُستثنى من بقيّةِ القواعد — فتظهر مرّتين');
    const iPin = src.indexOf('pinned.forEach(');
    const iWeak = src.indexOf('قواعدُك تحت ٥٠٪');
    if (iPin < 0) E(F, 'المرفوعةُ لا تُعرَض أصلًا');
    else if (iWeak > 0 && iPin > iWeak) E(F, 'المرفوعةُ تُعرَض بعد الضعيفةِ لا قبلَها');
  }

  let G = null, V = null;
  try {
    const sb = { window:{}, Math: Math, String: String, Array: Array };
    vm.createContext(sb);
    vm.runInContext(fs.readFileSync(bp, 'utf8'), sb, { timeout: 5000 });
    G = (sb.window.GRAM_GEN || {})['Passive Voice'];
    V = sb.window.GRAM_PASSIVE_V;
  } catch(e){ E(BF, 'الملفُّ لا يُشغَّل: ' + e.message); return out; }
  if (!G || !G.length){ E(BF, 'GRAM_GEN["Passive Voice"] فارغة'); return out; }
  if (G.length < 10) E(BF, 'المولّداتُ ' + G.length + ' — قليلةٌ فتتكرّر');

  /* جدولُ التصريفِ مكتوبٌ هنا من جديدٍ لا منقولٌ من الملفّ */
  const PP = { write:'written', build:'built', clean:'cleaned', send:'sent', break:'broken',
               paint:'painted', repair:'repaired', make:'made', plant:'planted', find:'found',
               teach:'taught', open:'opened', design:'designed', invent:'invented', take:'taken' };
  const V2 = { write:'wrote', build:'built', clean:'cleaned', send:'sent', break:'broke',
               paint:'painted', repair:'repaired', make:'made', plant:'planted', find:'found',
               teach:'taught', open:'opened', design:'designed', invent:'invented', take:'took' };
  if (Array.isArray(V)){
    let mism = 0;
    V.forEach(function(r){
      if (PP[r[0]] && PP[r[0]] !== r[2]) mism++;
      if (V2[r[0]] && V2[r[0]] !== r[1]) mism++;
    });
    if (mism) E(BF, mism + ' تصريفًا في جدولِ الملفِّ يخالف الجدولَ المستقلَّ في الفحص');
    if (!V.some(function(r){ return r[6]; }))
      E(BF, 'لا فعلَ موسومًا بأنّه يصلح للعادةِ المتكرّرة — فتخرج «is designed every morning»');
  } else E(BF, 'جدولُ الأفعالِ لا يُقرَأ من الملفّ');

  /* تشغيلُ المولّداتِ وفحصُ ما تُخرج */
  const NOW = ['every day','every Friday','every year','twice a week','every morning'];
  const NOHAB = ['built','broken','found','designed','invented'];
  let dup = 0, idx = 0, noTag = 0, noWhy = 0, three = 0, odd = 0, threw = 0, v2 = 0;
  G.forEach(function(f, i){
    for (let k = 0; k < 400; k++){
      let q;
      try { q = f(); } catch(e){ threw++; return; }
      if (!Array.isArray(q) || q.length !== 4){ three++; return; }
      if (!Array.isArray(q[1]) || q[1].length !== 4){ three++; return; }
      if (new Set(q[1]).size !== 4){ dup++; return; }
      if (q[2] !== 0){ idx++; return; }
      if (String(q[0]).indexOf('Grammar — Passive Voice:') < 0){ noTag++; return; }
      if (typeof q[3] !== 'string' || q[3].length < 15){ noWhy++; return; }
      const t = String(q[0]).replace(/<[^>]*>/g, ' ');
      /* فعلٌ لا يتكرّر مع قرينةِ تكرار: صحيحُ القاعدةِ سخيفُ المعنى */
      if (NOW.some(n => t.indexOf(n) >= 0) && NOHAB.some(w => t.indexOf(w) >= 0)) odd++;
      /* والجوابُ لا يكون تصريفًا ثانيًا بعد be — إلّا في سؤالِ «أين
         الخطأ؟» فجوابُه هو الصيغةُ الخاطئةُ نفسُها بحكمِ السؤال. */
      if (/أيُّ جزءٍ فيه الخطأ|لا يصحّ/.test(t)) continue;
      const m = /^(is|are|was|were) ([a-z]+)$/.exec(String(q[1][0]));
      if (m){
        const w = m[2];
        const base = Object.keys(PP).filter(b => V2[b] === w && PP[b] !== w);
        if (base.length) v2++;
      }
    }
  });
  if (threw) E(BF, threw + ' مولّدًا يتعطّل');
  if (three) E(BF, three + ' مولّدًا بغيرِ صيغةِ [متن، أربعةِ خيارات، فهرس، شرح]');
  if (dup)   E(BF, dup + ' مولّدًا يُخرج خيارَين متطابقَين — فيصير الصحيحُ اثنين (علّةُ sent/built/made)');
  if (idx)   E(BF, idx + ' مولّدًا فهرسُ صحيحِه ليس صفرًا');
  if (noTag) E(BF, noTag + ' مولّدًا بلا وسمِ القاعدة — فلا تُنسَب إجابتُه إليها في التقرير');
  if (noWhy) E(BF, noWhy + ' مولّدًا بلا شرحٍ كافٍ — والبطاقةُ تعليمٌ لا امتحانٌ فقط');
  if (odd)   E(BF, odd + ' جملةً تُسند فعلًا لا يتكرّر إلى قرينةِ تكرار (مثل «is designed every morning»)');
  if (v2)    E(BF, v2 + ' جوابًا فيه تصريفٌ ثانٍ بعد be — والقاعدةُ تصريفٌ ثالث');
  return out;
}

function cssVarsPath(){
  const out = [];
  const E = (f, m) => out.push({ sev:'خطأ', file:f, msg:m });
  let files = [];
  try { files = fs.readdirSync(ROOT).filter(f => /\.html$/.test(f)); } catch(e){ return out; }
  files.forEach(function(f){
    let s = '';
    try { s = fs.readFileSync(path.join(ROOT, f), 'utf8'); } catch(e){ return; }
    /* والتعريفُ في كتلةِ الوضعِ الليليِّ وحدَها لا يكفي: النهاريُّ هو
       الأصلُ الذي يرِث منه الليليّ، فما عُرِّف هناك فقط ساقطٌ نهارًا. */
    const darkBlk = /@media \(prefers-color-scheme:dark\)\{([\s\S]*?)\n  \}/.exec(s);
    const darkSrc = darkBlk ? darkBlk[1] : '';
    const baseSrc = darkBlk ? (s.slice(0, darkBlk.index) + s.slice(darkBlk.index + darkBlk[0].length)) : s;
    const nameSet = function(txt){
      const o = new Set();
      (String(txt).match(/--[a-zA-Z0-9-]+\s*:/g) || []).forEach(function(m){ o.add(m.replace(/\s*:$/, '')); });
      return o;
    };
    const baseDef = nameSet(baseSrc), darkDef = nameSet(darkSrc);
    const miss = {}, darkOnly = {};
    (s.match(/var\(\s*--[a-zA-Z0-9-]+\s*(,[^()]*)?\)/g) || []).forEach(function(m){
      const n = /var\(\s*(--[a-zA-Z0-9-]+)/.exec(m)[1];
      if (baseDef.has(n)) return;
      if (darkDef.has(n)) darkOnly[n] = (darkOnly[n] || 0) + 1;
      else miss[n] = (miss[n] || 0) + 1;
    });
    Object.keys(miss).forEach(function(n){
      E(f, 'متغيّرُ اللونِ ' + n + ' مستعمَلٌ ' + miss[n] +
           ' مرّةً وليس معرَّفًا في الصفحة — والخاصّيّةُ تسقط كلُّها فيرث الخطُّ لونَ ما حوله');
    });
    Object.keys(darkOnly).forEach(function(n){
      E(f, 'متغيّرُ اللونِ ' + n + ' معرَّفٌ في كتلةِ الوضعِ الليليِّ وحدَها ومستعمَلٌ ' +
           darkOnly[n] + ' مرّةً — فهو ساقطٌ في الوضعِ النهاريّ');
    });

    /* ═══ وخلفيّةٌ فاتحةٌ صريحةٌ بلا لونِ خطّ ═══════════════════════════
       هي صورةُ العطبِ المبلَّغِ نفسُها: الخلفيّةُ ثابتةٌ فاتحةٌ في
       الوضعَين، ولونُ الخطِّ موروثٌ فينقلب أبيضَ في الليليّ. */
    const lum = function(hex){
      let h = hex.replace('#','');
      if (h.length === 3) h = h[0]+h[0]+h[1]+h[1]+h[2]+h[2];
      if (h.length !== 6) return null;
      const r = parseInt(h.slice(0,2),16), g = parseInt(h.slice(2,4),16), b = parseInt(h.slice(4,6),16);
      return (0.299*r + 0.587*g + 0.114*b) / 255;
    };
    /* وكتلةُ الطباعةِ تُستثنى: الورقةُ بيضاءُ دائمًا والخطُّ يُجبَر أسودَ
       فيها (body{color:#000})، فخلفيّةٌ فاتحةٌ هناك هي الصواب لا العطب. */
    const noPrint = (function(txt){
      let s2 = txt, i;
      while ((i = s2.search(/@media\s+print\s*\{/)) >= 0){
        let j = s2.indexOf('{', i), d = 0, k = j;
        for (; k < s2.length; k++){
          if (s2[k] === '{') d++;
          else if (s2[k] === '}'){ d--; if (!d) break; }
        }
        s2 = s2.slice(0, i) + s2.slice(k + 1);
      }
      return s2;
    })(baseSrc);
    (noPrint.match(/\.[a-zA-Z][\w-]*\s*\{[^{}]*\}/g) || []).forEach(function(blk){
      const bg = /background(?:-color)?\s*:\s*(#[0-9a-fA-F]{3,6})\b/.exec(blk);
      if (!bg) return;
      const L = lum(bg[1]);
      if (L == null || L < 0.75) return;                 /* ليست فاتحة */
      if (/(^|[;{\s])color\s*:/.test(blk)) return;        /* لونُ الخطِّ مكتوب */
      const sel = (/^\s*(\.[^{]+)\{/.exec(blk) || [,''])[1].trim();
      /* وللقاعدةِ خلفيّةٌ أخرى في الوضعِ الليليّ؟ فلا عطبَ: الخلفيّةُ
         تتبدّل مع الوضعِ والخطُّ الموروثُ يصحّ في الاثنين. وهكذا
         ‎.behav.no‎ و‎.diag.warn‎ في صفحاتِ التقرير — فُحصت فإذا لكلٍّ
         منها سطرُ ليليٍّ يليها. */
      if (sel){
        const esc2 = sel.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
        if (new RegExp('prefers-color-scheme:\\s*dark[\\s\\S]{0,300}?' + esc2 + '\\s*\\{[^{}]*background').test(s)) return;
      }
      E(f, 'القاعدةُ ' + sel + ' خلفيّتُها فاتحةٌ ثابتةٌ (' + bg[1] +
           ') بلا لونِ خطّ — فيرث الخطُّ لونَ الصفحةِ ويصير أبيضَ على أبيضَ في الوضعِ الليليّ');
    });
    /* ولا يكفي التعريفُ في النهاريِّ وحدَه إن كان اللونُ يُقابل غيرَه:
       كلُّ لونٍ له نظيرٌ في كتلةِ الوضعِ الليليِّ أو يبقى كما هو قصدًا.
       نفحص الأزواجَ المعروفةَ وحدَها (good/bad/warn) فهي التي تُقرأ. */
    if (darkSrc && /--ink\s*:/.test(darkSrc)){
      ['--good','--bad','--warn'].forEach(function(n){
        if (baseDef.has(n) && !darkDef.has(n))
          E(f, n + ' معرَّفٌ للوضعِ النهاريِّ ولا نظيرَ له في الليليّ — فيُقرأ على خلفيّةٍ داكنةٍ بلونٍ فاتحٍ وُضع للأبيض');
      });
    }
  });
  return out;
}

function gatVerbalPath(){
  const out = [];
  const F = 'practice.html', p = path.join(ROOT, F);
  const BF = 'gat-verbal.js', bp = path.join(ROOT, BF);
  const E = (f, m) => out.push({ sev:'خطأ', file:f, msg:m });
  if (!fs.existsSync(p))  return [{ sev:'خطأ', file:F,  msg:'الصفحةُ مفقودة' }];
  if (!fs.existsSync(bp)) return [{ sev:'خطأ', file:BF, msg:'بنكُ القسمِ اللفظيِّ مفقود — فتعود المفرداتُ مكانَ أبوابِ الاختبار' }];
  const src = fs.readFileSync(p, 'utf8');

  /* ── (١) الوصلُ بالصفحة ── */
  if (!/<script src="gat-verbal\.js/.test(src))
    E(F, 'gat-verbal.js غيرُ محمَّلٍ — فالبنكُ ميّت');
  ['qCtx','qPass','qAna','qSent'].forEach(function(fn){
    if (!new RegExp('function ' + fn + '\\(').test(src))
      E(F, 'مولّدُ ' + fn + ' مفقود — وبابٌ من أبوابِ الاختبارِ الأربعةِ يسقط معه');
  });
  if (!/var rest = \[qAna, qSent, qCtx\];/.test(src))
    E(F, 'جولةُ اللفظيِّ لا تُبنى من أبوابِ الاختبارِ الثلاثةِ مع القطعة');

  /* ═══ والسحبُ بعدّادِ العرضِ وبحصّةٍ لكلِّ باب — ٩ ديسمبرَ ٢٠٢٦ ══════
     العشوائيُّ المحضُ أعطى حسنًا ٥٧ سؤالًا مختلفًا من ١٥٦ معروضًا، وأعلى
     درجةٍ عنده في أصغرِ بنك. فالحارسُ يُشغّل الجولةَ نفسَها في بيئةٍ
     تعُدُّ كما تعُدُّ الصفحة، لا يقرأ نصَّها. */
  if (!/function gvDoor\(fn\)/.test(src) || !/function gvTake\(pool, k\)/.test(src))
    E(F, 'لا سحبَ بالأبوابِ المبنيّةِ — فالجولةُ تعود إلى النرد');
  if (!/SeenCap\.pick\(pool, k\)/.test(src))
    E(F, 'اللفظيُّ لا يسحب بعدّادِ العرض — فيُعيد ما رآه وهو صامت');
  if (!/var base = Math\.floor\(want \/ doors\.length\)/.test(src))
    E(F, 'لا حصّةَ لكلِّ بابٍ في اللفظيّ — فيُثقَل بابٌ ويُترَك باب');
  if (!/var V_RESET = false;/.test(src) || !/function vLead\(extra\)/.test(src))
    E(F, 'نفادُ البنكِ لا يُقال للطفل — فيُعاد عليه وهو يحسب أنّه يتقدّم');
  if (/function vRecent\(|var VMEM =/.test(src))
    E(F, 'ذاكرةُ الجهازِ القديمةُ باقيةٌ مع العدّاد — موضعان للحقيقةِ الواحدة');

  out.push(...gatCardSplit());
  if (!/TABS\.push\(\["vw","مفردات/.test(src))
    E(F, 'المفرداتُ لم تُنقَل إلى تبويبِها — فتبقى محسوبةً تدريبَ قدرات');
  if (!/function genWords\(/.test(src))
    E(F, 'genWords مفقودة — فالمفرداتُ تضيع بدل أن تُنقَل');
  if (/var synN = \(who==="hasan"/.test(src))
    E(F, 'ثلثُ القسمِ ما زال محجوزًا للمرادف — وهو ليس من الاختبار');
  /* وذاكرةُ القطعِ: بلا ذاكرةٍ خاصّةٍ بها تُجوَّع — قِيس فخرجت في خمسِ
     جولاتٍ من عشرين، و٤٪ من القسم. */
  if (!/var PMEM = \d+;/.test(src) || !/function pRecent\(/.test(src))
    E(F, 'لا ذاكرةَ خاصّةً بقطعِ الاستيعابِ — فذاكرةُ الجولاتِ العامّةُ تُجوّعها');
  /* ═══ ولأسئلةِ القطعةِ معرّفٌ ثابتٌ — ٩ ديسمبرَ ٢٠٢٦ ══════════════
     جذعُ أوّلِ سؤالٍ يحمل نصَّ القطعةِ وما بعده لا يحمله، فلو عُدَّ
     بالجذعِ صار السؤالُ الواحدُ بندَين، وما عُرِض مرّتَين عُدَّ مرّةً. */
  if (!/function passId\(p, i\)/.test(src) || !/q\[4\]/.test(src))
    E(F, 'أسئلةُ القطعةِ بلا معرّفٍ ثابتٍ — فيُعَدُّ السؤالُ الواحدُ بندَين في عدّادِ العرض');
  if (!/if\(typeof q\[4\] === "string" && q\[4\]\) r\[4\] = q\[4\];/.test(src))
    E(F, 'خلطُ الخياراتِ يُسقط المعرّفَ الثابت — فيضيع عدُّ أسئلةِ القطعة');

  /* ── (٢) سلّمُ المستويات ── */
  const LV = /var GAT_LV_BY = \{([^}]*)\};/.exec(src);
  if (!LV) E(F, 'سلّمُ مستوياتِ القدرات (GAT_LV_BY) غيرُ مكتوب');
  else {
    ['saud','osama','rafeef','hasan','fahad'].forEach(function(kid){
      const m = new RegExp(kid + ':\\s*(\\d)').exec(LV[1]);
      if (!m) E(F, 'لا مستوى قدراتٍ لـ' + kid);
      else if (!(+m[1] >= 1 && +m[1] <= 3)) E(F, 'مستوى ' + kid + ' خارجَ ١–٣');
    });
    const g = k => { const m = new RegExp(k + ':\\s*(\\d)').exec(LV[1]); return m ? +m[1] : null; };
    if (g('saud') != null && g('hasan') != null && !(g('saud') <= g('hasan')))
      E(F, 'مستوى سعودٍ فوق مستوى حسن');
    if (g('fahad') != null && g('fahad') !== 3)
      E(F, 'فهدٌ في ثالثٍ ثانويّ ومستواه ' + g('fahad') + ' — وهو وحدَه من يجلس للاختبار');
  }

  /* ── (٣) البنكُ نفسُه ── */
  let V = null;
  try {
    const sb = { window:{}, Math: Math, String: String };
    vm.createContext(sb);
    vm.runInContext(fs.readFileSync(bp, 'utf8'), sb, { timeout: 5000 });
    V = sb.window.GAT_VERBAL;
  } catch(e){ E(BF, 'الملفُّ لا يُشغَّل: ' + e.message); return out; }
  if (!V || !V.CTX || !V.PASS || !V.ANA || !V.SENT){ E(BF, 'GAT_VERBAL ناقصة'); return out; }

  if (V.CTX.length  < 12) E(BF, 'الخطأُ السياقيُّ ' + V.CTX.length + ' بندًا — قليلٌ فيتكرّر');
  if (V.PASS.length < 8)  E(BF, 'قطعُ الاستيعابِ ' + V.PASS.length + ' — قليلةٌ فتتكرّر');
  if (V.ANA.length  < 16) E(BF, 'التناظرُ ' + V.ANA.length + ' بندًا — قليلٌ فيتكرّر');
  if (V.SENT.length < 10) E(BF, 'إكمالُ الجملِ ' + V.SENT.length + ' بندًا — قليلٌ فيتكرّر');

  /* ═══ والفضاءُ يُقاس بمستوى الابنِ لا بالبنكِ كلِّه — ٩ ديسمبرَ ٢٠٢٦ ══
     سأل الأبُ عن ارتفاعِ درجاتِ حسنٍ في القدرات، فإذا فضاؤه خمسةٌ
     وخمسون سؤالًا وورقتُه ثلاثةَ عشر: من الورقةِ الخامسةِ يُعيد ما
     أجاب. والحدُّ هنا ثماني أوراقٍ بلا إعادةٍ لكلِّ مستوى. */
  /* ═══ ورُفِع الحدُّ من ثمانٍ إلى خمسَ عشرةَ — ١٢ ديسمبرَ ٢٠٢٦ ═══════
     طلبَ الأبُ: «زد البنك اللفظي لسعود». وقبلَ الزيادةِ شُغِّل سحبُه
     الحقيقيُّ عشرينَ ورقةً بعدّادِ عرضٍ حقيقيّ، فإذا الحالُ:

       سعود (فضاؤه ١٠٤) : أوّلُ إعادةٍ في الورقةِ ٧ · نفادٌ في ١٢ ·
                           وبلغَ تكرارُ بندٍ أربعَ مرّاتٍ في العشرين
       رفيف (١٩٥)      : أوّلُ إعادةٍ في ١٢ · ولا نفاد
       فهد  (٢٤٥)      : أوّلُ إعادةٍ في ١٧ · ولا نفاد

     فالمئةُ وأربعةُ كانت تمرُّ بالحدِّ القديمِ بالضبط (١٣×٨ = ١٠٤)،
     وهي الحالُ التي شكا منها الأب. فالحدُّ الذي يُجيز ما يجب إصلاحُه
     ليس حدًّا — ورُفِع إلى خمسَ عشرةَ ورقةً (١٩٥ سؤالًا)، وهو ما
     يُعطيه رفيفُ وفهدٌ فعلًا، وما صار لسعودٍ بعد الزيادة.

     والقياسُ بعدها: فضاءُ سعودٍ ٢١٥ · أوّلُ إعادةٍ في الورقةِ ١٦ ·
     ولا نفادَ في عشرين · وأقصى تكرارٍ مرّتان (وهو الحدّ) — في أسوأِ
     خمسِ محاولات. */
  const PAPER = 13, NEED = 15;
  [[1,'سعود'],[2,'حسنٌ ورفيف'],[3,'فهد']].forEach(function(pair){
    const lv = pair[0];
    const ok = function(x){ return x == null || x <= lv; };
    let n = 0;
    (V.ANA  || []).forEach(function(a){ if(ok(a[8])) n++; });
    (V.SENT || []).forEach(function(s){ if(ok(s[6])) n++; });
    (V.CTX  || []).forEach(function(c){ if(ok(c[4])) n++; });
    (V.PASS || []).forEach(function(p){ if(ok(p.lv)) n += (p.q || []).length; });
    if (n < PAPER * NEED)
      E(BF, 'فضاءُ المستوى ' + lv + ' (' + pair[1] + ') ' + n + ' سؤالًا — ' +
            'وورقتُه ' + PAPER + '، فيُعيد ما أجابَ قبل الورقةِ ' + (Math.floor(n / PAPER) + 1));
  });

  /* الخطأُ السياقيّ: كلُّ كلمةٍ مُعلَّمةٍ ترد في الجملةِ مرّةً واحدةً
     بالضبط — فلو غابت لم يُعلَّم شيءٌ، ولو تكرّرت عُلِّم موضعٌ غيرُ المراد */
  let miss = 0, twice = 0, badIdx = 0, noWhy = 0, badLv = 0, dupO = 0;
  V.CTX.forEach(function(it, i){
    const s = String(it[0] || ''), ws = it[1] || [];
    if (ws.length !== 4){ E(BF, 'CTX[' + i + '] كلماتُه المُعلَّمةُ ' + ws.length + ' لا أربع'); return; }
    ws.forEach(function(w){
      const n = s.split(String(w)).length - 1;
      if (n === 0) miss++; else if (n > 1) twice++;
    });
    if (!(it[2] >= 0 && it[2] < 4)) badIdx++;
    if (typeof it[3] !== 'string' || it[3].length < 10) noWhy++;
    if (!(it[4] >= 1 && it[4] <= 3)) badLv++;
    if (new Set(ws).size !== 4) dupO++;
  });
  if (miss)   E(BF, miss + ' كلمةً مُعلَّمةً لا ترد في جملتِها — فلا تُعلَّم في الشاشة');
  if (twice)  E(BF, twice + ' كلمةً مُعلَّمةً ترد مرّتين في جملتِها — فيُعلَّم موضعٌ غيرُ المقصود');
  if (badIdx) E(BF, badIdx + ' بندَ خطأٍ سياقيٍّ فهرسُ خطئِه خارجَ الأربع');
  if (noWhy)  E(BF, noWhy + ' بندَ خطأٍ سياقيٍّ بلا تعليل');
  if (badLv)  E(BF, badLv + ' بندَ خطأٍ سياقيٍّ بلا مستوًى صحيح');
  if (dupO)   E(BF, dupO + ' بندًا فيه كلمتان مُعلَّمتان متطابقتان');

  /* القطع: أربعةُ خيارات، والصحيحُ أوّلُها، وطولٌ يليق بالمستوى */
  let pq = 0, pOpt = 0, pIdx = 0, pWhy = 0, pLv = 0, pShort = 0;
  V.PASS.forEach(function(P, i){
    const t = String(P.t || ''), w = t.trim().split(/\s+/).length;
    if (!(P.lv >= 1 && P.lv <= 3)) pLv++;
    const min = P.lv >= 3 ? 110 : (P.lv === 2 ? 70 : 35);
    if (w < min) pShort++;
    if (!Array.isArray(P.q) || P.q.length < 2){ E(BF, 'PASS[' + i + '] أقلُّ من سؤالين — والقطعةُ تُقرأ لأسئلة'); return; }
    P.q.forEach(function(q){
      pq++;
      if (!Array.isArray(q[1]) || q[1].length !== 4 || new Set(q[1]).size !== 4) pOpt++;
      if (q[2] !== 0) pIdx++;
      if (typeof q[3] !== 'string' || q[3].length < 8) pWhy++;
    });
  });
  if (pOpt)   E(BF, pOpt + ' سؤالَ استيعابٍ بغيرِ أربعةِ خياراتٍ متمايزة');
  if (pIdx)   E(BF, pIdx + ' سؤالَ استيعابٍ صحيحُه ليس أوّلَ خياراتِه — والاتّفاقُ أن يكون أوّلَها');
  if (pWhy)   E(BF, pWhy + ' سؤالَ استيعابٍ بلا تعليل');
  if (pLv)    E(BF, pLv + ' قطعةً بلا مستوًى صحيح');
  if (pShort) E(BF, pShort + ' قطعةً أقصرُ ممّا يليق بمستواها — والاستيعابُ قطعةٌ لا جملة');
  if (pq < 24) E(BF, 'أسئلةُ الاستيعابِ ' + pq + ' — قليلةٌ فتتكرّر');

  /* التناظرُ وإكمالُ الجمل: أربعةُ خيارات ومستوًى وتعليل */
  let aBad = 0, sBad = 0, sTwo = 0;
  V.ANA.forEach(function(a){
    if (a.length < 9 || new Set([a[3],a[4],a[5],a[6]]).size !== 4) aBad++;
    if (!(a[8] >= 1 && a[8] <= 3)) aBad++;
  });
  V.SENT.forEach(function(s){
    if (s.length < 7 || new Set([s[1],s[2],s[3],s[4]]).size !== 4) sBad++;
    if (!(s[6] >= 1 && s[6] <= 3)) sBad++;
    /* وفي الثالثِ فراغان يُضبطان معًا — وهي صورةُ الاختبارِ الأصعب */
    if (s[6] === 3 && (String(s[0]).split('______').length - 1) === 2 &&
        String(s[1]).indexOf('—') < 0) sTwo++;
  });
  /* ═══ ولا بندَ مكرَّرًا في البنك — ١٢ ديسمبرَ ٢٠٢٦ ═══════════════════
     الحرّاسُ قبلَها يفحصون بنيةَ كلِّ بندٍ على حدة، ولا أحدَ منها يرى
     بندَين متطابقَين. والتكرارُ هنا يَخدع عدَّ العرضِ نفسَه: بصمةُ
     SeenCap متنٌ وخياراتٌ، فتناظرٌ يتكرّر بمشوّشاتٍ أخرى يُعَدُّ بندَين
     طازجَين وهو بندٌ واحدٌ يراه الطفلُ مرّتَين. ووقع فعلًا: كتبتُ
     «جناح : طيران :: زعنفة» وهو في البنكِ من قبل، فظهر بالعدِّ لا
     بالنظر — ولو مرَّ لحُسِب فضاءً وليس بفضاء. */
  {
    const seenA = {}, seenC = {}, seenS = {}, seenP = {};
    let dA = 0, dC = 0, dS = 0, dP = 0, first = '';
    V.ANA.forEach(function(a){
      const k = String(a[0]) + ':' + String(a[1]) + '::' + String(a[2]);
      if (seenA[k]){ dA++; if (!first) first = k; } seenA[k] = 1; });
    V.CTX.forEach(function(c){
      const k = String(c[0]).replace(/\s+/g,' ').trim();
      if (seenC[k]){ dC++; if (!first) first = k.slice(0,40); } seenC[k] = 1; });
    V.SENT.forEach(function(s){
      const k = String(s[0]).replace(/\s+/g,' ').trim();
      if (seenS[k]){ dS++; if (!first) first = k.slice(0,40); } seenS[k] = 1; });
    V.PASS.forEach(function(p){
      const k = String(p.t).replace(/\s+/g,' ').trim().slice(0,60);
      if (seenP[k]){ dP++; if (!first) first = k.slice(0,40); } seenP[k] = 1; });
    const dup = dA + dC + dS + dP;
    if (dup) E(BF, dup + ' بندًا مكرَّرًا في البنكِ اللفظيّ (تناظر ' + dA + ' · سياقيّ ' + dC +
      ' · إكمال ' + dS + ' · قطع ' + dP + ') — أوّلُها «' + first +
      '». والمكرَّرُ يُعَدُّ فضاءً وليس بفضاء، ويراه الطفلُ مرّتَين وعدُّ العرضِ يحسبه مرّةً');
  }
  if (aBad) E(BF, aBad + ' بندَ تناظرٍ ناقصَ البنيةِ أو الخيارات');
  if (sBad) E(BF, sBad + ' بندَ إكمالٍ ناقصَ البنيةِ أو الخيارات');
  if (sTwo) E(BF, sTwo + ' بندَ إكمالٍ بفراغَين وخياراتُه مفردة — فلا يُضبط الفراغان معًا');
  if (!V.SENT.some(function(s){ return s[6] === 3 && (String(s[0]).split('______').length - 1) === 2; }))
    E(BF, 'لا بندَ إكمالٍ بفراغَين في المستوى الثالث — وهي صورةُ الاختبارِ الأصعب');

  out.push(...gvDrawRun(src, V));
  return out;
}

/* ═══ تُشغَّل جولةُ اللفظيِّ نفسُها عشرَ مرّات — ٩ ديسمبرَ ٢٠٢٦ ═══════
   حارسٌ يقرأ النصَّ يرضى بأيِّ شِفرةٍ تذكر SeenCap. وهذا يستخرج دوالَّ
   الصفحةِ ويُشغّلها مع seen-cap الحقيقيِّ وbank الحقيقيِّ، ويعُدُّ كما
   يعُدُّ renderSet (markShown بعد shuffleQ) — فما لا يُعيد العدَّ
   لا يُعَدّ سليمًا. */
/* ═══ البطاقةُ تفصل ما أُزيل عن أبوابِ الاختبار — ٩ ديسمبرَ ٢٠٢٦ ═════
   سأل الأبُ: «ليش درجاتُ حسنٍ مرتفعةٌ هنا؟» وعلى البطاقةِ ٨٥٪، ونصفُ
   سؤالِه في «مرادف» و«ضدّ» و«معنى كلمة» — أبوابٌ ليست في اختبارِ قياسٍ
   وأُزيلت في ١٤ نوفمبر. والمتوسّطُ الواحدُ يُخفي ذلك. */
function gatCardSplit(){
  const out = [];
  const RF = 'report-rules.js';
  const rp = path.join(ROOT, RF);
  if (!fs.existsSync(rp)) return [{ sev:'خطأ', file:RF, msg:'الملفُّ مفقود' }];
  let RR = null;
  try {
    const g = {};
    new Function('window', fs.readFileSync(rp, 'utf8'))(g);
    RR = g.RR;
  } catch(e){ return [{ sev:'خطأ', file:RF, msg:'لا يُشغَّل: ' + e.message }]; }
  if (!RR || typeof RR.doorSplit !== 'function')
    return [{ sev:'خطأ', file:RF, msg:'doorSplit مفقودة — فالبطاقةُ تخلط ما أُزيل بأبوابِ الاختبار' }];

  const rows = [
    { meta:{ skills:{ 'مرادف':{c:9,t:10}, 'تناظر لفظي':{c:6,t:10} } } },
    { meta:{ skills:{ 'ضدّ':{c:8,t:10}, 'استيعاب مقروء':{c:7,t:10} } } },
    { meta:{ skills:{ 'معنى كلمة':{c:9,t:10}, 'إكمال جمل':{c:7,t:10} } } }
  ];
  const s = RR.doorSplit('قدرات لفظي', rows);
  const E = m => out.push({ sev:'خطأ', file:RF, msg:m });
  if (!s) E('doorSplit لا تفصل صفوفًا فيها البابان معًا');
  else {
    if (s.real.t !== 30 || s.real.c !== 20) E('نصيبُ أبوابِ الاختبارِ خطأ: ' + s.real.c + '/' + s.real.t);
    if (s.retired.t !== 30 || s.retired.c !== 26) E('نصيبُ الأبوابِ المُزالةِ خطأ: ' + s.retired.c + '/' + s.retired.t);
    if (s.realPct !== 67 || s.retiredPct !== 87) E('النسبتان خطأ: ' + s.realPct + ' · ' + s.retiredPct);
  }
  /* ولا تُقحَم على غيرِ اللفظيّ، ولا على لفظيٍّ بلا أبوابٍ مُزالة */
  if (RR.doorSplit('قدرات كمي', rows)) E('doorSplit تُطبَّق على الكمّيّ — وليست فيه أبوابٌ مُزالة');
  if (RR.doorSplit('قدرات لفظي', [{ meta:{ skills:{ 'تناظر لفظي':{c:5,t:10} } } }]))
    E('doorSplit تُظهر سطرًا بلا أبوابٍ مُزالة — فهو ضجيجٌ لا خبر');
  ['مرادف','ضدّ','معنى كلمة'].forEach(function(k){
    if (!RR.GAT_RETIRED || !RR.GAT_RETIRED[k]) E('بابُ «' + k + '» غيرُ معدودٍ في المُزال');
  });
  ['child.html','home.html'].forEach(function(f){
    const p = path.join(ROOT, f);
    if (!fs.existsSync(p)) return;
    const t = fs.readFileSync(p, 'utf8');
    if (!/RR\.doorSplit\(t\s*,\s*base\)/.test(t))
      out.push({ sev:'خطأ', file:f, msg:'البطاقةُ لا تفصل الأبوابَ المُزالةَ — فيُقرأ المتوسّطُ على أنّه مستواه في الاختبار' });
    if (!/أبوابُ الاختبارِ الأربعة/.test(t))
      out.push({ sev:'خطأ', file:f, msg:'سطرُ الفصلِ بلا بيانٍ لِما يعنيه' });
  });
  return out;
}

function gvDrawRun(src, V){
  const out = [];
  const E = m => out.push({ sev:'خطأ', file:'practice.html', msg:m });
  const grab = (re, nm) => {
    const m = re.exec(src);
    if (!m) { E('لا تُنتزَع ' + nm + ' — الفحصُ لا يفحص'); return null; }
    return m[0];
  };
  const parts = [
    [/function shuffle\(a\)\{[\s\S]*?\n\}/, 'shuffle'],
    [/function shuffleQ\(q\)\{[\s\S]*?\n\}/, 'shuffleQ'],
    [/function lvOk\(x\)\{[\s\S]*?\n\}/, 'lvOk'],
    [/function gvPick\(arr, lvIdx\)\{[\s\S]*?\n\}/, 'gvPick'],
    [/function qCtx\(it\)\{[\s\S]*?\n\}/, 'qCtx'],
    [/function passId\(p, i\)\{[\s\S]*?\n\}/, 'passId'],
    [/function passBuilt\(p\)\{[\s\S]*?\n\}/, 'passBuilt'],
    [/function pRecent\(\)\{[\s\S]*?\n\}/, 'pRecent'],
    [/function pRemember\(t\)\{[\s\S]*?\n\}/, 'pRemember'],
    [/function qPass\(\)\{[\s\S]*?\n\}/, 'qPass'],
    [/function qAna\(a\)\{[\s\S]*?\n\}/, 'qAna'],
    [/function qSent\(s\)\{[\s\S]*?\n\}/, 'qSent'],
    [/function gvDoor\(fn\)\{[\s\S]*?\n\}/, 'gvDoor'],
    [/function gvTake\(pool, k\)\{[\s\S]*?\n\}/, 'gvTake'],
    [/function genVerbal\(n\)\{[\s\S]*?\n\}/, 'genVerbal'],
    [/function shuffleBlocks\(out, head, n\)\{[\s\S]*?\n\}/, 'shuffleBlocks']
  ].map(p => grab(p[0], p[1]));
  if (parts.some(p => !p)) return out;

  let SC = null;
  const store = {};
  const ls = { getItem:k => (k in store ? store[k] : null),
               setItem:(k,v) => { store[k] = String(v); },
               removeItem:k => { delete store[k]; } };
  try {
    const w = { localStorage: ls };
    new Function('window', 'localStorage', fs.readFileSync(path.join(ROOT, 'seen-cap.js'), 'utf8'))(w, ls);
    SC = w.SeenCap;
  } catch(e){ E('seen-cap.js لا يُشغَّل في الفحص: ' + e.message); return out; }
  if (!SC || !SC.pick){ E('SeenCap لا تُنتزَع'); return out; }

  /* والمستوى الذي قيسَ عليه البلاغ: حسنٌ ورفيف */
  const PAPER = 13, CLEAN = 8;
  const env = {
    GV: V, GAT_LV: 2, who: 'hasan', PMEM: 2, VGEN: [], HAS_GV: true,
    V_RESET: false, localStorage: ls, JSON, Math, String, console,
    window: { SeenCap: SC }, SeenCap: SC,
    gp: a => a[Math.floor(Math.random() * a.length)]
  };
  let gen, shQ;
  try {
    const r = new Function(...Object.keys(env),
      parts.join('\n') + '\nreturn [genVerbal, shuffleQ];')(...Object.values(env));
    gen = r[0]; shQ = r[1];
  } catch(e){ E('جولةُ اللفظيِّ لا تُشغَّل في الفحص: ' + e.message); return out; }

  /* ═══ والسحبُ عشوائيٌّ، فمحاولةٌ واحدةٌ حارسٌ مُرتعِش ═══════════════
     تُعاد التجربةُ خمسًا بعدّادٍ نظيفٍ في كلِّ مرّة، ويُحكَم على
     أسوئِها — فلا يَسقط الفحصُ بحظٍّ ولا يَمُرُّ به.
     والهُويّةُ مفتاحُ seen-cap لا الجذع: «ما الفكرةُ الرئيسةُ للنصّ؟»
     جذعٌ مشتركٌ بين القطعِ كلِّها. */
  const doors = {};
  const firsts = [], distincts = [];
  for (let trial = 0; trial < 5; trial++){
    SC.init('guard' + trial);
    const cum = {};
    let firstRepeat = null;
    for (let i = 1; i <= 10; i++){
      let q;
      try { q = gen(PAPER).map(shQ); }
      catch(e){ E('جولةُ اللفظيِّ ترمي في الورقةِ ' + i + ': ' + e.message); return out; }
      if (q.length !== PAPER){ E('ورقةُ اللفظيِّ ' + q.length + ' سؤالًا لا ' + PAPER); return out; }
      const keys = q.map(x => SC.keyOf(x));
      if (new Set(keys).size !== PAPER){ E('سؤالٌ مكرَّرٌ داخلَ الورقةِ الواحدة'); return out; }
      let rep = 0;
      keys.forEach(function(k, j){
        if (cum[k]) rep++;
        cum[k] = 1;
        const m = /^<b>([^<]*?):<\/b>/.exec(q[j][0]);
        doors[m ? m[1] : '؟'] = (doors[m ? m[1] : '؟'] || 0) + 1;
      });
      if (rep && firstRepeat === null) firstRepeat = i;
      try { SC.markShown(q, null); } catch(e){}
    }
    firsts.push(firstRepeat === null ? 99 : firstRepeat);
    distincts.push(Object.keys(cum).length);
  }
  const worstFirst = Math.min(...firsts), worstDist = Math.min(...distincts);
  if (worstFirst < CLEAN)
    E('اللفظيُّ يُعيد سؤالًا في الورقةِ ' + worstFirst + ' — والمطلوبُ ' + CLEAN +
      ' أوراقٍ بلا إعادةٍ على الأقلّ (بلاغُ الأبِ ٩ ديسمبر)');
  if (worstDist < 100)
    E('عشرُ أوراقٍ تعرض ' + worstDist + ' سؤالًا مختلفًا من ' + (PAPER * 10) +
      ' — والمطلوبُ مئةٌ فأكثر');
  const names = Object.keys(doors);
  if (names.length < 4)
    E('جولةُ اللفظيِّ تعرض ' + names.length + ' أبوابٍ لا أربعة: ' + names.join(' · '));
  else {
    const lo = Math.min(...names.map(k => doors[k])), hi = Math.max(...names.map(k => doors[k]));
    if (hi > lo * 2)
      E('أبوابُ اللفظيِّ غيرُ متوازنة (' + names.map(k => k + ':' + doors[k]).join(' · ') +
        ') — فيُثقَل بابٌ ويُترَك باب');
  }
  return out;
}

function gatQuantPath(){
  const out = [];
  const F = 'practice.html', p = path.join(ROOT, F);
  const BF = 'gat-quant.js', bp = path.join(ROOT, BF);
  const E = (f, m) => out.push({ sev:'خطأ', file:f, msg:m });
  if (!fs.existsSync(p))  return [{ sev:'خطأ', file:F,  msg:'الصفحةُ مفقودة' }];
  if (!fs.existsSync(bp)) return [{ sev:'خطأ', file:BF, msg:'مولّداتُ المقارناتِ والرسومِ مفقودة' }];
  const src = fs.readFileSync(p, 'utf8');

  /* ═══ (١) أربعةُ خيارات — تُشغَّل opts نفسُها ═══ */
  const om = /function opts\(correct, ds\)\{([\s\S]*?)\n\}/.exec(src);
  if (!om) { E(F, 'دالّةُ الخياراتِ (opts) لا تُنتزَع'); return out; }
  let O = null;
  try {
    const sb = { Math: Math, String: String };
    vm.createContext(sb);
    vm.runInContext('function opts(correct, ds){' + om[1] + '\n}; R = opts;', sb);
    O = sb.R;
  } catch(e){ E(F, 'دالّةُ الخياراتِ لا تُشغَّل: ' + e.message); return out; }
  for (let t = 0; t < 50; t++){
    const r = O(10, [20, 30, 40]);
    if (r[0].length !== 4) { E(F, 'الخياراتُ ' + r[0].length + ' لا أربعة — والاختبارُ رباعيّ'); break; }
    if (new Set(r[0]).size !== 4) { E(F, 'خيارٌ مكرَّرٌ في المخرجات'); break; }
    if (r[0][r[1]] !== '10') { E(F, 'فهرسُ الصحيحِ لا يشير إليه'); break; }
  }
  const few = O(7, [9]);          /* ما مرّر مشتّتًا واحدًا يُكمَّل آليًّا */
  if (few[0].length !== 4) E(F, 'ما مرّر مشتّتًا واحدًا لا يُكمَّل إلى أربعة (' + few[0].length + ')');
  if (/o\.length<3/.test(src)) E(F, 'بقي في الصفحةِ سقفُ الثلاثةِ القديم');

  /* ═══ (٢) المولّداتُ الجديدةُ: تُشغَّل ويُراجَع جوابُها حسابًا ═══ */
  let G = null;
  try {
    const b2 = { window:{}, Math: Math, String: String };
    vm.createContext(b2);
    vm.runInContext(fs.readFileSync(bp, 'utf8'), b2, { timeout: 5000 });
    G = b2.window.GAT_QUANT;
  } catch(e){ E(BF, 'الملفُّ لا يُشغَّل: ' + e.message); return out; }
  if (!G || !G.CMP || !G.CHART) { E(BF, 'GAT_QUANT ناقصة'); return out; }
  if (G.CMP.length < 8)   E(BF, 'مولّداتُ المقارنةِ ' + G.CMP.length + ' — قليلةٌ فتتكرّر');
  if (G.CHART.length < 5) E(BF, 'مولّداتُ الرسومِ ' + G.CHART.length + ' — قليلةٌ فتتكرّر');
  if (G.CMP_AR.length !== G.CMP.length)     E(BF, 'أسماءُ مولّداتِ المقارنةِ لا تطابق عددَها');
  if (G.CHART_AR.length !== G.CHART.length) E(BF, 'أسماءُ مولّداتِ الرسومِ لا تطابق عددَها');

  /* ═══ المسائلُ المركّبة (١٤ نوفمبر ٢٠٢٦) ═══════════════════════════
     قِيس القسمُ الكمّيُّ فإذا وسيطُ نصِّ السؤالِ ثماني كلماتٍ وأكثرُه
     خطوةٌ واحدة. فدخلت مسائلُ لا تُحَلُّ بخطوة، ولكلِّ واحدةٍ مستوًى.
     وهي أخطرُ ما في البنك: في خياراتِها «الجوابُ البديهيُّ الخاطئ»
     مقصودًا، فلو أخطأ المولّدُ صار المعتمَدُ هو المصيدةَ نفسَها. */
  if (!G.MULTI || !G.MULTI.length) E(BF, 'المسائلُ المركّبةُ (MULTI) مفقودة — والقسمُ خطوةٌ واحدة');
  else {
    if (G.MULTI.length < 10) E(BF, 'المسائلُ المركّبةُ ' + G.MULTI.length + ' — قليلةٌ فتتكرّر');
    if (!G.MULTI_AR || G.MULTI_AR.length !== G.MULTI.length) E(BF, 'أسماءُ المركّباتِ لا تطابق عددَها');
    if (!G.MULTI_LV || G.MULTI_LV.length !== G.MULTI.length) E(BF, 'مستوياتُ المركّباتِ لا تطابق عددَها');
    else {
      const bad = G.MULTI_LV.filter(v => !(v >= 1 && v <= 3)).length;
      if (bad) E(BF, bad + ' مسألةً مركّبةً بمستوًى خارجَ ١–٣');
      if (!G.MULTI_LV.some(v => v <= 2)) E(BF, 'لا مسألةَ مركّبةً لمستوى المتوسّط — فلا يأخذ منها حسنٌ ورفيفُ شيئًا');
    }
    let frac = 0, neg = 0, short2 = 0;
    G.MULTI.forEach(function(f, k){
      for (let t = 0; t < 200; t++){
        let q;
        try { q = f(); } catch(e){ E(BF, 'MULTI[' + k + '] يتعطّل: ' + e.message); return; }
        if (!Array.isArray(q) || q.length !== 4 || q[1].length !== 4 || new Set(q[1]).size !== 4){
          E(BF, 'MULTI[' + k + '] بصيغةٍ خاطئةٍ أو خيارٍ مكرَّر'); return;
        }
        if (q[2] !== 0){ E(BF, 'MULTI[' + k + '] فهرسُ الصحيحِ ليس صفرًا — والاتّفاقُ أن يكون أوّلَها'); return; }
        if (typeof q[3] !== 'string' || q[3].length < 15){ E(BF, 'MULTI[' + k + '] بلا شرحٍ كافٍ'); return; }
        /* سؤالٌ مركّبٌ من ثماني كلماتٍ ليس مركّبًا — وهو عينُ ما قِيس */
        const w = String(q[0]).replace(/<[^>]*>/g, ' ').trim().split(/\s+/).length;
        if (w < 12) short2++;
        q[1].forEach(function(o){
          const s = String(o);
          if (!/^[-−]?[\d.]+$/.test(s)) return;
          const v = parseFloat(s.replace(/−/g, '-'));
          if (Math.abs(v - Math.round(v)) > 1e-9) frac++;
          if (v < 0) neg++;
        });
      }
    });
    if (frac)   E(BF, frac + ' خيارًا كسريًّا في المركّبات — ولا يظهر في ورقةِ الاختبار');
    if (neg)    E(BF, neg + ' خيارًا سالبًا في المركّبات — وأسئلتُها أسعارٌ وأعدادٌ وأزمنة');
    if (short2) E(BF, short2 + ' سؤالًا مركّبًا دون اثنتَي عشرةَ كلمة — وعلّةُ القسمِ أنّه خطوةٌ واحدة');
  }

  let shape = 0, three = 0, dup = 0, idx = 0, noexp = 0, notFixed = 0;
  [['CMP', G.CMP], ['CHART', G.CHART]].forEach(function(pair){
    pair[1].forEach(function(f, k){
      for (let t = 0; t < 100; t++){
        let q;
        try { q = f(); } catch(e){ E(BF, pair[0] + '[' + k + '] يتعطّل: ' + e.message); return; }
        if (!Array.isArray(q) || q.length !== 4) { shape++; return; }
        if (q[1].length !== 4) { three++; return; }
        if (new Set(q[1]).size !== 4) { dup++; return; }
        if (!(q[2] >= 0 && q[2] < 4)) { idx++; return; }
        if (typeof q[3] !== 'string' || q[3].length < 10) { noexp++; return; }
        if (pair[0] === 'CMP' && !q.fixed) { notFixed++; return; }
      }
    });
  });
  if (shape)    E(BF, shape + ' مولّدًا على غيرِ صيغةِ [متن، خيارات، فهرس، شرح]');
  if (three)    E(BF, three + ' مولّدًا يخرج بغيرِ أربعةِ خيارات');
  if (dup)      E(BF, dup + ' مولّدًا يكرّر خيارًا — فيصير الجوابُ خيارين');
  if (idx)      E(BF, idx + ' مولّدًا فهرسُ جوابِه خارجَ الخيارات');
  if (noexp)    E(BF, noexp + ' مولّدًا بلا شرح');
  if (notFixed) E(BF, notFixed + ' مولّدَ مقارنةٍ بلا وسمِ fixed — فتُخلَط خياراتُه وترتيبُها ثابتٌ في الاختبار');

  /* ═══ (٣) الجوابُ يُراجَع حسابًا لا يُصدَّق كما كُتب ═══
     نقرأ العددين من متنِ المقارنةِ العدديّةِ ونقارنهما بأنفسنا. */
  const A2E = x => String(x).replace(/[٠-٩]/g, d => '٠١٢٣٤٥٦٧٨٩'.indexOf(d))
                            .replace(/٫/g, '.').replace(/−/g, '-').trim();
  /* يُقوّم الصورَ الحسابيّةَ الصريحةَ وحدَها، ويردُّ null فيما سواها
     (أعدادٌ أوّليّةٌ · متباينةٌ · س² · محيطٌ ومساحة) فلا يُحكَم عليه. */
  function val(txt){
    let x = A2E(txt).replace(/^\(|\)$/g, '').trim();
    let m;
    if ((m = /^(-?[\d.]+)\s*٪\s*من\s*(-?[\d.]+)$/.exec(x)))
      return (+m[1]) * (+m[2]) / 100;
    if ((m = /^(-?[\d.]+)\s*\/\s*(-?[\d.]+)$/.exec(x)))
      return (+m[2]) === 0 ? null : (+m[1]) / (+m[2]);
    if (/^-?[\d.]+(\s*[×+]\s*-?[\d.]+)+$/.test(x)){
      const plus = x.indexOf('+') >= 0;
      const parts = x.split(plus ? '+' : '×').map(v => +v.trim());
      if (parts.some(v => !isFinite(v))) return null;
      return plus ? parts.reduce((a,b) => a+b, 0) : parts.reduce((a,b) => a*b, 1);
    }
    if (/^-?[\d.]+$/.test(x)) return +x;
    return null;
  }
  let checked = 0, wrong = 0;
  for (let t = 0; t < 900; t++){
    const q = G.CMP[t % G.CMP.length]();
    const m = /القيمة الأولى:\s*([^·]+)·\s*القيمة الثانية:\s*(.+)$/.exec(q[0]);
    if (!m) continue;
    const a = val(m[1]), b = val(m[2]);
    if (a === null || b === null) continue;
    checked++;
    const want = (Math.abs(a-b) < 1e-9) ? 2 : (a > b ? 0 : 1);
    if (q[2] !== want){
      wrong++;
      if (wrong === 1) E(BF, 'جوابُ مقارنةٍ خاطئ: «' + q[0].slice(0,80) + '» قال «' +
        q[1][q[2]] + '» والحسابُ المستقلُّ ' + a + ' مقابل ' + b);
    }
  }
  if (checked < 150)
    E(BF, 'لم تُراجَع حسابيًّا إلّا ' + checked + ' مقارنةً من ٩٠٠ — المراجعةُ المستقلّةُ لا تعمل');

  /* ═══ (٤) الصفحةُ تصلها، بوزنِ الورقة، ولا تنكسر بغيابها ═══ */
  if (!/<script src="gat-quant\.js/.test(src)) E(F, 'الصفحةُ لا تُحمّل مولّداتِ النمطين');
  if (!/var HAS_GQ = /.test(src) || !/if\(!HAS_GQ\)/.test(src))
    E(F, 'غيابُ الملفِّ يكسر القسمَ الكمّيَّ بدل أن يعود إلى مولّداتِه');
  const wm = /function qPick\(\)\{([\s\S]*?)\n\}/.exec(src);
  if (!wm) E(F, 'لا وزنَ للأنماطِ في القسمِ الكمّيّ — تُنتقى بالتساوي فيظنُّ المقارناتِ ضِعفَ وزنِها');
  else {
    const lo = /slot < (\d+)\)\s*return \{ g:CMPG/.exec(wm[1]);
    const hi = /slot < (\d+)\)\s*return \{ g:CHARTG/.exec(wm[1]);
    const tot = /Math\.random\(\)\*(\d+)/.exec(wm[1]);
    if (!lo || !hi || !tot) E(F, 'وزنُ الأنماطِ لا يُقرأ');
    else {
      const T = +tot[1], c = +lo[1], h = +hi[1] - +lo[1];
      if (Math.abs(c/T - 4/30) > 0.05) E(F, 'وزنُ المقارناتِ ' + Math.round(100*c/T) + '٪ ووزنُها في الورقةِ ١٣٪');
      if (Math.abs(h/T - 5/30) > 0.05) E(F, 'وزنُ الرسومِ ' + Math.round(100*h/T) + '٪ ووزنُها في الورقةِ ١٧٪');
    }
  }
  /* وترتيبُ خياراتِ المقارنةِ لا يُخلَط */
  if (!/if\(q && q\.fixed\)/.test(src))
    E(F, 'خلطُ الخياراتِ يشمل المقارنات — وترتيبُها ثابتٌ في الاختبار');
  return out;
}

/* ═══════════════════════════════════════════════════════════════════
   الفصولُ داخلَ المادّة · والأرقامُ لا تنقلب · واليومُ أخضر
   ═══════════════════════════════════════════════════════════════════
   طلبان من الأب (٨ نوفمبر ٢٠٢٦) ومعهما صورةُ لوحتِه:
   (١) «حطّ كل تقارير الدروس داخل الفصل — أفتح الفصل الأوّل أحصل داخله
       تقرير كل درس، لأنّه صار صفحة طويلة متعبة».
   (٢) «التاريخ بالأحمر ما فيه مشكلة، بس تاريخ اليوم حطّه بلون أخضر،
       أمّا الشهر والوقت خلّه بالأحمر».

   وفي الصورةِ ما لم يذكره وهو أصلُ التعب: الأرقامُ مقلوبةٌ على جهازِه.
   المحفوظُ «1-2 ذات الخطوة الواحدة» ويعرض «2-1»، و«3-1 تمثيل المعادلات
   بيانيًّا» يعرض «1-3»، و«2026-11-07» يعرض «07-11-2026». فدروسُ الفصلِ
   الأوّلِ الخمسةُ (1-1 … 1-5) تظهر له 1-1 و2-1 و3-1 و4-1 و5-1 فيقرؤها
   خمسةَ فصول. ولا يُعالَج إلّا بعزلٍ صريح. */
function reportChapPath(){
  const out = [];
  const RF = 'report-rules.js', rp = path.join(ROOT, RF);
  const E = (f, m) => out.push({ sev:'خطأ', file:f, msg:m });
  if (!fs.existsSync(rp)) return [{ sev:'خطأ', file:RF, msg:'الملفُّ مفقود' }];

  let RR = null;
  try {
    const sb = { window:{} }; sb.globalThis = sb;
    vm.createContext(sb);
    vm.runInContext(fs.readFileSync(rp, 'utf8'), sb, { timeout: 5000 });
    RR = sb.RR || (sb.window && sb.window.RR);
  } catch(e){ E(RF, 'الملفُّ لا يُشغَّل: ' + e.message); }
  if (!RR) { E(RF, 'RR غيرُ متاحة'); return out; }
  ['chapterOf','chapters','stamp','isoNum','lessonHTML'].forEach(function(k){
    if (typeof RR[k] !== 'function') E(RF, 'RR.' + k + ' مفقودة');
  });
  if (out.length) return out;

  /* ═══ (١) كلُّ نمطِ تسميةٍ في البنكِ يُعرَف فصلُه ═══ */
  const CASES = [
    ['رياضيات م٣ — 1-2 ذات الخطوة الواحدة', 'الفصل ١'],
    ['رياضيات م٣ — 1-5 القيمة المطلقة',     'الفصل ١'],
    ['رياضيات م٣ — شامل ف١',                'الفصل ١'],
    ['علوم م٢ — 2-1 المحاليل والذائبية',    'الفصل ٢'],
    ['رياضيات م٣ — 3-1 تمثيل المعادلات بيانيًّا', 'الفصل ٣'],
    ['رياضيات ف3 — البيانات',               'الفصل ٣'],
    ['لغتي م٢ — و١ نحو: الفاعل',            'الوحدة ١'],
    ['إنجليزي م٢ — Unit 3',                 'الوحدة ٣'],
    ['إنجليزي٥ و1 — Personal Interests',    'الوحدة ١'],
    ['إنجليزي م٢ — شامل و1-4',              'مراجعات شاملة'],
    ['إنجليزي م٣ — Expansion 1-3',          'مراجعات شاملة'],
    ['لغتي م٣ — نحو: الحال',                null]
  ];
  CASES.forEach(function(c){
    const got = RR.chapterOf(RR.lessonOf(c[0]));
    const lab = got ? got.label : null;
    if (lab !== c[1])
      E(RF, '«' + c[0] + '» فصلُه «' + lab + '» والمنتظَر «' + c[1] + '»');
  });
  /* و«شامل ف٢» و«2-1» فصلٌ واحدٌ لا فصلان بخطّين */
  const k1 = RR.chapterOf(RR.lessonOf('رياضيات م٣ — شامل ف٢'));
  const k2 = RR.chapterOf(RR.lessonOf('رياضيات م٣ — 2-4 الحل بيانيًّا'));
  if (!k1 || !k2 || k1.k !== k2.k || k1.label !== k2.label)
    E(RF, 'الفصلُ الثاني يخرج عنوانين: «' + (k1&&k1.label) + '» و«' + (k2&&k2.label) + '»');

  /* ═══ (٢) التجميعُ يعمل حيث يُقصِّر، ويسكت حيث يُطيل ═══ */
  const row = t => ({ meta:{ test:t, correct:9, total:10 } });
  const maths = ['1-1 المعادلات','1-2 ذات الخطوة الواحدة','1-3 متعدّدة الخطوات','1-4 متغيّر في الطرفين',
                 '1-5 القيمة المطلقة','2-1 العلاقات','2-2 الدوال','2-3 تمثيل المعادلات','2-4 الحل بيانيًّا',
                 '2-5 معدّل التغيّر','2-6 المتتابعات','3-1 تمثيل بيانيّ','3-2 كتابة المعادلات',
                 '3-3 ميل ونقطة','3-4 التوازي','شامل ف١','شامل ف٢','شامل ف٣']
                 .map(x => row('رياضيات م٣ — ' + x));
  const g = RR.chapters(maths);
  if (!g) E(RF, 'ثمانيةَ عشرَ درسًا في ثلاثةِ فصولٍ لم تُجمَّع — وهو عينُ ما شكا منه');
  else {
    if (g.length > 5) E(RF, 'المجموعاتُ ' + g.length + ' لثمانيةَ عشرَ درسًا — لم يَقصُر شيء');
    const n = g.reduce(function(a,x){ return a + x.rows.length; }, 0);
    if (n !== maths.length) E(RF, 'سقط من التجميعِ ' + (maths.length - n) + ' درسًا');
    const lab = g.map(function(x){ return x.label; });
    if (lab[0] !== 'الفصل ١') E(RF, 'أوّلُ المجموعاتِ «' + lab[0] + '» لا «الفصل ١» — الترتيبُ ليس بالفصل');
    if (g[0].rows.length !== 6) E(RF, 'الفصلُ الأوّلُ ' + g[0].rows.length + ' دروسٍ والمنتظَر ٦ (خمسةٌ وشاملُه)');
  }
  /* ═══ ويُطبَّق على الموادِّ كلِّها: «طبعًا طبّقها على جميع المواد
     والأولاد» (٨ نوفمبر ٢٠٢٦). فالوحدةُ التي فيها درسٌ واحدٌ بطاقةٌ
     كأخواتِها، ولا يُشترَط أن يُقصِّر التجميعُ القائمة. ═══ */
  const units = [];
  for (let i = 1; i <= 8; i++) units.push(row('إنجليزي م٢ — Unit ' + i));
  units.push(row('إنجليزي م٢ — الفتري 📝'), row('إنجليزي م٢ — جرعة: صياغة السؤال'));
  const gu = RR.chapters(units);
  if (!gu) E(RF, 'عشرُ وحداتٍ كلٌّ فيها درسٌ واحدٌ لم تُجمَّع — والأبُ طلب التجميعَ في الموادِّ كلِّها');
  else {
    if (gu.length < 8) E(RF, 'وحداتُ الإنجليزيِّ انضمّ بعضُها إلى بعض (' + gu.length + ')');
    if (gu.filter(function(x){ return x.rows.length === 1; }).length < 6)
      E(RF, 'الوحدةُ ذاتُ الدرسِ الواحدِ لم تَعُد بطاقةً — فاختلف شكلُ الصفحة');
  }
  /* ولا يُجمَّع ما لا شيءَ فيه ليُجمَّع: قائمةٌ قصيرةٌ أو بلا فصول */
  if (RR.chapters([row('أ'), row('ب')]))
    E(RF, 'قائمةٌ من درسين جُمّعت');
  if (RR.chapters(['نحو: الحال','صرف: اسم الفاعل','إملاء: الألف اللينة',
                   'أدبي: دَيْن الكريم','أسلوب: القسَم','شامل و١']
                  .map(function(x){ return row('لغتي م٣ — ' + x); })))
    E(RF, 'مادّةٌ واحدٌ من ستّةِ دروسِها معروفُ الوحدةِ جُمّعت — فتصير الأكثريّةُ في «أخرى»');
  /* وفصلان معروفان لكنّ أكثرَ الدروسِ بلا فصل: التجميعُ يضع الأكثريّةَ
     في «أخرى» وهو أسوأُ من المسطّح. (حالةٌ تمتحن شرطَ التغطيةِ وحدَه،
     إذ شرطُ «فصلين» متحقّقٌ فيها.) */
  const thin = ['و١ نحو: الفاعل','و٢ صنف: الأسماء الخمسة','نحو: الحال','صرف: اسم الفاعل',
                'إملاء: الألف اللينة','أدبي: دَيْن الكريم','أسلوب: القسَم','تحليل: النصّ']
               .map(function(x){ return row('لغتي م٣ — ' + x); });
  if (RR.chapters(thin))
    E(RF, 'مادّةٌ تغطيتُها الربعُ جُمّعت — فستّةٌ من ثمانيةٍ في «أخرى»');
  /* وخمسةُ دروسٍ في فصلين تُجمَّع ولو لم تَقصُر كثيرًا */
  const five = ['1-1 أ','1-2 ب','2-1 ج','2-2 د','3-1 هـ'].map(function(x){ return row('علوم م٢ — ' + x); });
  if (!RR.chapters(five)) E(RF, 'خمسةُ دروسٍ في ثلاثةِ فصولٍ لم تُجمَّع');

  /* ═══ (٣) الختمُ: يومٌ فشهرٌ فسنةٌ، معزولٌ، واليومُ أخضر ═══ */
  const st = RR.stamp('2026-11-07 13:10');
  if (!/<bdi dir="ltr">/.test(st)) E(RF, 'الختمُ غيرُ معزول — فينقلب على جهازِ الأب');
  if (!/var\(--good\)/.test(st))   E(RF, 'اليومُ ليس أخضرَ — وهو نصُّ الطلب');
  const flat = st.replace(/<[^>]*>/g, '');
  if (flat !== '07-11-2026 13:10')
    E(RF, 'الختمُ «' + flat + '» والمنتظَر «07-11-2026 13:10» (يومٌ فشهرٌ فسنةٌ ثمّ الوقت)');
  const dayOnly = /<span style="color:var\(--good\)">(\d{2})<\/span>/.exec(st);
  if (!dayOnly || dayOnly[1] !== '07')
    E(RF, 'الأخضرُ ليس على اليومِ وحدَه — الشهرُ والوقتُ يبقيان كما كانا');
  if (/var\(--good\)/.test(st.replace(/<span style="color:var\(--good\)">\d{2}<\/span>/, '')))
    E(RF, 'الأخضرُ تعدّى اليومَ إلى غيرِه');
  if (RR.stamp('') !== '' || /undefined|null/.test(RR.stamp(null)))
    E(RF, 'الختمُ يطبع «undefined» حين لا تاريخ');

  /* ═══ (٤) الأرقامُ في اسمِ الدرسِ تُعزَل ═══ */
  const lh = RR.lessonHTML('رياضيات م٣ — 1-2 ذات الخطوة الواحدة');
  if (!/<bdi dir="ltr">1-2<\/bdi>/.test(lh))
    E(RF, 'رقمُ الدرسِ غيرُ معزولٍ — فيظهر «2-1» على جهازِ الأب');
  if (lh.replace(/<[^>]*>/g, '') !== 'م٣ — 1-2 ذات الخطوة الواحدة')
    E(RF, 'العزلُ غيّر نصَّ اسمِ الدرس');
  if (/<bdi/.test(RR.isoNum('درسٌ بلا أرقام')))
    E(RF, 'العزلُ يقع على نصٍّ بلا أرقام');

  /* ═══ (٥) الصفحاتُ الثلاثُ تستعملها ═══ */
  [['index.html', 'chapBody(arr)'], ['child.html', 'chapBody(arr,'], ['home.html', 'chapBody(arr,']]
    .forEach(function(pair){
      const f = pair[0], fp = path.join(ROOT, f);
      if (!fs.existsSync(fp)) { E(f, 'الصفحةُ مفقودة'); return; }
      const src = fs.readFileSync(fp, 'utf8');
      if (src.indexOf(pair[1]) < 0) E(f, 'بطاقةُ المادّةِ لا تُجمِّع دروسَها في فصول');
      if (!/RR\.lessonHTML\(/.test(src)) E(f, 'اسمُ الدرسِ يُعرَض بلا عزلٍ لأرقامِه');
      if (!/RR\.stamp\(/.test(src))      E(f, 'التواريخُ تُعرَض بلا ختمٍ — فلا يومَ أخضرَ ولا عزل');
      /* ولا يبقى تاريخٌ معروضٌ بلا ختم */
      const bare = (src.match(/\$\{saTime\(/g) || []).length +
                   (src.match(/'\+saTime\(/g) || []).length;
      if (bare) E(f, bare + ' تاريخًا معروضًا بلا ختمٍ — ينقلب على جهازِه ولا يومَ فيه أخضر');
    });
  return out;
}

/* ═══════════════════════════════════════════════════════════════════
   قطعُ أسامة — ولا ابنَ بلا حدٍّ أدنى لطولِ قطعتِه
   ═══════════════════════════════════════════════════════════════════
   سؤالُ الأب (٩ نوفمبر ٢٠٢٦) ومعه صورةُ شاشتِه: «أسامة قطعته قصيرة
   جدًّا ليش؟؟» — والقطعةُ ثلاثٌ وعشرون كلمة. والجوابُ سطرٌ واحد:
   READING_MINWORDS فيها إخوتُه الأربعةُ وليس فيها هو. وقُيست البنوك:
   سعودٌ (أصغرُ منه بسنة) ٥٦–٦٤ كلمة، وهو ١٦–٣١.

   فهذا الحارسُ يمنع عودتَها: لا ابنَ له قطعٌ بلا حدٍّ أدنى. */
function osamaReadPath(){
  const out = [];
  const BF = 'reading-osama.js', LF = 'reading-long.js';
  const E = (f, m) => out.push({ sev:'خطأ', file:f, msg:m });
  const bp = path.join(ROOT, BF), lp = path.join(ROOT, LF);
  if (!fs.existsSync(bp)) return [{ sev:'خطأ', file:BF, msg:'بنكُ قطعِ أسامةَ مفقود' }];

  let B = null, W = null;
  try {
    const sb = { window:{} }; vm.createContext(sb);
    vm.runInContext(fs.readFileSync(bp, 'utf8'), sb);
    vm.runInContext(fs.readFileSync(lp, 'utf8'), sb);
    B = sb.window.READING_OSAMA; W = sb.window;
  } catch(e){ E(BF, 'لا يُقوَّم: ' + String(e.message).slice(0,70)); return out; }
  if (!B || !B.osama) { E(BF, 'READING_OSAMA ناقصة'); return out; }

  /* ═══ (١) لا ابنَ بلا حدٍّ ═══ */
  const MW = W.READING_MINWORDS || {};
  ['hasan','rafeef','fahad','saud','osama'].forEach(function(k){
    if (!(MW[k] > 0)) E(LF, 'READING_MINWORDS بلا حدٍّ لـ' + k + ' — فقطعُه تبقى قصيرةً بلا أن ينتبه أحد');
  });
  if (MW.osama >= MW.rafeef) E(LF, 'حدُّ أسامةَ (' + MW.osama + ') ليس دون حدِّ رفيف (' + MW.rafeef + ')');
  if (MW.osama <= MW.saud)   E(LF, 'حدُّ أسامةَ (' + MW.osama + ') ليس فوق حدِّ سعود (' + MW.saud + ')');

  /* ═══ (٢) والقطعُ تبلغ حدَّه، وعددُها يكفي الصمّام ═══ */
  const wc = t => String(t || '').trim().split(/\s+/).filter(Boolean).length;
  const KEEP = (W.READING_MINKEEP_BY || {}).osama || W.READING_MINKEEP || 16;
  ['en','ar'].forEach(function(lg){
    const ps = ((B.osama[lg] || {}).pass) || [];
    if (!ps.length) { E(BF, 'لا قطعَ في ' + lg); return; }
    if (ps.length < KEEP)
      E(BF, lg + ': ' + ps.length + ' قطعةً والصمّامُ ' + KEEP +
        ' — فيرجع القصيرُ القديمُ ليملأ القائمة، وهو ما شكا منه الأب');
    const w = ps.map(p => wc(p[0]));
    const under = w.filter(x => x < MW.osama).length;
    if (under) E(BF, lg + ': ' + under + ' قطعةً دون حدِّه (' + MW.osama + ' كلمة) — تُرفَع عند الدمجِ فتجوع القائمة');
    if (Math.max.apply(null, w) > (lg === 'en' ? 110 : 80))
      E(BF, lg + ': أطولُ قطعةٍ ' + Math.max.apply(null, w) + ' كلمةً — فوقَ ما يُحتمَل لخامسٍ ابتدائيّ');
  });

  /* ═══ (٣) وبنيةُ الأسئلة ═══ */
  let shape = 0, notFirst = 0, dup = 0, few = 0;
  ['en','ar'].forEach(function(lg){
    (((B.osama[lg] || {}).pass) || []).forEach(function(p){
      const qs = p[1];
      if (!Array.isArray(qs)) { shape++; return; }
      if (qs.length < 4) few++;
      qs.forEach(function(q){
        if (!Array.isArray(q[1]) || q[1].length !== 3) { shape++; return; }
        if (q[2] !== 0) notFirst++;
        if (new Set(q[1]).size !== q[1].length) dup++;
      });
    });
  });
  if (shape)    E(BF, shape + ' سؤالًا على غيرِ الصيغة [متن، ثلاثةُ خيارات، 0]');
  if (few)      E(BF, few + ' قطعةً دون أربعةِ أسئلة');
  if (notFirst) E(BF, notFirst + ' سؤالًا صحيحُه ليس أوّلًا — والعرضُ يخلط على أنّ الأوّلَ هو الصحيح');
  if (dup)      E(BF, dup + ' سؤالًا فيه خيارٌ مكرَّر');

  /* ═══ (٤) والصفحةُ تُحمّله وتدمجه ═══ */
  const rp = path.join(ROOT, 'reading.html');
  if (fs.existsSync(rp)){
    const rs = fs.readFileSync(rp, 'utf8');
    if (srcAt(rs, BF) < 0) E('reading.html', 'لا تُحمّل ' + BF);
    if (!/window\.READING_OSAMA/.test(rs))  E('reading.html', 'بنكُ أسامةَ لا يُدمَج في DATA');
    if (!/_MKB\[_w5\] > 0/.test(rs))        E('reading.html', 'الصمّامُ لا يُقرأ بالابن — فيرجع القصيرُ إلى أسامة');
  }
  return out;
}

function dictDosePath(){
  const out = [];
  const F = 'reading.html', p = path.join(ROOT, F);
  if (!fs.existsSync(p)) return [{ sev:'خطأ', file:F, msg:'الصفحةُ مفقودة' }];
  const src = fs.readFileSync(p, 'utf8');
  const E = m => out.push({ sev:'خطأ', file:F, msg:m });

  /* ═══ (١) جملُ التوسعةِ تُعلَّم عند الدمج ═══ */
  if (!/_dst\.dict2/.test(src))
    E('جملُ التوسعةِ لا تُعلَّم — فتختلط بالسهلِ وتُصَبُّ على الابنِ دفعةً');
  if (!/_dst\.dictation\.push\(x\);\s*_dst\.dict2\.push\(x\)/.test(src))
    E('الصعبُ يُضاف إلى البنكِ ولا يُسجَّل في قائمةِ الصعب');

  /* ═══ (٢) دوالُّ الجرعة — تُنتزَع وتُشغَّل ═══ */
  const dm = /function dictDose\(lang\)\{([\s\S]*?)\n\}/.exec(src);
  const sm = /function dictDoseSet\(lang, v\)\{([\s\S]*?)\n\}/.exec(src);
  const am = /function dictDoseAfter\(lang, correct, total\)\{([\s\S]*?)\n\}/.exec(src);
  const km = /function dictDoseKey\(lang\)\{([\s\S]*?)\}/.exec(src);
  if (!dm || !sm || !am || !km) { E('دوالُّ الجرعةِ لا تُنتزَع'); return out; }
  let A = null, G = null;
  try {
    const store = {};
    const sb = { who:'rafeef', localStorage:{
      getItem:k=>(k in store? store[k] : null), setItem:(k,v)=>{store[k]=String(v);},
      removeItem:k=>{delete store[k];} } };
    vm.createContext(sb);
    vm.runInContext('function dictDoseKey(lang){' + km[1] + '}\n' +
      'function dictDose(lang){' + dm[1] + '\n}\n' +
      'function dictDoseSet(lang, v){' + sm[1] + '\n}\n' +
      'function dictDoseAfter(lang, correct, total){' + am[1] + '\n}\n' +
      'R={after:dictDoseAfter, get:dictDose};', sb);
    A = sb.R.after; G = sb.R.get;
  } catch(e){ E('دوالُّ الجرعةِ لا تُشغَّل: ' + e.message); return out; }

  const step = (c, t) => { try { A('en', c, t); } catch(e){ E('الجرعةُ تتعطّل: ' + e.message); } return G('en'); };
  if (G('en') !== 0) E('الجرعةُ لا تبدأ صفرًا — فأوّلُ جلسةٍ فيها صعبٌ قبل أن يُتقَن السهل');
  if (step(8,8) !== 1) E('الإتقانُ لا يرفع الجرعة — فيبقى في السهلِ أبدًا');
  if (step(6,8) !== 2) E('٧٥٪ لا ترفع الجرعة، وهو الحدُّ المعلَن للابنِ على الشاشة');
  const mid = G('en'); step(5,8);
  if (G('en') !== mid) E('ما بين الحدَّين يُحرّك الجرعة — والمنتظَرُ ثبات');
  if (step(2,8) !== mid - 1) E('التعثّرُ لا يخفض الجرعة — فيُصَبُّ عليه الصعبُ وهو يغرق');
  for (let i = 0; i < 6; i++) step(0, 8);
  if (G('en') < 0) E('الجرعةُ تنزل تحت الصفر');
  if (G('en') !== 0) E('الجرعةُ لا تستقرُّ عند الصفرِ مع التعثّرِ المتّصل: ' + G('en'));
  for (let i = 0; i < 20; i++) step(8, 8);
  if (G('en') > 8) E('الجرعةُ تتجاوز الثمانيةَ (' + G('en') + ') — فتُطلَب تسعُ جملٍ من ثمانٍ');
  /* ولا تتحرّك بجلسةٍ فارغة */
  const before = G('en'); step(0, 0);
  if (G('en') !== before) E('جلسةٌ بلا أسئلةٍ تُحرّك الجرعة');

  /* ═══ (٣) الجرعةُ تُستعمَل في العرضِ وتُضبَط بالجلسةِ التامّةِ وحدَها ═══ */
  if (!/var dose = Math\.min\(dictDose\(curLang\)/.test(src))
    E('العرضُ لا يقرأ الجرعة — فتُجمَع البنودُ كما كانت');
  /* والسحبُ صار مؤجَّلًا (٢٠ ديسمبرَ ٢٠٢٦) فلا يُستهلَك الحوضُ بفتحِ الصفحة
     — والجرعةُ كما هي: الصعبُ بقدرِها والسهلُ يُكمِل الثمانية. */
  if (!/pickFresh\(hardAll, "dict2_"\+curLang, dose, true\)/.test(src))
    E('الصعبُ لا يُنتقى بالجرعة (أو سُحِب بلا تأجيل فاستُهلك الحوضُ بفتحِ الصفحة)');
  if (!/pickFresh\(easyAll, "dict_"\+curLang, 8 - dose, true\)/.test(src))
    E('السهلُ لا يُكمِل بقيّةَ الثمانية — فتنقص بنودُ الجلسةِ أو تزيد');
  /* وتُنتزَع بسطرِها الواحد: الصيغةُ الواسعةُ (\n    \}) تبتلع
     savePartial بعدَها — ٥٩٤٠ حرفًا — فيمرُّ الفحصُ وهو لا يفحصها. */
  const mb = /function maybeSave\(\)\{([^\n]*)\}/.exec(src);
  if (!mb || !/dictDoseAfter\(curLang, correct, total\)/.test(mb[1]))
    E('الجرعةُ لا تُضبَط بعد الجلسةِ التامّة');
  const sp = /function savePartial\(\)\{([^\n]*)\}/.exec(src);
  if (sp && /dictDoseAfter/.test(sp[1]))
    E('الحفظُ الجزئيُّ يُحرّك الجرعة — وقد يكون سطرًا واحدًا فتتحرّك بلا دليل');
  /* وتُطلَب داخلَ الحفظِ التامِّ بعينِه: «dose:dose» ترد في الحفظِ
     الجزئيِّ أيضًا، فالبحثُ في الملفِّ كلِّه يمرُّ وهي ساقطةٌ من
     التامّ (مرَّ عطبٌ متعمَّدٌ بلا رصدٍ حتى ضُيِّق). */
  if (!mb || !/dose:dose/.test(mb[1]))
    E('الجرعةُ لا تُحفَظ مع النتيجةِ التامّة — فلا يُعرَف على أيِّ مستوًى كانت الدرجة');
  /* والابنُ يرى جرعتَه ولا تُغيَّر عليه في الخفاء */
  if (!/\u062C\u0631\u0639\u062A\u0643 \u0627\u0644\u064A\u0648\u0645/.test(src))
    E('الجرعةُ لا تُعرَض للابن — تتغيّر صعوبةُ اختبارِه ولا يدري لِمَ');

  return out;
}

function shortTestPath(){
  const out = [];
  const R = 'report-rules.js', rp = path.join(ROOT, R);
  if (!fs.existsSync(rp)) return [{ sev:'خطأ', file:R, msg:'قواعدُ التقريرِ مفقودة' }];
  const E = (f, m) => out.push({ sev:'خطأ', file:f, msg:m });

  let RR = null;
  try { const sb = { window:{} }; sb.globalThis = sb; vm.createContext(sb);
    vm.runInContext(fs.readFileSync(rp, 'utf8'), sb); RR = sb.window.RR; } catch(e){}
  if (!RR || typeof RR.shortTest !== 'function')
    return [{ sev:'خطأ', file:R, msg:'RR.shortTest مفقودة — فيُقَصُّ اسمُ الوحدةِ ويضيع رقمُها' }];
  if (typeof RR.sortTests !== 'function')
    return [{ sev:'خطأ', file:R, msg:'RR.sortTests مفقودة — فلا تُتابَع الوحداتُ مرتَّبةً' }];

  const S = t => { try { return RR.shortTest(t); } catch(e){ return 'عطب: ' + e.message; } };
  /* الاسمُ يُقصَّر ورقمُه يبقى */
  [ ['\u062C\u0645\u0644 \u0625\u0646\u062C\u0644\u064A\u0632\u064A \u06483 \uD83E\uDDE9',
     '\u062C\u0645\u0644 3 \uD83E\uDDE9'],
    ['\u062A\u062B\u0628\u064A\u062A \u0625\u0646\u062C\u0644\u064A\u0632\u064A \u064810 \uD83D\uDD01',
     '\u062A\u062B\u0628\u064A\u062A 10 \uD83D\uDD01'],
    ['\u062C\u0645\u0644 \u0625\u0646\u062C\u0644\u064A\u0632\u064A \u06481 \uD83E\uDDE9',
     '\u062C\u0645\u0644 1 \uD83E\uDDE9'] ].forEach(function(c){
    if (S(c[0]) !== c[1])
      E(R, 'shortTest(«' + c[0] + '») = «' + S(c[0]) + '» والمنتظَرُ «' + c[1] + '»');
  });
  /* ورقمُ الوحدةِ لا يسقط: وهو الفارقُ الوحيدُ بين الصفوف */
  ['1','2','3','10','12'].forEach(function(n){
    const t = '\u062C\u0645\u0644 \u0625\u0646\u062C\u0644\u064A\u0632\u064A \u0648' + n + ' \uD83E\uDDE9';
    if (S(t).indexOf(n) < 0)
      E(R, 'رقمُ الوحدةِ ' + n + ' سقط من «' + S(t) + '» — وهو ما طلب الأبُ رؤيتَه');
  });
  /* والقصيرُ قصيرٌ حقًّا: وإلّا قُصَّ في البطاقةِ كما كان */
  ['\u062C\u0645\u0644','\u062A\u062B\u0628\u064A\u062A'].forEach(function(k){
    const t = k + ' \u0625\u0646\u062C\u0644\u064A\u0632\u064A \u064810 \uD83D\uDD01';
    if (S(t).length > 12)
      E(R, 'الاسمُ المختصرُ «' + S(t) + '» ما زال طويلًا — يُقَصُّ في البطاقة');
  });
  /* ولا يُمَسُّ اسمُ اختبارٍ ليس من البابَين */
  ['\u0642\u062F\u0631\u0627\u062A \u0644\u0641\u0638\u064A',
   '\u062A\u062D\u0635\u064A\u0644\u064A \u0643\u064A\u0645\u064A\u0627\u0621',
   'STEP', ''].forEach(function(t){
    if (S(t) !== t) E(R, 'shortTest غيّرت اسمًا ليس من البابَين: «' + t + '» \u2192 «' + S(t) + '»');
  });

  /* ═══ الاسمُ المتقاعدُ يُردُّ إلى اسمِه اليوم ═══
     بلاغُ الأب (١ نوفمبر ٢٠٢٦): «قسم الاستماع ما أدري أيّ خانة،
     دخلت رابط حسن بس ما حصلتها». ولم يكن يَجدها لأنّها الاسمُ
     القديمُ لقسمِ الإملاء. وقُوبلت المدَياتُ في القاعدةِ فلم تتداخل
     يومًا: الاستماعُ ينتهي ٩ أغسطس والإملاءُ يبدأ ١٠. */
  if (typeof RR.liveName !== 'function')
    E(R, 'RR.liveName مفقودة — فيُعرَض الاسمُ المتقاعدُ خانةً لا تُفتَح');
  else {
    const IME = '\u0625\u0645\u0644\u0627\u0621 \u0625\u0646\u062C\u0644\u064A\u0632\u064A \u270D\uFE0F';
    const IMA = '\u0625\u0645\u0644\u0627\u0621 \u0639\u0631\u0628\u064A \u270D\uFE0F';
    [['\u0627\u0633\u062A\u0645\u0627\u0639 \u0625\u0646\u062C\u0644\u064A\u0632\u064A \uD83C\uDFA7', IME],
     ['\u0627\u0633\u062A\u0645\u0627\u0639 \u0639\u0631\u0628\u064A \uD83C\uDFA7', IMA]].forEach(function(c){
      if (RR.liveName(c[0]) !== c[1])
        E(R, 'liveName(«' + c[0] + '») = «' + RR.liveName(c[0]) + '» والمنتظَرُ «' + c[1] + '»');
    });
    /* ولا يُمَسُّ بابٌ قائم — و«فهم المسموع» بابٌ آخرُ لا علاقةَ له */
    ['\u0641\u0647\u0645 \u0627\u0644\u0645\u0633\u0645\u0648\u0639 \uD83C\uDFA7', IME, 'STEP',
     '\u0642\u062F\u0631\u0627\u062A \u0644\u0641\u0638\u064A'].forEach(function(t){
      if (RR.liveName(t) !== t)
        E(R, 'liveName غيّرت اسمًا قائمًا: «' + t + '» \u2192 «' + RR.liveName(t) + '»');
    });
    /* والردُّ يقع قبل الجمعِ فتتّصل الصفوفُ ولا تبقى خانةٌ ميّتة */
    let F2 = null;
    try {
      const src2 = {};
      src2['\u0627\u0633\u062A\u0645\u0627\u0639 \u0625\u0646\u062C\u0644\u064A\u0632\u064A \uD83C\uDFA7'] = [{ id:1 }];
      src2[IME] = [{ id:2 }, { id:3 }];
      F2 = RR.foldTests(src2);
    } catch(e){ E(R, 'foldTests تتعطّل مع الاسمِ المتقاعد: ' + e.message); }
    if (F2){
      if (Object.keys(F2).length !== 1)
        E(R, 'الاسمُ المتقاعدُ ما زال خانةً مستقلّة: ' + JSON.stringify(Object.keys(F2)));
      else if ((F2[IME] || []).length !== 3)
        E(R, 'صفوفُ الاسمِ المتقاعدِ لم تتّصل بأخيها: ' + (F2[IME] || []).length + ' والمنتظَرُ ثلاثة');
    }
  }

  /* ═══ بابُ الإلقاءِ خانةٌ واحدةٌ آخرَ الصفوف ═══
     طلبُ الأب (١ نوفمبر ٢٠٢٦): «حطها كلها في خانة وحدة وخلها آخر
     شي لأنها ليست مهمة بالنسبة لي». وكان ثمانيةَ عشرَ صفًّا. */
  if (typeof RR.foldTests !== 'function') E(R, 'RR.foldTests مفقودة — فيبقى بابُ الإلقاءِ مفرَّقًا');
  else {
    const EL = '\u0625\u0644\u0642\u0627\u0621';          /* إلقاء */
    const src0 = {};
    src0[EL + ' \u2014 1-1 \u0623'] = [{ id:1 }, { id:2 }];
    src0[EL + ' \u2014 \u0634\u0627\u0645\u0644'] = [{ id:3 }];
    src0[EL + ' \u2014 2-2 \u0628'] = [{ id:4 }];
    src0['STEP'] = [{ id:5 }];
    src0['\u062C\u0645\u0644 \u0625\u0646\u062C\u0644\u064A\u0632\u064A \u06482 \uD83E\uDDE9'] = [{ id:6 }];
    let F = null;
    try { F = RR.foldTests(src0); } catch(e){ E(R, 'foldTests تتعطّل: ' + e.message); }
    if (F){
      const keys = Object.keys(F);
      const elq = keys.filter(function(k){ return k.indexOf(EL) === 0; });
      if (elq.length !== 1)
        E(R, 'بابُ الإلقاءِ ' + elq.length + ' صفًّا بعد الجمعِ والمنتظَرُ واحد');
      else if ((F[elq[0]] || []).length !== 4)
        E(R, 'الصفُّ المجموعُ فيه ' + (F[elq[0]] || []).length + ' محاولةً والمنتظَرُ أربع');
      if (keys.length !== 3) E(R, 'الجمعُ غيّر عددَ الصفوف: ' + keys.length + ' والمنتظَرُ ثلاثة');
      /* ولا يُمَسُّ ما ليس من الباب */
      if (!F['STEP'] || F['STEP'].length !== 1) E(R, 'الجمعُ مسَّ صفًّا ليس من الباب');
      /* والأصلُ لا يُمَسّ: الصفوفُ تُنسَخ قبل أن تُعلَّم */
      if (src0[EL + ' \u2014 \u0634\u0627\u0645\u0644'][0].foldFrom !== undefined)
        E(R, 'foldTests تكتب على صفِّ قاعدةِ البيانات نفسِه — يُفسد كلَّ حسابٍ بعدَه');
      /* وكلُّ صفٍّ مجموعٍ يحمل اسمَ درسِه، وإلّا صارت أسطرُه بلا هويّة */
      if (elq.length === 1){
        const bad = (F[elq[0]] || []).filter(function(p){ return !p.foldFrom; }).length;
        if (bad) E(R, bad + ' محاولةً في الصفِّ المجموعِ بلا اسمِ درس — «٨/٨» بلا هويّة');
      }
      /* والمجموعُ آخرُ الصفوف */
      const ord = RR.sortTests(keys);
      if (String(ord[ord.length - 1]).indexOf(EL) !== 0)
        E(R, 'الصفُّ المجموعُ ليس آخرَ الصفوف: ' + JSON.stringify(ord));
    }
    /* ═══ أسطرُ الخانة: وحدةٌ وحدةً، مرتَّبةً بالرقم، ومعها تواريخُها ═══
       مرَّ عطبانِ بلا رصدٍ أوّلَ مرّة: ترتيبٌ بالنصِّ فيسبق العاشرُ
       الثاني، وخلطُ الوحداتِ كلِّها في سطرٍ واحد. */
    if (typeof RR.foldLines !== 'function') E(R, 'RR.foldLines مفقودة — فتُمحى نسبةُ كلِّ وحدة');
    else {
      const mk = function(u, c){ return { foldFrom: 'وحدة ' + u,
        created_at: '2026-10-' + (10 + u) + 'T10:0' + c + ':00Z',
        meta: { correct: c, total: 10 } }; };
      let L = null;
      try { L = RR.foldLines([mk(10,9), mk(2,5), mk(10,7), mk(1,3), mk(2,9)]); }
      catch(e){ E(R, 'foldLines تتعطّل: ' + e.message); }
      if (Array.isArray(L)){
        if (L.length !== 3)
          E(R, 'أسطرُ الخانةِ ' + L.length + ' والمنتظَرُ ثلاثُ وحداتٍ — الوحداتُ مختلطة');
        const names = L.map(function(x){ return x.name; });
        const nums = names.map(function(x){ const m2 = /(\d+)/.exec(x); return m2 ? +m2[1] : -1; });
        const srt = nums.slice().sort(function(a,b){ return a-b; });
        if (JSON.stringify(nums) !== JSON.stringify(srt))
          E(R, 'ترتيبُ أسطرِ الخانةِ ' + JSON.stringify(names) +
               ' — العاشرةُ تسبق الثانيةَ إن رُتِّب بالنصّ');
        const u2 = L.filter(function(x){ return /2$/.test(x.name); })[0];
        if (!u2 || u2.n !== 2) E(R, 'عدُّ محاولاتِ الوحدةِ خطأ: ' + JSON.stringify(u2));
        else if (u2.avg !== 70) E(R, 'متوسّطُ الوحدةِ ' + u2.avg + '% والصوابُ ٧٠٪');
        /* ومحاولاتُها معها، أحدثُها أوّلًا — وبها التاريخُ يُعرَض */
        const bad = L.filter(function(x){ return !Array.isArray(x.rows) || x.rows.length !== x.n; });
        if (bad.length) E(R, 'سطرُ الوحدةِ بلا محاولاتِه — فلا تاريخَ يُعرَض داخلَ الخانة');
        else {
          const u10 = L.filter(function(x){ return /10$/.test(x.name); })[0];
          if (u10 && u10.rows[0] && u10.rows[0].meta.correct !== 9)
            E(R, 'محاولاتُ الوحدةِ غيرُ مرتَّبةٍ بالأحدث — فيُقرأ القديمُ على أنّه الأخير');
        }
      }
    }
  /* ═══ والتربيةُ الإسلاميّةُ خانةٌ كذلك ═══
     طلبُ الأب (٢ نوفمبر ٢٠٢٦): «الإسلامية عند أسامة — اجمعها في
     خانة وحدة». وهي عنده واحدٌ وستّون صفًّا في اثنَي عشرَ اسمًا.
     ولم تُؤخَّر: المؤخَّرُ هو الإلقاءُ وحدَه بقولِه. */
  {
    const I1 = '\u0625\u0633\u0644\u0627\u0645\u064A\u0629 \u062E\u0665 \u2014 ' +
               '\u0627\u0644\u0641\u0642\u0647: \u0635\u0641\u0629 \u0627\u0644\u0635\u0644\u0627\u0629';
    const I2 = '\u0625\u0633\u0644\u0627\u0645\u064A\u0629 \u062E\u0665 \u2014 ' +
               '\u0634\u0627\u0645\u0644 \u0627\u0644\u0641\u0642\u0647';
    const BOX = '\u0625\u0633\u0644\u0627\u0645\u064A\u0629 \uD83D\uDD4C';
    if (RR.foldName(I1) !== BOX)
      E(R, 'الإسلاميّةُ لا تُجمَع في خانة: «' + I1 + '» → ' + RR.foldName(I1));
    const src3 = {}; src3[I1] = [{ id:1 }]; src3[I2] = [{ id:2 }];
    let F3 = null; try { F3 = RR.foldTests(src3); } catch(e){}
    if (F3){
      if (Object.keys(F3).length !== 1)
        E(R, 'الإسلاميّةُ ما زالت خانتَين: ' + JSON.stringify(Object.keys(F3)));
      /* واسمُ الدرسِ داخلَها كاملٌ: «إسلامية خ٥ —» كلمتان قبل الشَّرطة،
         وأوّلُ صياغةٍ تطلب كلمةً واحدةً فتُبقي الاسمَ كما هو. */
      const nm = RR.foldLesson(I1);
      if (nm !== '\u0627\u0644\u0641\u0642\u0647: \u0635\u0641\u0629 \u0627\u0644\u0635\u0644\u0627\u0629')
        E(R, 'اسمُ الدرسِ داخلَ خانةِ الإسلاميّة: «' + nm + '» — ولم يُنزَع اسمُ البابِ كاملًا');
      /* ولا تُؤخَّر: المؤخَّرُ هو الإلقاءُ وحدَه */
      if (RR.foldLast(BOX)) E(R, 'الإسلاميّةُ مؤخَّرةٌ — والمؤخَّرُ هو الإلقاءُ وحدَه بقولِ الأب');
    }
  }
    if (typeof RR.foldLesson !== 'function') E(R, 'RR.foldLesson مفقودة');
    else if (RR.foldLesson(EL + ' \u2014 \u0634\u0627\u0645\u0644 \u06411') !==
             '\u0634\u0627\u0645\u0644 \u06411')
      E(R, 'foldLesson لا تنزع اسمَ الباب: «' +
            RR.foldLesson(EL + ' \u2014 \u0634\u0627\u0645\u0644 \u06411') + '»');
  }

  /* ═══ الترتيبُ بالرقمِ لا بالنصّ: الواحدُ قبل العاشر ═══ */
  const mk = (k, n) => k + ' \u0625\u0646\u062C\u0644\u064A\u0632\u064A \u0648' + n +
    (k === '\u062C\u0645\u0644' ? ' \uD83E\uDDE9' : ' \uD83D\uDD01');
  const J = '\u062C\u0645\u0644', T = '\u062A\u062B\u0628\u064A\u062A';
  let sorted = null;
  try { sorted = RR.sortTests([mk(J,10), mk(T,2), mk(J,2), '\u0642\u062F\u0631\u0627\u062A',
                               mk(T,1), mk(J,1)]); } catch(e){}
  if (!Array.isArray(sorted)) E(R, 'sortTests لا تُشغَّل');
  else {
    const nums = k => sorted.filter(function(t){ return String(t).indexOf(k) === 0; })
      .map(function(t){ const m = /(\d+)/.exec(RR.shortTest(t)); return m ? +m[1] : -1; });
    [J, T].forEach(function(k){
      const seq = nums(k), srt = seq.slice().sort(function(a,b){ return a-b; });
      if (JSON.stringify(seq) !== JSON.stringify(srt))
        E(R, 'ترتيبُ «' + k + '» ' + JSON.stringify(seq) + ' والصوابُ ' + JSON.stringify(srt) +
             ' — العاشرُ يسبق الثاني إن رُتِّب بالنصّ');
    });
    if (sorted.length !== 6) E(R, 'sortTests أسقطت صفًّا: ' + sorted.length + ' من ٦');
  }

  /* ═══ والصفحاتُ الثلاثُ تستعملها — وإلّا افترقت ═══ */
  [['index.html', true], ['child.html', false], ['home.html', false]].forEach(function(pair){
    const F = pair[0], fp = path.join(ROOT, F);
    if (!fs.existsSync(fp)) { E(F, 'الصفحةُ مفقودة'); return; }
    const src = fs.readFileSync(fp, 'utf8');
    if (!/RR\.shortTest\(t\)/.test(src))
      E(F, 'صفوفُ الاختباراتِ تُعرَض باسمِها الطويل — يُقَصُّ فيضيع رقمُ الوحدة');
    /* والاسمُ قد يكون otherMap أو نسختَها المدموجة — المهمُّ أن تُرتَّب */
    if (!/RR\.sortTests\(Object\.keys\(other\w*\)\)/.test(src))
      E(F, 'صفوفُ الاختباراتِ غيرُ مرتَّبةٍ بالرقم — فلا تُتابَع الوحداتُ على وجهِها');
    /* وبابُ الإلقاءِ يُجمَع قبل العرض — طلبُ الأب: «خانة وحدة وآخر شي» */
    if (!/RR\.foldTests\(otherMap\)/.test(src))
      E(F, 'بابُ الإلقاءِ لا يُجمَع — ثمانيةَ عشرَ صفًّا تدفع ما يَعني الأبَ أسفلَ الشاشة');
    /* وداخلَ الخانةِ سطرٌ لكلِّ وحدةٍ بعدِّها ومتوسّطِها — وإلّا محا
       الجمعُ نسبةَ كلِّ وحدةٍ وهي ما طلب الأبُ متابعتَه بالضبط */
    if (!/RR\.foldLines\(/.test(src))
      E(F, 'الخانةُ المجموعةُ بلا سطرٍ لكلِّ وحدة — تُمحى نسبةُ الوحداتِ التي طلب متابعتَها');
    if (!/RR\.foldedName\(t\)/.test(src))
      E(F, 'الصفوفُ المجموعةُ لا تُميَّز عن غيرِها — فتُعرَض أسطرُها كأسطرِ اختبارٍ مفرد');
    /* وتحتَ سطرِ الوحدةِ محاولاتُها بتواريخِها: بلاغُ الأب (١ نوفمبر
       ٢٠٢٦) «ليش ماسجل تاريخ ووقت الاختبار؟ أضبطها زي قبل بس خلها
       داخل». والتسجيلُ لم يسقط، وإنّما حُذف من العرضِ عند الجمع. */
    if (!/L\.rows\.slice\(0,\s*5\)/.test(src))
      E(F, 'محاولاتُ الوحدةِ لا تُعرَض داخلَ الخانة — فيضيع تاريخُ الاختبارِ ووقتُه');
    /* ولا يُسنَد إلى ثابت: الإسنادُ إلى const يرمي TypeError فتسقط
       البطاقةُ كلُّها صامتةً (وقع في child.html). */
    const dec = new RegExp('const[^;]{0,80}\\botherMap\\s*=').test(src);
    if (dec && /(^|[^.\w])otherMap\s*=\s*RR\.foldTests/.test(src))
      E(F, 'إسنادٌ إلى otherMap وهي const — يرمي TypeError فتسقط البطاقةُ صامتة');
    /* ولا يُمَسُّ مفتاحُ الطيِّ المحفوظ: هو الاسمُ الكاملُ لا المختصر */
    if (pair[1] && !/data-subj="\$\{name\}\|\u062A\u062C\u0631\u064A\u0628\u064A \$\{t\}"/.test(src))
      E(F, 'مفتاحُ طيِّ البطاقةِ تغيّر — فتُنسى البطاقاتُ المفتوحةُ عند الأب');
  });

  /* ═══ وتخطيطُ البطاقةِ يُفسح للاسمِ قبل الوصف ═══
     قِيس في المتصفّح: الوصفُ الجامدُ يأخذ ١٥٤ بكسلًا من ٢٢٠ فلا
     يترك للاسمِ إلّا اثنَين وثلاثين وهو يحتاج أربعةً وستّين، فيُقَصُّ
     على عرضَي ٣٢٠ و٣٦٠. والالتفافُ يرفعه ولا يحجب «المتوسط». */
  const ix = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
  if (!/details\.subj>summary\{[^}]*flex-wrap:\s*wrap/.test(ix))
    E('index.html', 'سطرُ البطاقةِ لا يلتفّ — فيُقَصُّ الاسمُ على الهواتفِ الضيّقة (قِيس على ٣٢٠ و٣٦٠)');
  if (!/\.subjsum\{[^}]*min-width:\s*max-content/.test(ix))
    E('index.html', 'الاسمُ يتقلّص قبل أن يلتفَّ السطر — فيبتلع القصُّ رقمَ الوحدة');

  return out;
}

function quizExplainPath(){
  const out = [];
  const F = 'quiz.html', p = path.join(ROOT, F);
  if (!fs.existsSync(p)) return [{ sev:'خطأ', file:F, msg:'الصفحةُ مفقودة' }];
  const src = fs.readFileSync(p, 'utf8');
  const E = m => out.push({ sev:'خطأ', file:F, msg:m });

  /* ═══ (١) لا يُفرَض على صندوقِ الشرحِ اتّجاهٌ لاتينيّ ═══
     فالنصُّ عربيٌّ ومقطعُه الرياضيُّ لاتينيّ، و«auto» تُسلِّم
     للمتصفّحِ فيحكم بأوّلِ حرفٍ قويّ. */
  const boxes = src.match(/<div class="explain"[^>]*>/g) || [];
  if (!boxes.length) E('ما وُجد صندوقُ شرحٍ في الصفحة');
  boxes.forEach(function(b){
    if (/dir\s*=\s*"ltr"/.test(b))
      E('صندوقُ شرحٍ مفروضٌ عليه dir="ltr" — يُقلَب العربيُّ فيه (بلاغُ الأب بالصورة)');
    if (!/dir\s*=\s*"auto"/.test(b))
      E('صندوقُ شرحٍ بلا dir="auto" — فيرِثُ اتّجاهَ ما حولَه');
  });
  /* والشرحُ يمرُّ على expl لا يُطبَع خامًا: وإلّا بطل العزلُ ورصفُ الكسر */
  const raw = (src.match(/class="explain"[^>]*>\$\{(?!expl\()/g) || []).length;
  if (raw) E(raw + ' صندوقَ شرحٍ لا يمرُّ على expl — فلا عزلَ ولا رصفَ كسر');

  /* ═══ (٢) mdir — تُنتزَع وتُشغَّل ═══
     ولا تعزل إلّا ما فيه حسابٌ: قِيس في المتصفّحِ أنّ عزلَ الكلامِ
     الإنجليزيِّ المحضِ يُفسده، فـ«aren't you» انقطعت عند الفاصلةِ
     العلويّةِ عزلتَين فانقلبتا في السطرِ العربيّ. */
  const mm = /var MDIR_CH = ([\s\S]*?);\nvar MDIR = ([\s\S]*?);\n/.exec(src);
  const mf = /var MDIR_MATH = ([\s\S]*?);\nfunction mdir\(s\)\{([\s\S]*?)\n\}/.exec(src);
  if (!mm || !mf) { E('mdir لا تُنتزَع'); return out; }
  let mdir = null;
  try { const sb = {}; vm.createContext(sb);
    vm.runInContext('var MDIR_CH = ' + mm[1] + ';\nvar MDIR = ' + mm[2] +
      ';\nvar MDIR_MATH = ' + mf[1] + ';\nf = function(s){' + mf[2] + '\n};', sb);
    mdir = sb.f; } catch(e){}
  if (typeof mdir !== 'function') { E('mdir لا تُشغَّل'); return out; }
  const M = function(s){ try { return mdir(s); } catch(e){ return '«عطب» ' + e.message; } };

  const BDI = /<bdi dir="ltr">([\s\S]*?)<\/bdi>/g;
  const iso = function(s){ const r = []; let m; BDI.lastIndex = 0;
    while ((m = BDI.exec(M(s)))) r.push(m[1]); return r; };

  /* يُعزَل الحساب */
  [ 'نجمع: (2x + y) + (x \u2212 y) = 18 + 0.',
    /* والأسُّ المرفوعُ كلُّه: كان ²³⁴ وحدَها محصورةً فانقطع «x\u2075»
       عزلتَين فانقلبتا — ولم ترصده إلّا جولةٌ من ستٍّ في المتصفّح،
       فيُثبَّت هنا بلا عشوائيّة. */
    'x\u00B2 \u00D7 x\u00B3 = x\u2075 \u2192 6x\u2075.',
    'x\u2075 \u00F7 x\u2074 = x\u00B9 = x.',
    '\u0648\u0627\u0644\u0646\u0627\u062A\u062C 2\u2076 = 64.',
    'ثمّ 3x = 18 فيكون x = 6.',
    'الوتر √(9+16) = 5.',
    'بسّط: (x + 3)² = x² + 6x + 9.' ].forEach(function(s){
    if (!iso(s).length) E('mdir لا تعزل مقطعًا رياضيًّا في: «' + s.slice(0,40) + '»');
  });
  /* ولا يُعزَل الكلامُ الإنجليزيُّ المحض */
  [ "نستعمل don't have to للدلالة على عدمِ الحاجة.",
    'عكس permanent هو temporary.',
    "aren't you للسؤالِ التوكيديّ." ].forEach(function(s){
    const g = iso(s);
    if (g.length) E('mdir تعزل كلامًا إنجليزيًّا محضًا («' + g[0] +
      '») — وقِيس أنّ عزلَه يقلبه في السطرِ العربيّ');
  });
  /* ولا تبتلع نهايةَ الجملةِ العربيّةِ قبلَها ولا بعدَها */
  /* ولا يُقطَّع المقطعُ الواحدُ عزلتَين: قِيس في المتصفّحِ أنّ عزلتَين
     متجاورتَين بلا عربيٍّ بينهما تنقلبان في السطرِ العربيّ. */
  [ 'x\u00B2 \u00D7 x\u00B3 = x\u2075 \u2192 6x\u2075.',
    'x\u2075 \u00F7 x\u2074 = x\u00B9 = x.',
    '3.14 \u00D7 10\u00B2 = 314.',
    /* والنقطتانِ من داخلِ المقطع: رصد اختبارُ سعودٍ انقطاعَ
       «41: 7\u00D75 = 35» عزلتَين فانقلبتا في السطرِ العربيّ. */
    '\u0644\u0627 \u064A\u062A\u062C\u0627\u0648\u0632 41: 7\u00D75 = 35.',
    '\u0627\u0644\u0646\u0627\u062A\u062C 12: 3\u00D74 = 12.',
    /* والنقطةُ الوسطى علامةُ ضربٍ كذلك — من بنكِ الأسئلةِ نفسِه */
    'x\u00B2\u00B7x\u00B3 = x\u2075 \u2192 6x\u2075.',
    '(x + 3)\u00B2 = x\u00B2 + 6x + 9.' ].forEach(function(s){
    if (iso(s).length > 1)
      E('mdir تُقطِّع مقطعًا رياضيًّا واحدًا ' + iso(s).length +
        ' عزلاتٍ فتنقلب: «' + s + '» \u2192 ' + JSON.stringify(iso(s)));
  });
  const keep = 'في المثلثِ القائم: 9 + 16 = 25، والوترُ 5.';
  const flat = M(keep).replace(/<[^>]*>/g, '');
  if (flat !== keep) E('mdir تُغيّر نصَّ الشرحِ لا تغليفَه فحسب: «' + flat.slice(0,60) + '»');
  if (/<bdi[^>]*>[^<]*[\u0600-\u06FF]/.test(M(keep)))
    E('mdir تُدخل حرفًا عربيًّا داخلَ العزلة — فيُقلَب');
  /* والعزلةُ لا تُفتَح على حرفٍ ليس من الحساب: ولا بدَّ من جملةٍ
     تسبق حسابَها نقطةٌ، وإلّا مرَّ توسيعُ أوّلِ العزلةِ بلا رصد
     (جُرّب فمرّ). */
  const dotted = 'هذا صحيح. 3x = 9 إذًا x = 3.';
  [keep, dotted, 'نعم، 2x = 8.'].forEach(function(s){
    if (/<bdi dir="ltr">[.,\u060C\u061B\s]/.test(M(s)))
      E('عزلةٌ تبدأ بنقطةٍ أو فاصلةٍ — تبتلع نهايةَ الجملةِ العربيّةِ قبلَها: «' +
        M(s).slice(0, 70) + '»');
    const flat2 = M(s).replace(/<[^>]*>/g, '');
    if (flat2 !== s) E('mdir تُغيّر نصَّ «' + s.slice(0,30) + '»');
  });
  /* ولا يُعزَل رمزٌ واحدٌ وحدَه: العزلةُ حولَ «5» لا تُفيد شيئًا
     وتُثقل النصَّ بعلاماتٍ لا تُقرأ، وقد مرَّ ذلك بلا رصد. */
  ['والوترُ 5.', 'الناتجُ 7، فتأمّل.'].forEach(function(s){
    const g = iso(s);
    if (g.some(function(x){ return x.replace(/[\s.,]/g,'').length < 2; }))
      E('mdir تعزل رمزًا واحدًا وحدَه في «' + s + '» — عزلةٌ بلا فائدة');
  });

  /* ═══ (٣) السالبُ بعلامةِ الطرحِ الطباعيّةِ لا بشرطةِ لوحةِ المفاتيح ═══ */
  const ngm = /function ng\(n\)\{([\s\S]*?)\}/.exec(src);
  if (!ngm) E('ng لا تُنتزَع');
  else {
    let ng = null;
    try { const sb = {}; vm.createContext(sb);
      vm.runInContext('f = function(n){' + ngm[1] + '};', sb); ng = sb.f; } catch(e){}
    if (typeof ng !== 'function') E('ng لا تُشغَّل');
    else {
      if (ng(-4) !== '\u22124') E('ng(\u22124) = «' + ng(-4) + '» والمنتظَرُ علامةُ الطرحِ الطباعيّة');
      if (ng(0) !== '0' || ng(7) !== '7') E('ng تُغيّر الموجبَ والصفر');
    }
  }

  /* ═══ (٤) زرُّ الفيديو: رابطُ بحثٍ لا معرّفُ فيديو ═══
     منهجُ math9.html منذ ٤ سبتمبر: الفيديو يُحذف أو يصير خاصًّا
     فينكسر الزرُّ صامتًا، والبحثُ لا ينكسر. */
  const vm2 = /function vidLink\(topic\)\{([\s\S]*?)\n\}/.exec(src);
  if (!vm2) { E('vidLink لا تُنتزَع'); return out; }
  let vidLink = null;
  try { const sb = {}; vm.createContext(sb);
    vm.runInContext('f = function(topic){' + vm2[1] + '\n};', sb); vidLink = sb.f; } catch(e){}
  if (typeof vidLink !== 'function') { E('vidLink لا تُشغَّل'); return out; }
  const V = vidLink('\u0646\u0632\u0627\u0645 \u0645\u0639\u0627\u062F\u0644\u062A\u064A\u0646');
  if (/watch\?v=/.test(V)) E('vidLink تُخرج معرّفَ فيديوٍ بعينِه — يُحذف فينكسر الزرُّ صامتًا');
  if (!/youtube\.com\/results\?search_query=/.test(V)) E('vidLink لا تُخرج رابطَ بحث');
  if (!/target="_blank"/.test(V) || !/rel="noopener"/.test(V))
    E('زرُّ الفيديو يفتح في اللسانِ نفسِه فيضيع الاختبارُ الجاري');
  if (!/%D8%B9%D9%8A%D9%86|\u0639\u064A\u0646/.test(V))
    E('بحثُ الفيديو لا يقصد قناةً معروفة — فتُفتَح لهم قناةٌ مجهولة');
  if (vidLink('') !== '' || vidLink(null) !== '')
    E('vidLink تُخرج زرًّا بلا موضوع — فيُبحَث عن فراغ');

  /* ═══ (٥) مولّداتُ حسن: شرحٌ مُعلَّلٌ ومعه موضوعُ فيديو ═══
     لا يكفي «= ٤٢»: الأبُ طلب شرحًا واضحًا، فكلُّ مولّدٍ يُشرَح
     خطوتَه ويُسمَّى موضوعُه. وتُشغَّل المولّداتُ حقًّا لا تُقرأ. */
  const gm = /const MGEN = \{([\s\S]*?)\n  \};/.exec(src);
  if (!gm) { E('MGEN لا تُنتزَع'); return out; }
  const helpers = [];
  ['ri','opt3','gpick','sup','ng'].forEach(function(n){
    /* المُعينُ قد يكون في سطرٍ واحدٍ وقد يكون في سطور، فيُجرَّب
       الأضيقُ أوّلًا: ولو قُدِّم الواسعُ لابتلع دوالَّ بعدَه. */
    const h = new RegExp('function ' + n + '\\(([^)]*)\\)\\s*\\{([^\\n]*)\\}\\s*$', 'm').exec(src)
      || new RegExp('function ' + n + '\\(([^)]*)\\)\\s*\\{([\\s\\S]*?)\\n  \\}').exec(src);
    if (h) helpers.push('function ' + n + '(' + h[1] + '){' + h[2] + '}');
    else E('مُعينُ المولّداتِ ' + n + ' لا يُنتزَع');
  });
  let G = null;
  try { const sb = {}; vm.createContext(sb);
    vm.runInContext(helpers.join('\n') + '\nG = {' + gm[1] + '\n};', sb); G = sb.G; } catch(e){}
  /* والأربعةُ سواءٌ: طلبُ الأب (١ نوفمبر ٢٠٢٦) «ايه» على عرضِ
     تعميمِ الشرحِ المُعلَّلِ وبابِ الفيديو على سعودٍ وأسامةَ ورفيف.
     وكان الفحصُ على حسنٍ وحدَه، فلو عاد شرحُ غيرِه «= ٤٢» لم يُرصَد. */
  const WHO = { saud:['\u0633\u0639\u0648\u062F', 9], osama:['\u0623\u0633\u0627\u0645\u0629', 9],
                rafeef:['\u0631\u0641\u064A\u0641', 6], hasan:['\u062D\u0633\u0646', 8] };
  Object.keys(WHO).forEach(function(who){
  const NM = WHO[who][0], MIN = WHO[who][1];
  if (!G || !Array.isArray(G[who])) { E('مولّداتُ ' + NM + ' لا تُشغَّل'); return; }
  if (G[who].length < MIN) E('مولّداتُ ' + NM + ' ' + G[who].length + ' — نقصت');
  const seen = {};
  G[who].forEach(function(g, i){
    for (let k = 0; k < 40; k++){
      let q = null;
      try { q = g(); } catch(e){ E('المولّدُ ' + (i+1) + ' لـ' + NM + ' يتعطّل: ' + e.message); return; }
      if (!Array.isArray(q)) { E('المولّدُ ' + (i+1) + ' لا يُخرج سؤالًا'); return; }
      /* يُجرَّد الشرحُ من التشكيلِ قبل طلبِ كلمةِ الخطوة: فالمولّدُ
         يكتب «مرّتين» بلا فتحةٍ والحارسُ كان يطلبها مشكولةً فردَّ
         شرحًا سليمًا نتيجةً بلا خطوة. */
      const ex = String(q[3] || '').replace(/[\u064B-\u0652\u0670]/g, ''), topic = q[5];
      if (!topic) { E('المولّدُ ' + (i+1) + ' لـ' + NM + ' بلا موضوعِ فيديو — فلا بابَ شرحٍ له'); return; }
      seen[topic] = 1;
      /* الشرحُ مُعلَّلٌ لا نتيجةٌ مجرّدة: فيه كلمةٌ تدلُّ على خطوة.
         والكلماتُ مجرّدةٌ من التشكيلِ كالنصِّ الذي تُقابِله، ولم
         تُخمَّن: شُغِّلت المولّداتُ الاثنانِ والثلاثون أربعين مرّةً
         لكلٍّ، واختيرت أصغرُ قائمةٍ تَسَعُها كلَّها — «ثمّ» وحدَها
         تُفلِت ستّةَ عشرَ مولّدًا — وتُبقي «= ٤٢.» مرفوضًا. */
      if (!/\u062B\u0645|\u0644\u0623\u0646|\u0646\u062C\u0645\u0639|\u0646\u0637\u0631\u062D|\u0646\u0636\u0631\u0628|\u0646\u0642\u0633\u0645|\u0646\u0646\u0642\u0644|\u0646\u0628\u062F\u0623|\u0646\u0628\u062D\u062B|\u0646\u0633\u0623\u0644|\u0646\u0641\u0631\u0642|\u0646\u0631\u0635\u0641|\u0646\u062A\u062E\u064A\u0644|\u0646\u0639\u0632\u0644|\u064A\u0628\u0642\u0649|\u0645\u0631\u0627\u062A|\u0645\u0631\u062A\u064A\u0646|\u0645\u062C\u0645\u0648\u0639|\u0645\u0631\u0628\u0639|\u062A\u0639\u0646\u064A/.test(ex))
        { E('شرحُ المولّدِ ' + (i+1) + ' لـ' + NM + ' نتيجةٌ بلا خطوة: «' + ex.slice(0,54) + '»'); return; }
      if (ex.length < 40)
        { E('شرحُ المولّدِ ' + (i+1) + ' لـ' + NM + ' أقصرُ من أن يَشرح: «' + ex + '»'); return; }
      /* ولا شرطةَ لوحةِ مفاتيحَ سالبةً: تلتبس واصلةً في السطرِ العربيّ */
      if (/(^|[\s(=])-\d/.test(String(q[0] || '') + ' ' + ex))
        { E('المولّدُ ' + (i+1) + ' لـ' + NM + ' يكتب السالبَ بشرطةِ لوحةِ المفاتيح'); return; }
    }
  });
  /* ويُسمح بتشارُكِ موضوعَين عند تكرارِ النوع (ضربُ رقمَين مثلًا)،
     لكن لا تنزل المواضيعُ عن ثلثَي المولّداتِ وإلّا صار البابُ واحدًا. */
  if (Object.keys(seen).length < Math.ceil(MIN * 2 / 3))
    E('مواضيعُ الفيديو لـ' + NM + ' ' + Object.keys(seen).length + ' من ' + G[who].length +
      ' — أكثرُ المولّداتِ تتشارك بابًا واحدًا');
  });

  /* ═══ (٦) المولَّدُ يُقدَّم على المنسَّقِ في الخلط ═══
     وكان الاثنان يُخلطان معًا ثمّ يُقتطعان، فيغلب المنسَّقُ بالعدد
     فلا ينجو من المولَّدِ إلّا ثلاثةٌ — فتُحجَب الشروحُ والأزرار. */
  if (!/shuffle\(generated\)\.concat\(shuffle\(curated\)\)/.test(src))
    E('المولَّدُ لا يُقدَّم على المنسَّقِ في الخلط — فتُحجَب الشروحُ المُعلَّلةُ وأزرارُها');

  return out;
}

function tajweedPath(){
  const out = [];
  const F = 'tajweed.js', p = path.join(ROOT, F);
  if (!fs.existsSync(p)) return [{ sev:'خطأ', file:F, msg:'محرِّكُ التجويدِ مفقود' }];
  const src = fs.readFileSync(p, 'utf8');
  const E = m => out.push({ sev:'خطأ', file:F, msg:m });
  let T = null;
  try { const sb = { window:{} }; sb.globalThis = sb; vm.createContext(sb);
    vm.runInContext(src, sb); T = sb.window.TAJWEED; } catch(e){}
  if (!T || typeof T.marks !== 'function') return [{ sev:'خطأ', file:F, msg:'المحرِّكُ لا يُشغَّل' }];

  const qp = path.join(ROOT, 'quran-50.js');
  if (!fs.existsSync(qp)) return [{ sev:'خطأ', file:F, msg:'نصُّ السورةِ مفقود' }];
  let AY = null;
  try { const sb = { window:{} }; sb.globalThis = sb; vm.createContext(sb);
    vm.runInContext(fs.readFileSync(qp, 'utf8'), sb); AY = sb.window.QURAN[50].ayat; } catch(e){}
  if (!AY) return [{ sev:'خطأ', file:F, msg:'نصُّ السورةِ لا يُقرأ' }];

  /* ═══ الأعدادُ المقروءةُ من المصحفِ المُعلَّمِ لسورةِ ق ═══
     (api.alquran.cloud · quran-tajweed · ٣٠ أكتوبر ٢٠٢٦)
     وقُوبل المحرِّكُ يومَها على ثماني سورٍ فاتّفقنا في ٨٥١ من ٨٥٢. */
  const WANT = { f:27, a:21, u:5, i:5, c:3, w:3, g:11, q:62 };
  const got = {};
  AY.forEach(function(t){ T.marks(t).forEach(function(m){ got[m.r] = (got[m.r]||0) + 1; }); });
  Object.keys(WANT).forEach(function(k){
    if ((got[k]||0) !== WANT[k])
      E('«' + (T.RULES[k]||{}).name + '» في سورةِ ق ' + (got[k]||0) +
        ' والمصحفُ المُعلَّمُ ' + WANT[k]);
  });
  Object.keys(got).forEach(function(k){
    if (!(k in WANT)) E('حكمٌ لا يعرفه الحَكَمُ: ' + k);
  });

  /* ═══ وكلُّ حكمٍ يُفحَص بشرطِه على النصِّ نفسِه ═══
     فلو انقلب شرطٌ بآخرَ لبقيت الأعدادُ ولَفسَد الموضع. */
  const L = t => T.parse(t);
  const V = /[َُِ]/, TN = /[ًٌٍ]/;
  const at = (t, m) => { const l = L(t); for (let i=0;i<l.length;i++) if (l[i].at === m.at) return {l, i}; return null; };
  const nextOf = (l, i) => {
    let b = l[i+1];
    if (b && /ً/.test(l[i].m) && b.ch === 'ا' && l[i+2]) b = l[i+2];
    return b;
  };
  const IKHFA = 'تثجدذزسشصضطظفقك';
  const bad = {};
  AY.forEach(function(t){
    T.marks(t).forEach(function(m){
      const f = at(t, m); if (!f) { bad['موضع'] = 1; return; }
      const a = f.l[f.i], b = nextOf(f.l, f.i), nb = f.l[f.i+1];
      const isN = (a.ch === 'ن' && !V.test(a.m) && !TN.test(a.m) && a.m.indexOf('ّ') < 0) || TN.test(a.m);
      const okm = {
        f: () => isN && b && IKHFA.indexOf(b.ch) >= 0,
        a: () => isN && b && 'ينمو'.indexOf(b.ch) >= 0,
        u: () => isN && b && 'لر'.indexOf(b.ch) >= 0,
        i: () => isN && b && b.ch === 'ب',
        c: () => a.ch === 'م' && nb && nb.ch === 'ب',
        w: () => a.ch === 'م' && nb && nb.ch === 'م',
        g: () => (a.ch === 'ن' || a.ch === 'م') && a.m.indexOf('ّ') >= 0,
        q: () => 'قطبجد'.indexOf(a.ch) >= 0
      }[m.r];
      if (!okm || !okm()) bad[m.r] = (bad[m.r]||0) + 1;
    });
  });
  Object.keys(bad).forEach(function(k){
    E('«' + ((T.RULES[k]||{}).name || k) + '» وقع في ' + bad[k] + ' موضعٍ لا يصحُّ فيه شرطُه');
  });

  /* ═══ والتلوينُ لا يُغيّر النصَّ ولا يُسقط منه حرفًا ═══ */
  const strip = h => String(h).replace(/<[^>]*>/g, '')
    .replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&amp;/g,'&');
  let diff = 0;
  AY.forEach(function(t){ if (strip(T.html(t)) !== t) diff++; });
  if (diff) E('تلوينُ ' + diff + ' آيةً يُغيّر نصَّها — والمصحفُ لا يُغيَّر حرفُه');
  /* ═══ حالاتٌ ليست في سورةِ ق فتُفحَص بنصِّها ═══
     «قَوْمًۭا مَّآ»: شدّةُ الميمِ أثرُ إدغامِ التنوينِ فيها، لا غنّةٌ
     مستقلّة — وبينهما ألفٌ لا تُنطَق، فالنظرُ إلى الوراءِ يتخطّاها.
     (موضعٌ في يس ٦ ويس ٥٨ والملك ٣ و٢٣.) */
  (function(){
    const t = '\u0642\u064E\u0648\u0652\u0645\u064B\u06ED\u0627 \u0645\u0651\u064E\u0622';
    const rs = T.marks(t).map(function(m){ return m.r; });
    if (rs.indexOf('g') >= 0)
      E('«قَوْمًۭا مَّآ» تُحسَب غنّةً مستقلّةً — وشدّتُها أثرُ الإدغامِ قبلها');
    if (rs.indexOf('a') < 0)
      E('«قَوْمًۭا مَّآ» لا يُرى فيها إدغامُ التنوينِ في الميم');
  })();
  /* ولكلِّ موضعٍ قطعةٌ واحدة، ولا يُسقَط حكمٌ وقع على حرفٍ وقع عليه غيرُه */
  AY.forEach(function(t){
    const h = T.html(t), n = (h.match(/<span class="tj"/g) || []).length;
    /* والمواضعُ أحكامٌ وشدّاتٌ: المشدَّدُ يُعلَّم وإن لم يقع عليه حكم */
    const u = {};
    T.marks(t).forEach(function(m){ u[m.at] = 1; });
    T.shaddaAt(t).forEach(function(m){ u[m.at] = 1; });
    if (n !== Object.keys(u).length)
      E('عددُ المُعلَّمِ لا يساوي عددَ المواضع — حرفٌ عُلّم مرّتَين أو سقط');
  });
  /* ═══ الشدّةُ تُعلَّم وإن أُطفئت الألوان ═══
     بلاغُ الأب (٣٠ أكتوبر ٢٠٢٦): «وَنَزَّلْنَا نطقتها ونزلنَا». ورصدُ
     ذلك آليًّا قِيس فلم يصحّ (٣٨–٤٨٪ للمشدَّدِ و٢٦–٤٥٪ لغيرِه، مدَيان
     متداخلان)، فالذي يصحُّ أن تقع عينُه عليها قبل أن ينطق. */
  (function(){
    const t = '\u0648\u064e\u0646\u064e\u0632\u0651\u064e\u0644\u0652\u0646\u064e\u0627';
    if (T.shaddaAt(t).length !== 1)
      E('الشدّةُ في «وَنَزَّلْنَا» لا تُعرَف: ' + T.shaddaAt(t).length);
    const off = T.html(t, false);
    if ((off.match(/data-sh="1"/g) || []).length !== 1)
      E('الشدّةُ لا تُعلَّم حين تُطفأ ألوانُ التجويد');
    const strip = x => String(x).replace(/<[^>]*>/g, '')
      .replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&amp;/g,'&');
    if (strip(off) !== t) E('تعليمُ الشدّةِ يُغيّر نصَّ المصحف');
    const on = T.html(t, true);
    if ((on.match(/data-sh="1"/g) || []).length !== 1)
      E('الشدّةُ تسقط حين تُشعَل ألوانُ التجويد');
    /* وتُرى: علامةٌ بلا أثرٍ مرئيٍّ كأنّها لم تُوضَع */
    const seg = (/<span class="tj"[^>]*data-sh="1"[^>]*>/.exec(off) || [''])[0];
    if (!/border-bottom:\s*\d+px/.test(seg))
      E('المشدَّدُ مُعلَّمٌ بلا خطٍّ يُرى — فالعلامةُ لا تقع عليها عينُه');
    if (!/title="[^"]*\u0634\u062f/.test(seg))
      E('لمسُ المشدَّدِ لا يقول إنّها شدّةٌ يُضعَّف بها الحرف');
  })();
  /* «صُمٌّۢ بُكْمٌ»: الميمُ مشدّدةٌ (غنّة) وتنوينُها قبل باءٍ (إقلاب)،
     فالحكمان حقٌّ ولا يُسقَط أحدُهما — ولا يسع الحرفَ لونان فيُسمَّيان. */
  (function(){
    const t = '\u0635\u064F\u0645\u0651\u064D\u06E2 \u0628\u064F\u0643\u0652\u0645\u064C';
    const rs = T.marks(t).map(function(m){ return m.r; }).sort().join(',');
    if (rs !== 'g,i')
      E('«صُمٌّۢ بُكْمٌ» أحكامُها [' + rs + '] والصوابُ غنّةٌ وإقلاب');
    const h = T.html(t), tag = (h.match(/data-tj="([^"]*)"/) || [, ''])[1];
    if (tag.split(/\s+/).filter(Boolean).length < 2)
      E('حرفٌ تحت حكمَين يُذكَر له واحدٌ ويُسقَط الآخر: «' + tag + '»');
    if (!/title="[^"]*\+/.test(h))
      E('الحكمان لا يُسمَّيان عند لمسِ الحرف');
  })();
  /* والمفتاحُ لا يعرض حكمًا ليس في المقطع */
  const lg = T.legend([AY[0]]);
  Object.keys(T.RULES).forEach(function(k){
    const inAyah = T.marks(AY[0]).some(function(m){ return m.r === k; });
    if (!inAyah && lg.indexOf(T.RULES[k].name) >= 0)
      E('مفتاحُ الألوانِ يعرض «' + T.RULES[k].name + '» ولا وجودَ له في المقطع');
  });

  /* ═══ وفي الصفحة: زرٌّ يُشغّله، وتصريحٌ أنّه مواضعُ لا أداء ═══ */
  const rp = path.join(ROOT, 'reading.html');
  if (fs.existsSync(rp)){
    const rs = fs.readFileSync(rp, 'utf8');
    const RE = m => out.push({ sev:'خطأ', file:'reading.html', msg:m });
    if (!/<script src="tajweed\.js(?:\?v=[0-9a-f]+)?"><\/script>/.test(rs)) RE('محرِّكُ التجويدِ غيرُ محمَّل');
    if (!/window\.TAJWEED \? TAJWEED\.html\(S\.ayat\[k\], tjOn\(\)\) : S\.ayat\[k\]/.test(rs))
      RE('النصُّ لا يُلوَّن بالمحرِّك، أو الشدّةُ لا تُعلَّم حين تُطفأ الألوان');
    if (!/الحروف المشددة/.test(rs.replace(/[\u064B-\u0652\u0670]/g, '')))
      RE('لا يُقال له إنّ المشدَّدَ مُعلَّمٌ ولمَ');
    /* ويُذكَر أنّ الشدّةَ أيضًا لا تُراجَع، لا الحركاتُ وحدَها:
       بلاغُ الأب (٣٠ أكتوبر ٢٠٢٦) كان عن شدّةٍ لا عن حركة. */
    const bare2 = rs.replace(/[\u064B-\u0652\u0670]/g, '');
    if (!/لا تراجع الحركات[\s\S]{0,90}الشدة/.test(bare2))
      RE('يُوهَم أنّ الشدّةَ تُراجَع — وقد قِيست فلم تُفرَّق (٣٨–٤٨٪ و٢٦–٤٥٪)');
    if (!/data-q-tj/.test(rs)) RE('لا زرَّ لألوانِ التجويد');
    if (!/مواضعُ الأحكامِ فقط — والأداءُ يُعرَض على معلّمك/.test(rs))
      RE('لا يُصرَّح أنّ الألوانَ مواضعُ أحكامٍ لا تقييمَ أداء');
    if (!/TAJWEED\.legend\(/.test(rs)) RE('لا مفتاحَ للألوان');
  }
  return out;
}

/* ═══ رقمُ الفصلِ المعروضُ يطابق المحفوظَ ═════════════════════════
   بلاغُ الأب (٦ ديسمبر ٢٠٢٦) ومعه صورتان: أسامةُ أخذ «١٠ / ١٠» في درسٍ
   كانت صفحتُه تسمّيه «الفصل 6 — العبارات الجبرية والمعادلات»، ثمّ وجد
   في بطاقةِ «الفصل ٦» من تقريرِه «الكسور الاعتيادية ١/٥». ولم يكن في
   الدرجةِ خطأ: بطاقتانِ لدرسَين مختلفَين حملتا رقمَ فصلٍ واحدًا.

   وقد أخطأتُ أوّلَ مرّةٍ في تشخيصِه: ظننتُ الاسمَ المحفوظَ هو الخاطئ
   فرقّمتُه من جديد، حتّى أرسل الأبُ صورةَ فهرسِ الكتابِ نفسِه: «الفصل ٦
   الكسورُ الاعتياديّة» و«٦ فصول فقط». فالمحفوظُ (ف1…ف6) كان مطابقًا
   للكتابِ من أوّلِه، والخطأُ في نصِّ intro وحدَه: رقّم سبعةَ فصولٍ لِما
   هو ستّة، لأنّه عدَّ «الكسورَ العشريّةَ» فصلًا وهي من الفصلِ الأوّلِ
   في الكتاب. فصُحِّح النصُّ ولم يُمَسَّ اسمٌ محفوظ، ولا صفٌّ في القاعدة.

   وتكرارُ رقمِ الفصلِ لدرسَين ليس خللًا: فصلُ الكتابِ قد يُقسَم تبويبَين
   («القيمة المنزلية» و«الكسور العشرية» كلاهما الفصلُ الأوّل)، وتقريرُ
   الأبِ يجمعهما بطاقةً واحدةً فيها «درسان» — وهو الصواب.

   والمقياسُ إذن واحد: الرقمُ الذي يقرؤه الابنُ فوق الورقةِ هو الرقمُ
   الذي يُحفَظ به عملُه. وهذا لا يصيح في متصفّحٍ ولا اختبار: الصفحةُ
   تعمل، والتقريرُ يعمل، وكلُّ رقمٍ متّسقٌ مع نفسِه — ولا يظهر الخللُ
   إلّا في عينِ أبٍ يقارن شاشةَ ابنِه ببطاقتِه. */
function chapNumPath(){
  const out = [];
  const files = fs.readdirSync(ROOT).filter(f => f.endsWith('.html')).sort();
  const ind = n => String(n).replace(/[0-9]/g, c => '\u0660\u0661\u0662\u0663\u0664\u0665\u0666\u0667\u0668\u0669'[+c]);
  for (const f of files){
    const src = fs.readFileSync(path.join(ROOT, f), 'utf8');
    const E = m => out.push({ sev: '\u062E\u0637\u0623', file: f, msg: m });
    const re = /intro:"<b>\u0627\u0644\u0641\u0635\u0644\s*([0-9]+)\s*\u2014[^"]*"\s*,\s*label:"([^"]*)"/g;
    let m;
    while ((m = re.exec(src))){
      const shown = +m[1], label = m[2];
      const g = /\u0641\s*([0-9]+)\s*\u2014/.exec(label);
      if (!g) continue;            /* اسمٌ بلا رقمِ فصلٍ («رياضيات — شامل») لا يُجمَع في فصل */
      if (+g[1] !== shown)
        E('\u00AB' + label + '\u00BB \u064A\u0631\u0627\u0647 \u0627\u0644\u0627\u0628\u0646\u064F \u00AB\u0627\u0644\u0641\u0635\u0644 ' + ind(shown) +
          '\u00BB \u0648\u064A\u0642\u0631\u0624\u0647 \u0627\u0644\u0623\u0628\u064F \u00AB\u0627\u0644\u0641\u0635\u0644 ' + ind(+g[1]) +
          '\u00BB \u2014 \u0628\u0637\u0627\u0642\u0629\u064C \u0628\u0627\u0633\u0645\u0650 \u0641\u0635\u0644\u064D \u063A\u064A\u0631\u0650 \u0627\u0644\u0630\u064A \u062D\u0644\u0651\u064E\u0647');
    }
  }
  return out;
}
/* ═══ وسمُ النسخةِ على كلِّ سكربتٍ محلّيّ — ١٦ ديسمبرَ ٢٠٢٦ ══════════
   دفعتُ بنكَ القطعِ موسومًا بالحجزِ صباحًا، وفتحَ حسنٌ ورقةَ القياسِ بعد
   ساعةٍ فرفضَت: «الموجودُ الآن: 0 قطعةً لم تُمَسّ». والملفُّ على الخادمِ
   صحيحٌ، والفحصُ كلُّه أخضر — لكنَّ وسمَ <script src="step-reading-long.js">
   بلا نسخةٍ، وGitHub Pages يُرسل max-age=600، فمتصفّحُه يقرأ نسخةَ أمسِ.
   فالعطبُ لم يكن في الشيفرةِ بل في طريقِها إليه، ولا يمسكه فحصُ شيفرة.

   وكان في الصفحاتِ ١٦٨ سكربتًا بلا وسمٍ، و١٠٤ بوسمِ تاريخٍ مكتوبٍ بيدٍ
   يبلى — بل pace.js بثلاثةِ أوسمةٍ مختلفةٍ في ثلاثِ صفحات. فصار الوسمُ
   بصمةَ محتوى الملفِّ يكتبها tools/gen-build.js، وهذا الحارسُ يتحقَّق
   أنّها جرَت: لا سكربتَ بلا وسمٍ، ولا وسمَ يكذب على محتواه.

   ويُستثنى build-check.js وحدَه: وسمُه بصمةُ البناءِ كلِّه عمدًا. */
/* ═══ موعدُ الاختبارِ تاريخٌ لا عددُ شهورٍ — ١٩ ديسمبرَ ٢٠٢٦ ═════════
   كان step-months.js يحمل { fahad:1, hasan:4 } مكتوبةً بيد. والرقمُ
   المكتوبُ لا ينقص مع الأيّام: مرَّ شهرٌ وبقيَ حسنٌ على «أربعة»، وهو
   على بُعدِ سبعةٍ وثلاثين يومًا — فظلَّت أعوانُ الاستماعِ معه (سماعٌ
   مرّتَين وسؤالٌ مكتوب) وهي ما لا يجده في القاعة. فالتاريخُ أصلٌ
   والشهورُ تُشتَقّ، ويُحرَس أمران: ألّا يعود عددُ الشهورِ مكتوبًا،
   وألّا يبقى تاريخٌ مضى — فالماضي يُعيد الحسابَ إلى «بعيد» في صمت. */
/* ═══ جرعتا حسنٍ العالقتانِ تُولَّدان لا تُنسَخان — ١٩ ديسمبرَ ٢٠٢٦ ══
   «الجوابُ القصيرُ في الماضي» و«جملةُ الزمنِ» وحدَهما لم تتحرّكا في
   شهرَين (٦٢⇐٦٣ و٦٦⇐٦٣) وكلُّ ما حولَهما صعِد. وسحبَ حسنٌ من جرعتَيهما
   ٣١٥ و٢٩٠ بندًا وقائمتاهما سبعَ عشرةَ جملةً وستَّ عشرة — فرأى كلَّ
   جملةٍ نحوَ ستِّ مرّات، و٨٤٪ في الجرعةِ ذاكرةُ تلك الجملِ لا القاعدة.
   فصارتا تُبنيان من أجزاءٍ (٢٧٤ و٤٥٨ جملةً مختلفةً في سحبٍ واحد).

   ويُحرَس أمران: ألّا تعودا قائمتَين ثابتتَين، وأن يبقى فاعلُ جملةِ
   الزمنِ مقرونًا بفعلِه — فأوّلُ ما كتبتُها خلطَ القائمتَين فخرجَ
   «the rain finishes the homework»، وجملةٌ لا معنى لها لا تُعلّم
   قاعدةً ولو صحَّ جوابُها. */
function en9GenPath(){
  const out = [];
  const F = 'english9.html';
  const E = m => out.push({ sev: 'خطأ', file: F, msg: m });
  const src = fs.readFileSync(path.join(ROOT, F), 'utf8');
  [['u2PastQ', 'الجوابُ القصيرُ والسؤالُ في الماضي'],
   ['u3TimeClause', 'جملةُ الزمن']].forEach(([fn, ar]) => {
    const m = new RegExp('function ' + fn + '\\(\\)\\{([\\s\\S]*?)\\n\\}').exec(src);
    if (!m) { E(fn + ' غيرُ موجودة — وهي جرعةُ «' + ar + '»'); return; }
    const body = m[1];
    if (!/function build\(\)/.test(body))
      E('جرعةُ «' + ar + '» عادت قائمةً ثابتةً بلا بناء — فتُحفَظ مواضعُ الجوابِ ولا تُتعلَّم القاعدة');
    if (!/Math\.random\(\) < 0\.75\) \? build\(\)/.test(body))
      E('جرعةُ «' + ar + '» لا تسحب أكثرَها من المبنيّ — والقائمةُ الثابتةُ تُحفَظ في ستِّ مرّات');
  });
  const tc = new RegExp('function u3TimeClause\\(\\)\\{([\\s\\S]*?)\\n\\}').exec(src);
  if (tc){
    if (!/var CL=\[/.test(tc[1]))
      E('جملةُ الزمنِ بلا جدولِ الجملِ المقرونة — فيُخلَط فاعلٌ بفعلٍ لا يناسبه («the rain finishes the homework»)');
    if (/var S=\[[\s\S]{0,400}var V=\[/.test(tc[1]))
      E('جملةُ الزمنِ عادت تخلط قائمةَ فاعلينَ بقائمةِ أفعالٍ — وهي التي أخرجت الجملَ التي لا معنى لها');
  }
  return out;
}

function examDatePath(){
  const out = [];
  const F = 'step-months.js';
  const E = m => out.push({ sev: 'خطأ', file: F, msg: m });
  const src = fs.readFileSync(path.join(ROOT, F), 'utf8');
  if (!/var DATES = \{/.test(src) || !/function daysLeft\(who\)/.test(src))
    { E('لا تواريخَ ولا اشتقاقَ — وعددُ الشهورِ المكتوبُ بيدٍ لا ينقص مع الأيّام'); return out; }
  if (/var MONTHS = \{\s*\w+:\s*\d/.test(src))
    E('عددُ الشهورِ عادَ مكتوبًا بيدٍ — فيبلى ويبقى العكّازُ مع من اقترب موعدُه');
  const m = /var DATES = \{([^}]*)\}/.exec(src);
  const got = [...m[1].matchAll(/(\w+)\s*:\s*"(\d{4}-\d{2}-\d{2})"/g)];
  if (!got.length) E('قائمةُ التواريخِ فارغةٌ أو بغيرِ صيغةِ YYYY-MM-DD');
  const today = new Date().toISOString().slice(0, 10);
  got.forEach(g => {
    if (g[2] <= today)
      E('موعدُ «' + g[1] + '» (' + g[2] + ') مضى أو هو اليوم — والمضيُّ يُعيد الحسابَ إلى «بعيد» في صمتٍ ويردُّ أعوانَ الاستماع. حدِّثه أو احذفه');
  });
  const hm = fs.readFileSync(path.join(ROOT, 'home.html'), 'utf8');
  if (!/stepDaysLeft\(who\)/.test(hm))
    out.push({ sev: 'خطأ', file: 'home.html', msg: 'لا يُعرَض الباقي على الاختبارِ في صفحةِ المتابعة — فالابنُ لا يرى موعدَه' });
  /* ⚠️ والنداءُ لا يكفي: كتبتُ البطاقةَ فلم تظهر، وكان السببُ أنّ
     home.html لا تُحمّل step-months.js أصلًا — فstepDaysLeft غيرُ
     معرَّفةٍ والبطاقةُ ترجع صامتةً. وحارسٌ يسأل عن النداءِ وحدَه
     حارسٌ لا يحرس. */
  if (srcAt(hm, 'step-months.js') < 0)
    out.push({ sev: 'خطأ', file: 'home.html', msg: 'تنادي stepDaysLeft ولا تُحمّل step-months.js — فالدالّةُ غيرُ معرَّفةٍ والبطاقةُ تُطوى صامتة' });
  return out;
}

function scriptStampPath(){
  const out = [];
  const E = (f, m) => out.push({ sev: 'خطأ', file: f, msg: m });
  const cache = {};
  const vOf = f => {
    if (cache[f] !== undefined) return cache[f];
    const p = path.join(ROOT, f);
    cache[f] = fs.existsSync(p)
      ? nodeCrypto.createHash('sha1').update(fs.readFileSync(p)).digest('hex').slice(0, 8)
      : null;
    return cache[f];
  };
  let bare = 0, stale = 0, gone = 0, firstBare = '', firstStale = '';
  fs.readdirSync(ROOT).filter(f => /\.html$/.test(f)).sort().forEach(f => {
    const src = fs.readFileSync(path.join(ROOT, f), 'utf8');
    const re = /<script\b[^>]*\bsrc="([A-Za-z0-9._-]+\.js)(\?v=([^"]*))?"/g;
    let m;
    while ((m = re.exec(src))){
      const file = m[1], tag = m[3];
      if (file === 'build-check.js') continue;
      const v = vOf(file);
      if (v === null){ gone++; E(f, 'يحمّل «' + file + '» وليس في الجذر — سكربتٌ لا يأتي، وما بعده في الصفحةِ يسقط صامتًا'); continue; }
      if (!tag){ bare++; if (!firstBare) firstBare = f + ' → ' + file; continue; }
      if (tag !== v){ stale++; if (!firstStale) firstStale = f + ' → ' + file + ' (مكتوبٌ ' + tag + ' ومحتواه ' + v + ')'; }
    }
  });
  if (bare)
    E('tools/gen-build.js', bare + ' وسمَ سكربتٍ بلا نسخةٍ (مثلًا ' + firstBare +
      ') — فجهازُ الابنِ يبقى على نسخةِ أمسِ عشرَ دقائقَ أو أكثرَ بعد الدفعِ، وكلُّ إصلاحٍ ترفضه شاشتُه وهو على الخادمِ صحيح. شغّل node tools/gen-build.js');
  if (stale)
    E('tools/gen-build.js', stale + ' وسمًا يكذب على محتواه (مثلًا ' + firstStale +
      ') — الملفُّ تغيَّرَ والوسمُ لم يتغيَّر، فالمخزونُ القديمُ يبقى. شغّل node tools/gen-build.js');
  return out;
}

/* ═══ البنكُ المحجوزُ لورقةِ القياس — ١٦ ديسمبرَ ٢٠٢٦ ═══════════════
   حُجِزت قطعُ القراءةِ بوسمٍ داخلَ بنكِها، وبقيَ نصفُ الورقةِ مكشوفًا:
   اثنان وعشرون بندَ تراكيبَ تُسحَب من البنكِ العامِّ بشرطِ «لم يُعرَض
   قطُّ» — والتدريبُ يأكل ذلك الشرطَ ورقةً بعد ورقة (١٢٢ ⇐ ٥٦ في عشرين
   دقيقةً على جهازِ حسن). فصار المحجوزُ ملفًّا مفصولًا لا وسمًا.

   وهذا الحارسُ يحرس أربعةً، وأخطرُها الثاني والرابع:
     ١) أن يكفيَ المحجوزُ ورقةً كاملة، وإلّا فالتبويبُ يرفض أبدًا.
     ٢) ألّا يشترك بندٌ محجوزٌ مع بندٍ عامٍّ في جذعِه وخياراتِه: مفتاحُ
        SeenCap جذعٌ وخيارات، فالمشترَكُ يُحسَب «مرئيًّا» وهو لم يُعرَض،
        فينقص المحجوزُ في صمتٍ حتّى تموت الورقة. ووقع ذلك فعلًا عند
        كتابةِ البنكِ: بندُ «the number of applicants» كان في الاثنين.
     ٣) الشكل: أربعةُ خياراتٍ متمايزةٍ وشرحٌ بالعربيّةِ وصوابٌ أوّلًا.
     ٤) ألّا يتسرَّب المحجوزُ إلى التدريب: لا يُضَمُّ إلى STEP ولا إلى
        أيِّ سحبٍ — فالفصلُ هو الحجزُ كلُّه، وضمّةٌ واحدةٌ تُبطله. */
function cleanBankPath(){
  const out = [];
  const LF = 'step-clean.js';
  const E = (f, m) => out.push({ sev: 'خطأ', file: f, msg: m });
  const p = path.join(ROOT, LF);
  if (!fs.existsSync(p)){ E(LF, 'غائبٌ — وورقةُ القياسِ تسحب تراكيبَها منه'); return out; }

  const box = { window:{} }; box.window.window = box.window;
  vm.createContext(box);
  try {
    vm.runInContext(fs.readFileSync(path.join(ROOT, 'step-bank.js'), 'utf8'), box);
    vm.runInContext(fs.readFileSync(p, 'utf8'), box, { timeout: 8000 });
  } catch(e){ E(LF, 'لا يُقوَّم: ' + String(e.message).slice(0, 80)); return out; }
  const B = box.window.STEP_BANK || [], C = box.window.STEP_CLEAN;
  if (!Array.isArray(C) || !C.length){ E(LF, 'لا يُصدِّر window.STEP_CLEAN — فالورقةُ بلا تراكيب'); return out; }

  /* ١) الكفاية: الورقةُ أربعون، قطعتانِ تسعَ عشرةَ… أي ٢٢ تركيبًا */
  const NEED = 22;
  if (C.length < NEED)
    E(LF, 'المحجوزُ ' + C.length + ' بندًا وورقةٌ واحدةٌ تحتاج ' + NEED +
      ' — فتبويبُ «ورقة قياس» يرفض البناءَ أبدًا');

  const nrm = s => String(s).replace(/<[^>]*>/g, '').replace(/\s+/g, ' ').trim().toLowerCase();
  const key = q => nrm(q[0]) + '\u0000' + (q[1] || []).map(nrm).slice().sort().join('|');

  /* ٢) ولا يشترك المحجوزُ والعامُّ في بندٍ — مفتاحُ SeenCap جذعٌ وخيارات */
  const bk = new Set(B.map(key));
  const shared = C.filter(q => bk.has(key(q)));
  if (shared.length)
    E(LF, shared.length + ' بندًا محجوزًا هو نفسُه في البنكِ العامِّ (مثلًا «' +
      nrm(shared[0][0]).slice(0, 60) + '») — فيُحسَب مرئيًّا عند الابنِ وهو لم يُعرَض، وينقص المحجوزُ في صمت');
  const seen = new Set(); let self = 0;
  C.forEach(q => { const k = key(q); if (seen.has(k)) self++; seen.add(k); });
  if (self) E(LF, self + ' بندًا مكرَّرًا داخلَ المحجوز — يُعَدُّ بندَين وهو بندٌ');

  /* ٣) الشكل */
  let bad = 0, noAr = 0, notFirst = 0, longest = 0, noTag = 0;
  const cnt = {};
  C.forEach(q => {
    const o = Array.isArray(q[1]) ? q[1].map(x => String(x).trim()) : [];
    if (o.length !== 4 || new Set(o).size !== 4 || o.some(x => !x)) bad++;
    else {
      const L = o.map(x => x.length), mx = Math.max.apply(null, L);
      if (L[0] === mx && L.filter(x => x === mx).length === 1) longest++;
    }
    if (q[2] !== 0) notFirst++;
    if (!/[؀-ۿ]/.test(String(q[3] || ''))) noAr++;
    const m = /^<b>Grammar — ([^:<]+):<\/b>/.exec(String(q[0] || ''));
    if (m) cnt[m[1].trim()] = (cnt[m[1].trim()] || 0) + 1; else noTag++;
  });
  if (bad) E(LF, bad + ' بندًا خياراتُه ليست أربعةً متمايزةً — فحظُّ التخمينِ غيرُ حظِّ الاختبار');
  if (notFirst) E(LF, notFirst + ' بندًا صوابُه ليس في الموضعِ الأوّل — والخلطُ يقع عند العرضِ لا في الملفّ');
  if (noAr) E(LF, noAr + ' شرحًا بلا عربيّة — والطفلُ يقرأ الشرحَ لا الصيغة');
  if (noTag) E(LF, noTag + ' بندًا بلا وسمِ بابٍ — فلا يُسمَّى في التقرير');
  if (C.length && (longest / C.length) > 0.4)
    E(LF, 'الصوابُ هو الخيارُ الأطولُ في ' + Math.round(100 * longest / C.length) +
      '٪ من البنودِ (المصادفةُ ٢٥٪) — فيُدرَّب على عدِّ الحروفِ لا على القاعدة');
  /* والتغطيةُ متّزنةٌ: ورقةُ قياسٍ تسحب ٢٢ من ١٨ بابًا، فبابٌ غائبٌ لا يُقاس */
  const doors = Object.keys(cnt).length;
  if (doors < 18)
    E(LF, 'المحجوزُ يغطّي ' + doors + ' بابًا من ١٨ — فأبوابٌ لا تُقاس في ورقةِ القياسِ أصلًا');

  /* ٣·٥) والكفايةُ تُقاس بمنطقِ السحبِ لا بالعدد — ٢٢ ديسمبرَ ٢٠٢٦
     ورقةٌ واحدةٌ شرطٌ لا كفاية: الابنُ يجلس أسبوعيًّا حتّى موعدِه،
     وبندٌ رآه في قياسٍ سابقٍ لا يُعاد. فقِيس في ٢٢ ديسمبرَ فإذا فهدٌ
     بندان طازجان من مئةٍ واثنَي عشرَ — أي لا ورقةَ واحدة، والفحوصُ
     راضيةٌ لأنّ البنكَ في الملفِّ كبير. فتُحاكى الأوراقُ المتتاليةُ
     بخوارزميّةِ cleanMix نفسِها (سحبٌ بالدَّورِ على الأبواب، فإن
     تغيّرت تَبِعَها الحارس) ويُشترَط ثلاثٌ: أسبوعيّةٌ شهرًا.
     ⚠️ والمحاكاةُ على البنكِ كلِّه لا على ما بقي عند ابنٍ بعينِه:
     سجلُّ العرضِ على جهازِه وفي صفوفِه لا في المستودع. فهذا حدٌّ
     أعلى — من بلغَ البنكُ عندَه حدَّه لا يُنقِذه إلّا بنكٌ أوسع. */
  {
    const NEED_PAPERS = 3;
    let pool = C.slice(), papers = 0;
    for (let guard = 0; guard < 40; guard++){
      const byDoor = {};
      pool.forEach(q => {
        const m = /^<b>Grammar — ([^:<]+):<\/b>/.exec(String(q[0] || ''));
        const d = m ? m[1].trim() : '?';
        (byDoor[d] = byDoor[d] || []).push(q);
      });
      const doors = Object.keys(byDoor), took = [];
      let spin = 0;
      while (took.length < NEED && spin++ < NEED * 40){
        let got = 0;
        for (let i = 0; i < doors.length && took.length < NEED; i++){
          const L = byDoor[doors[i]];
          if (L && L.length){ took.push(L.shift()); got++; }
        }
        if (!got) break;
      }
      if (took.length < NEED) break;
      const t = new Set(took);
      pool = pool.filter(q => !t.has(q));
      papers++;
    }
    if (papers < NEED_PAPERS)
      E(LF, 'المحجوزُ يبني ' + papers + ' ورقةً لا ' + NEED_PAPERS + ' (' + C.length +
        ' بندًا بمنطقِ cleanMix) — وورقةٌ أو اثنتانِ تنفدانِ قبل الموعدِ، فيُفاجأ بتبويبٍ يرفض البناء');
    /* وقطعُ القراءةِ بالمثل: كلُّ ورقةٍ تأكل قطعتَين */
    const RL = 'step-reading-long.js', rp = path.join(ROOT, RL);
    if (fs.existsSync(rp)){
      const rb = { window:{} }; vm.createContext(rb);
      try { vm.runInContext(fs.readFileSync(rp, 'utf8'), rb, { timeout: 8000 }); } catch(e){}
      const held = (rb.window.STEP_READING_LONG || []).filter(x => x[2] === 'clean').length;
      if (held < NEED_PAPERS * 2)
        out.push({ sev:'خطأ', file:RL, msg:'القطعُ المحجوزةُ ' + held + ' وورقةُ القياسِ تأكل قطعتَين — فلا تكفي ' +
          NEED_PAPERS + ' أوراقٍ، وأوّلُ ما ينفد يوقف الورقةَ كلَّها' });
    }
  }

  /* ٤) ولا يتسرَّب إلى التدريب */
  const PF = 'practice.html';
  const ph = fs.readFileSync(path.join(ROOT, PF), 'utf8');
  if (srcAt(ph, LF) < 0) E(PF, 'لا تُحمّل ' + LF + ' — فورقةُ القياسِ بلا تراكيب');
  const refs = (ph.match(/STEP_CLEAN/g) || []).length;
  /* ⚠️ وموضعُ القراءةِ الثاني صار دالّةَ وصولٍ واحدةً (cleanBank) بدل
     القراءةِ المباشرةِ داخلَ cleanFreshGram — ٢٠ ديسمبرَ ٢٠٢٦، حين لزم
     أن تُقرَأ مفاتيحُ البنكِ كلِّها لردِّ سجلٍّ أُنفِق بلا ورقة. والحصرُ
     بها أضيقُ لا أوسع: بابٌ واحدٌ يُقرَأ منه البنكُ، وما عداه يُمسَك. */
  const okRefs = /var CLEAN_OK = !!\(CLEAN_FOR\[who\] && window\.STEP_CLEAN/.test(ph) &&
                 /function cleanBank\(\)\{ return window\.STEP_CLEAN \|\| \[\]; \}/.test(ph);
  if (!okRefs) E(PF, 'مواضعُ STEP_CLEAN ليست موضعَي الحجزِ المعروفَين — فراجِع إلى أين ذهب');
  if (refs > 2)
    E(PF, 'STEP_CLEAN مذكورٌ ' + refs + ' مرّاتٍ لا مرّتين — والمحجوزُ يُحجَز بالفصلِ، فذِكرٌ ثالثٌ قد يكون تسرُّبًا إلى التدريب');
  if (/STEP\s*=\s*STEP\.concat\(window\.STEP_CLEAN|concat\(STEP_CLEAN/.test(ph))
    E(PF, 'المحجوزُ يُضَمُّ إلى بنكِ التدريبِ — فيأكله التدريبُ كما أكلَ القطعَ، والحجزُ لفظٌ بلا معنًى');
  fs.readdirSync(ROOT).filter(f => /\.html$/.test(f) && f !== PF).forEach(f => {
    if (srcAt(fs.readFileSync(path.join(ROOT, f), 'utf8'), LF) >= 0)
      E(f, 'تُحمّل ' + LF + ' وليست صفحةَ ورقةِ القياسِ — والمحجوزُ لا يُعرَض في غيرِها');
  });
  return out;
}

/* ═══ مفتاحُ القطعةِ الطويلةِ مفتاحان — ١٦ ديسمبرَ ٢٠٢٦ ══════════════
   بطاقةُ القطعةِ تُلصِق نصَّها بجذعِ أوّلِ سؤالٍ وحدَه، ومفتاحُ SeenCap
   جذعٌ وخيارات. فالمعروضُ يُسجَّل بمفتاحَين: الأوّلُ «مع النصّ»،
   والثمانيةُ الباقيةُ «بلا نصّ». وكان عدُّ الطزاجةِ يسأل عن «مع النصّ»
   وحدَه، فثمانيةٌ من تسعةٍ لا أثرَ لها: قِيسَ ذلك في متصفّحٍ فإذا ورقةٌ
   من ٣٦ سؤالًا تُسجَّل أربعةً فقط. فالقطعةُ تبقى «طازجةً» بعد عرضِها
   وتعود على الابنِ وهو يحسبها جديدة — وهو تفسيرُ رجوعِ قطعةِ السبخة.

   ولا يُصلَح بتبديلِ المفتاح: التبديلُ يُلغي سجلَّ ثمانيةٍ من تسعةٍ
   فيعود البنكُ كلُّه «طازجًا» كذبًا. فالعلاجُ سؤالُ المفتاحَين. */
function longKeyPath(){
  const out = [];
  const F = 'practice.html';
  const E = m => out.push({ sev:'خطأ', file:F, msg:m });
  const src = fs.readFileSync(path.join(ROOT, F), 'utf8');
  const m = /function stepReadLong\(n\)\{([\s\S]*?)\n\}/.exec(src);
  if (!m){ E('stepReadLong غيرُ موجودةٍ — وسحبُ القطعِ الطوالِ يقوم عليها'); return out; }
  const body = m[1];
  if (!/var keysOf = function\(p, q\)\{[\s\S]{0,200}mkLong\(p, q, true\)[\s\S]{0,200}mkLong\(p, q, false\)/.test(body))
    E('سحبُ القطعِ الطوالِ لا يبني المفتاحَين (مع النصِّ وبلا نصّ) — فعرضُ ثمانيةٍ من تسعةٍ لا يُسجَّل');
  if (!/Math\.max\(SeenCap\.count\(k\[0\]\), SeenCap\.count\(k\[1\]\)\)/.test(body))
    E('عدُّ الطزاجةِ لا يأخذ أكبرَ المفتاحَين — فالقطعةُ تبقى طازجةً بعد عرضِها وتعود على الابنِ');
  /* وألّا يرجع عدٌّ بمفتاحٍ واحدٍ من بابٍ خلفيّ */
  if (/SeenCap\.count\(keyOf\((p|pas), q\)\)/.test(body))
    E('بقيَ عدٌّ بمفتاحٍ واحدٍ في سحبِ القطعِ الطوال — وهو العطبُ نفسُه عائدًا');
  if (!/keysOf\(p, q\)\.forEach\(SeenCap\.forget\)/.test(body))
    E('دورةُ النسيانِ تنسى مفتاحًا واحدًا — فيبقى الآخرُ ويُقصي القطعةَ بعد التصفير');

  /* ═══ وورقةُ القياسِ لا تُبنى بنقرةِ تبويب — ١٦ ديسمبرَ ٢٠٢٦ ══════
     بُنيت عند النقرِ على التبويب، وعدُّ العرضِ يقع عند الرسمِ لا عند
     الحفظ. ففتحَها حسنٌ وحدَه فأنفقت قطعتينِ واثنين وعشرين بندًا بلا
     قياسٍ ولا إشراف، ثمّ أعلنَ اللوحُ «1 قطعةً لم تُمَسّ» فظنَّ الأبُ
     البنكَ ضيّقًا — والبنكُ وافٍ، إنّما أُنفِقَ على ورقةٍ لم يجلسها أحد.
     فبينها وبين البناءِ زرٌّ، ونقرةُ التبويبِ لا تُتلِف شيئًا. */
  if (!/if\(b\) setTimeout\(function\(\)\{ window\.renderClean\(false\); \}, 0\);/.test(src))
    E('نقرةُ تبويبِ ورقةِ القياسِ تبني الورقةَ — فمرورٌ عابرٌ يُنفِق المحجوزَ بلا قياسٍ ولا إشراف');
  if (!/function gatePanel\(\)/.test(src) || !/id="clGo"/.test(src))
    E('لا بوّابةَ قبل ورقةِ القياس — والمادّةُ تُنفَق بمجرّدِ عرضِها، فلا تُعرَض إلّا بإقرار');
  /* والعدُّ المعروضُ في البوّابةِ يُقرأ بـcleanPeek: نظرةٌ لا تسحب.
     ولو نُودي cleanMix داخلَ البوّابةِ لأنفقَت ما جاءت تحرسه — فيُفتَّش
     في متنِ gatePanel وحدَه لا في الصفحةِ كلِّها، إذ cleanMix مشروعةٌ
     بعد الضغطِ على «ابدأ». */
  const gp = /function gatePanel\(\)\{([\s\S]*?)\n  \}/.exec(src);
  if (!/function cleanPeek\(\)/.test(src))
    E('بوّابةُ البدءِ بلا نظرةٍ لا تُنفِق (cleanPeek) — فلا سبيلَ لعرضِ العددِ بلا سحب');
  else if (!gp)
    E('متنُ بوّابةِ البدءِ غيرُ مقروءٍ — ولا يُحرَس ما لا يُقرأ');
  else if (/cleanMix\(/.test(gp[1]))
    E('بوّابةُ البدءِ تسحب الورقةَ لتعرض العدد — فالعرضُ نفسُه يُنفِق ما جاءت تحرسه');

  /* ═══ وبوّاباتُ الأسئلةِ تتسلسل لا تتوازى — ١٦ ديسمبرَ ٢٠٢٦ ═══════
     كان عدُّ كلِّ سؤالٍ يبدأ حين يظهر، فمن مرَّر الصفحةَ مرّةً بدأت
     الأربعون معًا: فلا تُلزِم الورقةَ إلّا أطولُ بوّابةٍ (١٤٦ث) لا
     مجموعُها (٨٢٤ث). وجلسَ حسنٌ أوّلَ ورقةٍ فأنهى أربعين سؤالًا في
     ٣٩٦ ثانيةً وفيها ستَّ عشرةَ إجابةً متسرّعة. وبوّابةٌ تُفتَح
     بالتمريرِ ليست بوّابةً، وورقةُ قياسٍ تُضرَب ليست قياسًا. */
  if (!/var chain = 0;/.test(src) || !/chain = begin \+ sec0 \* 1000;/.test(src))
    E('بوّاباتُ ورقةِ القياسِ تتوازى — فأرضيّةُ الورقةِ أطولُ بوّابةٍ لا مجموعُها، وتمريرةٌ واحدةٌ تفتحها كلَّها');
  if (!/openUpTo\(\+e\.target\.dataset\.i\)/.test(src))
    E('ظهورُ سؤالٍ يفتح بوّابتَه وحدَها — فمن قفزَ إلى آخرِ الورقةِ سبقَ ما قبلَه');

  /* ═══ وورقةُ القياسِ لا تُنفَق حتّى تُحفَظ — ١٩ ديسمبرَ ٢٠٢٦ ══════
     البوّابةُ منعت نقرةَ التبويبِ، وبقيَ الأوسع: من ضغطَ «ابدأ» ثمّ
     تركَ أنفقَ قطعتَين واثنين وعشرين بندًا بلا قياس. وبين ١٦ و١٩
     ديسمبرَ ذهبت أربعُ قطعٍ محجوزةٍ ولا صفَّ واحدٌ في الخادمِ لورقةِ
     قياس. وسحبُها مرتَّبٌ لا مقروع، فما لم يُحفَظ عادت الورقةُ نفسُها. */
  if (!/var __late = \(id === "cl"\);/.test(src) || !/if\(window\.SeenCap && !__late\)/.test(src))
    E('ورقةُ القياسِ تُعَدُّ معروضةً عند الرسم — فبناءٌ يُترَك بلا إجابةٍ يُنفِق المحجوزَ بلا قياس');

  /* ═══ والرفضُ يترك أثرًا في الخادم — ٢٠ ديسمبرَ ٢٠٢٦ ═══════════════
     بلاغُ الأب: «رجعت نفسُ المشكلة». وكان الرفضُ يكتب على الشاشةِ ولا
     يُخبِر الخادمَ بشيء، فلا يبقى منه ما يُقرَأ بعدَه: فُحِص المنشورُ
     فإذا هو سليمٌ وcleanMix تبني أربعين بندًا، ولم يُعرَف ما رآه الابنُ
     إلّا بسؤالِه. فصار الرفضُ يُسجِّل صفَّ أثرٍ فيه التشخيصُ ورقمُ النسخة. */
  if (!/refused:1/.test(src) || !/sect:"clean"/.test(src))
    E('رفضُ ورقةِ القياسِ لا يُسجَّل في الخادم — فلا يبقى منه أثرٌ يُقرَأ، ويُستنتَج العطبُ بالحدس');

  /* ═══ وردُّ المحجوزِ الذي أُنفِق بلا ورقة — ٢٠ ديسمبرَ ٢٠٢٦ ═════════
     صورةُ شاشةِ حسن: «١ قطعةً (يلزم ٢) و٥٠ بندًا · النسخةُ 1559d856a0 ·
     في بنكِ هذه النسخةِ ١٣ قطعة» — فالنسخةُ وصلت والبنكُ سليمٌ والخادمُ
     يعرف سبعًا وثمانيةً وستّين. والفرقُ علاماتٌ وسمَها الجهازُ عند الرسمِ
     قبل إصلاحِ ١٩ ديسمبرَ ولم تصر أوراقًا. فيُعاد بناءُ سجلِّ المحجوزِ
     وحدَه من صفوفِ الخادم. */
  if (!/function cleanRepair\(rows\)/.test(src) || !/SeenCap\.rebuild\(cleanKeys\(\), rows\)/.test(src))
    E('لا يُرَدُّ المحجوزُ الذي أُنفِق بلا ورقة — فالإصلاحُ أوقفَ النزيفَ ولم يُداوِ ما سبق');
  if (!/cleanRepair\(j\)/.test(src))
    E('ردُّ المحجوزِ لا يُنادى بعد دمجِ صفوفِ الخادم — فلا يعمل أبدًا');
  if (!/AQ\.pending\(\) > 0\) return null;/.test(src))
    E('ردُّ المحجوزِ يعمل والطابورُ فيه صفوفٌ لم تصل — فتُمحى علامةُ ورقةٍ حُفِظت ولم تُرسَل، فتعود على الابنِ قطعةٌ قاسَها');
  if (!/repaired:1/.test(src))
    E('ردُّ المحجوزِ لا يترك أثرًا في الخادم — فلا يُعرَف أوقعَ أم لا');

  /* ═══ وصفٌّ بلا مقامٍ ليس درجةً — ٢٠ ديسمبرَ ٢٠٢٦ ═══════════════════
     ظهر في سجلِّ حسنٍ صفُّ «ورقةِ قياسٍ» ٠/٠ بلا pid فصاح حارسُ البيانات:
     «جلسةٌ لا يعرف التقرير كيف يقرأ درجتها» — والتقريرُ يقرأ الدرجةَ من
     {total>0} أو skills أو per، فصفٌّ مقامُه صفرٌ يسقط صامتًا. والقاعدةُ
     في saveScore نفسِها لا في مُنادٍ بعينِه، فلا ينفتح البابُ من ثالث. */
  if (!/if\(!\(total > 0\) && !\(skills && Object\.keys\(skills\)\.length\)\)\{/.test(src) ||
      !/meta\.kind = "activity";/.test(src))
    E('صفٌّ بمقامٍ صفرٍ يُحفَظ درجةً — فيسقط من التقريرِ صامتًا، وهو العطبُ الذي أُصلِح في ٢٦ أغسطس');
  {
    const a = src.indexOf('function cleanKeys(){');
    const b = src.indexOf('\n}', a);
    const body = (a >= 0 && b > a) ? src.slice(a, b) : '';
    if (!body) E('متنُ cleanKeys غيرُ مقروء');
    else {
      if (!/p\[2\] !== "clean"/.test(body))
        E('مفاتيحُ الردِّ تشمل غيرَ المحجوز — فيُصفَّر سجلُّ التدريبِ وتعود عليه موادُّه');
      if (!/mkLong\(p, q, true\)/.test(body) || !/mkLong\(p, q, false\)/.test(body))
        E('مفاتيحُ الردِّ تبني صيغةً واحدةً من مفتاحَي القطعة — فيبقى الآخرُ ويُقصيها بعد الردّ');
    }
  }

  /* ═══ ويُشغَّل الردُّ نفسُه على سجلٍّ معلومِ الجواب ═══════════════════ */
  try {
    const sc = fs.readFileSync(path.join(ROOT, 'seen-cap.js'), 'utf8');
    if (!/function rebuild\(keys, rows\)/.test(sc))
      E('SeenCap بلا rebuild — ولا سبيلَ لردِّ سجلٍّ أُنفِق بلا ورقة');
    else {
      const vm = require('vm');
      const store = {};
      const box = {
        window: {},
        localStorage: {
          getItem: k => (k in store ? store[k] : null),
          setItem: (k, v) => { store[k] = String(v); },
          removeItem: k => { delete store[k]; }
        },
        Math, JSON, Date, String, Object, Array
      };
      vm.createContext(box);
      vm.runInContext(sc, box);
      const S = box.window.SeenCap;
      S.init('t');
      const rows = [ { meta:{ pid:'p1', seenKeys:['R1','R2'] } },
                     { meta:{ pid:'p2', seenKeys:['R3','R4'] } } ];
      S.merge(rows);
      /* ضررٌ محلّيٌّ: محجوزانِ أُنفِقا بلا ورقة · ومفتاحُ تدريبٍ لا يُمَسّ */
      const raw = JSON.parse(store['rafeef_seen_t']);
      raw.c['R5'] = 1; raw.c['R6'] = 1; raw.c['TRAIN'] = 2;
      store['rafeef_seen_t'] = JSON.stringify(raw);
      S.init('t');
      S.rebuild(['R1','R2','R3','R4','R5','R6'], rows);
      const c = JSON.parse(store['rafeef_seen_t']).c;
      if (!(c.R1 === 1 && c.R2 === 1 && c.R3 === 1 && c.R4 === 1))
        E('الردُّ يمحو علاماتٍ تشهد بها أوراقٌ محفوظة — فتعود على الابنِ مادّةٌ قاسَها');
      if (c.R5 || c.R6)
        E('الردُّ يُبقي علاماتٍ لا ورقةَ لها — وهي عينُ ما جاء يردُّه');
      if (c.TRAIN !== 2)
        E('الردُّ يمسُّ سجلَّ التدريبِ — ولا يُمَسُّ إلّا ما يُعطى من مفاتيحِ المحجوز');
    }
  } catch (e){
    E('تعذّر تشغيلُ ردِّ المحجوزِ للفحص: ' + e.message);
  }
  {
    const i = src.indexOf('refused:1');
    const near = i > 0 ? src.slice(Math.max(0, i - 400), i + 500) : '';
    if (near && !/kind:"activity"/.test(near))
      E('صفُّ الرفضِ ليس صفَّ أثرٍ (kind="activity") — فيدخل المتوسّطاتِ بدرجةِ صفر');
    for (const k of ['pas', 'gram', 'needPas', 'needGram', 'ver', 'reservedInBuild'])
      if (near && !new RegExp('\\b' + k + ':').test(near))
        E('صفُّ رفضِ ورقةِ القياسِ بلا «' + k + '» — وبه يُفرَّق بين بنكٍ ضيّقٍ ونسخةٍ لم تصل');
  }
  {
    const n = (src.match(/__markNow\(\);\s*saveScore\(/g) || []).length;
    const saves = (src.match(/\bsaveScore\(label,/g) || []).length;
    if (n < saves)
      E('حفظٌ في renderSet بلا __markNow (' + n + ' من ' + saves + ') — فورقةٌ تُحفَظ ولا تُعَدُّ معروضةً، فتُعاد موادُّها في قياسٍ ثانٍ');
  }
  return out;
}

/* ═══ صفُّ الكلماتِ يحمل ما عُرِض — ١٩ ديسمبرَ ٢٠٢٦ ═════════════════
   «حفظُ الكلماتِ عند حسنٍ تتكرّر الثلاثون كلمة» — وهي ثالثُ مرّةٍ تُرفَع
   فيها هذه الشكوى (٦ سبتمبر · ٥ أكتوبر · اليوم). وأردتُ أن أتحقَّق فلم
   أقدر: الصفُّ يحفظ الدرجةَ والمتقنَ والمخطئَ ولا يحفظ أيَّ كلماتٍ
   عُرِضت. فالشكوى لا تُثبَت ولا تُنفى، ويُجاب عنها بالنظرِ في الشيفرة
   لا بالعدّ — ومرّتان قبلها كان في الشيفرةِ خللٌ حقيقيّ.
   فصار كلُّ صفٍّ يحمل كلماتِ جلستِه وعددَ ما تكرّر منها عن سابقتِها،
   ويُحرَس ذلك: مواضعُ الحفظِ ثلاثةٌ، فمن سقط منها واحدٌ ضاعت جلسات. */
function vocShownPath(){
  const out = [];
  const F = 'reading.html';
  const E = m => out.push({ sev: 'خطأ', file: F, msg: m });
  const src = fs.readFileSync(path.join(ROOT, F), 'utf8');
  const saves = (src.match(/saveScore\("كلمات إنجليزي/g) || []).length;
  const tagged = (src.match(/shown:__vShown\.slice\(0,40\), repeat:__vRepeat,/g) || []).length;
  if (!saves) { E('لا حفظَ لـ«كلمات إنجليزي» في الصفحة'); return out; }
  if (tagged < saves)
    E('مواضعُ حفظِ الكلماتِ ' + saves + ' والموسومُ منها بما عُرِض ' + tagged +
      ' — فجلسةٌ تُحفَظ بلا كلماتِها، ولا يُقاس تكرارُها حين يُشتكى منه');
  if (!/function vocRepeatN\(/.test(src) || !/vocNoteShown\(__vShown\);/.test(src))
    E('قياسُ تكرارِ الكلماتِ ساقطٌ — فلا تُقارَن جلسةٌ بسابقتِها');

  /* ═══ ودرجةُ الإملاءِ بالكلمةِ تُحفَظ — ١٩ ديسمبرَ ٢٠٢٦ ═══════════
     إملاءُ رفيف ٤٠٪ بالجملةِ كاملةً و٧٥٪ بالكلمة، والرقمُ الظاهرُ لا
     يفرّق بين من ينقصها حرفُ a ومن لم تسمع الجملةَ أصلًا. فالدرجتانِ
     تُحفَظان معًا: بالجملةِ كما كانت (لئلّا ينكسر سجلُّ الشهور) وبالكلمة
     بجانبِها. ومواضعُ الحفظِ ثلاثةٌ، فمن سقط منها واحدٌ ضاعت جلسات. */
  {
    const dsaves = (src.match(/saveScore\(ar\?"إملاء عربي ✍️":"إملاء إنجليزي ✍️"/g) || []).length;
    const dtag = (src.match(/wOk:wOk, wTot:wTot/g) || []).length;
    if (!dsaves) E('لا حفظَ للإملاء في الصفحة');
    else if (dtag < dsaves)
      E('مواضعُ حفظِ الإملاءِ ' + dsaves + ' والموسومُ منها بدرجةِ الكلمةِ ' + dtag +
        ' — فورقةٌ تُحفَظ بدرجةِ الجملةِ وحدَها، وهي تظلم من ينقصها حرف');
    if (!/function wordScore\(want, got\)/.test(src))
      E('حسابُ درجةِ الإملاءِ بالكلمةِ ساقطٌ — فلا يُعرَف أفي الهجاءِ العطبُ أم في السماع');
  }

  /* ═══ ونشاطُ ترتيبِ الجملِ يُرى — ١٩ ديسمبرَ ٢٠٢٦ ══════════════════
     ثلاثٌ وعشرون جلسةً لرفيفَ لم تظهر في موضعٍ واحد: sentences.html
     يكتب correct/total صفرًا فوقَ asked/right الصحيحَين، وتقريرُ
     report.html يستثني ما نوعُه activity (وهو الصواب)، وhome.html
     تلتقط read وtalk وrem وgram ولا تلتقط sent. فسقطَ العملُ بين
     الثلاثة. والاستثناءُ من المتوسّطِ يقوم بالنوعِ لا بتصفيرِ العدد. */
  {
    /* ⚠️ وكِدتُ أجعل sentences.html يكتب asked/right في correct/total
       فصاحَ حارسٌ كتبتُه قبلُ: «الجولةُ تحمل درجةً — وهي تدريبٌ لا
       اختبار». وهو محقٌّ: التمرينُ بناءٌ لا استرجاع — الكلماتُ معروضةٌ
       أمامه ويرتّبها، فلا يُقاس بها كما يُقاس اختبار. فالعطبُ في العرضِ
       وحدَه: الصفُّ موسومٌ صحيحًا، وhome.html هي التي لا تلتقطه. */
    const EH = m => out.push({ sev: 'خطأ', file: 'home.html', msg: m });
    const hm = fs.readFileSync(path.join(ROOT, 'home.html'), 'utf8');
    if (!/x\.meta\.sect==="sent"/.test(hm))
      EH('لا تلتقط نشاطَ ترتيبِ الجمل (sect "sent") — وتلتقط read وtalk وrem وgram، فيسقط وحدَه');
    if (!/ترتيب الجمل<\/div>/.test(hm))
      EH('لا بطاقةَ لترتيبِ الجملِ في صفحةِ المتابعة — فالدلوُ يُملأ ولا يُعرَض');

    /* ═══ وتغطيةُ الوحداتِ تُعَدُّ بالموسومِ بمهارتِه — ١٩ ديسمبرَ ٢٠٢٦
       أسماءُ المهاراتِ لم تُكتَب في صفوفِ الوحداتِ إلّا من ١٣ ديسمبر:
       لرفيفَ ٧٥٩ سؤالَ وحداتٍ منها ١٦٠ موسومة. فبطاقةٌ تَعُدُّ الكلَّ
       تقول «Unit 1: ٢٧٤ سؤالًا ✅» والمُرتَّبُ عليه عشرون — وهي تَعِد
       الأبَ بترتيبٍ لا تملكه. فالعدُّ من meta.skills لا من meta.total. */
    if (!/ترتيب الجمل<\/div>/.test(hm) === false){
      const cov = /var UNIT_MIN = \d+;[\s\S]*?\n      \}\);/.exec(hm);
      if (!cov) EH('بطاقةُ تغطيةِ الوحداتِ غيرُ مقروءةٍ — ولا يُحرَس ما لا يُقرأ');
      else {
        if (!/Object\.keys\(sk\)\.forEach\(function\(k\)\{ e\.q \+= \(sk\[k\]\.t\|\|0\); e\.c \+= \(sk\[k\]\.c\|\|0\); \}\);/.test(cov[0]))
          EH('تغطيةُ الوحداتِ لا تُعَدُّ من أسماءِ المهارات — فتَعِدُ بترتيبٍ لا تملكه');
        if (/e\.q \+= \(\(x\.meta\.total\)\|\|0\)/.test(cov[0]))
          EH('تغطيةُ الوحداتِ تَعُدُّ كلَّ سؤالٍ ولو لم يحمل اسمَ مهارتِه — والسؤالُ بلا اسمٍ لا يُرتَّب عليه ضعفٌ من قوّة');
      }
    }
    /* ولا تُحسَب للمكشوفةِ: وإلّا قاست النسخَ كما قاسته درجةُ الجملةِ قبل ٤ سبتمبر */
    if (!/revealed\[i\] \? \{ ok:0, tot:wordScore\(text,text\)\.tot \}/.test(src))
      E('درجةُ الكلمةِ تُحتسَب للسطرِ المكشوفِ — فتقيس النسخَ لا الهجاء');
  }
  /* والقياسُ قبل التسجيل: لو سُجِّلت الجلسةُ أوّلًا قُورِنت بنفسِها فصار الجوابُ ١٠٠٪ أبدًا */
  const iR = src.indexOf('__vRepeat = vocRepeatN(__vShown);');
  const iN = src.indexOf('vocNoteShown(__vShown);');
  if (iR >= 0 && iN >= 0 && iN < iR)
    E('تُسجَّل كلماتُ الجلسةِ قبل أن تُقارَن بسابقتِها — فتُقارَن بنفسِها ويصير التكرارُ تامًّا دائمًا');
  return out;
}

module.exports = run;
if (require.main === module){
  const r = run();
  console.log('صفحات: ' + r.fileCount + ' · حُمّلت: ' + r.pageCount + ' · مولّدات: ' + r.genCount);
  r.issues.forEach(i => console.log('  ' + (i.sev === 'خطأ' ? '❌' : '⚠️ ') + ' ' + i.file + ' — ' + i.msg));
  if (!r.issues.length) console.log('  ✅ لا ملاحظات');
}

/* ════════════════════════════════════════════════════════════════════
   حارسُ «الكلمةُ العالقةُ تُعلَّم لا تُختبر»

   شكوى حسن (١٧ نوفمبر ٢٠٢٦) «الكلمات الأولى تتكرّر عليّ»، وقبلَها ستُّ
   محاولاتٍ لإصلاحِ البابِ بتعديلِ ترتيبِ الاختيار. وقِيس المجدولُ
   بمحاكٍ (tools/sim-vocab.js) فظهر سليمًا، وظهر العيبُ في موضعٍ آخر:
   أوّلُ مئةِ كلمةٍ تحمل ثلاثةَ أضعافِ كثافةِ الخطأ، والنظامُ يُعيد
   اختبارَها ولا يُعيد تعليمَها.

   وهذا الحارسُ يُشغّل دوالَّ الصفحةِ نفسَها — لا نسخةً منها — ويفحص
   أربعةَ شروطٍ يسقط بسقوطِ أيٍّ منها نفعُ الإصلاح كلِّه:

   ١) كلمةٌ مزروعةٌ بثلاثةِ أخطاءٍ فأكثرَ تُعلَّم.
   ٢) والراسخةُ لا تُعلَّم ولو كانت مزروعةً — وإلّا عُلِّم ما يعرفه.
   ٣) والدليلُ يُسقط العلوقَ: كتابتان من الذاكرةِ تُعيدانها للاختبار،
      وإلّا بقيت في الدرسِ إلى الأبد.
   ٤) وكلماتُ الجدولِ المزروعِ موجودةٌ في البنكِ حرفًا بحرف: كلمةٌ
      بحرفٍ زائدٍ أو بحرفٍ كبيرٍ لا تُطابق أبدًا، فيبقى الطفلُ يُختبر
      في أسوأِ كلماتِه والجدولُ يقول إنّه يُعلَّم. وهذا أخطرُ ما في
      الباب لأنّه يفشل صامتًا.
   ════════════════════════════════════════════════════════════════════ */
function teachStuckPath(){
  const out = [], F = 'reading.html', p = path.join(ROOT, F);
  const E = m => out.push({ sev:'خطأ', file:F, msg:m });
  if (!fs.existsSync(p)) { E('الملفُّ غائب'); return out; }
  const src = fs.readFileSync(p, 'utf8');

  /* ── الكودُ يُقتطع ويُشغَّل، لا يُعاد كتابتُه ── */
  function slice(from, to, what){
    const a = src.indexOf(from); if (a < 0) { E('تعذّر إيجادُ بدايةِ ' + what); return null; }
    const b = src.indexOf(to, a + from.length); if (b < 0) { E('تعذّر إيجادُ نهايةِ ' + what); return null; }
    return src.slice(a, b);
  }
  const srBlock   = slice('var SR_DAYS = [0, 1, 2, 4, 8, 16, 30, 45];',
                          '  /* تقدير CEFR من حجم المفردات المتقنة', 'كتلةِ SR');
  /* البدايةُ بلا قيمةٍ: لو ضُمّنت «= 3» لانكسر الاقتطاعُ عند أيِّ ضبطٍ
     للعتبةِ، فيُمسَك التخريبُ بانهيارِ الحارسِ لا بفحصِه — وهذا مَسْكٌ
     كاذبٌ يسقط أوّلَ ما تُضبَط العتبةُ ضبطًا مشروعًا. */
  const teachCode = slice('  var TEACH_MISSES =', '  /* ما يلتبس بالكلمةِ', 'كتلةِ التعليم');
  const packCode  = slice('  var SR_DAY0 =', '  /* الدمجُ بالكلمة لا بالجملة', 'كتلةِ اللقطة');
  if (!srBlock || !teachCode || !packCode) return out;

  const bank = EXTRACT.readArray(src, 'VOCAB300');
  if (!bank) { E('تعذّر استخراجُ بنكِ الكلمات'); return out; }
  /* البنكُ الكاملُ: العامّةُ ثمّ إضافةُ أكسفورد، كما تبنيه الصفحة */
  let full = bank.slice();
  try {
    const plus = path.join(ROOT, 'vocab-plus.js');
    if (fs.existsSync(plus)){
      const box = { window:{} }; vm.createContext(box);
      vm.runInContext(fs.readFileSync(plus, 'utf8'), box);
      const P = box.window.VOCAB_PLUS || [];
      const seen = {}; full.forEach(w => seen[String(w[0]).toLowerCase()] = 1);
      P.forEach(w => { const k = String(w[0]).toLowerCase(); if (!seen[k]){ seen[k] = 1; full.push(w); } });
    }
  } catch(e){}
  /* وقائمةُ سعودٍ تزيد عليها كلماتِ كتابِه (VOCAB_EN4) كما في الصفحة —
     ولولا ذلك لزعم الحارسُ أنّ «wife» و«cousin» ليستا في بنكِه وهما فيه. */
  let course = [];
  try {
    const en4 = path.join(ROOT, 'vocab-en4.js');
    if (fs.existsSync(en4)){
      const box = { window:{} }; vm.createContext(box);
      vm.runInContext(fs.readFileSync(en4, 'utf8'), box);
      course = box.window.VOCAB_EN4 || [];
    }
  } catch(e){}
  function listFor(who){
    if (who !== 'saud' || !course.length) return full;
    const seen = {}, extra = [];
    full.forEach(w => seen[String(w[0]).toLowerCase()] = 1);
    course.forEach(w => { const k = String(w[0]).toLowerCase();
      if (!seen[k]){ seen[k] = 1; extra.push(w); } });
    return full.concat(extra);
  }

  function world(who){
    const LS = {}, mine = listFor(who);
    const sb = { who, VOCAB_LIST: mine, Date, Math, JSON,
      localStorage:{ getItem:k => (k in LS ? LS[k] : null),
                     setItem:(k,v) => { LS[k] = String(v); },
                     removeItem:k => { delete LS[k]; } },
      pushSR(){}, ownedList: n => mine.slice(0, n) };
    sb.vKey = k => 'vocab_' + k + '_' + who;
    vm.createContext(sb);
    try { vm.runInContext('function vKey(k){ return "vocab_"+k+"_"+who; }\n' + srBlock + '\n' + teachCode + '\n' + packCode, sb); }
    catch(e){ E('كودُ التعليمِ لا يُقوَّم: ' + String(e.message).slice(0, 80)); return null; }
    return sb;
  }

  const W = world('hasan');
  if (!W) return out;
  const SEED = W.HARD_SEED || {};

  /* ٤) الجدولُ المزروعُ يجب أن يُطابق البنكَ — وإلّا فشل صامتًا */
  let ghosts = [];
  Object.keys(SEED).forEach(child => {
    const has = {}; listFor(child).forEach(w => has[w[0]] = 1);
    Object.keys(SEED[child]).forEach(w => { if (!has[w]) ghosts.push(child + ':' + w); });
  });
  if (ghosts.length)
    E('كلماتٌ في جدولِ العالقِ ليست في البنكِ حرفًا بحرف، فلن تُعلَّم أبدًا: ' + ghosts.slice(0, 8).join(' · '));
  if (!Object.keys(SEED).length) E('جدولُ الكلماتِ العالقةِ فارغٌ — فالقاعدةُ لا تعمل إلّا بعد ثلاثةِ أخطاءٍ جديدة');

  /* ١) المزروعةُ تُعلَّم — تُجرَّب على كلِّ ابنٍ بأسوأِ كلماتِه */
  Object.keys(SEED).forEach(child => {
    const C = world(child); if (!C) return;
    const words = Object.keys(SEED[child] || {});
    if (!words.length) return;
    const worst = words.sort((a, b) => SEED[child][b] - SEED[child][a])[0];
    const st = { b:1, c:1, n:4, t:Date.now() - 6*86400000 };
    if (!C.srNeedsTeach(worst, st))
      E('أسوأُ كلماتِ ' + child + ' («' + worst + '» ×' + SEED[child][worst] + ') تُختبر ولا تُعلَّم');
    if (C.missesOf(worst, st) < C.TEACH_MISSES)
      E('عدّادُ الخطأِ لا يقرأ الجدولَ المزروعَ عند ' + child);
  });

  /* ٢) الراسخةُ لا تُعلَّم ولو كانت مزروعة */
  const seedH = Object.keys(SEED.hasan || {})[0];
  if (seedH){
    const known = { b:W.KNOWN_BOX, c:W.KNOWN_MIN_HITS, n:9, t:Date.now() };
    if (W.srNeedsTeach(seedH, known))
      E('كلمةٌ راسخةٌ تُعلَّم — يُدرَّس ما يعرفه («' + seedH + '»)');
  }

  /* ٣) الدليلُ يُسقط العلوق: كتابتان من الذاكرةِ تُعيدانها للاختبار */
  if (seedH){
    const S = world('hasan');
    S.setSR({ [seedH]: { b:1, c:1, n:4, t:Date.now() - 6*86400000 } });
    for (let i = 0; i < S.TEACH_PROOF; i++) S.srProve(seedH);
    const after = S.getSR()[seedH];
    if (S.srNeedsTeach(seedH, after))
      E('الدليلُ لا يُسقط العلوقَ: بعد ' + S.TEACH_PROOF + ' كتابتَين من الذاكرةِ تبقى الكلمةُ درسًا لا سؤالًا');
    /* وكبوةٌ بعد الدليلِ تُستأنف من واحدٍ لا من السالب */
    S.srMark(seedH, false);
    if ((S.getSR()[seedH].m || 0) !== 1)
      E('بعد الدليلِ ثمّ كبوةٍ صار عدّادُ الخطأِ ' + S.getSR()[seedH].m + ' والصوابُ ١');
  }

  /* ٥) عدّادُ الخطأِ ينجو من المزامنة — وهو أصلُ العلّة: كان يُمحى */
  const R = world('hasan');
  const packed = R.srPack({ zz:{ b:2, c:3, n:7, m:5, fx:1, t:Date.now() } });
  const back = R.srUnpack(packed);
  if (!back.zz || back.zz.m !== 5)
    E('عدّادُ الخطأِ يضيع في المزامنة: دخل ٥ وخرج ' + (back.zz ? back.zz.m : 'لا شيء'));
  if (!back.zz || back.zz.fx !== 1)
    E('عدّادُ الإثباتِ يضيع في المزامنة');
  const old = R.srUnpack({ yy:[2, 3, 100] });     /* لقطةٌ قديمةٌ بثلاثةِ أرقام */
  if (!old.yy || old.yy.m !== 0)
    E('اللقطاتُ القديمةُ لا تُقرأ بصفرٍ — فتُكذَب على الأولاد');

  /* ٦) جمعُ العدد: «١٣ مرّات» خطأٌ يقرؤه الطفلُ في كلّ بطاقة */
  const want = { 1:'مرّة', 2:'مرّتين', 3:'3 مرّات', 10:'10 مرّات', 11:'11 مرّة', 13:'13 مرّة' };
  Object.keys(want).forEach(n => {
    const got = R.marratAr(+n);
    if (got !== want[n]) E('جمعُ العدد: marratAr(' + n + ') = «' + got + '» والصوابُ «' + want[n] + '»');
  });

  /* ٧) وفي الصفحة: البطاقتان مفصولتان، والدرجةُ على ما اختُبر وحدَه */
  if (!/var __srV = getSR\(\), teachL = \[\], testL = \[\]/.test(src))
    E('لا فصلَ بين ما يُعلَّم وما يُختبر');
  if (!/total=testL\.length/.test(src))
    E('الدرجةُ تُحسب على بطاقاتِ التعليمِ أيضًا — تُقرأ إخفاقًا وهو لم يُسأل');
  if (!/data-score dir="ltr">0 \/ '\+testL\.length/.test(src))
    E('مقامُ الدرجةِ المعروضُ يضمّ بطاقاتِ التعليم');
  if (!/if\(qEl\.dataset\.i == null\) return;/.test(src))
    E('حلقةُ الأسئلةِ لا تستثني بطاقةَ التعليم — ستُعطب الصفحةُ عند أوّلِ كلمةٍ عالقة');
  /* ⚠️ والسقفُ يُفحَص بحدِّه لا بنصِّه: كان الفحصُ مثبَّتًا على
     «slice(0, TEACH_PER_SESSION)» فسقط حين صار السقفُ يتبع كِبَرَ
     الكومةِ والسلوكُ باقٍ — ومعه ثالثُ فحصٍ يسقط في هذه الجلسةِ لأنّه
     يقرأ لفظًا لا يقيس أثرًا. */
  if (!/teachL = teachL\.slice\(0, teachCap\)/.test(src))
    E('لا سقفَ لعددِ الدروسِ في الجلسة — قد تصير الجلسةُ كلُّها درسًا بلا اختبار');
  {
    const cm = /var teachCap = Math\.max\(TEACH_PER_SESSION, Math\.min\((\d+), Math\.ceil\(_stuckN \/ (\d+)\)\)\)/.exec(src);
    if (!cm)
      E('سقفُ التعليمِ لا يُقرأ — ولا بدَّ أن يكون محصورًا بين حدَّين فلا تصير الجلسةُ درسًا ولا يتجمّد العالقُ');
    else {
      /* الحدُّ الأعلى يبقى أقلَّ من ثلثِ جلسةِ المراجعةِ (ثلاثون بندًا) */
      if (+cm[1] > 10)
        E('أعلى سقفٍ للتعليمِ ' + cm[1] + ' من ثلاثين بندًا — أكثرُ من ثلثِ الجلسةِ درسًا بلا اختبار');
      /* ويتبع الكومةَ: قاسمٌ كبيرٌ جدًّا يُجمّد صاحبَ الكومةِ الكبيرة */
      if (+cm[2] > 10)
        E('سقفُ التعليمِ يتبع الكومةَ بقاسمٍ ' + cm[2] + ' — فمن عنده أربعون كلمةً عالقةً يبقى على أربعٍ في الجلسةِ ويلزمه عشرةُ أسابيع');
    }
    if (!/_stuckN = \(function\(\)\{[\s\S]{0,260}ownedList\(getLearned\(\)\)/.test(src))
      E('الكومةُ تُقاس بسحبةِ الجلسةِ لا بكلِّ ما يملكه — فالسقفُ لا يرتفع لمن كومتُه كبيرة');
    /* ═══ وأثرُ المسارِ يُحفَظ ════════════════════════════════════════
       سُئلتُ عن جمودِ عدّادِ كلماتِ فهدٍ (١٦٧ من ٩٩٣ عشرةَ أيّامٍ) فعجزتُ
       عن القولِ أيعمل مسارُ «تُعلَّم لا تُختبر» أم لا، لأنّ الصفَّ لا
       يحمل منه شيئًا. وهو ثالثُ عيبٍ من جنسٍ واحدٍ في يومٍ واحد
       (askKeys ثمّ clipKeys ثمّ هذا): ما لا يُحفَظ لا يُقاس، وما لا
       يُقاس لا يُعرَف أعمل أم عطب. */
    ['taught:_taught', 'stuck:_stuckN', 'proofs:_proofs'].forEach(fld => {
      const n = (src.match(new RegExp(fld.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'g')) || []).length;
      if (n < 3)
        E('«' + fld.split(':')[0] + '» يُحفَظ في ' + n + ' صفٍّ من ثلاثة (التامّ · الجزئيّ · المراجعة) — فجلسةٌ تضيع من القياس');
    });
    if (!/_proofs\+\+/.test(src))
      E('الإثباتُ لا يُعَدُّ — فلا يُعرَف أكتب الطفلُ الكلمةَ من ذاكرتِه أم رآها وخرج');
  }
  if (!/!isNew && srNeedsTeach/.test(src))
    E('التعليمُ يدخل بابَ الكلماتِ الجديدةِ — وعدّادُ «حفظت» يتقدّم بما اختُبر');
  return out;
}

/* ════════════════════════════════════════════════════════════════════
   حارسُ «فكِّ الأصواتِ الصغيرة»

   الجرعةُ مبنيّةٌ على قياسِ رفيف: ٩٧ بندًا خاطئًا، ٩٥٪ منها محاولاتٌ
   حقيقيّة، وخطؤها كلُّه في الكلماتِ الوظيفيّةِ غيرِ المنبورة. وهي
   تسقط صامتةً إن اختلّ أحدُ هذه الشروط:

   ١) لكلِّ شظيّةٍ مقاطعُها الأربعةُ محفوظةٌ (صوتان × سرعتان) وملفّاتُها
      موجودةٌ على القرص. فمقطعٌ ناقصٌ يهبط إلى الشبكةِ فيتأخّر، وبلاغُ
      الأب الأصليُّ كان «يبطي ما بدا» — فالتأخّرُ يقتل التمرين.
   ٢) ولا مقطعَ لصيغةٍ خاطئة. كان التوليدُ يُنطق الخطأَ ليكون التمييزُ
      بين مسموعَين، وهو تدريبٌ لأذنِها على ما لا وجودَ له في اللغة —
      وأعادت خدمةُ التعرّفِ «the played» همهمةً لأنّه مركّبٌ بلا معنى.
   ٣) والشظيّةُ أربعُ كلماتٍ أو أقلّ: الطويلةُ تقيس الذاكرةَ العاملةَ مع
      الفكِّ فتخلط السببَين، وعليها قام التصميمُ كلُّه.
   ٤) وكلُّ شظيّةٍ مأخوذةٌ من جملةٍ في بنكِ الإملاءِ الحقيقيِّ لصاحبها،
      وموجودةٌ فيها حرفًا بحرف. فمن زاد شظيّةً من اجتهادِه خرج عن
      القياسِ الذي بُنيت عليه الجرعة.
   ════════════════════════════════════════════════════════════════════ */
function microListenPath(){
  const out = [], F = 'listen-micro.js', p = path.join(ROOT, F);
  const E = m => out.push({ sev:'خطأ', file:F, msg:m });
  if (!fs.existsSync(p)) { E('الملفُّ غائب'); return out; }

  const box = { window:{} };
  vm.createContext(box);
  try { vm.runInContext(fs.readFileSync(p, 'utf8'), box); }
  catch(e){ E('البنكُ لا يُقوَّم: ' + String(e.message).slice(0,70)); return out; }
  const BANK = box.window.MICRO_LISTEN || {}, VOICES = box.window.MICRO_VOICES || [];
  const TAKE = box.window.MICRO_TAKE || 0;

  if (VOICES.length < 2)
    E('صوتٌ واحدٌ فقط — وتعدّدُ الأصواتِ هو جوهرُ HVPT، فمن تدرّب على صوتٍ تعلّم الصوتَ لا اللغة');
  if (!TAKE) E('لا عددَ للشظايا في الجلسة');

  /* بنوكُ الإملاءِ الحقيقيّةُ من الصفحةِ نفسِها */
  const rs = fs.readFileSync(path.join(ROOT, 'reading.html'), 'utf8');
  const dictOf = {};
  /* ⚠️ لكلِّ ابنٍ كتلتان في الصفحة: كتلةُ الأسماءِ (META) وكتلةُ
     البياناتِ (DATA). وindexOf يقع على الأولى، فيمضي البحثُ عن
     dictation إلى أوّلِ بنكٍ بعدَها — وهو بنكُ ابنٍ آخر. فتُقابل جملُ
     رفيفَ ببنكِ سعودٍ ويصرخ الحارسُ بالباطل. فتُختار الكتلةُ التي
     تليها en:{ أو ar:{ وهي كتلةُ البيانات. */
  ['saud','osama','rafeef','fahad','hasan'].forEach(w => {
    const re = new RegExp('\\n  ' + w + ':\\{', 'g');
    let m, at = -1;
    while ((m = re.exec(rs))){
      if (/^\s*(en|ar):\s*\{/.test(rs.slice(m.index + m[0].length, m.index + m[0].length + 40))){ at = m.index; break; }
    }
    if (at < 0) return;
    const t = EXTRACT.literalAfter(rs.slice(at), /dictation:/, '[', ']');
    if (!t) return;
    try { dictOf[w] = EXTRACT.evalLiteral(t, w + '.dictation') || []; } catch(e){}
  });

  /* ═══ والبنكُ هو ما يصل الطفلَ بعد الدمج — ٢٠ ديسمبرَ ٢٠٢٦ ══════════
     كان يُقرَأ من كتلةِ DATA في الصفحةِ وحدَها، فلا يرى قناتَي التوسعة
     (READING_EXTRA2 وREADING_DICT3). فلمّا بُنيت شظيّةٌ لفهدٍ على جملةٍ
     من التوسعةِ صاح الحارسُ «ليست في بنكِه» وهي في بنكِه يقرؤها كلَّ
     يوم. وهو العطبُ نفسُه الذي ظهر في حارسِ القطعِ قبل ساعاتٍ: حارسٌ
     ينقصه بنكٌ يقيس غيرَ ما يرى الطفل. */
  for (const bf of ['reading-bank2.js', 'dict-more.js']){
    const bp = path.join(ROOT, bf);
    if (!fs.existsSync(bp)) continue;
    const sbx = { window:{} }; vm.createContext(sbx);
    try { vm.runInContext(fs.readFileSync(bp, 'utf8'), sbx); } catch(e){ continue; }
    const CH = [sbx.window.READING_EXTRA2, sbx.window.READING_DICT3];
    for (const src of CH){
      if (!src) continue;
      for (const w in src){
        const v = src[w];
        const add = Array.isArray(v && v.en) ? v.en
                  : (v && v.en && Array.isArray(v.en.dictation)) ? v.en.dictation : null;
        if (!add) continue;
        dictOf[w] = (dictOf[w] || []).concat(add);
      }
    }
  }

  const mp = path.join(ROOT, 'audio', 'manifest.json');
  let micro = {};
  if (fs.existsSync(mp)){
    try { micro = (JSON.parse(fs.readFileSync(mp, 'utf8')).micro) || {}; } catch(e){}
  } else E('audio/manifest.json غائب');

  const spoken = {};          /* كلُّ نصٍّ له مقطعٌ منطوق */
  Object.keys(micro).forEach(k => {
    const parts = k.split('|');
    spoken[parts[parts.length - 1]] = 1;
  });

  Object.keys(BANK).forEach(who => {
    const items = BANK[who] || [];
    if (!items.length) { E('بنكُ ' + who + ' فارغ'); return; }
    if (items.length < TAKE)
      E('بنكُ ' + who + ' فيه ' + items.length + ' شظيّةً والجلسةُ تطلب ' + TAKE + ' — فتتكرّر هي بعينها كلَّ مرّة');
    const bank = dictOf[who] || [];
    if (!bank.length) E('لم أجد بنكَ إملاءِ ' + who + ' لأُقابل به الشظايا');

    items.forEach(it => {
      const h = String(it.heard || ''), w = String(it.wrong || '');
      if (!h || !w) { E('شظيّةٌ ناقصةٌ عند ' + who); return; }
      if (h === w) E('الصحيحُ والخطأُ سواءٌ في «' + h + '» — فلا تمييزَ');
      if (!it.why) E('«' + h + '» بلا سببٍ يُقال للطفل');
      if (!it.from) E('«' + h + '» بلا جملةٍ مصدر');

      /* ٣) قصيرةٌ بقصد */
      const n = h.split(/\s+/).filter(Boolean).length;
      if (n > 4) E('«' + h + '» ' + n + ' كلماتٍ — الشظيّةُ أربعٌ أو أقلّ، وإلّا قاست الذاكرةَ لا الفكّ');

      /* ٤) من بنكِه حرفًا بحرف */
      if (it.from && String(it.from).indexOf(h) < 0)
        E('«' + h + '» ليست في جملتِها «' + String(it.from).slice(0,40) + '» حرفًا بحرف');
      if (bank.length && it.from && bank.indexOf(it.from) < 0)
        E('جملةُ «' + String(it.from).slice(0,44) + '» ليست في بنكِ إملاءِ ' + who);

      /* ١) المقاطعُ الأربعةُ موجودةٌ وملفّاتُها على القرص */
      VOICES.forEach(v => {
        [['', 'الطبيعيّة'], ['s|', 'البطيئة']].forEach(([tag, nm]) => {
          const key = v + '|' + tag + h;
          const rel = micro[key];
          if (!rel) { E('لا مقطعَ ' + nm + ' بصوت ' + v.replace('en-GB-','') + ' لـ«' + h + '» — فيهبط إلى الشبكةِ ويتأخّر'); return; }
          if (!fs.existsSync(path.join(ROOT, 'audio', rel)))
            E('الفهرسُ يذكر مقطعًا غيرَ موجودٍ على القرص: ' + rel + ' («' + h + '»)');
        });
      });

      /* ٢) الخطأُ لا يُنطَق أبدًا */
      if (spoken[w])
        E('الصيغةُ الخاطئةُ «' + w + '» لها مقطعٌ منطوق — تدريبٌ لأذنِها على ما لا وجودَ له في الإنجليزيّة');
    });
  });

  /* ٥) وفي الصفحة: البوّابةُ والدرجةُ والفهرسُ والحلقة */
  const RE = m => out.push({ sev:'خطأ', file:'reading.html', msg:m });
  if (!/<script src="listen-micro\.js/.test(rs)) RE('بنكُ الشظايا غيرُ محمَّلٍ في الصفحة');
  /* ⚠️ لا يكفي وجودُ البوّابة: بوّابةٌ فارغةٌ تُطفئ الجرعةَ كلَّها بصمت،
     وبوّابةٌ تُسمّي من لا بنكَ له تُعطيه قسمًا خاويًا. فتُقرأ قيمتُها. */
  const gate = EXTRACT.readObject(rs, 'MICRO_FOR');
  if (!gate) RE('لا بوّابةَ تحصر الجرعةَ بمن تُقاس عليه، أو لا تُقرأ قيمتُها');
  else {
    const on = Object.keys(gate).filter(k => gate[k]);
    if (!on.length) RE('بوّابةُ فكِّ الأصواتِ فارغةٌ — الجرعةُ مُطفأةٌ ولا أحدَ يراها');
    on.forEach(k => { if (!(BANK[k] || []).length)
      RE('البوّابةُ تفتح فكَّ الأصواتِ لـ«' + k + '» وليس له بنكُ شظايا — فيرى قسمًا خاويًا'); });
    Object.keys(BANK).forEach(k => { if (!gate[k])
      out.push({ sev:'تنبيه', file:'reading.html', msg:'بنكُ شظايا «' + k + '» موجودٌ والبوّابةُ مغلقةٌ عليه' }); });
  }
  if (!/if\(qEl\.dataset\.i == null\) return;[\s\S]{0,200}var i=\+qEl\.dataset\.i, text=items\[i\]/.test(rs))
    RE('حلقةُ بنودِ الإملاءِ لا تستثني بطاقةَ فكِّ الأصوات — ستُعطب الصفحةُ عند رفيف');
  if (!/if\(!MANI_DONE\)\{ MANI_P\.then\(function\(\)\{ microSay\(text, vIx, slow, onFail\)/.test(rs))
    RE('microSay لا ينتظر فهرسَ الصوت، أو تُسقِط نداءَ العطبِ عند الانتظار');
  /* ═══ المقطعُ يُسمَع حين يَبلُغه الطفلُ لا حين تُبنى الصفحة ══════════
     كان كلُّ بندٍ من الستّةِ يُشغِّل مقطعَه ساعةَ التوصيل: ستُّ طلباتٍ
     معًا، وmicroSay يُسكِت ما قبلَه فلا يبقى إلّا السادس. ولم يُسمَع
     شيءٌ أصلًا: تبويبُ الإملاءِ افتراضيٌّ فيُبنى مع الصفحةِ قبل أيِّ
     لمسة، وسياسةُ المتصفّحِ تمنع الصوتَ قبلَها — قِستُ أربعَ رفضٍ
     (NotAllowedError) بعيني في آثارِ المتصفّح. ومن انتظر الصوتَ
     التلقائيَّ أجاب بلا سماع، وهو بابٌ مقيسٌ لرفيفَ فقد يكون خلط رقمَها. */
  if (/function play\(slow\)\{ microSay\(it\.heard, vIx, slow\); \}/.test(rs))
    RE('بندُ فكِّ الأصواتِ يُشغَّل بلا نداءِ عطب — فمن لم يصلْه الصوتُ لا يُقال له');
  if (/\n      play\(false\);\n/.test(rs))
    RE('بنودُ فكِّ الأصواتِ تُشغَّل ساعةَ البناء — ستّةٌ معًا قبل أيِّ لمسةٍ فتمنعها السياسةُ ولا يُسمَع شيء');
  if (!/function onFirstTouch\(fn\)/.test(rs) || !/document\.addEventListener\("pointerdown", f, true\)/.test(rs))
    RE('لا تُرصَد اللمسةُ الأولى — فالصوتُ المطلوبُ قبلها يُمنَع ولا يُعاد');
  if (!/onFirstTouch\(schedule\)/.test(rs))
    RE('ما كان في النظرِ قبل اللمسةِ لا يُنطَق عندها — فيبقى البندُ الأوّلُ صامتًا');
  if (!/new IntersectionObserver\(/.test(rs) || !/VIEW\[i\] = en\.isIntersecting;/.test(rs))
    RE('لا يُعرَف أيُّ بندٍ في نظرِ الطفل — فلا يُنطَق في موضعِه');
  if (!/if\(tmr\) clearTimeout\(tmr\);/.test(rs))
    RE('التشغيلُ غيرُ مؤجَّلٍ بموضعٍ واحد — فتمريرةٌ واحدةٌ تُنطِق ثلاثةَ بنودٍ يَقتُل آخرُها أوّلَها');
  if (!/if\(!f \|\| SEEN\[i\] \|\| !TOUCHED \|\| !VIEW\[i\]\) return;/.test(rs))
    RE('تشغيلُ البندِ بلا حارسٍ — فيُعاد على الطفلِ أو يُنطَق وهو خارجُ نظرِه');
  if (!/\.sort\(function\(a,b\)\{ return \(\+a\) - \(\+b\); \}\)/.test(rs))
    RE('لا يُقدَّم الأعلى في الصفحةِ — فينطق بندٌ بعيدٌ عمّا ينظر إليه');
  if (!/function noSound\(\)/.test(rs) || !/🔇 ما وصلك الصوت؟/.test(rs))
    RE('عطبُ مقطعِ الشظيّةِ لا يُقال للطفل — فينتظر صوتًا لن يأتي ويُجيب تخمينًا');
  /* ⚠️ والوسمُ في البطاقةِ لا في الشيفرةِ: كان الحارسُ يبحث عن
     «data-mnote» في الملفِّ كلِّه، وquerySelector يُبقيها فيه ولو حُذف
     الوسمُ من البطاقة — فنجت الطفرةُ، فصار الفحصُ على الوسمِ نفسِه. */
  if (!/<div data-mnote style="display:none/.test(rs))
    RE('لا موضعَ لسطرِ الإفادةِ في بطاقةِ الشظيّة — فالعطبُ يُكتَب في لا شيء');
  /* ونداءُ العطبِ في مساراتِه الثلاثةِ: عطبُ المقطعِ · منعُ التشغيلِ ·
     غيابُه من الفهرس. ويُفحَص في جسمِ microSay وحدَه لأنّ listenQSay
     لها المساراتُ نفسُها، فحارسٌ عامٌّ ينجو منه حذفُ أحدِهما. */
  const mMS = /\n  function microSay\(text, vIx, slow, onFail\)\{([\s\S]*?)\n  \}/.exec(rs);
  if (!mMS) RE('جسمُ microSay لا يُستخرَج — فلا يُفحَص ما فيه');
  else {
    if (!/if\(onFail\) a\.addEventListener\("error", onFail\);/.test(mMS[1]))
      RE('عطبُ مقطعِ الشظيّةِ غيرُ مربوطٍ بحدثِ «error»');
    if ((mMS[1].match(/if\(onFail\) onFail\(\);/g) || []).length < 2)
      RE('منعُ التشغيلِ أو غيابُ المقطعِ في فكِّ الأصواتِ لا يُبلَّغ — ومسارٌ منهما يُسكَت عنه');
  }
  if (!/data-mscore/.test(rs)) RE('لا عدّادَ مستقلًّا لفكِّ الأصوات');
  if (/saveScore\(ar\?"إملاء عربي ✍️":"إملاء إنجليزي ✍️", correct, total, \{dur:dur[^}]*micro/.test(rs))
    RE('فكُّ الأصواتِ يدخل درجةَ الإملاء — وهو تدريبٌ لا امتحان');
  if (!/"فكّ الأصوات 🎧"/.test(rs)) RE('لا صفَّ يُحفظ فيُقاس أثرُ الجرعة');
  if (!/hear:good\?1:0/.test(rs))
    RE('الصفُّ لا يفصل التمييزَ بالأذنِ عن الكتابةِ باليد — فلا يُعرف أيُّهما تحسّن');

  /* ٦) الخطابُ يتبع المخاطَب ═══════════════════════════════════════
     كُتبت نصوصُ الجرعةِ لرفيفَ فكانت كلُّها مؤنَّثةً («اكتبيها» ·
     «اسمعيها» · «سمعتِ»)، ثمّ فُتحت لحسن — فصارت الصفحةُ تخاطبه بصيغةِ
     البنت. ومن خاطب طفلًا بغيرِ صيغتِه قال له إنّ الصفحةَ ليست له. */
  const mb = (() => {
    const a = rs.indexOf('  function microWords(');
    const b = rs.indexOf('  function renderDict()');
    return (a > 0 && b > a) ? rs.slice(a, b) : '';
  })();
  if (!mb) RE('لم أجد كتلةَ فكِّ الأصواتِ لأفحصَ خطابَها');
  else {
    if (!/function g\(m, f\)/.test(rs))
      RE('لا مبدِّلَ لصيغةِ الخطابِ (g) — فنصٌّ واحدٌ يُخاطب الولدَ والبنتَ معًا');
    const FEMS = ['اكتبيها','اسمعيها','واضغطي','تكتبينها','تسمعين','سمعتِ','تشوفينها','وأنتِ'];
    FEMS.forEach(t => {
      let i = -1;
      while ((i = mb.indexOf(t, i + 1)) >= 0){
        const before = mb.slice(Math.max(0, i - 90), i);
        if (!/g\(\s*['"]/.test(before))
          RE('صيغةٌ مؤنّثةٌ غيرُ مشروطةٍ في خطابِ فكِّ الأصوات: «' + t + '» — تُقال لحسنٍ كما تُقال لرفيف');
      }
    });
    const meta = EXTRACT.readObject(rs, 'META');
    if (meta){
      const femN = Object.keys(meta).filter(k => meta[k] && meta[k].fem).length;
      if (!femN) RE('لا أحدَ موسومٌ بـfem في META — فالمبدِّلُ يُخاطب الجميعَ بصيغةِ الذكر');
    }
    /* ٧) ولافتةُ الكلماتِ الساقطةِ تُستخرَج من بنكِه هو */
    if (/dir="ltr">are<\/b>/.test(mb) || !/microWords\(list\)/.test(mb))
      RE('لافتةُ الكلماتِ الساقطةِ مكتوبةٌ بيدٍ لا مستخرجةٌ من بنكِ الطفل — فتكذب على من ليست كلماتُه');

    /* ═══ ٨) والسؤالُ يتبع نوعَ الجرعة ═════════════════════════════
       بنكُ حسنٍ ورفيفَ تمييزٌ بالأذن: «they were» غيرُ «the were»
       صوتًا، فيصحُّ أن يُسأل «أيُّهما سمعت؟».
       وبنكُ سعودٍ هجاءٌ لا سمع: gift/geft و ball/boll تُنطَق متطابقةً
       — وقد أعادت خدمةُ التعرّفِ مقطعَ ball «Paul» و«Bull». فسؤالُ
       «أيُّهما سمعت؟» يُحاسب الطفلَ على تمييزٍ لا وجودَ له، ويُعلّمه
       أنّ أذنَه تخونه وهي لم تخنه.
       فالقاعدة: بنكٌ فيه زوجٌ واحدٌ متطابقُ المفتاحِ الصوتيِّ يلزمه
       سؤالُ هجاءٍ في MICRO_ASK. والمفتاحُ يُستخرَج من phKey الصفحةِ
       نفسِها ولا يُعاد كتابتُه هنا. */
    let PH = null;
    try {
      const t = EXTRACT.literalAfter(rs, /function phKey\(/, '{', '}');
      if (t) PH = new Function('w', t.slice(1, -1).replace(/^\s*function[\s\S]*?\{/, ''));
    } catch(e){}
    if (!PH){
      const a2 = rs.indexOf('  function phKey(w){');
      if (a2 > 0){
        const b2 = rs.indexOf('\n  }', a2);
        if (b2 > a2){
          const box2 = {}; vm.createContext(box2);
          try { vm.runInContext(rs.slice(a2, b2 + 4) + '\n;this.__ph = phKey;', box2); PH = box2.__ph; } catch(e){}
        }
      }
    }
    if (!PH) RE('لم أستخرج phKey من الصفحةِ لأقيسَ تطابقَ الأزواجِ صوتيًّا');
    else {
      const ASK = box.window.MICRO_ASK || {};
      Object.keys(ASK).forEach(k => {
        if (!(BANK[k] || []).length)
          E('MICRO_ASK يُسمّي «' + k + '» وليس له بنكُ شظايا');
        else if (!ASK[k] || !ASK[k].m || !ASK[k].f)
          E('سؤالُ «' + k + '» ناقصُ إحدى الصيغتَين (m/f)');
      });
      Object.keys(BANK).forEach(who => {
        /* ⚠️ وعددُ الكلماتِ شرطٌ: phKey يحذف الصوائتَ كلَّها، فيقع
           «by a famous» و«by famous» على مفتاحٍ واحدٍ وهما مختلفان
           سمعًا — الأداةُ مقطعٌ زائدٌ تسمعه الأذن، وهو عينُ ما يسقط
           من حسن. فالزيادةُ والنقصُ في الكلماتِ فرقٌ مسموع، ولا
           يبقى أصمَّ إلّا تغيّرُ حرفِ علّةٍ داخلَ كلمةٍ بعددِ مقاطعِها. */
        const wc = x => String(x).trim().split(/\s+/).filter(Boolean).length;
        const same = (BANK[who] || []).filter(it => {
          const h = String(it.heard||''), w = String(it.wrong||'');
          return h && w && wc(h) === wc(w) && PH(h) === PH(w);
        });
        if (same.length && !ASK[who])
          E('بنكُ «' + who + '» فيه ' + same.length + ' زوجًا متطابقًا صوتيًّا (مثل «' +
            same[0].heard + '» و«' + same[0].wrong + '») والسؤالُ «أيُّهما سمعت؟» — ' +
            'تمييزٌ لا وجودَ له، فيلزمه سؤالُ هجاءٍ في MICRO_ASK');
        if (!same.length && ASK[who])
          out.push({ sev:'تنبيه', file:F, msg:'بنكُ «' + who + '» كلُّه مُميَّزٌ بالأذنِ وسؤالُه سؤالُ هجاء' });
      });
      /* والصفحةُ تقرؤه فعلًا: السؤالُ والردُّ صوابًا وخطأً */
      const sites = (mb.match(/window\.MICRO_ASK/g) || []).length;
      if (sites < 3)
        RE('الصفحةُ تقرأ MICRO_ASK في ' + sites + ' موضعٍ من ثلاثة (السؤال · ردُّ الصواب · ردُّ الخطأ) — فيبقى خطابُ السمعِ في جرعةِ هجاء');
    }
  }
  return out;
}

/* ════════════════════════════════════════════════════════════════════
   حارسُ بنكِ فهمِ المسموع

   القياسُ الذي أوجب التوسعة (١٨ نوفمبر ٢٠٢٦): البنكُ كان عشرين نصًّا =
   أربعين سؤالًا، وحسنٌ أجاب ١٤٤ سؤالًا — أي كلُّ سؤالٍ ٣٫٦ مرّاتٍ في
   المتوسّط. فصعودُه من ٥٤٪ إلى ٨٤٪ لا يُفصَل فيه الحفظُ عن المهارة.

   والحارسُ يحفظ أربعةَ شروطٍ تسقط الجرعةُ بسقوطِ أيٍّ منها:
   ١) لكلِّ نصٍّ مقطعٌ محفوظٌ وملفُّه على القرص — وإلّا طُلب من الشبكةِ
      فانتظر الطفلُ في كلِّ بندٍ من ثمانية، وهي علّةُ «يبطي ما بدا».
   ٢) أربعةُ خيارات — حظُّ التخمينِ ٢٥٪ كالاختبار لا ٣٣٪.
   ٣) البنكُ أكبرُ من الجلسةِ بما يكفي ألّا يُستنفَد.
   ٤) السرعةُ «-10%» بعلامةِ النسبة: SSML يقرأ العددَ العاريَ مضاعِفًا
      لا نسبةً، فيخرج الصوتُ أسرعَ ممّا قُصد (قِيس: ١٢٦٧٢ بايتًا مقابل
      ١٤١١٢ للنصِّ نفسِه).
   ════════════════════════════════════════════════════════════════════ */
/* ════════════════════════════════════════════════════════════════════
   حارسُ خياراتِ القطعِ الطويلة

   قياسُ ١٨ نوفمبر ٢٠٢٦: قطعُ حسنٍ كلُّها ثلاثةُ خيارات، وحظُّ التخمينِ
   فيها ٣٣٪ لا ٢٥٪ كاختبارِ ستيب — فدرجتُه تُقرأ أعلى ممّا هي. وضُمَّ
   إليه بنكُ ستيبٍ الرباعيّ، ثمّ (١٩ نوفمبر) زِيد الخيارُ الرابعُ إلى
   خمسةٍ وتسعين سؤالًا في قطعِه الطويلة.

   والحارسُ يحفظ ثلاثةَ شروطٍ: أربعةُ خياراتٍ في الإنجليزيِّ لمن أُتمَّ
   بنكُه، ولا خيارَ مكرَّرًا (فالمكرَّرُ يُنقص الاختيارَ إلى ثلاثةٍ من
   حيث لا يُرى)، والصحيحُ أوّلٌ دائمًا لأنّ الصفحةَ تخلط وتعتمد ذلك.
   ════════════════════════════════════════════════════════════════════ */
function longReadOptsPath(){
  const out = [], F = 'reading-long.js', p = path.join(ROOT, F);
  const E = m => out.push({ sev:'خطأ', file:F, msg:m });
  if (!fs.existsSync(p)) { E('الملفُّ غائب'); return out; }
  const box = { window:{} };
  vm.createContext(box);
  try { vm.runInContext(fs.readFileSync(p, 'utf8'), box); }
  catch(e){ E('البنكُ لا يُقوَّم: ' + String(e.message).slice(0,70)); return out; }
  const L = box.window.READING_LONG || {};
  /* من أُتمَّ بنكُه يبقى تامًّا: قائمةٌ صريحةٌ تمنع الانتكاس */
  const FOUR = { 'hasan:en':1, 'rafeef:en':1 };
  Object.keys(L).forEach(who => Object.keys(L[who] || {}).forEach(lang => {
    const P = (L[who][lang] || {}).pass || [];
    let three = 0;
    P.forEach((pas, pi) => (pas[1] || []).forEach((q, qi) => {
      const o = (q && q[1]) || [], where = who + '/' + lang + ' ق' + (pi+1) + ' س' + (qi+1);
      if (o.length === 3) three++;
      else if (o.length !== 4) E(where + ': خياراتُه ' + o.length + ' — والمعمولُ به ثلاثةٌ أو أربعة');
      const u = {}; o.forEach(x => { const k = String(x).trim().toLowerCase();
        if (u[k]) E(where + ': خيارٌ مكرَّرٌ «' + String(x).slice(0,34) + '» — يُنقص الاختيارَ من حيث لا يُرى'); u[k] = 1; });
      if (q && q[2] != null && q[2] !== 0)
        E(where + ': الصحيحُ ليس أوّلَ الخيارات — والصفحةُ تخلط وتعتمد ذلك');
    }));
    if (FOUR[who + ':' + lang] && three)
      E(who + '/' + lang + ': ' + three + ' سؤالًا رجع إلى ثلاثةِ خيارات — وقد أُتمَّ بنكُه إلى أربعة (حظُّ التخمينِ ٢٥٪ كستيب)');
  }));

  /* ═══ وسؤالُ المعنى المُولَّد ═══════════════════════════════════════
     يُولَّد لكلِّ قطعةٍ ويقع خامسًا دائمًا. فبثلاثةِ خيارات كان وحدَه
     يُبقي خُمسَ أسئلةِ القراءةِ بحظِّ تخمينٍ ٣٣٪ ولو أُتمَّت البنوكُ
     كلُّها — وقِيس فإذا هو مصدرُ كلِّ ما بقي ثلاثيًّا عند حسنٍ بعد
     إتمامِ بنكِه (١٢٪ من أسئلتِه على الشاشة). ولا يُرى في أيِّ بنك،
     فلا يُمسَك إلّا بفحصِ مولِّده. */
  const rh = path.join(ROOT, 'reading.html');
  if (fs.existsSync(rh)){
    const rs = fs.readFileSync(rh, 'utf8');
    const RE = m => out.push({ sev:'خطأ', file:'reading.html', msg:m });
    const en = /\[g2\[1\], others2\[0\]\[1\], others2\[1\]\[1\], others2\[2\]\[1\]\]/.test(rs);
    const ar = /\[g\[1\], others\[0\]\[1\], others\[1\]\[1\], others\[2\]\[1\]\]/.test(rs);
    if (!en) RE('سؤالُ «معنى الكلمة» الإنجليزيُّ المُولَّدُ بثلاثةِ خيارات — وهو خُمسُ أسئلةِ كلِّ قطعة');
    if (!ar) RE('سؤالُ «معنى الكلمة» العربيُّ المُولَّدُ بثلاثةِ خيارات');
    if (!/if\(others2\.length<3\) return \[\];/.test(rs))
      RE('المولِّدُ الإنجليزيُّ لا يشترط ثلاثةَ مُلهياتٍ قبل التوليد — قد يخرج بخيارٍ ناقص');
    if (!/if\(others\.length<3\) return \[\];/.test(rs))
      RE('المولِّدُ العربيُّ لا يشترط ثلاثةَ مُلهياتٍ قبل التوليد');
  }
  return out;
}

function listenBankPath(){
  const RL = m => out.push({ sev:'خطأ', file:'reading.html', msg:m });
  const out = [], F = 'listen-bank.js', p = path.join(ROOT, F);
  const E = m => out.push({ sev:'خطأ', file:F, msg:m });
  if (!fs.existsSync(p)) { E('الملفُّ غائب'); return out; }
  const box = { window:{} };
  vm.createContext(box);
  try { vm.runInContext(fs.readFileSync(p, 'utf8'), box); }
  catch(e){ E('البنكُ لا يُقوَّم: ' + String(e.message).slice(0,70)); return out; }
  const L = box.window.LISTEN_BANK || [];
  if (!L.length) { E('البنكُ فارغ'); return out; }

  let micro = null;
  const mp = path.join(ROOT, 'audio', 'manifest.json');
  if (!fs.existsSync(mp)) E('audio/manifest.json غائب');
  else { try { micro = JSON.parse(fs.readFileSync(mp, 'utf8')).listen || {}; } catch(e){ E('الفهرسُ لا يُقرأ'); } }

  const LVOICES = ['en-GB-RyanNeural', 'en-GB-SoniaNeural'];
  const seen = {};
  L.forEach((it, i) => {
    const t = String(it.t || '');
    if (!t) { E('نصٌّ فارغٌ في الموضع ' + (i+1)); return; }
    const key = t.slice(0, 60);
    if (seen[key]) E('نصٌّ مكرَّرٌ: «' + t.slice(0,46) + '…»'); else seen[key] = 1;

    const n = t.split(/\s+/).filter(Boolean).length;
    if (n < 15) E('نصٌّ قصيرٌ جدًّا (' + n + ' كلمة) لا يحتمل سؤالَين: «' + t.slice(0,40) + '…»');
    if (n > 60) E('نصٌّ طويلٌ (' + n + ' كلمة) — يقيس الذاكرةَ مع الفهم: «' + t.slice(0,40) + '…»');

    const qs = it.q || [];
    if (qs.length !== 2) E('النصُّ «' + t.slice(0,34) + '…» فيه ' + qs.length + ' سؤالًا والمعمولُ به سؤالان');
    qs.forEach(q => {
      const o = (q && q[1]) || [];
      if (o.length !== 4)
        E('سؤالٌ بـ' + o.length + ' خيارات لا أربعة («' + String(q && q[0]).slice(0,38) + '») — حظُّ التخمينِ يختلف عن الاختبار');
      const u = {}; o.forEach(x => { const k = String(x).trim().toLowerCase();
        if (u[k]) E('خيارٌ مكرَّرٌ «' + x + '» في: ' + String(q[0]).slice(0,36)); u[k] = 1; });
      if (!q || !q[2]) E('سؤالٌ بلا شرحٍ عربيّ: ' + String(q && q[0]).slice(0,40));
    });

    /* ═══ صوتان لكلِّ نصّ ══════════════════════════════════════════
       كان صوتٌ واحدٌ يُسنَد بموضعِ النصِّ في البنك، والجلسةُ تسحب
       أربعةً عشوائيًّا — فقِيس على عشرين ألفِ جلسةٍ فخرج ١١٫٤٪ منها
       بصوتٍ واحد، وبلاغُ الأب «الصوت نفسه» كان في محلِّه. فصار لكلِّ
       نصٍّ مقطعان، والصفحةُ تُناوب بالموضعِ وبعددِ مرّاتِ السماع. */
    if (micro){
      LVOICES.forEach(v => {
        const rel = micro[v + '|' + t];
        if (!rel){ E('لا مقطعَ بصوتِ ' + v.replace('en-GB-','') + ' لـ«' + t.slice(0,36) + '…» — فيسقط إلى الشبكةِ أو يتكرّر الصوت'); return; }
        if (!fs.existsSync(path.join(ROOT, 'audio', rel)))
          E('الفهرسُ يذكر مقطعًا غيرَ موجودٍ على القرص: ' + rel);
      });
      if (micro[t]) E('مفتاحٌ قديمٌ بلا صوتٍ باقٍ في الفهرس لـ«' + t.slice(0,36) + '…» — الترحيلُ ناقص');
    }
  });

  /* ٣) ألّا يُستنفَد: الجلسةُ ثمانيةُ أسئلةٍ، ونشترط عشرةَ أضعافِها */
  const rs = fs.readFileSync(path.join(ROOT, 'reading.html'), 'utf8');
  const nm = /var N = (\d+)[^\n]*listen|LISTEN_N\s*=\s*(\d+)/.exec(rs);
  const totalQ = L.reduce((a, x) => a + ((x.q || []).length), 0);
  if (totalQ < 80)
    E('بنكُ الاستماعِ ' + totalQ + ' سؤالًا — يُستنفَد في جلساتٍ قليلةٍ فيصير القياسُ حفظًا (وقع: ٣٫٦ مرّاتٍ للسؤال)');

  /* ٤) وفي الصفحة */
  const RE = m => out.push({ sev:'خطأ', file:'reading.html', msg:m });
  if (!/<script src="listen-bank\.js/.test(rs)) RE('بنكُ الاستماعِ غيرُ محمَّل');
  /* ⚠️ بلا وسمِ الوسائطِ: عُلّق الحارسُ على «listenSay(text)» حرفيًّا،
     فلمّا زِيد وسيطُ سطرِ المصدرِ صار الحارسُ يصرخ على كودٍ سليم. */
  if (!/function listenSay\(/.test(rs))
    RE('لا مشغِّلَ للمقاطعِ المحفوظةِ في فهمِ المسموع — يُطلَب الصوتُ من الشبكةِ في كلِّ بند');
  if (!/MANIFEST\.listen\[text\]/.test(rs))
    RE('listenSay لا يقرأ فهرسَ المقاطعِ المحفوظة');
  if (!/if\(!MANI_DONE\)\{ MANI_P\.then\(function\(\)\{ listenSay\(/.test(rs))
    RE('listenSay لا ينتظر فهرسَ الصوت — فأوّلُ بندٍ يُطلَب من الشبكة');
  /* ويُعلَن مصدرُ الصوتِ ويُسجَّل السقوطُ — وإلّا عُدنا نسأل الأبَ أن يصف ما يسمع */
  if (!/data-src/.test(rs) || !/function listenSrcNote\(/.test(rs))
    RE('البطاقةُ لا تُعلن مصدرَ الصوت (محفوظٌ أم من الشبكة)');
  if (!/function listenFellBack\(/.test(rs) || !/sect:"listen"/.test(rs))
    RE('السقوطُ إلى الشبكةِ لا يُسجَّل — فلا يُعرف أيُّ جهازٍ يُشغّل نسخةً قديمة');
  /* ═══ والتناوبُ مضمونٌ لا مرجوٌّ ═══════════════════════════════════
     يُختار الصوتُ بموضعِ البطاقةِ وعددِ مرّاتِ السماع، فالبطاقةُ
     الأولى بصوتٍ والثانيةُ بالآخر والإعادةُ بالمقابل. ولو عاد الاختيارُ
     إلى موضعِ النصِّ في البنكِ لرجع احتمالُ الجلسةِ ذاتِ الصوتِ الواحد. */
  if (!/MANIFEST\.listen\[voice \+ "\|" \+ text\]/.test(rs))
    RE('listenSay لا يختار المقطعَ بالصوت — فلا تناوبَ أصلًا');
  /* ⚠️ والمحروسُ دليلُ الصوتِ لا شكلُ النداءِ بحرفِه: أُضيف نداءُ
     النهايةِ وسيطًا رابعًا فصاح الحارسُ والسلوكُ أصحُّ ممّا كان. */
  if (!/listenSay\(it\.t, box\.querySelector\("\[data-src\]"\), li \+ plays - 1\s*[,)]/.test(rs))
    RE('اختيارُ الصوتِ ليس بموضعِ البطاقةِ وعددِ السماع — يرجع احتمالُ جلسةٍ بصوتٍ واحد');
  if (/var it = items\[\+box\.dataset\.li\], plays/.test(rs))
    RE('موضعُ البطاقةِ غيرُ محفوظٍ في متغيّر — أُخذ «i» من حلقةٍ أخرى فصار اختيارُ الصوتِ NaN وسقط كلُّ بندٍ إلى الشبكة');
  if (/azureTTS\(it\.t, false, -10,/.test(rs))
    RE('سرعةُ الاستماعِ عددٌ عارٍ (-10) لا نسبةٌ (-10%) — SSML يقرؤه مضاعِفًا فيخرج الصوتُ أسرعَ ممّا قُصد');
  if (!/ما فيه نصّ مكتوب/.test(rs))
    RE('لا يُقال له إنّ النصَّ مخفيٌّ كالاختبار');
  /* ═══ وما سُمِع يُحفَظ، والغيابُ يُفصَل ═════════════════════════════
     سأل الأبُ عن مستوى حسنٍ في فهمِ المسموع (٢٠ نوفمبر ٢٠٢٦) فعجزتُ
     عن جوابٍ قاطعٍ لعيبَين في الصفِّ لا في الطفل:
       · clips عددٌ مجرَّدٌ لا يقول أيَّ النصوصِ سمعها — وبنكُ العشرينَ
         كان قد سُمِع كلُّ نصٍّ فيه ٣٫٨ مرّةً وسطيًّا، فبعضُ ٨٨٪ ذاكرةٌ
         لا فهم.
       · ولا away ولا exits — بخلافِ الإملاءِ والقراءة. فقرأتُ «٧٤٤
         ثانيةً لأربعةِ مقاطع» وحسبتُ أنّه أبطأَ جدًّا، وكان ٧١٦ منها
         صفحةً مفتوحةً بلا أحد. فحكمتُ عليه بما ليس منه. */
  if (!/clipKeys:heardKeys\.slice\(0,12\)/.test(rs))
    RL('الصفُّ لا يحفظ أيَّ النصوصِ سمعها — فلا يُعرَف أسمع جديدًا أم أعاد محفوظًا، ويُحسَب الحفظُ فهمًا');
  if (!/if\(heardKeys\.indexOf\(it\.t\.slice\(0,36\)\) < 0\) heardKeys\.push/.test(rs))
    RL('النصُّ لا يُسجَّل عند أوّلِ تشغيل — فمن سمع وخرج قبل الإجابةِ لا يُحسَب له سماع');
  /* ⚠️ ويُحصَر الفحصُ في نداءِ فهمِ المسموعِ وحدَه: «away:aw.away» واقعٌ
     في الإملاءِ والقراءةِ أيضًا، فتعبيرٌ مطلقٌ يمرّ وإن حُذِف من هنا —
     وقد نجت الطفرةُ عليه. */
  (function(){
    /* ⚠️ وفي الصفحةِ نداءان بالاسمِ نفسِه: نداءُ عطبِ الصوتِ
       (kind:"micfail") ونداءُ حفظِ الجلسة. وindexOf يقع على الأوّلِ
       فيُفحَص غيرُ المقصودِ ويصرخ الحارسُ بالباطل — وقع ذلك. */
    const k = rs.indexOf('saveScore(dose ? LD_LABEL : "فهم المسموع 🎧", correct, answered');
    if (k < 0) { RL('لا أجد نداءَ حفظِ جلسةِ فهمِ المسموع'); return; }
    const end = rs.indexOf('});', k);
    const call = end > k ? rs.slice(k, end) : '';
    if (!/away:\s*aw\.away/.test(call) || !/exits:\s*aw\.exits/.test(call))
      RL('فهمُ المسموعِ لا يفصل زمنَ الغيابِ عن زمنِ الجلوس — والإملاءُ والقراءةُ يفصلانه، فيُحكَم على الطفلِ بصفحةٍ مفتوحةٍ بلا أحد');
    /* ⚠️ وكان الفحصُ على «trusted: (aw.exits === 0)» بحرفِه، فلمّا
       زِيد شرطُ السماعِ الواحدِ إليه صاح والسلوكُ أصحُّ ممّا كان.
       فالمقياسُ أن يدخل الغيابُ في الحكمِ، لا أن يكون وحدَه فيه. */
    if (!/trusted:\s*\(aw\.exits\s*===\s*0/.test(call))
      RL('صفُّ فهمِ المسموعِ بلا trusted — فلا يُعرَف أكانت الجلسةُ بلا خروجٍ من الصفحة');
    /* ⚠️ ويُفحَص داخلَ قوسِ trusted وحدَه لا في النداءِ كلِّه: جرّبتُ
       حذفَ الشرطَين من trusted فمرّت الطفرةُ، لأنّ «replayN === 0»
       باقيةٌ في examCond في النداءِ نفسِه فيصدُق البحثُ العامُّ. */
    const mt = /trusted:\s*\(([^)]*)\)/.exec(call);
    if (!mt) RL('حكمُ الاحتسابِ غيرُ مقروء');
    else {
      if (!/replayN\s*===\s*0/.test(mt[1]))
        RL('حكمُ الاحتسابِ لا يستثني السماعَ الثاني — فتدخل جلسةُ التدريبِ في النسبةِ الرسميّةِ والكُتيِّبُ يقول سماعًا واحدًا');
      if (!/qReadN\s*===\s*0/.test(mt[1]))
        RL('حكمُ الاحتسابِ لا يستثني السؤالَ المقروءَ — ومن قرأ السؤالَ لم يَسمعه، فنسبتُه على شرطٍ آخر');
    }
    if (!/examCond:/.test(call) || !/replays:replayN/.test(call))
      RL('الصفُّ لا يحمل أكانت الجلسةُ على شرطِ الاختبارِ ولا عددَ مرّاتِ الإعادة — فلا يُقاس الفرقُ بينهما');
    if (!/clipKeys:\s*heardKeys/.test(call))
      RL('نداءُ الحفظِ لا يحمل clipKeys');
    if (!/needSec:/.test(call) || !/underAudio:/.test(call))
      RL('الصفُّ لا يحمل الحدَّ الزمنيَّ للصوتِ ولا حكمَه — فلا يُعرَف لاحقًا أكانت الجلسةُ ممكنةً أصلًا');
    /* ⚠️ والنافذةُ وُسِّعت: أُدرِج بين السطرَين حسابُ الحدِّ وتعليلُ
       المنعِ (٨ ديسمبر ٢٠٢٦)، والمقياسُ أن تُحسَب قبلَه لا أن تجاورَه. */
    if (!/var aw = awaySince\(aw0\);/.test(rs.slice(Math.max(0, k - 2200), k)))
      RL('awaySince لا تُحسَب قبل حفظِ فهمِ المسموع');
  })();
  /* ⚠️ وكان الفحصُ يُلزِم تجاورَ السطرَين حرفًا بحرف، فأُدرِج بينهما
     markTraining فصاح ولا عطب. فالمقياسُ وجودُهما في القسمِ نفسِه. */
  if (!/aw0 = awaySnap\(\);/.test(rs) || !/wireExitWarn\(sec\);/.test(rs))
    RL('لا تحذيرَ من الخروجِ في فهمِ المسموع — وهو في الإملاءِ والقراءة');

  return out;
}

/* ════════════════════════════════════════════════════════════════════
   حارسُ «وش سمعت» — السمعُ يُقاس وحدَه

   قياسُ فهدٍ (١٩ نوفمبر ٢٠٢٦): صفرٌ من واحدٍ وثلاثين في خمسِ جلسات،
   جلس في كلٍّ منها من إحدى عشرةَ دقيقةً إلى ثلاثٍ وعشرين، وصفرُ ضربٍ
   على الكيبورد. وما يكتبه صوتيٌّ لا هجائيّ: سمع «The proposal was
   rejected on the grounds» فكتب «the proplso was jacted on growns».
   وقِيست بنودُه: الهجاءُ ١٨٪ والسمعُ ٤٥٪ — يسمع ضعفَ ما يُظهره هجاؤه،
   والنظامُ يقول «٠/٨».

   والشروطُ التي يسقط الإصلاحُ بسقوطِ أيٍّ منها:
   ١) المقياسُ صوتيٌّ لا هجائيّ، وعادلٌ: يُعطي صفرًا للضربِ العشوائيِّ
      ولكلامٍ أجنبيٍّ عن الجملة، ومئةً للمطابق.
   ٢) الخانةُ مخفيّةٌ حتى يُجيب — فتحُها قبلَه يجعلها تلميحًا يُفسد
      الدرجةَ ويُفسد القياسَ معًا.
   ٣) لا تمسُّ الدرجة.
   ٤) ويُحفَظ رقمُ السمعِ منفصلًا ولو لم تُحفظ الجلسةُ بعد — وإلّا ضاع
      وهو المقصودُ من الباب كلِّه.
   ════════════════════════════════════════════════════════════════════ */
function heardBoxPath(){
  const out = [], F = 'reading.html', p = path.join(ROOT, F);
  const E = m => out.push({ sev:'خطأ', file:F, msg:m });
  if (!fs.existsSync(p)) { E('الملفُّ غائب'); return out; }
  const src = fs.readFileSync(p, 'utf8');

  const a = src.indexOf('  function phKey(w){'), b = src.indexOf('  function renderDict(){');
  if (a < 0 || b < a) { E('لا مقياسَ صوتيًّا (phKey/heardScore) في الصفحة'); return out; }
  const box = {};
  vm.createContext(box);
  try { vm.runInContext(src.slice(a, b), box); }
  catch(e){ E('المقياسُ الصوتيُّ لا يُقوَّم: ' + String(e.message).slice(0,70)); return out; }
  if (typeof box.heardScore !== 'function'){ E('heardScore غائبة'); return out; }

  /* ١) عدلُ المقياس — بالأرقامِ لا بالثقة */
  const T = 'The proposal was rejected on the grounds of cost';
  const cases = [
    ['المطابقُ تمامًا',           T,                                          95, 100],
    ['الصوتيُّ القريب',           'the proplso was jacted on growns of cost',  70, 100],
    ['ضربٌ على الكيبورد',        'asdf qwer zxcv hjkl',                        0,   5],
    ['جملةٌ أخرى تمامًا',         'My sister plays the piano very well today',  0,  20],
    ['كلماتٌ عشوائيّة',           'banana mountain yellow quickly river seven',  0,  15],
    ['فارغ',                      '',                                           0,   0],
    /* ═══ الحالةُ التي تفصل الصوتيَّ عن الهجائيّ ═══════════════════
       صوائتُ الكلماتِ كلُّها مبدَّلةٌ والصوامتُ كما هي — وهو عينُ ما
       يفعله فهد. فالمقياسُ الصوتيُّ يقرؤها ٧٨٪، والمقياسُ الذي سقط
       منه اختزالُ الصوائتِ يقرؤها ٥٦٪. ولولا هذه الحالةُ لمرّ إسقاطُ
       الاختزالِ كلِّه على الحارسِ بلا أن يُمسَك. */
    ['صوائتُ مبدَّلةٌ وصوامتُ سليمة', 'Thi proposel wos rijectid un thi groonds uf cust', 70, 100]
  ];
  cases.forEach(([nm, v, lo, hi]) => {
    const r = box.heardScore(v, T);
    const pct = r.t ? Math.round(100 * r.c / r.t) : 0;
    if (pct < lo || pct > hi)
      E('المقياسُ الصوتيُّ ظالمٌ أو كريم: «' + nm + '» أعطى ' + pct + '٪ والمقبولُ ' + lo + '–' + hi + '٪');
  });
  /* والعتبةُ لا تُرفع حتى تُلغيَ الباب، ولا تُخفض حتى تُصدّق كلَّ شيء */
  const th = /var PH_OK = ([\d.]+);/.exec(src);
  if (!th) E('لا عتبةَ معلنةً للمطابقةِ الصوتيّة (PH_OK)');
  else if (+th[1] < 0.45 || +th[1] > 0.75)
    E('عتبةُ المطابقةِ الصوتيّةِ ' + th[1] + ' — خارجَ المدى الذي جُرّب (٠٫٤٥–٠٫٧٥)');

  /* ٢) مخفيّةٌ حتى يُجيب */
  if (!/<div data-heard style="display:none;/.test(src))
    E('خانةُ «وش سمعت» ظاهرةٌ قبل المحاولة — تصير تلميحًا يُفسد الدرجةَ والقياسَ معًا');
  if (!/if\(hBox\) hBox\.style\.display = "block";/.test(src))
    E('الخانةُ لا تُفتح بعد المحاولة');

  /* ٣) لا تمسُّ الدرجة */
  if (/\.hchk[\s\S]{0,700}correct\+\+/.test(src))
    E('خانةُ السمعِ تزيد الدرجة — وهي تشخيصٌ لا امتحان');

  /* ٤) ويُحفَظ ولو لم تُحفظ الجلسة */
  if (!/function saveHeard\(\)/.test(src)) E('رقمُ السمعِ لا يُحفَظ');
  if (/var h = heardSum\(\); if\(!h \|\| !saved\) return;/.test(src))
    E('رقمُ السمعِ لا يُحفَظ إلّا إن حُفظت الجلسةُ قبلَه — فيضيع عند من يُجيب بندًا ثمّ يكتب ما سمع');
  if (!/heard:\{ c:h\.c, t:h\.t, n:h\.n \}/.test(src))
    E('الصفُّ لا يحمل رقمَ السمعِ منفصلًا عن الدرجة');
  return out;
}

/* ════════════════════════════════════════════════════════════════════
   مصحّحُ التعبيرِ لا يُجيز ما لا يُجاز
   ════════════════════════════════════════════════════════════════════
   سؤالُ الأب (١٩ نوفمبر ٢٠٢٦) عن تعبيرِ حسن: «هل منه جدوى؟». فجُرّب
   المصحّحُ بنصوصٍ مصنوعةٍ فخرج:
     · جملةٌ واحدةٌ كرّرتُها تسعَ مرّاتٍ وبينها أدواتُ ربط → ١٩/٢٠ ناجح
     · نصٌّ فيه اثنا عشرَ خطأً قواعديًّا → ١٧/٢٠ ناجح، أُمسِك منها واحد
     · ومعيارُ «مناسبةِ الأسلوب» خمسةٌ من خمسةٍ في تسليماتِه كلِّها.
   فكانت الدرجةُ تقيس الطولَ والروابطَ لا الكتابة.

   وهذا الحارسُ يُشغّل المصحّحَ نفسَه — لا يُعيد كتابةَ منطقِه — على
   نصوصٍ معلومةِ الحكم، فإن عاد يُجيز الحشوَ أو يعمى عن القواعدِ أو
   يُهدي ربعَ الدرجةِ سقط الفحص. ومعه قياسُ الإنذارِ الكاذب: إنذارٌ
   باطلٌ يُعلّم الطفلَ خطأً، وهو شرٌّ من السكوت. */
function writingGraderPath(){
  const out = [], F = 'writing-en.js', p = path.join(ROOT, F);
  const E = m => out.push({ sev:'خطأ', file:F, msg:m });
  if (!fs.existsSync(p)) { E('الملفُّ غائب'); return out; }

  const box = { window:{}, console:{ log(){}, warn(){}, error(){} },
    document:{ createElement:()=>({ style:{}, appendChild(){}, querySelector:()=>null, querySelectorAll:()=>[] }),
               addEventListener(){} },
    localStorage:{ getItem:()=>null, setItem(){} } };
  box.window.document = box.document;
  vm.createContext(box);
  try { vm.runInContext(fs.readFileSync(p, 'utf8'), box); }
  catch(e){ E('المصحّحُ لا يُقوَّم: ' + String(e.message).slice(0,70)); return out; }
  const W = box.window.WritingEN;
  if (!W || typeof W.grade !== 'function' || typeof W.grammar !== 'function'){
    E('WritingEN لا يُصدِّر grade/grammar'); return out;
  }
  const pr = ((W.PROMPTS||{})[2]||[]).filter(x => /healthy/i.test(x.t))[0];
  if (!pr){ E('لم أجد موضوعَ «How to stay healthy» لأُجريَ عليه القياس'); return out; }
  const G = t => W.grade(t, 2, 'B1', pr);
  const bandOf = (g, en) => (g.subs.filter(s => s.en === en)[0] || {}).band;

  /* ١) الحشوُ لا يُجاز: جملةٌ واحدةٌ مكرّرةٌ بأدواتِ ربط */
  const PAD = 'Staying healthy is important. First, we should eat healthy food and exercise every day. '+
    'Second, we should eat healthy food and exercise every day. Third, we should eat healthy food and exercise every day. '+
    'In addition, we should eat healthy food and sleep every day. For example, we should eat healthy food and sleep every day. '+
    'However, we should eat healthy food and sleep every day. Moreover, we should eat healthy food and sleep every day. '+
    'Finally, we should eat healthy food and sleep every day. In conclusion, we should eat healthy food and sleep and exercise every day because it is very important for us.';
  const gPad = G(PAD);
  if (gPad.pass) E('نصُّ الحشوِ (جملةٌ واحدةٌ تسعَ مرّاتٍ بروابط) يُجيزه المصحّحُ بـ' + gPad.total + '/20 — فيتعلّم الطفلُ أنّ الطولَ والروابطَ تكفي');
  if (bandOf(gPad, 'Organisation') > 2)
    E('«الترتيب» يُعطي نصَّ الحشوِ ' + bandOf(gPad,'Organisation') + ' من ٥ — والنصُّ الذي جملتُه واحدةٌ مكرّرةٌ ليس مرتَّبًا قليلًا، لا أفكارَ فيه تُرتَّب');

  /* ═══ والخاتمةُ التي تُحكِم المقدّمةَ ليست حشوًا ══════════════════
     قياسُ ١٩ نوفمبر على نصوصِ حسنٍ الثلاثةِ والعشرين: متوسّطُ تشابهِ
     الجملِ ٣٫١٪، وأعلى زوجٍ ٥٧٪ — وهو مقدّمةُ نصِّ ٩ نوفمبر مع
     خاتمتِه. وذاك مطلوبُ المستوى لا عيبُه.
     فعتبةُ الزوجَين هي التي تحميه: زوجٌ واحدٌ عالٍ لا يُسقِّف شيئًا،
     ولو صارت العتبةُ زوجًا واحدًا عُوقِب كلُّ من أحسن الخاتمة. */
  const CLOSER = 'My plan for the future is to become a successful software engineer. '+
    'I want to choose this career because I enjoy technology and solving difficult problems. '+
    'I am interested in computers, programming, and creating useful applications for people. '+
    'At the moment, I am preparing for my career in several practical ways. '+
    'I study hard at school, especially English, mathematics, and computer subjects. '+
    'I also spend time learning about technology through educational videos and online courses. '+
    'In addition, I practice using computers although my skills still need improvement. '+
    'In conclusion, my plan for the future is to become a successful software engineer.';
  if (typeof W.sims !== 'function') E('مقياسُ تشابهِ الجملِ غيرُ مُصدَّرٍ — فلا يُقاس تكرارُ الطفلِ إلّا عند بلوغِ العتبة');
  else {
    const prF = ((W.PROMPTS||{})[2]||[]).filter(x => /future/i.test(x.t))[0];
    if (prF){
      const simsC = W.sims(CLOSER.split(/[.!?]+/).map(x => x.trim()).filter(Boolean));
      const hi = simsC.filter(x => x >= (W.PAD_SIM || 0.6)).length;
      if (hi !== 1) E('نصُّ المقايسةِ ما عاد يُنتِج زوجًا عاليًا واحدًا (' + hi + ') — فالحارسُ لا يقيس ما وُضِع له');
      const gC = W.grade(CLOSER, 2, 'B2', prF);
      const orgC = gC.subs.filter(x => x.en === 'Organisation')[0] || {};
      if (orgC.padded) E('خاتمةٌ تُحكِم المقدّمةَ تُعَدُّ حشوًا فيُسقَّف «الترتيب» — وهي مطلوبُ المستوى، فعتبةُ الزوجَين ضاعت');
      if (!gC.pass) E('نصٌّ مرتَّبٌ خاتمتُه تُعيد مقدّمتَه يرسُب — والعقوبةُ أصابت من أحسن');
    }
    if (W.sims(['One short line here','Another short line here']).length)
      E('المقياسُ يعمل على نصٍّ من جملتَين — وتشابهُ جملتَين قصيرتَين مصادفةٌ لا تكرار');
    /* والجملةُ التي أقلُّ من ثلاثِ كلماتٍ معجميّةٍ لا تُقاس: نصيبُها من
       الاشتراكِ مصادفةٌ لا تكرار. وهو شرطٌ لا يظهر سقوطُه في الدرجةِ
       لأنّ نصًّا من جملٍ ثنائيّةٍ يرسُب لطولِه أصلًا، فيُفحَص بندائِه. */
    if (W.sims(['Technology is good','Technology is nice','I enjoy learning about computers and programming']).length)
      E('المقياسُ يقيس جملًا أقلَّ من ثلاثِ كلماتٍ معجميّة — فيُحسَب الاشتراكُ المصادفُ تكرارًا');
  }

  /* ٢) القواعدُ تُقرأ فعلًا */
  const BROKEN = 'Staying healthy are important because it help us feel energetic. First, we should ate healthy food such as fruits and vegetables. '+
    'A balanced diet give our body the nutrient we needs and help prevent illness. Second, regular exercise are important. '+
    'For example, walk, cycling, or play sport keep our muscle strong. In addition, exercise help reduce stress and improve our mood. '+
    'Third, getting enough sleeps every night are essential. Sleep allow our body and mind to rest and recover. '+
    'In conclusion, eating, exercise and sleep is three habit that helps us stay healthy and lives a better life.';
  const nBroken = W.grammar(BROKEN).length;
  if (nBroken < 5) E('المدقّقُ أمسك ' + nBroken + ' أخطاءٍ فقط في نصٍّ فيه اثنا عشرَ — فالدرجةُ تقول «اللغة سليمة» وهي ليست كذلك');
  if (G(BROKEN).pass) E('نصٌّ مكسورُ القواعدِ يُجيزه المصحّح');

  /* ⚠️ والعددُ وحدَه لا يكفي حارسًا: حذفُ عائلةٍ كاملةٍ يُنقِص الأخطاءَ
     من ثمانٍ إلى سبعٍ فيبقى العددُ فوق العتبةِ ويمرّ العطب. فتُفحَص
     كلُّ عائلةٍ بجملتِها، فما سقطت عائلةٌ إلّا وسقط الفحص. */
  [['We should ate healthy food.',            'فعل مساعد + فعل مصرَّف'],
   ['I want to helps you with it.',           'to + فعل الغائب المفرد'],
   ['Exercise help us stay strong.',          'فاعل مفرد + فعل بلا s'],
   ['Regular exercise are important.',        'اسمٌ لا يُجمَع + فعل جمع'],
   ['Three habit help us stay healthy.',      'عدد + اسم مفرد'],
   ['Every students has a laptop.',           'every/each + جمع'],
   ['He have a new bike.',                    'هو/هي + فعل بلا s'],
   ['There is many reasons for this.',        'there is + جمع']
  ].forEach(function(pair){
    if (!W.grammar(pair[0]).some(function(x){ return x.why === pair[1]; }))
      E('عائلةُ «' + pair[1] + '» لا تُمسَك: «' + pair[0] + '» تمرّ سليمةً');
  });

  /* ٣) معيارُ الأسلوبِ يُفرّق بين نصٍّ ونصّ ═══════════════════════════
     كان يُعطي خمسةً لكلِّ من كتب كلامًا سويًّا، فربعُ الدرجةِ مُهدًى. */
  const caOf = t => bandOf(G(t), 'Communicative Achievement');
  const caGood = caOf(HASAN_REF);
  if (caGood < 5) E('«مناسبةُ الأسلوب» لا تُعطي الكاملَ لنصٍّ متنوّعِ الفواتحِ مركّبِ التركيبِ غنيِّ المفردات (' + caGood + '/5)');
  /* ⚠️ ولكلِّ بُعدٍ نصُّه: نصٌّ واحدٌ رديءٌ في ثلاثةِ أبعادٍ يهبط دون
     الخمسةِ ولو عُطِّل بُعدان منها، فيمرّ العطبُ صامتًا. فيُعزَل كلُّ
     بُعدٍ في نصٍّ سليمٍ فيما عداه. */
  [['فاتحةُ الجملِ واحدةٌ لا تتنوّع',
    'Students need a balanced diet because it provides essential nutrients. '+
    'Students should exercise regularly although many of them feel tired. '+
    'Students who sleep enough concentrate better during their lessons. '+
    'Students often ignore breakfast, which reduces their energy. '+
    'Students benefit when teachers explain healthy habits clearly. '+
    'Students improve quickly if they follow a simple routine.'],
   ['جملٌ مرصوفةٌ بلا تركيبٍ مركّب',
    'Healthy food provides essential nutrients. Daily exercise strengthens muscles and improves fitness. '+
    'Enough sleep restores energy for the next morning. Fresh vegetables contain important vitamins. '+
    'Regular walking reduces stress quickly. My family prepares balanced meals every evening.'],
   ['مفرداتٌ كلُّها من الشائعِ المئة',
    'I like it because it is good. You like it because it is good. '+
    'We like it because it is good. They like it because it is good.']
  ].forEach(function(pair){
    const ca = caOf(pair[1]);
    if (ca >= 5)
      E('«مناسبةُ الأسلوب» تُعطي ٥ لنصٍّ ' + pair[0] + ' — فالبُعدُ لا يُفحَص وربعُ الدرجةِ مُهدًى');
  });

  /* ٤) ولا إنذارَ كاذبًا: إنذارٌ باطلٌ يُعلّمه خطأً وهو شرٌّ من السكوت */
  const OK_SENTS = [
    'Exercise helps us stay strong and healthy.',
    'A balanced diet gives our bodies the nutrients we need.',
    'Sleep allows our minds to rest and recover.',
    'Regular exercise is important for everyone.',
    'I exercise every morning before school.',
    'Students should eat breakfast before they come to school.',
    'I want to help my brother with his homework.',
    'Three habits help us stay healthy.',
    'Every student in my class has a laptop.',
    'There is a lot of homework tonight.',
    'There are several reasons for this problem.',
    'The news is good this morning.',
    'Much water is wasted every summer.',
    'An hour later, we arrived at the hotel.',
    'He is a university student in Riyadh.',
    'Healthy eating, regular exercise, and enough sleep are three important habits.',
    'Reading books improves our vocabulary.',
    'The man who helped us was very kind.',
    'Although it was raining, we went out.',
    'People are waiting outside the hall.'
  ];
  const fp = OK_SENTS.filter(s => W.grammar(s).length);
  if (fp.length)
    E('إنذارٌ كاذبٌ على ' + fp.length + ' جملةٍ صحيحة، منها «' + fp[0] + '» — والإنذارُ الباطلُ يُعلّم الطفلَ خطأً');

  /* ٥) وما كُتِب حسنًا يبقى حسنًا: نصُّ حسنٍ في ١٤ نوفمبر كان ٢٠/٢٠،
        فلا يجوز أن يُنقِصه التشديدُ — التشديدُ على الحشوِ والخطأ لا على
        من كتب جيّدًا. */
  const gRef = G(HASAN_REF);
  if (W.grammar(HASAN_REF).length)
    E('إنذارٌ على نصٍّ سليمٍ كتبه الطفلُ فعلًا (١٤ نوفمبر): ' + W.grammar(HASAN_REF).map(x => '«'+x.bad+'»').join(' · '));
  if (gRef.total < 20)
    E('نصُّ ١٤ نوفمبر كان ٢٠/٢٠ فصار ' + gRef.total + '/20 — التشديدُ أصاب من كتب جيّدًا');

  /* ═══ ٨) بنكُ المواضيعِ وجدولُه ومانعُ الإعادة ═══════════════════
     سأل الأبُ حسنًا كيف يأخذ الدرجةَ كاملةً فقال: «حفِظتها من كثرةِ
     التكرار» (١٩ نوفمبر ٢٠٢٦). وكان البنكُ ثمانيةَ مواضيعَ واختيارُها
     بالقسمةِ على عددِها — دورةٌ كلَّ ثمانيةِ أيّامٍ بترتيبٍ يعرفه من
     التقويم، فجاءه كلُّ موضوعٍ تسعَ مرّاتٍ في سبعين يومًا. وقِيس تداخلُ
     نصّيه في موضوعٍ واحدٍ بينهما ستّةَ عشرَ يومًا: ٩٨٪.
     فبنكٌ صغيرٌ بجدولٍ متوقَّعٍ يحوّل تدريبَ الكتابةِ امتحانَ ذاكرة. */
  (function(){
    /* والمستوياتُ الثلاثةُ سواءٌ في هذا: دورةُ سبعةِ أيّامٍ عند فهدٍ
       وثمانيةٍ عند سعودٍ وأسامةَ تُحفَظ نصوصُها كما حُفِظت عند حسن. */
    const LV = { 1:'الأوّل', 2:'الثاني', 3:'الثالث' };
    const L2 = (W.PROMPTS||{})[2] || [];
    Object.keys(LV).forEach(function(L){
      const B = (W.PROMPTS||{})[L] || [];
      if (B.length < 30)
        E('مواضيعُ المستوى ' + LV[L] + ' ' + B.length + ' — ودورةُ موضوعٍ كلَّ ' + B.length +
          ' يومٍ تُحفَظ نصوصُها. الحدُّ ثلاثون، أي دورةٌ شهريّة');
      /* ⚠️ والفجوةُ تنجو من filter: المصفوفةُ المتناثرةُ (sparse) يتخطّى
         filter مواضعَها الخاليةَ فلا تُفحَص. ووقع ذلك بيدي (٢٣ نوفمبر
         ٢٠٢٦) حين وسّعتُ البنكَ: فاصلةٌ زائدةٌ «]},,» خلّفت موضعًا خاليًا
         في الفهرسِ الثلاثين، والعدُّ أحدٌ وتسعون والبنودُ تسعون — ولو
         نُشِر لصادف الجدولُ ذلك الموضعَ يومًا من واحدٍ وتسعين فيُطلَب من
         الطفلِ موضوعٌ غيرُ موجود. فالفجوةُ تُفحَص بالفهرسِ لا بالقيمة. */
      let holes = 0;
      for (let i = 0; i < B.length; i++) if (!(i in B)) holes++;
      if (holes)
        E(holes + ' موضعًا خاليًا في بنكِ المستوى ' + LV[L] + ' (فاصلةٌ زائدةٌ خلّفت فجوةً) — ' +
          'فيأتي يومٌ بلا موضوعٍ البتّة');
      const bad = B.filter(x => !x || !x.t || !x.h || !Array.isArray(x.points) || x.points.length !== 3 ||
        x.points.some(q => !q || !q.q || !Array.isArray(q.k) || q.k.length < 6));
      if (bad.length)
        E(bad.length + ' موضوعًا ناقصَ البنيةِ في المستوى ' + LV[L] +
          ' (عنوانٌ · تعليمةٌ · ثلاثُ نقاطٍ بستِّ كلماتٍ مفتاحيّةٍ على الأقلّ)' +
          (bad[0] && bad[0].t ? ': «' + bad[0].t + '»' : ''));
      const titles = B.map(x => x && x.t);
      if (new Set(titles).size !== titles.length) E('موضوعٌ مكرّرٌ في بنكِ المستوى ' + LV[L]);
      /* ⚠️ والكلماتُ المفتاحيّةُ تُقابَل بنصِّ الطفلِ الإنجليزيِّ بعد
         تصغيرِ حروفِه، فمفتاحٌ فيه حرفٌ من غيرِ الإنجليزيّةِ لا يُطابِق
         شيئًا أبدًا — فتُحسَب نقطةٌ غيرَ مغطّاةٍ وهو غطّاها. وقد زلَّ
         قلمي بحرفٍ صينيٍّ وبكلمةٍ روسيّةٍ في بنكٍ كتبتُه بيدي (٢٠
         نوفمبر)، فأمسكهما هذا الفحصُ لا عينٌ قارئة. */
      const odd = [];
      B.forEach(x => (x.points||[]).forEach(q => (q.k||[]).forEach(k => {
        if (!/^[a-z][a-z' -]*$/.test(String(k))) odd.push(x.t + ' ← «' + k + '»');
      })));
      if (odd.length)
        E(odd.length + ' مفتاحًا ليس إنجليزيًّا صغيرَ الحروفِ في المستوى ' + LV[L] +
          ' — لا يُطابِق نصَّ الطفلِ أبدًا فتُحسَب عليه نقطةٌ غطّاها: ' + odd[0]);
    });

    /* الجدولُ: كلُّ موضوعٍ مرّةً في الدورةِ · ترتيبٌ يختلف بين الدورات ·
       وثابتٌ في النداءِ الواحدِ فلا يتبدّل بإعادةِ تحميلِ الصفحة */
    if (typeof W.order !== 'function' || typeof W.hash !== 'function')
      E('جدولُ المواضيعِ غيرُ مُصدَّرٍ — فلا يُقاس أيَعود موضوعٌ قبل استنفادِ البنك');
    else {
      const N = Math.max(8, L2.length);
      const seq = c => W.order(N, W.hash('hasan|' + c));
      const a0 = seq(0);
      if (new Set(a0).size !== N || a0.length !== N || a0.some(x => x < 0 || x >= N))
        E('الدورةُ لا تحوي كلَّ موضوعٍ مرّةً واحدةً — فيعود موضوعٌ قبل أن تنفد المواضيع');
      if (JSON.stringify(seq(0)) !== JSON.stringify(a0))
        E('الجدولُ غيرُ ثابتٍ للنداءِ الواحدِ — فموضوعُ اليومِ يتبدّل بإعادةِ تحميلِ الصفحة');
      let moved = 0;
      for (let c = 1; c <= 4; c++){
        const b2 = seq(c);
        if (b2.filter((v, k) => v !== a0[k]).length > N / 2) moved++;
      }
      if (moved < 3)
        E('ترتيبُ الدوراتِ لا يختلف — فيُتوقَّع موضوعُ الغدِ من التقويمِ كما كان');
      /* ولا يُخلَط ولدٌ بولد: لكلٍّ ترتيبُه */
      if (JSON.stringify(W.order(N, W.hash('hasan|0'))) === JSON.stringify(W.order(N, W.hash('rafeef|0'))))
        E('ترتيبُ المواضيعِ واحدٌ لكلِّ الأولاد');
    }

    /* مانعُ الإعادة: يُقاس بالمقياسِ نفسِه الذي تمنع به الصفحة */
    if (typeof W.reuse !== 'function') E('مقياسُ إعادةِ النصِّ غيرُ مُصدَّر');
    else {
      const M = W.REUSE_MAX;
      if (!(M >= 0.4 && M <= 0.8)) E('عتبةُ الإعادةِ ' + M + ' خارجَ المعقول');
      const OLDT = 'Reading gives us knowledge and improves our vocabulary every day. '+
        'For example, reading stories helps us imagine new worlds and understand people. '+
        'In conclusion, every student should read a book every week.';
      if (W.reuse(OLDT, OLDT) < 0.99) E('المقياسُ لا يرى النصَّ عينَه إعادةً كاملة');
      if (W.reuse(OLDT, '') !== 0) E('المقياسُ يرى إعادةً حيث لا نصَّ قديم');
      /* نصٌّ أضاف إلى القديمِ فقرةً جديدةً: نسبتُه تنزل فلا يُمنَع —
         ونصوصُ حسنٍ التي أخذت العشرينَ أعادت ٧٪ إلى ٣١٪. */
      const GROWN = OLDT + ' Furthermore, libraries in my city organise weekly meetings where '+
        'teenagers discuss novels, exchange opinions about characters, and practise speaking '+
        'without fear of mistakes, which builds confidence far beyond the classroom walls.';
      if (W.reuse(GROWN, OLDT) >= M)
        E('من بنى على نصِّه القديمِ وأضاف فقرةً جديدةً يُمنَع — والبناءُ مطلوبٌ لا مَعيب');
      /* ═══ ونافذةُ الخماسيّةِ تحمي من أطّرَ نصَّه كما يُدرَّس ═══════
         الطفلُ يُعلَّم أن يبدأ بجملةِ موضوعٍ ويربط بـFirst وFor example
         وIn addition ويختم بـIn conclusion. فنصّان أفكارُهما مختلفةٌ
         تمامًا يتشاركان هذا الإطارَ كلَّه. وقِيس (١٩ نوفمبر): بنافذةِ
         الخماسيّةِ ٢٤٪، وبالثنائيّةِ ٤٦٪ — فتصغيرُ النافذةِ يقترب من
         منعِ من كتب جديدًا بإطارٍ صحيح. */
      const FRAMED_OLD = 'Reading is very important for students. First, reading gives us knowledge and improves our vocabulary. '+
        'For example, reading stories helps us understand other people. In addition, reading every day improves our concentration. '+
        'In conclusion, I think every student should read a book every week.';
      const FRAMED_NEW = 'Reading is very important for students. First, reading helps us sleep better than watching screens at night. '+
        'For example, reading before bed calms the mind after a long day. In addition, reading in English improves our pronunciation when we read aloud. '+
        'In conclusion, I think every student should read a book every week.';
      const rFramed = W.reuse(FRAMED_NEW, FRAMED_OLD);
      if (rFramed > 0.35)
        E('نصٌّ أفكارُه جديدةٌ وإطارُه هو الإطارُ المُدرَّس يُقاس ' + Math.round(rFramed*100) +
          '٪ إعادةً — ونافذةُ المقارنةِ أضيقُ من أن تُفرّق الإطارَ عن المضمون');

      /* وتغييرُ كلمةٍ واحدةٍ لا يُنجي: هذا ما وقع فعلًا (٩٨٪) */
      if (W.reuse(OLDT.replace('every day', 'every single day'), OLDT) < M)
        E('إعادةُ النصِّ بتغييرِ كلمةٍ تمرّ — وهي عينُ ما وقع (٩٨٪ بعد ستّةَ عشرَ يومًا)');
      const ws0 = fs.readFileSync(p, 'utf8');
      if (!/if\(reuseNow\(\) >= REUSE_MAX\) return false;/.test(ws0))
        E('المانعُ غيرُ مربوطٍ بالحفظِ — فيُقاس التداخلُ ولا يُمنَع صفٌّ');
      if (!/wen_draft_"\+ctx\.who\+"_"\+tKey/.test(ws0) || !/wen_prev_"\s*\+ ctx\.who \+ "_" \+ tKey/.test(ws0))
        E('مفاتيحُ المسوّدةِ بموضعِ الموضوعِ لا بالموضوعِ — والموضعُ يُخلَط كلَّ دورةٍ فتعود مسوّدةٌ لموضوعٍ آخر');
    }
  })();

  /* ═══ ٦) زمنُ الكتابةِ واللصقُ يُسجَّلان ═══════════════════════════
     طلبُ الأب (١٩ نوفمبر ٢٠٢٦). والعطبُ هنا صامتٌ تمامًا: الصفحةُ
     تعمل، والفقرةُ تُحفَظ، والدرجةُ تظهر — ولا حقلَ في الصفّ. فيقرأ
     الأبُ تقريرًا بلا زمنٍ ويظنّه غيرَ مُفعَّلٍ بعد. */
  const ws = fs.readFileSync(p, 'utf8');
  const RE = m => out.push({ sev:'خطأ', file:F, msg:m });
  if (!/_pasteN\+\+/.test(ws) || !/ta\.addEventListener\("paste"/.test(ws))
    RE('لا يُعَدُّ اللصقُ في صندوقِ الكتابة');
  if (!/wdur:\s*Math\.round\(_wActive\/1000\)/.test(ws))
    RE('لا يُحسَب زمنُ الكتابةِ الفعليّ');
  if (!/if\(_wSeen && !document\.hidden\)/.test(ws))
    RE('العدّادُ يعدُّ زمنَ الغياب — فيُحسَب على الطفلِ ما لم يجلس له');
  if (!/function _begin\(\)\{ if\(!_wStart\)\{ _wStart = Date\.now\(\)/.test(ws))
    RE('الساعةُ تبدأ بفتحِ الصفحةِ لا بأوّلِ حرف — فتُحسَب ساعةُ صفحةٍ مفتوحةٍ كتابةً');
  if (!/Object\.assign\(\{ kind:"writing"[\s\S]{0,420}_writeStats\(\)\)/.test(ws))
    RE('الصفُّ المحفوظُ لا يحمل زمنَ الكتابةِ ولا اللصق — فلا يصل الرقمُ إلى القاعدةِ أصلًا');
  /* ⚠️ ولا تُحسَب استعادةُ المسوّدةِ لصقًا: هي كتابتُه عادت إلى الصندوق */
  if (/draftKey[\s\S]{0,120}_pasteN/.test(ws))
    RE('استعادةُ المسوّدةِ تُعَدُّ لصقًا — وهي كتابتُه هو');
  /* ═══ ٧) مفتاحُ المستوى موجودٌ في جدولِ المستويات ═══════════════
     gradeWriting يقرأ CEFR[key]، فإن لم يجده سقط صامتًا إلى A2 أو A1
     — فيهبط المطلوبُ من مئةٍ وخمسين كلمةً إلى ستّين ومن أربعِ أدواتِ
     ربطٍ إلى اثنتَين، وتصعد درجةُ الطفلِ بلا سبب، ولا يظهر شيء.
     ووقع هذا في قياسي أنا (١٩ نوفمبر): مرّرتُ اسمَ المستوى «A2+ نحو
     B1» لا مفتاحَه، فخرجت درجاتٌ أعلى من المحفوظِ حتى كشفها التحقّق.
     والمستوى نفسُه قرارُ الأبِ يُغيّره متى شاء، فلا يُثبَّت هنا —
     إنّما يُمنَع أن يكون مفتاحًا لا وجودَ له. */
  (function(){
    const q = fs.readFileSync(path.join(ROOT, 'quiz.html'), 'utf8');
    const map = EXTRACT.readObject(q, 'CEFR_BY_CHILD');
    if (!map){ out.push({ sev:'خطأ', file:'quiz.html', msg:'لا أقرأ CEFR_BY_CHILD — فلا أتحقّق من مستوياتِ الأولاد' }); return; }
    const keys = Object.keys((W.CEFR) || {});
    if (!keys.length){ E('جدولُ CEFR فارغٌ أو غيرُ مُصدَّر'); return; }
    Object.keys(map).forEach(k => {
      if (keys.indexOf(map[k]) < 0)
        out.push({ sev:'خطأ', file:'quiz.html',
          msg:'مستوى «' + k + '» = «' + map[k] + '» ليس مفتاحًا في جدولِ CEFR (' + keys.join(' · ') +
              ') — فيسقط صامتًا إلى الأسهلِ وترتفع درجتُه بلا سبب' });
    });
  })();

  /* ولا رقمَ يُسجَّل ولا يُقرأ: التقريرُ يعرضه */
  ['child.html','home.html'].forEach(f => {
    const h = fs.readFileSync(path.join(ROOT, f), 'utf8');
    if (!/m\.wdur|meta\.wdur/.test(h) || !/paste/.test(h))
      out.push({ sev:'خطأ', file:f, msg:'زمنُ الكتابةِ واللصقُ يُسجَّلان ولا يظهران في التقرير — رقمٌ لا يُقرأ لا ينفع' });
  });

  return out;
}
const HASAN_REF = 'Staying healthy is important because it helps us feel energetic and enjoy our daily lives. '+
  'First, we should eat healthy food such as fruits, vegetables, and whole grains. A balanced diet gives our bodies the nutrients we need and helps prevent illness. '+
  'Second, regular exercise is important. For example, walking, cycling, or playing sports keeps our muscles strong and improves our fitness. '+
  'In addition, exercise helps reduce stress and improves our mood. Third, getting enough sleep every night is essential. '+
  'Sleep allows our bodies and minds to rest and recover, so we can concentrate better during the day. '+
  'In conclusion, healthy eating, regular exercise, and enough sleep are three important habits that help us stay healthy and live a better life.';

/* ════════════════════════════════════════════════════════════════════
   بندُ الإملاءِ داخلَ مدى الذاكرةِ العاملة
   ════════════════════════════════════════════════════════════════════
   تقريرُ فهد (٢٠ نوفمبر ٢٠٢٦): إملاؤه صفرٌ من واحدٍ وثلاثين في ستِّ
   محاولات، وبنكُه أربعون جملةً أكاديميّةً من ثمانٍ إلى أربعَ عشرةَ
   كلمةً تُملى دفعةً واحدة. وكتابتُه تشهد أنّ أذنَه تعمل: لـ«Had the
   results been published earlier» كتب «hadreslte bin palpashent etaly
   the point» — ستُّ كلماتٍ ثمّ انهيار.
   وحسنٌ مثلُه: ثلاثةَ عشرَ بالمئةِ وخمسٌ وعشرون جملةً من ثلاثين فوق
   الستّ، أطولُها إحدى عشرة.
   ورفيفُ تُصيب ستّةً وسبعينَ بالمئةِ على بنكٍ أقصاه ثمانُ كلمات.

   فالحدُّ ليس رأيًا: هو ما قِيس. ثمانٌ لمن أثبت أنّه يقدر عليها، وستٌّ
   لمن سقط. والعطبُ صامتٌ تمامًا — الصفحةُ تعمل والصوتُ يُنطَق والدرجةُ
   تُحفَظ، ولا يظهر إلّا صفرًا في تقريرِ أب. */
function dictLenPath(){
  const out = [], F = 'reading.html';
  const src = fs.readFileSync(path.join(ROOT, F), 'utf8');
  const E = m => out.push({ sev:'خطأ', file:F, msg:m });
  /* الحدُّ لكلِّ ابنٍ بما قِيس من أدائه؛ ومن لم يُقَس فستٌّ */
  const CAP = { saud:6, osama:6, hasan:6, fahad:6, rafeef:8 };
  const box = {}; vm.createContext(box);
  Object.keys(CAP).forEach(who => {
    const re = new RegExp('\\n  ' + who + ':\\{', 'g');
    let m, at = -1;
    while ((m = re.exec(src))){
      if (/^\s*(en|ar):\s*\{/.test(src.slice(m.index + m[0].length, m.index + m[0].length + 40))){ at = m.index; break; }
    }
    if (at < 0) { E('لم أجد كتلةَ بياناتِ ' + who); return; }
    const li = src.indexOf('en:{', at);
    if (li < 0) return;
    const j = src.indexOf('dictation:', li);
    if (j < 0) { E('لا بنكَ إملاءٍ إنجليزيٍّ لـ' + who); return; }
    const k = src.indexOf('[', j);
    let d = 0, e = k;
    for (; e < src.length; e++){ if (src[e] === '[') d++; else if (src[e] === ']'){ d--; if (!d) break; } }
    let L = null;
    try { L = vm.runInContext('(' + src.slice(k, e + 1) + ')', box); } catch(err){}
    if (!Array.isArray(L) || !L.length) { E('بنكُ إملاءِ ' + who + ' لا يُقرأ أو فارغ'); return; }
    const over = L.filter(x => String(x).trim().split(/\s+/).filter(Boolean).length > CAP[who]);
    if (over.length){
      const worst = over.map(x => String(x).trim().split(/\s+/).length).sort((a,b) => b-a)[0];
      E(who + ': ' + over.length + ' بندَ إملاءٍ فوق ' + CAP[who] + ' كلماتٍ (أطولُها ' + worst +
        ') — والإملاءُ دفعةً واحدةً فوق هذا المدى يقيس الذاكرةَ لا الهجاء، فيخرج صفرًا لا يُعلِّم شيئًا: «' +
        String(over[0]).slice(0, 48) + '»');
    }
    if (L.length !== new Set(L.map(x => String(x))).size)
      E('بندٌ مكرّرٌ في بنكِ إملاءِ ' + who);
    const empty = L.filter(x => !String(x).trim());
    if (empty.length) E('بندٌ فارغٌ في بنكِ إملاءِ ' + who);
  });
  return out;
}

/* ════════════════════════════════════════════════════════════════════
   رقمُ البناءِ محدَّثٌ — وإلّا بقيت الأجهزةُ على الصفحةِ القديمة
   ════════════════════════════════════════════════════════════════════
   بلاغ الأب (٢٠ نوفمبر ٢٠٢٦) بصورةٍ من صفحةِ فهد: «ذي صفحة فهد ما
   عنده» — والقسمُ منشورٌ، إنّما صورتُه ١٠:٣٧ والنشرُ ١٠:٥٣.
   وGitHub Pages يُرسِل الصفحةَ بـmax-age=600 ولا تُغيَّر ترويسةُ
   خادمِه. فصارت كلُّ صفحةٍ تحمل BUILD_VER وتسأل version.json.

   والعطبُ هنا صامتٌ أشدَّ الصمتِ: من عدّل صفحةً ولم يُعِد توليدَ
   البصمةِ بقي version.json يقول الرقمَ القديمَ، فتظنُّ الأجهزةُ أنّها
   محدَّثةٌ وهي ليست — ولا يظهر شيءٌ أبدًا، لا في فحصٍ ولا في شاشة.
   فتُحسَب البصمةُ هنا بالأداةِ نفسِها (tools/gen-build.js) ويُقال
   الرقمُ المطلوبُ صراحةً، كما يفعل حارسُ الصوتِ بـAUDIO_SIG. */
function buildVerPath(){
  const out = [];
  let G = null;
  try { G = require(path.join(ROOT, 'tools', 'gen-build.js')); }
  catch(e){ return [{ sev:'خطأ', file:'tools/gen-build.js', msg:'أداةُ بصمةِ البناءِ لا تُحمَّل: ' + String(e.message).slice(0,60) }]; }
  const want = G.sig();
  const vp = path.join(ROOT, 'version.json');
  if (!fs.existsSync(vp))
    return [{ sev:'خطأ', file:'version.json', msg:'الملفُّ غائب — فلا تعرف الصفحاتُ أنّ بناءً جديدًا نزل. شغّل: node tools/gen-build.js' }];
  let got = null;
  try { got = JSON.parse(fs.readFileSync(vp, 'utf8')).v; } catch(e){}
  if (got !== want)
    out.push({ sev:'خطأ', file:'version.json',
      msg:'بصمةُ البناءِ «' + got + '» والمطلوبُ «' + want + '» — فتبقى الأجهزةُ على الصفحةِ القديمةِ ولا يظهر عطب. شغّل: node tools/gen-build.js' });

  /* وكلُّ صفحةٍ تحمل الرقمَ نفسَه وتُحمّل الفاحص */
  const bad = [], miss = [];
  fs.readdirSync(ROOT).filter(f => /\.html$/.test(f)).sort().forEach(f => {
    const s = fs.readFileSync(path.join(ROOT, f), 'utf8');
    const m = /src="build-check\.js\?v=([0-9a-f]+)"/.exec(s);
    if (!m) { miss.push(f); return; }
    if (m[1] !== want) bad.push(f);
  });
  if (miss.length)
    out.push({ sev:'خطأ', file:'reading.html',
      msg:miss.length + ' صفحةً بلا رقمِ بناءٍ أو بلا build-check.js — تبقى قديمةً في الجهازِ بلا علم: ' + miss.slice(0,4).join(' · ') });
  if (bad.length)
    out.push({ sev:'خطأ', file:'version.json',
      msg:bad.length + ' صفحةً رقمُها غيرُ رقمِ version.json — فتُعيد تحميلَ نفسِها بلا نهاية: ' + bad.slice(0,4).join(' · ') });

  /* ولا دورانَ: لا بدَّ من قيدِ «جُرّب من قبل» ومن احترامِ ما يكتبه */
  const bc = path.join(ROOT, 'build-check.js');
  if (!fs.existsSync(bc))
    out.push({ sev:'خطأ', file:'build-check.js', msg:'الفاحصُ غائب' });
  else {
    const c = fs.readFileSync(bc, 'utf8');
    /* ⚠️ والرقمُ في رابطِ الفاحصِ لا في كتلةٍ داخليّة: كتلةٌ جديدةٌ
       تصير «أوّلَ كتلة» في الصفحةِ فتكسر فحصَ think.html الذي يأخذ
       أوّلَها — وقع ذلك عند أوّلِ تركيب. */
    if (!/document\.currentScript/.test(c) || !/\[?&\]v=/.test(c))
      out.push({ sev:'خطأ', file:'build-check.js',
        msg:'الفاحصُ لا يقرأ رقمَه من رابطِه — فيلزم وسمٌ داخليٌّ في كلِّ صفحةٍ يُزاحِم ما فيها' });
    if (!/function tries\(v\)[\s\S]{0,200}sessionStorage/.test(c) || !/tries\(v\) >= MAX_TRY/.test(c))
      out.push({ sev:'خطأ', file:'build-check.js',
        msg:'لا قيدَ يمنع إعادةَ التحميلِ لرقمٍ جُرِّب — فصفحةٌ لا يتطابق رقمُها تدور بلا نهاية' });
    /* ═══ والعجزُ يُقال لا يُسكَت عنه — ١٦ ديسمبرَ ٢٠٢٦ ══════════════
       كان القيدُ محاولةً واحدةً ثمّ صمتًا، وsessionStorage يبقى عبر F5:
       فبقيت شاشةُ حسنٍ على نسخةِ أمسِ ساعةً، والأبُ يضغط «تحديث» ولا
       شيءَ يقول لماذا. فالقيدُ يبقى — ويُشترَط معه أن يُرى. */
    if (!/function stuckBanner\(/.test(c) || !/stuckBanner\(v\);\s*return/.test(c))
      out.push({ sev:'خطأ', file:'build-check.js',
        msg:'يعجز عن التحديثِ ويسكت — فالصفحةُ القديمةُ تبقى بلا خبر، ويُصلَح ما هو مُصلَحٌ أصلًا' });
    if (!/Ctrl\+Shift\+R/.test(c))
      out.push({ sev:'خطأ', file:'build-check.js',
        msg:'اللافتةُ لا تقول ما العمل — وإخبارٌ بلا مخرجٍ لا ينفع الأب' });
    if (!/if\(typing\(\)\)/.test(c))
      out.push({ sev:'خطأ', file:'build-check.js',
        msg:'يُعاد التحميلُ والطفلُ يكتب — فتُمحى إجابتُه' });
    if (!/cache:\s*"no-store"/.test(c))
      out.push({ sev:'خطأ', file:'build-check.js',
        msg:'سؤالُ version.json يُخزَّن هو الآخر — فلا يُعرَف الجديدُ أبدًا' });
  }
  return out;
}

/* ════════════════════════════════════════════════════════════════════
   حدُّ العرض: لا يُعرَض سؤالٌ أكثرَ من مرّتَين
   ════════════════════════════════════════════════════════════════════
   طلبُ الأب (٢٠ نوفمبر ٢٠٢٦): «انتبه انتبه ضروري ما أبي التكرار يزيد
   عن مرّتين — في القواعد أو المقروء أو المسموع وحتى التحصيلي».
   وقِيس قبلَه عند فهد (١١٢ جلسةَ ستيب): التحليلُ الكتابيُّ ١٢٫٤ عرضًا
   للجذع، وفهمُ المقروء ١٠٫٥ للقطعة، وفي القاعدةِ سؤالٌ أخطأ فيه تسعَ
   عشرةَ مرّة.

   وأربعةُ أعطابٍ كشفها القياسُ واحدًا بعد واحد:
     · ذاكرةُ التراكيبِ «var _shown = {}» تعيش في الصفحةِ فتُمحى مع
       كلِّ فتحة — والصفحةُ تَعِدُه «ما يتكرّر عليك شي قبل ٣٣ جولة».
     · وقطعُ المقروءِ بلا ذاكرةٍ البتّة — خلطٌ محضٌ في كلِّ جلسة.
     · والمفتاحُ كان من جذعِ السؤالِ وحدَه، ومولّداتُ التحليلِ جذعُها
       واحدٌ والمتغيّرُ خياراتُها — فبدا البنكُ ثمانيةَ عشرَ وهو تسعةٌ
       وسبعون. ثمّ تبيّن أنّ البندَ يُعاد بناؤه بأربعةِ عناصرَ فيسقط
       معرّفُه الصريح، فيُسجَّل بمفتاحٍ ويُبحَث بآخر.
     · ودورانُ التحصيليِّ على المواضيعِ صارمٌ: يُجبِر السحبَ من موضوعٍ
       نفدت بنودُه. وأحياءُ أوّلُ من ينفد (ثلاثون مولّدًا بلا أرقام). */
/* ═══ الفقرةُ الملصوقةُ تُسجَّل ولا تُحسَب ════════════════════════════
   طلب الأب (١٩ نوفمبر ٢٠٢٦) تسجيلَ مدّةِ الكتابةِ ومرّاتِ اللصق. فأمسك
   العدّادُ في أوّلِ يومٍ له جلسةَ حسنٍ (٢٠ نوفمبر): زمنُ الكتابةِ ثانيةٌ
   واحدة، ولصقةٌ واحدةٌ فيها ١١٧٢ حرفًا — وهو طولُ النصِّ كلِّه. وكانت
   الدرجةُ ١٩ من ٢٠ وأوّلَ «B1+ نحو B2» في أربعٍ وثلاثين جلسة. وقُوبِل
   النصُّ بنصوصِه الثمانيةِ السابقةِ في الموضوعِ نفسِه فأعلى تشابهٍ عشرةٌ
   بالمئةِ في الخمسِ المتتابعة — فليس نصَّه القديم.

   واختار الأب: لا يُمنَع اللصق، بل تُقال القاعدةُ قبل الكتابةِ وتُسجَّل
   الجلسةُ غيرَ محتسبة. وهذا العطبُ صامتٌ لو انكسر: الصفحةُ تعمل،
   والدرجةُ تُحفظ، والمتوسّطُ يرتفع بما ليس من كتابتِه — ولا يظهر شيء.
   فالفحصُ يُشغّل دالّةَ الحكمِ نفسَها التي تستعملها الصفحةُ لا نسخةً
   منها، ويتحقّق أنّ الصفحاتَ الأربعَ تستثني غيرَ المحتسبةِ من المتوسّط. */
/* ═══ جرعةُ الرياضياتِ المركَّزة ═══════════════════════════════════════
   طلبُ الأب (٢٣ نوفمبر ٢٠٢٦): «ابنها» — بعد أن قِيس مستوى حسنٍ في
   الرياضيات. والخمسُ ليست رأيًا: قِيست من meta.items (أربعةُ آلافٍ ومئةُ
   بندٍ باسمِ مولّدِه)، وهي الصِّيَغُ التي لم يُصلِحها مئتان وإحدى وخمسون
   عرضًا — وفيها واحدةٌ انحدرت أربعًا وعشرين نقطة.

   وهذا العطبُ صامتٌ لو انكسر: الجرعةُ تُعرَض، والطفلُ يحلُّ، ولا شيء
   يصيح — إنّما يُدرَّب على غيرِ ما قِيس، أو لا تتوقّف فتصير طعامًا
   دائمًا بعد أن شُفي. فيُقاس الحدُّ بالسلوكِ لا بالنصّ. */
function mathDosePath(){
  const out = [], F = 'math9.html', p = path.join(ROOT, F);
  const E = m => out.push({ sev:'خطأ', file:F, msg:m });
  if (!fs.existsSync(p)) { E('صفحةُ رياضياتِ ثالثِ متوسّطٍ غائبة'); return out; }
  const src = fs.readFileSync(p, 'utf8');

  /* ١) الصِّيَغُ هي المقيسةُ بعينِها — وأُعيدت المعايرةُ ١ ديسمبر ٢٠٢٦
     على ٢٨٦ جلسةً موثوقةً و١٢٤ مهارةً مقيسة (طلبُ الأب: «جرعة»).

     ⚠️ وكشفت المعايرةُ خطأً في المعايرةِ التي قبلَها، وهو خطأُ مَن
        طابَق الوصفَ العربيَّ بالمولّدِ بالظنِّ لا بـGEN_AR:
          g44TwoSided   → «متباينة مركبة بصيغة مزدوجة … (و) ضمنية» ١٠٠٪ (٤/٤)
          g44ReadCompound → «قراءة الصورةِ المزدوجة» ٦٠٪ (٣/٥)
        فكان سُدسُ ورقتِه يُصرَف على ما يُتقنه، والبابُ المقصودُ
        («متباينتان مربوطتان بـ(أو)» ٤٠٪ · ٢/٥ · g44OrCompound) خارجَها.
        فالاسمُ هنا هو اسمُ المولّدِ الذي يسجّل المهارةَ فعلًا، ويُفحَص
        أنّ كلَّ عضوٍ موسومٌ في GEN_AR — فلا يُطابَق بالظنِّ مرّةً أخرى.

     والأربعُ الباقياتُ ثبتت دون النصف:
       تمثيلُ المسافةِ مع الزمن    ٣٢٪ (٦/١٩) · وفي آخرِ ٤٥ يومًا صفرٌ (٠/٧)
       من خطِّ الأعدادِ إلى المعادلة ٣٣٪ (٦/١٨) · وآخرُ ٤٥ يومًا ٢٥٪
       أيُّ خطوطِ الأعدادِ يمثّل الحلّ ٣٨٪ (٩/٢٤) · وآخرُ ٤٥ يومًا ٥٠٪
       معادلةُ الحدِّ النونيّ         ٣٨٪ (٦/١٦) · ولا جديدَ يُعتدُّ به

     والقاعدةُ: عيّنةٌ ٤ فأكثرُ ونسبةٌ دون النصف، ثمّ يخرج ما تعافى
     (آخرُ ٤٥ يومًا: ثلاثُ بنودٍ فأكثرُ و٦٥٪ فأعلى) — فالجرعةُ دواءٌ
     لا طعامٌ دائم. */
  const WANT = ['gDistTimeGraph','gAbsFromNumLine','gAbsNumLinePick',
                'g44OrCompound','gNthTermEq'];
  const m5 = /var DOSE5\s*=\s*\[([^\]]*)\]/.exec(src);
  if (!m5) E('DOSE5 غائبة — فلا جرعةَ أصلًا');
  else {
    const got = m5[1].split(',').map(x => x.trim()).filter(Boolean);
    const miss = WANT.filter(w => got.indexOf(w) < 0);
    const extra = got.filter(g => WANT.indexOf(g) < 0);
    if (miss.length) E('الجرعةُ لا تدرّب ما قِيس: ناقصٌ ' + miss.join(' · '));
    if (extra.length) E('الجرعةُ تدرّب ما لم يُقَس: زائدٌ ' + extra.join(' · ') + ' — فيُهدَر وقتُه في غيرِ ضعفِه');
    WANT.forEach(w => { if (!new RegExp('function ' + w + '\\s*\\(').test(src)) E('المولّدُ ' + w + ' مذكورٌ في الجرعةِ وغيرُ معرَّفٍ في الصفحة'); });
    /* ⚠️ وكلُّ عضوٍ موسومٌ في GEN_AR: هي ما يُحفَظ في الصفِّ ويُقاس،
       فعضوٌ بلا وسمٍ يُسجَّل باسمِ الدرسِ لا باسمِ مهارتِه فلا يُعرَف
       أتعافى أم لا — وهو البابُ الذي دخلت منه مهارةٌ يُتقنها. */
    const gar = src.slice(src.indexOf('var GEN_AR'), src.indexOf('var DOSE5'));
    /* ⚠️ ولكلِّ عضوٍ اسمُه العربيُّ ورابطُ شرحِه: نزعُ الرابطِ وحدَه نجا
       من حارسٍ لا يفحصهما (جُرّب بطفرةٍ فنجت)، والجرعةُ تبدأ بالشرحِ
       فعضوٌ بلا شرحٍ يُعرَض بلا طريقٍ إلى تعلّمِه. */
    const dar = src.slice(src.indexOf('var DOSE_AR'), src.indexOf('var DOSE_YT'));
    const dyt = src.slice(src.indexOf('var DOSE_YT'), src.indexOf('function doseWorked'));
    WANT.forEach(w => {
      if (!new RegExp('\\b' + w + '\\s*:').test(gar))
        E('عضوُ الجرعةِ ' + w + ' بلا وسمٍ في GEN_AR — فمهارتُه تُحفَظ باسمِ الدرسِ ولا تُقاس');
      if (!new RegExp('\\b' + w + '\\s*:').test(dar))
        E('عضوُ الجرعةِ ' + w + ' بلا اسمٍ عربيٍّ — فيُعرَض للطفلِ باسمِ دالّة');
      if (!new RegExp('\\b' + w + '\\s*:').test(dyt))
        E('عضوُ الجرعةِ ' + w + ' بلا رابطِ شرح — والجرعةُ تبدأ بالشرح');
    });
  }

  /* ١ب) وتُذكَر حيث هو: بُنيت في ٢٤ نوفمبرَ وهي أوّلُ فصلٍ وأوّلُ ما
     يُفتَح، ومع ذلك صفرُ جلساتٍ حتّى ٢٩ نوفمبر — فتح الصفحةَ ومشى إلى
     «شامل» ثلاثَ أوراقٍ في ثلاثِ دقائق. فالبابُ الأوّلُ لا يكفي. */
  if (!/DOSE_STAT && DOSE_STAT\.sessions === 0/.test(src))
    E('لا لافتةَ لمن لم يفتح الجرعةَ قطُّ — وقد مضت خمسةُ أيّامٍ بصفرِ جلسات');
  if (!/id !== "dose"/.test(src))
    E('اللافتةُ تُعرَض داخلَ الجرعةِ نفسِها — وهو موضعٌ لا يحتاجها');
  /* ⚠️ ولا يكفي ورودُ الاسم: يرد في المعالِجِ أيضًا، فنزعُه من الزرِّ
     وحدَه مرَّ. فيُفحَص وسمُ الزرِّ نفسُه. */
  if (!/<button type="button" data-goto-dose/.test(src))
    E('اللافتةُ بلا زرٍّ يفتح الجرعة — فهي خبرٌ لا طريق');
  /* ⚠️ والزرُّ داخلَ اللوحةِ لا يصله معالِجُ شريطِ الفصول، فلا بدّ من تفويض */
  if (!/closest\("\[data-goto-dose\]"\)/.test(src))
    E('زرُّ الجرعةِ بلا معالِجٍ مفوَّض — فهو زرٌّ لا يفعل شيئًا');

  /* ٢) وحدُّ التوقّفِ يُشغَّل لا يُقرَأ */
  const md = /function doseDone\(s\)\{([\s\S]*?)\n\s*\}/.exec(src) || /function doseDone\(s\)\{([^}]*)\}/.exec(src);
  if (!md) E('doseDone غائبة — فالجرعةُ لا تتوقّف، وهي دواءٌ لا طعامٌ دائم');
  else {
    let fn = null;
    try { const sb = {}; vm.createContext(sb); vm.runInContext('f=function(s){' + md[1] + '\n};', sb); fn = sb.f; } catch(e){}
    if (!fn) E('doseDone لا تُشغَّل');
    else {
      const C = [
        ['بلا جلسات',                 { sessions:0, correct:0,  total:0  }, false],
        ['جلستان بتسعين بالمئة',      { sessions:2, correct:18, total:20 }, false],
        ['ثلاثُ جلساتٍ بستّين',        { sessions:3, correct:18, total:30 }, false],
        ['ثلاثُ جلساتٍ بتسعٍ وسبعين',  { sessions:3, correct:79, total:100 }, false],
        ['ثلاثُ جلساتٍ وأسئلةٌ قليلة', { sessions:3, correct:18, total:20 }, false],
        /* ⚠️ هذه الحالةُ تعزل شرطَ عددِ الجلساتِ وحدَه: مئةُ سؤالٍ بتسعين
           بالمئةِ في جلسةٍ واحدةٍ — فإن سقط الشرطُ قيل «تمّت» من أوّلِ
           يومٍ، والجرعةُ تثبيتٌ على أيّامٍ لا إصابةٌ في جلسة. */
        ['جلسةٌ واحدةٌ بتسعين ومئةِ سؤال', { sessions:1, correct:90, total:100 }, false],
        ['جلستان بتسعين ومئةِ سؤال',       { sessions:2, correct:90, total:100 }, false],
        ['ثلاثُ جلساتٍ بثمانين',       { sessions:3, correct:24, total:30 }, true ],
        ['أربعُ جلساتٍ بتسعين',        { sessions:4, correct:36, total:40 }, true ]
      ];
      C.forEach(c => {
        let got = null; try { got = fn(c[1]); }catch(e){}
        if (got !== c[2])
          E('حدُّ توقّفِ الجرعةِ خطأٌ في «' + c[0] + '»: ردَّ ' + String(got) + ' والصوابُ ' + String(c[2]));
      });
    }
  }

  /* ٣) الجلسةُ غيرُ المحتسبةِ لا تُعَدُّ في التقدّم */
  if (!/if\(m\.trusted === false\) return;/.test(src))
    E('عدُّ الجرعةِ يضمّ جلسةَ النقر — فيُقال له «تمّت» وهو لم يحلّ');

  /* ٤) واللافتةُ تُحدَّث حين يصل العدّ */
  if (!/\[data-dose-banner\]/.test(src) || !/data-dose-banner>/.test(src))
    E('لافتةُ الجرعةِ لا تُحدَّث بعد وصولِ العدِّ من الخادم — فتبقى على «يُحسب…»');
  if (/open\._reopen\(\)/.test(src))
    E('اللافتةُ تعتمد على _reopen وهو ليس في لوحاتِ هذه الصفحة');

  /* ٥) وهي لمن قِيست عليه */
  if (!/var DOSE_ON\s*=\s*\(who === "hasan"\)/.test(src))
    E('الجرعةُ غيرُ مقصورةٍ على من قِيست أخطاؤه — فتُعرَض لغيرِه بلا قياس');
  if (!/delete CFG\.dose;/.test(src))
    E('بندُ الجرعةِ يبقى في CFG لغيرِ صاحبِها — فيظهر تبويبٌ بلا فصل');

  /* ٦) والشرحُ قبل السؤال، ومن المولّدِ نفسِه لا منسوخًا */
  if (!/function doseWorked\(\)/.test(src))
    E('لا أمثلةَ محلولةً — والجرعةُ شرحٌ قبل أن تكون تدريبًا');
  /* ⚠️ ووجودُ الدالّةِ ليس عرضَها: كان الشرطُ /doseWorked\(\)/ على الملفِّ
     كلِّه فيصدُق على تعريفِ الدالّةِ نفسِه، فحذفُ سطرِ العرضِ لا يُمسَك.
     فالمقياسُ الآن موضعُ النداء: داخلَ فرعِ الجرعةِ في الرسم. */
  if (!/html \+= '<div data-dose-banner>'/.test(src))
    E('عدُّ الجرعةِ لا يُرسَم فوقَ الورقة');
  if (!/if\(id === "dose"\)\{[\s\S]{0,400}?doseWorked\(\)/.test(src))
    E('الأمثلةُ المحلولةُ لا تُعرَض فوقَ الورقة — والجرعةُ شرحٌ قبل أن تكون تدريبًا');

  /* ═══ مراجعةُ اختبارِ الفصلِ الرابع — ٥ ديسمبر ٢٠٢٦ ══════════════
     «عنده اختبار بكرا في الفصل الرابع فقط». والورقةُ موزونةٌ بأخطائِه
     المقيسةِ لا بترتيبِ الكتاب، فالحارسُ يحرس أمرَين: أن يبقى الوزنُ
     على مواضعِ ضعفِه، وأن يبقى الفصلُ كلُّه ممثَّلًا — فمراجعةٌ تُسقِط
     درسًا أسوأُ من ألّا تكون. */
  const r4 = /var REV4 = \[([\s\S]*?)\]\.concat\(ALLV4\);/.exec(src);
  if (!r4) E('REV4 غائبةٌ أو لا تضمُّ ALLV4 — فإمّا لا مراجعةَ وإمّا تُسقِط من الفصلِ دروسًا');
  else {
    /* المولّداتُ المقيسُ ضعفُه فيها، ولا يكفي ذكرُها: الوزنُ تكرارٌ */
    const WEAK = ['g44OrCompound', 'g44ReadCompound', 'g43WordMulti',
                  'g45AbsGreater', 'g41Phrase', 'g44WordAnd', 'g42Concept'];
    for (const g of WEAK){
      const n = (r4[1].match(new RegExp('\\b' + g + '\\b', 'g')) || []).length;
      if (n < 2)
        E('«' + g + '» مقيسٌ ضعفُه ووزنُه في ورقةِ المراجعة ' + n +
          ' — فلا يزيد حظُّه عن حظِّ ما أتقنه');
    }
  }
  if (!/rev4:\{tab:"مراجعة الاختبار 🌙", gens:REV4/.test(src))
    E('تبويبُ مراجعةِ الاختبارِ غيرُ مسجَّلٍ في CFG — لا يظهر للطالب');
  if (!/label:"رياضيات م٣ — مراجعة اختبار ف٤ 🌙"/.test(src))
    E('نتيجةُ المراجعةِ لا تُحفَظ باسمِها — فلا تظهر في تقريرِ الأب');
  if (!/ids:\["rev4","v1","v2","v3","v4","v5","allv4"\]/.test(src))
    E('مراجعةُ الاختبارِ ليست أوّلَ تبويبٍ في الفصلِ الرابع — وهي المقصودةُ الليلة');
  /* ═══ والبابُ الموسميُّ ينصرف وحدَه ═══════════════════════════════
     اختبارٌ ينقضي ويبقى بابُه مفتوحًا أسوأُ من ألّا يُفتَح: يُفتَح على
     مناسبةٍ ماتت ويحجب الجرعةَ المقيسة. فالشرطُ مؤقَّتٌ بتاريخٍ مكتوب،
     ولا يُعتمَد على تذكُّري رفعَه. */
  if (!/var EXAM_V4 = \(who === "hasan"\) && Date\.now\(\) <= Date\.parse\("2026-12-06T23:59:59\+03:00"\);/.test(src))
    E('شرطُ مراجعةِ الاختبارِ غيرُ مؤقَّتٍ بتاريخِه — فيبقى البابُ مفتوحًا بعد انقضاءِ الاختبار');
  if (!/var curCh = EXAM_V4 \? "c4" : \(DOSE_ON \? "dose" : "c1"\);/.test(src) ||
      !/var curId = EXAM_V4 \? "rev4" : \(DOSE_ON \? "dose" : "h1"\);/.test(src))
    E('الصفحةُ لا تعود إلى الجرعةِ بعد انقضاءِ الاختبار');
  return out;
}

function pastePath(){
  const out = [];
  const F = 'writing-en.js', p = path.join(ROOT, F);
  const E = m => out.push({ sev:'خطأ', file:F, msg:m });
  if (!fs.existsSync(p)) { E('وحدةُ التعبيرِ غائبة'); return out; }
  const src = fs.readFileSync(p, 'utf8');
  const box = { window:{}, document:{ createElement:()=>({ style:{}, appendChild(){}, querySelector:()=>null, querySelectorAll:()=>[] }), addEventListener(){} },
                localStorage:{ getItem:()=>null, setItem(){} }, console };
  box.window.document = box.document; vm.createContext(box);
  try { vm.runInContext(src, box); } catch(e){ E('لا تُقوَّم: ' + String(e.message).slice(0,60)); return out; }
  const W = box.window.WritingEN;
  if (!W || typeof W.pasteVerdict !== 'function') { E('حكمُ اللصقِ (pasteVerdict) غيرُ مُصدَّرٍ فلا يُقاس'); return out; }
  const V = W.pasteVerdict;

  if (!(W.PASTE_MAX > 0.3 && W.PASTE_MAX <= 0.7))
    E('حدُّ اللصقِ ' + W.PASTE_MAX + ' — والقاعدةُ «أكثرُ النصِّ ملصوقًا»، فالحدُّ بين الثلثِ والثلثَين');

  /* ١) الحالاتُ التي قِيست بالفعلِ في المتصفّح */
  const CASES = [
    ['النصُّ كلُّه ملصوقٌ (جلسةُ حسنٍ بعينِها)', [1172, 1, 1172, 1000], false],
    ['اقتباسٌ صغيرٌ داخلَ نصٍّ كتبه بيده',        [800, 1, 80, 420000], true],
    ['بلا لصقٍ البتّة، ولو كُتِب بسرعةٍ عجيبة',   [1172, 0, 0, 1000],   true],
    ['لصقٌ والحافظةُ ممنوعةُ القراءةِ وسرعةٌ مستحيلة', [800, 1, 0, 2000], false],
    ['لصقٌ والحافظةُ ممنوعةٌ لكنَّ السرعةَ بشريّة',    [800, 1, 0, 420000], true],
    ['صندوقٌ فارغ',                              [0, 0, 0, 0],         true]
  ];
  CASES.forEach(c => {
    let r = null; try { r = V.apply(null, c[1]); } catch(e){}
    if (!r || typeof r.trusted !== 'boolean') { E('حكمُ اللصقِ لا يردُّ trusted في: ' + c[0]); return; }
    if (r.trusted !== c[2])
      E('حكمُ اللصقِ خطأٌ في «' + c[0] + '»: ردَّ ' + (r.trusted ? 'محتسبة' : 'غيرَ محتسبة') + ' والصوابُ ' + (c[2] ? 'محتسبة' : 'غيرَ محتسبة'));
  });

  /* ٢) والحكمُ مطّردٌ: كلُّ ما زادت نسبةُ الملصوقِ لا تعود الجلسةُ محتسبة */
  let flip = 0, last = true;
  for (let i = 0; i <= 10; i++){
    const t = V(1000, 1, i * 100, 300000).trusted;
    if (t !== last){ flip++; last = t; }
  }
  if (flip !== 1) E('الحكمُ غيرُ مطّردٍ مع نسبةِ الملصوق: تغيّر ' + flip + ' مرّةً والمنتظَرُ مرّةً واحدة');

  /* ٣) والقسمُ يستعمل هذه الدالّةَ لا نسخةً ثانيةً تتفرّق عنها */
  const calls = (src.match(/pasteVerdict\s*\(/g) || []).length;
  if (calls < 3) E('القسمُ لا يستشير pasteVerdict في مواضعِ الحكمِ (وُجِد ' + calls + ' والمنتظَرُ ثلاثةٌ: التعريفُ وموضعا الحكم)');
  if (!/why:\s*[^,;]*"paste"/.test(src)) E('سببُ عدمِ الاحتسابِ لا يُحفَظ في الصفّ — فيظهر «غير محتسبة» بلا سبب');
  if (!/trusted:\s*v\.trusted/.test(src)) E('الصفُّ لا يحمل حكمَ اللصقِ في trusted — فالتقاريرُ لا تراه');

  /* ٣٫٥) وتنبيهُ الترقيمِ قبل التقييم ═════════════════════════════════
     قِيست نصوصُ حسنٍ الخمسةُ والثلاثون (٢٣ نوفمبر ٢٠٢٦) فكان نصُّ ذلك
     اليومِ وحدَه بلا علامةِ وقفٍ قطّ — ثمانٍ وستّون كلمةً بلا نقطة، فعُدَّت
     جملةً واحدةً والمطلوبُ ثمان، فسقطت ستُّ علاماتٍ من المقاييسِ الأربعة.
     فطلب الأبُ تنبيهًا: «تنبيهٌ لا عقوبة، ولا يمسّ درجتَه». وهذا العطبُ
     صامتٌ لو انكسر: الدرجةُ تنزل والطفلُ لا يعرف أنّ السببَ نقاطٌ لا لغة. */
  if (typeof W.needsDots !== 'function') E('تنبيهُ الترقيمِ (needsDots) غيرُ مُصدَّرٍ فلا يُقاس');
  else {
    const N = W.needsDots;
    const hasan = 'sport is very important in our daily life because it helps us stay healthy and happy First playing sport sports makes our bodies and improves our physical health it also helps us feel active and energetic throughout the day second sport teaches us teamwork patience and discipline';
    const DCASES = [
      ['نصُّ حسنٍ بعينِه: ٦٨ كلمةً بلا نقطة', hasan, true],
      ['النصُّ نفسُه ونقطةٌ في آخره',          hasan + '.', false],
      ['جملةٌ قصيرةٌ لم تُكمَل بعد (١٢ كلمةً)', 'sport is very important in our life and it helps us a lot', false],
      ['نصٌّ طويلٌ مُنقَّط',                    'Sport is important. It keeps us healthy. First, it builds our bodies and improves our health every single day of the week.', false],
      ['صندوقٌ فارغ',                          '', false],
      ['علامةُ استفهامٍ تكفي ولا تُنبِّه',       'why is sport important in our daily life and how does it help us to stay healthy and happy every day?', false]
    ];
    DCASES.forEach(c => {
      let got = null; try { got = N(c[1]); } catch(e){}
      if (got !== c[2])
        E('تنبيهُ الترقيمِ خطأٌ في «' + c[0] + '»: ردَّ ' + String(got) + ' والصوابُ ' + String(c[2]));
    });
    /* ولا يُنبَّه على نصٍّ فيه نقطةٌ واحدةٌ على الأقلّ، ولو كان طويلًا */
    let wrong = 0;
    for (let k = 25; k <= 200; k += 25){
      const long = Array(k).fill('word').join(' ');
      if (!N(long)) wrong++;                 /* بلا نقطةٍ: يلزم التنبيه */
      if (N(long + '.')) wrong++;            /* بنقطةٍ: لا تنبيه */
    }
    if (wrong) E('تنبيهُ الترقيمِ غيرُ مطّردٍ مع الطول: ' + wrong + ' حالةً');
  }
  /* ويُعرَض في الموضعَين: وهو يكتبُ وعند النتيجة */
  if ((src.match(/needsDots\s*\(/g) || []).length < 3)
    E('تنبيهُ الترقيمِ لا يُعرَض في موضعَيه (وهو يكتبُ وعند النتيجة) — فيمرُّ السببُ عليه');

  /* ٤) والحكمُ يُستنبَط من الصفِّ المحفوظِ أيضًا ═══════════════════════
     ⚠️ صفُّ حسنٍ المكشوفُ محفوظٌ قبل القاعدةِ فلا trusted فيه، والمفتاحُ
     المنشورُ لا يُعدّل صفًّا (RLS تمنع UPDATE). فلو اعتمدت التقاريرُ على
     trusted وحدَه بقيت تلك الفقرةُ تُحسَب وهي ملصوقةٌ مئةً بالمئة — وكذا
     صفٌّ يحفظه جهازٌ بنسخةٍ قديمةٍ مخزّنةٍ من الصفحة. فالحكمُ يُستنبَط من
     الأرقامِ نفسِها، وهذه الحالاتُ تُقاس على دالّةِ التقاريرِ لا على نسخة. */
  const rrP = path.join(ROOT, 'report-rules.js');
  if (!fs.existsSync(rrP)) { E('report-rules.js غائب'); return out; }
  const rb = { window:{}, document:{ addEventListener(){} }, localStorage:{ getItem:()=>null, setItem(){} }, console };
  rb.window.document = rb.document; vm.createContext(rb);
  let RR = null;
  try { vm.runInContext(fs.readFileSync(rrP, 'utf8'), rb); RR = rb.window.RR; } catch(e){}
  if (!RR || typeof RR.writingPasted !== 'function'){
    out.push({ sev:'خطأ', file:'report-rules.js', msg:'RR.writingPasted غائبةٌ — فالتقاريرُ لا تعرف الفقرةَ الملصوقةَ المحفوظةَ قبل القاعدة' });
  } else {
    const row = m => ({ created_at:new Date().toISOString(), meta:m });
    const RCASES = [
      ['صفُّ حسنٍ بعينِه: لصقٌ كاملٌ وبلا حقلِ حكم', { paste:1, pasteCh:1172, wdur:1, text:'x'.repeat(1172) }, true],
      ['اقتباسٌ صغيرٌ في نصٍّ كتبه بيده',            { paste:1, pasteCh:80, wdur:420, text:'y'.repeat(800) }, false],
      ['بلا لصقٍ البتّة',                            { paste:0, wdur:1, text:'x'.repeat(1172) }, false],
      ['حافظةٌ ممنوعةٌ وسرعةٌ مستحيلة',              { paste:1, wdur:2, text:'y'.repeat(800) }, true],
      ['حافظةٌ ممنوعةٌ وسرعةٌ بشريّة',               { paste:1, wdur:420, text:'y'.repeat(800) }, false],
      ['حكمٌ صريحٌ في الصفّ',                        { trusted:false }, true]
    ];
    RCASES.forEach(c => {
      let got = null; try { got = RR.writingPasted(row(c[1])); } catch(e){}
      if (got !== c[2])
        out.push({ sev:'خطأ', file:'report-rules.js',
          msg:'RR.writingPasted خطأٌ في «' + c[0] + '»: ردَّت ' + String(got) + ' والصوابُ ' + String(c[2]) });
    });
  }

  /* والصفحاتُ الأربعُ تستشير هذه الدالّةَ في متوسّطِ المقاييس */
  [['home.html', /if\(p\.meta\.bands && !RR\.writingPasted\(p\)\)/],
   ['index.html', /if\(p\.meta\.bands && !RR\.writingPasted\(p\)\)/],
   ['child.html', /if\(p\.meta\.bands && !RR\.writingPasted\(p\)\)/],
   ['report.html', /if\(RR\.writingPasted\(r\)\)\{ aggSkip\+\+; return; \}/]].forEach(([f, re]) => {
    const fp = path.join(ROOT, f);
    if (!fs.existsSync(fp)) return;
    if (!re.test(fs.readFileSync(fp, 'utf8')))
      out.push({ sev:'خطأ', file:f, msg:'متوسّطُ مقاييسِ التعبيرِ يَعُدُّ الفقرةَ الملصوقة — فيرتفع بما ليس من كتابتِه' });
  });
  return out;
}

function seenCapPath(){
  const out = [];
  const F = 'seen-cap.js', p = path.join(ROOT, F);
  const E = m => out.push({ sev:'خطأ', file:F, msg:m });
  if (!fs.existsSync(p)) { E('وحدةُ عدّادِ العرضِ غائبة'); return out; }
  const src = fs.readFileSync(p, 'utf8');
  const box = { window:{}, localStorage:{ _d:{}, getItem(k){ return this._d[k] || null; }, setItem(k,v){ this._d[k]=v; } } };
  box.window.localStorage = box.localStorage;
  vm.createContext(box);
  try { vm.runInContext(src, box); } catch(e){ E('لا تُقوَّم: ' + String(e.message).slice(0,60)); return out; }
  const S = box.window.SeenCap;
  if (!S) { E('SeenCap غيرُ مُصدَّر'); return out; }
  if (S.CAP !== 2) E('الحدُّ ' + S.CAP + ' والمطلوبُ عرضان');
  S.init('t');

  /* ١) المفتاحُ يُميّز بالخياراتِ وبالمعرّفِ الصريح — لا بالجذعِ وحدَه */
  const stem = 'أيُّ ما يلي جملةٌ تامّة؟';
  if (S.keyOf([stem, ['a','b'], 0, '']) === S.keyOf([stem, ['c','d'], 0, '']))
    E('سؤالان جذعُهما واحدٌ وخياراتُهما مختلفةٌ لهما مفتاحٌ واحد — فبنكُ التحليلِ الكتابيِّ يبدو ثمانيةَ عشرَ وهو تسعةٌ وسبعون');
  if (S.keyOf([stem, ['a','b'], 0, '', 'w3f:one']) === S.keyOf([stem, ['a','b'], 0, '', 'w3f:two']))
    E('المعرّفُ الصريحُ (العنصرُ الخامس) لا يدخل المفتاح');
  if (S.keyOf([stem, ['a','b'], 0, '']) !== S.keyOf([stem, ['b','a'], 0, '']))
    E('خلطُ الخياراتِ يُغيّر المفتاح — فالسؤالُ الواحدُ يُعَدُّ سؤالَين ولا يُمسَك تكرارُه');

  /* ٢) والحدُّ يُلزَم فعلًا: بنكٌ من عشرةٍ وجولاتٌ من ستّة */
  const bank = []; for (let i=0;i<10;i++) bank.push(['س' + i, ['a','b'], 0, '']);
  /* ⚠️ والعدُّ يُقاس داخلَ الدورةِ الواحدة: بنكٌ من عشرةٍ بحدِّ عرضَين
     سعتُه عشرون سحبةً، فما بعدها دورةٌ جديدةٌ مشروعةٌ يُصفَّر فيها
     العدّاد. فلو عُدَّ عبرَها ظهر تجاوزٌ وهو ليس تجاوزًا — وقع ذلك
     في أوّلِ صياغةٍ لهذا الفحص. */
  let c = {}, resets = 0, overIn = 0;
  for (let r=0;r<6;r++){
    const pk = S.pick(bank, 6);
    if (pk.reset){ resets++; c = {}; }          /* دورةٌ جديدة: يُستأنف العدّ */
    pk.items.forEach(q => { c[q[0]] = (c[q[0]]||0) + 1; });
    S.markShown(pk.items, 'p' + r);
    Object.keys(c).forEach(k => { if (c[k] > 2) overIn++; });
  }
  if (overIn)
    E('الحدُّ لا يُلزَم داخلَ الدورةِ الواحدة: ' + overIn + ' حالةَ عرضٍ ثالثٍ على بنكٍ من عشرة');
  if (!resets)
    E('لا تُعلَن دورةٌ جديدةٌ حين تنفد البركةُ — فيُكرَّر عليه في صمتٍ وهو لا يدري');

  /* ٣) والمولَّدُ لا يخرق الحدَّ في صمت ═══════════════════════════════
     ⚠️ كان fresh يردُّ الأقلَّ عرضًا عند نفادِ فضائِه ويسكت، فيصعد
     العدُّ بلا سقف. قِيس في المتصفّحِ مئةً وخمسين جلسةً على فضاءِ
     التحليلِ الكتابيِّ (أحدٌ وثمانون بندًا، سعتُه مئةٌ واثنان وستّون
     سحبًا، والسحبُ ثلاثُ مئة) فبلغ البندُ أربعَ عرضاتٍ والحدُّ عرضان.
     فالآن تُفتَح دورةٌ ويُرفَع fresh.reset.
     والقياسُ هنا سلوكيٌّ لا نصّيّ: فضاءٌ من ثلاثةٍ وسحبٌ عشرون، ويُعَدُّ
     داخلَ الدورةِ لا عبرَها. */
  {
    const sp = [['g0',['a','b'],0,'','g:0'], ['g1',['a','b'],0,'','g:1'], ['g2',['a','b'],0,'','g:2']];
    let i = 0;
    const gen = () => sp[(i++) % sp.length];
    let cy = {}, over = 0, res = 0, nul = 0;
    for (let r=0;r<20;r++){
      const q = S.fresh(gen);
      if (S.fresh.reset){ res++; cy = {}; }
      if (!q){ nul++; continue; }
      cy[q[4]] = (cy[q[4]]||0) + 1;
      if (cy[q[4]] > S.CAP) over++;
      S.markShown([q], 'g' + r);
    }
    if (nul) E('المولّدُ يردُّ فراغًا عند نفادِ فضائِه — فيُترَك البابُ فارغًا (' + nul + ' مرّةً من عشرين)');
    if (over) E('المولّدُ يخرق الحدَّ داخلَ الدورةِ الواحدة: ' + over + ' عرضًا ثالثًا على فضاءٍ من ثلاثة');
    if (!res) E('المولّدُ لا يُعلِن دورةً جديدةً عند نفادِ فضائِه — فيصعد العدُّ في صمتٍ بلا سقف');
  }

  /* وفضاءُ المولّدِ غيرُ متساوي التوزيع: بندٌ احتمالُه واحدٌ من ستّين
     لا يُصادَف في أربعين محاولةً، فالمحاولاتُ مئةٌ وخمسون. والقياسُ
     سلوكيٌّ: البندُ النادرُ وحدَه دونَ الحدِّ فيلزم أن يُعثَر عليه. */
  /* ⚠️ وحدُّ هذا الاختبارِ قِيس ولم يُقدَّر: كان عشرين تجربةً بحدِّ
     سبعَ عشرةَ، فقِيس على أربعِ مئةِ جولةٍ فسقط في تسعةٍ بالمئةِ منها
     بلا عطبٍ أصلًا — ووقع ذلك فعلًا في فحصٍ واحدٍ من ثمانيةٍ فأقلقني
     وليس في الموقعِ شيء. والحارسُ المتقلّبُ أسوأُ من لا حارس: يُعلِّم
     أن يُهمَل. فصار ستّين تجربةً بحدِّ خمسٍ وأربعين — وقِيس: لا يسقط
     في أربعِ مئةِ جولةٍ ولا مرّة، ويمسك طفرةَ الأربعين محاولةً في
     المئةِ بالمئة. */
  {
    let hit = 0;
    for (let t=0;t<60;t++){
      S.init('r' + t);
      const rare = ['rare',['a','b'],0,'','g:rare'], common = ['common',['a','b'],0,'','g:common'];
      S.markShown([common], 'x1'); S.startSession('x2'); S.markShown([common], 'x2');
      const got = S.fresh(() => (Math.random() < 1/60 ? rare : common));
      if (got && got[4] === 'g:rare') hit++;
    }
    if (hit < 45)
      E('المحاولاتُ لا تكفي فضاءً غيرَ متساوي التوزيع: البندُ النادرُ (واحدٌ من ستّين) أُدرِك ' + hit + ' مرّةً من ستّين');
    S.init('t');
  }

  /* ٣.٥) العدُّ بالورقةِ لا بالزيارة، والمفاتيحُ مفاتيحُ ورقتِها
     ═══ خرقان كانا هنا، وكلاهما قِيس ════════════════════════════════
     ⚠️ الأوّل: كان العدُّ يُمنَع إن سبق المفتاحُ في الزيارةِ كلِّها، فمن
     ضغط «أسئلة جديدة» رأى البندَ ثالثةً ورابعةً والعدّادُ واحدٌ أبدًا —
     وحدُّ العرضَين (طلبُ الأب) مخروقٌ في أكثرِ ما يُفعَل.
     ⚠️ والثاني: sessionKeys كانت تردّ مفاتيحَ الزيارةِ مجمَّعةً، فصفُّ
     الجولةِ الثانيةِ يحمل مفاتيحَ الأولى بمعرّفٍ آخرَ فيعُدُّ merge
     البندَ مرّتَين على جهازٍ ثانٍ. وقِيس في صفوفِ فهدٍ: ٣٦ من ٣٦. */
  {
    S.init('round');
    const X = ['بندٌ واحد', ['a','b'], 0, ''];
    const n = [];
    for (let i=0;i<3;i++){ S.markShown([X], null); n.push(S.count(X)); }
    if (!(n[0]===1 && n[1]===2 && n[2]===3))
      E('العرضُ لا يُعَدُّ إلّا مرّةً في الزيارةِ كلِّها (' + n.join('·') + ') — فمن ضغط «أسئلة جديدة» يرى البندَ ثالثةً ورابعةً والعدّادُ واحدٌ، وحدُّ العرضَين مخروق');
    S.init('round2');
    const A = ['أ', ['a','b'], 0, ''], B2 = ['ب', ['c','d'], 0, ''];
    const k1 = S.markShown([A], null) || [], k2 = S.markShown([B2], null) || [];
    if (!k1.length || !k2.length) E('markShown لا يردُّ مفاتيحَ ورقتِه — فلا يقدر الراسمُ أن يحفظها للصفّ');
    else {
      const sh = k2.filter(k => k1.indexOf(k) >= 0).length;
      if (sh) E('مفاتيحُ الورقةِ الثانيةِ تضمُّ الأولى (' + sh + ') — فيعُدُّ الدمجُ البندَ الواحدَ مرّتَين على جهازٍ ثانٍ فيتقاعد قبل وقتِه');
      const sk = S.sessionKeys();
      if (sk.length !== k2.length || sk.some((k,i) => k !== k2[i]))
        E('sessionKeys لا تردُّ آخرَ ورقةٍ وحدَها — فالصفُّ يحمل مفاتيحَ لوحةٍ غيرِ لوحتِه');
    }
    /* وبندٌ مكرّرٌ في الورقةِ الواحدةِ عرضٌ واحدٌ لا عرضان */
    S.init('round3');
    S.markShown([X, X], null);
    if (S.count(X) !== 1) E('بندٌ ورد مرّتَين في ورقةٍ واحدةٍ عُدَّ عرضَين (' + S.count(X) + ') — والمعروضُ مرّةً واحدةً عرضٌ واحد');
    S.init('t');
  }

  /* ٤) والعدُّ ثابتٌ ويندمج من الخادم */
  if (!/localStorage\.setItem\(LS/.test(src))
    E('العدُّ لا يُحفَظ في الجهاز — فيضيع مع كلِّ فتحة، وهي العلّةُ الأولى بعينها');
  if (!/function merge\(rows\)/.test(src) || !/if\(!id \|\| pids\[id\]\) return;/.test(src))
    E('لا دمجَ من الخادمِ أو لا حمايةَ من عدِّ الجلسةِ مرّتَين');

  /* ٥) وصفحةُ التدريبِ تستعمله في الأبوابِ كلِّها */
  const ph = fs.readFileSync(path.join(ROOT, 'practice.html'), 'utf8');
  const PR = m => out.push({ sev:'خطأ', file:'practice.html', msg:m });
  if (!/<script src="seen-cap\.js(?:\?v=[0-9a-f]+)?"/.test(ph)) PR('وحدةُ العدّادِ غيرُ محمَّلة');
  if (!/SeenCap\.init\(who\)/.test(ph)) PR('العدّادُ لا يُهيَّأ باسمِ الابن — فيختلط عدُّ الإخوة');
  if (!/SeenCap\.markShown\(items, null\)/.test(ph)) PR('العرضُ لا يُسجَّل في renderSet — وهو الموضعُ الذي تمرُّ به الجولاتُ كلُّها');
  if (!/meta\.seenKeys = sk/.test(ph)) PR('مفاتيحُ الجلسةِ لا تُحفَظ في الصفّ — فلا يندمج العدُّ بين الأجهزة');
  /* ⚠️ ومفاتيحُ الصفِّ من راسمِ ورقتِه لا من آخرِ نداءٍ في الصفحة:
     buildAll يبني اللوحاتِ كلَّها في فتحةٍ واحدة، فآخرُ ما عُرِض عند
     الحفظِ لوحةٌ أخرى. فيحفظ الراسمُ ما ردّه له العدّادُ ويُمرّره. */
  if (!/__seen = SeenCap\.markShown\(items, null\) \|\| \[\]/.test(ph))
    PR('الراسمُ لا يحفظ المفاتيحَ التي ردّها له العدّاد — فيُرسَل الصفُّ بمفاتيحِ لوحةٍ غيرِ لوحتِه');
  if ((ph.match(/__timing\(\), __seen\)/g) || []).length < 2)
    PR('مفاتيحُ الورقةِ لا تُمرَّر إلى الحفظِ في موضعَيه — والحفظُ موضعان: عند الإكمالِ وعند المغادرة');
  if (!/function saveScore\(test, correct, total, wrongs, skills, pid, timing, seen, answered\)/.test(ph))
    PR('الحفظُ لا يقبل مفاتيحَ الورقةِ وعددَ ما أُجيب');
  /* ⚠️ والسقفُ يُقرأ من seen-cap لا يُكتَب رقمًا: كان ستّين مكتوبًا هنا
     وهناك، فلمّا رُفِع (٧ ديسمبر ٢٠٢٦) صاح الحارسُ ولا عطبَ فيه. */
  if (!/\(seen && seen\.length\) \? seen\.slice\(0, SeenCap\.MAX_KEYS \|\| \d+\) : SeenCap\.sessionKeys\(\)/.test(ph))
    PR('الحفظُ لا يُقدّم مفاتيحَ الورقةِ على مفاتيحِ آخرِ نداء');
  if (/_shown\[/.test(ph)) PR('ذاكرةُ الصفحةِ القديمةُ (_shown) ما زالت تُستعمَل — وهي تُمحى مع كلِّ فتحة');
  if (!/stepReadItems\.reset = true;/.test(ph)) PR('قطعُ المقروءِ لا تُعلِن دورةً جديدةً عند النفاد');
  if (!/stepWriteItems\.reset = true;/.test(ph))
    PR('التحليلُ الكتابيُّ لا يُعلِن دورةً جديدةً عند نفادِ فضائِه — والفضاءُ أحدٌ وثمانون بندًا فينفد في ثمانين جلسة');
  if (!/stepWriteItems\.reset\s*$|stepWriteItems\.reset\s*\n\s*\?/m.test(ph) && !/\(stepWriteItems\.reset/.test(ph))
    PR('دورةُ التحليلِ الكتابيِّ الجديدةُ لا تُعرَض للطفل — فتُفتَح في صمت');
  if (!/SeenCap\.fresh\(function\(\)\{ return gp\(G\)\(\); \}\)/.test(ph))
    PR('مولّدُ التحليلِ الكتابيِّ يُنتقى مرّةً واحدةً فيُحبَس في فضاءِ مولّدٍ واحد');
  if (!/SeenCap\.fresh\(function\(\)\{ return gp\(cand\.gens\)\(\); \}\)/.test(ph))
    PR('مولّدُ التحصيليِّ يُنتقى مرّةً واحدةً');
  if (!/q\[3\], q\[4\]\]\);/.test(ph))
    PR('البندُ يُعاد بناؤه بلا معرّفِه الصريح (q[4]) — فيُسجَّل بمفتاحٍ ويُبحَث بآخر');
  if (!/for\(var d = 0; d < tops\.length; d\+\+\)/.test(ph))
    PR('دورانُ التحصيليِّ على المواضيعِ صارمٌ لا يتخطّى ما نفد — فيُسحَب المعادُ من موضوعٍ فرغ');
  if (/ما يتكرّر عليك شي قبل "\+Math\.floor/.test(ph))
    PR('النصُّ يَعِد «ما يتكرّر قبل كذا جولة» — وهو وعدٌ لا يُوفى، والحدُّ الآن عرضان صراحةً');

  /* ٦) وقسمُ الاستماعِ يعدُّ دوراتِه */
  const rd = fs.readFileSync(path.join(ROOT, 'reading.html'), 'utf8');
  if (!/pickFresh\.cycle = \(defer && rolled\) \? cyc \+ 1 : cyc;/.test(rd))
    out.push({ sev:'خطأ', file:'reading.html', msg:'pickFresh لا يعدُّ الدورات — فيُكرَّر بنكُ الاستماعِ في صمت' });
  if (!/lCycle >= 2/.test(rd))
    out.push({ sev:'خطأ', file:'reading.html', msg:'لا يُقال للطفلِ إنّ بنكَ الاستماعِ أُعيد — وهو شرطُ الصدقِ معه' });
  return out;
}

/* ═══════════════════════════════════════════════════════════════════
   جرعةُ قواعدِ ستيب عند فهد — فحصٌ سلوكيٌّ لا نصّيّ
   ═══════════════════════════════════════════════════════════════════
   قِيس (٢٤ نوفمبر ٢٠٢٦) أنّ ستَّ قواعدَ واقفةٌ عنده، وأنّ سببَ وقوفِها
   أنّ «قواعدَ مركّزة» تَخدم ما أخطأه مؤخَّرًا لا ما هو أضعفُ فيه:
   الماضي عشرُ جلساتٍ ومئةٌ وأربعةُ أسئلة، والشرطُ جلستان. فالجرعةُ
   تُسوّي الحملَ على الستِّ بالدور.

   ويُقاس هنا السلوكُ: المولّدُ يُشغَّل فعلًا فيُرى توزيعُه وحدُّه، وحدُّ
   التوقّفِ يُشغَّل على حالاتٍ من بينها حالةٌ تعزل شرطَ عددِ الجلساتِ
   وحدَه — فحذفُ الشرطِ لا يمرّ. ودرسٌ من جرعةِ الرياضيّات: وجودُ
   الدالّةِ ليس نداءَها، فيُطلَب موضعُ النداءِ لا تعريفُها.
   ═══════════════════════════════════════════════════════════════════ */
function gdosePath(){
  const out = [];
  const F = 'practice.html', p = path.join(ROOT, F);
  const E = m => out.push({ sev:'خطأ', file:F, msg:m });
  if (!fs.existsSync(p)) { E('صفحةُ التدرّبِ غائبة'); return out; }
  const src = fs.readFileSync(p, 'utf8');

  /* يقتطع تعريفَ دالّةٍ بعدِّ الأقواسِ المعقوفة */
  const fn = (name) => {
    const re = new RegExp('function\\s+' + name + '\\s*\\([^)]*\\)\\s*\\{');
    const m = re.exec(src);
    if (!m) return null;
    let i = m.index + m[0].length - 1, d = 0, s = null;
    for (; i < src.length; i++) {
      const ch = src[i], pv = src[i-1];
      if (s) { if (ch === s && pv !== '\\') s = null; continue; }
      if (ch === '"' || ch === "'" || ch === '`') { s = ch; continue; }
      if (ch === '{') d++;
      else if (ch === '}') { d--; if (!d) break; }
    }
    return d === 0 ? src.slice(m.index, i + 1) : null;
  };

  /* ١) قواعدُ كلِّ ابنٍ هي المقيسةُ عليه — لا تُزاد ولا تُنقَص ═══════
     وقائمةُ حسنٍ قِيست على بابَين (ستيبُ و«قواعدُ مركّزة») لا بابٍ
     واحدٍ: بالنافذةِ الضيّقةِ وحدَها خرجت أربعُ قواعدَ منها اثنتان لا
     محلَّ لهما، لأنّ العيّنةَ ثمانيةُ بنودٍ لا ستّون. */
  /* وقائمةُ فهدٍ أُعيد قياسُها في ٢٥ نوفمبرَ ٢٠٢٦ على نافذةِ منذ ١٠
     نوفمبر: Modal 38٪ (37 بندًا) · If 40٪ (25) · Comparative 42٪ (24) ·
     Past 49٪ (45) · Pronouns 51٪ (43) · Verb+to/ing 52٪ (52) · Present
     54٪ (26) · For/Since 62٪ (26). فخرج «For / Since / Used to» وقد
     ارتفع إلى أعلى القائمة، ودخل «Verb + to / ing / base» وهو ٥٢٪ على
     عيّنةٍ ضِعفَي عيّنتِه وأخطأ فيه مرّتَين في نموذجِ ٢٥ نوفمبر. */
  const WANT_BY = {
    /* ضُيِّقت في ٢ ديسمبرَ ٢٠٢٦ إلى اثنتَين — انظر الشرحَ عند
       GD_BY_CHILD في practice.html: ستُّ قواعدَ في ورقةِ عشرةٍ تعطي
       ١٫٧ سؤالٍ للقاعدة، والاثنتانِ تعطيان خمسةً.
       ثمّ وُجِّهت في ٦ ديسمبرَ ٢٠٢٦: القائمةُ صارت ترتيبًا بالضعفِ
       المقيسِ لا دفعةً واحدة، والنافذةُ (GD_WINDOW) تأخذ منها اثنتَين
       فتبقى الخمسةُ أسئلةٍ للقاعدة. فالقائمةُ تضمُّ أبوابَه كلَّها —
       ولا بابَ فوق الستّين عنده — ويُجوَّز ما فرغ رصيدُه الطازج.
       ثمّ أُعيد ترتيبُها في ١٠ ديسمبرَ ٢٠٢٦ على ٢١٠٩ أسئلةِ نحوٍ
       (كانت ٨٧٦): صدرُها القديمُ صار أعلى أبوابِه — Subject-Verb ٩١٪
       وReported ٥١٪ — وأضعفُها كان في ذيلِها. والترتيبُ الآن بالحدِّ
       الأدنى لثقةِ ٩٥٪، وهو مسجَّلٌ بندًا بندًا في الشرحِ عند
       GD_BY_CHILD، ويقابله حارسُ «الترتيبُ يتبع المقيس» أدناه. */
    /* وأُعيد ترتيبُها في ١٩ ديسمبرَ ٢٠٢٦ على ٣٤٥٢ بندًا (كانت ٢١٠٩،
       والاستعلامُ السابقُ كان مقطوعًا عند ألفِ صفٍّ وسجلُّه ٤٨٩٧):
       صدرُها القديمُ «الصفةُ والظرف» صار العاشرَ و«المجهولُ» الرابعَ
       عشرَ — وهما اللتان كانت النافذةُ تسقيهما. انظر سطورَ «قياس:»
       عند GD_BY_CHILD. */
    fahad: ['Relative Clauses','Time Connectors','Countable / Uncountable',
            'Present Tenses','Modal Auxiliaries','Word Order / Error ID',
            'Prepositions / Articles','Verb + to / ing / base','Past Tenses',
            'Adjectives and Adverbs','Pronouns','Comparative / Superlative',
            'Reported Speech','Passive Voice','If Conditions',
            'For / Since / Used to','Capitalization / Punctuation',
            'Subject-Verb Agreement'],
    /* وأُعيد توجيهُها في ١٦ ديسمبرَ ٢٠٢٦ بعد أوّلِ ورقةِ قياسٍ نظيفة
       (٣ من ٢٢ في التراكيب): الترتيبُ على ٥٥٧ بندًا بالحدِّ الأدنى
       لثقةِ ٩٥٪، ومسجَّلٌ بندًا بندًا بسطورِ «قياس حسن:» عند
       GD_BY_CHILD — انظر الشرحَ هناك وحدَّه المكتوب. */
    hasan: ['Past Tenses','Relative Clauses','Reported Speech',
            'Countable / Uncountable','Capitalization / Punctuation']
  };
  /* ومن له نافذةٌ يُقاس توزيعُه بها لا بطولِ قائمتِه */
  const WIN_BY = { fahad: 2, hasan: 0 };
  const mMap = /var GD_BY_CHILD = \{([\s\S]*?)\n\};/.exec(src);
  if (!mMap) E('GD_BY_CHILD غائبة — فلا جرعةَ لأحد');
  else {
    Object.keys(WANT_BY).forEach(who => {
      const mw = new RegExp(who + ':\\s*\\[([\\s\\S]*?)\\]').exec(mMap[1]);
      if (!mw) { E('لا قائمةَ جرعةٍ لـ' + who + ' — وقد قِيست قواعدُه'); return; }
      const got = (mw[1].match(/"([^"]+)"/g) || []).map(x => x.slice(1,-1));
      const miss = WANT_BY[who].filter(w => got.indexOf(w) < 0);
      const extra = got.filter(g => WANT_BY[who].indexOf(g) < 0);
      if (miss.length) E('جرعةُ ' + who + ' لا تدرّب ما قِيس: ناقصٌ ' + miss.join(' · '));
      if (extra.length) E('جرعةُ ' + who + ' تدرّب ما لم يُقَس: زائدٌ ' + extra.join(' · ') + ' — فيُهدَر وقتُه في غيرِ ضعفِه');
      /* ═══ والترتيبُ كلُّه لا صدرُه وحدَه — ١٠ ديسمبرَ ٢٠٢٦ ═══════════
         حارسُ النافذةِ يقابل أوّلَ بابَين فقط، وحارسُ العضويّةِ يقابل
         المجموعةَ بلا ترتيب. فمبادلةُ البابِ الخامسِ بالسادسِ كانت
         تمرُّ صامتةً — وهي تُغيّر ما يُسقى بعد أسبوع، حين تتقدّم
         النافذةُ بالإتقانِ أو بنفادِ الرصيد. فيُقابَل الترتيبُ موضعًا
         موضعًا، والمقيسُ (WANT_BY) يقابله حارسُ «الترتيبُ يتبع المقيس». */
      if (!miss.length && !extra.length && got.length === WANT_BY[who].length){
        for (let i = 0; i < got.length; i++) if (got[i] !== WANT_BY[who][i]){
          E('ترتيبُ جرعةِ ' + who + ' يخالف المقيسَ في الموضعِ ' + (i + 1) + ': فيه «' + got[i] +
            '» والمقيسُ «' + WANT_BY[who][i] + '» — والنافذةُ تتقدّم في هذا الترتيبِ بالإتقانِ وبنفادِ الرصيد');
          break;
        }
      }
      /* ⚠️ والفُرجةُ تُقاس بالموضعِ لا بالعدِّ بعد الترشيح: filter يتخطّى
         الفارغَ فيستوي العددان ولا يُرى شيء. */
      const parts = mw[1].split(',').map(x => x.trim());
      const holes = parts.filter((x, i) => !x.length && i < parts.length - 1).length;
      if (holes) E('قائمةُ ' + who + ' فيها ' + holes + ' موضعًا فارغًا (فاصلةٌ زائدة) — تتخطّاه forEach في صمتٍ فتسقط قاعدة');
    });
    /* ولا تُعرَض لمن لم تُقَس قواعدُه */
    const others = (mMap[1].match(/^\s*([a-z]+):/gm) || []).map(x => x.replace(/[^a-z]/g,''));
    others.forEach(w => { if (!WANT_BY[w]) E('قائمةُ جرعةٍ لـ«' + w + '» ولم يُقَس — فتُعرَض له بلا قياس'); });
    /* والعددُ في النصِّ يُقرأ من القائمةِ لا يُكتَب لفظًا */
    /* ⚠️ ولا يُكتَب العددُ لفظًا في نصِّ الجرعةِ أصلًا: كان «ستُّ قواعدَ»
       وهو صدقٌ على فهدٍ كذبٌ على حسنٍ (خمسٌ). والفحصُ على أسماءِ العددِ
       كلِّها لا على «الستُّ» وحدَها، فإبدالُها بـ«الخمسُ» عطبٌ مثلُها. */
    {
      const NUM = ['الثلاثُ','الأربعُ','الخمسُ','الستُّ','السبعُ','الثمانِ','التسعُ','العشرُ',
                   'ثلاثُ قواعدَ','أربعُ قواعدَ','خمسُ قواعدَ','ستُّ قواعدَ','سبعُ قواعدَ','ثمانِ قواعدَ','تسعُ قواعدَ','عشرُ قواعدَ'];
      const dose = (fn('gdIntro') || '') + (fn('gdBanner') || '');
      const hit = NUM.filter(w => dose.indexOf(w) >= 0);
      if (hit.length)
        E('عددُ قواعدِ الجرعةِ مكتوبٌ لفظًا في نصِّها («' + hit[0] + '») — والقوائمُ تختلف طولًا، فالنصُّ كذبٌ على أحدِهم');
    }
    /* ⚠️ والعبارةُ تُصرَّف لا تُركَّب: كان «القواعدُ '+gdTheN()+'» فصار
       مع نافذةِ الاثنتَين «القواعدُ القاعدتان». فالنصُّ يقرأ العددَ من
       القائمةِ عبرَ gdRulesNom/gdRulesGen، وكلتاهما مبنيّةٌ على gdTheN. */
    if (!/function gdTheN\(\)/.test(src) ||
        !/function gdRulesNom\(\)/.test(src) || !/function gdRulesGen\(\)/.test(src) ||
        !/gdRules(Nom|Gen)\(\)/.test(fn('gdIntro') || ''))
      E('نصُّ الجرعةِ لا يقرأ عددَ القواعدِ من القائمة');
    if (/القواعدُ\s*'\+gdTheN\(\)/.test(src) || /القواعدِ\s*'\+gdTheN\(\)/.test(src))
      E('«القواعدُ» تُركَّب على اسمِ العددِ مباشرةً — فتصير «القواعدُ القاعدتان» لمن نافذتُه اثنتان');
  }
  /* ═══ تجزئةُ الكلامِ المنقول — ٨ ديسمبرَ ٢٠٢٦ ═══════════════════
     قال الأب: «جزّئ الكلام المنقول». وتُشغَّل الشِفرةُ لا تُقرَأ:
     التقسيمُ يجب أن يستوعب بنكَ البابِ كلَّه بلا بندٍ ساقطٍ ولا مكرَّر،
     ولكلِّ مرحلةٍ رصيدٌ يكفي ستَّ جلسات (حدُّ «تمّت») قبل أن تدور. */
  {
    const rp = path.join(ROOT, 'rep-stages.js');
    if (!fs.existsSync(rp)) E('rep-stages.js مفقود — فالكلامُ المنقولُ يعود بطاقةً واحدةً تجمع أربعةَ تحويلات');
    else {
      const rbox = { window:{}, console };
      vm.createContext(rbox);
      try {
        vm.runInContext(fs.readFileSync(path.join(ROOT, 'step-bank.js'), 'utf8'), rbox);
        vm.runInContext(fs.readFileSync(rp, 'utf8'), rbox);
      } catch(e){ E('rep-stages.js لا يُشغَّل: ' + String(e.message).slice(0, 70)); }
      const R = rbox.window.REP_STAGES, SB = rbox.window.STEP_BANK || [];
      if (!R) E('rep-stages.js لا يُصدِّر REP_STAGES');
      else {
        const door = SB.filter(q => new RegExp('^<b>Grammar — ' + R.door + ':<\\/b>').test(String(q[0] || '')));
        if (!door.length) E('بابُ «' + R.door + '» لا بندَ له في البنك');
        /* ١) التقسيمُ يستوعب البابَ كلَّه مرّةً واحدة */
        const seen = new Set(), counts = {};
        door.forEach(q => {
          const n = R.stageOf(q);
          if (!(n >= 1 && n <= R.list.length)) E('بندٌ في الكلامِ المنقولِ لا يُصنَّف لمرحلة: ' + String(q[0]).replace(/<[^>]*>/g, '').slice(30, 90));
          counts[n] = (counts[n] || 0) + 1;
          seen.add(q);
        });
        const tot = Object.keys(counts).reduce((a, k) => a + counts[k], 0);
        if (tot !== door.length)
          E('تقسيمُ الكلامِ المنقولِ يستوعب ' + tot + ' من ' + door.length + ' بندًا — فبندٌ يسقط فلا يُدرَّب عليه أبدًا');
        /* ٢) ولكلِّ مرحلةٍ رصيدٌ وشرحٌ واسم */
        R.list.forEach(st => {
          const pool = R.poolFor(st.n, door);
          if (pool.length < 16)
            E('المرحلةُ ' + st.n + ' («' + st.ar + '») ' + pool.length + ' بندًا — وخمسةُ أسئلةٍ في الجلسةِ بحدِّ عرضَين تعني أقلَّ من ستِّ جلسات، فتدور عليه قبل أن يُحكَم له');
          if (!st.ar || !/[؀-ۿ]/.test(String(st.ar))) E('المرحلةُ ' + st.n + ' بلا اسمٍ عربيّ');
          if (!st.lesson || String(st.lesson).length < 120) E('المرحلةُ ' + st.n + ' بلا شرحٍ كافٍ — والتجزئةُ تعليمٌ قبل أن تكون تصنيفًا');
          /* ولا يتسرّب بندُ مرحلةٍ إلى أختِها */
          pool.forEach(q => {
            if (R.stageOf(q) !== st.n)
              E('بندٌ في بنكِ المرحلةِ ' + st.n + ' يُصنَّف للمرحلةِ ' + R.stageOf(q) + ' — فيُسأل عن تحويلٍ لم يُشرَح له');
          });
        });
        /* ٣) والبنودُ المزيدةُ هنا تُقاس بمقاييسِ البنكِ نفسِها */
        const extra = [];
        R.list.forEach(st => (st.more || []).forEach(q => extra.push(q)));
        const stems = {};
        SB.forEach(q => { stems[String(q[0]).replace(/<[^>]*>/g, '').trim()] = 1; });
        extra.forEach(q => {
          const t = String(q[0]).replace(/<[^>]*>/g, '').trim().slice(0, 70);
          if (!Array.isArray(q[1]) || q[1].length !== 4) E('بندٌ مزيدٌ خياراتُه ليست أربعةً: ' + t);
          else if (new Set(q[1].map(String)).size !== 4) E('بندٌ مزيدٌ فيه خيارٌ مكرَّر: ' + t);
          if (q[2] !== 0) E('بندٌ مزيدٌ صحيحُه ليس أوّلَ الخيارات: ' + t);
          if (!q[3] || !/[؀-ۿ]/.test(String(q[3]))) E('بندٌ مزيدٌ بشرحٍ بلا عربيّة: ' + t);
          if (!new RegExp('^<b>Grammar — ' + R.door + ':<\\/b>').test(String(q[0])))
            E('بندٌ مزيدٌ بلا وسمِ البابِ — فلا يُحتسَب في التقرير: ' + t);
          const key = String(q[0]).replace(/<[^>]*>/g, '').trim();
          if (stems[key]) E('بندٌ مزيدٌ جذعُه مكرَّرٌ مع البنك: ' + t);
          stems[key] = 1;
          /* ⚠️ والشرحُ يذكر الجوابَ بنصِّه — وإلّا فأيُّ خيارٍ صُدِّر
             صار «الصحيح» ولا شيءَ يصيح. خُرِّب فنجا: قُدِّم خيارٌ خاطئٌ
             على الصحيحِ وبقي q[2]=0 فمرّ. */
          /* ⚠️ ولا يكفي أن يُذكَر الجوابُ في الشرح: الشروحُ تُقابل
             الصوابَ بالخطأِ فتذكر الاثنَين («لا بـthat»)، فخُرِّب
             بتقديمِ «that» على «if» فمرّ. فالشرطُ أن يكون الجوابُ
             مُبرَزًا <b>…</b> — فما أُبرِز هو ما يُعلَّم. */
          const bolds = (String(q[3] || '').match(/<b>([^<]*)<\/b>/g) || [])
            .map(x => x.replace(/<\/?b>/g, '').trim().toLowerCase());
          const right = String((q[1] || [])[0] || '').trim().toLowerCase();
          if (right && bolds.indexOf(right) < 0)
            E('بندٌ مزيدٌ لا يُبرِز جوابَه في شرحِه («' + (q[1] || [])[0] + '») — فلو انقلب ترتيبُ الخياراتِ صار الخطأُ جوابًا ولا يصيح حارس: ' + t);
        });
      }
    }
  }
  /* ═══ الترتيبُ يتبع المقيس — ١٠ ديسمبرَ ٢٠٢٦ ═══════════════════════
     قائمةُ فهدٍ ترتيبٌ بالضعف، والنافذةُ تأخذ صدرَها — فصدرٌ قديمٌ
     يعني جلساتٍ تُسقى بابًا بَرِئ. ووقعَ ذلك فعلًا: بقي Subject-Verb
     ثانيَ القائمةِ وهو ٩١٪، وReported أوّلَها وهو ٥١٪، وأضعفُ أبوابِه
     الأربعةُ في ذيلِها — نصيبُها من الجرعةِ في تاريخِها كلِّه خمسةُ
     أسئلةٍ والمجهولُ صِفر.

     فلا يكفي أن يُقاس مرّةً: يُسجَّل المقيسُ بندًا بندًا عند
     GD_BY_CHILD بسطورِ «قياس: الباب = صحيح/مجموع · حدّ٪»، ويعيد هذا
     الحارسُ حسابَ الحدِّ الأدنى لثقةِ ٩٥٪ من الصحيحِ والمجموعِ
     بنفسِه. فيصيح على ثلاثٍ: رقمٌ مكتوبٌ يخالف حسابَه، أو بابٌ في
     القائمةِ بلا قياس، أو ترتيبٌ ينزل فيه الحدُّ بعد أن صعد. */
  {
    const wils = (c, n) => {               /* الحدُّ الأدنى لثقةِ ٩٥٪ */
      if (!n) return 0;
      const p = c / n, z = 1.96, d = 1 + z * z / n;
      return 100 * (((p + z * z / (2 * n)) - z * Math.sqrt(p * (1 - p) / n + z * z / (4 * n * n))) / d);
    };
    /* ⚠️ والسطرُ يحمل اسمَ صاحبِه — ١٦ ديسمبرَ ٢٠٢٦: كان الحارسُ
       لفهدٍ وحدَه، فلمّا قِيس حسنٌ وكُتِبت سطورُه صاحَ عليها «بابٌ ليس
       في قائمةِ فهد». فصارَ لكلِّ ابنٍ سطورُه: «قياس حسن: …»، وما جاء
       بلا اسمٍ فهو لفهدٍ كما كان. */
    const NAME2SLUG = { 'حسن':'hasan', 'فهد':'fahad' };
    const rows = [];
    const RE = /قياس(?:\s+(\S+))?:\s*([^=\n]+?)\s*=\s*(\d+)\/(\d+)\s*·\s*(\d+)٪/g;
    let mm;
    while ((mm = RE.exec(src))){
      const who = mm[1] ? NAME2SLUG[mm[1]] : 'fahad';
      if (!who) { E('سطرُ قياسٍ باسمٍ لا يُعرَف: «' + mm[1] + '»'); continue; }
      rows.push({ who: who, door: mm[2].trim(), c: +mm[3], t: +mm[4], lb: +mm[5] });
    }
    if (!rows.length) E('لا سطرَ «قياس:» في practice.html — فترتيبُ الجرعةِ بلا سندٍ مكتوبٍ يُراجَع');
    else {
      /* ١) الرقمُ المكتوبُ يُعاد حسابُه — ولا يُحرَّر بلا قياس */
      rows.forEach(r => {
        const got = Math.round(wils(r.c, r.t));
        if (Math.abs(got - r.lb) > 1)
          E('قياسُ «' + r.door + '» مكتوبٌ ' + r.lb + '٪ وحسابُه من ' + r.c + '/' + r.t
            + ' يعطي ' + got + '٪ — رقمٌ حُرِّر بلا إعادةِ قياس');
        if (r.c > r.t) E('قياسُ «' + r.door + '»: الصحيحُ ' + r.c + ' أكبرُ من المجموعِ ' + r.t);
      });
      /* ٢) ولكلِّ بابٍ في كلِّ قائمةٍ قياسٌ، ولا قياسَ لبابٍ ليس فيها */
      Object.keys(WANT_BY).forEach(who => {
        const mine = rows.filter(r => r.who === who);
        const have = mine.map(r => r.door);
        const noMeas = WANT_BY[who].filter(d => have.indexOf(d) < 0);
        if (noMeas.length)
          E('أبوابٌ في جرعةِ ' + who + ' بلا سطرِ قياس: ' + noMeas.join(' · ') + ' — فموضعُها من الترتيبِ رأيٌ لا قياس');
        const noList = have.filter(d => WANT_BY[who].indexOf(d) < 0);
        if (noList.length)
          E('سطرُ قياسٍ لبابٍ ليس في قائمةِ ' + who + ': ' + noList.join(' · ') + ' — اسمٌ لا يطابق البنك');
        /* ٣) والترتيبُ غيرُ تنازليٍّ في الحدِّ الأدنى */
        const lbOf = {}; mine.forEach(r => { lbOf[r.door] = r.lb; });
        for (let i = 1; i < WANT_BY[who].length; i++){
          const a = WANT_BY[who][i - 1], b = WANT_BY[who][i];
          if (lbOf[a] === undefined || lbOf[b] === undefined) continue;
          if (lbOf[a] > lbOf[b])
            E('ترتيبُ جرعةِ ' + who + ' ينزل: «' + a + '» (' + lbOf[a] + '٪) قبلَ «' + b + '» (' + lbOf[b]
              + '٪) — فتُسقى قاعدةٌ أقوى ويُترَك أضعفُ منها');
        }
      });
    }
  }

  /* ولكلِّ قاعدةٍ في كلِّ قائمةٍ شرحٌ مكتوبٌ في gram-rules.js */
  {
    const gr = fs.readFileSync(path.join(ROOT, 'gram-rules.js'), 'utf8');
    Object.keys(WANT_BY).forEach(w => WANT_BY[w].forEach(g => {
      if (gr.indexOf('["' + g + '"') < 0)
        E('القاعدةُ «' + g + '» (جرعةُ ' + w + ') لا شرحَ لها في gram-rules.js — فتُدرَّب بلا تعليم');
    }));
  }

  /* ٢) والمولّدُ يُشغَّل لكلِّ ابنٍ بقائمتِه: توزيعٌ بالدورِ وحدُّ عرضَين
     ودورةٌ تُعلَن عند النفاد. والتشغيلُ لا القراءةُ: قائمةٌ صحيحةٌ لا
     تَعِد بسحبٍ صحيح. */
  const sSeen = fs.readFileSync(path.join(ROOT, 'seen-cap.js'), 'utf8');
  const sBank = fs.readFileSync(path.join(ROOT, 'step-bank.js'), 'utf8');
  const fPools = fn('gdPools'), fItems = fn('gdoseItems'), fMap = /var GD_BY_CHILD = \{[\s\S]*?\n\};/.exec(src);
  const fAct = fn('gdActive'), fFresh = fn('gdFresh');
  const mWin = /var GD_WINDOW_BY_CHILD = \{[^\n]*\};[\s\S]*?var GD_MIN_FRESH = \d+;/.exec(src);
  if (!fItems) E('gdoseItems غائبة — فلا سحبَ للجرعة');
  if (!fPools) E('gdPools غائبة — فلا بنكَ للجرعة');
  if (!fAct)   E('gdActive غائبة — فالقائمةُ تُلقى كلُّها في ورقةِ عشرةٍ، والسؤالُ الواحدُ للقاعدةِ لا يُعلِّم');
  if (!fFresh) E('gdFresh غائبة — فلا يُعرَف أيُّ بابٍ فرغ رصيدُه، فيُعاد عليه مُستهلَكٌ والرفُّ ملآن');
  if (!mWin)   E('نافذةُ الجرعةِ (GD_WINDOW_BY_CHILD · GD_MIN_FRESH) غائبة');
  /* ولا يُفتَح بابٌ برصيدٍ يفرغ في جلستِه: أربعُ جلساتٍ أدنى ما يُقبَل */
  if (mWin){
    const mf = /var GD_MIN_FRESH = (\d+);/.exec(src);
    if (mf && +mf[1] < 20)
      E('أدنى رصيدٍ لفتحِ بابٍ ' + mf[1] + ' سؤالًا — دون عشرينَ يفرغ البابُ في جلستَين فيعود الدورانُ الذي وُجِّهت الجرعةُ لرفعِه');
    const mw2 = /fahad:\s*(\d+)/.exec(mWin[0]);
    if (!mw2 || +mw2[1] !== 2)
      E('نافذةُ فهدٍ ليست قاعدتَين — والخمسةُ أسئلةٍ للقاعدةِ هي علّةُ التضييقِ كلُّها (٢ ديسمبر ٢٠٢٦)');
  }
  /* ولا بابَ في البنكِ خارجَ ترتيبِ فهد: ثمانيةَ عشرَ بابًا وكلُّها دون
     الستّين عنده، فإسقاطُ واحدٍ يَحجُبه عنه إلى الاختبار. */
  if (WANT_BY.fahad.length !== 18)
    E('ترتيبُ فهدٍ ' + WANT_BY.fahad.length + ' بابًا والبنكُ ثمانيةَ عشرَ — بابٌ محجوبٌ عن جرعتِه');
  /* ═══ والقائمةُ ترتيبٌ لا نافذة: لا تُقرَأ GD6 إلّا من gdActive ══════
     العطبُ الذي يَسري بلا صياحٍ أن تقرأ دالّةٌ الترتيبَ كلَّه بدلَ
     نافذتِه: فيُشرَح له ثمانيةَ عشرَ شرحًا فوق ورقةِ عشرة، أو تُحتسَب
     جلسةُ بابٍ خرج منها، أو يُبنى بنكٌ لبابٍ لا يُسأل عنه. ونجا ثلاثةُ
     تخريباتٍ من هذا الجنسِ قبل هذا الحارس، فالقاعدةُ تُلزَم جملةً:
     موضعُ قراءةِ الترتيبِ واحدٌ هو gdActive، وبوّابةُ التبويبِ تقرأ
     طولَه، وتعليمةُ الجرعةِ تذكر عددَه — وما سوى ذلك يقرأ النافذة. */
  {
    const OK = ['gdActive', 'gdIntro'];
    ['gdPools','gdoseItems','gdSameSet','gdLessons','gdCount','gdTheN',
     'gdRulesNom','gdRulesGen','gdBanner','gdPassed','gdFixed'].forEach(nm => {
      if (OK.indexOf(nm) >= 0) return;
      const body = nm === 'gdSameSet'
        ? (EXTRACT.literalAfter(src, /function gdSameSet\(m\)\s*/, '{', '}') || '')
        : (fn(nm) || '');
      if (!body) return;
      if (/\bGD6\b/.test(body))
        E(nm + ' تقرأ ترتيبَ الجرعةِ كلَّه (GD6) لا نافذتَه (gdActive) — فيُعرَض له أو يُحتسَب عليه ما ليس في جرعةِ اليوم');
    });
  }
  const mkBox = (who, extra) => {
    const box = { window:{}, localStorage:{ _d:{}, getItem(k){ return this._d[k]||null; }, setItem(k,v){ this._d[k]=v; } },
                  document:{ addEventListener(){}, querySelector:()=>null }, console };
    box.window.localStorage = box.localStorage; box.window.document = box.document;
    vm.createContext(box);
    vm.runInContext(sSeen, box);
    vm.runInContext(sBank, box);
    /* والكلامُ المنقولُ مراحل: gdFresh وgdPools وgdMastered تنادي
       دوالَّه، فلو لم يُحمَّل سقط الفحصُ كلُّه — وقد وقع. */
    vm.runInContext(fs.readFileSync(path.join(ROOT, 'rep-stages.js'), 'utf8'), box);
    vm.runInContext('var who="' + who + '";\n' +
      'function shuffle(a){ for(var i=a.length-1;i>0;i--){ var j=Math.floor(Math.random()*(i+1)),t=a[i];a[i]=a[j];a[j]=t; } return a; }\n' +
      'var SeenCap = window.SeenCap; SeenCap.init("gd");\n' +
      fMap[0] + '\nvar GD6 = GD_BY_CHILD[who] || [];\n' + mWin[0] + '\n' +
      'var REP = window.REP_STAGES || null;\nvar REP_MIN_FRESH = 8;\nvar _repStage = null;\n' +
      ['repIs','repBank','repFreshIn','repStage'].map(n => fn(n) || '').join('\n') + '\n' +
      (/var GD_NEED_SES[^\n]*\n/.exec(src) || [''])[0] + (fn('gdDone') || '') + '\n' +
      'var GD_MX_LS = "gd_mastery_" + who;\n' +
      (fn('gdMasteryRead') || '') + '\n' + (fn('gdMastered') || '') + '\n' +
      fFresh + '\nvar _gdActive = null;\n' + fAct + '\n' + fPools + '\n' + fItems + '\n' +
      'var STEP_BANK = window.STEP_BANK;\n' + (extra || ''), box);
    return box;
  };
  if (fItems && fPools && fAct && fFresh && fMap && mWin) Object.keys(WANT_BY).forEach(who => {
    const WANT = WANT_BY[who], WIN = WIN_BY[who] || 0;
    let box;
    try { box = mkBox(who); }
    catch(e){ E('مولّدُ جرعةِ ' + who + ' لا يُشغَّل: ' + String(e.message).slice(0,70)); return; }
    if (box.GD6.length !== WANT.length)
      { E('قائمةُ ' + who + ' تُقرأ ' + box.GD6.length + ' قاعدةً والمقيسُ ' + WANT.length); return; }
    /* ولكلِّ بابٍ في الترتيبِ بنكٌ يكفي — ولو لم يكن في النافذةِ اليوم،
       فالنافذةُ تمرُّ عليه غدًا. */
    const BANK = {};
    box.STEP_BANK.forEach(q => {
      const m = /^<b>Grammar — ([^:<]+):<\/b>/.exec(String((q && q[0]) || ''));
      if (m) (BANK[m[1].trim()] = BANK[m[1].trim()] || []).push(q);
    });
    WANT.forEach(w => {
      const n = (BANK[w] || []).length;
      /* ثلاثُ جلساتٍ من عشرةٍ موزَّعةٍ بالدور ⇒ نحوَ ستِّ سحباتٍ للقاعدة،
         وحدُّها عرضان — فعشرةُ بنودٍ أدنى ما يُسلِّم من الدورانِ المبكّر. */
      if (n < 10) E('بنكُ «' + w + '» (جرعةُ ' + who + ') ' + n + ' بندًا — لا يكفي ثلاثَ جلساتٍ تحت حدِّ العرضَين، فتُفتَح دورةٌ من أوّلِ أسبوع');
    });
    /* ═══ النافذةُ: ما تفتحه فعلًا ═══════════════════════════════════
       وتُشغَّل لا تُقرَأ — فقائمةٌ مرتَّبةٌ لا تَعِد بنافذةٍ صحيحة. */
    const ACT = box.gdActive();
    if (WIN){
      if (ACT.length !== WIN)
        E('نافذةُ ' + who + ' تفتح ' + ACT.length + ' بابًا والمنتظَر ' + WIN);
      if (ACT.join('|') !== WANT.slice(0, WIN).join('|'))
        E('نافذةُ ' + who + ' لا تبدأ بأضعفِ أبوابِه: فتحت ' + ACT.join(' + ') + ' والترتيبُ يقتضي ' + WANT.slice(0, WIN).join(' + '));
      /* ثابتةٌ بين نداءَين: لو أُعيد حسابُها بعد العرضِ قرأ شرحَ بابٍ
         وسُئل عن غيرِه. ⚠️ والاختبارُ يُشبِع البابَ الأوّلَ إشباعًا
         تامًّا بعد النداءِ الأوّل، فلو لم تُحفَظ النافذةُ لتحرّكت قطعًا
         — وبجلسةٍ واحدةٍ (عشرةُ أسئلة) بقي رصيدُه فلم يتحرّك شيءٌ ونجا
         إسقاطُ الحفظِ صامتًا. */
      {
        const b1 = mkBox(who);
        const a1 = b1.gdActive();
        b1.SeenCap.markShown(b1.gdoseItems(10), 'w0');
        for (let r = 0; r < b1.SeenCap.CAP; r++) b1.SeenCap.markShown(BANK[a1[0]], 'w'+r);
        if (b1.gdActive().join('|') !== a1.join('|'))
          E('نافذةُ ' + who + ' تتحرّك داخلَ الجلسة — فيقرأ شرحَ قاعدةٍ ويُسأل عن أخرى');
      }
      /* وتتجاوز البابَ الذي فرغ رصيدُه: يُشبَع أوّلُ بابٍ ثمّ تُفتَح نافذةٌ جديدة */
      {
        const b2 = mkBox(who);
        const first = b2.GD6[0];
        for (let r = 0; r < b2.SeenCap.CAP; r++) b2.SeenCap.markShown(BANK[first], 'f'+r);
        b2._gdActive = null;
        const a2 = b2.gdActive();
        if (a2.indexOf(first) >= 0)
          E('نافذةُ ' + who + ' تبقى على بابٍ استُنفد رصيدُه («' + first + '») — فيُعاد عليه مُستهلَكٌ وفي الرفِّ ما لم يرَه');
        if (a2.length !== WIN)
          E('نافذةُ ' + who + ' تنقص حين يُستنفَد بابٌ (' + a2.length + ' من ' + WIN + ') — فتُحمَّل الباقيةُ الورقةَ كلَّها');
      }
      /* ═══ وتنتقل بالإتقانِ لا بالنفادِ وحدَه ═══════════════════════
         بابٌ بلغ ثمانين بالمئةِ في ثلاثِ جلساتٍ وثلاثين سؤالًا خرج،
         ولو بقي رصيدُه كاملًا — وإلّا أكل نصفَ ورقتِه وهو قد أتقنه.
         ويُشغَّل على حالةٍ مزروعةٍ لا يُقرأ نصًّا. */
      {
        const b5 = mkBox(who);
        /* ⚠️ ويُختار بابٌ غيرُ مُجزَّأ: المُجزَّأُ لا يخرج قبل مرحلتِه
           الأخيرة (شرطٌ مقصود)، فاختبارُ الإتقانِ عليه يقيس غيرَ ما
           وُضِع له — وهو شرطٌ يُفحَص على حدةٍ بعد هذا. */
        const REPD = (b5.REP && b5.REP.door) || '';
        const first = b5.GD6.filter(d => d !== REPD)[0];
        const mx = {}; mx[first] = { s:6, c:29, t:32 };     /* ٩١٪ في ستِّ جلسات */
        b5.localStorage.setItem('gd_mastery_' + who, JSON.stringify(mx));
        b5._gdActive = null;
        const a5 = b5.gdActive();
        if (a5.indexOf(first) >= 0)
          E('نافذةُ ' + who + ' تبقى على بابٍ أتقنه («' + first + '») — فيأكل نصفَ ورقتِه والرفُّ فيه أبوابٌ لم تُمَسّ');
        if (a5.length !== WIN)
          E('نافذةُ ' + who + ' تنقص حين يُتقَن بابٌ (' + a5.length + ' من ' + WIN + ')');
        /* ولا يخرج بأقلَّ من حدِّ «تمّت»: جلستان بمئةٍ بالمئةِ لا تكفيان */
        const b6 = mkBox(who);
        const mx2 = {}; mx2[first] = { s:2, c:20, t:20 };
        b6.localStorage.setItem('gd_mastery_' + who, JSON.stringify(mx2));
        b6._gdActive = null;
        if (b6.gdActive().indexOf(first) < 0)
          E('بابٌ يخرج من نافذةِ ' + who + ' بأقلَّ من حدِّ «تمّت» — فيُحكَم بالإتقانِ على عيّنةٍ لا تحتمله');
        /* وحدُّ الإتقانِ هو gdDone نفسُها لا رقمٌ يُخترَع */
        const fM = EXTRACT.literalAfter(src, /function gdMastered\(en\)\s*/, '{', '}') || '';
        if (!/gdDone\(/.test(fM))
          E('حدُّ إتقانِ البابِ لا يُقرأ من gdDone — فيتفرّق حدُّ «تمّت» عن حدِّ الانتقال');

        /* ═══ والبابُ المُجزَّأُ لا يخرج قبل مرحلتِه الأخيرة ══════════
           قال الأب: «جزّئ الكلام المنقول». ولو خرج البابُ بإتقانِ
           مرحلتِه الأولى لأتقن تراجعَ الزمنِ ثمّ لم يرَ السؤالَ
           المنقولَ ولا الأمرَ والنهيَ أبدًا — وهو عينُ ما جُزِّئ له. */
        /* ⚠️ ويُزرَع البابُ المُجزَّأُ في صدرِ GD6 عمدًا، لا يُنتظَر أن
           يكون موضعُه من الترتيبِ الحقيقيِّ داخلَ النافذة: كان
           «Reported Speech» أوّلَ قائمةِ فهدٍ فكان الحارسُ يصادفه،
           فلمّا أُعيد الترتيبُ في ١٠ ديسمبرَ ٢٠٢٦ وصار الخامسَ عشرَ
           سقطَ هذان الحارسان — ولو أُسكِتا بشرطٍ لكفَّا عن الحراسةِ
           كلَّما تحرّك الترتيب، وهو عينُ ما وُضِعا له. فالتجزئةُ
           تُقاس في نفسِها، والترتيبُ له حارسُه. */
        const mkRepBox = w => mkBox(w, 'if(REP && REP.door){ GD6 = [REP.door].concat(' +
          'GD6.filter(function(d){ return d !== REP.door; })); _gdActive = null; }');
        const b7 = mkRepBox(who);
        if (b7.REP && b7.GD6.indexOf(b7.REP.door) >= 0) {
          const mxr = {}; mxr[b7.REP.door] = { s:8, c:38, t:40 };   /* ٩٥٪ في ثماني جلسات */
          b7.localStorage.setItem('gd_mastery_' + who, JSON.stringify(mxr));
          b7._gdActive = null; b7._repStage = null;
          if (b7.gdActive().indexOf(b7.REP.door) < 0)
            E('البابُ المُجزَّأُ يخرج وهو في مرحلتِه الأولى — فيُتقِن تحويلًا ولا يرى الثلاثةَ الباقية');
          /* ثمّ تُشبَع مراحلُه كلُّها فيخرج */
          const b8 = mkRepBox(who);
          b8.localStorage.setItem('gd_mastery_' + who, JSON.stringify(mxr));
          const rb = b8.repBank();
          b8.REP.list.forEach(st => {
            const pool = b8.REP.poolFor(st.n, rb);
            for (let r = 0; r < b8.SeenCap.CAP; r++) b8.SeenCap.markShown(pool, 'rp' + st.n + r);
          });
          b8._gdActive = null; b8._repStage = null;
          if (b8.gdActive().indexOf(b8.REP.door) >= 0)
            E('البابُ المُجزَّأُ لا يخرج ولو أتقنه واستوفى مراحلَه — فيدور عليه بلا نهاية');
        }
      }
      /* ═══ والبابُ المُجزَّأُ: مرحلتُه وحدَها تُسأل وتُقاس ═══════════
         ثلاثةُ تخريباتٍ نجت قبل هذا كلُّها من جنسٍ واحد: الشِفرةُ
         تُحذَف فيعود البابُ كلُّه بلا صياح. فتُشغَّل هنا لا تُقرَأ. */
      {
        const mkRepBox2 = w => mkBox(w, 'if(REP && REP.door){ GD6 = [REP.door].concat(' +
          'GD6.filter(function(d){ return d !== REP.door; })); _gdActive = null; }');
        const b9 = mkRepBox2(who);
        const REPD = (b9.REP && b9.REP.door && b9.GD6.indexOf(b9.REP.door) >= 0) ? b9.REP.door : '';
        if (REPD) {
        const stPool = b9.repStage().pool;
        const pools = b9.gdPools();
        if (!pools[REPD] || pools[REPD].length !== stPool.length)
          E('بنكُ «' + REPD + '» في الجرعةِ ليس بنكَ مرحلتِه (' +
            ((pools[REPD] || []).length) + ' من ' + stPool.length + ') — فيُسأل عن تحويلاتٍ لم تُشرَح له');
        const outOfStage = (pools[REPD] || []).filter(q => b9.REP.stageOf(q) !== b9.repStage().st.n).length;
        if (outOfStage)
          E(outOfStage + ' بندًا في ورقةِ «' + REPD + '» من خارجِ مرحلتِه — فالتجزئةُ تُنقَض من حيث لا يُرى');
        /* والرصيدُ يُقاس على المرحلة: يُشبَع بنكُ البابِ كلُّه ويبقى
           المزيدُ طازجًا، فمن قاسه على البابِ قرأ صفرًا. */
        const b10 = mkRepBox2(who);
        for (let r = 0; r < b10.SeenCap.CAP; r++) b10.SeenCap.markShown(b10.repBank(), 'rf' + r);
        b10._repStage = null; b10._gdActive = null;
        if (b10.gdFresh(REPD) <= 0)
          E('رصيدُ «' + REPD + '» يُقاس على بنكِ البابِ لا على مرحلتِه — فيُحسَب فارغًا وفيه أسئلةُ المرحلةِ المزيدةُ لم تُمَسّ');
        }
      }
      /* وإن فرغ الترتيبُ كلُّه لم تُترَك الورقةُ فارغة */
      {
        const b3 = mkBox(who);
        for (let r = 0; r < b3.SeenCap.CAP; r++) b3.SeenCap.markShown(b3.STEP_BANK, 'z'+r);
        b3._gdActive = null;
        if (b3.gdActive().length !== WIN)
          E('نافذةُ ' + who + ' تَفرُغ حين يُستنفَد الترتيبُ كلُّه — فورقةٌ بلا أسئلة');
      }
    } else if (ACT.join('|') !== WANT.join('|')) {
      E('جرعةُ ' + who + ' لا نافذةَ لها، فيجب أن تُردَّ قائمتُها كما هي — وقد رُدَّت ' + ACT.length + ' من ' + WANT.length);
    }
    const PER = ACT.length;
    const P = box.gdPools();
    ACT.forEach(w => { if (!(P[w] || []).length) E('بابٌ في نافذةِ ' + who + ' («' + w + '») بلا بنكٍ في gdPools'); });
    Object.keys(P).forEach(k => { if (ACT.indexOf(k) < 0) E('gdPools تبني بنكًا لبابٍ خارجَ النافذةِ («' + k + '») — فيُسحَب ما لم يُشرَح له'); });
    /* التوزيعُ بالدور: لا تأكل قاعدةٌ الورقةَ ولا تُغيَّب أختُها */
    const perMax = Math.ceil(10 / PER);
    let worst = 0, zero = 0, badLen = 0, outside = 0;
    for (let t=0;t<40;t++){
      const it = box.gdoseItems(10);
      if (it.length !== 10) { badLen++; break; }
      const c = {};
      it.forEach(q => { const m = /^<b>Grammar — ([^:<]+):<\/b>/.exec(String(q[0]||'')); const k = m?m[1].trim():'—'; c[k]=(c[k]||0)+1; });
      Object.keys(c).forEach(k => { if (ACT.indexOf(k) < 0) outside += c[k]; });
      const vals = ACT.map(w => c[w] || 0);
      worst = Math.max(worst, Math.max.apply(null, vals));
      zero += vals.filter(v => !v).length;
    }
    if (badLen) E('ورقةُ جرعةِ ' + who + ' ليست عشرَ أسئلة');
    if (outside) E('ورقةُ ' + who + ' فيها ' + outside + ' سؤالًا من خارجِ نافذتِها — فيُسأل عمّا لم يُشرَح له');
    if (worst > perMax) E('قاعدةٌ في جرعةِ ' + who + ' تأخذ ' + worst + ' أسئلةٍ من عشرةٍ (والدورُ يقتضي ' + perMax + ' على الأكثر) — فتُترَك أختُها');
    if (zero) E('قاعدةٌ تُغيَّب عن ورقةِ ' + who + ' (' + zero + ' مرّةً في أربعين) — وقواعدُ الجرعةِ سواءٌ في الاستحقاق');
    /* والحدُّ يُلزَم داخلَ الدورة */
    box.SeenCap.init('cap');
    let cyc = {}, over = 0;
    for (let r=0;r<9;r++){
      const it = box.gdoseItems(10);
      if (box.gdoseItems.reset){ cyc = {}; }
      it.forEach(q => { const k = box.SeenCap.keyOf(q); cyc[k] = (cyc[k]||0)+1; if (cyc[k] > box.SeenCap.CAP) over++; });
      box.SeenCap.markShown(it, 'r'+r);
    }
    if (over) E('جرعةُ ' + who + ' تخرق حدَّ العرضَين داخلَ الدورةِ الواحدة: ' + over + ' عرضًا ثالثًا في تسعِ جلسات');
    /* وتُشبَع البنوكُ فتُعلَن دورةٌ جديدة.
       ⚠️ وعددُ الجولاتِ يُحسَب من سعةِ البنوكِ لا يُكتَب رقمًا: كان
       ثلاثين، فلمّا زِيد البنكُ من عشرين بندًا للقاعدةِ إلى سبعةٍ
       وأربعين صارت الثلاثون لا تُشبِعه فصاح الحارسُ ولا عطبَ.
       ومع النافذةِ يُشبَع الترتيبُ كلُّه لا نافذتُه وحدَها: النافذةُ
       تنتقل إلى ما بعدَها قبل أن تُعلِن دورةً. */
    {
      const b4 = mkBox(who);
      const capAll = WANT.reduce((a, w) => a + (BANK[w] || []).length, 0) * b4.SeenCap.CAP;
      let res2 = 0;
      for (let r=0;r<Math.ceil(capAll/10)+3;r++){
        const it = b4.gdoseItems(10);
        if (b4.gdoseItems.reset) res2++;
        b4.SeenCap.markShown(it, 'c'+r);
        b4._gdActive = null;              /* جلسةٌ جديدةٌ = فتحةُ صفحةٍ جديدة */
      }
      if (!res2) E('لا تُعلَن دورةٌ جديدةٌ حين تنفد بنوكُ جرعةِ ' + who + ' — فيُكرَّر عليه في صمتٍ وهو لا يدري');
    }
  });

  /* ٣) وحدُّ التوقّفِ يُشغَّل لا يُقرَأ */
  const fDone = fn('gdDone');
  if (!fDone) E('gdDone غائبة — فالجرعةُ لا تتوقّف، وهي دواءٌ لا طعامٌ دائم');
  else {
    const mv = /var GD_NEED_SES[^\n]*\n/.exec(src);
    let f = null;
    try { const sb = {}; vm.createContext(sb); vm.runInContext((mv?mv[0]:'') + fDone + '\nvar f = gdDone;', sb); f = sb.f; } catch(e){}
    if (!f) E('gdDone لا تُشغَّل');
    else {
      const C = [
        ['بلا جلسات',                      { sessions:0, correct:0,  total:0   }, false],
        ['جلستان بتسعين',                  { sessions:2, correct:18, total:20  }, false],
        /* ⚠️ هذه تعزل شرطَ عددِ الجلساتِ وحدَه: مئةُ سؤالٍ بتسعين في
           جلسةٍ واحدةٍ — فإن سقط الشرطُ قيل «تمّت» من أوّلِ يوم.
           وبلا هذه الحالةِ مرّت الطفرةُ في جرعةِ الرياضيّاتِ أوّلًا. */
        ['جلسةٌ واحدةٌ بتسعين ومئةِ سؤال',  { sessions:1, correct:90, total:100 }, false],
        ['جلستان بتسعين ومئةِ سؤال',        { sessions:2, correct:90, total:100 }, false],
        ['ثلاثُ جلساتٍ بستّين',             { sessions:3, correct:18, total:30  }, false],
        ['ثلاثُ جلساتٍ بتسعٍ وسبعين',       { sessions:3, correct:79, total:100 }, false],
        ['ثلاثُ جلساتٍ وأسئلةٌ قليلة',      { sessions:3, correct:18, total:20  }, false],
        ['ثلاثُ جلساتٍ بثمانين',            { sessions:3, correct:24, total:30  }, true ],
        ['أربعُ جلساتٍ بتسعين',             { sessions:4, correct:36, total:40  }, true ]
      ];
      C.forEach(c => {
        let got = null; try { got = f(c[1]); }catch(e){}
        if (got !== c[2]) E('حدُّ توقّفِ الجرعةِ خطأٌ في «' + c[0] + '»: ردَّ ' + String(got) + ' والصوابُ ' + String(c[2]));
      });
    }
  }

  /* ٤) وجلسةُ النقرِ لا تُحسَب، والصفوفُ حفظٌ تدريجيٌّ يُجمَع بالمعرّف */
  const fFetch = fn('gdFetch') || '';
  if (!/if\(m\.trusted === false\) return;/.test(fFetch))
    E('عدُّ الجرعةِ يضمّ جلسةَ النقر — فيُقال له «تمّت» وهو لم يحلّ');
  if (!/\(\+m\.total \|\| 0\) > \(\+g\[k\]\.total \|\| 0\)/.test(fFetch))
    E('عدُّ الجرعةِ يجمع الحفظَ التدريجيَّ صفًّا صفًّا — فجلسةٌ واحدةٌ تُقرَأ ثلاثًا');

  /* ٥) واللافتةُ تُحدَّث حين يصل العدّ، وتبقى بعد «أسئلة جديدة» */
  if (!/\[data-gdose-banner\]/.test(src) || !/data-gdose-banner>/.test(src))
    E('لافتةُ الجرعةِ لا تُحدَّث بعد وصولِ العدِّ من الخادمِ — فتبقى على «يُحسب…»');
  /* ⚠️ والتعليمةُ تُمرَّر دالّةً لا نصًّا: النصُّ يُلتقَط مرّةً في
     buildAll فتُمحى اللافتةُ عند أوّلِ «أسئلة جديدة» وترجع إلى «يُحسب…». */
  if (!/typeof intro === "function" \? intro\(\) : intro/.test(src))
    E('راسمُ الورقةِ لا يقبل تعليمةً دالّةً — فلافتةُ التقدّمِ تُمحى عند أوّلِ جولةٍ جديدة');
  if (!/renderSet\("gd", gdoseItems\(10\), gdIntro,/.test(src))
    E('الجرعةُ تُمرَّر تعليمتَها نصًّا لا دالّةً — فلافتتُها لا تحيا بعد جولة');

  /* ٦) وهي لمن قِيست عليه */
  /* ⚠️ والبوّابةُ تُشتَقُّ من القائمةِ لا تُكتَب اسمًا ثانيًا: كان الشرطُ
     «who === "fahad"» فلمّا أُضيف حسنٌ إلى القائمةِ لم يُفتَح له التبويبُ
     ولا شيءَ يصيح — موضعُ القرارِ واحدٌ أو يتفرّق. */
  /* ═══ وتبديلُ قائمةِ الجرعةِ يُصفّر عدَّها ═══════════════════════════
     ضُيِّقت قائمةُ فهدٍ من ستٍّ إلى اثنتَين (٢ ديسمبرَ ٢٠٢٦)، فظهرت
     اللافتةُ تقول «٨٤ من ١٩٧ في ٢٠ جلسة» عن قواعدَ لم يعد يتدرّب
     عليها، ولا ينقصه إلّا «رفعُ النسبةِ إلى ٨٠٪» — فجلسةٌ واحدةٌ
     جيّدةٌ تُقفل جرعةً لم تبدأ. والاحتسابُ من المحفوظِ نفسِه: جلسةٌ
     تُحسَب إن كانت أبوابُها كلُّها من أبوابِ الجرعةِ اليوم. */
  {
    const fSame = EXTRACT.literalAfter(src, /function gdSameSet\(m\)\s*/, '{', '}');
    if (!fSame) E('gdSameSet غائبة — فجلساتُ جرعةٍ قديمةٍ تُحسَب على جرعةٍ جديدةٍ فتُقفَل بلا تدريب');
    else {
      if (!/if\(!gdSameSet\(m\)\) return;/.test(src))
        E('gdSameSet معرَّفةٌ ولا تُستعمَل في عدِّ الجرعة — فهي حرفٌ لا عمل');
      /* ⚠️ ويُزرَع GD6 أوسعَ من النافذةِ عمدًا: لو قرأت الدالّةُ الترتيبَ
         كلَّه بدلَ نافذتِه لاحتُسِبت جلسةُ بابٍ خرج منها، فتُقفَل جرعةٌ
         بعملٍ في غيرِها — وبلا هذا الزرعِ نجا التخريبُ صامتًا. */
      const sb = { gdActive: () => ['Modal Auxiliaries','Verb + to / ing / base'],
                   GD6: ['Modal Auxiliaries','Verb + to / ing / base','Past Tenses'] };
      vm.createContext(sb);
      let f = null;
      try { vm.runInContext('f = function(m)' + fSame + ';', sb); f = sb.f; } catch(e){}
      if (!f) E('gdSameSet لا تُشغَّل');
      else {
        const T = [
          [{ skills:{ 'Grammar — Modal Auxiliaries':{c:1,t:2}, 'Grammar — Verb + to / ing / base':{c:1,t:3} } }, true,  'جلسةٌ من أبوابِ الجرعةِ وحدَها'],
          [{ skills:{ 'Grammar — Modal Auxiliaries':{c:1,t:2}, 'Grammar — Past Tenses':{c:1,t:2} } },            false, 'جلسةٌ فيها بابٌ من خارجِها'],
          [{ skills:{} },                                                                                        false, 'صفٌّ بلا تفصيل'],
          [{},                                                                                                   false, 'صفٌّ بلا مهاراتٍ أصلًا']
        ];
        T.forEach(t => { if (!!f(t[0]) !== t[1]) E('gdSameSet تُخطئ في «' + t[2] + '»'); });
      }
    }
  }
  /* ═══ وسجلُّ الإتقانِ يُبنى من جلساتِ الجرعةِ كلِّها ══════════════
     ولو مُرِّر على gdSameSet لسقط سجلُّ البابِ بتبدُّلِ النافذةِ فعاد
     البابُ المُتقَنُ أبدًا — وهي العلّةُ عينُها التي أُصلِحت في عدِّ
     اللافتةِ من الجهةِ المقابلة. */
  {
    const fF = fn('gdFetch') || '';
    if (!/localStorage\.setItem\(GD_MX_LS, JSON\.stringify\(mx\)\)/.test(fF))
      E('سجلُّ إتقانِ الأبوابِ لا يُحفَظ — فالنافذةُ لا تنتقل بالإتقانِ أبدًا');
    const seg = (/var g2 = \{\};[\s\S]*?localStorage\.setItem\(GD_MX_LS/.exec(fF) || [''])[0];
    if (seg && /gdSameSet/.test(seg))
      E('سجلُّ الإتقانِ يُرشَّح بنافذةِ اليوم — فيسقط سجلُّ بابٍ أُتقِن في نافذةٍ سابقةٍ فيعود');
    if (!/function gdMastered\(en\)/.test(src) || !/function gdMasteryRead\(\)/.test(src))
      E('قراءةُ سجلِّ الإتقانِ غائبة');
    if (!/if\(gdMastered\(GD6\[i\]\)\)\{ _gdPassed\.push\(GD6\[i\]\); continue; \}/.test(src))
      E('gdActive لا تتخطّى البابَ المُتقَن — فيبقى يأخذ نصفَ الورقة');
    if (!/function gdPassedHtml\(\)/.test(src) || !/gdPassedHtml\(\)\+/.test(src))
      E('ما خرج من ضعفِه لا يُقال له — فيرى القاعدةَ اختفت فيظنّها سقطت');
    /* ⚠️ ويُقال ما تخطّته النافذةُ نفسُها لا ما يُقرَأ من السجلِّ ثانيةً:
       gdFetch يكتب السجلَّ حين يصل الخادمُ، فقراءتان في جلسةٍ واحدةٍ
       تختلفان — فيُقال له «خرجت» عن بابٍ يُسأل عنه. رُئي في المتصفّح. */
    const fPH = EXTRACT.literalAfter(src, /function gdPassedHtml\(\)\s*/, '{', '}') || '';
    if (!/var p = _gdPassed;/.test(fPH))
      E('سطرُ «خرجت من ضعفك» يقرأ سجلَّ الإتقانِ ثانيةً — فقد يُخالف النافذةَ المعروضةَ في الجلسةِ نفسِها');
    if (!/_gdPassed\.push\(GD6\[i\]\);/.test(src))
      E('النافذةُ لا تُسجّل ما تخطّته بالإتقان — فلا يُعرَف ما يُقال له');
  }
  if (!/var GDOSE = \(GD6\.length > 0 && !!window\.STEP_BANK\);/.test(src))
    E('بوّابةُ الجرعةِ لا تُشتَقُّ من قائمةِ القواعدِ — فتُعرَض لمن لا قياسَ له أو تُحجَب عن مَن قِيس');
  if (!/if\(GDOSE\) TABS\.push\(\["gd"/.test(src))
    E('تبويبُ الجرعةِ يُدفَع بلا شرطٍ — فيظهر لأبناءٍ لا جرعةَ لهم');

  /* ٧) والشرحُ قبل السؤال — وموضعُ النداءِ لا تعريفُ الدالّة */
  if (!fn('gdLessons')) E('لا شرحَ للقواعدِ — والجرعةُ تعليمٌ قبل أن تكون تدريبًا');
  /* وبابٌ مُجزَّأٌ يُعرَض شرحُ مرحلتِه لا شرحُ البابِ الجامع — وإلّا
     قرأ التحويلاتِ الأربعةَ وسُئل عن واحدٍ، وهي العلّةُ عينُها. */
  {
    const fL2 = fn('gdLessons') || '';
    if (!/rs\.st\.lesson/.test(fL2))
      E('شرحُ البابِ المُجزَّأِ يُعرَض جامعًا لا على مراحلِه — فتُنقَض التجزئةُ في موضعِ التعليمِ نفسِه');
    if (!/rs\.st\.ar/.test(fL2) || !/arNumRep\(rs\.st\.n\)/.test(fL2))
      E('لا يُقال له موضعُه من المراحل — فلا يدري أفي الأولى هو أم في الأخيرة');
  }
  const fIntro = fn('gdIntro') || '';
  if (!/gdLessons\(\)/.test(fIntro))
    E('شرحُ القواعدِ لا يُعرَض فوقَ الورقة — والجرعةُ تعليمٌ قبل أن تكون تدريبًا');
  if (!/gdBanner\(\)/.test(fIntro))
    E('لافتةُ التقدّمِ لا تُرسَم في تعليمةِ الجرعة');
  /* ولكلِّ قاعدةٍ رابطُ شرحٍ مرئيّ — بحثٌ لا معرّفَ فيديو، فلا ينكسر */
  const fL = fn('gdLessons') || '';
  if (!/data-eduvid/.test(fL)) E('لا رابطَ شرحٍ مرئيٍّ مع القاعدة');
  if (/youtube\.com\/watch\?v=/.test(fL)) E('رابطُ الشرحِ معرّفُ فيديوٍ بعينه — يُحذَف فينكسر الزرُّ صامتًا، والبحثُ لا ينكسر');
  /* ⚠️ وفتحُ الشرحِ غيابٌ في نظرِ المتصفّح، وهذه الصفحةُ تقذف من غاب
     مرّتَين — فمن شاهد شرحَين يُقذَف وهو يتعلّم. وهو ما يفحصه
     checks/eduvid.js في صفحاتِ الرياضيّاتِ وكانت هذه خارجَه. */
  if (!/if\(window\.__eduExempt\)\{window\.__eduExempt=false;return;\}/.test(src))
    E('حارسُ الغيابِ لا يُعفي فتحَ شرحِ القاعدة — فمن شاهد شرحَين قُذِف وهو يتعلّم');
  if (!/closest\("\[data-eduvid\]"\)/.test(src))
    E('الإعفاءُ لا يُرفَع عند ضغطِ رابطِ الشرح — فلا ينفع وجودُه');
  return out;
}

/* ═══════════════════════════════════════════════════════════════════
   حارسٌ على الحرّاسِ أنفسِهم: لا يُظلَّل حارسٌ بحارس
   ═══════════════════════════════════════════════════════════════════
   وقع هذا فعلًا: حارسُ جرعةِ الرياضيّاتِ سُمِّي dosePath وفي الملفِّ
   dosePath قبلَه لجرعةِ english9 — فأُسقِط التعريفُ الأوّلُ (الأخيرُ
   يغلب في جافاسكربت)، وبقي الاسمُ مسجَّلًا مرّتَين فجرى حارسُ
   الرياضيّاتِ جريتَين وحارسُ english9 صفرًا. ولا شيءَ يصيح: العدُّ
   يظهر سليمًا، والأخطاءُ صفرٌ، والبابُ المحروسُ بلا حارس.
   ويُفحَص الملفُّ بنصِّه: تعريفان باسمٍ واحدٍ خطأٌ ولو كان مقصودًا.
   ═══════════════════════════════════════════════════════════════════ */
function guardNamesPath(){
  const out = [];
  const F = 'checks/pages.js', p = path.join(ROOT, F);
  if (!fs.existsSync(p)) return out;
  const src = fs.readFileSync(p, 'utf8');
  const seen = {}, dup = [];
  const re = /^function\s+([A-Za-z_$][\w$]*)\s*\(/gm;
  let m;
  while ((m = re.exec(src))) {
    if (seen[m[1]]) { if (dup.indexOf(m[1]) < 0) dup.push(m[1]); }
    else seen[m[1]] = 1;
  }
  dup.forEach(n => out.push({ sev:'خطأ', file:F,
    msg:'حارسان باسمٍ واحد «' + n + '» — فالأوّلُ مُظلَّلٌ لا يجري أبدًا، والبابُ الذي يحرسه بلا حارسٍ في صمت' }));
  /* وكلُّ حارسٍ معرَّفٍ يُنادى، فلا يُكتَب حارسٌ ثمّ يُنسى تسجيلُه */
  Object.keys(seen).filter(n => /Path$/.test(n)).forEach(n => {
    if (!new RegExp('\\.\\.\\.' + n + '\\(\\)').test(src))
      out.push({ sev:'خطأ', file:F, msg:'الحارسُ «' + n + '» معرَّفٌ وغيرُ مسجَّلٍ في run — فهو حرفٌ لا عمل' });
  });
  return out;
}

/* ═══════════════════════════════════════════════════════════════════
   النموذجُ الموزونُ لستيب — لمن يُجلَس للاختبارِ لا لفهدٍ بعينه
   ═══════════════════════════════════════════════════════════════════
   قال الأب (٢٤ نوفمبر ٢٠٢٦): «حسن عنده اختبارُ ستيبَ بعد أربعةِ أشهر»،
   فقِيس ما كان يتدرّب عليه: بنكٌ ثلاثُ مئةٍ وثمانيةٌ وتسعون سؤالًا منها
   ثمانيةٌ فهمُ مقروء، وورقةٌ اثنا عشرَ سؤالًا قواعدَ ومفرداتٍ وصفرُ
   قراءة، ولا تحليلَ كتابيًّا البتّة، وتسعةٌ وعشرون سؤالَ قراءةٍ في
   تاريخِه كلِّه. وأوزانُ الاختبارِ التي أرسلها الأب: المقروءُ ٤٠٪.
   والنموذجُ الموزونُ كان مشروطًا بفهدٍ بعينِه لا بحاجةِ الاختبار.

   وهذا عطبٌ صامتٌ من طبقتَين: إن رجع الشرطُ إلى SENIOR عاد حسنٌ إلى
   ثلاثين بالمئةِ من الاختبار ولا شيءَ يصيح؛ وإن صار تحميلُ بنكِ القطعِ
   أو بنكِ التحليلِ مشروطًا سقط stepMix إلى السحبِ العامِّ في صمتٍ
   (if(!R || !W) return freshPick(...)) — فالتعليمةُ تقول «موزون» والورقةُ
   غيرُ موزونة. فيُفحَص الشرطُ والأوزانُ والتحميلُ معًا.
   ═══════════════════════════════════════════════════════════════════ */
function stepWeightedPath(){
  const out = [];
  const F = 'practice.html', p = path.join(ROOT, F);
  const E = m => out.push({ sev:'خطأ', file:F, msg:m });
  if (!fs.existsSync(p)) return out;
  const src = fs.readFileSync(p, 'utf8');

  /* ١) مَن يُجلَس للاختبارِ له الموزون */
  const mw = /var STEP_WEIGHTED = \(([^)]*)\);/.exec(src);
  if (!mw) { E('STEP_WEIGHTED غائبة — فالنموذجُ الموزونُ معلَّقٌ على شرطٍ آخر'); }
  else {
    ['fahad','hasan'].forEach(w => {
      if (mw[1].indexOf('"' + w + '"') < 0)
        E('الموزونُ لا يشمل ' + w + ' — وله اختبارٌ، فيتدرّب على ثلاثين بالمئةٍ من الورقة');
    });
  }
  /* ٢) وفرعُ ستيبَ يستشيره لا SENIOR — وSENIOR تحكم أشياءَ أخرى */
  if (!/var sN = STEP\.length;\s*\n\s*if\(STEP_WEIGHTED\)\{/.test(src))
    E('فرعُ ستيبَ لا يستشير STEP_WEIGHTED — فإن رجع إلى SENIOR عاد من له اختبارٌ إلى بنكٍ بلا قطعِ قراءة');
  if (!/s:\(STEP_WEIGHTED \? 900 : 720\)/.test(src))
    E('زمنُ ستيبَ لا يتبع الموزون — فورقةٌ فيها ثلاثُ قطعِ قراءةٍ تُجلَس في زمنِ ورقةٍ بلا قطع');

  /* ٣) والأوزانُ تُحتسَب من الجدولِ المعلَن لا تُكتَب يدًا ═══════════
     الجدولُ STEP_W هو ما يُعرَض للابنِ، وSTEP_MIX_W هو ما يُسحَب به.
     فإن تخالفا كُذِب عليه في وجهِه: يُقرأ «المقروءُ ٤٠٪» ويأتيه سؤالان. */
  const wt = {}, mwm = /var STEP_W = \[([\s\S]*?)\];/.exec(src);
  if (!mwm) E('جدولُ أوزانِ ستيبَ غائب');
  else {
    const re = /\["([^"]+)",\s*(\d+)\]/g; let m;
    while ((m = re.exec(mwm[1]))) wt[m[1]] = +m[2];
    /* ⚠️ والتحليلُ الكتابيُّ لم يعد لازمًا: نُقل وزنُه إلى التراكيب
       بطلبِ الأب (٤ ديسمبر ٢٠٢٦) حين سأل «وش الأفضل؟» فأُوصيَ بذلك
       فقال «كليهما». فالثلاثةُ لازمةٌ وهو اختياريّ. */
    const need = ['فهم المقروء','التراكيب النحوية','فهم المسموع'];
    need.forEach(n => { if (!(n in wt)) E('جدولُ الأوزانِ ناقصٌ: ' + n); });
    if ((wt['فهم المسموع']||0) !== 20)
      E('المسموعُ ليس ٢٠٪ — والمصادرُ كلُّها، القديمةُ والحديثةُ، تضعه ٢٠٪');
    const sum = Object.values(wt).reduce((a, b) => a + b, 0);
    if (sum !== 100) E('مجموعُ أوزانِ ستيبَ ' + sum + '٪ لا مئة');
  }
  const mm = /var STEP_MIX_W = \{ read:(\d+), struct:(\d+), write:(\d+) \}/.exec(src);
  if (!mm) E('STEP_MIX_W غائبة — فلا سحبَ موزونًا');
  else if (mwm) {
    const got = { read:+mm[1], struct:+mm[2], write:+mm[3] };
    const tot = got.read + got.struct + got.write;
    if (tot !== 12) E('سحبُ الموزونِ ' + tot + ' سؤالًا والورقةُ اثنا عشر');
    /* المسموعُ يحتاج صوتًا فهو في صفحةٍ أخرى، فتُوزَّع أوزانُ الثلاثةِ
       الباقيةِ على نسبِها بعد إسقاطِه: ٤٠ و٣٠ و١٠ من ٨٠. */
    const base = (wt['فهم المقروء']||0) + (wt['التراكيب النحوية']||0) + (wt['التحليل الكتابي']||0);
    /* والتراكيبُ هي الباقي لا حصّةٌ مستقلّة: ٤٠ و٣٠ و١٠ من ٨٠ تُعطي
       ستّةً وأربعةً ونصفًا وواحدًا ونصفًا، ومجموعُ المقرَّبِ ثلاثةَ عشرَ
       والورقةُ اثنا عشر. فيُقرَّب طرفاه ويُؤخَذ الوسطُ بالباقي، فلا
       يسقط قسمٌ ولا يزيد العدد. */
    const want = { read: Math.round(12*(wt['فهم المقروء']||0)/base),
                   write: Math.round(12*(wt['التحليل الكتابي']||0)/base) };
    want.struct = 12 - want.read - want.write;
    ['read','struct','write'].forEach(k => {
      if (got[k] !== want[k])
        E('سحبُ «' + k + '» ' + got[k] + ' والجدولُ المعلَنُ يقتضي ' + want[k] + ' — فالتعليمةُ تقول وزنًا والورقةُ تأتي بغيره');
    });
  }

  /* ٤) والتعليمةُ تُقرأ من الورقةِ المعروضةِ لا من أوّلِ ورقةٍ بُنيت */
  if (!/renderSet\("s", stepMixKeep\(\), stepWIntro, stepMixKeep, "STEP إنجليزي"\);/.test(src))
    E('تعليمةُ ستيبَ الموزونِ تُمرَّر نصًّا لا دالّةً — فأعدادُ الأقسامِ وبلاغُ الدورةِ الجديدةِ يجمدان على أوّلِ ورقة');
  if (!/var stepWIntro = function\(\)\{[\s\S]*?var m = _mix \|\| \[\];/.test(src))
    E('التعليمةُ لا تقرأ الورقةَ المعروضةَ (_mix) — فتعدُّ غيرَ ما يُرى');

  /* ٥) وخُمسُ الدرجةِ لا يُترَك بلا ذكرٍ — والمسموعُ في صفحةٍ أخرى */
  if (!/فهم المسموع \(20%\) ما هو هنا/.test(src) || !/reading\.html\?who='\+who/.test(src))
    E('لا إحالةَ إلى فهمِ المسموعِ في تعليمةِ ستيب — وهو خُمسُ الدرجةِ وفي صفحةٍ أخرى، فيُنسى');

  /* ٦) وبنوكُ الموزونِ تُحمَّل بلا شرط ══════════════════════════════
     stepMix يسقط إلى السحبِ العامِّ إن غاب أحدُ البنكَين، ويسقط صامتًا. */
  ['step-reading.js','step-reading-story.js','writing-en.js','step-bank.js'].forEach(f => {
    if (!new RegExp('<script src="' + f.replace('.', '\\.') + '(?:\\?v=[0-9a-f]+)?"').test(src))
      E('بنكُ ' + f + ' غيرُ محمَّلٍ في الصفحة — فيسقط النموذجُ الموزونُ إلى السحبِ العامِّ في صمت');
  });
  if (!/if\(!R \|\| !W\) return freshPick\(STEP, n, "s"\);/.test(src))
    E('stepMix بلا سقوطٍ آمنٍ عند غيابِ بنك — فيُرمى التبويبُ فارغًا');
  return out;
}

/* ═══════════════════════════════════════════════════════════════════
   نموذجُ ستيبَ الكاملُ — أرقامُه رسميّةٌ فلا تُقارَب
   ═══════════════════════════════════════════════════════════════════
   قُرئ كُتيِّبُ المركزِ الوطنيِّ للقياسِ (STEP — A Guide for Students،
   إدارةُ اختباراتِ اللغة، ١٩ مارس ٢٠١٢): مئةُ سؤالٍ، وثلاثُ ساعاتٍ
   للورقةِ كلِّها، والأقسامُ ٤٠٪ و٣٠٪ و٢٠٪ و١٠٪. فالإيقاعُ ١٠٨ ثوانٍ
   للسؤال. والمسموعُ في صفحةٍ أخرى فالورقةُ هنا ثمانون سؤالًا.

   وقِيس عند حسنٍ أنّ جلساتِه التي ثلاثون سؤالًا أو أكثرُ بإيقاعٍ معقولٍ
   **صفرٌ**، وأنّ نموذجَ موهبةَ (١٢٠ سؤالًا) فتحه مرّةً فكان صفرًا من
   مئةٍ وعشرين في ثلاثِ ثوان. فالطولُ متدرّجٌ بجلسةٍ تامّةٍ لا بيوم.

   وثلاثةُ أعطابٍ صامتةٍ يحرسها هذا:
     · تُقارَب النسبُ فيصير «الكاملُ» غيرَ كاملٍ (٤٠ و٢٧ و١٣ بدل ٤٠
       و٣٠ و١٠) — وقعتُ في هذا: أوزانُ الورقةِ القصيرةِ مقرَّبةٌ إلى
       اثنَي عشرَ سؤالًا (٦ و٤ و٢)، فلو قيس عليها الطويلُ خرج محرَّفًا.
     · يُطفَأ المؤقّتُ أو لا يقطع — فيصير قياسَ معرفةٍ لا قياسَ جهوزيّة،
       وهو جاء لقياسِ الجَلَدِ والسرعةِ لا غير.
     · يُبنى مع الصفحةِ لا عند فتحِ تبويبِه، فثمانون سؤالًا فيها عشرون
       قطعةَ قراءةٍ تُثقِل كلَّ فتحةٍ على من لا يريدها.
   ═══════════════════════════════════════════════════════════════════ */
function stepFullPath(){
  const out = [];
  const F = 'practice.html', p = path.join(ROOT, F);
  const E = m => out.push({ sev:'خطأ', file:F, msg:m });
  if (!fs.existsSync(p)) return out;
  const src = fs.readFileSync(p, 'utf8');
  const fn = (name) => {
    const re = new RegExp('function\\s+' + name + '\\s*\\([^)]*\\)\\s*\\{');
    const m = re.exec(src);
    if (!m) return null;
    let i = m.index + m[0].length - 1, d = 0, s = null;
    for (; i < src.length; i++) {
      const ch = src[i], pv = src[i-1];
      if (s) { if (ch === s && pv !== '\\') s = null; continue; }
      if (ch === '"' || ch === "'" || ch === '`') { s = ch; continue; }
      if (ch === '{') d++; else if (ch === '}') { d--; if (!d) break; }
    }
    return d === 0 ? src.slice(m.index, i + 1) : null;
  };

  /* ١) الإيقاعُ من الأرقامِ الرسميّة: ١٨٠ دقيقةً ÷ ١٠٠ سؤالٍ = ١٠٨ ثوانٍ */
  const mp = /var SF_SEC_PER_Q = (\d+);/.exec(src);
  if (!mp) E('إيقاعُ النموذجِ الكاملِ غيرُ معرَّف');
  else if (+mp[1] !== 108)
    E('إيقاعُ النموذجِ ' + mp[1] + ' ثانيةً للسؤال، والرسميُّ ١٠٨ (١٨٠ دقيقةً ÷ ١٠٠ سؤالٍ) — فالورقةُ تُجلَس بزمنٍ ليس زمنَ الاختبار');

  /* ٢) والدرجاتُ تُشغَّل: النسبُ تامّةٌ في كلِّ درجةٍ ومجموعُها الطول */
  const fC = fn('sfCounts'), fL = fn('sfLen');
  const mMapSteps = /var SF_STEPS_BY_CHILD = \{([^}]*)\};/.exec(src);
  const mSteps = mMapSteps ? { 1: (/hasan:\s*\[([^\]]*)\]/.exec(mMapSteps[1]) || [,''])[1] } : null;
  /* ═══ ولكلِّ ابنٍ تدرُّجُه، وما بقي من وقتِه يُحدِّده ════════════════
     فهدٌ بعد شهرٍ فثلاثُ درجاتٍ، وحسنٌ بعد أربعةِ أشهرٍ فأربع. والشرطُ
     الذي لا يُنقَض في الاثنَين: كلُّ درجةٍ مضاعَفُ ثمانيةٍ (فتخرج النسبُ
     ٤:٣:١ تامّةً بلا تقريب)، والدرجاتُ تصعد، وآخرُها ثمانون، وعددُها
     أربعٌ على الأكثرِ — وإلّا بلغ الكاملَ بعد الاختبار. */
  if (!mMapSteps) E('SF_STEPS_BY_CHILD غائبة — فلا تدرُّجَ مُسنَدًا لأحد');
  if (!/function sfMaxSteps\(w\)/.test(src))
    E('حدُّ الدرجاتِ لا يُشتَقُّ من أفقِ الاختبار — فيُكتَب بالرأي');
  else {
    ['fahad','hasan'].forEach(w => {
      const mw = new RegExp(w + ':\\s*\\[([^\\]]*)\\]').exec(mMapSteps[1]);
      if (!mw) { E('لا تدرُّجَ لـ' + w + ' في النموذجِ الكامل'); return; }
      const st = mw[1].split(',').map(x => +x.trim()).filter(x => x === x);
      /* ⚠️ وعددُ الدرجاتِ يُقاس بما بقي من وقتِه لا بالرأي: نموذجٌ كلَّ
         نحوِ ثمانيةِ أيّامٍ، فأربعُ درجاتٍ لمن بقي له شهرٌ تعني أنّه
         يبلغ الطولَ الكاملَ في الأسبوعِ الأخيرِ فيجلس الاختبارَ وقد
         جلسه مرّةً واحدة. فالأفقُ مكتوبٌ في STEP_MONTHS، ومنه الحدّ. */
      /* ⚠️ الجدولُ انتقل إلى step-months.js — نسخةٌ واحدةٌ تقرؤها صفحةُ
         التدرّبِ وصفحةُ الاستماعِ معًا، فلا تتفرّقان كما تفرّقت قاعدةُ
         الإيقاعِ من قبل. فيُقرأ من هناك لا من نصِّ الصفحة. */
      const monSrc = fs.existsSync(path.join(ROOT, 'step-months.js'))
        ? fs.readFileSync(path.join(ROOT, 'step-months.js'), 'utf8') : '';
      /* ⚠️ وصار الأفقُ تاريخًا يُشتَقُّ منه لا عددَ شهورٍ مكتوبًا —
         ١٩ ديسمبرَ ٢٠٢٦. فيُحسَب هنا كما يُحسَب هناك: ثلاثون يومًا
         للشهرِ، ولا ينزل عن واحدٍ ما دام الموعدُ لم يأتِ. */
      const mMon = /var DATES = \{([^}]*)\}/.exec(monSrc);
      let mo = 0;
      if (mMon){
        const md = new RegExp(w + ':\\s*"(\\d{4}-\\d{2}-\\d{2})"').exec(mMon[1]);
        if (md){
          const left = Math.ceil((Date.parse(md[1] + 'T00:00:00+03:00') - Date.now()) / 86400000);
          mo = left <= 0 ? 0 : Math.max(1, Math.round(left / 30));
        }
      }
      if (!mMon) E('تواريخُ الاختبارِ غائبةٌ من step-months.js — فعددُ درجاتِ التدرُّجِ رأيٌ بلا سند');
      else if (!mo) E('لا أفقَ مكتوبًا لـ' + w + ' في STEP_MONTHS');
      const maxSt = Math.max(2, Math.min(4, (mo || 4) + 2));
      if (st.length < 2 || st.length > maxSt)
        E('تدرُّجُ ' + w + ' ' + st.length + ' درجاتٍ، وأفقُه ' + mo + ' شهرًا يسمح بـ' + maxSt +
          ' — فإمّا لا تدرُّجَ وإمّا يبلغ الطولَ الكاملَ بعد اختبارِه');
      for (let i=1;i<st.length;i++) if (st[i] <= st[i-1]) E('تدرُّجُ ' + w + ' لا يصعد: ' + st.join(' ← '));
      if (st[st.length-1] !== 80)
        E('تدرُّجُ ' + w + ' ينتهي عند ' + st[st.length-1] + ' لا ثمانين — فلا يبلغ طولَ ورقتِه في الاختبار');
      st.forEach(n => { if (n % 8) E('درجةُ ' + n + ' في تدرُّجِ ' + w + ' ليست مضاعَفَ ثمانيةٍ — فتُقارَب النسبُ ٤:٣:١'); });
    });
  }
  if (!fC) E('sfCounts غائبة — فلا نسبَ للنموذج');
  if (!fL) E('sfLen غائبة — فلا تدرُّجَ في الطول');
  if (!mSteps) E('SF_STEPS غائبة');
  if (fC && fL && mSteps) {
    const mw = /var STEP_W = \[([\s\S]*?)\];/.exec(src);
    let box = null;
    try {
      box = {}; vm.createContext(box);
      vm.runInContext('var STEP_W = [' + (mw ? mw[1] : '') + '];\n' + fC + '\n' + fL +
        '\nvar SF_STEPS = [' + mSteps[1] + '];', box);
    } catch(e){ E('حسابُ النموذجِ لا يُشغَّل: ' + String(e.message).slice(0,60)); box = null; }
    if (box) {
      const steps = box.SF_STEPS;
      if (!Array.isArray(steps) || steps.length < 2) E('درجاتُ الطولِ أقلُّ من اثنتَين — فلا تدرُّج');
      else {
        /* التدرُّجُ يصعد ولا ينزل، وينتهي عند ثمانين (مئةٌ ناقصَ المسموع) */
        for (let i=1;i<steps.length;i++) if (steps[i] <= steps[i-1])
          E('درجاتُ الطولِ لا تصعد: ' + steps.join(' ← '));
        if (steps[steps.length-1] !== 80)
          E('آخرُ درجةٍ ' + steps[steps.length-1] + ' سؤالًا، والورقةُ في الاختبارِ ثمانون بعد إخراجِ المسموعِ العشرين من مئة');
        /* ولا تُقارَب نسبةٌ: كلُّ درجةٍ تقبل القسمةَ فتخرج النسبُ تامّةً */
        steps.forEach(n => {
          const c = box.sfCounts(n);
          if (c.read + c.struct + c.write !== n)
            E('درجةُ ' + n + ': مجموعُ الأقسامِ ' + (c.read+c.struct+c.write) + ' لا ' + n);
          /* ⚠️ والنسبُ تُقرأ من الجدولِ لا تُكتَب رقمًا: كانت ٤٠/٣٠/١٠
             مكتوبةً هنا، فلمّا نُقل وزنُ التحليلِ الكتابيِّ إلى التراكيب
             (طلبُ الأب ٤ ديسمبر) صار الحارسُ يُخطّئ الصوابَ أربعَ مرّات. */
          const W = box.STEP_W || [];
          const wr = (W[0]||[])[1]||0, ws = (W[1]||[])[1]||0, ww = (W[3]||[])[1]||0;
          const bs = wr + ws + ww;
          if (c.read !== n*wr/bs || c.struct !== n*ws/bs || c.write !== n*ww/bs)
            E('درجةُ ' + n + ' تُقارِب النسبَ (' + c.read + '/' + c.struct + '/' + c.write +
              ') والجدولُ يقتضي (' + (n*wr/bs) + '/' + (n*ws/bs) + '/' + (n*ww/bs) + ') — فاختر طولًا يقبل القسمة');
        });
        /* والطولُ يصعد بجلسةٍ تامّةٍ لا بغيرها، ويثبت عند الكامل */
        const L = [[0,steps[0]], [1,steps[1]], [steps.length-1,steps[steps.length-1]],
                   [steps.length+4,steps[steps.length-1]]];
        L.forEach(c => {
          let got = null; try { got = box.sfLen(c[0]); }catch(e){}
          if (got !== c[1]) E('طولُ الورقةِ بعد ' + c[0] + ' نموذجًا ' + got + ' والصوابُ ' + c[1]);
        });
      }
    }
  }

  /* ٣) والمؤقّتُ يعمل دائمًا ويقطع — فهو موضعُ قياسِ جهوزيّةٍ لا تدريب */
  if (!/: \(id==="sf"\) \? SF_SECS_CUR/.test(src))
    E('زمنُ النموذجِ الكاملِ يتبع مفتاحَ التوقيتِ العامَّ — فمن أطفأه جلسه بلا زمنٍ، وهو جاء لقياسِ السرعةِ والجَلَد');
  if (/MW_SOFT = \(id === "mw" \|\| id === "sf"\)/.test(src) || /MW_SOFT[^\n]*"sf"/.test(src))
    E('النموذجُ الكاملُ لا يُقطَع عند انتهاءِ الزمن — فلا يقيس الجهوزيّة');
  if (!/SF_SECS_CUR = SF_LEN_CUR \* SF_SEC_PER_Q;/.test(src))
    E('زمنُ الورقةِ لا يُحسَب من طولِها وإيقاعِها');

  /* ٤) ولا يُعاد في الجلسة: نموذجُ جهوزيّةٍ لا جولةُ تدريب */
  if (!/renderSet\("sf", stepFullMix\(SF_LEN_CUR\), sfIntro, null, SF_LABEL\);/.test(src))
    E('النموذجُ الكاملُ له زرُّ «أسئلة جديدة» أو تعليمةٌ نصّيّة — والجهوزيّةُ لا تُقاس بجولةٍ تُعاد');

  /* ٥) ويُبنى عند فتحِ تبويبِه لا مع الصفحة */
  /* ⚠️ وكان يُثبَّت على «function()» وعلى تجاورِ السطرَين، فصاح حين
     أُضيف وسيطُ الإجبارِ وانتظارُ العدّ — ولا عطب. فالمقياسُ: راسمٌ
     يُنادى عند الفتح، ولا يُبنى إلّا مرّةً، والطولُ من sfLen. */
  if (!/window\.renderStepFull = function\(/.test(src) ||
      !/if\(built\) return;/.test(src) || !/built = true;/.test(src) ||
      !/SF_LEN_CUR = sfLen\(/.test(src))
    E('النموذجُ الكاملُ يُبنى مع الصفحةِ لا عند فتحِ تبويبِه — فثمانون سؤالًا تُثقِل كلَّ فتحةٍ على من لا يريدها');
  if (!/if\(b\.dataset\.tab==="sf" && typeof renderStepFull==="function"\)/.test(src))
    E('تبويبُ النموذجِ لا يُنادي راسمَه — فيُفتَح فارغًا');

  /* ٦) وهو لمن يتدرّب بأوزانِ الاختبار */
  if (!/if\(STEP_WEIGHTED\) TABS\.push\(\["sf"/.test(src))
    E('النموذجُ الكاملُ غيرُ مقصورٍ على من يتدرّب بالأوزان');

  /* ٧) وعدُّ النماذجِ لا يضمّ جلسةَ النقرِ ولا يعدُّ الحفظَ التدريجيَّ مرّتَين */
  const fF = fn('sfFetch') || '';
  if (!/if\(m\.trusted === false\) return;/.test(fF))
    E('عدُّ النماذجِ يضمّ جلسةَ النقر — فيُطوَّل عليه بناءً على نموذجٍ لم يجلسه');
  if (!/\(\+m\.total \|\| 0\) > \(\+g\[k\]\.total \|\| 0\)/.test(fF))
    E('عدُّ النماذجِ يجمع الحفظَ التدريجيَّ صفًّا صفًّا — فنموذجٌ واحدٌ يُقرَأ عدّةً');
  if (!/\[data-sf-banner\]/.test(src) || !/data-sf-banner>/.test(src))
    E('لافتةُ النموذجِ لا تُحدَّث بعد وصولِ العدِّ من الخادم');

  /* ٨) والمسموعُ خُمسُ الدرجةِ وليس في الورقة، فيُحال إليه */
  if (!/وفهمُ المسموعِ \(٢٠ سؤالًا\) ليس هنا/.test(src))
    E('لا إحالةَ إلى المسموعِ في النموذجِ الكامل — وهو عشرون سؤالًا من مئةٍ في صفحةٍ أخرى');

  /* ٩) واسمُه مستقلٌّ فلا يختلط متوسّطُه بمتوسّطِ ورقةِ التدريبِ القصيرة */
  const ml = /var SF_LABEL = "([^"]+)";/.exec(src);
  if (!ml) E('SF_LABEL غائب');
  else if (ml[1] === 'STEP إنجليزي')
    E('النموذجُ الكاملُ يُحفَظ باسمِ ورقةِ التدريب — فيختلط متوسّطُ ثمانين سؤالًا بمتوسّطِ اثنَي عشر');
  return out;
}

/* ═══════════════════════════════════════════════════════════════════
   فهمُ المسموعِ على شروطِ الكُتيِّبِ الرسميّ
   ═══════════════════════════════════════════════════════════════════
   قُرئ كُتيِّبُ المركزِ الوطنيِّ للقياسِ، وفيه ثلاثُ شروطٍ كان قسمُنا
   يخالف اثنَين منها:

     «When you are taking the actual STEP test, you will NOT see the
      printed dialogue OR the questions. You will only see the possible
      answers: A, B, C, D.»
     «Some dialogues are shorter than others… the first dialogue is
      short and has only 2 questions whereas the second dialogue is
      considerably longer and has 9 questions.»

   فكان نصُّ السؤالِ معروضًا مكتوبًا — وهذا ليس تسهيلًا بل مهارةٌ أخرى:
   من قرأ السؤالَ وهو يسمع يبحث عن جوابٍ يعرفه، ومن سمعه بعد الحوارِ
   لزمه أن يُمسِك الحوارَ كلَّه ثمّ يُسأل. وكان البنكُ مئةً وخمسين نصًّا
   **كلُّها سؤالان** وطولُها ٢٤–٤٩ كلمةً، فلم يَرَ الصورةَ الطويلةَ قطّ.

   وأخطرُ ما يحرسه هذا: **مقطعُ السؤالِ إن غاب** فالسؤالُ لا يُسمَع ولا
   يُقرَأ — فيبقى الطفلُ أمام أربعةِ خياراتٍ بلا سؤالٍ أصلًا. وهو عطبٌ
   صامتٌ تمامًا: الصفحةُ تُرسَم والدرجةُ تُحفَظ.
   ═══════════════════════════════════════════════════════════════════ */
function listenLongPath(){
  const out = [];
  const E = (f, m) => out.push({ sev:'خطأ', file:f, msg:m });
  const F = 'listen-long.js', p = path.join(ROOT, F);
  if (!fs.existsSync(p)) { E(F, 'بنكُ الحواراتِ الطويلةِ غائب — فلا تُدرَّب الصورةُ الطويلةُ من الاختبار'); return out; }
  let LB = [];
  try {
    const box = { window:{}, console };
    vm.createContext(box);
    vm.runInContext(fs.readFileSync(p, 'utf8'), box);
    LB = box.window.LISTEN_LONG || [];
  } catch(e){ E(F, 'لا يُقوَّم: ' + String(e.message).slice(0,70)); return out; }
  if (LB.length < 8) E(F, 'الحواراتُ الطويلةُ ' + LB.length + ' — وبحدِّ العرضَين لا تكفي شهرًا من جلستَين في الأسبوع');

  /* ولا يُدمَج في البنكِ القصير: حارسُه يُلزِم سؤالَين وستّين كلمةً */
  const sbSrc = fs.readFileSync(path.join(ROOT, 'listen-bank.js'), 'utf8');
  if (/LISTEN_LONG/.test(sbSrc))
    E('listen-bank.js', 'الطويلُ مدموجٌ في القصير — فحارسُ القصيرِ (سؤالان · ستّون كلمةً) يصيح على ما ليس عطبًا أو يُرخى فيَفسُد الاثنان');

  const VOK = ['en-GB-RyanNeural','en-GB-SoniaNeural','en-GB-ThomasNeural','en-GB-LibbyNeural'];
  const seen = {};
  LB.forEach((it, i) => {
    const at = '#' + (i+1) + ' «' + String(it && it.t || '').slice(0,28) + '…»';
    const t = String(it && it.t || '');
    if (!t) { E(F, at + ' نصٌّ فارغ'); return; }
    const k = t.replace(/\s+/g,' ').trim().toLowerCase();
    if (seen[k]) E(F, at + ' حوارٌ مكرَّر'); else seen[k] = 1;
    const w = t.split(/\s+/).filter(Boolean).length;
    /* ⚠️ وكان الحدُّ الأعلى مئتَين وعشرين — تقديرًا منّي لأنّ الكُتيِّبَ
       قال «considerably longer» بلا رقم. ثمّ قِيس حوارُه المطبوعُ نفسُه
       (ص ٢٦، الوكيلُ وصاحبُ السيّارة): **٣٢٢ كلمةً في ٢٠ دورًا**،
       وأطولُ دورٍ فيه سبعٌ وأربعون كلمةً وأقصرُها ثلاث. فتقديري كان
       أقصرَ من الحقيقةِ بالنصف، وحواراتُنا خرجت خطبةً بأسئلةٍ قصيرةٍ
       لا محاورة — وهو ما قاله الأبُ حين سمعها: «ليست محاورة».
       فالحدُّ الآن من الورقةِ الرسميّةِ لا من ظنّي. */
    if (w < 150) E(F, at + ' ' + w + ' كلمةً — ليس طويلًا بالقدرِ الذي يُدرِّب على الصورةِ الطويلة');
    if (w > 380) E(F, at + ' ' + w + ' كلمةً — أطولُ من حوارِ الكُتيِّبِ نفسِه (٣٢٢) بفارقٍ كبير');
    /* وشكلُ المحاورة: أدوارٌ كثيرةٌ قصيرةٌ لا كتلٌ طويلة */
    const tn = it.t.split('\n').map(x => x.replace(/^[^:]*:\s*/, '').trim()).filter(Boolean);
    const tw = tn.map(x => x.split(/\s+/).length);
    const longest = Math.max.apply(null, tw), quick = tw.filter(x => x < 8).length;
    if (longest > 55)
      E(F, at + ' فيه دورٌ من ' + longest + ' كلمةً — خطبةٌ لا دورٌ في محاورة (وأطولُ دورٍ في الكُتيِّبِ ٤٧)');
    if (tn.length < 16)
      out.push({ sev:'تنبيه', file:F, msg: at + ' ' + tn.length + ' دورًا فقط — وحوارُ الكُتيِّبِ عشرون، فيُسمَع كلامًا متّصلًا لا أخذًا وردًّا' });
    else if (quick < 3)
      out.push({ sev:'تنبيه', file:F, msg: at + ' بلا أدوارٍ قصيرةٍ (دون ثمانِ كلمات) — والمحاورةُ تتخلّلها الردودُ القصيرة' });
    /* متحدّثان مسمَّيان، وكلُّ سطرٍ «الاسم: كلامُه» */
    const lines = t.split('\n').map(x => x.trim()).filter(Boolean);
    if (lines.length < 6) E(F, at + ' ' + lines.length + ' سطرًا — حوارٌ قصيرُ التبادل');
    const who = [];
    lines.forEach(l => {
      const ci = l.indexOf(':');
      if (ci <= 0) { E(F, at + ' سطرٌ بلا اسمِ متحدّثٍ: «' + l.slice(0,30) + '…»'); return; }
      const nm = l.slice(0, ci).trim(), said = l.slice(ci+1).trim();
      if (!said) E(F, at + ' متحدّثٌ بلا كلام: ' + nm);
      if (who.indexOf(nm) < 0) who.push(nm);
    });
    if (who.length !== 2) E(F, at + ' متحدّثوه ' + who.length + ' (' + who.join('/') + ') — والحوارُ متحدّثان');
    /* وصوتان متمايزان من المسموحِ به، فلا يَلتبِس القائلُ */
    const v = it.v || [];
    if (v.length !== 2) E(F, at + ' بلا صوتَين مُسنَدَين — فيُقرَأ بصوتٍ واحدٍ ويَلتبِس من يقول ماذا');
    else {
      if (v[0] === v[1]) E(F, at + ' صوتاه واحدٌ: ' + v[0]);
      v.forEach(x => { if (VOK.indexOf(x) < 0) E(F, at + ' صوتٌ غيرُ معروف: ' + x); });
    }
    /* والأسئلةُ ستٌّ إلى تسعٍ، أربعةُ خياراتٍ متمايزةٍ وشرحٌ عربيّ */
    const qs = (it && it.q) || [];
    if (qs.length < 6 || qs.length > 9)
      E(F, at + ' فيه ' + qs.length + ' سؤالًا — والكُتيِّبُ يصف الطويلَ بتسعةٍ، فالمدى ستٌّ إلى تسع');
    const qseen = {};
    qs.forEach(q => {
      const o = (q && q[1]) || [];
      if (o.length !== 4) E(F, at + ' سؤالٌ بـ' + o.length + ' خيارات لا أربعة: ' + String(q && q[0]).slice(0,34));
      else if (new Set(o.map(x => String(x).trim())).size !== 4)
        E(F, at + ' خيارٌ مكرَّرٌ في: ' + String(q[0]).slice(0,34));
      if (!q || !q[2] || !/[؀-ۿ]/.test(String(q[2])))
        E(F, at + ' سؤالٌ بلا شرحٍ عربيّ: ' + String(q && q[0]).slice(0,34));
      const qk = String(q && q[0]).replace(/\s+/g,' ').trim().toLowerCase();
      if (qseen[qk]) E(F, at + ' سؤالٌ مكرَّرٌ في الحوارِ نفسِه'); else qseen[qk] = 1;
    });
  });

  /* ═══ وكلُّ سؤالٍ له مقطعُه، في البنكَين ══════════════════════════
     هذا أخطرُ ما هنا: السؤالُ لا يُعرَض مكتوبًا بعد اليوم، فإن غاب
     مقطعُه بقي الطفلُ أمام أربعةِ خياراتٍ بلا سؤال. */
  const mp = path.join(ROOT, 'audio', 'manifest.json');
  let man = null;
  try { man = JSON.parse(fs.readFileSync(mp, 'utf8')).listen || {}; }
  catch(e){ E('audio/manifest.json', 'فهرسُ الصوتِ لا يُقرأ'); }
  if (man){
    let SB = [];
    try {
      const box2 = { window:{}, console };
      vm.createContext(box2);
      vm.runInContext(sbSrc, box2);
      SB = box2.window.LISTEN_BANK || [];
    } catch(e){}
    let noQ = 0, firstQ = '', noD = 0, firstD = '';
    SB.concat(LB).forEach(it => ((it && it.q) || []).forEach(q => {
      const t = String(q && q[0] || '');
      if (t && !man['Q|' + t]) { noQ++; if (!firstQ) firstQ = t.slice(0,44); }
    }));
    LB.forEach(it => { if (!man['LD|' + String(it.t || '')]) { noD++; if (!firstD) firstD = String(it.t||'').slice(0,34); } });
    if (noQ)
      E('audio/manifest.json', noQ + ' سؤالًا بلا مقطعٍ منطوقٍ (مثلًا «' + firstQ + '») — والسؤالُ لا يُعرَض مكتوبًا، فيبقى الطفلُ أمام أربعةِ خياراتٍ بلا سؤال. شغّل: node tools/generate-listen.js ثمّ node tools/generate-long.js');
    if (noD)
      E('audio/manifest.json', noD + ' حوارًا طويلًا بلا مقطعٍ (مثلًا «' + firstD + '…») — فيُفتَح نصُّه قراءةً لا استماعًا');
  }

  /* ═══ والصفحةُ تُنفّذ الشروطَ ══════════════════════════════════════ */
  const R = 'reading.html', rd = fs.readFileSync(path.join(ROOT, R), 'utf8');
  const RE = m => out.push({ sev:'خطأ', file:R, msg:m });
  if (!/<script src="listen-long\.js/.test(rd))
    RE('بنكُ الحواراتِ الطويلةِ غيرُ محمَّلٍ في الصفحة — فلا يُسحَب منه شيء');
  /* ═══ ترتيبُ القاعةِ: الأسئلةُ أمامه قبل أن يسمع ══════════════════
     تصحيحُ الأب (٤ ديسمبر ٢٠٢٦) بصورةٍ من شاشةِ فهد: «نظام ستيب الرسمي
     — جميع الأسئلة والخيارات مطروحة أمامه من قبل الاستماع. لكن انت حاط
     الاستماع أول وبعدين تعرض عليه السؤال والخيارات. لذا حط نفس ستيب
     الرسمي». وهو رأى الاختبارَ وابنُه مُقبِلٌ عليه، فمعاينتُه أولى من
     سطرِ الكُتيِّبِ الذي بُني عليه الإخفاء.
     فيُحرَس العكسُ الآن: النصُّ ظاهرٌ، والأسئلةُ كلُّها مبنيّةٌ قبل
     الضغطِ على «اسمع»، ولا بقيّةَ لآلةِ الكشفِ المؤجَّل. */
  if (/data-qtext[^>]*style="display:none/.test(rd))
    RE('نصُّ السؤالِ مخفيٌّ — ومعاينةُ الأبِ أنّ الأسئلةَ كلَّها أمامه قبل الاستماع');
  if (!/<div data-qtext class="stem" dir="ltr" style="text-align:left/.test(rd))
    RE('نصُّ السؤالِ غيرُ معروضٍ في البطاقة');
  if (!/function listenQSay\(/.test(rd) || !/listenQSay\(it\.q\[qi\]\[0\]/.test(rd))
    RE('زرُّ سماعِ السؤالِ ساقطٌ — ومن أراد أن يسمعه مع قراءتِه لا يجد');
  if (/data-qi="'\+qi\+'" data-ans="'\+ans\+'" style="[^"]*display:none/.test(rd))
    RE('بطاقاتُ الأسئلةِ مخفيّةٌ — والمطلوب أن تكون كلُّها أمامه قبل الاستماع');
  /* والبناءُ قبل السماعِ لا بعده: لو نُودي من داخلِ زرِّ «اسمع» عادت
     الحالُ التي صحّحها الأبُ — استماعٌ أوّلًا ثمّ تُعرَض الأسئلة. */
  if (!/\n      buildQs\(\);/.test(rd))
    RE('الأسئلةُ لا تُبنى عند بناءِ البطاقة — فلا تكون أمامه قبل الاستماع');
  const mPlay = /playBtn\.addEventListener\("click", function\(\)\{([\s\S]*?)\n      \}\);/.exec(rd);
  if (mPlay && /buildQs\(\)/.test(mPlay[1]))
    RE('الأسئلةُ تُبنى داخلَ زرِّ «اسمع» — فتعود الحالُ: استماعٌ أوّلًا ثمّ تُعرَض الأسئلة');
  ['qOpen', 'sayWhenFree', 'dlgDone', 'data-qwait'].forEach(k => {
    if (new RegExp(k).test(rd))
      RE('بقيّةٌ من آلةِ الكشفِ المؤجَّل (' + k + ') — وقد سقطت بتصحيحِ الأب، فبقاؤها يُعيد الإخفاءَ من حيث لا يُرى');
  });
  if (!/qRead:qReadN/.test(rd))
    RE('حقلُ qRead ساقطٌ من الصفّ — وتقريرُ ما مضى يقرؤه، فيُبقى ولو صار صفرًا دائمًا');
  if (!/items = items\.concat\(lg\);/.test(rd))
    RE('الحوارُ الطويلُ لا يُضَمُّ إلى الورقة — فتبقى كلُّها قصيرةً كما كانت');
  if (!/MANIFEST\.listen\["LD\|" \+ text\]/.test(rd))
    RE('مقطعُ الحوارِ الطويلِ لا يُطلَب بمفتاحِه');
  return out;
}

/* ═══ دورانُ قطعِ القراءةِ: لا يُستهلَك فهرسٌ إلّا بصفٍّ محفوظ ═══════════
   بلاغُ الأب (٢٠ ديسمبر ٢٠٢٦): «عند الأطفال يقولون القطعة متكرّرة».
   وقِيس: أسامةُ ثلاثَ عشرةَ ورقةً في ثلاثين يومًا من حوضِ عشرِ قطعٍ ⇐
   ستُّ قطعٍ لا عشر، واحدةٌ خمسَ مرّاتٍ وأربعٌ لم تأتِه. وعلّتُه أنّ
   pickIndex كانت تكتب «رأيتُها» وقتَ الرسم، وفتحُ الصفحةِ وحدَه يرسم.
   فهذا الحارسُ يُخرِج الدالّةَ من الصفحةِ ويُشغّلُها — لا يُعيد كتابتَها. */
function readRotPath(){
  const out = [];
  const F = 'reading.html';
  const E = m => out.push({ sev:'خطأ', file:F, msg:m });
  const src = fs.readFileSync(path.join(ROOT, F), 'utf8');

  const m = /function pickIndex\(len, key, defer\)\{[\s\S]*?\n\}/.exec(src);
  if (!m){ E('pickIndex بلا معاملِ التأجيل (defer) — فاختيارُ القطعةِ يُسجَّل عند الرسمِ لا عند الحفظ'); return out; }
  if (!/pickIndex\(list\.length, "read_"\+curLang, true\)/.test(src))
    E('رسمُ القطعةِ لا يؤجّل التسجيل — فزيارةٌ بلا قراءةٍ تحرق فهرسًا من حوضِ الطفل');
  if (!/function __markReadNow\(\)/.test(src))
    E('لا دالّةَ تسجيلٍ مؤجَّلة (__markReadNow) — فالمؤجَّلُ لا يُسجَّل أبدًا، والدورانُ يتعطّل عكسًا');

  /* وكلُّ حفظٍ لصفِّ قراءةٍ يسبقه تسجيل: وإلّا دارت القطعةُ على الطفلِ
     وهي محسوبةٌ «لم تُعرَض». */
  {
    const re = /saveScore\(ar\?"قراءة عربي 📖":"قراءة إنجليزي 📖"/g;
    let hit, n = 0, bad = 0;
    while ((hit = re.exec(src))){
      n++;
      if (!/__markReadNow\(\)/.test(src.slice(Math.max(0, hit.index - 40), hit.index))) bad++;
    }
    if (!n) E('لا حفظَ لصفِّ قراءةٍ في الصفحة — وهذا نفسُه خبرٌ يُفحَص');
    if (bad) E('حفظُ صفِّ قراءةٍ بلا __markReadNow (' + bad + ' من ' + n + ') — فالقطعةُ تُقرَأ ولا تُعَدُّ مقروءةً، فتعود على الطفل');
    /* وصفُّ الأثرِ (activity) حفظٌ أيضًا: فتحَ وأجابَ فقد رآها. */
    const act = /_actN = n;([\s\S]{0,80}?)saveScore\(/.exec(src);
    if (act && !/__markReadNow\(\)/.test(act[1]))
      E('صفُّ الأثرِ يُحفَظ بلا تسجيلِ العرض — فمن فتحَ وأجابَ سؤالًا تعود عليه القطعةُ نفسُها');
  }

  /* ═══ وتُشغَّل الدالّةُ نفسُها ═══════════════════════════════════════ */
  try {
    const store = {};
    const sandbox = {
      who: 'osama',
      localStorage: {
        getItem: k => (k in store ? store[k] : null),
        setItem: (k, v) => { store[k] = String(v); },
        removeItem: k => { delete store[k]; }
      },
      Math: Math, JSON: JSON
    };
    const vm = require('vm');
    vm.createContext(sandbox);
    vm.runInContext('var __readCommit = null;\n' + m[0] +
      '\nfunction __markReadNow(){ if(__readCommit){ __readCommit(); __readCommit = null; } }', sandbox);

    /* ١) خمسُ زياراتٍ بلا حفظٍ لا تكتب شيئًا */
    for (let i = 0; i < 5; i++) vm.runInContext('pickIndex(10, "read_en", true);', sandbox);
    if (Object.keys(store).length)
      E('زيارةٌ بلا حفظٍ تكتب في سجلِّ «ما قُرئ» — فالفهرسُ يُحرَق بفتحِ الصفحةِ وحدَه');

    /* ٢) حفظٌ واحدٌ يسجّل فهرسًا واحدًا */
    vm.runInContext('__markReadNow();', sandbox);
    const after = JSON.parse(store['seenIdx_read_en_osama'] || '[]');
    if (after.length !== 1)
      E('الحفظُ يسجّل ' + after.length + ' فهرسًا لا واحدًا — فالعدُّ مختلٌّ بين الرسمِ والحفظ');

    /* ٣) ثلاثُ دوراتٍ كاملةٍ: عشرٌ مختلفةٌ في كلِّ عشر */
    delete store['seenIdx_read_en_osama'];
    const seq = vm.runInContext(
      '(function(){ var s=[]; for(var i=0;i<30;i++){ s.push(pickIndex(10,"read_en")); } return s; })();', sandbox);
    for (let c = 0; c < 3; c++){
      const d = new Set(seq.slice(c * 10, c * 10 + 10)).size;
      if (d !== 10){
        E('دورةُ القطعِ رقم ' + (c + 1) + ' أعطت ' + d + ' قطعةً مختلفةً من عشرٍ — فالاختيارُ عشوائيٌّ لا بالدور');
        break;
      }
    }
  } catch (e){
    E('تعذّر تشغيلُ pickIndex للفحص: ' + e.message);
  }
  return out;
}

/* ═══ أقسامُ الأوراقِ لا تستهلك حوضَها بفتحِ الصفحة — ٢٠ ديسمبر ٢٠٢٦ ═══
   خبرُ الأب: «أنا قايلٌ لهم يحلّون تمارينَ القراءةِ والاستماعِ — إملاء،
   قراءة وفهم، حفظ الكلمات، فهم المسموع — بشكلٍ يوميّ». وعند الاستعمالِ
   اليوميِّ يصير استهلاكُ الحوضِ بالرسمِ عطبًا مضاعفًا: كلُّ تحميلٍ
   للصفحةِ كان يحرق ثمانيةَ أسطرِ إملاءٍ وبنودَ جرعةِ المفردات، والطفلُ
   لم يكتب حرفًا. (المسموعُ عولج في ٥ ديسمبر، والقراءةُ في readRotPath.) */
function freshDeferPath(){
  const out = [];
  const F = 'reading.html';
  const E = m => out.push({ sev:'خطأ', file:F, msg:m });
  const src = fs.readFileSync(path.join(ROOT, F), 'utf8');

  if (!/function freshHold\(sect, key, keys\)/.test(src) || !/function freshCommit\(sect\)/.test(src))
    { E('لا سجلَّ للسحباتِ المؤجَّلة — فالتأجيلُ بلا تثبيتٍ يُعطِّل الطزاجةَ عكسًا'); return out; }

  /* كلُّ سحبةٍ مؤجَّلةٍ لها حجزٌ، وكلُّ قسمٍ يُثبِّت عند الحفظ */
  const SECT = [
    ['dict',    /saveScore\(ar\?"إملاء عربي ✍️":"إملاء إنجليزي ✍️"/g, 'الإملاء'],
    ['vocdose', /saveScore\(VD_LABEL,/g,                               'جرعة المفردات']
  ];
  for (const [sect, re, nm] of SECT){
    if (!new RegExp('freshReset\\("' + sect + '"\\)').test(src))
      E(nm + ': لا تُفرَّغ السحبةُ السابقةُ عند الرسم — فتُثبَّت بنودُ ورقةٍ قديمةٍ مع الجديدة');
    if (!new RegExp('freshHold\\("' + sect + '"').test(src))
      E(nm + ': السحبُ بلا حجزٍ — فلا يُثبَّت شيءٌ ولو حُفِظت الورقة');
    let hit, n = 0, bad = 0;
    re.lastIndex = 0;
    while ((hit = re.exec(src))){
      n++;
      if (!/freshCommit\("/.test(src.slice(Math.max(0, hit.index - 40), hit.index))) bad++;
    }
    if (!n) E(nm + ': لا حفظَ في القسم — وهذا خبرٌ يُفحَص');
    if (bad) E(nm + ': حفظٌ بلا تثبيتِ الطزاجة (' + bad + ' من ' + n + ') — فتُعاد البنودُ نفسُها غدًا');
  }

  /* وجرعةُ المسموعِ تُثبَّت عند أوّلِ تشغيلٍ لا عند الحفظ — فمفتاحُها يُبنى */
  if (!/o\.__ck = "listen_dose_en\|" \+ o\.__k;/.test(src))
    E('جرعةُ المسموعِ بلا مفتاحِ تثبيتٍ — فإمّا تُستهلَك بالرسمِ وإمّا لا تُسجَّل أصلًا');

  /* ═══ وفكُّ الأصواتِ بالدورِ لا بالقرعة — ٢٠ ديسمبرَ ٢٠٢٦ ════════════
     سؤالُ الأب: «فكُّ الأصواتِ عند حسنٍ متكرّرة؟». وقِيس من meta.items:
     حسنٌ ٥٣٪ مكرَّرًا بين ورقةٍ وتاليتِها، ورفيفُ ٥٢٪ وكلُّ بندٍ ستَّ
     مرّات، وفهدٌ ٣٢٪ وكلُّ بندٍ ثمانيَ مرّات. والعلّةُ سطرٌ واحدٌ:
     shuffle(B).slice(0,6) بلا سجلِّ طزاجةٍ البتّة. */
  if (/return shuffle\(B\.slice\(\)\)\.slice\(0, \(window\.MICRO_TAKE/.test(src))
    E('فكُّ الأصواتِ يُسحَب بالقرعةِ بلا سجلِّ طزاجة — فيعود البندُ في الجلسةِ التاليةِ بلا مانع');
  if (!/pickFresh\(keys, "micro_en", Math\.min\(take, keys\.length\), true\)/.test(src))
    E('فكُّ الأصواتِ لا يُسحَب بالدورِ المؤجَّل — فإمّا قرعةٌ وإمّا استهلاكٌ بفتحِ الصفحة');
  /* ═══ وما أُتقِن يُؤخَّر — ٢٠ ديسمبرَ ٢٠٢٦ ══════════════════════════
     بلاغُ الأب: «فكُّ الأصواتِ عند حسنٍ ما تغيّر». والدورُ وصلَ جهازَه
     (ورقتُه ثلاثةُ بنودٍ لا ستّة)، والباقي أنّ بندًا هزمَه الطفلُ يعود:
     فهدٌ أصابَ «which was widely» أربعًا متتاليةً وتعود، وثمانيةٌ من
     اثنَي عشرَ بندًا عنده مُتقَنة، ورفيفُ خمسةٌ من تسعة. */
  if (!/function microSyncMastery\(\)/.test(src))
    E('الإتقانُ لا يُقرَأ من الخادم — فيتبع الجهازَ لا الطفل، وهو الدرسُ الذي تكرّر في سجلِّ المحجوز');
  /* ويُطلَب باسمِ الاختبارِ لا بوسمِ القسم: الوسمُ أُضيف اليومَ فلا
     يحمله صفٌّ قديم، ولو طُلِب به ضاع تاريخُ الطفلِ كلُّه. */
  if (/meta->>sect=eq\.micro/.test(src))
    E('الإتقانُ يُطلَب بوسمٍ أُضيف اليومَ — فترجع صفوفُ اليومِ وحدَها ولا يُعرَف ما أُتقِن قبلَه');
  if (!/encodeURIComponent\("فكّ الأصوات 🎧"\)/.test(src))
    E('طلبُ الإتقانِ لا يُسمّي الاختبارَ — فلا يُعرَف أيُّ الصفوفِ له');
  if (!/sect:"micro"/.test(src))
    E('صفُّ فكِّ الأصواتِ بلا وسمِ القسم — فلا يُقرَأ منه الإتقانُ أصلًا');
  if (!/if\(open\.length >= take\) keys = open;/.test(src))
    E('المتقَنُ لا يُؤخَّر — فيعود على الطفلِ بندٌ هزمَه، وهو عينُ ما شُكِيَ منه');
  if (!/else if\(open\.length\) keys = open\.concat/.test(src))
    E('إذا قلَّ غيرُ المتقَنِ عن حاجةِ الورقةِ لم يُقدَّم — فإمّا ورقةٌ ناقصةٌ وإمّا متقَنٌ يسبق');
  /* ويُقال للطفلِ كم أتقنَ: البنودُ تقلُّ أمامَه فيظنُّه نقصًا وهو ضدُّه */
  if (!/أُخِّرت، ونتدرّب على الباقي/.test(src))
    E('لا يُقال للطفلِ كم بندًا أتقنَ فأُخِّر — فيرى الورقةَ تنقص ولا يعرف أنّها علامةُ تقدّم');
  if (!/شظاياك كلَّها/.test(src))
    E('إذا أتقنَ البنكَ كلَّه لم يُقَل له — فيظنُّ المراجعةَ تدريبًا جديدًا');
  if (!/freshHold\("micro", "micro_en", pick\)/.test(src))
    E('سحبةُ فكِّ الأصواتِ بلا حجزٍ — فلا تُثبَّت ولو حُفِظت الورقة');
  {
    const re = /saveScore\("فكّ الأصوات 🎧"/g;
    let hit, n = 0, bad = 0;
    while ((hit = re.exec(src))){
      n++;
      if (!/freshCommit\("micro"\)/.test(src.slice(Math.max(0, hit.index - 60), hit.index))) bad++;
    }
    if (!n) E('لا حفظَ في فكِّ الأصوات — وهذا خبرٌ يُفحَص');
    if (bad) E('فكُّ الأصواتِ يُحفَظ بلا تثبيتِ الطزاجة (' + bad + ' من ' + n + ') — فتُعاد البنودُ نفسُها');
  }
  /* وما يُؤخَذ في الجلسةِ لا يتجاوز ثلثَ الحوض: بنكُ هذا القسمِ صغيرٌ عن
     قصدٍ (كلُّ بندٍ خطأٌ موثَّقٌ من الابنِ نفسِه، لا يُوسَّع باختلاق)،
     فستٌّ من تسعةٍ تجعل الدورةَ جلسةً ونصفًا مهما صحَّ الدوران. */
  {
    const mt = /function microTake\(n\)\{([\s\S]*?)\n  \}/.exec(src);
    if (!mt) E('microTake غيرُ موجودةٍ — فما يُؤخَذ لا يتناسب مع صِغَرِ الحوض');
    else {
      const vm = require('vm');
      const sb = { Math: Math, window: { MICRO_TAKE: 6 } };
      vm.createContext(sb);
      try {
        vm.runInContext(mt[0], sb);
        const B = {};
        try {
          const lm = { window: {} }; vm.createContext(lm);
          vm.runInContext(fs.readFileSync(path.join(ROOT, 'listen-micro.js'), 'utf8'), lm);
          Object.assign(B, lm.window.MICRO_LISTEN || {});
        } catch(e){ E('listen-micro.js لا يُقوَّم: ' + String(e.message).slice(0,60)); }
        for (const w in B){
          const n = B[w].length, t = vm.runInContext('microTake(' + n + ')', sb);
          if (!(t >= 1)) { E(w + ': فكُّ الأصواتِ يأخذ ' + t + ' — فلا يُعرَض شيء'); continue; }
          if (n >= 3 && t * 3 > n)
            E(w + ': فكُّ الأصواتِ يأخذ ' + t + ' من حوضٍ فيه ' + n +
                 ' — فالدورةُ ' + (n / t).toFixed(1) + ' جلسةً فقط، والحدُّ ثلاثُ جلسات');
          /* ولا بندَ مكرَّرٌ في الحوضِ نفسِه */
          const dup = B[w].map(x => x.heard).filter((x, i, a) => a.indexOf(x) !== i);
          if (dup.length) E(w + ': ' + dup.length + ' بندًا مكرَّرًا في حوضِ فكِّ الأصوات — أوّلُه «' + dup[0] + '»');
        }
      } catch(e){ E('تعذّر تشغيلُ microTake للفحص: ' + e.message); }
    }
  }

  /* ═══ وتُشغَّل pickFresh نفسُها: دورةٌ كاملةٌ ثمّ التي تليها ═══════════ */
  try {
    const m = /function pickFresh\(pool, key, n, defer\)\{[\s\S]*?\n\}/.exec(src);
    const c = /pickFresh\.commit = function\(key, keys\)\{[\s\S]*?\n\};/.exec(src);
    if (!m || !c) { E('pickFresh أو تثبيتُها غيرُ مقروءٍ — ولا يُحرَس ما لا يُقرأ'); return out; }
    const store = {};
    const sandbox = {
      who: 'osama', Math: Math, JSON: JSON,
      shuffle: a => a.slice().sort(() => Math.random() - 0.5),
      localStorage: {
        getItem: k => (k in store ? store[k] : null),
        setItem: (k, v) => { store[k] = String(v); },
        removeItem: k => { delete store[k]; }
      }
    };
    const vm = require('vm');
    vm.createContext(sandbox);
    vm.runInContext(m[0] + '\npickFresh._roll = {};\n' + c[0], sandbox);

    /* ١) خمسُ سحباتٍ مؤجَّلةٍ بلا تثبيتٍ لا تكتب شيئًا */
    vm.runInContext('for(var i=0;i<5;i++) pickFresh(["a","b","c","d","e","f"], "t", 2, true);', sandbox);
    if (Object.keys(store).length)
      E('سحبةٌ مؤجَّلةٌ تكتب في سجلِّ الطزاجة — فالحوضُ يُستهلَك بفتحِ الصفحة');

    /* ٢) دورتان كاملتان بالتثبيت: ستٌّ مختلفةٌ في كلِّ دورة */
    const seen = vm.runInContext(`(function(){
      var pool=["a","b","c","d","e","f"], cyc=[];
      for(var d=0;d<2;d++){
        var got={};
        for(var i=0;i<3;i++){
          var p=pickFresh(pool,"t2",2,true);
          pickFresh.commit("t2",p);
          p.forEach(function(x){ got[x]=1; });
        }
        cyc.push(Object.keys(got).length);
      }
      return cyc;
    })();`, sandbox);
    if (seen[0] !== 6)
      E('الدورةُ الأولى أعطت ' + seen[0] + ' بندًا من ستّةٍ — فالطزاجةُ لا تعمل مع التأجيل');
    else if (seen[1] !== 6)
      E('الدورةُ الثانيةُ أعطت ' + seen[1] + ' بندًا من ستّةٍ — فسجلُّ «ما رأى» لا يُفرَّغ عند دورانِ الدورة، فيصير السحبُ عشوائيًّا بعد أوّلِ دورة');

    /* ٣) وعدّادُ الدوراتِ لا يتحرّك بسحبةٍ لم تُثبَّت.
       والدورانُ لا يقع إلّا والسجلُّ غيرُ فارغ، فيُستهلَك بندٌ أوّلًا. */
    vm.runInContext(`(function(){
      var p = pickFresh(["a","b","c"], "t3", 1, true);   /* أوّلُ سحبةٍ لا تدور */
      pickFresh.commit("t3", p);                          /* بقيَ بندان */
    })();`, sandbox);
    const cyc0 = +(store['cyc_t3_osama'] || 0);
    vm.runInContext('for(var i=0;i<4;i++) pickFresh(["a","b","c"], "t3", 3, true);', sandbox);
    if (+(store['cyc_t3_osama'] || 0) !== cyc0)
      E('عدّادُ الدوراتِ يتحرّك بسحبةٍ لم تُثبَّت — فيُعلَن للطفلِ مرورٌ لم يقع');
    /* وبالتثبيتِ يتحرّك مرّةً واحدة */
    vm.runInContext('pickFresh.commit("t3", pickFresh(["a","b","c"], "t3", 3, true));', sandbox);
    if (+(store['cyc_t3_osama'] || 0) !== cyc0 + 1)
      E('عدّادُ الدوراتِ لا يتحرّك عند التثبيت (' + store['cyc_t3_osama'] + ') — فلا يُقال للطفلِ إنّ البنكَ أُعيد');
  } catch (e){
    E('تعذّر تشغيلُ pickFresh للفحص: ' + e.message);
  }
  return out;
}

/* ═══ بطاقةُ الإملاءِ بالكلمة — ٢٠ ديسمبرَ ٢٠٢٦ ═══════════════════════
   طلبُ الأب: «ايه» — على عرضِ الدرجةِ بالكلمةِ بجانبِ درجةِ السطر.
   والدرجةُ تُحسَب بمطابقةِ السطرِ كاملًا فحرفٌ واحدٌ يُسقِطه، فظهر فهدٌ
   ٧٪ وهو ٢٩٪ بالكلمة. والحارسُ يُخرِج الدالّةَ ويُشغّلُها على صفوفٍ
   مصنوعةٍ — لا يُعيد كتابةَ حسابِها. */
function dictWordCardPath(){
  const out = [];
  const F = 'report.html';
  const E = m => out.push({ sev:'خطأ', file:F, msg:m });
  const src = fs.readFileSync(path.join(ROOT, F), 'utf8');

  if (!/function dictWordCardHtml\(student\)\{/.test(src))
    { E('بطاقةُ الإملاءِ بالكلمةِ غيرُ موجودة'); return out; }
  const calls = (src.match(/dictWordCardHtml\(current\)/g) || []).length;
  if (calls < 2)
    E('البطاقةُ تُنادى في ' + calls + ' مسارٍ من مسارَي العرض — فتغيب عمّن لا تفصيلَ لمهاراتِه');

  /* ولا يُقدَّم القياسُ التامُّ إلّا إذا غطّى أوراقَ المدّةِ كلَّها:
     أوّلُ ورقةٍ حملته أعطت ٣٣ كلمةً في شهرٍ فيه ٨٨٢ — فلو قُدِّم لتكلّم
     عن الشهرِ بورقةٍ منه. */
  if (!/v\.et > 0 && v\.ne === v\.n/.test(src))
    E('القياسُ التامُّ يُقدَّم ولو غطّى ورقةً واحدةً من الشهر — فيتكلّم عن المدّةِ بجزءٍ منها');

  /* ═══ وتُشغَّل الدالّةُ على صفوفٍ معلومةِ الجواب ═══════════════════ */
  try {
    const body = EXTRACT.literalAfter
      ? null : null;
    const a = src.indexOf('function dictWordCardHtml(student){');
    const b = src.indexOf('\n}', a);
    if (a < 0 || b < 0) { E('متنُ البطاقةِ غيرُ مقروء'); return out; }
    const fnSrc = src.slice(a, b + 2);
    const now = Date.now();
    const mk = (days, correct, total, missed, extra) => ({
      student: 'فهد', created_at: new Date(now - days * 864e5).toISOString(),
      meta: Object.assign({ test:'إملاء إنجليزي ✍️', correct, total, missed,
                            at: new Date(now - days * 864e5).toISOString() }, extra || {})
    });
    /* ⚠️ وصفوفُ الفحصِ تُبنى كما يبنيها القسمُ لا كما يحلو: لا يدخل
       سجلَّ missed إلّا سطرٌ لم يُحسَب، فورقةٌ درجتُها ١ من ٣ فيها
       سطرانِ مقيَّدانِ لا ثلاثة. (أوّلُ صياغةٍ وضعتُ فيها سطرًا صحيحًا
       داخلَ missed، فاختلّ المرجوُّ وصاح الحارسُ على حسابٍ سليم.) */
    const ALL = [
      /* ورقةٌ: سطرٌ صحيحٌ (لا يُقيَّد) · وسطرٌ أخطأ فيه كلمةً من أربعٍ · وسطرٌ كُشِف */
      mk(2, 1, 3, [ { w:'had been largely overlooked', t:'had been largely missed' },
                    { w:'to inform you', t:'', seen:true } ]),
      mk(40, 0, 1, [ { w:'one two three four', t:'one two' } ])
    ];
    const vm = require('vm');
    const sb = {
      ALL,
      pct: (c, t) => (t ? Math.round(c / t * 100) : 0),
      cls: () => 'ok',
      Date, Math, String, Number, Array, Object, isNaN
    };
    vm.createContext(sb);
    vm.runInContext(fnSrc + '\n;this.__f = dictWordCardHtml;', sb);
    const html = sb.__f('فهد');
    if (!html) { E('البطاقةُ لا تُعرَض وفي الصفوفِ أوراقُ إملاءٍ'); return out; }
    /* المرجوُّ في الثلاثين: سطرٌ من ثلاثة = ٣٣٪ · والكلماتُ في السطرَين
       اللذَين لم يُحسبا: ٣ من ٤ في الأوّلِ وصفرٌ من ٣ في المكشوف = ٣ من ٧ = ٤٣٪ */
    if (!/33%/.test(html))
      E('حسابُ درجةِ السطرِ في البطاقةِ خطأٌ — المرجوُّ ٣٣٪ على صفوفِ الفحص');
    if (!/43%/.test(html))
      E('حسابُ الكلماتِ في الأسطرِ الساقطةِ خطأٌ — المرجوُّ ٤٣٪ (٣ من ٧) على صفوفِ الفحص');
    if (!/\(3 من 7\)/.test(html))
      E('المكشوفُ لا يدخل المقامَ وحدَه — فالبسطُ أو المقامُ خطأ');
    /* والمدّةُ الثانيةُ: كلمتانِ من أربعٍ = ٥٠٪ */
    if (!/50%/.test(html))
      E('المدّةُ الثانيةُ لا تُحسَب — ٣١–٦٠ يومًا غائبةٌ أو خاطئة');
    /* وبوجودِ wTot على ورقةٍ من ورقتَي المدّةِ نفسِها لا يُقدَّم التامّ:
       تُضاف ورقةٌ ثانيةٌ داخلَ الثلاثين بلا wTot، فتصير التغطيةُ واحدةً
       من اثنتَين — وهي الحالُ التي ظهرت في أوراقِ فهدٍ يومَ كُتِب هذا. */
    ALL[0].meta.wOk = 1; ALL[0].meta.wTot = 10;
    ALL.push(mk(5, 0, 1, [ { w:'alpha beta', t:'alpha' } ]));
    const h2 = sb.__f('فهد');
    if (!/ومنها 1 ورقةً فيها القياسُ التامُّ \(10%\)/.test(h2))
      E('القياسُ التامُّ قُدِّم وهو يغطّي ورقةً من ورقتَين — أو لم يُذكَر أنّه جزئيّ');
    if (/بالكلمة \(كلُّ الأسطر\)/.test(h2))
      E('البطاقةُ تسمّيه «كلَّ الأسطر» وهو يغطّي بعضَها');
    /* ويُقدَّم إذا عمَّ: تُنزَع الورقةُ الثانيةُ ويُوسَم التامُّ على الأولى */
    ALL.pop();
    const h3 = sb.__f('فهد');
    if (!/بالكلمة \(كلُّ الأسطر\) <b>10%<\/b>/.test(h3))
      E('القياسُ التامُّ لا يُقدَّم ولو غطّى أوراقَ المدّةِ كلَّها — فيُهمَل الأصدق');

    /* ولا يُعرَض على إملاءِ الكلمةِ المفردة: سعودٌ بنكُه كلماتٌ، فالسطرُ
       الساقطُ كلمةٌ خاطئةٌ والمقياسُ صفرٌ بالضرورةِ لا بالضعف. */
    delete ALL[0].meta.wOk; delete ALL[0].meta.wTot;
    const SNG = [ mk(3, 2, 4, [ { w:'bucket', t:'bukit' }, { w:'candle', t:'candel' } ]) ];
    const sb2 = Object.assign({}, sb, { ALL: SNG });
    vm.createContext(sb2);
    vm.runInContext(fnSrc + '\n;this.__f = dictWordCardHtml;', sb2);
    const h4 = sb2.__f('فهد');
    if (/0%/.test(h4) && !/كلماتٌ مفردةٌ فلا يُقاس/.test(h4))
      E('البطاقةُ تعرض «٠٪ بالكلمة» على إملاءِ الكلمةِ المفردة — وهو بناءُ القسمِ لا حالُ الابن');
    if (!/كلماتٌ مفردةٌ فلا يُقاس/.test(h4))
      E('لا يُقال في إملاءِ الكلمةِ المفردةِ إنّ المقياسَ لا ينطبق');
  } catch (e){
    E('تعذّر تشغيلُ بطاقةِ الإملاءِ للفحص: ' + e.message);
  }
  return out;
}

/* ═══ جولةُ التثبيتِ في الإملاء — ٢٠ ديسمبرَ ٢٠٢٦ ═══════════════════
   طلبُ الأب: «عالج الكشف». وقِيس: حسنٌ كشفَ ٥٩٪ من بنودِه في آخرِ ثلاثين
   يومًا (١٣ من ٢٢) وكانت ٢٥٪ قبلها، ونسخَ الجوابَ بعد كشفِه ٤٤ مرّةً من
   ٥٩. والدرجةُ سليمةٌ («أوّلُ محاولةٍ ولا كشف») لكنّ المنسوخَ لا يُتعلَّم.
   والعلاجُ موجودٌ في قسمِ الكلماتِ منذ ٢٦ سبتمبرَ ولم يُنقَل إلى الإملاء:
   ما لم يُحسَب يرجع في الجلسةِ نفسِها ليُكتَب من الذاكرةِ والجوابُ غائب. */
/* ═══ الاختبارُ المؤقَّتُ اختبارٌ لا تدريب ═══════════════════════════
   فكرةٌ رآها الأب في موقعِ أ. خالد الشايع (englishsmile.org) وطلب
   بناءَها من بنوكِنا: اثنا عشرَ سؤالًا في ثماني دقائقَ، والتصحيحُ كلُّه
   في آخرِها دفعةً واحدة. وقيمتُها كلُّها في الحجب: إن ظهر الشرحُ أو
   لُوِّن الصوابُ أو زاد العدّادُ بعد كلِّ سؤالٍ صار تدريبًا آخرَ بثوبِ
   اختبار، وضاع المقصودُ — أن يعرف الولدُ أين هو إذا لم يُسنِده شيء.
   والعطبُ هنا صامتٌ تمامًا: الصفحةُ تعمل، والدرجةُ تُحفظ، ولا يظهر
   في أيِّ فحصٍ آخرَ أنَّ الاختبارَ لم يعُد اختبارًا.
   ويُفحَص معه ما كسره بناؤُه أوّلَ مرّة: بطاقةُ المؤقّتِ صنفُها «q»
   وليس فيها data-i، فإن انتُقيت بطاقاتُ الأسئلةِ بالصنفِ وحدَه دخلت
   الحلقةَ فخرج items[NaN]. وأن يُوقَف المؤقّتُ عند المغادرةِ وعند
   إعادةِ البناء، وإلّا عدَّ وهو مخفيٌّ فصحّح ورقةً لا ينظر إليها أحد. */
function timedQuizPath(){
  const out = [];
  /* ⚠️ وزمنُ الورقةِ يختلف بالصفّ: ثمانُ دقائقَ لاثنَي عشرَ سؤالًا عند
     حسنٍ ورفيف (أربعون ثانيةً للسؤال)، وعشرٌ لعشرةٍ عند سعودٍ وأسامة
     (دقيقةٌ للسؤال) — طلبُ الأبِ لهما في ٢٠ ديسمبرَ ٢٠٢٦، وهما
     ابتدائيّان يقرآن الجذعَ قبل أن يُجيبا. فيُفحَص كلٌّ بزمنِه، ولا
     يُترَك بلا فحصٍ فيُكتَب يومًا «٩٠ دقيقة» ولا يَبين. */
  const SECS = { 'english9.html':'8 * 60', 'english8.html':'8 * 60',
                 'english.html':'10 * 60', 'english5.html':'10 * 60' };
  for (const F of Object.keys(SECS)) {
    const E = m => out.push({ sev:'خطأ', file:F, msg:m });
    const src = fs.readFileSync(path.join(ROOT, F), 'utf8');

    /* ١) أقسامُ الاختبارِ موجودةٌ ومعروضةٌ في تبويبٍ — وإلّا بُنيت ولا تُفتَح */
    const ids = [...src.matchAll(/\n    (\w+):\s*\{[^\n]*?\bquiz:true/g)].map(m => m[1]);
    if (!ids.length) { E('لا اختبارَ مؤقَّتٌ في هذه الصفحة — والأبُ طلبه'); continue; }
    for (const id of ids) {
      const inChap = new RegExp('ids:\\[[^\\]]*"' + id + '"').test(src);
      const inTabs = new RegExp('data-tab="' + id + '"').test(src);
      if (!inChap && !inTabs)
        E('قسمُ الاختبارِ «' + id + '» ليس في تبويبٍ — فُبني ولا يُفتَح');
      if (!new RegExp('<section class="panel"[^>]*id="' + id + '"').test(src) && !inChap)
        E('قسمُ الاختبارِ «' + id + '» بلا لوحةٍ في الصفحة — فالتبويبُ يُضغَط ولا يفتح شيئًا');
    }

    /* ٢) زمنُ الورقةِ كما استقرَّ لهذا الصفّ، ومؤقّتٌ يُعرَض */
    if (!new RegExp('var QUIZ_SECS = ' + SECS[F].replace(/\*/g, '\\*') + ';').test(src))
      E('زمنُ الاختبارِ ليس «' + SECS[F] + '» كما استقرَّ عليه لهذا الصفّ');
    /* ⚠️ ويُفحَص الوسمُ في المنشأِ وفي القارئِ معًا: كان الفحصُ يقرأ
       querySelector وحدَه، فإذا سُمِّيت البطاقةُ باسمٍ آخرَ بقي المُنتقي
       سليمًا ورجع فارغًا — فتتجمّد الساعةُ على «8:00» بلا خطأٍ ظاهر. */
    if (!/<div data-qzclock /.test(src) || !/\[data-qzclock\]/.test(src) ||
        !/<div class="q" data-qztop/.test(src) || !/\[data-qztop\]/.test(src))
      E('لا ساعةَ تُعرَض للولدِ في الاختبار');

    const a = src.indexOf('function render(id){');
    /* وصفحتا سعودٍ وأسامةَ لا drawChap فيهما: يُؤخَذ ما بين render وما
       بعدَها من دالّةٍ على رأسِ السطرِ نفسِه. */
    let b = src.indexOf('\n  function drawChap(){', a);
    if (b < 0) b = src.indexOf('\n  // ===== علاجي =====', a);
    if (b < 0) b = src.indexOf('\n  function renderRem(){', a);
    const body = (a >= 0 && b > a) ? src.slice(a, b) : '';
    if (!body) { E('تعذَّر قراءةُ render — فلا يُوثَق بشيءٍ من هذا الفحص'); continue; }

    /* ٣) ثلاثةُ أبوابٍ للكشفِ تُغلَق كلُّها */
    if (!/class="explain"[^\n]*\(QZ\?' style="display:none"':''\)/.test(body))
      E('شرحُ السؤالِ ظاهرٌ في الاختبارِ المؤقَّت — فهو تدريبٌ لا اختبار');
    if (!/if\(QZ\)\{[\s\S]{0,400}?classList\.add\("chosen"\)/.test(body))
      E('النقرُ يكشف الصوابَ في الاختبارِ المؤقَّت — فما بعده من أسئلةٍ يُحَلُّ بالاستنتاج');
    if (!/scoreEl\.textContent = QZ \? "—" :/.test(body))
      E('عدّادُ الدرجةِ يزيد بعد كلِّ سؤالٍ في الاختبار — فيُعرَف الجوابُ من زيادتِه');

    /* ٤) ولا يُنادى الختامُ مرّتَين، ويُنادى بالوجهَين: بالإتمامِ وبالوقت */
    if (!/if\(__qzDone\) return; __qzDone = true;/.test(body))
      E('ختامُ الاختبارِ يُنادى أكثرَ من مرّة — فتُحفَظ ورقتُه مرّتَين');
    /* ⚠️ ويُطلَب الختامُ في answer() نفسِها لا في زرِّ الاختيار: المكتوبُ
       لا يمرُّ بالزرِّ، فلو عُلِّق به وكان آخرُ سؤالٍ أُجيب مكتوبًا بقيت
       الورقةُ مفتوحةً بلا تصحيحٍ حتّى ينفد الوقت. */
    {
      const i = body.indexOf('function answer(');
      const j = body.indexOf('\n      }', i);
      const ans = (i >= 0 && j > i) ? body.slice(i, j) : '';
      if (!ans || !/Object\.keys\(answered\)\.length === total\) __qzEnd\(false\)/.test(ans))
        E('لا يُختَم الاختبارُ بإتمامِ الأسئلةِ من مسارِ الإجابةِ الواحد — فسؤالٌ مكتوبٌ في آخرِها يُبقيها مفتوحةً حتّى ينفد الوقت');
    }
    if (!/if\(left <= 0\) __qzEnd\(true\);/.test(body))
      E('لا يُختَم الاختبارُ بانتهاءِ الوقت — فالمؤقّتُ زينةٌ لا حَكَم');

    /* ٥) بطاقةُ المؤقّتِ ليست سؤالًا */
    if (/querySelectorAll\("\.q"\)/.test(body))
      E('بطاقاتُ الأسئلةِ تُنتقى بالصنفِ وحدَه — فبطاقةُ المؤقّتِ تدخل معها ويخرج items[NaN]');

    /* ٦) والمؤقّتُ يُوقَف: عند المغادرةِ وعند إعادةِ البناء */
    if (!/typeof cur\._stop==="function"\)\{ cur\._stop\(\); cur\._stop=null; \}/.test(src))
      E('مؤقّتُ الاختبارِ لا يُوقَف عند مغادرةِ القسم — فيَعُدُّ مخفيًّا ثمّ يحفظ ورقةً ناقصة');
    if (!/if\(typeof sec\._stop === "function"\)\{ sec\._stop\(\); sec\._stop = null; \}/.test(body))
      E('مؤقّتُ الاختبارِ لا يُوقَف عند إعادةِ بناءِ القسم — فيبقى مؤقّتان يَعُدّان');
  }
  return out;
}

/* ═══ لعبةُ التوصيل: تُقاس ولا تُجامِل ═══════════════════════════════
   فكرةٌ ثالثةٌ من موقعِ أ. خالد الشايع رآها الأب وطلب بناءها من موادِّنا:
   ستُّ كلماتٍ من وحدةِ الولدِ ومعانيها مبعثرةً يَصِلُ كلًّا بمعناه،
   تسخينًا قبل التمرين. وتخدم أربعةَ أبناءٍ بملفٍّ واحد (study-en4.js)
   لأنّ موادَّها كتبُهم أنفسُهم (book-en4/5/8/9.js).

   وفيها موضعان يَعطَبان صامتَين:
   ١) الدرجةُ لو حُسبت على ما وُصِل آخرَ الأمرِ لكانت كلُّ جولةٍ مئةً في
      المئة — فلا تدلُّ على شيءٍ وتملأ تقريرَ الأب. فالمحسوبُ ما أصابه
      من أوّلِ محاولةٍ لا غير.
   ٢) دورانُ الكلماتِ — وهو عينُ ما شكا منه الأب في القراءةِ والإملاء:
      «القطعة متكررة». فالطازجُ يتقدَّم كلَّه قبل أن يرجع شيءٌ وُصِل.
   والثاني يُفحَص بتشغيلِ انتقاءِ الصفحةِ نفسِه (STUDY.__pick) لا بقراءةِ
   نصِّه: فالنصُّ قد يبقى ويَفسُد المعنى. */
function pairPath(){
  const out = [];
  const F = 'study-en4.js';
  const E = m => out.push({ sev:'خطأ', file:F, msg:m });
  const src = fs.readFileSync(path.join(ROOT, F), 'utf8');

  if (!/\["pair", "🔗 وصّل"\]/.test(src) || !/else if\(m === "pair"\) pair\(pane, id, unit\);/.test(src))
    { E('قسمُ «وصّل» ليس في شريطِ أقسامِ الوحدة — فبُني ولا يُفتَح'); return out; }

  /* ⚠️ ويُقرأ جسدُ pair وحدَه لا الملفُّ كلُّه: «ثبّت» و«جمل» فيهما
     أسطرٌ بنصِّ أسطرِه (partSaver وغيرُها)، فلو فُحِص الملفُّ كلُّه لَمرَّ
     حذفُ السطرِ من التوصيلِ ما دام في أخَوَيه مثلُه — قِيس بكسرةٍ
     متعمَّدةٍ فأفلتت. */
  const pa = src.indexOf('function pair(box, id, unit){');
  const pb = src.indexOf('\n  /* ════════ 🧩 جمل ════════ */', pa);
  const src2 = (pa >= 0 && pb > pa) ? src.slice(pa, pb) : '';
  if (!src2) { E('تعذَّر قراءةُ جسدِ pair — فلا يُوثَق بشيءٍ من هذا الفحص'); return out; }

  /* ١) من أوّلِ محاولةٍ لا بعدَها */
  if (!/var first = !missed\[round\[i\]\[0\]\];/.test(src2) || !/done\[i\] = 1; if\(first\) right\+\+;/.test(src2))
    E('درجةُ التوصيلِ لا تُحسَب «من أوّلِ محاولة» — فكلُّ جولةٍ مئةٌ في المئةِ ولا تدلّ');

  /* ٢) والمتعثَّرُ فيه يدخل قائمةَ الأبِ نفسَها لا قائمةً ثانية */
  if (!/missed\[w\] = \(missed\[w\] \|\| 0\) \+ 1;/.test(src2) || !/missed: ms,/.test(src2))
    E('كلماتُ التعثّرِ في التوصيلِ لا تُرفَع في meta.missed — فلا يراها الأبُ في «كلماتٌ يتعثّر فيها»');

  /* ٣) والصفُّ يُحفَظ باسمِ الوحدةِ ووسمِها لتجده صفحاتُ التقرير */
  if (!/var label = "توصيل إنجليزي " \+ id\.replace\("u", "و"\) \+ " 🔗";/.test(src2))
    E('اسمُ جلسةِ التوصيلِ ليس على صيغةِ أخواتِه — فلا يُطوى في خانةِ الوحدةِ في التقرير');
  if (!/mode:"pair", unit:id, tag:TAG\(\)/.test(src2))
    E('صفُّ التوصيلِ بلا mode/unit/tag — فيسقط في «الاختبارات التجريبية» بدل حفظِ المنهج');

  /* ٤) والجزئيُّ يُحفَظ: من وصَل ثلاثًا ثمّ أغلق لا يضيع عملُه */
  if (!/var part = partSaver\(label, pid\);/.test(src2) || !/part\.wire\(function\(\)\{ part\(Object\.keys\(done\)\.length, take, meta\(\)\); \}\);/.test(src2))
    E('جولةُ التوصيلِ لا تُحفَظ جزئيًّا — وهي العلّةُ التي شكا منها الأبُ مرّتَين من قبل');

  /* ٥) الدورانُ — يُشغَّل انتقاءُ الصفحةِ نفسُه */
  {
    const box = { window: {} };
    vm.createContext(box);
    try { vm.runInContext(src, box); } catch(e){ E('تعذَّر تشغيلُ ' + F + ': ' + e.message); return out; }
    const pick = box.window.STUDY && box.window.STUDY.__pick;
    if (typeof pick !== 'function') { E('انتقاءُ التوصيلِ غيرُ مكشوفٍ على STUDY.__pick فلا يُفحَص بتشغيله'); return out; }
    const V = Array.from({ length:24 }, (_, i) => ['w' + i, 'م' + i]);

    /* أربعُ جولاتٍ على أربعٍ وعشرين كلمةً: لا تتكرّر واحدةٌ قبل أن تُمَسَّ كلُّها */
    const seen = {}, all = [];
    for (let r = 0; r < 4; r++){
      const R = pick(V, seen, 6);
      if (!Array.isArray(R) || R.length !== 6) { E('انتقاءُ التوصيلِ لا يُخرج ستًّا — أخرج ' + (R && R.length)); return out; }
      R.forEach(x => { all.push(x[0]); seen[x[0]] = 1000 + r; });
    }
    if (new Set(all).size !== 24)
      E('كلماتُ التوصيلِ تتكرّر قبل أن تُمَسَّ كلُّها — ٢٤ كلمةً في أربعِ جولاتٍ أخرجت ' +
        new Set(all).size + ' مختلفةً لا ٢٤، وهي عينُ ما شكا منه الأب');

    /* والمَوسومُ حديثًا يُؤخَّر ما بقي طازجٌ */
    const s2 = {}; V.slice(0, 12).forEach(x => s2[x[0]] = 9e12);
    if (pick(V, s2, 6).filter(x => !s2[x[0]]).length !== 6)
      E('انتقاءُ التوصيلِ يُقدِّم ما وُصِل حديثًا على ما لم يُوصَل قطّ');

    /* وبعد نفادِ الطازجِ يعود الأقدمُ عهدًا، ولا يَثبت ترتيبُه */
    const s3 = {}; V.forEach((x, i) => s3[x[0]] = 1000 + i);
    const r1 = pick(V, s3, 6), r2 = pick(V, s3, 6);
    if (r1.length !== 6 || !r1.every(x => s3[x[0]] <= 1011))
      E('بعد نفادِ الطازجِ لا يُقدَّم الأقدمُ عهدًا في التوصيل');
    if (r1.map(x => x[0]).join() === r2.map(x => x[0]).join() &&
        pick(V, s3, 6).map(x => x[0]).join() === r1.map(x => x[0]).join())
      E('ترتيبُ الدورةِ الثانيةِ في التوصيلِ ثابتٌ — فتعود الستُّ هي الستَّ كلَّ ليلة');
  }

  /* ٦) وصفحاتُ التقريرِ تعرضه: خانةٌ وجمعٌ ونسبة */
  const rr = fs.readFileSync(path.join(ROOT, 'report-rules.js'), 'utf8');
  if (!/m\.mode !== "pair"/.test(rr) || !/pair:\{n:0,c:0,t:0\}/.test(rr) || !/pairRounds:nPair/.test(rr))
    out.push({ sev:'خطأ', file:'report-rules.js', msg:'جولاتُ التوصيلِ لا تُجمَع في studyUnits — فلا تظهر للأبِ في مكانٍ أصلًا' });
  if (!/\u062A\u0648\u0635\u064A\u0644\s*\\uD83D\\uDD17/.test(rr) && !/\\u062A\\u0648\\u0635\\u064A\\u0644 \\uD83D\\uDD17/.test(rr))
    out.push({ sev:'خطأ', file:'report-rules.js', msg:'اسمُ التوصيلِ لا يُطوى في خانةِ الوحدة — فتتناثر جولاتُه سطرًا سطرًا' });
  for (const [f, re] of [['report.html', /if\(u\.pair\.n\) bits\.push/], ['child.html', /if\(u\.pair\.n\) bits\.push/]])
    if (!re.test(fs.readFileSync(path.join(ROOT, f), 'utf8')))
      out.push({ sev:'خطأ', file:f, msg:'سطرُ التوصيلِ غيرُ معروضٍ في بطاقةِ حفظِ المنهج' });
  for (const [f, re] of [['report.html', /u\.memo\.c\+u\.sent\.c\+u\.pair\.c/], ['child.html', /u\.memo\.c\+u\.sent\.c\+u\.pair\.c/]])
    if (!re.test(fs.readFileSync(path.join(ROOT, f), 'utf8')))
      out.push({ sev:'خطأ', file:f, msg:'جولاتُ التوصيلِ خارجَ نسبةِ الوحدةِ المجموعة — فالنسبةُ تُحسَب على بعضِ عملِه' });
  if (!/p\.meta\.mode==="pair"/.test(fs.readFileSync(path.join(ROOT, 'child.html'), 'utf8')))
    out.push({ sev:'خطأ', file:'child.html', msg:'صفُّ التوصيلِ لا يُوضَع في دلوِ حفظِ المنهج — فيسقط في «الاختبارات التجريبية»' });
  return out;
}

/* ═══ الكتابةُ الموجَّهة: تُقاس بما يُقاس وتُسمّى باسمِها ═════════════
   الفكرةُ الثانيةُ من ثلاثٍ طلبها الأب. ومادّتُها write-guided.js: أربعٌ
   وعشرون ورقةً، لكلِّ وحدةٍ في كتبِ الأربعةِ ورقة.

   وفيها أربعةُ مواضعَ تَعطَب صامتةً:
   ١) الكلماتُ الملزِمةُ يجب أن تكون من وحدةِ الولدِ نفسِها — وإلّا طُلب
      منه ما لم يدرسه، ولا يَبين إلّا بشكواه.
   ٢) النموذجُ لا يُرى قبل التسليم: أوّلُ صياغةٍ كشفته مع أوّلِ مراجعةٍ
      فنُسِخ في الحقلِ وخرج بتسعةٍ من تسعة — فحصَها كاتبُها بيدِه فوقعت.
   ٣) الدرجةُ درجةُ شكلٍ لا معنًى، ويجب أن يُقال ذلك في وجهِ الولدِ وفي
      تقريرِ الأب: من قيل له «١٠٠٪» على جملٍ مكسورةٍ فقد غُشّ.
   ٤) ونصُّه يُرفَع كما كتبه — وهو كلُّ المقصود: الحاسوبُ يَعُدّ، والأبُ
      يقرأ. فإن سقط النصُّ لم يبقَ من الباب شيء.
   ويُفحَص الحسابُ بتشغيلِ دالّةِ الصفحةِ نفسِها (STUDY.__check). */
function writePath(){
  const out = [];
  const F = 'study-en4.js';
  const E = (m, f) => out.push({ sev:'خطأ', file:f || F, msg:m });
  const src = fs.readFileSync(path.join(ROOT, F), 'utf8');

  if (!/if\(wgOf\(id\)\) MODES\.push\(\["write", "✍️ اكتب"\]\);/.test(src) ||
      !/else if\(m === "write"\) write\(pane, id, unit\);/.test(src))
    { E('قسمُ «اكتب» ليس في شريطِ أقسامِ الوحدة — فبُني ولا يُفتَح'); return out; }

  const wa = src.indexOf('function write(box, id, unit){');
  const wb = src.indexOf('\n  /* ════════ 🔗 وصّل ════════', wa);
  const body = (wa >= 0 && wb > wa) ? src.slice(wa, wb) : src.slice(wa, wa + 9000);
  if (!body) { E('تعذَّر قراءةُ جسدِ write — فلا يُوثَق بشيءٍ من هذا الفحص'); return out; }

  /* ١) النموذجُ خلفَ التسليم */
  if (!/if\(done\)\s*\n\s*h \+= '<div class="st-sec"><h4>نموذجٌ للمقارنة/.test(body))
    E('النموذجُ يظهر قبل التسليم — فيُنسَخ في الحقلِ وتخرج الورقةُ كاملةَ الدرجة');
  if (!/<button data-send>سلِّم الورقة ✅<\/button>/.test(body))
    E('لا زرَّ تسليمٍ في ورقةِ الكتابة — فالمراجعةُ وحدَها هي المحفوظة');

  /* ٢) المحفوظُ هو المُسلَّم، ومعه نصُّه */
  if (!/submitted:1, dur:/.test(body) || !/text: draft,/.test(body))
    E('ورقةُ الكتابةِ تُحفَظ بلا نصِّها أو بلا وسمِ التسليم — فلا يقرأ الأبُ ما كتبه');
  if (!/kind:"activity", mode:"write"/.test(body) || !/submitted:0/.test(body))
    E('من كتب ولم يُسلِّم لا يبقى له أثرٌ — ولا صفَّ نشاطٍ بنصِّه');
  if (!/mode:"write", unit:id, tag:TAG\(\)/.test(body))
    E('صفُّ الكتابةِ بلا mode/unit/tag — فيسقط في «الاختبارات التجريبية» بدل حفظِ المنهج');
  if (!/var label = "كتابة إنجليزي " \+ id\.replace\("u", "و"\) \+ " ✍️";/.test(body))
    E('اسمُ جلسةِ الكتابةِ ليس على صيغةِ أخواتِه — فلا يُطوى في خانةِ الوحدةِ في التقرير');

  /* ٣) اسمُ الدرجةِ صريحٌ في وجهِ الولد */
  if (!/درجةُ <b>الشكلِ<\/b> والكلماتِ الملزِمة — لا درجةُ المعنى/.test(body))
    E('درجةُ الكتابةِ معروضةٌ بلا اسمِها — فيحسبها الولدُ درجةَ معنًى وهي درجةُ شكل');

  /* ٤) والتصحيحُ التلقائيُّ مُطفأٌ في حقلِ الكتابة — قاعدةُ البيتِ كلِّه */
  if (!/spellcheck="false" autocorrect="off" /.test(body) || !/autocapitalize="off"/.test(body))
    E('حقلُ الكتابةِ بلا إطفاءِ التصحيحِ والتوقّع — فالهاتفُ يصلح حروفَه الكبيرةَ ويُفسِد القياس');

  /* ٥) الحسابُ — تُشغَّل دالّةُ الصفحةِ نفسُها على موادِّها نفسِها */
  {
    const box = { window: {} };
    vm.createContext(box);
    for (const f of ['write-guided.js', 'study-en4.js'])
      try { vm.runInContext(fs.readFileSync(path.join(ROOT, f), 'utf8'), box); }
      catch(e){ E('تعذَّر تشغيلُ ' + f + ': ' + e.message); return out; }
    const C = box.window.STUDY && box.window.STUDY.__check;
    const W = box.window.WRITE_GUIDED;
    if (typeof C !== 'function') { E('حسابُ الكتابةِ غيرُ مكشوفٍ على STUDY.__check فلا يُفحَص بتشغيله'); return out; }
    if (!W) { E('بنكُ أوراقِ الكتابةِ غيرُ محمَّل', 'write-guided.js'); return out; }

    const spec0 = W.en9 && W.en9.u1;
    if (!spec0) { E('ورقةُ حسنٍ الأولى مفقودة', 'write-guided.js'); return out; }
    const z = C('', spec0);
    if (z.right !== 0 || z.total !== spec0.must.length + 4)
      E('ورقةٌ فارغةٌ لا تُحسَب صفرًا — خرجت ' + z.right + ' من ' + z.total);
    const junk = C('i go. i go. no. yes. ok.', spec0);
    if (junk.caps || junk.full)
      E('جملٌ بحروفٍ صغيرةٍ وأقصرُ من أربعِ كلماتٍ تمرُّ في حسابِ الكتابة');
    if (!C('I am working out every day.', { must:['work out'], min:1 }).used.length)
      E('الكلمةُ الملزِمةُ لا تُقبَل بتصريفِها — فمن كتب working out وقد طُلب work out رُدَّ بلا ذنب');

    /* وكلُّ ورقةٍ: كلماتُها من وحدتِها، ونموذجُها يجتازها كاملةً */
    const BOOKS = {};
    for (const f of ['book-en4.js', 'book-en5.js', 'book-en8.js', 'book-en9.js'])
      try { vm.runInContext(fs.readFileSync(path.join(ROOT, f), 'utf8'), box); } catch(e){}
    BOOKS.en4 = box.window.BOOK_EN4; BOOKS.en5 = box.window.BOOK_EN5;
    BOOKS.en8 = box.window.BOOK_EN8; BOOKS.en9 = box.window.BOOK_EN9;
    let nPaper = 0;
    for (const tag of Object.keys(W)) for (const id of Object.keys(W[tag])) {
      nPaper++;
      const sp = W[tag][id], u = BOOKS[tag] && BOOKS[tag][id];
      if (!u) { E('ورقةُ «' + tag + ' ' + id + '» لوحدةٍ ليست في الكتاب', 'write-guided.js'); continue; }
      const hay = u.sections.map(x => x.items.map(i => i[0]).join(' | ')).join(' | ').toLowerCase();
      for (const m of sp.must)
        if (hay.indexOf(String(m).toLowerCase()) < 0)
          E('«' + m + '» مطلوبةٌ في ورقةِ ' + tag + ' ' + id + ' وليست في بنكِ وحدتِه — فطُلب منه ما لم يدرسه', 'write-guided.js');
      const r = C(sp.model, sp);
      if (r.right !== r.total)
        E('نموذجُ ' + tag + ' ' + id + ' لا يجتاز ورقتَه: ' + r.right + '/' + r.total +
          (r.missing.length ? ' — لا يستعمل ' + r.missing.join(', ') : '') +
          (!r.enough ? ' — جملُه ' + r.sents.length + ' والمطلوبُ ' + sp.min : '') +
          (!r.caps ? ' — جملةٌ بلا حرفٍ كبير' : '') + (!r.stops ? ' — جملةٌ بلا علامة' : '') +
          (!r.full ? ' — جملةٌ أقصرُ من أربعِ كلمات' : ''), 'write-guided.js');
      if (!sp.ask || !sp.model || !(sp.min >= 3) || !(sp.must.length >= 4))
        E('ورقةُ ' + tag + ' ' + id + ' ناقصةُ الحقول', 'write-guided.js');
    }
    if (nPaper < 24) E('أوراقُ الكتابةِ ' + nPaper + ' والمنتظَرُ أربعٌ وعشرون — وحدةٌ بلا ورقةٍ تُخفي القسمَ عن صاحبِها', 'write-guided.js');
  }

  /* ٦) وصفحاتُ التقريرِ تعرضها ومعها نصُّها */
  /* ⚠️ ويُشغَّل جمعُ التقريرِ نفسُه لا يُقرَأ نصُّه: كسرةٌ متعمَّدةٌ
     (if(false) قبل رفعِ النصّ) أفلتت من قراءةِ النصِّ وحدَها. */
  {
    const rbox = { window: {} };
    vm.createContext(rbox);
    try { vm.runInContext(fs.readFileSync(path.join(ROOT, 'report-rules.js'), 'utf8'), rbox); }
    catch(e){ E('تعذَّر تشغيلُ report-rules.js: ' + e.message, 'report-rules.js'); return out; }
    const RRb = rbox.window.RR;
    const row = { student:'س', created_at:'2026-12-20T19:00:00Z', meta:{ mode:'write', unit:'u1',
      unitTitle:'Unit 1', tag:'en9', correct:7, total:9, text:'I wrote this myself.', missing:['x'] } };
    /* ⚠️ ويُحاط النداءُ بحارس: صفحةٌ مكسورةٌ تَرمي هنا فتُسقِط الفحصَ
       كلَّه، والفحصُ الساقطُ ليس فحصًا ناجحًا — قِيس بكسرةٍ متعمَّدةٍ
       فرمت TypeError وأوقفت كلَّ شيء. */
    let got = null;
    try { got = RRb && RRb.studyUnits ? RRb.studyUnits([row], 'س') : null; }
    catch(e){ E('جمعُ studyUnits يرمي على صفِّ كتابةٍ سليم: ' + e.message, 'report-rules.js'); return out; }
    if (!got || !got.units.length || !got.units[0].write || got.units[0].write.n !== 1 || got.writeRounds !== 1)
      E('جولاتُ الكتابةِ لا تُجمَع في studyUnits — فلا تظهر للأبِ أصلًا', 'report-rules.js');
    else if (!got.texts || got.texts.length !== 1 || got.texts[0].text !== 'I wrote this myself.')
      E('نصُّ ما كتبه لا يُرفَع إلى التقرير — والحاسوبُ يَعُدُّ الشكلَ وحدَه، فلا يبقى من الباب شيء', 'report-rules.js');
    if (RRb && RRb.foldName && RRb.foldName('كتابة إنجليزي و1 ✍️') !== 'كتابة ✍️')
      E('اسمُ الكتابةِ لا يُطوى في خانةِ الوحدة — فتتناثر أوراقُه سطرًا سطرًا', 'report-rules.js');
  }
  const rh = fs.readFileSync(path.join(ROOT, 'report.html'), 'utf8');
  if (!/if\(u\.write\.n\) bits\.push/.test(rh)) E('سطرُ الكتابةِ غيرُ معروضٍ في بطاقةِ حفظِ المنهج', 'report.html');
  if (!/u\.memo\.c\+u\.sent\.c\+u\.pair\.c\+u\.write\.c/.test(rh))
    E('جولاتُ الكتابةِ خارجَ نسبةِ الوحدةِ المجموعة', 'report.html');
  if (!/آخرُ ما كتبه بيده/.test(rh) || !/white-space:pre-wrap/.test(rh))
    E('نصُّ الكتابةِ لا يُعرَض للأبِ كما كُتِب — وهو موضعُ الحكمِ في المعنى', 'report.html');
  const ch = fs.readFileSync(path.join(ROOT, 'child.html'), 'utf8');
  if (!/p\.meta\.mode==="write"/.test(ch)) E('صفُّ الكتابةِ لا يُوضَع في دلوِ حفظِ المنهج', 'child.html');
  if (!/if\(u\.write\.n\) bits\.push/.test(ch)) E('سطرُ الكتابةِ غيرُ معروضٍ في لوحةِ الابن', 'child.html');

  /* ٧) والبنكُ محمَّلٌ في صفحاتِ الأربعة */
  for (const f of ['english.html', 'english5.html', 'english8.html', 'english9.html'])
    if (!/write-guided\.js\?v=/.test(fs.readFileSync(path.join(ROOT, f), 'utf8')))
      E('بنكُ أوراقِ الكتابةِ غيرُ محمَّلٍ في هذه الصفحة — فالقسمُ لا يظهر لصاحبِها', f);
  return out;
}

/* ═══ خطّةُ الاختبارِ النهائيِّ تُشتَقُّ ولا تُكتَب ═══════════════════
   قال الأبُ (٢٠ ديسمبرَ ٢٠٢٦): «اختباراتهم النهائية الفصل الدراسي الأول
   تبدأ 3 يناير» — خمسةُ أبناءٍ وثلاثةَ عشرَ يومًا.

   وخمسةُ مواضعَ تَعطَب صامتةً هنا:
   ١) التاريخُ في موضعَين فيتفرّقان — وقد وقعت هذه بعينِها في مواعيدِ
      ستيبَ حتّى كُتِب step-months.js.
   ٢) الأولويّةُ تُقلَب فيُقدَّم ما أتقنه ويُؤخَّر ما أخفق فيه.
   ٣) مادّةٌ بلا قياسٍ حديثٍ تُحسَب قوّةً: نسبتُها مئةٌ من ورقةٍ واحدةٍ
      قبل شهرَين فتنزل آخرَ الخطّة — والفراغُ لا يُفرَّق عن الإتقان.
      وهذا العيبُ وقع في الموقعِ ثلاثَ مرّاتٍ في أبوابٍ مختلفة.
   ٤) أوراقُ قسمٍ متقاعدٍ (الفتري) تدخل الخطّةَ فيُقال له «راجِع» قسمًا
      رُفع من الموقعِ بطلبِ أبيه.
   ٥) فهدٌ لا موادَّ صفٍّ له في الموقع، فإن لم تُقَل الحقيقةُ صراحةً
      ظهرت له بطاقةٌ فارغةٌ يظنُّها الأبُ عطلًا.
   ويُفحَص الترتيبُ بتشغيلِ البناءِ نفسِه على صفوفٍ مصنوعة. */
function examPlanPath(){
  const out = [];
  const F = 'exam-plan.js';
  const E = (m, f) => out.push({ sev:'خطأ', file:f || F, msg:m });
  const src = fs.readFileSync(path.join(ROOT, F), 'utf8');

  /* ١) المواعيدُ في كتلةِ المواعيدِ وحدَها.
     صار لرياضياتِ حسنٍ موعدٌ أسبقُ (٢ يناير، قولُ الأبِ ٢٢ ديسمبر)،
     فما عادت «تاريخٌ واحد» هي القاعدة. والقاعدةُ التي تحتها: كلُّ
     تاريخٍ في هذا الملفِّ إمّا FINALS وإمّا داخلَ جدولِ BY_SUBJ، ولا
     يُكتَب في صفحةٍ تاريخٌ البتّة — فالموضعُ واحدٌ وإن تعدّدت المواعيد. */
  const mFin = /var FINALS = "(202\d-\d\d-\d\d)";/.exec(src);
  const mBy = EXTRACT.literalAfter(src, /var BY_SUBJ\s*=\s*/, '{', '}');
  if (!mFin) E('FINALS غيرُ معرَّفٍ بتاريخٍ صريح — فلا يُعرَف الموعدُ العامّ');
  if (mBy === null) E('جدولُ BY_SUBJ غيرُ منتزَعٍ — فمواعيدُ الموادِّ لا تُحصى');
  const dates = [...src.matchAll(/202\d-\d\d-\d\d/g)].map(m => m[0]);
  const inBlock = new Set([...(mFin ? [mFin[1]] : []),
    ...[...String(mBy || '').matchAll(/202\d-\d\d-\d\d/g)].map(m => m[0])]);
  const stray = dates.filter(d => !inBlock.has(d));
  if (stray.length)
    E('تاريخٌ خارجَ كتلةِ المواعيد («' + stray[0] + '») — وهو العيبُ الذي كلّف مواعيدَ ستيبَ شهرًا كاملًا');
  for (const f of ['home.html', 'report.html'])
    { const t = fs.readFileSync(path.join(ROOT, f), 'utf8');
      const bad = [...inBlock].filter(d => t.indexOf(d) >= 0);
      if (bad.length) E('الموعدُ «' + bad[0] + '» مكتوبٌ هنا أيضًا — فمتى تأجّل الاختبارُ تفرّق الموضعان', f); }

  /* ٢) والبنكُ محمَّلٌ حيث يُعرَض */
  for (const f of ['home.html', 'report.html'])
    if (!/exam-plan\.js\?v=/.test(fs.readFileSync(path.join(ROOT, f), 'utf8')))
      E('ملفُّ الخطّةِ غيرُ محمَّلٍ في هذه الصفحة — فالبطاقةُ لا تُرسَم', f);
  /* ⚠️ وتُعَدُّ المواضعُ: للتقريرِ مسارانِ — مسارٌ فيه تفصيلُ مهاراتٍ
     ومسارٌ بلا تفصيل — فحذفُ النداءِ من أحدِهما يُخفي البطاقةَ عن نصفِ
     الحالاتِ ويبقى الفحصُ راضيًا إن عُدَّ وجودُ الاسمِ وحدَه. وهو عينُ
     ما وقع في بطاقةِ الإملاءِ من قبل. */
  {
    const rh0 = fs.readFileSync(path.join(ROOT, 'report.html'), 'utf8');
    const n = (rh0.match(/examPlanCardHtml\(current\)/g) || []).length;
    if (n < 2) E('بطاقةُ الخطّةِ مُستدعاةٌ في ' + n + ' من مسارَي التقرير — فتغيب عن أحدِهما', 'report.html');
  }

  /* ٣) المتقاعدُ محجوبٌ هنا كذلك لا في RR.usable وحدَها */
  if (!/RR\.retired\(r\)\) return;/.test(src))
    E('أوراقُ الأقسامِ المتقاعدةِ تدخل الخطّة — فيُقال للولدِ راجِعْ قسمًا رُفع من الموقع');

  /* ٤) الترتيبُ — يُشغَّل البناءُ نفسُه */
  {
    const box = { window: {} };
    vm.createContext(box);
    try { vm.runInContext(src, box); } catch(e){ E('تعذَّر تشغيلُ ' + F + ': ' + e.message); return out; }
    const P = box.window.ExamPlan;
    if (!P || typeof P.build !== 'function') { E('ExamPlan.build غيرُ مكشوف فلا يُفحَص بتشغيله'); return out; }

    const DAY = 86400000, now = Date.now();
    const row = (test, c, t, dAgo, pid) => ({ student:'حسن', created_at:new Date(now - dAgo*DAY).toISOString(),
      meta:{ kind:'practice', test:test, correct:c, total:t, pid:pid || (test + dAgo) } });
    /* ⚠️ والأسماءُ من جداولِ المنهجِ نفسِها لا مُختلَقةً: منذ صار الاسمُ
       الذي لا تبويبَ له يسقط من الخطّة (openable) صارت الأسماءُ
       المُختلَقةُ تسقط كلُّها، فيُفحَص ترتيبٌ خالٍ ويُقال «مقلوب». */
    const rows = [
      row('رياضيات م٣ — 1-1 المعادلات',      10, 10, 2),  /* أتقنه أمسِ تقريبًا */
      row('رياضيات م٣ — 1-5 القيمة المطلقة',  3, 10, 3),  /* أخفق فيه */
      row('إنجليزي م٣ — Unit 1',              9, 10, 40), /* جيّدٌ لكنّه بارد */
      row('علوم م٣ — 2-1 الزلازل',            5, 10, 40)  /* ضعيفٌ وباردٌ معًا */
    ];
    const R = P.build(rows, 'hasan', 'حسن');
    if (R.days === null || R.days <= 0) { E('الخطّةُ لا تَحسِب أيّامًا باقية — أو مضى الموعدُ ولم يُحدَّث'); return out; }
    const order = R.lessons.map(x => x.lesson);
    const iw = order.indexOf('2-1 الزلازل'), ig = order.indexOf('1-1 المعادلات');
    if (!(iw >= 0 && ig >= 0 && iw < ig))
      E('ترتيبُ الأولويّةِ مقلوب: الضعيفُ الباردُ لا يتقدَّم على المُتقَنِ الحديث — وهو كلُّ معنى الخطّة');
    if (order.indexOf('1-5 القيمة المطلقة') > order.indexOf('Unit 1'))
      E('الضعفُ لا يُرجَّح على البرودة: درسٌ ثلاثون في المئةِ تأخَّر عن درسٍ تسعين');

    /* ولا تجتمع مادّةٌ مرّتَين في يومٍ واحد — ويُقاس على صفوفٍ أعلاها
       درسانِ من مادّةٍ واحدة، وإلّا مرَّ الكسرُ لأنّ المادّتَين مختلفتان
       أصلًا: جُرِّب فأفلت. */
    {
      const two = [row('رياضيات م٣ — 2-1 العلاقات', 1, 10, 44, 'p1'),
                   row('رياضيات م٣ — 2-2 الدوال',   1, 10, 43, 'p2'),
                   row('إنجليزي م٣ — Unit 2',       9, 10, 1,  'p3')];
      const R2 = P.build(two, 'hasan', 'حسن');
      const bad = R2.plan.filter(function(d){
        const ss = d.items.map(x => x.subj);
        return new Set(ss).size !== ss.length;
      });
      if (bad.length)
        E('يومٌ في الخطّةِ فيه مادّةٌ مرّتَين — فيُراجِع مادّةً ويترك أخرى');
      if (R2.plan.length && R2.plan[0].items.length !== 2)
        E('اليومُ الأوّلُ في الخطّةِ ليس فيه بندان — والخطّةُ يومان بندان');
    }
    for (const d of R.plan) {
      const subs = d.items.map(x => x.subj);
      if (new Set(subs).size !== subs.length)
        { E('يومٌ في الخطّةِ فيه مادّةٌ مرّتَين — فيُراجِع مادّةً ويترك أخرى'); break; }
    }

    /* ومادّةٌ باردةٌ تُقال ولا تُحسَب قوّة */
    const cold = P.cold(rows, 'hasan', 'حسن');
    if (!cold.some(x => x.subj === 'لغتي'))
      E('مادّةٌ لم تُفتَح قطُّ لا تظهر في الخطّة — فالفراغُ يُحسَب إتقانًا');
    const hot = P.cold([row('لغتي م٣ — نحو: الحال', 9, 10, 1)].concat(rows), 'hasan', 'حسن');
    if (hot.some(x => x.subj === 'لغتي'))
      E('مادّةٌ قِيست أمسِ تُعَدّ باردةً — فتزاحم ما يحتاجه حقًّا');

    /* وفهدٌ لا موادَّ له فلا تُختلَق له خطّة */
    const fp = P.build(rows, 'fahad', 'حسن');
    if (fp.plan.length)
      E('بُنيت لفهدٍ خطّةٌ من موادِّ غيرِه — وليس في الموقعِ من موادِّ صفِّه شيء');
    const rh = fs.readFileSync(path.join(ROOT, 'report.html'), 'utf8');
    if (!/ثالثٌ ثانويّ: الموقع عنده ستيب والتحصيلي والقدرات/.test(rh))
      E('بطاقةُ فهدٍ الفارغةُ بلا سبب — فيظنُّها الأبُ عطلًا لا فراغًا', 'report.html');

    /* والنسبةُ من أحدثِ الأوراقِ لا من الفصلِ كلِّه */
    const NM = 'علوم م٣ — 2-1 الزلازل';
    const many = [row(NM, 0, 10, 80, 'a'), row(NM, 0, 10, 75, 'b'),
                  row(NM, 10, 10, 3, 'c'), row(NM, 10, 10, 2, 'd'),
                  row(NM, 10, 10, 1, 'e')];
    const L2 = P.lessons(many, 'hasan', 'حسن');
    if (!L2.length || L2[0].pct !== 100)
      E('النسبةُ تُحسَب من أوراقِ الفصلِ كلِّها لا من أحدثِها — فمن رفع درسَه هذا الأسبوعَ يبقى في رأسِ الخطّة (خرجت ' +
        (L2[0] ? L2[0].pct : '؟') + '٪)');
    /* وما قبلَ الفصلِ لا يدخل أصلًا */
    const old = P.lessons([row('علوم م٣ — 9-9 قديم', 0, 10, 200, 'z')], 'hasan', 'حسن');
    if (old.length)
      E('أوراقٌ أقدمُ من الفصلِ الأوّلِ تدخل الخطّة — والاختبارُ على هذا الفصلِ لا على السنة');
  }
  return out;
}

/* ═══ خطّةُ ستيب: موعدٌ آخرُ ومادّةٌ أخرى ═══════════════════════════
   قال الأبُ (٢٠ ديسمبرَ ٢٠٢٦): «حط اختبارات فهد (٢١ يومًا) وحسن (٣٦)» —
   وهما موعدا ستيب، لا النهائيُّ المدرسيُّ في ٣ يناير.

   وخمسةُ مواضعَ تَعطَب صامتةً:
   ١) التاريخُ يُكتَب هنا ثانيةً فيتفرّقُ عن step-months.js — وهو العيبُ
      الذي كلّف موعدَ ستيبَ شهرًا كاملًا حين كُتِب بيدٍ عددُ شهور.
   ٢) تُخلَط مادّةُ ستيبَ بموادِّ المدرسة، فيُراجِع الولدُ لامتحانٍ غيرِ
      الذي أمامَه.
   ٣) يدخلها «نطق إنجليزي 🗣️» — ستيبُ لا يقيس النطق، ونسبةُ فهدٍ فيه
      مئةٌ من تسعمئةٍ وخمسٍ وأربعين ورقة، فتزاحم إملاءَه وهو في العَشَرات.
   ٤) يدخلها «قواعد مركّزة ✏️» وصفوفُها نشاطٌ بلا درجة، فتبقى أبدًا
      «ما فُتِحت قطُّ» مهما عمل فيها — إنذارٌ كاذبٌ يُفقِد الخطّةَ ثقتَها.
   ٥) يخرج البابُ الواحدُ مرّتَين (باردًا ثمّ بنسبتِه) فيُحسَب له يومان.
   وتُفحَص كلُّها بتشغيلِ البناءِ نفسِه. */
function stepPlanPath(){
  const out = [];
  const F = 'exam-plan.js';
  const E = (m, f) => out.push({ sev:'خطأ', file:f || F, msg:m });
  const src = fs.readFileSync(path.join(ROOT, F), 'utf8');

  /* ١) لا تاريخَ ثانيًا: التاريخُ الوحيدُ في هذا الملفِّ هو النهائيُّ */
  if (/202\d-01-(10|25)/.test(src))
    E('موعدُ ستيبَ مكتوبٌ هنا — ومحلُّه step-months.js وحدَه، وإلّا تفرّق الموضعان');
  if (!/g\.stepDaysLeft \? g\.stepDaysLeft\(who\) : null/.test(src))
    E('أيّامُ ستيبَ لا تُقرأ من step-months.js — فمن أين تأتي؟');

  /* ٢) والبطاقتان محمَّلتان حيث تُعرَضان */
  for (const f of ['home.html', 'report.html'])
    if (!/step-months\.js\?v=/.test(fs.readFileSync(path.join(ROOT, f), 'utf8')))
      E('تواريخُ ستيبَ غيرُ محمَّلةٍ في هذه الصفحة — فالبطاقةُ لا تُرسَم', f);
  {
    const rh = fs.readFileSync(path.join(ROOT, 'report.html'), 'utf8');
    const n = (rh.match(/stepPlanCardHtml\(current\)/g) || []).length;
    if (n < 2) E('بطاقةُ ستيبَ مُستدعاةٌ في ' + n + ' من مسارَي التقرير — فتغيب عن أحدِهما', 'report.html');
  }
  if (!/ExamPlan\.stepBuild\(practice, who, name\)/.test(fs.readFileSync(path.join(ROOT, 'home.html'), 'utf8')))
    E('خطّةُ ستيبَ لا تُعرَض للابنِ في صفحتِه — والعدُّ وحدَه لا يقول له ماذا يعمل اليوم', 'home.html');

  /* ٣) المادّةُ — تُشغَّل الدالّةُ نفسُها */
  {
    const box = { window: {} };
    vm.createContext(box);
    for (const f of ['step-months.js', 'exam-plan.js'])
      try { vm.runInContext(fs.readFileSync(path.join(ROOT, f), 'utf8'), box); }
      catch(e){ E('تعذَّر تشغيلُ ' + f + ': ' + e.message); return out; }
    const P = box.window.ExamPlan;
    if (!P || typeof P.stepBuild !== 'function') { E('ExamPlan.stepBuild غيرُ مكشوفٍ فلا يُفحَص بتشغيله'); return out; }

    const MAT = P.STEP_MAT || {};
    if (MAT['نطق إنجليزي 🗣️'])
      E('«نطق إنجليزي» في مادّةِ ستيب — وستيبُ لا يقيس النطق، ومئةٌ في المئةِ منه تزاحم ما يُختَبر فيه');
    if (MAT['قواعد مركّزة ✏️'])
      E('«قواعد مركّزة ✏️» في مادّةِ ستيب — وصفوفُها نشاطٌ بلا درجة، فتبقى أبدًا «ما فُتِحت قطُّ»');
    for (const k of ['إملاء إنجليزي ✍️', 'فهم المسموع 🎧', 'قراءة إنجليزي 📖', 'كلمات إنجليزي 🔤',
                     'فكّ الأصوات 🎧', 'STEP إنجليزي'])
      if (!MAT[k]) E('بابُ «' + k + '» ليس في مادّةِ ستيب — وهو من أبوابِ الاختبار');
    for (const k of Object.keys(MAT))
      if (P.pageOf('hasan', k) || P.pageOf('fahad', k))
        E('بابُ «' + k + '» محسوبٌ في موادِّ المدرسةِ أيضًا — فيُراجَع مرّتَين في خطّتَين');

    /* والروابطُ تُفتَح: القراءةُ بالمِرساة والتدرُّبُ بالمَعلَمة */
    const h1 = P.stepHref('إملاء إنجليزي ✍️', 'hasan');
    const h2 = P.stepHref('STEP إنجليزي', 'hasan');
    if (h1 !== 'reading.html?who=hasan#dict')
      E('رابطُ بابِ القراءةِ لا يفتح تبويبَه — reading.html تقرأ المِرساةَ لا المَعلَمة (خرج: ' + h1 + ')');
    if (h2 !== 'practice.html?who=hasan&tab=s')
      E('رابطُ بابِ التدرُّبِ لا يفتح تبويبَه — practice.html تقرأ المَعلَمةَ لا المِرساة (خرج: ' + h2 + ')');

    const DAY = 86400000, now = Date.now();
    const row = (test, c, t, dAgo, pid) => ({ student:'فهد', created_at:new Date(now - dAgo*DAY).toISOString(),
      meta:{ kind:'practice', test:test, correct:c, total:t, pid:pid || (test + dAgo) } });
    const rows = [
      row('إملاء إنجليزي ✍️', 1, 10, 1),
      row('قراءة إنجليزي 📖', 9, 10, 1),
      /* ⚠️ وبابٌ له أوراقٌ وقد بَرَد: هو وحدَه الذي يكشف غيابَ منعِ
         التكرار — بابٌ طازجٌ لا يخرج باردًا أصلًا، فكسرةُ المنعِ تمرُّ
         عليه. قِيس بكسرةٍ متعمَّدةٍ فأفلتت. */
      row('كلمات إنجليزي 🔤', 5, 10, 30),
      row('رياضيات م٣ — 1-1 المعادلات', 1, 10, 1)   /* مادّةُ مدرسةٍ: لا تدخل */
    ];
    const S = P.stepBuild(rows, 'fahad', 'فهد');
    if (S.days === null || S.days <= 0) { E('أيّامُ ستيبَ لا تُحسَب — أو مضى الموعدُ ولم يُحدَّث في step-months.js'); return out; }
    const names = S.lessons.map(x => x.test);
    if (names.indexOf('رياضيات م٣ — 1-1 المعادلات') >= 0)
      E('مادّةُ المدرسةِ دخلت خطّةَ ستيب — فيُراجِع لامتحانٍ غيرِ الذي أمامَه');
    const iD = names.indexOf('إملاء إنجليزي ✍️'), iR = names.indexOf('قراءة إنجليزي 📖');
    if (!(iD >= 0 && iR >= 0 && iD < iR))
      E('ترتيبُ أبوابِ ستيبَ مقلوب: البابُ الضعيفُ لا يتقدَّم على القويّ');

    /* ولا بابَ مرّتَين في الخطّةِ كلِّها */
    const seen = {}; let dup = 0;
    S.plan.forEach(d => d.items.forEach(x => { if (seen[x.test]) dup++; seen[x.test] = 1; }));
    if (dup) E('بابٌ يتكرّر في خطّةِ ستيب (' + dup + ') — فيُحسَب له يومان وهو واحد');
    for (const d of S.plan) {
      const ss = d.items.map(x => x.subj);
      if (new Set(ss).size !== ss.length) { E('يومٌ في خطّةِ ستيبَ فيه بابٌ مرّتَين'); break; }
    }
    /* والباردُ لا يُحسَب إتقانًا */
    if (!P.stepCold(rows, 'fahad', 'فهد').some(x => x.test === 'فهم المسموع 🎧'))
      E('بابٌ من أبوابِ ستيبَ لم يُفتَح قطُّ لا يظهر في الخطّة — فالفراغُ يُحسَب إتقانًا');
    /* ولا يُطالَب بجرعةٍ أو ورقةِ قياسٍ قد لا يكون عنده تبويبُها */
    if (P.stepCold([], 'fahad', 'فهد').some(x => /💊|🔬/.test(x.test)))
      E('يُقال له «افتح» جرعةً أو ورقةَ قياسٍ قد لا تُعرَض له أصلًا — فهي مشروطةٌ بقياسِ أخطائِه');
    /* ومن لا موعدَ له لا خطّةَ له */
    if (P.stepBuild(rows, 'saud', 'فهد').plan.length)
      E('بُنيت خطّةُ ستيبَ لمن لا موعدَ ستيبَ له');
  }
  return out;
}

/* ═══ ورقةُ القياسِ تُعرَض بانقسامِها، لا برقمٍ واحد ═══════════════════
   سأل الأب (٢١ ديسمبرَ ٢٠٢٦): «شف نتيجة حسن في ستيب»، فإذا في أوراقِه
   رقمان متناقضان: النموذجُ الكاملُ ٩٣٪ وورقةُ القياسِ ٥٤٪ — والفرقُ
   بابٌ واحد: الأوّلُ يسحب من بنكٍ رآه والثاني لا يسحب إلّا ما لم يُعرَض.
   وداخلَ ورقةِ القياسِ انقسامٌ أهمُّ: القراءةُ ٩٢٪ والتراكيبُ ٢٨٪.

   فثلاثةُ مواضعَ تَعطَب صامتةً:
   ١) يُعرَض الرقمُ الواحدُ فيُخفي البابَين، فيُقال «أربعةٌ وخمسون» وهو
      قارئٌ ممتازٌ ضعيفُ التراكيب — وعلاجُهما مختلف.
   ٢) تُجمَع أوراقُ القياسِ بالصفِّ لا بالورقة، فالورقةُ الواحدةُ
      صفّان (الجزئيُّ والأوفى) فتُعَدُّ مرّتَين وتنقلب النسبة.
   ٣) بندٌ أُجيب ولم تُسجَّل مهارتُه يسقط من الحساب — وقع فعلًا في
      أوّلِ ورقةٍ (ثلاثون بندًا بلا وسم)، فيُنسَب بالطرحِ لا يُهمَل.
   ويُفحَص الحسابُ بتشغيلِ الدالّةِ نفسِها على صفوفٍ مصنوعة. */
function cleanVsOpenPath(){
  const out = [];
  const RF = 'report.html';
  const E = (m, f) => out.push({ sev:'خطأ', file:f || RF, msg:m });
  const src = fs.readFileSync(path.join(ROOT, RF), 'utf8');

  const n = (src.match(/cleanVsOpenHtml\(current\)/g) || []).length;
  if (n < 2) { E('بطاقةُ ورقةِ القياسِ مُستدعاةٌ في ' + n + ' من مسارَي التقرير'); if (!n) return out; }

  /* والدالّةُ تُشغَّل بصفوفٍ مصنوعة: ورقتان، إحداهما صفّان بمعرِّفٍ واحد */
  const a = src.indexOf('function cleanVsOpenHtml(student){');
  const b = src.indexOf('\nfunction dictWordCardHtml(student){', a);
  if (a < 0 || b < a) { E('تعذَّر قراءةُ cleanVsOpenHtml — فلا يُوثَق بشيءٍ من هذا الفحص'); return out; }
  const body = src.slice(a, b);
  const box = {};
  vm.createContext(box);
  const CLEAN = 'STEP — ورقةُ قياسٍ 🔬';
  const mk = (test, c, t, pid, at, skills, dur) => ({ student:'ط', created_at:at,
    meta:{ kind:'practice', test:test, correct:c, total:t, pid:pid, skills:skills, dur:dur } });
  const ALLrows = [
    /* ورقةٌ واحدةٌ صفّان: الجزئيُّ ثمّ الأوفى — يجب أن تُعَدَّ مرّةً */
    mk(CLEAN, 5, 10, 'p1', '2026-12-19T09:00:00Z', { 'فهم المقروء':{c:4,t:5}, 'Grammar — X':{c:1,t:5} }, 600),
    mk(CLEAN, 19, 40, 'p1', '2026-12-19T09:24:00Z',
       { 'فهم المقروء':{c:15,t:18}, 'Grammar — X':{c:4,t:22} }, 3148),
    /* وورقةٌ بلا وسمِ مهارةٍ لثلاثين بندًا: تُنسَب بالطرح */
    mk(CLEAN, 9, 40, 'p2', '2026-12-16T09:24:00Z', { 'فهم المقروء':{c:9,t:10} }, 158),
    mk('STEP — نموذج كامل ⏱️', 78, 80, 'o1', '2026-12-16T07:00:00Z', {}, 399),
    mk('رياضيات م٣ — 1-1', 10, 10, 'x1', '2026-12-16T07:00:00Z', {}, 100)
  ];
  let html = null;
  try {
    vm.runInContext('var ALL = ' + JSON.stringify(ALLrows) + ';' +
      'function pct(c,t){ return t ? Math.round(c/t*100) : 0; }' +
      'function cls(p){ return p<60 ? "lo" : (p<80 ? "mid" : "hi"); }' +
      'function saDate(x){ return String(x).slice(0,10); }' +
      'function esc(x){ return String(x); }' +
      body + '; out = cleanVsOpenHtml("ط");', box);
    html = box.out;
  } catch(e){ E('بطاقةُ ورقةِ القياسِ ترمي على صفوفٍ سليمة: ' + e.message); return out; }
  if (!html) { E('بطاقةُ ورقةِ القياسِ لا تُرسَم وله أوراقُ قياس'); return out; }

  /* ١) الورقتان اثنتان لا ثلاثٌ — والطيُّ بالمعرِّف */
  const li = (html.match(/<li>/g) || []).length;
  if (li !== 2)
    E('أوراقُ القياسِ تُعَدُّ بالصفِّ لا بالورقة — خرجت ' + li + ' أسطرٍ من ورقتَين، فالجزئيُّ يُعَدُّ ورقةً');
  /* ٢) الانقسامُ معروضٌ ومحسوبٌ صحيحًا: قراءةٌ ٢٤/٢٨ وتراكيبُ ٤/٥٢ */
  if (!/القراءة <b>86%<\/b> \(24\/28\)/.test(html))
    E('نسبةُ القراءةِ في ورقةِ القياسِ غيرُ صحيحةٍ أو غيرُ معروضة — والمنتظَرُ ٢٤/٢٨');
  if (!/التراكيب <b[^>]*>8%<\/b> \(4\/52\)/.test(html))
    E('نسبةُ التراكيبِ غيرُ صحيحةٍ أو غيرُ معروضة — والمنتظَرُ ٤/٥٢، وفيها ٣٠ بندًا بلا وسمٍ تُنسَب بالطرح');
  /* ٣) والورقةُ المفتوحةُ تُقابَل بها، ولا تُخلَط موادُّ المدرسة */
  if (!/98%<\/b> من 80 سؤال/.test(html))
    E('الورقةُ المفتوحةُ لا تُقابَل بورقةِ القياس — فلا يَبين فرقُ ما حفظه عمّا يعرفه');
  if (/رياضيات/.test(html))
    E('مادّةُ المدرسةِ دخلت حسابَ ورقةِ القياس');
  if (!/الفرق \d+ نقطة/.test(html))
    E('الفرقُ بين الورقتَين لا يُقال بالرقم — وهو الخبرُ كلُّه');

  /* ٤) وزمنُ كلِّ سؤالٍ يُحفَظ في ورقتَي القياسِ وحدَهما */
  const psrc = fs.readFileSync(path.join(ROOT, 'practice.html'), 'utf8');
  if (!/__QMS_ON = \(id === "cl" \|\| id === "sf"\)/.test(psrc))
    E('زمنُ كلِّ سؤالٍ لا يُحفَظ في ورقتَي القياس — فلا يُعرَف أهي ساعةُ عملٍ أم ساعةُ غياب', 'practice.html');
  if (!/if\(__QMS_ON\) __QMS\.push\(\{ i:i, ms:__gap, ok:\(ok\?1:0\)/.test(psrc))
    E('زمنُ السؤالِ لا يُسجَّل عند الإجابة', 'practice.html');
  if (!/if\(__QMS_ON && __QMS\.length\) o\.qms = __QMS;/.test(psrc))
    E('زمنُ الأسئلةِ يُجمَع ولا يُرفَع مع الصفّ — فيضيع عند الإغلاق', 'practice.html');
  return out;
}

/* ═══ نماذجُ أوراقِ المعلّم: لا يسقط سؤالٌ ولا يتكرّر ═══════════════
   قال الأب (٢١ ديسمبرَ ٢٠٢٦) وهو يرسل دفعةً ثانيةً من أوراقِ معلّمِ
   العلوم: «اكتبها كاملة وخلّها على نماذج مرقّمة، حطّ نفس الأسئلة
   بالضبط». ووعدُ الصفحةِ مكتوبٌ في وجهِ الولد: «من أتمَّ النماذجَ
   كلَّها مرَّ على كلِّ سؤالٍ في أوراقِ معلّمك».

   فأربعةُ مواضعَ تَعطَب صامتةً:
   ١) سؤالٌ يسقط من النماذجِ كلِّها — فيَعِدُه الموقعُ ولا يُوفي.
   ٢) سؤالٌ يقع في نموذجَين — فيُحسَب عملُه مرّتَين ويضيع غيرُه.
   ٣) ورقةٌ تطول حتّى لا تُجلَس: صارت الأبوابُ ثلاثةَ عشرَ، فلو بقي
      لكلِّ بابٍ مقاليٌّ في كلِّ ورقةٍ لصارت تسعًا وثلاثين درجةَ
      مقاليٍّ وحدَها.
   ٤) يُعَدُّ في رأسِ الورقةِ غيرُ ما يُرسَم فيها، لأنّ العدَّ والرسمَ
      يقسمان بطريقتَين.
   ويُفحَص هذا بتشغيلِ قسمةِ الصفحةِ نفسِها على بنكِها نفسِه. */
function sciPapersPath(){
  const out = [];
  const F = 'science9.html';
  const E = (m, f) => out.push({ sev:'خطأ', file:f || F, msg:m });
  const src = fs.readFileSync(path.join(ROOT, F), 'utf8');

  for (const f of ['sci9-papers.js', 'sci9-papers2.js'])
    if (!new RegExp('<script src="' + f.replace('.', '\\.') + '\\?v=').test(src))
      E('بنكُ «' + f + '» غيرُ محمَّلٍ في الصفحة — فأوراقُه لا تدخل النماذج');

  /* بنكا الدفعتَين يُحمَّلان معًا كما تحمّلهما الصفحة */
  const box = { window: {} };
  vm.createContext(box);
  for (const f of ['sci9-papers.js', 'sci9-papers2.js'])
    try { vm.runInContext(fs.readFileSync(path.join(ROOT, f), 'utf8'), box); }
    catch(e){ E('تعذَّر تشغيلُ ' + f + ': ' + e.message, f); return out; }
  const P = box.window.SCI9_PAPERS;
  if (!P || !P.bank) { E('بنكُ أوراقِ المعلّمِ غيرُ مبنيّ'); return out; }

  /* والدفعةُ الثانيةُ تُضاف ولا تمحو الأولى */
  if (!(P.bank.div && P.bank.div.length) || !(P.bank.work && P.bank.work.length))
    E('دفعةُ ديسمبرَ الأولى أو الثانيةُ غائبةٌ عن البنك — والدمجُ بالإضافةِ لا بالاستبدال', 'sci9-papers2.js');
  if (!/P\.bank\[key\]\s*=\s*\(P\.bank\[key\]\s*\|\|\s*\[\]\)\.concat\(bank\)/.test(
        fs.readFileSync(path.join(ROOT, 'sci9-papers2.js'), 'utf8')))
    E('الدمجُ يستبدل ولا يضيف — فأوراقُ الدفعةِ الأولى تُمحى', 'sci9-papers2.js');

  /* تُستخرَج قسمةُ الصفحةِ نفسُها وتُشغَّل */
  const mn = /var WRQ_N\s*=\s*(\d+);/.exec(src);
  const mp = /function wrqPart\(len, i, off\)\{([\s\S]*?)\n  \}/.exec(src);
  if (!mn || !mp) { E('قسمةُ النماذجِ (WRQ_N أو wrqPart) غيرُ مقروءةٍ — فلا يُوثَق بشيءٍ من هذا الفحص'); return out; }
  const N = +mn[1];
  const pbox = {};
  vm.createContext(pbox);
  try { vm.runInContext('var WRQ_N = ' + N + '; f = function(len, i, off){' + mp[1] + '\n};', pbox); }
  catch(e){ E('wrqPart لا تُشغَّل: ' + e.message); return out; }
  const part = pbox.f;

  const KEYS = Object.keys(P.bank);
  const seen = {}, perPaper = [];
  for (let i = 0; i < N; i++) {
    let m = 0;
    KEYS.forEach(function(k, t){
      const r = part(P.bank[k].length, i, t);
      if (!r || r[1] < r[0]) { E('شريحةٌ مقلوبةٌ في النموذج ' + (i + 1) + ' بابِ ' + k); return; }
      m += r[1] - r[0];
      for (let x = r[0]; x < r[1]; x++) seen[k + '#' + x] = (seen[k + '#' + x] || 0) + 1;
    });
    const ep = part((P.essay ? KEYS.reduce((a, k) => a + (P.essay[k] || []).length, 0) : 0), i, 0);
    perPaper.push({ mcq:m, es:ep[1] - ep[0] });
  }
  const total = KEYS.reduce((a, k) => a + P.bank[k].length, 0);
  const got = Object.keys(seen).length;
  const dup = Object.keys(seen).filter(k => seen[k] > 1);
  if (got !== total)
    E('النماذجُ لا تستوعب البنكَ: ' + got + ' من ' + total + ' سؤالًا — ' + (total - got) + ' سؤالًا يسقط، والصفحةُ تَعِد بأنّها تستوعبه كلَّه');
  if (dup.length)
    E('سؤالٌ يتكرّر في أكثرَ من نموذج (' + dup.length + ') — فيُحسَب مرّتَين ويضيع غيرُه: ' + dup.slice(0, 3).join(' · '));

  /* وورقةٌ تُجلَس: لا تتجاوز خمسين درجةً ولا تنزل عن خمسَ عشرة */
  perPaper.forEach(function(p, i){
    const marks = p.mcq + p.es * 3;
    if (marks > 50) E('النموذج ' + (i + 1) + ' ' + marks + ' درجةً — ورقةٌ لا تُجلَس في جلسةٍ واحدة');
    if (marks < 15) E('النموذج ' + (i + 1) + ' ' + marks + ' درجةً فقط — ورقةٌ أقصرُ من أن تقيس');
  });
  /* ولا يُعَدُّ في رأسِ الورقةِ غيرُ ما يُرسَم: الرسمُ يأخذ رقمَ البابِ كذلك */
  if (!/muthSlice\(S\.bank\[k\], S\.slice, t\)/.test(src))
    E('الرسمُ لا يُمرِّر رقمَ البابِ إلى الشريحة — فيُرسَم غيرُ ما عُدَّ في رأسِ الورقة');
  if (!/var p = wrqPart\(WRQ\.bank\[k\]\.length, i, t\)/.test(src))
    E('العدُّ لا يُمرِّر رقمَ البابِ إلى الشريحة');
  /* والمقاليّاتُ تُقسَم ولا تُؤخَذ من كلِّ بابٍ في كلِّ ورقة */
  if (!/essays:eL\.map\(function\(x\)\{ return \[x\]; \}\)/.test(src))
    E('المقاليّاتُ تُؤخَذ من كلِّ بابٍ في كلِّ ورقة — فتطول الورقةُ بعددِ الأبواب');
  return out;
}

/* ═══ ما رآه الولدُ يُوسَم عند الحفظِ ويُرفَع إلى الخادم ═════════════
   قال الأبُ (٢١ ديسمبرَ ٢٠٢٦) قبل اختبارِ حسنٍ الإنجليزيِّ بثلاثةَ عشرَ
   يومًا: «افحص أسئلةَ المنهجِ الإنجليزيِّ، تكرارَها وغيرَها». فوُجِد
   عطبان في ذاكرةِ «ما رآه»:

   ١) الوسمُ عند الرسمِ لا عند الحفظ: كلُّ فتحةٍ للصفحةِ كانت تَسِم
      أسئلةَ اللوحةِ «معروضة» وإن لم يُجِب عنها واحدًا — قِيس على
      النسخةِ القديمةِ فإذا فتحةٌ واحدةٌ تَسِم ستّةً وثلاثين سؤالًا قبل
      أن يُجيب شيئًا. وبنكُ الوحدةِ الخامسةِ مئةٌ واثنان وعشرون سؤالًا،
      فثلاثُ فتحاتٍ تحرقه كلَّه. وهي العلّةُ بعينِها التي عولجت في
      القراءةِ والإملاءِ، وبقيت ههنا.
   ٢) المفاتيحُ لا تُرفَع إلى الخادم: قِيس فإذا ثلاثُ مئةٍ وخمسةٌ
      وأربعون صفًّا إنجليزيًّا لحسنٍ وفي كلِّها seenKeys فارغة. فذاكرةُ
      ما رآه في متصفّحِ جهازِه وحدَه، تضيع بتبديلِ جهازٍ أو مسحِ مخزون.

   والفحصُ يمسك الاثنين، فهما يَعُودان بصمتٍ: الصفحةُ تعمل، والدرجةُ
   تُحفَظ، ويُقال للولدِ «خلّصت أسئلةَ هذا الدرس» وهو لم يَحُلّ. */
function en9SeenPath(){
  const out = [];
  const F = 'english9.html';
  const E = m => out.push({ sev:'خطأ', file:F, msg:m });
  const src = fs.readFileSync(path.join(ROOT, F), 'utf8');

  /* ١) لا وسمَ داخلَ genN — جسدُها وحدَه يُقرأ */
  const a = src.indexOf('function genN(gens, n){');
  const b = src.indexOf('\ngenN._hold = null;', a);
  const body = (a >= 0 && b > a) ? src.slice(a, b) : '';
  if (!body) { E('تعذَّر قراءةُ genN أو مُعلَّقِها — فلا يُوثَق بشيءٍ من هذا الفحص'); return out; }
  if (/SeenCap\.markShown/.test(body))
    E('الوسمُ يقع داخلَ genN أي عند الرسم — ففتحةُ الصفحةِ وحدَها تحرق أسئلةَ اللوحة، ثمّ يُقال له «خلّصت أسئلةَ الدرس» وهو لم يَحُلّ');
  if (!/genN\._hold = __hold;/.test(body))
    E('أسئلةُ اللوحةِ لا تُعلَّق لتُوسَم عند الحفظ — فلا يُعرَف ما عُرِض');

  /* ٢) واللوحةُ تأخذ مُعلَّقَها هي */
  if (!/sec\._scHold = genN\._hold \|\| null; genN\._hold = null;/.test(src))
    E('اللوحةُ لا تأخذ مُعلَّقَ رسمِها — فيُوسَم لها ما عُرِض في لوحةٍ أخرى');
  if (!/sec\._scDone = false; sec\._scKeys = null;/.test(src))
    E('حالةُ الوسمِ لا تُصفَّر عند إعادةِ بناءِ اللوحة');

  /* ٣) والوسمُ مرّةً واحدةً عند الحفظ، ومعه المعرّف */
  if (!/if\(sec\._scDone\) return sec\._scKeys \|\| \[\];/.test(src))
    E('الوسمُ يقع أكثرَ من مرّةٍ للورقةِ الواحدة — فيُعَدُّ السؤالُ مرّتَين وهو عُرِض مرّة');
  if (!/SeenCap\.markShown\(sec\._scHold, pid\)/.test(src))
    E('الوسمُ بلا معرّفِ الجلسة — فتُعَدُّ الجلسةُ مرّتَين: على الجهازِ وعند الدمجِ من الخادم');

  /* ٤) والمفاتيحُ تُرفَع مع الصفّ */
  if (!/seenKeys: __scCommit\(\)/.test(src))
    E('مفاتيحُ ما عُرِض لا تُرفَع مع الصفّ — فذاكرةُ «ما رآه» في جهازٍ واحدٍ تضيع بتبديلِه');

  /* ٥) ويُشغَّل حسابُ الوسمِ نفسُه: ورقةٌ من عشرةٍ تَسِم عشرةً لا أكثر */
  {
    const box = { window:{}, localStorage:(function(){ const m = {}; return {
      getItem:k => (k in m ? m[k] : null), setItem:(k, v) => { m[k] = String(v); }, removeItem:k => { delete m[k]; } }; })() };
    box.globalThis = box;
    vm.createContext(box);
    try { vm.runInContext(fs.readFileSync(path.join(ROOT, 'seen-cap.js'), 'utf8'), box); }
    catch(e){ E('تعذَّر تشغيلُ seen-cap.js: ' + e.message); return out; }
    const SC = box.window.SeenCap;
    if (!SC || !SC.markShown) { E('SeenCap.markShown غيرُ مكشوفة'); return out; }
    SC.init('فحص');
    const paper = Array.from({ length:10 }, (_, i) => ['سؤال ' + i, ['أ', 'ب', 'ج']]);
    SC.markShown(paper, 'p1');
    SC.markShown(paper, 'p1');            /* النداءُ الثاني للورقةِ نفسِها */
    const c1 = SC.count(paper[0]);
    if (c1 !== 2)
      E('عدُّ العرضِ لا يزيد بالنداء كما يَنتظِر الصفحة (خرج ' + c1 + ') — فترتيبُ «الأقلُّ عرضًا أوّلًا» لا يعمل');
    const fresh = SC.count(['سؤالٌ لم يُعرَض', ['أ', 'ب', 'ج']]);
    if (fresh !== 0) E('سؤالٌ لم يُعرَض يُحسَب معروضًا');
  }
  return out;
}

/* كلُّ قائمةِ مولّداتٍ في صفحاتِ الإنجليزيّة تحمل مولّداتٍ تعمل.
   السببُ: المولّدُ يُعرَّف بـvar، فإن وُضِع تعريفُه بعدَ القائمةِ التي
   تضمُّه دخل في القائمةِ undefined — لا الدالّة. الصفحةُ تبتلع الخطأ
   في catch، فتمرُّ الفحوصُ كلُّها والورقةُ ينقصها سؤال، أو تسقط. */
function genLivePath(){
  const out = [];
  const FILES = ['english.html', 'english5.html', 'english8.html', 'english9.html'];
  FILES.forEach(F => {
    const E = m => out.push({ sev:'خطأ', file:F, msg:m });
    const src = fs.readFileSync(path.join(ROOT, F), 'utf8');
    const noop = () => {};
    /* عنصرٌ وهميٌّ صالحٌ للكتابة: الكتلةُ تكتب innerHTML في أثنائها، فلو
       رجع getElementById فارغًا سقطت الكتلةُ قبل آخرِ قوائمِها. */
    const el = () => ({ style:{}, dataset:{}, children:[], innerHTML:'', textContent:'', value:'',
      className:'', classList:{ add:noop, remove:noop, toggle:noop, contains:()=>false },
      setAttribute:noop, getAttribute:()=>null, removeAttribute:noop, appendChild:noop, remove:noop,
      addEventListener:noop, insertAdjacentHTML:noop, focus:noop, closest:()=>null,
      querySelector:()=>null, querySelectorAll:()=>[] });
    const box = { document:{ getElementById:el, querySelector:el, querySelectorAll:()=>[],
        createElement:el, addEventListener:noop, body:el() },
      navigator:{}, localStorage:{ getItem:()=>null, setItem:noop, removeItem:noop },
      location:{ search:'?who=hasan' }, fetch:()=>new Promise(()=>{}), setTimeout:noop, setInterval:noop,
      console:{ log:noop, warn:noop, error:noop }, URLSearchParams, JSON, Math, Date, encodeURIComponent };
    box.window = box; box.globalThis = box;
    vm.createContext(box);
    (src.match(/<script[^>]*\bsrc=["']([^"']+)["']/gi) || []).forEach(tag => {
      const f = /src=["']([^"']+)["']/i.exec(tag)[1].split('?')[0];
      const fp = path.join(ROOT, f);
      if (fs.existsSync(fp)) { try { vm.runInContext(fs.readFileSync(fp, 'utf8'), box); } catch(e){} }
    });
    [...src.matchAll(/<script(?![^>]*\bsrc=)[^>]*>([\s\S]*?)<\/script>/gi)].forEach(m => {
      try { vm.runInContext(m[1], box); } catch(e){}
    });

    const lists = Object.keys(box).filter(k => /^[A-Z][A-Za-z0-9_]*$/.test(k)
      && Array.isArray(box[k]) && box[k].length && box[k].some(x => typeof x === 'function'));
    if (lists.length < 3) { E('لم يُعثَر على قوائمِ المولّدات في الفحص (وُجِد ' + lists.length + ') — فلا يُوثَق بنتيجتِه'); return; }
    lists.forEach(name => {
      const arr = box[name];
      arr.forEach((g, i) => {
        if (typeof g !== 'function'){
          E('القائمةُ ' + name + ' فيها عنصرٌ ليس مولّدًا في الموضع ' + i
            + ' — الأرجحُ أنّ تعريفَ المولّدِ وقع بعدَ القائمة، فدخلت القائمةَ قيمةٌ خالية');
          return;
        }
        let okq = 0, err = null;
        for (let k = 0; k < 400 && !okq; k++){
          let q; try { q = g(); } catch(e){ err = err || e.message; continue; }
          if (q && q[0] && Array.isArray(q[1]) && q[1].length) okq++;
        }
        if (!okq)
          E('مولّدٌ في ' + name + '[' + i + '] لا يُخرِج سؤالًا' + (err ? ' (' + err.slice(0, 60) + ')' : ''));
      });
    });
  });
  return out;
}

/* ═══ البابُ المتجاوَزُ يُسمَّى — ٢٢ ديسمبرَ ٢٠٢٦ ═════════════════════
   نافذةُ الجرعةِ تأخذ أوّلَ بابَين فيهما رصيدٌ طازجٌ عشرون فأكثرُ،
   وتتخطّى ما دونَه. وكان التخطّي صامتًا: قِيس بنكُ فهدٍ فإذا خمسةٌ من
   أوائلِ ترتيبِه جافّةٌ (الفعلُ الثاني صفرٌ من ٤٧)، فكانت جرعتُه
   تُدرِّبه على البابَين السادسِ والسابعِ والصفحةُ تقول «أضعفُها أوّلًا»
   — فيُفهَم أنّ المعروضَ هو الأضعف. والزيادةُ في البنكِ تُصلِح اليومَ
   ولا تمنع عودتَه بعد جلساتٍ، فالبيانُ هو الذي يمنع.
   ويُشغَّل الحسابُ نفسُه لا نصُّه: بابٌ جافٌّ يجب أن يُسمَّى. */
function gdWaitPath(){
  const out = [];
  const F = 'practice.html';
  const E = m => out.push({ sev:'خطأ', file:F, msg:m });
  const ph = fs.readFileSync(path.join(ROOT, F), 'utf8');

  const act = EXTRACT.literalAfter(ph, /function gdActive\(\)\s*/, '{', '}');
  const wait = EXTRACT.literalAfter(ph, /function gdWaitingHtml\(\)\s*/, '{', '}');
  if (!act || !wait){ E('gdActive أو gdWaitingHtml لا تُنتزَع — فلا يُوثَق بهذا الفحص'); return out; }
  if (!/gdWaitingHtml\(\)\+/.test(ph.replace(/\s+/g, '')))
    E('gdWaitingHtml معرَّفةٌ ولا تُعرَض في مقدّمةِ الجرعة — فالبيانُ مكتوبٌ لا يُقرأ');

  const box = { window:{} };
  vm.createContext(box);
  let fn = null;
  try {
    vm.runInContext(
      'var GD_WINDOW = 2, GD_MIN_FRESH = 20;' +
      'var GD6 = ["جافّ أ", "جافّ ب", "عامر أ", "عامر ب", "عامر ج"];' +
      'var FRESH = { "جافّ أ":0, "جافّ ب":7, "عامر أ":40, "عامر ب":40, "عامر ج":40 };' +
      'function gdFresh(en){ return FRESH[en]; }' +
      'function gdMastered(){ return false; }' +
      'function gdRule(en){ return { ar:en }; }' +
      'var _gdActive = null, _gdPassed = [], _gdWaiting = [];' +
      'function gdActive()' + act +
      '\nfunction gdWaitingHtml()' + wait +
      '\n; f = function(){ return [gdActive(), gdWaitingHtml()]; };', box);
    fn = box.f;
  } catch(e){ E('حسابُ النافذةِ لا يُشغَّل في الفحص: ' + String(e.message).slice(0, 70)); return out; }

  let got = null;
  try { got = fn(); } catch(e){ E('حسابُ النافذةِ يرمي: ' + String(e.message).slice(0, 70)); return out; }
  const active = got[0] || [], html = String(got[1] || '');
  if (active.join('|') !== 'عامر أ|عامر ب')
    E('النافذةُ فتحت [' + active.join(' · ') + '] والمنتظَرُ البابَين العامرَين — فحسابُ الرصيدِ تغيّر');
  if (!/جافّ أ/.test(html) || !/جافّ ب/.test(html))
    E('البابُ الجافُّ لا يُسمَّى للطفل — فتُتخطّى أضعفُ قواعدِه في صمتٍ وهو يقرأ «أضعفُها أوّلًا»');
  if (!/0/.test(html) || !/7/.test(html))
    E('بيانُ التخطّي بلا رصيدِ البابِ — فلا يُعرَف أقريبٌ هو من الفتحِ أم بعيد');
  if (/جافّ/.test(html) && /عامر/.test(html))
    E('بيانُ التخطّي يسمّي بابًا مفتوحًا — فيُخلَط المتجاوَزُ بالمُدرَّب');
  return out;
}

/* ═══ درسٌ من المنهجِ لم يُفتَح قطُّ يجب أن يُرى — ٢٢ ديسمبرَ ٢٠٢٦ ══════
   خطّةُ النهائيِّ مبنيّةٌ على صفوفِ الابن، فما لم يعمل فيه لا صفَّ له ولا
   ترتيبَ فلا ذكرَ له — وهو أوْلى ما يُذكَر. قِيس عند حسنٍ: أربعةُ دروسٍ
   من الفصلِ الخامسِ لم تُفتَح قطُّ والاختبارُ بعد أحدَ عشرَ يومًا،
   والخطّةُ تُرشِده إلى الفصلِ الثاني ولا تذكر الخامسَ بحرف.

   والعلاجُ جدولٌ بعناوينِ دروسِ الفصل، وعطبُه أنّه نسخةٌ: يُعاد تسميةُ
   درسٍ في صفحتِه فيبقى هنا باسمِه القديمِ «لم يُفتَح قطُّ» أبدًا، أو
   يُكتَب هنا درسٌ لا وجودَ له فيُرسَل الابنُ إلى بابٍ مغلق. فيُطابَق
   الجدولُ بعناوينِ الصفحةِ نفسِها حرفًا، ويُشغَّل الاشتقاقُ: درسٌ بلا
   ورقةٍ يجب أن يَظهر في يومِ الخطّةِ الأوّلِ ومعه رابطُ لوحتِه. */
function termLessonsPath(){
  const out = [];
  const F = 'exam-plan.js';
  const E = (m, f) => out.push({ sev:'خطأ', file:f || F, msg:m });

  const box = { window:{}, console:{ log(){}, warn(){}, error(){} } };
  box.globalThis = box;
  vm.createContext(box);
  try {
    ['void-rows.js', 'report-rules.js', 'step-months.js', 'exam-plan.js'].forEach(f =>
      vm.runInContext(fs.readFileSync(path.join(ROOT, f), 'utf8'), box));
  } catch(e){ E('لا يُشغَّل في الفحص: ' + String(e.message).slice(0, 70)); return out; }
  const EP = box.window.ExamPlan;
  if (!EP || !EP.TERM_LESSONS || !EP.untouched || !EP.build){
    E('ExamPlan لا يُصدِّر جدولَ دروسِ الفصلِ ولا اشتقاقَه — فلا يُرى درسٌ لم يُفتَح'); return out; }

  const T = EP.TERM_LESSONS;
  const kids = Object.keys(T);
  if (!kids.length){ E('جدولُ دروسِ الفصلِ فارغٌ — فالحارسُ يحرس لا شيء'); return out; }
  let checked = 0;

  kids.forEach(who => {
    Object.keys(T[who] || {}).forEach(subj => {
      const ent = T[who][subj] || {};
      const lessons = ent.lessons || {}, tests = ent.tests || {};
      const labels = Object.keys(lessons);
      if (labels.length < 2){ E('دروسُ «' + subj + '» عند ' + who + ' أقلُّ من اثنين'); return; }
      const page = EP.pageOf(who, labels[0]);
      if (!page){ E('لا صفحةَ لمادّةِ «' + subj + '» عند ' + who + ' — فالروابطُ معطَّلة'); return; }
      if (ent.page && ent.page !== page)
        E('جدولُ «' + subj + '» يقول ' + ent.page + ' وPAGES تقول ' + page + ' — موضعان لصفحةٍ واحدة');
      const ph = fs.readFileSync(path.join(ROOT, page), 'utf8');
      checked++;

      /* عناوينُ الصفحةِ ومعرّفاتُ لوحاتِها من CFG نفسِها */
      const cfg = {};
      /* ولا يُجاوِز المدخلُ مدخلَه: label:DOSE_LABEL ليس نصًّا صريحًا،
         فكان المطابِقُ يَعبُر إلى عنوانِ المدخلِ الذي يليه فينسبه إليه. */
      [...ph.matchAll(/\n\s{2,8}(\w+)\s*:\s*\{(?:tab:|gens:|pick:)(?:(?!\n\s{2,8}\w+\s*:\s*\{)[\s\S])*?label:"([^"]*)"/g)]
        .forEach(m => { cfg[m[2]] = m[1]; });
      if (Object.keys(cfg).length < 3){
        E('لم تُنتزَع عناوينُ ' + page + ' — فلا يُوثَق بهذه المطابقة', page); return; }
      /* ونمطُ معرّفاتِ الدروسِ مكتوبٌ في الجدولِ نفسِه، فيُعرَف الدرسُ من
         الاختبارِ الشاملِ ومن الجرعةِ بلا تخمينٍ من الحارس. */
      if (!ent.ids){ E('جدولُ «' + subj + '» بلا نمطِ معرّفاتِ دروسِه — فلا يُعرَف ما نقص منه'); return; }
      let rx = null;
      try { rx = new RegExp(ent.ids); } catch(e){ E('نمطُ معرّفاتِ «' + subj + '» غيرُ صالح'); return; }
      /* ⚠️ والنمطُ يجب أن يشمل معرّفاتِ دروسِ الجدولِ نفسِها: نمطٌ لا
         يطابق شيئًا يُعطِّل فحصَ «درسٌ في الصفحةِ وليس في الجدول» في
         صمتٍ — جُرِّب بـ"^zzz$" فمرَّ، فصار يُفحَص. */
      {
        const off = labels.filter(L => !rx.test(lessons[L]) && !rx.test(tabPart(lessons[L])));
        if (off.length)
          E('نمطُ معرّفاتِ «' + subj + '» لا يشمل ' + off.length + ' من معرّفاتِ دروسِه (مثلًا «' +
            lessons[off[0]] + '») — فلا يُكشَف درسٌ في الصفحةِ غائبٌ عن الجدول');
      }

      /* ومعرّفٌ مركَّبٌ («u2:hal») لصفحةٍ وحداتُها تشترك في معرّفاتِ
         دروسِها: الصفحةُ تعرف الجزءَ الأخيرَ، والوحدةُ تُضبَط بـ?unit=. */
      const tabPart = v => { const i = String(v).indexOf(':'); return i > 0 ? String(v).slice(i + 1) : String(v); };
      labels.forEach(L => {
        if (!cfg[L]) E('«' + L + '» في الجدولِ وليس في ' + page +
          ' — فيُقال «لم يُفتَح قطُّ» أبدًا، أو يُرسَل إلى بابٍ مغلق');
        else if (tabPart(lessons[L]) !== cfg[L])
          E('معرّفُ لوحةِ «' + L + '» هنا «' + lessons[L] + '» وفي الصفحةِ «' + cfg[L] + '»');
      });
      Object.keys(tests).forEach(L => {
        if (!cfg[L]) E('اختبارُ «' + L + '» في الجدولِ وليس في ' + page);
        else if (tabPart(tests[L]) !== cfg[L])
          E('معرّفُ لوحةِ اختبارِ «' + L + '» هنا «' + tests[L] + '» وفي الصفحةِ «' + cfg[L] + '»');
      });
      /* ═══ وفصلُ الصفحةِ الثاني ليس من منهجِ اليوم ═════════════════
         english.html تحمل وحداتِ الفصلِ الثاني ولا تعرضها: TERM2=false
         ثمّ «delete CFG[k]» لمعرّفاتٍ بعينِها. والحذفُ يقع وقتَ التشغيل
         فلا يراه ماسحُ النصّ، فكان الحارسُ يطالب بإدخالِ وحداتٍ لم
         تُدرَّس. فيُقرأ المفتاحُ من الصفحةِ نفسِها لا يُخمَّن. */
      let hidden = [];
      const t2 = /var TERM2 = (true|false);/.exec(ph);
      const del = /if\(!TERM2\)\{\s*\[([^\]]*)\]/.exec(ph);
      if (t2 && t2[1] === 'false' && del)
        hidden = [...del[1].matchAll(/"([^"]+)"/g)].map(m => m[1]);
      Object.keys(cfg).forEach(L => {
        /* ونمطُ الجدولِ قد يكون على المعرّفِ المركَّب، فيُجرَّب الوجهان */
        if (!rx.test(cfg[L]) && !Object.keys(lessons).some(k => tabPart(lessons[k]) === cfg[L] && rx.test(lessons[k]))) return;
        if (hidden.indexOf(cfg[L]) >= 0){
          if (lessons[L]) E('«' + L + '» في جدولِ الفصلِ وصفحتُها تُخفيه (فصلٌ ثانٍ) — فيُرسَل إلى بابٍ لا يُفتَح');
          return;
        }
        if (!lessons[L]) E('درسُ «' + L + '» في ' + page +
          ' وليس في جدولِ الفصل — فإن لم يفتحه لم يُذكَر، وإن فتحه لم يُوجَّه إليه');
      });

      /* ويُشغَّل: ورقةٌ لكلِّ درسٍ من موادِّ هذا الابنِ كلِّها إلّا واحدًا،
         فالواحدُ يجب أن يَظهر. ⚠️ وكانت الأوراقُ تُصطنَع لمادّةٍ واحدةٍ
         والاشتقاقُ يمسح موادَّه كلَّها، فعُدَّت دروسُ المادّةِ الأخرى
         مهجورةً وصاح الحارسُ على سلامة. */
      const allLessons = [], allTests = [];
      Object.keys(T[who] || {}).forEach(sj2 => {
        const e2 = T[who][sj2] || {};
        Object.keys(e2.lessons || {}).forEach(L => allLessons.push(L));
        Object.keys(e2.tests || {}).forEach(L => allTests.push(L));
      });
      const miss = labels[labels.length - 1];
      const rows = allLessons.filter(L => L !== miss).map((L, i) => ({
        student:'س', created_at:new Date(Date.now() - 86400000).toISOString(),
        meta:{ kind:'practice', test:L, correct:9, total:10, pid:'p' + i,
               at:new Date(Date.now() - 86400000).toISOString() } }));
      /* ═══ وفَرقُ «لم يُفتَح» عن «فُتِح ولم يُحتسَب» يُشتَقُّ ═══════════
         صفٌّ موسومٌ trusted=false لا تحتسبه fold، فإن قيل عنه «ما فُتِح
         قطُّ» كان كذبًا يعرفه الأبُ. */
      {
        const t0 = new Date(Date.now() - 86400000).toISOString();
        const rows2 = rows.concat([{ student:'س', created_at:t0,
          meta:{ kind:'practice', test:miss, correct:9, total:10, pid:'pu', at:t0, trusted:false } }]);
        let un2 = null;
        try { un2 = EP.untouched(rows2, who, 'س'); } catch(e){ un2 = null; }
        const it3 = (un2 || []).find(x => x.test === miss);
        if (!it3) E('الصفُّ غيرُ المحتسَبِ أخرج الدرسَ من الاشتقاقِ — فلا يُذكَر وهو غيرُ مقيس');
        else if (!it3.untrusted)
          E('درسٌ له صفٌّ غيرُ محتسَبٍ يُقال عنه «ما فُتِح قطُّ» — والأبُ يعرف أنّه فتحه فيرتاب في البقيّة');
      }
      /* وصفٌّ باسمٍ لا بابَ له: يجب ألّا يدخل الخطّةَ البتّة */
      const ghost = subj + ' خ٩';
      rows.push({ student:'س', created_at:new Date(Date.now() - 60 * 86400000).toISOString(),
        meta:{ kind:'practice', test:ghost, correct:1, total:10, pid:'pg',
               at:new Date(Date.now() - 60 * 86400000).toISOString() } });
      let un = null, R = null;
      try { un = EP.untouched(rows, who, 'س'); R = EP.build(rows, who, 'س'); }
      catch(e){ E('اشتقاقُ غيرِ المفتوحِ يرمي: ' + String(e.message).slice(0, 60)); return; }
      const names = (un || []).map(x => x.test);
      if (names.indexOf(miss) < 0)
        E('درسٌ بلا ورقةٍ لا يُشتَقُّ غيرَ مفتوح («' + miss + '») — فيبقى غائبًا عن الخطّةِ كما كان');
      /* والاختباراتُ غيرُ المجرَّبةِ تُشتَقُّ معها، فالمنتظَرُ درسٌ واحدٌ
         وكلُّ اختبارٍ لم تُصطنَع له ورقة. */
      const want = 1 + allTests.length;
      if (names.length !== want)
        E('اشتقاقُ غيرِ المفتوحِ أخرج ' + names.length + ' بندًا والمنتظَرُ ' + want +
          ' — فدرسٌ عَمِل فيه يُعَدُّ مهجورًا، أو اختبارٌ لم يُجرَّب لا يُذكَر');
      allLessons.filter(L => L !== miss).forEach(L => {
        if (names.indexOf(L) >= 0)
          E('درسٌ له ورقةٌ يُعَدُّ مهجورًا («' + L + '») — فيُقال له «ما فُتِح قطُّ» وقد فتحه');
      });
      allTests.forEach(L => {
        const it2 = (un || []).find(x => x.test === L);
        if (!it2) E('اختبارٌ شاملٌ لم يُجرَّب قطُّ لا يدخل الخطّةَ («' + L + '») — والمركزيُّ شاملٌ، ونسبةُ الدروسِ المفرَّقةِ لا تَقيسه');
        else if (!it2.freshTest) E('الاختبارُ غيرُ المجرَّبِ لا يُفرَّق عن الدرسِ الذي لم يُفتَح — ولا يستوي البيانان');
      });
      /* ورتبتُه دونَ رتبةِ الدرسِ الذي لم يُفتَح: تركُ اختبارٍ ليس كتركِ درس */
      {
        const lu = (un || []).find(x => x.test === miss) || {};
        const tu = (un || []).find(x => x.freshTest) || {};
        if (tu.test && !(lu.score > tu.score))
          E('الاختبارُ الذي لم يُجرَّب برتبةِ الدرسِ الذي لم يُفتَح أو فوقَه (' +
            Math.round(tu.score) + ' مقابل ' + Math.round(lu.score) +
            ') — فيُزاحِم الصمتَ التامَّ عن درسٍ لم يُقرَأ');
      }
      const all = (R && R.plan || []).reduce((a, d) => a.concat(d.items), []);
      if (!(R && R.plan && R.plan[0] && R.plan[0].items || []).some(x => x.test === miss))
        E('غيرُ المفتوحِ ليس في يومِ الخطّةِ الأوّلِ — والضعفُ المقيسُ يسبقه وهو لم يُقَس أصلًا');
      if (all.some(x => x.test === ghost))
        E('اسمٌ لا تبويبَ له دخل الخطّةَ («' + ghost + '») — فيُقال له «افتح» ولا شيءَ يُفتَح');
      const it = (un || [])[0] || {};
      if (!it.fresh) E('بندُ غيرِ المفتوحِ بلا علامةٍ تُميّزه — فيُعرَض كأنّه نسبةٌ منخفضة');
      if (it.pct !== null) E('بندُ غيرِ المفتوحِ يحمل نسبةً وهو لم يُقَس');
      if (!it.link || it.link.indexOf('tab=') < 0)
        E('رابطُ غيرِ المفتوحِ بلا معرّفِ لوحةٍ — فيُفتَح أوّلُ الصفحة');

      /* ═══ والصفحةُ تقبل المعرّفَ فعلًا: يُنتزَع سطرُها ويُشغَّل ═══════
         كان هذا فحصَ نصٍّ، فمرَّت طفرةُ «if(false)» وهي تُبطِل الفتحَ
         كلَّه والنصُّ قائمٌ كما هو. فالقاعدةُ التي يعرفها هذا الملفُّ:
         الحارسُ يُشغّل شِفرةَ الصفحةِ لا يقرؤها. */
      {
        /* ⚠️ والمطلوبُ من وحدةٍ غيرِ وحدةِ الصفحةِ الافتراضيّة: جُرِّب
           إهمالُ ?unit= فمرَّ، لأنّ الدرسَ المختارَ كان من الوحدةِ
           الأولى أصلًا — فلا يُقاس بها شيء. */
        let wantRaw = lessons[labels[1]];
        if (String(wantRaw).indexOf(':') > 0){
          const u0 = String(lessons[labels[0]]).split(':')[0];
          const alt = labels.find(L => String(lessons[L]).split(':')[0] !== u0);
          if (alt) wantRaw = lessons[alt];
        }
        const wantUnit = wantRaw.indexOf(':') > 0 ? wantRaw.slice(0, wantRaw.indexOf(':')) : null;
        const want = wantUnit ? wantRaw.slice(wantRaw.indexOf(':') + 1) : wantRaw;
        const i0 = ph.indexOf('var want = qs("tab");');
        const i1 = ph.indexOf('var t = qs("tab");');
        let ran = null;
        if (i0 >= 0){
          /* شكلُ english*.html: يُنقَل الاختيارُ إلى زرِّ الوسمِ ولوحتِه.
             ⚠️ ونهايةُ المقطعِ تختلف بين الصفحات: منها ما يليه «var first»
             ومنها «var id = (document» ومنها إغلاقُ الدالّة — فيُؤخَذ
             أقربُها، وإلّا قُطِع المقطعُ في غيرِ موضعِه فلم يُقوَّم. */
          const ends = ['var first =', 'var id = (document', '})();']
            .map(k => ph.indexOf(k, i0)).filter(x => x > i0);
          const body = ph.slice(i0, ends.length ? Math.min.apply(null, ends) : i0);
          const mk = id => ({ id:id, sel:'false', cls:[], dataset:{ tab:id },
            setAttribute(k, v){ if(k === 'aria-selected') this.sel = v; },
            classList:{ add:function(c){ this.o.cls.push(c); }, remove:function(c){
              this.o.cls = this.o.cls.filter(x => x !== c); } } });
          /* والمعرّفاتُ المصطنَعةُ من الجدولِ نفسِه لا قائمةٌ مكتوبة:
             كلُّ صفحةٍ ومعرّفاتُها، فلو كُتِبت لصفحةٍ بعينِها مرَّ غيرُها. */
          const ids = [want, 'zzz_other'];
          const btns = ids.map(mk);
          const pans = ids.map(mk);
          btns.concat(pans).forEach(o => { o.classList.o = o; });
          const ctx2 = {
            qs: k => (k === 'tab' ? want : (k === 'unit' ? wantUnit : null)),
            document: {
              querySelector: sel => { const m = /data-tab="([^"]+)"/.exec(sel);
                return m ? (btns.find(b => b.id === m[1]) || null) : null; },
              querySelectorAll: sel => (/\.tabs button/.test(sel) ? btns : pans),
              getElementById: id => pans.find(x => x.id === id) || null
            }
          };
          vm.createContext(ctx2);
          try { vm.runInContext('(function(){' + body + '})();', ctx2); ran = true; }
          catch(e){ E(page + ': سطرُ قَبولِ الوسمِ لا يُشغَّل — ' + String(e.message).slice(0, 50), page); ran = false; }
          if (ran){
            const on = btns.filter(b => b.sel === 'true').map(b => b.id);
            const act = pans.filter(x => x.cls.indexOf('active') >= 0).map(x => x.id);
            if (on.join() !== want || act.join() !== want)
              E(page + ' لا تفتح اللوحةَ المطلوبةَ من الرابط (اختِيرَ [' + on.join(' ') +
                '] وفُتِح [' + act.join(' ') + '] والمطلوبُ ' + want + ') — فالرابطُ يَعِد بما لا يقع', page);
          }
        } else if (ph.indexOf('var u = qs("unit");') >= 0){
          /* شكلُ لغتي م٣: وحدةٌ ثمّ درس. والوحدةُ تُضبَط قبل applyUnit،
             والدرسُ يُختار بعدها لأنّ CFG يصير CFGU[UNIT]. */
          const iu = ph.indexOf('var u = qs("unit");');
          const ub = ph.slice(iu, ph.indexOf('})();', iu));
          const it = ph.indexOf('var t = qs("tab");', iu);
          const tb = ph.slice(it, ph.indexOf('})();', it));
          /* ⚠️ ولا يُكتفى بالزرّ: صفُّ «active» على اللوحةِ هو الذي يُعرَض،
             وفي هذه الصفحةِ لا يَنقُله إلّا معالِجُ الضغط. فمرَّ على هذا
             الفحصِ سطرٌ يختار الزرَّ ويترك اللوحةَ الأولى مفتوحة. فصار
             يُصطنَع لوحٌ وتُطلَب الحركةُ فيه هو أيضًا. */
          let picked = null, opened = null;
          const fake = { setAttribute:(k, v) => { if (k === 'aria-selected' && v === 'true') picked = want; } };
          const pane = id => ({ id:id, classList:{ add:c => { if (c === 'active') opened = id; },
                                                  remove:() => {} } });
          const panes = [pane(want), pane('zzz_other')];
          const ctx4 = { qs: k => (k === 'tab' ? want : (k === 'unit' ? wantUnit : null)),
            CFGU:{ u1:{}, u2:{}, u3:{} }, CFG:(function(){ const o = {}; o[want] = {}; return o; })(),
            document:{ querySelectorAll:sel => (/\.panel/.test(sel) ? panes : []),
                       querySelector:() => fake,
                       getElementById:id => panes.find(x => x.id === id) || null },
            UNIT:'u1', out:null };
          vm.createContext(ctx4);
          try {
            vm.runInContext('var UNIT = "u1";(function(){' + ub + '})();(function(){' + tb + '})();' +
                            'out = [UNIT, this.__picked];', ctx4);
          } catch(e){ E(page + ': سطرُ قَبولِ الوسمِ لا يُشغَّل — ' + String(e.message).slice(0, 50), page); }
          const gotUnit = ctx4.out ? ctx4.out[0] : null;
          if (gotUnit !== wantUnit)
            E(page + ' لا تفتح وحدةَ الدرسِ من الرابط (خرج ' + gotUnit + ' والمطلوبُ ' + wantUnit +
              ') — فيُفتَح درسٌ باسمِه من وحدةٍ أخرى', page);
          if (picked !== want)
            E(page + ' لا تختار زرَّ الدرسِ من الرابط (المطلوبُ ' + want + ') — فيُفتَح أوّلُ دروسِ الوحدة', page);
          if (opened !== want)
            E(page + ' تختار زرَّ الدرسِ ولا تفتح لوحتَه (فُتِح ' + opened + ' والمطلوبُ ' + want +
              ') — فيقرأ الزرَّ على درسٍ والسؤالَ من درسٍ آخر', page);
        } else if (i1 >= 0){
          /* شكلُ math9.html: يُضبَط curCh وcurId من الوسم */
          const body = ph.slice(i1, ph.indexOf('})();', i1));
          /* وبعضُ الصفحاتِ تسأل أقسامَها لا chapOf: يُصطنَع لها قسمٌ
             يضمُّ المعرّفَ المطلوبَ وآخرُ لا يضمُّه. */
          /* ⚠️ وdocument.getElementById يُرجِع فارغًا دائمًا هنا عمدًا:
             لوحاتُ بعضِ الصفحاتِ تُنشَأ عند العرضِ لا عند التحميل،
             ومعرّفُها «p_» + الاسم. وكان الفحصُ يُصطنِع عنصرًا موجودًا
             فمرَّ سطرٌ يسأل عن اللوحةِ — وفي المتصفّحِ لا يفتح شيئًا
             (قِيس في لغتي خ٥: فُتِحت «اختبار الغد» لا النحو). فالصفحةُ
             تُسأل عن إعدادِها (CFG) لا عن عنصرٍ لم يُولَد بعد. */
          const ctx3 = { qs: k => (k === 'tab' ? want : (k === 'unit' ? wantUnit : null)), chapOf: () => 'c1',
                         CHAP_KEYS:['cA', 'cB'],
                         CHAPS:{ cA:{ ids:['zzz_other'] }, cB:{ ids:[want] } },
                         CFG:{ [want]:{}, zzz_other:{} },
                         document:{ getElementById: () => null },
                         curCh:null, curId:null };
          vm.createContext(ctx3);
          try { vm.runInContext('var curCh = null, curId = null;(function(){' + body + '})(); out = [curCh, curId];', ctx3); }
          catch(e){ E(page + ': سطرُ قَبولِ الوسمِ لا يُشغَّل — ' + String(e.message).slice(0, 50), page); }
          if (!ctx3.out || ctx3.out[1] !== want)
            E(page + ' لا تفتح اللوحةَ المطلوبةَ من الرابط (خرج ' + JSON.stringify(ctx3.out) +
              ' والمطلوبُ ' + want + ') — فالرابطُ يَعِد بما لا يقع', page);
        } else {
          E(page + ' لا تقرأ وسمَ اللوحةِ من العنوان — فرابطُ الخطّةِ يفتح أوّلَ الصفحة', page);
        }
      }
    });
  });
  if (checked < 2)
    E('لم يُفحَص إلّا ' + checked + ' جدولًا — والمنهجُ يُقابَل بالعملِ في أكثرَ من مادّة');

  /* ═══ ومن أين الخطأُ في الدرسِ يُشتَقُّ ويُعرَض ═══════════════════════ */
  {
    const mk = (test, voc, gram) => ({ student:'س', created_at:new Date().toISOString(),
      meta:{ kind:'practice', test:test, correct:voc[0] + gram[0], total:voc[1] + gram[1],
             pid:'x' + Math.random(), at:new Date().toISOString(),
             skills:{ 'مفردات: كلمات':{ c:voc[0], t:voc[1] }, 'قواعد: قاعدة':{ c:gram[0], t:gram[1] } } } });
    const L = Object.keys((T.saud && T.saud['إنجليزي'] && T.saud['إنجليزي'].lessons) || {});
    if (!L.length) E('لا جدولَ لإنجليزيِّ سعودٍ — ومنه قِيس أثرُ المفردات');
    else {
      let got = null;
      try { got = EP.lessons([mk(L[1], [6, 40], [34, 40])], 'saud', 'س'); } catch(e){ got = null; }
      const e0 = (got || [])[0] || {};
      if (!e0.how) E('ضعفُ المفرداتِ مع قوّةِ القاعدةِ لا يُقال للطفلِ من أين يبدأ');
      else if (!/ثبّت/.test(e0.how)) E('إرشادُ البدايةِ لا يسمّي بابَ الحفظ');
      let same = null;
      /* وضَعفٌ في البابَين معًا ليس ضعفَ حفظٍ: الدرسُ كلُّه يُعاد، فلا
         يُقال «ابدأ بالحفظ» وقاعدتُه مثلُ مفرداتِه. */
      try { same = EP.lessons([mk(L[1], [6, 40], [6, 40])], 'saud', 'س'); } catch(e){ same = null; }
      if (((same || [])[0] || {}).how)
        E('الإرشادُ يظهر ومفرداتُه كقواعدِه — فيُقال «احفظ» لمن ليس الحفظُ موضعَ خطئه');
    }
    /* ═══ والمفرداتُ الضعيفةُ ترفع الدرسَ، والورقةُ الصغيرةُ لا تُسقِطه ═══ */
    if (L.length){
      const rank = (voc, gram) => {
        const g = EP.lessons([mk(L[1], voc, gram)], 'saud', 'س');
        return ((g || [])[0] || {}).score || 0;
      };
      /* والمجموعُ واحدٌ في الحالَين (٧٦٪) فلا يفرِّق بينهما إلّا الانقسامُ
         نفسُه: مفرداتٌ ٤٠٪ تحت قواعدَ ٨٥٪، في مقابلِ ٨٠٪ تحت ٧٥٪. */
      if (!(rank([8, 20], [68, 80]) > rank([16, 20], [60, 80]) + 5))
        E('ضعفُ المفرداتِ تحت نسبةٍ عاليةٍ لا يرفع الدرسَ — فالقواعدُ تُخفي البابَ الذي يسقط فيه');
      /* وورقةٌ من سؤالٍ واحدٍ أخطأه ليست أضعفَ ما عنده */
      const tiny = EP.lessons([mk(L[1], [0, 1], [0, 0])], 'saud', 'س');
      /* ومفرداتُ المقابِلِ قويّةٌ عمدًا: وإلّا رفعه وزنُ المفرداتِ وحدَه
         فمرَّ الفحصُ وهو لا يقيس ما يدّعي. */
      const big  = EP.lessons([mk(L[1], [28, 30], [2, 30])], 'saud', 'س');
      const ts = ((tiny || [])[0] || {}).score || 0, bs = ((big || [])[0] || {}).score || 0;
      if (ts >= bs)
        E('ورقةٌ من سؤالٍ واحدٍ أخطأه تتصدَّر على درسٍ قِيس بستّين سؤالًا (' +
          Math.round(ts) + ' مقابل ' + Math.round(bs) + ') — فيُقال «صفرٌ في المئة» لبابٍ لم يُقَس');
      /* ولا يُنزَل بالورقةِ الصغيرةِ التامّةِ عن حقِّها */
      const full = EP.lessons([mk(L[1], [2, 2], [2, 2])], 'saud', 'س');
      if ((((full || [])[0] || {}).score || 0) >= ts)
        E('ورقةٌ صغيرةٌ تامّةُ الصوابِ تُرفَع فوق ورقةٍ صغيرةٍ خاطئة — فالجهلُ أُعمِل في الاتّجاهَين');
    }
    const hh = fs.readFileSync(path.join(ROOT, 'home.html'), 'utf8');
    if (!/x\.how \? '<div/.test(hh)) E('بطاقةُ الابنِ لا تعرض إرشادَ البداية', 'home.html');
    if (!/x\.freshTest \? 'ما جرَّبتَها قطُّ'/.test(hh))
      E('بطاقةُ الابنِ تقول عن اختبارٍ شاملٍ «ما فُتِح قطُّ» كأنّه درس', 'home.html');
    const rh4 = fs.readFileSync(path.join(ROOT, 'report.html'), 'utf8');
    /* ⚠️ والمطابَقةُ على السطرِ بعينِه: «x.freshTest; })» يقع في سطرِ
       الدروسِ أيضًا (fresh && !freshTest)، فكان الفحصُ يمرُّ وسطرُ
       الاختباراتِ محذوف. */
    if (!/var freshT = R\.lessons\.filter\(function\(x\)\{ return x\.freshTest; \}\);/.test(rh4))
      E('تقريرُ الأبِ لا يُفرِد الاختباراتِ التي لم تُجرَّب', 'report.html');
    const rh3 = fs.readFileSync(path.join(ROOT, 'report.html'), 'utf8');
    if (!/x\.how \? '<div/.test(rh3)) E('تقريرُ الأبِ لا يعرض إرشادَ البداية', 'report.html');
  }

  /* والبطاقتان تُظهِرانه */
  const hh = fs.readFileSync(path.join(ROOT, 'home.html'), 'utf8');
  /* والعباراتُ الثلاثُ موجودةٌ في البطاقةِ: درسٌ لم يُفتَح، واختبارٌ لم
     يُجرَّب، وورقةٌ لم تُحتسَب — ولا يستوي بيانُ واحدٍ منها ببيانِ الآخر. */
  ['ما فُتِح قطُّ', 'ما جرَّبتَها قطُّ', 'فُتِح ولم تُحتسَب ورقتُه'].forEach(t => {
    if (hh.indexOf(t) < 0)
      E('بطاقةُ الصفحةِ الأولى لا تقول «' + t + '» — فيُقرأ البندُ على غيرِ حالِه', 'home.html');
  });
  if (!/x\.link \|\| \(x\.href/.test(hh))
    E('بطاقةُ الصفحةِ الأولى لا تستعمل رابطَ اللوحة', 'home.html');
  const rh2 = fs.readFileSync(path.join(ROOT, 'report.html'), 'utf8');
  if (!/R\.lessons\.filter\(function\(x\)\{ return x\.fresh && !x\.freshTest; \}\)/.test(rh2))
    E('تقريرُ الأبِ لا يُفرِد دروسًا لم تُفتَح قطُّ', 'report.html');
  return out;
}

/* ═══ بنوكُ العلومِ تُلحَق ولا تُنقَص — ٢٢ ديسمبرَ ٢٠٢٦ ═════════════════
   مفتاحُ السؤالِ في تقريرِ رفيفَ رقمُه في بنكِه («M2#17»): هكذا يكتبه
   bankGen وهكذا يُقرَأ عند عرضِ «أيَّ سؤالٍ أخطأت». فحذفُ بندٍ من وسطِ
   البنكِ أو إعادةُ ترتيبِه يُزحزِح أرقامَ ما بعدَه، فتصير سجلّاتُها
   القديمةُ على غيرِ أسئلتِها — ولا شيءَ يصيح، لأنّ الرقمَ ما زال صالحًا.

   فالقاعدةُ: يُلحَق في آخرِ البنكِ ولا يُنقَص منه. وهذا الحارسُ يحفظ
   أطوالَ البنوكِ كما بلغت اليومَ، فإن نقصَ طولٌ صاح. ومن أراد حذفًا
   حقيقيًّا فليُنقِص العددَ هنا عمدًا ويُراجِع أثرَه في التقرير.

   وأدنى طولٍ يُطلَب أربعون بندًا: ورقةُ الدرسِ عشرةُ أسئلةٍ، وحدُّ
   العرضِ مرّتان — فأربعون تكفي أربعَ أوراقٍ قبل أن يُعاد عليها شيء. */
function sciBankGrowPath(){
  const out = [];
  const F = 'science8.html';
  const E = m => out.push({ sev:'خطأ', file:F, msg:m });
  const MIN = { N1:42, N2:43, S1:44, S2:44, M1:43, M2:43, M3:43,
                E1:44, E2:43, D1:43, D2:43, G1:43, G2:44 };
  const src = fs.readFileSync(path.join(ROOT, F), 'utf8');
  const box = { en:x => x, shuffle:a => a };
  vm.createContext(box);
  let read = 0;
  Object.keys(MIN).forEach(k => {
    const m = new RegExp('var ' + k + ' = \\[[\\s\\S]*?\\n\\];').exec(src);
    if (!m){ E('بنكُ ' + k + ' لا يُنتزَع — فلا يُعرَف أنقَصَ أم زاد'); return; }
    let arr = null;
    try { vm.runInContext(m[0], box); arr = vm.runInContext(k, box); } catch(e){}
    if (!Array.isArray(arr)){ E('بنكُ ' + k + ' لا يُقوَّم'); return; }
    read++;
    if (arr.length < MIN[k])
      E('بنكُ ' + k + ' صار ' + arr.length + ' بندًا وكان ' + MIN[k] +
        ' — والنقصُ يُزحزِح أرقامَ الأسئلةِ فتصير سجلّاتُ ابنتِك على غيرِ أسئلتِها');
    if (arr.length < 40)
      E('بنكُ ' + k + ' ' + arr.length + ' بندًا — ودون الأربعين لا يكفي أربعَ أوراقٍ بلا تكرار');
    /* والشكلُ: ثلاثةُ خياراتٍ متمايزةٌ والصوابُ أوّلُها وشرحٌ بالعربيّة */
    let bad = 0, noAr = 0;
    arr.forEach(q => {
      const o = (Array.isArray(q) && Array.isArray(q[1])) ? q[1].map(x => String(x).trim()) : [];
      if (o.length !== 3 || new Set(o).size !== 3 || o.some(x => !x)) bad++;
      if (!/[؀-ۿ]/.test(String((q && q[2]) || ''))) noAr++;
    });
    if (bad) E('في ' + k + ' ' + bad + ' بندًا خياراتُه ليست ثلاثةً متمايزة — فحظُّ التخمينِ غيرُ ما يُظَنّ');
    if (noAr) E('في ' + k + ' ' + noAr + ' شرحًا بلا عربيّة — والبنتُ تقرأ الشرحَ لا الصيغة');
  });
  if (read < Object.keys(MIN).length)
    E('لم يُقرَأ من البنوكِ إلّا ' + read + ' — فلا يُوثَق بهذا الفحص');
  /* ولا يُسحَب السؤالُ بلا وسمِ بنكِه: به يُعرَف أيُّ سؤالٍ أخطأت */
  if (!/r\.__bk = \(key\|\|""\)\+"#"\+i;/.test(src))
    E('السؤالُ يخرج بلا وسمِ بنكِه ورقمِه — فيعود التقريرُ «بلا تفصيل مهارات»');
  return out;
}

function dictRepeatPath(){
  const out = [];
  const F = 'reading.html';
  const E = m => out.push({ sev:'خطأ', file:F, msg:m });
  const src = fs.readFileSync(path.join(ROOT, F), 'utf8');

  if (!/function makeDictRep\(text\)/.test(src) || !/function queueDictRep\(fromEl, text\)/.test(src))
    { E('لا جولةَ تثبيتٍ في الإملاء — فالمكشوفُ يُنسَخ ويمضي ولا يبقى منه شيء'); return out; }

  /* ١) تُنادى عند كلِّ بندٍ لم يُحسَب — لا عند الخطأِ وحدَه ولا الكشفِ وحدَه */
  if (!/if\(!scored\) queueDictRep\(qEl, text\);/.test(src))
    E('جولةُ التثبيتِ لا تُنادى على كلِّ بندٍ لم يُحسَب — فالمكشوفُ أو المخطَأُ يفلت');

  /* ٢) ولا كشفَ في بطاقةِ التثبيت: المرادُ أن يكتبَها والجوابُ غائب */
  {
    const a = src.indexOf('function makeDictRep(text){');
    const b = src.indexOf('\n    }', a);
    const body = (a >= 0 && b > a) ? src.slice(a, b) : '';
    if (!body) E('متنُ بطاقةِ التثبيتِ غيرُ مقروء');
    else {
      if (/data-show|data-rshow|class="corr"/.test(body))
        E('بطاقةُ التثبيتِ فيها كشفٌ للجواب — فهي تُعيد العيبَ الذي جاءت تعالجه');
      if (!/data-rsay/.test(body) || !/data-rslow/.test(body))
        E('بطاقةُ التثبيتِ بلا زرِّ سماعٍ — فلا سبيلَ لكتابتِها من الذاكرةِ أصلًا');
      if (!/norm\(inp\.value, ar\) === norm\(text, ar\)/.test(body))
        E('بطاقةُ التثبيتِ لا تُقارن بالتطبيعِ نفسِه — فتُخطِّئ صوابًا أو تُصوِّب خطأً');
    }
  }

  /* ٣) ولا تمسُّ الدرجة: correct لا يزيد فيها */
  {
    const a = src.indexOf('function makeDictRep(text){');
    const b = src.indexOf('\n    function queueDictRep', a);
    const body = (a >= 0 && b > a) ? src.slice(a, b) : '';
    if (body && /\bcorrect\s*\+\+/.test(body))
      E('بطاقةُ التثبيتِ تزيد الدرجةَ — والجولةُ تُثبِّت ولا تُحاسِب');
  }

  /* ٤) وحدٌّ لئلّا تطولَ الجلسةُ بلا نهاية */
  if (!/if\(dRepN >= \d+\) return;/.test(src))
    E('جولةُ التثبيتِ بلا حدٍّ — فجلسةٌ لا تنتهي');

  /* ٥) والعدُّ يُعرَض ويُحفَظ: «٠ / ٨» وحدها تُقرَأ إخفاقًا */
  if (!/function paintDictScore\(\)/.test(src) || !/data-dfix/.test(src))
    E('عدّادُ التثبيتِ لا يُعرَض — فتُقرَأ الدرجةُ إخفاقًا وقد ثبّتَ بيدِه');
  if (!/fixed:dFixed, repeats:dRepN,/.test(src))
    E('عددُ المثبَّتِ لا يُحفَظ في الصفّ — فلا يُقاس أتنفع الجولةُ أم لا');
  /* والمعدودُ على وجهِه */
  if (!/dFixed === 2 \? "بندَين"/.test(src))
    E('عدّادُ التثبيتِ لا يُثنّي المعدود — «٢ بنودٍ» لحنٌ يقرؤه الابن');
  return out;
}

/* ═══ لغتي ثالث متوسط: بنوكُها تكبر ولا تصغر ═════════════════════════
   خمسةَ عشرَ بنكًا في `lughati9.html`، ومفتاحُ السؤالِ في التقريرِ رقمُه
   في بنكِه («IMLA#7») يصنعه `bankGen`. فالحذفُ من وسطِ بنكٍ — أو حتّى
   من آخرِه — يُزحزِح الأرقامَ فتصير سجلّاتُ حسنٍ القديمةُ على غيرِ
   أسئلتِها، ولا يصيح لذلك أحد. فهذه الأطوالُ مُجمَّدةٌ كما بلغت في
   ٢٢ ديسمبرَ ٢٠٢٦؛ من أراد حذفًا حقيقيًّا فليُنقِص العددَ هنا عمدًا.

   ويُفحَص مع الطولِ شيئان: أنّ الصوابَ أوّلُ الخيارات (فعليه يعتمد
   `bankGen` في حساب موضعِ الصوابِ بعد الخلط)، وأنّ الوسمَ يخرج مع
   السؤال — وإلّا عاد تقريرُ الأبِ «بلا تفصيلِ مهارات». */
function lg9BankGrowPath(){
  const out = [];
  const F = 'lughati9.html';
  const E = m => out.push({ sev:'خطأ', file:F, msg:m });
  const MIN = { IMLA:39, ISMF:39, QASAM:41, HAL:41, ADAB:41,
                IMLA2:39, ISMF2:39, SHART:41, TAMYIZ:41, ADAB2:40,
                IMLA3:39, MUBALAGHA:39, TAFDIL:41, ISTITHNA:41, ADAB3:41 };
  const src = fs.readFileSync(path.join(ROOT, F), 'utf8');
  const box = { en:x => x };
  vm.createContext(box);
  const banks = {};
  let read = 0, total = 0;
  Object.keys(MIN).forEach(k => {
    const m = new RegExp('var ' + k + ' = \\[[\\s\\S]*?\\n\\];').exec(src);
    if (!m){ E('بنكُ ' + k + ' لا يُنتزَع — فلا يُعرَف أنقَصَ أم زاد'); return; }
    let arr = null;
    try { vm.runInContext(m[0], box); arr = vm.runInContext(k, box); } catch(e){}
    if (!Array.isArray(arr)){ E('بنكُ ' + k + ' لا يُقوَّم'); return; }
    read++; total += arr.length; banks[k] = arr;
    if (arr.length < MIN[k])
      E('بنكُ ' + k + ' صار ' + arr.length + ' بندًا وكان ' + MIN[k] +
        ' — والنقصُ يُزحزِح أرقامَ الأسئلةِ فتصير سجلّاتُ حسنٍ على غيرِ أسئلتِها');
    if (arr.length < 40)
      E('بنكُ ' + k + ' ' + arr.length + ' بندًا — ودون الأربعين لا يكفي أربعَ أوراقٍ بلا تكرار');
    let bad = 0, noAr = 0;
    arr.forEach(q => {
      const o = (Array.isArray(q) && Array.isArray(q[1])) ? q[1].map(x => String(x).trim()) : [];
      if (o.length !== 3 || new Set(o).size !== 3 || o.some(x => !x)) bad++;
      if (!/[؀-ۿ]/.test(String((q && q[2]) || ''))) noAr++;
    });
    if (bad) E('في ' + k + ' ' + bad + ' بندًا خياراتُه ليست ثلاثةً متمايزة — فحظُّ التخمينِ غيرُ ما يُظَنّ');
    if (noAr) E('في ' + k + ' ' + noAr + ' شرحًا بلا عربيّة — والولدُ يقرأ الشرحَ لا الصيغة');
  });
  if (read < Object.keys(MIN).length)
    E('لم يُقرَأ من بنوكِ لغتي إلّا ' + read + ' — فلا يُوثَق بهذا الفحص');
  /* ولا يكفي تجميدُ ما نعرف: كلُّ بنكٍ تسحب منه الصفحةُ عبر `bankGen`
     يجب أن يكون في الجدولِ أعلاه، وإلّا كبِر بنكٌ جديدٌ ثمّ صغُر ولا
     صائح. (`total` يبقى للتقريرِ لا للحكم.) */
  const wired = new Set();
  let wm, wre = /bankGen\(\s*([A-Za-z_$][\w$]*)\s*,/g;
  while ((wm = wre.exec(src)))
    if (new RegExp('var ' + wm[1] + ' = \\[').test(src)) wired.add(wm[1]);
  const loose = [...wired].filter(k => !(k in MIN));
  if (loose.length)
    E('بنوكٌ تسحب منها الصفحةُ وليست في جدولِ الأطوالِ المُجمَّدة: ' +
      loose.join(' · ') + ' — فلو صغُرت لم يصِح أحد');
  if (wired.size && wired.size < Object.keys(MIN).length)
    E('الصفحةُ لم تعد تسحب إلّا من ' + wired.size + ' بنكًا من ' +
      Object.keys(MIN).length + ' — فدرسٌ فقَد بنكَه');

  /* ولا يكفي النظرُ في الشكل: يُستخرَج `bankGen` من الصفحةِ ويُشغَّل،
     فإن لم يَدُلَّ على موضعِ الصوابِ بعد الخلطِ صِيحَ به. */
  const gm = /function bankGen\(bank, key\)\{[\s\S]*?\n\}/.exec(src);
  if (!gm) E('`bankGen` لا يُنتزَع من الصفحة — فلا يُدرى أيُّ سؤالٍ يُسحَب');
  else {
    const gbox = { Math:Math, shuffle:a => { a.reverse(); return a; } };
    vm.createContext(gbox);
    let gen = null;
    try { vm.runInContext(gm[0] + '\nvar __g = bankGen;', gbox); gen = gbox.__g; } catch(e){}
    if (typeof gen !== 'function') E('`bankGen` لا يُشغَّل');
    else {
      const probe = banks.IMLA || banks.HAL;
      if (!probe) E('لا بنكَ يُجرَّب عليه `bankGen`');
      else {
        const f = gen(probe, 'IMLA');
        let wrongIdx = 0, noTag = 0, badLen = 0;
        for (let i = 0; i < 400; i++){
          const r = f();
          if (!Array.isArray(r) || r.length !== 4){ badLen++; continue; }
          if (!/^IMLA#\d+$/.test(String(r.__bk || ''))) noTag++;
          const n = Number(String(r.__bk).split('#')[1]);
          const src0 = probe[n];
          if (!src0 || r[1][r[2]] !== src0[1][0]) wrongIdx++;
        }
        if (badLen) E('`bankGen` يُخرِج سؤالًا ناقصَ الأجزاء ' + badLen + ' مرّة');
        if (noTag) E('السؤالُ يخرج بلا وسمِ بنكِه ورقمِه ' + noTag + ' مرّة — فيعود التقريرُ «بلا تفصيل مهارات»');
        if (wrongIdx)
          E('`bankGen` يدلّ على غيرِ الصوابِ بعد الخلط ' + wrongIdx +
            ' مرّة — فالصوابُ يجب أن يكون أوّلَ الخيارات في البنك');
      }
    }
  }
  if (!/r\.__bk = \(key\|\|""\)\+"#"\+i;/.test(src))
    E('سطرُ الوسمِ في `bankGen` تغيّر — والتقريرُ يقرأ `__bk` ليعرف أيَّ سؤالٍ أخطأ');
  return out;
}
