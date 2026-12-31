/* يتحقّق من أجوبةِ الاختبارِ الوزاريِّ (wiz-math9.js) بحلٍّ مستقلٍّ.
 *
 * ولِمَ: قاعدةُ هذا المستودعِ «لا يُكتَب رقمٌ لم يُقَس». وأسوأُ ما يقع
 * في موقعٍ تعليميٍّ أن يُصحَّح الخطأُ للطفلِ ويُخطَّأ الصواب — لا يظهر
 * في فحصٍ بنيويٍّ ولا في عينٍ تقرأ، والطفلُ وحدَه يحفظ الغلط.
 *
 * والتحقّقُ من <b>نصِّ السؤال</b> لا من الخيارِ المخزَّن: تُستخرَج
 * الأعدادُ (أو المعادلةُ) من المتنِ نفسِه، ثمّ يُحسَب الجوابُ حسابًا
 * ثانيًا مستقلًّا، ثمّ يُقارَن بأوّلِ الخياراتِ (وهو الصوابُ بقاعدةِ
 * بنوكِ الموقع). فلو أخطأتُ في كتابةِ خيارٍ ظهر هنا.
 *
 *   node tools/check-wiz-math.js
 */
'use strict';
const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..');
const w = {};
new Function('window', fs.readFileSync(path.join(ROOT, 'wiz-math9.js'), 'utf8'))(w);
const B = w.WIZ_MATH9 && w.WIZ_MATH9.bank;
if (!B) { console.error('بنكُ الوزاريِّ لا يُقرأ'); process.exit(1); }

/* نصٌّ خالصٌ بلا وسوم، ومسافاتٌ موحَّدة */
const P = s => String(s).replace(/<[^>]+>/g, '')
  .replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&')
  .replace(/\s+/g, ' ').trim();
/* الأعدادُ كما تَرِد في المتن، بإشارتِها */
const NUMS = s => (P(s).match(/−?\d+(?:\/\d+)?/g) || []).map(t =>
  t.indexOf('/') > 0 ? t.replace('−', '-') : parseFloat(t.replace('−', '-')));

/* ─── حلُّ معادلةٍ أو متباينةٍ في متغيّرٍ واحدٍ بالتجريب ───
   تُقرأ من المتنِ كما كُتبت، وتُجرَّب القيمُ من −٢٠٠ إلى ٢٠٠ بخطوةِ
   نصف. فالحلُّ يأتي من المعادلةِ لا من ذاكرتي.                     */
function toJS(e){
  return e
    .replace(/−/g, '-').replace(/×/g, '*').replace(/÷/g, '/')
    .replace(/\|([^|]*)\|/g, 'Math.abs($1)')
    .replace(/(\d)\s*([سx])/g, '$1*x')
    .replace(/س/g, 'x')
    .replace(/(\d|\))\s*\(/g, '$1*(')
    .replace(/\s+/g, '');
}
function relOf(eq){
  for (const r of ['≤', '≥', '<', '>', '=']) if (eq.indexOf(r) >= 0) return r;
  return null;
}
function holds(eq, x){
  const r = relOf(eq);
  const [L, R] = eq.split(r);
  let a, b;
  try { a = Function('x', 'return (' + toJS(L) + ');')(x);
        b = Function('x', 'return (' + toJS(R) + ');')(x); }
  catch(e){ return null; }
  if (!isFinite(a) || !isFinite(b)) return null;
  const EPS = 1e-9;
  if (r === '=') return Math.abs(a - b) < EPS;
  if (r === '<') return a < b - EPS;
  if (r === '>') return a > b + EPS;
  if (r === '≤') return a <= b + EPS;
  return a >= b - EPS;
}
function solveSet(eq){
  const out = [];
  for (let i = -400; i <= 400; i++){
    const x = i / 2;
    const h = holds(eq, x);
    if (h === null) return null;
    if (h) out.push(x);
  }
  return out;
}
/* الأعدادُ الصحيحةُ وحدَها تُعرَض في الجواب، والنصفُ يَكشف حلًّا غيرَ صحيح */
const fmtN = n => (n < 0 ? '−' : '') + Math.abs(n);

/* ─── جدولُ التحقّق: لكلِّ بندٍ كيف يُحسَب جوابُه من متنِه ───
   'eq' تحلُّ المعادلةَ المكتوبةَ في المتنِ وتقارن بمجموعةِ الحلّ،
   و'f' تحسب من أعدادِ المتنِ، و'skip' لبندٍ مفهوميٍّ لا عددَ فيه. */
const SPEC = {
  c1: [
    { how:'f',  fn:n => '{' + fmtN(n[1] - n[0]) + '}' },   /* س + 7 = 12 */
    { how:'eq', pick:0 },
    { how:'eq', pick:0 },
    { how:'eq', pick:0 },
    { how:'eq', pick:0 },
    { how:'eq', pick:0 },
    { how:'eq', pick:0, set:true },
    { how:'eq', pick:0, empty:true }
  ],
  c2: [
    { how:'f', fn:n => '{' + [n[0], n[2], n[4]].map(Number).sort((a,b)=>a-b).map(fmtN).join(' ، ') + '}' },
    { how:'skip', why:'مفهومُ الدالّة: يُراجَع بالعين' },
    { how:'f', fn:n => fmtN(n[0] * n[2] - n[1]) },          /* د(س)=3س−4 عند −2 */
    { how:'skip', why:'المتغيّرُ المستقلّ: مفهوم' },
    { how:'skip', why:'الصورةُ القياسيّة: تحويلُ صيغة' },
    { how:'f', fn:n => fmtN(n[2] / n[0]) },                  /* 3س+2ص=12 ، ص=0 */
    { how:'f', fn:n => fmtN((n[3] - n[1]) / (n[2] - n[0])) },
    { how:'f', fn:n => fmtN(n[0] + 9 * (n[1] - n[0])) }
  ],
  c3: [
    { how:'f', fn:n => fmtN(n[0]) },                        /* معاملُ س */
    { how:'f', fn:n => fmtN(n[1]) },                        /* 2س + ص = 8 عند س=0 */
    { how:'skip', why:'كتابةُ معادلة' },
    { how:'skip', why:'كتابةُ معادلة' },
    { how:'skip', why:'ميلُ الموازي' },
    { how:'skip', why:'ميلُ العمود' },
    { how:'skip', why:'ميلُ الأفقيّ' },
    { how:'skip', why:'ميلُ الرأسيّ' }
  ],
  c4: [
    { how:'eq', pick:0, ineq:true },
    { how:'eq', pick:0, ineq:true },
    { how:'eq', pick:0, ineq:true },
    { how:'skip', why:'أيُّها ليس حلًّا' },
    { how:'eq', pick:0, ineq:true, abs:true },
    { how:'eq', pick:0, ineq:true, abs:true },
    { how:'skip', why:'كلُّ الأعدادِ الحقيقيّة' },
    { how:'f', fn:n => fmtN(Math.floor((n[0] - n[1]) / n[2])) }
  ],
  c5: [
    { how:'sys', a:[1,1], b:[1,-1], ci:[0,1] },
    { how:'skip', why:'تعويضٌ مباشر' },
    { how:'skip', why:'عددُ الحلول' },
    { how:'skip', why:'عددُ الحلول' },
    { how:'sys', a:[3,1], b:[2,-1], ci:[1,3] },
    { how:'sys', a:[3,2], b:[1,-1], ci:[2,3] },
    { how:'skip', why:'مسألةٌ لفظيّة' },
    { how:'skip', why:'مسألةٌ لفظيّة' }
  ]
};

/* ─── استخراجُ المعادلةِ من المتن ─── */
function eqOf(stem){
  const t = P(stem);
  const m = t.match(/[^؟:،]*?[−\d|س(][^؟:،]*?(?:≤|≥|<|>|=)[^؟:،]*/);
  if (!m) return null;
  return m[0].replace(/^[^−\d|س(]*/, '').trim();
}

let bad = 0, done = 0, skipped = 0;
for (const sec of Object.keys(SPEC)){
  const items = B[sec], spec = SPEC[sec];
  if (!items || items.length !== spec.length){
    console.log('❌ ' + sec + ': عددُ البنودِ ' + (items ? items.length : 0) + ' وجدولُ التحقّقِ ' + spec.length);
    bad++; continue;
  }
  items.forEach((q, i) => {
    const s = spec[i], right = P(q[1][0]), stem = P(q[0]);
    if (s.how === 'skip'){ skipped++; return; }
    let got = null;

    if (s.how === 'eq'){
      const eq = eqOf(stem);
      if (!eq){ console.log('❌ ' + sec + '#' + (i+1) + ': لم تُقرأ المعادلةُ من المتن'); bad++; return; }
      const sol = solveSet(eq);
      if (sol === null){ console.log('❌ ' + sec + '#' + (i+1) + ': تعذّر الحسابُ — ' + eq); bad++; return; }
      if (s.empty) got = sol.length === 0 ? 'EMPTY' : 'NOT-EMPTY';
      else if (s.set) got = '{' + sol.slice().sort((a,b)=>a-b).map(fmtN).join(' ، ') + '}';
      else if (s.ineq){
        /* ═══ الحدُّ يُؤخَذ من معادلةِ المساواةِ لا من آخرِ قيمةٍ جُرِّبت ═══
           جُرِّب أوّلًا بأخذِ أكبرِ قيمةٍ تحقّق المتباينةَ من العيّنة،
           فخرج «س &lt; −4٫5» لأنّ الخطوةَ نصفٌ والطرفُ مفتوح. فالحدُّ
           جذرُ المعادلةِ نفسِها، والاتجاهُ يُعرَف بتجريبِ نقطة. */
        const rel = relOf(eq), roots = solveSet(eq.replace(rel, '='));
        if (roots === null || !roots.length){
          got = sol.length ? (sol.length > 700 ? 'ALL' : 'SOME') : 'Ø';
        } else if (roots.length === 1){
          const b = roots[0], inc = (rel === '≤' || rel === '≥');
          const below = holds(eq, b - 1);
          got = (below ? 'LE' : 'GE') + (inc ? 'E' : '') + ':' + fmtN(b);
        } else {
          const lo = Math.min(...roots), hi = Math.max(...roots);
          const inside = holds(eq, (lo + hi) / 2), inc = (rel === '≤' || rel === '≥');
          got = (inside ? 'IN' : 'OUT') + (inc ? 'E' : '') + ':' + fmtN(lo) + '|' + fmtN(hi);
        }
      }
      else got = sol.length === 1 ? 'س = ' + fmtN(sol[0]) : '{' + sol.map(fmtN).join(' ، ') + '}';
    }

    else if (s.how === 'sys'){
      /* نظامٌ من معادلتَين: تُقرأ ثوابتُه من المتنِ وتُحَلُّ بكرامر */
      const n = NUMS(stem);
      const c1 = n[s.ci[0]], c2 = n[s.ci[1]];
      const [a1, b1] = s.a, [a2, b2] = s.b;
      const d = a1 * b2 - a2 * b1;
      got = '(' + fmtN((c1 * b2 - c2 * b1) / d) + ' ، ' + fmtN((a1 * c2 - a2 * c1) / d) + ')';
    }

    else if (s.how === 'f'){
      try { got = s.fn(NUMS(stem)); } catch(e){ got = 'ERR ' + e.message; }
    }

    /* المقارنةُ على النصِّ المجرَّد، وبعضُ الصيغِ لها شكلٌ خاصّ */
    let ok;
    if (s.empty) ok = (got === 'EMPTY') && /لا حلَّ/.test(right);
    else if (s.ineq){
      const r = right.replace(/\s+/g, ' ');
      const kind = got.split(':')[0], arg = got.split(':')[1] || '';
      const [a, b] = arg.split('|');
      if (kind === 'LE')       ok = r === 'س < ' + a;
      else if (kind === 'LEE') ok = r === 'س ≤ ' + a;
      else if (kind === 'GE')  ok = r === 'س > ' + a;
      else if (kind === 'GEE') ok = r === 'س ≥ ' + a;
      else if (kind === 'IN')  ok = r === a + ' < س < ' + b;
      else if (kind === 'INE') ok = r === a + ' ≤ س ≤ ' + b;
      else if (kind === 'OUT') ok = r === 'س < ' + a + ' أو س > ' + b;
      else if (kind === 'OUTE')ok = r === 'س ≤ ' + a + ' أو س ≥ ' + b;
      else ok = false;
    }
    else ok = (right === got) || (right === 'س = ' + got) || (right.replace(/\s+/g,'') === String(got).replace(/\s+/g,''));

    done++;
    if (!ok){
      bad++;
      console.log('❌ ' + sec + '#' + (i+1) + '\n   المتن:   ' + stem.slice(0, 90) +
                  '\n   المخزَّن: ' + right + '\n   المحسوب: ' + got);
    }
  });
}

console.log('\nحُسِب حسابًا مستقلًّا: ' + done + ' بندًا · تُرِك للعين: ' + skipped +
            ' · أخطاء: ' + bad);
process.exit(bad ? 1 : 0);
