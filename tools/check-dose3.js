/* يتحقّق من أجوبةِ جرعةِ الفصلِ الثالث (dose3-math9.js) بحسابٍ مستقلّ.
 *
 * والجرعةُ تُعرَض على ابنٍ أخطأ في هذا البابِ سبعَ مرّاتٍ من ثمان،
 * فخطأٌ واحدٌ فيها يُثبِّت الغلطَ بدل أن يقلعه. فيُحسَب كلُّ جوابٍ
 * حسابًا ثانيًا من نصِّ السؤالِ نفسِه ثمّ يُقابَل بالخيارِ المخزَّن
 * (وهو الصوابُ بقاعدةِ بنوكِ الموقع).
 *
 *   node tools/check-dose3.js
 */
'use strict';
const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..');
const w = {};
new Function('window', fs.readFileSync(path.join(ROOT, 'dose3-math9.js'), 'utf8'))(w);
const B = w.DOSE3_MATH9 && w.DOSE3_MATH9.bank;
if (!B) { console.error('بنكُ الجرعةِ لا يُقرأ'); process.exit(1); }

const P = s => String(s).replace(/<[^>]+>/g, '')
  .replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&')
  .replace(/\s+/g, ' ').trim();
/* ═══ المقدارُ يُؤخَذ من وسمِه لا من وسطِ الكلام ══════════════════
   جُرِّب أوّلًا بانتزاعِ ما حولَ «=» من نصِّ السؤالِ المجرَّد، فابتلع
   الكلامَ العربيَّ قبلَه («ما ميلُ المستقيم ص = …») فلم يُقرأ شيء.
   والبنكُ يُغلِّف كلَّ مقدارٍ بـ<span class="ax">، فهو الموضعُ الصريح. */
/* ⚠️ والوسمُ صار mx في ١ يناير ٢٠٢٧ (المقدارُ يُكتَب من اليسارِ كما في
   الكتاب)، وكلمةُ العربيّةِ داخلَه معزولةٌ بـar — فتُنزَع الكلمةُ من
   وسمِها أوّلًا لئلّا يقطعَ وسمُها الداخليُّ المقدارَ عند أوّلِ إغلاق.
   ويُقبَل ax وen معهما لأنّ بنوكًا أخرى ما زالت عليهما. */
const AX = t => [...String(t)
  .replace(/<span class="ar">([\s\S]*?)<\/span>/g, '$1')
  .matchAll(/<span class="(?:ax|en|mx)">([\s\S]*?)<\/span>/g)]
  .map(m => m[1].replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&').trim());

const fmtN = v => {
  if (!isFinite(v)) return 'غيرُ معرَّف';
  const r = Math.round(v * 1e9) / 1e9;
  return (r < 0 ? '−' : '') + Math.abs(r);
};
function gcd(a, b){ a = Math.abs(a); b = Math.abs(b); while(b){ const t = b; b = a % b; a = t; } return a || 1; }
/* كسرٌ مبسَّطٌ بصيغةِ البنك: عددٌ صحيحٌ أو «ب/م» */
function frac(n, d){
  if (d === 0) return 'غيرُ معرَّف';
  if (d < 0){ n = -n; d = -d; }
  const g = gcd(n, d); n /= g; d /= g;
  return d === 1 ? fmtN(n) : (fmtN(n) + '/' + d);
}

/* ─── قراءةُ معادلةٍ خطّيّةٍ من نصِّ السؤال ───
   تُقبَل صورتان: «ص = م س + ب» (بأيِّ ترتيب) و«أ س + ب ص = جـ».
   وتُعاد المعاملاتُ [أ، ب، جـ] للصورةِ القياسيّة أ س + ب ص = جـ.   */
function readLine(t){
  /* الكسرُ المقوَّسُ يُحوَّل عشريًّا أوّلًا: «(1/2)س» ⇐ «0.5س» */
  let src = String(t).replace(/−/g, '-').replace(/\((\d+)\/(\d+)\)/g, (m, a, b) => String(a / b));
  /* ⚠️ ولا يُنتزَع ما حولَ «=» بنمطٍ يستثني النقطة: «0.5س» فيها نقطةٌ
     فكان النمطُ يقطع المقدارَ عندها ويقرأ «ص = 0». والمقدارُ الموسومُ
     رياضيّاتٌ خالصةٌ، فيُقسَم على «=» مباشرةً. */
  /* وتُفَكُّ الأقواسُ بالتوزيع: «4(س − 3)» ⇐ «4س − 12» */
  src = src.replace(/([+-]?\d*\.?\d*)\(([^)]*)\)/g, (m0, k, inner) => {
    let kk = (k === '' || k === '+') ? 1 : (k === '-' ? -1 : parseFloat(k));
    if (!isFinite(kk)) return m0;
    let t2 = inner.replace(/\s+/g, '');
    if (t2[0] !== '+' && t2[0] !== '-') t2 = '+' + t2;
    return (t2.match(/[+-][^+-]*/g) || []).map(tm => {
      const sg = (tm[0] === '-' ? -1 : 1) * (kk < 0 ? -1 : 1);
      const bd = tm.slice(1);
      const mm2 = /^(\d*\.?\d*)(س|ص)?$/.exec(bd);
      if (!mm2) return tm;
      const nv = (mm2[1] === '') ? 1 : parseFloat(mm2[1]);
      const val = nv * Math.abs(kk);
      return (sg < 0 ? '-' : '+') + val + (mm2[2] || '');
    }).join('');
  });
  const parts = src.split('=');
  if (parts.length !== 2) return null;
  const coef = side => {
    let a = 0, b = 0, c = 0;
    let s = side.replace(/\s+/g, '');
    if (!s) return [0, 0, 0];
    if (s[0] !== '+' && s[0] !== '-') s = '+' + s;
    const terms = s.match(/[+-][^+-]*/g) || [];
    for (const t2 of terms){
      const sign = t2[0] === '-' ? -1 : 1;
      const body = t2.slice(1);
      if (!body) continue;
      const mm = /^(\d*\.?\d*)(س|ص)?$/.exec(body);
      if (!mm) return null;                       /* حدٌّ لا يُقرأ: لا تُخمَّن معادلة */
      const num = (mm[1] === '' || mm[1] === '.') ? 1 : parseFloat(mm[1]);
      if (mm[2] === 'س') a += sign * num;
      else if (mm[2] === 'ص') b += sign * num;
      else c += sign * num;
    }
    return [a, b, c];
  };
  const l = coef(parts[0]), r = coef(parts[1]);
  if (!l || !r) return null;
  /* أ س + ب ص = جـ */
  return [l[0] - r[0], l[1] - r[1], r[2] - l[2]];
}
const slopeOf  = L => (L[1] === 0 ? Infinity : -L[0] / L[1]);
const yIntOf   = L => (L[1] === 0 ? null : L[2] / L[1]);
const xIntOf   = L => (L[0] === 0 ? null : L[2] / L[0]);
const asFrac   = v => {
  if (!isFinite(v)) return 'غيرُ معرَّف';
  for (let d = 1; d <= 12; d++){ const n = v * d; if (Math.abs(n - Math.round(n)) < 1e-9) return frac(Math.round(n), d); }
  return fmtN(v);
};
/* الأعدادُ كما تَرِد */
const NUMS = t => (P(t).match(/−?\d+(?:\.\d+)?(?:\/\d+)?/g) || []);
const N = t => { t = String(t).replace('−', '-');
  if (t.indexOf('/') > 0){ const [a, b] = t.split('/'); return parseFloat(a) / parseFloat(b); }
  return parseFloat(t); };

/* ─── لكلِّ بندٍ كيف يُحسَب جوابُه، من مقدارِ المتنِ الموسوم ─── */
const L0 = q => readLine(AX(q[0])[0]);
const NU = q => AX(q[0]).join(' ').match(/−?\d+(?:\.\d+)?/g).map(x => parseFloat(x.replace('−', '-')));
const SPEC = {
  s1: [ q => asFrac(slopeOf(L0(q))), q => asFrac(slopeOf(L0(q))), q => asFrac(slopeOf(L0(q))),
        q => asFrac(slopeOf(L0(q))), q => asFrac(slopeOf(L0(q))), q => asFrac(yIntOf(L0(q))) ],
  s2: [ q => asFrac(xIntOf(L0(q))), q => asFrac(yIntOf(L0(q))), q => asFrac(xIntOf(L0(q))),
        q => asFrac(yIntOf(L0(q))), q => asFrac(yIntOf(L0(q))), q => asFrac(xIntOf(L0(q))) ],
  s3: [ null, null, null, null,
        q => asFrac(slopeOf(L0(q))), q => asFrac(slopeOf(L0(q))) ],
  s4: [ null, null, null, null,
        q => { const n = NU(q); return asFrac((n[3] - n[1]) / (n[2] - n[0])); },
        null ],
  s5: [ q => asFrac(slopeOf(L0(q))), q => asFrac(-1 / slopeOf(L0(q))),
        q => asFrac(slopeOf(L0(q))), q => asFrac(-1 / slopeOf(L0(q))),
        q => asFrac(-1 / slopeOf(L0(q))), null ],
  s6: [ q => (slopeOf(L0(q)) === Infinity ? 'غيرُ معرَّف' : 'صفر'),
        q => (slopeOf(L0(q)) === Infinity ? 'غيرُ معرَّف' : 'صفر'),
        null, null, null,
        q => { const n = NU(q); const d = n[3] - n[1];
               return d === 0 ? 'صفر' : asFrac(d / (n[2] - n[0])); } ],
  /* ٧) بابُ «جرِّبْ جوابَك»: أكثرُه مفاهيمُ لا حساب، والمحسوبُ منه
     صفرُ الدالةِ (أ − ب س = 0 ⇐ س = أ ÷ ب) ومعادلةُ الأساسِ والمعدَّل
     (تُبنى في BUILD أدناه من رقمَي المتنِ لا من الخيار). */
  s7: [ q => { const n = NU(q); return asFrac(n[0] / n[1]); },
        null, null, null, null, null, null, null ]
};

/* ─── وبنودُ التحويلِ والكتابةِ تُفحَص بالمعنى: الخيارُ الصوابُ يجب
       أن يكون مكافئًا للمعادلةِ في المتن، والمشتّتاتُ لا تكافئها ─── */
function sameLine(a, b){
  if (!a || !b) return false;
  /* أ س + ب ص = جـ متناسبةٌ مع أ' س + ب' ص = جـ' */
  const cr = (x, y) => Math.abs(x - y) < 1e-9;
  const k = (a[0] !== 0 ? b[0] / a[0] : (a[1] !== 0 ? b[1] / a[1] : (a[2] !== 0 ? b[2] / a[2] : 0)));
  if (!isFinite(k) || k === 0) return false;
  return cr(b[0], a[0] * k) && cr(b[1], a[1] * k) && cr(b[2], a[2] * k);
}
const EQUIV = { s3:[0,1,2,3], s4:[5] };
/* وبنودٌ لا معادلةَ في متنِها: تُبنى المعادلةُ المنتظَرةُ من معطياتِه
   (ميلٌ ومقطعٌ، أو ميلٌ ونقطة) ثمّ تُقابَل بالخيارِ الصواب. */
const BUILD = {
  's4#1': q => { const n = NU(q); return [-n[0], 1, n[1]]; },          /* ص = م س + ب */
  's4#2': q => { const n = NU(q); const m = n[0], x0 = n[1], y0 = n[2];
                 return [-m, 1, y0 - m * x0]; },
  's4#3': q => { const n = NU(q); const m = n[0], x0 = n[1], y0 = n[2];
                 return [-m, 1, y0 - m * x0]; },          /* ميلٌ ثمّ نقطة */
  's4#4': q => { const n = NU(q); const x0 = n[0], y0 = n[1], m = n[2];
                 return [-m, 1, y0 - m * x0]; },          /* نقطةٌ ثمّ ميل */
  /* الأساسيُّ ثابتٌ والمعدَّلُ معاملُ الزمن: ص = معدَّل×س + أساسيّ.
     وهو بندُ الخطأِ الثامنِ والثلاثين في ورقتِه، فيُبنى من المتنِ
     لا يُصدَّق من الخيار. */
  's7#6': q => { const n = NU(q); const base = n[0], rate = n[1];
                 return [-rate, 1, base]; }
};

let done = 0, skipped = 0, bad = 0;
for (const sec of Object.keys(SPEC)){
  const items = B[sec], spec = SPEC[sec];
  if (!items || items.length !== spec.length){
    console.log('❌ ' + sec + ': البنودُ ' + (items ? items.length : 0) + ' والجدولُ ' + spec.length);
    bad++; continue;
  }
  items.forEach((q, i) => {
    const right = P(q[1][0]), stem = P(q[0]);
    const bkey = sec + '#' + (i + 1);
    if (BUILD[bkey]){
      done++;
      const want = BUILD[bkey](q), got = readLine(AX(q[1][0])[0]);
      if (!sameLine(want, got)){
        bad++;
        console.log('❌ ' + bkey + ' الصوابُ لا يطابق المبنيَّ من المعطيات\n   ' + stem.slice(0, 85) + '\n   ' + right);
      }
      q[1].slice(1).forEach(o => { if (sameLine(want, readLine(AX(o)[0]))){
        bad++; console.log('❌ ' + bkey + ' مشتّتٌ يكافئ الصواب: ' + P(o)); } });
      return;
    }
    if ((EQUIV[sec] || []).indexOf(i) >= 0){
      const src = readLine(AX(q[0])[0]), got = readLine(AX(q[1][0])[0]);
      done++;
      if (!sameLine(src, got)){
        bad++;
        console.log('❌ ' + sec + '#' + (i+1) + ' الصوابُ لا يكافئ المتن\n   ' + stem.slice(0, 80) + '\n   ' + right);
        return;
      }
      /* ولا يكافئه مشتّتٌ آخر */
      q[1].slice(1).forEach(o => {
        if (sameLine(src, readLine(AX(o)[0]))){
          bad++;
          console.log('❌ ' + sec + '#' + (i+1) + ' مشتّتٌ يكافئ الصواب: ' + P(o));
        }
      });
      return;
    }
    if (!spec[i]){ skipped++; return; }
    let got; try { got = spec[i](q); } catch(e){ got = 'ERR ' + e.message; }
    done++;
    const norm = s => String(s).replace(/\s+/g, '');
    if (norm(right) !== norm(got)){
      bad++;
      console.log('❌ ' + sec + '#' + (i+1) + '\n   المتن:   ' + stem.slice(0, 85) +
                  '\n   المخزَّن: ' + right + '\n   المحسوب: ' + got);
    }
  });
}
console.log('\nحُسِب حسابًا مستقلًّا: ' + done + ' بندًا · تُرِك للعين: ' + skipped + ' · أخطاء: ' + bad);
process.exit(bad ? 1 : 0);
