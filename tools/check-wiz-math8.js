/* يتحقّق من أجوبةِ وزاريِّ رفيف (wiz-math8.js) بحسابٍ مستقلّ.
 *
 * ولِمَ: قاعدةُ المستودعِ «لا يُكتَب رقمٌ لم يُقَس»، وأسوأُ ما يقع في
 * موقعٍ تعليميٍّ أن يُصحَّح الخطأُ ويُخطَّأ الصواب — لا يصيح به فحصٌ
 * بنيويٌّ ولا تلتقطه عينٌ تقرأ، والطفلةُ وحدَها تحفظ الغلط.
 *
 * والحسابُ من <b>أعدادِ المتن</b> لا من الخيارِ المخزَّن: تُستخرَج
 * الأعدادُ من نصِّ السؤالِ ثمّ يُحسَب الجوابُ حسابًا ثانيًا ثمّ
 * يُقارَن بأوّلِ الخيارات (وهو الصوابُ بقاعدةِ بنوكِ الموقع).
 *
 *   node tools/check-wiz-math8.js
 */
'use strict';
const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..');
const w = {};
new Function('window', fs.readFileSync(path.join(ROOT, 'wiz-math8.js'), 'utf8'))(w);
const B = w.WIZ_MATH8 && w.WIZ_MATH8.bank;
if (!B) { console.error('بنكُ وزاريِّ رفيف لا يُقرأ'); process.exit(1); }

const P = s => String(s).replace(/<[^>]+>/g, '')
  .replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&')
  .replace(/\s+/g, ' ').trim();
/* الأعدادُ كما تَرِد في المتن: صحيحةٌ أو عشريّةٌ أو كسرٌ، بإشارتِها */
const NUMS = s => (P(s).match(/−?\d+(?:\.\d+)?(?:\/\d+)?/g) || []);
const N = t => {
  t = String(t).replace('−', '-');
  if (t.indexOf('/') > 0){ const [a, b] = t.split('/'); return parseFloat(a) / parseFloat(b); }
  return parseFloat(t);
};
const fmtN = v => (v < 0 ? '−' : '') + Math.abs(v);
/* كسرٌ مبسَّطٌ من بسطٍ ومقام */
function gcd(a, b){ a = Math.abs(a); b = Math.abs(b); while(b){ const t = b; b = a % b; a = t; } return a || 1; }
function frac(n, d){
  if (d < 0){ n = -n; d = -d; }
  const g = gcd(n, d);
  n /= g; d /= g;
  return d === 1 ? fmtN(n) : (fmtN(n) + '/' + d);
}

/* ─── لكلِّ بندٍ كيف يُحسَب جوابُه من أعدادِ متنِه ───
   n قائمةُ الأعدادِ كما وردت نصًّا، وN تحوّل الواحدَ منها عددًا.   */
const SPEC = {
  c1: [
    n => frac(Math.round(N(n[0]) * 1000), 1000),                       /* 0.375 */
    { skip:'ترتيبُ ثلاثةِ كسورٍ — يُقابَل نصًّا أدناه', order:true },
    n => frac(N(n[0].split('/')[0]) * N(n[1].split('/')[0]),
              N(n[0].split('/')[1]) * N(n[1].split('/')[1])),          /* 2/3 × −9/4 */
    n => frac(N(n[0].split('/')[0]) * N(n[1].split('/')[1]),
              N(n[0].split('/')[1]) * N(n[1].split('/')[0])),          /* ÷ = × المقلوب */
    n => frac(N(n[0].split('/')[0]) + N(n[1].split('/')[0]), N(n[0].split('/')[1])),
    n => { const a = n[0].split('/'), b = n[1].split('/');
           const d = N(a[1]) * N(b[1]);
           return frac(N(a[0]) * N(b[1]) - N(b[0]) * N(a[1]), d); },
    { skip:'الصيغةُ العلميّة — تُقابَل نصًّا أدناه', sci:true },
    { skip:'جمعُ الأسس — تُقابَل نصًّا أدناه', pow:true }
  ],
  c2: [
    n => fmtN(Math.sqrt(N(n[0]))),
    n => fmtN(Math.round(Math.sqrt(N(n[0])))),
    { skip:'أيُّها غيرُ نسبيّ — مفهوم' },
    n => fmtN(Math.sqrt(N(n[0]) ** 2 + N(n[1]) ** 2)),
    n => fmtN(Math.sqrt(N(n[0]) ** 2 - N(n[1]) ** 2)),
    { skip:'أيُّ المجموعاتِ قائمة — تُفحَص أدناه', pyth:true },
    n => fmtN(Math.sqrt((N(n[2]) - N(n[0])) ** 2 + (N(n[3]) - N(n[1])) ** 2)),
    n => frac(Math.sqrt(N(n[0].split('/')[0])), Math.sqrt(N(n[0].split('/')[1])))
  ],
  c3: [
    n => 'س = ' + fmtN(N(n[0]) * N(n[1])),                             /* 3/4 = س/20 */
    n => 'س = ' + fmtN(N(n[0]) / N(n[1])),                             /* 5/س = 15/12 */
    n => fmtN(N(n[0]) / N(n[1])),
    n => fmtN(N(n[1]) / N(n[0])),                                      /* (2 ، 6) */
    n => fmtN(N(n[1]) / N(n[0]) * N(n[2])),                            /* 4 ، 10 ، 6 */
    n => fmtN(N(n[0]) * N(n[2])) + ' و ' + fmtN(N(n[1]) * N(n[2])),
    n => fmtN(N(n[0]) / N(n[1])),                                      /* ظلّ 12 وظلُّ المترِ 0.5 */
    n => fmtN((N(n[3]) - N(n[1])) / (N(n[2]) - N(n[0])))
  ],
  c4: [
    n => fmtN(N(n[0]) / 100 * N(n[1])),
    n => fmtN(N(n[0]) / 100 * N(n[1])),
    n => fmtN(Math.round(N(n[0]) / N(n[1]) * 100)) + '%',
    n => fmtN(N(n[1]) / (N(n[0]) / 100)),
    n => fmtN(N(n[0]) * (1 - N(n[1]) / 100)),
    n => fmtN(Math.round((N(n[1]) - N(n[0])) / N(n[0]) * 100)) + '%',
    n => fmtN(N(n[0]) / 100 * N(n[1])),
    n => fmtN(Math.round((N(n[1]) - N(n[0])) / N(n[0]) * 100)) + '%'
  ],
  c5: [
    n => fmtN(180 - N(n[0])) + '°',
    n => fmtN(90 - N(n[0])) + '°',
    n => fmtN((5 - 2) * 180) + '°',
    { skip:'عددُ الأضلاعِ مكتوبٌ بالحروف — يُقرأ في TEXT' },
    n => '(' + fmtN(N(n[0])) + ' ، ' + fmtN(-N(n[1])) + ')',
    { skip:'مقدارُ الانسحابِ مكتوبٌ بالحروف — يُقرأ في TEXT' },
    n => '(' + fmtN(-N(n[1])) + ' ، ' + fmtN(N(n[0])) + ')',
    n => fmtN(N(n[0]))
  ]
};

/* ─── بنودٌ أعدادُها في المتنِ بالحروفِ أو بالأسِّ العلويّ ───
   تُقرأ من المتنِ أيضًا، لا من ذاكرتي: للحروفِ جدولٌ صغير، وللأسِّ
   العلويِّ جدولُ أرقامِه — فيبقى الحسابُ من نصِّ السؤال.           */
const SUP = { '⁰':0,'¹':1,'²':2,'³':3,'⁴':4,'⁵':5,'⁶':6,'⁷':7,'⁸':8,'⁹':9 };
const SUPC = '[⁰¹²³⁴⁵⁶⁷⁸⁹]';
/* والتشكيلُ يُنزَع قبل مقابلةِ الكلمات: «سداسيٍّ» في المتنِ و«سداسيّ» في الجدول */
const bare = t => String(t).replace(/[\u064B-\u0652\u0640]/g, '');
const supOf = t => [...t].reduce((a, c) => (c in SUP ? a * 10 + SUP[c] : a), 0);
const toSup = v => String(v).split('').map(d => '⁰¹²³⁴⁵⁶⁷⁸⁹'[+d] || d).join('');
const WORDS = [['واحد',1],['وحدتين',2],['وحدتَين',2],['اثنت',2],['اثن',2],['ثلاث',3],['أربع',4],
               ['خمس',5],['ستّ',6],['ست',6],['سبع',7],['ثمان',8],['تسع',9],['عشر',10]];
const SIDES = [['ثلاثيّ',3],['رباعيّ',4],['خماسيّ',5],['سداسيّ',6],['سباعيّ',7],['ثمانيّ',8]];
function wordNums(t){
  const out = [];
  /* تُقرأ بترتيبِ ورودِها في الجملة */
  t = bare(t);
  const re = new RegExp(WORDS.map(w => bare(w[0])).join('|'), 'g');
  let m;
  while ((m = re.exec(t)) !== null){
    const hit = WORDS.find(w => bare(w[0]) === m[0]);
    if (hit) out.push(hit[1]);
  }
  return out;
}

const TEXT = {
  'c1#2': (n) => n.slice().sort((a, b) => N(a) - N(b)).join(' ، '),
  'c1#7': (n) => {                       /* الصيغةُ العلميّةُ من العددِ نفسِه */
    let x = N(n[0]), e = 0;
    while (x < 1){ x *= 10; e--; }
    while (x >= 10){ x /= 10; e++; }
    return (Math.round(x * 1e6) / 1e6) + ' × 10' + (e < 0 ? '⁻' : '') + toSup(Math.abs(e));
  },
  'c1#8': (n, q) => {                    /* جمعُ الأسِّ من المتنِ نفسِه */
    const t = P(q[0]);
    /* ⚠️ ولا يصحُّ المدى [⁰-⁹]: الأسُّ ١ و٢ و٣ في اللاتينيّةِ ١ (B9 B2 B3)
       وسائرُه في مدى U+2070، فالمدى يُسقِط ٢ و٣ وحدَها — وهو ما وقع. */
    const a = t.match(new RegExp('(\\d)(' + SUPC + '+)\\s*×\\s*(\\d)(' + SUPC + '+)'));
    if (!a) return 'لم يُقرأ';
    if (a[1] !== a[3]) return 'أساسانِ مختلفان';
    return a[1] + toSup(supOf(a[2]) + supOf(a[4]));
  },
  'c2#6': (n, q) => {                    /* أيُّ الخياراتِ تحقّق فيثاغورس */
    const ok = q[1].filter(o => {
      const v = (P(o).match(/\d+/g) || []).map(Number).sort((a, b) => a - b);
      return v.length === 3 && v[0] ** 2 + v[1] ** 2 === v[2] ** 2;
    });
    return ok.length === 1 ? P(ok[0]) : 'الثلاثيّاتُ القائمةُ ' + ok.length;
  },
  'c5#4': (n, q) => {                    /* عددُ الأضلاعِ من اسمِ المضلَّع */
    const t = bare(P(q[0])), hit = SIDES.find(x => t.indexOf(bare(x[0])) >= 0);
    if (!hit) return 'لم يُقرأ اسمُ المضلَّع';
    return fmtN((hit[1] - 2) * 180 / hit[1]) + '°';
  },
  'c5#6': (n, q) => {                    /* مقدارُ الانسحابِ من حروفِ المتن */
    const t = bare(P(q[0])), wn = wordNums(t);
    if (wn.length < 2) return 'لم تُقرأ الوحدات';
    const dx = /يمين/.test(t) ? wn[0] : -wn[0];
    const dy = /أسفل|لأسفل|أدنى/.test(t) ? -wn[1] : wn[1];
    return '(' + fmtN(N(n[0]) + dx) + ' ، ' + fmtN(N(n[1]) + dy) + ')';
  }
};

let done = 0, skipped = 0, bad = 0;
for (const sec of Object.keys(SPEC)){
  const items = B[sec], spec = SPEC[sec];
  if (!items || items.length !== spec.length){
    console.log('❌ ' + sec + ': البنودُ ' + (items ? items.length : 0) + ' والجدولُ ' + spec.length);
    bad++; continue;
  }
  items.forEach((q, i) => {
    const key = sec + '#' + (i + 1);
    const right = P(q[1][0]), stem = P(q[0]), nums = NUMS(stem);
    let got;
    if (TEXT[key]) got = TEXT[key](nums, q);
    else if (typeof spec[i] !== 'function'){ skipped++; return; }
    else { try { got = spec[i](nums); } catch(e){ got = 'ERR ' + e.message; } }
    done++;
    const norm = s => String(s).replace(/\s+/g, '');
    if (norm(right) !== norm(got)){
      bad++;
      console.log('❌ ' + key + '\n   المتن:   ' + stem.slice(0, 95) +
                  '\n   المخزَّن: ' + right + '\n   المحسوب: ' + got);
    }
  });
}
console.log('\nحُسِب حسابًا مستقلًّا: ' + done + ' بندًا · تُرِك للعين: ' + skipped + ' · أخطاء: ' + bad);
process.exit(bad ? 1 : 0);
