/* ============================================================
   تدقيقُ أسئلةِ الفصلَين الثالثِ والرابعِ — رياضيّاتُ ثالثِ متوسّط

   طلبُ الأب (١ ديسمبر ٢٠٢٦): «شيك على أسئلة الفصل الثالث والرابع
   رياضيات حسن». وهذا هو ذلك الفحصُ، مثبَّتًا في المستودعِ لا جلسةً
   تمضي: كلُّ سؤالٍ يُحَلُّ حلًّا مستقلًّا من نصِّه كما يراه حسن، لا من
   مفاتيحِ مولّدِه — فلو غُيِّر مولّدٌ يومًا فأخطأ حسابَه صاح الفحصُ.

   وبُنيت فيه ثلاثُ مصفاةٍ:
   أوّلًا: بنيويٌّ — ثلاثةُ خيارات، لا مكرَّرَ فيها (قبل العرضِ وبعدَه)،
          ودليلُ الجوابِ في المدى، ولكلٍّ شرح.
   وثانيًا: حسابيٌّ — يُحَلُّ السؤالُ ويُقارَن بالموسوم. والمتبايناتُ
          تُحَلُّ بتحليلِ عبارتِها إلى (أ×س + ب) ثمّ بالقاعدةِ: القسمةُ
          على سالبٍ تعكس الاتجاه. والقيمةُ المطلقةُ بحدَّيها.
   وثالثًا: لسانيٌّ ورسميٌّ — معامِلُ الواحدِ لا يُكتَب، والكسرُ يُختصَر
          ويُقوَّس، و«كلّ» يليها مفردٌ مجرورٌ و«عدد» يليها جمعٌ مجرور.
          (كان في الورقةِ «عن كل تنزيلًا إضافيًّا» و«عدد ساعة (ن)»
          و«6/3ص» و«ص = 1س − 9» — وحسابُها كلُّه صحيح.)
   ============================================================ */
const fs = require('fs'), vm = require('vm'), path = require('path');
const ROOT = path.join(__dirname, '..');
const N = +(process.env.M9_ROUNDS || 250);

/* ── تحميلُ الصفحةِ في صندوقٍ بلا متصفّح ── */
function loadPage(file){
  const src = fs.readFileSync(path.join(ROOT, file), 'utf8');
  const noop = () => {};
  const el = () => ({ style:{}, dataset:{}, classList:{ add:noop, remove:noop, toggle:noop, contains:()=>false },
                      addEventListener:noop, appendChild:noop, removeChild:noop, querySelector:()=>null,
                      querySelectorAll:()=>[], setAttribute:noop, getAttribute:()=>null,
                      insertAdjacentHTML:noop, remove:noop, focus:noop, click:noop, innerHTML:'', textContent:'' });
  const box = { Math, JSON, Date, parseInt, parseFloat, isNaN, String, Number, Array, Object,
    RegExp, Error, encodeURIComponent, URLSearchParams, Promise,
    setTimeout:noop, setInterval:noop, clearTimeout:noop,
    console:{ log:noop, warn:noop, error:noop },
    localStorage:{ getItem:()=>null, setItem:noop, removeItem:noop },
    fetch:()=>new Promise(()=>{}),
    location:{ search:'?who=hasan', href:'', hash:'' },
    navigator:{ userAgent:'node', onLine:true } };
  box.document = { getElementById:()=>null, querySelector:()=>null, querySelectorAll:()=>[],
                   createElement:el, addEventListener:noop, body:el(),
                   documentElement:{ style:{ setProperty:noop }, classList:{ add:noop, remove:noop } }, title:'' };
  box.window = box; box.globalThis = box; box.self = box;
  vm.createContext(box);
  for (const s of [...src.matchAll(/<script[^>]*\bsrc=["']([^"']+)["']/gi)].map(m => m[1].split('?')[0])){
    const p = path.join(ROOT, s);
    if (fs.existsSync(p)) { try { vm.runInContext(fs.readFileSync(p, 'utf8'), box); } catch(e){} }
  }
  for (const b of [...src.matchAll(/<script(?![^>]*\bsrc=)[^>]*>([\s\S]*?)<\/script>/gi)].map(m => m[1]))
    { try { vm.runInContext(b, box); } catch(e){} }
  return box;
}
const box = loadPage('math9.html');
const P = plain;   /* اختصارٌ مستعمَلٌ في الفحوص */

/* حلٌّ مستقلٌّ لأسئلةِ المتبايناتِ والدوالِّ من نصِّ السؤالِ نفسِه،
   لا من مفاتيحِ المولّد — فلو أخطأ المولّدُ حسابَه ظهر الخطأ. */

const VARS = 'سصنقكلمعهـوطجح';

function plain(s){
  return String(s)
    .replace(/<\/?[a-zA-Z][^>]*>/g, '')
    .replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&')
    .replace(/ /g, ' ')
    .replace(/,/g, '')                     /* ١,٤٨٥ → 1485 */
    .replace(/[−–—]/g, '-')  /* − – — → - */
    .replace(/\s+/g, ' ').trim();
}

/* يحوّل عبارةً عربيّةً خطّيّةً في متغيّرٍ واحدٍ إلى دالّةٍ عدديّة */
function toFn(expr, v){
  let s = plain(expr).replace(/ /g, '');
  if (!s) return null;
  for (const c of s) if (VARS.indexOf(c) >= 0 && c !== v) return null;
  /* كسرٌ معامِلٌ:  5/3س  →  (5/3)*س */
  s = s.replace(new RegExp('(\\d+)\\/(\\d+)(?=' + v + ')', 'g'), '($1/$2)*');
  /* المتغيّرُ رمزًا واحدًا */
  s = s.split(v).join('V');
  /* ضربٌ ضمنيّ: بين رقمٍ ومتغيّرٍ أو قوس، وبين قوسٍ وما بعده */
  s = s.replace(/(\d)(?=[V(])/g, '$1*');
  s = s.replace(/V(?=[\d(])/g, 'V*');
  s = s.replace(/\)(?=[\dV(])/g, ')*');
  if (/[^0-9V()*/+\-.]/.test(s)) return null;
  try {
    const f = new Function('V', 'return (' + s + ');');
    const a = f(1) - f(0), b = f(0);
    if (!isFinite(a) || !isFinite(b)) return null;
    if (Math.abs(f(5) - (5*a + b)) > 1e-9) return null;   /* خطّيّةٌ فعلًا */
    return { a:a, b:b };
  } catch(e){ return null; }
}

const OPS = ['<=', '>=', '≤', '≥', '<', '>'];
function normOp(o){ return o === '<=' ? '≤' : o === '>=' ? '≥' : o; }
function flip(o){ return { '<':'>', '>':'<', '≤':'≥', '≥':'≤' }[o]; }

/* يحلّ  L op R  فيعيد { v, op, n } أو {kind:'all'|'empty'} */
function solveLinear(L, R, op, v){
  const l = toFn(L, v), r = toFn(R, v);
  if (!l || !r) return null;
  const a = l.a - r.a, b = l.b - r.b;       /* a·v + b  op  0 */
  op = normOp(op);
  if (a === 0){
    const t = (op === '<' ) ? (b < 0) : (op === '>') ? (b > 0)
            : (op === '≤') ? (b <= 0) : (b >= 0);
    return { kind: t ? 'all' : 'empty' };
  }
  const n = -b / a;
  return { kind:'bound', v:v, op: a > 0 ? op : flip(op), n:n };
}

/* يقرأ «{ ن | ن ≤ 12 }» أو «{ ق | ق < 1 أو ق > 12 }» أو «{ س | 1 ≤ س < 7 }» */
function parseSet(txt){
  let s = plain(txt).replace(/[{}]/g, ' ').replace(/\s+/g, ' ').trim();
  if (/الخالية|لا حلّ|لا حل/.test(s)) return { kind:'empty' };
  if (/الحقيقية/.test(s)) return { kind:'all' };
  const bar = s.indexOf('|');
  if (bar >= 0) s = s.slice(bar + 1).trim();
  const V = (s.match(new RegExp('[' + VARS + ']')) || [])[0];
  if (!V) return null;
  /* مركّبةٌ بأو */
  if (/أو/.test(s)){
    const parts = s.split('أو').map(x => x.trim());
    const ps = parts.map(p => one(p, V));
    if (ps.some(x => !x)) return null;
    return { kind:'or', v:V, parts:ps.sort((x,y) => x.op < y.op ? -1 : x.op > y.op ? 1 : x.n - y.n) };
  }
  /* صورةٌ مزدوجة:  1 ≤ س < 7   */
  const dbl = new RegExp('^(-?[\\d.]+)\\s*(≤|<)\\s*' + V + '\\s*(≤|<)\\s*(-?[\\d.]+)$').exec(s);
  if (dbl) return { kind:'dbl', v:V, lo:+dbl[1], loOp:dbl[2], hi:+dbl[4], hiOp:dbl[3] };
  const o = one(s, V);
  return o ? { kind:'bound', v:V, op:o.op, n:o.n } : null;

  function one(p, V){
    p = p.replace(/و\s*$/, '').replace(new RegExp('^و'), '').trim();
    let m = new RegExp('^' + V + '\\s*(≤|≥|<|>)\\s*(-?[\\d.]+)$').exec(p);
    if (m) return { op:m[1], n:+m[2] };
    m = new RegExp('^(-?[\\d.]+)\\s*(≤|≥|<|>)\\s*' + V + '$').exec(p);
    if (m) return { op:flip(m[2]), n:+m[1] };
    return null;
  }
}

function sameSol(a, b){
  if (!a || !b) return false;
  if (a.kind !== b.kind) {
    /* المدى المزدوج = (و) بين حدَّين */
    if (a.kind === 'dbl' && b.kind === 'and') return sameSol(b, a);
    return false;
  }
  if (a.kind === 'all' || a.kind === 'empty') return true;
  if (a.kind === 'bound') return a.op === b.op && Math.abs(a.n - b.n) < 1e-9;
  if (a.kind === 'dbl')
    return a.loOp === b.loOp && a.hiOp === b.hiOp &&
           Math.abs(a.lo - b.lo) < 1e-9 && Math.abs(a.hi - b.hi) < 1e-9;
  if (a.kind === 'or')
    return a.parts.length === b.parts.length &&
           a.parts.every((p, i) => p.op === b.parts[i].op && Math.abs(p.n - b.parts[i].n) < 1e-9);
  return false;
}



const bad = {}, seen = {}, okN = {}, noSolve = {};
function flag(g, why, q){
  const k = g + ' ⟂ ' + why;
  bad[k] = bad[k] || { n:0, ex:null };
  bad[k].n++;
  if (!bad[k].ex) bad[k].ex = P(q[0]) + '  ⟶ الموسوم: ' + P(q[1] ? q[1][q[2]] : '');
}
const num = s => +String(s).replace(/[−–]/g, '-').replace(/,/g, '');
const close = (a, b) => isFinite(a) && isFinite(b) && Math.abs(a - b) < 1e-9;
function frac(s){
  s = String(s).replace(/[−–]/g, '-').trim();
  const m = /^(-?)(\d+)\/(\d+)$/.exec(s);
  if (m) return (m[1] ? -1 : 1) * (+m[2] / +m[3]);
  return +s;
}
function varOf(s){ const m = P(s).match(new RegExp('[' + VARS + ']')); return m ? m[0] : null; }
function splitOps(body){
  const out = []; let cur = ''; const b = P(body);
  for (let i = 0; i < b.length; i++){
    if ('<>≤≥'.indexOf(b[i]) >= 0){ out.push({ t:cur, op:b[i] }); cur = ''; continue; }
    cur += b[i];
  }
  out.push({ t:cur, op:null });
  return out;
}
/* يقرأ «ص = م س + ب» من نصٍّ، ويُرجع {m,b} */
function readSI(t, after){
  const re = new RegExp((after || '') + '\\s*ص\\s*=\\s*(\\(?-?[\\d.\\/]*\\)?)\\s*س\\s*(?:([+-])\\s*([\\d.\\/]+))?');
  const m = re.exec(P(t));
  if (!m) return null;
  const raw = (m[1] || '').replace(/[()]/g, '');
  const c = raw === '' ? 1 : raw === '-' ? -1 : frac(raw);
  const b = m[2] ? (m[2] === '-' ? -1 : 1) * frac(m[3]) : 0;
  return { m:c, b:b };
}

function ansSI(A){
  /* صيغةُ العرض: المعامِلُ قد يكون مقوَّسًا كسريًّا، وقد يُحذَف واحدُه،
     وقد يُحذَف المقطعُ الصاديُّ إن كان صفرًا. */
  const t = P(A);
  const m = /ص\s*=\s*(\(?-?[\d.\/]*\)?)\s*س\s*(?:([+-])\s*([\d.\/]+))?/.exec(t);
  if (!m) return null;
  const raw = (m[1] || '').replace(/[()]/g, '');
  const c = raw === '' ? 1 : raw === '-' ? -1 : frac(raw);
  const b = m[2] ? (m[2] === '-' ? -1 : 1) * frac(m[3]) : 0;
  return { m:c, b:b };
}

/* ════════ أجوبةُ أسئلةِ المفاهيمِ — أكتبُها بنفسي من المنهج ════════
   وهذا تدقيقٌ مستقلٌّ حقًّا: لو وُسِم الجوابُ الخطأُ صحيحًا صاح. */
const CONCEPT = [
  [/لماذا لا نستطيع تحديد ميل المستقيم الرأسيّ/, /التغيّر في س يساوي صفرًا/],
  [/ما ميل أيّ مستقيمٍ أفقيّ/,                   /^صفر/],
  [/أيّ المستقيمَين ميله غير معرّف/,              /الرأسيّ/],
  [/كيف تُكتب صيغة الميل والمقطع النهائية/,       /^ص\s*=\s*م\s*س\s*\+\s*ب$/],
  [/ما أوّل خطوةٍ لكتابة معادلة الميل ونقطة/,      /نحسب الميل من النقطتين أوّلًا/],
  [/الشرط الجبريّ الذي يربط بينهما/,              /حاصل ضربهما يساوي -1/],
  [/ما العلاقة بين مستقيمٍ أفقيٍّ وآخرَ رأسيّ/,     /متعامدان/],
  [/في أيّ اتجاهٍ يُظلَّل خط الأعداد/,             null],   /* يُفحَص حسابيًّا أدناه */
  [/الدائرة المفرغة/,                            /خارج الحل/],
  [/إذا ضربنا الطرفين في -1 بلا عكس الاتجاه/,      /وهي خاطئة/],
  [/لماذا نعكس اتجاه المتباينة عند الضرب في عددٍ سالب/, /يعكس ترتيب الأعداد/],
  [/وبقيت جملةٌ خاطئة/,                          /الخالية/],
  [/وبقيت جملةٌ صحيحة/,                           /الحقيقية/],
  [/يكفي تحقّق إحدى المتباينتين/,                 /^أو/],
  [/يلزم تحقّق المتباينتين معًا/,                  /^و\s*\(And\)/],
  [/بالرمز > أو ≥ تتحوّل/,                        /^أو/],
  [/بالرمز < أو ≤ تتحوّل/,                        /^و\s*\(And\)/],
];

/* ════════════════ الحالّون، كلٌّ باسمِ مولّدِه ════════════════ */
const SOLVE = {
  /* ── ٣-١ ── */
  g31IdSI(q){
    const e = readSI(q[0], 'مستقيم'); if (!e) return null;
    const m = /الميل\s*=\s*(-?[\d.\/]+)\s*،\s*المقطع الصادي\s*=\s*(-?[\d.\/]+)/.exec(P(q[1][q[2]]));
    if (!m) return false;
    return close(frac(m[1]), e.m) && close(frac(m[2]), e.b);
  },
  g31ConvertToSI(q){
    const m = /المعادلة\s*(-?\d+)\s*س\s*([+-])\s*(\d+)\s*ص\s*=\s*(-?\d+)/.exec(P(q[0]));
    if (!m) return null;
    const A = +m[1], B = (m[2] === '-' ? -1 : 1) * +m[3], C = +m[4];
    if (!B) return null;
    const a = ansSI(q[1][q[2]]); if (!a) return false;
    return close(a.m, -A/B) && close(a.b, C/B);
  },
  g31YIntPoint(q){
    const e = readSI(q[0], 'مستقيم'); if (!e) return null;
    const m = /\(\s*(-?[\d.]+)\s*،\s*(-?[\d.]+)\s*\)/.exec(P(q[1][q[2]]));
    if (!m) return false;
    return num(m[1]) === 0 && close(num(m[2]), e.b);
  },
  g31PlotPoint(q){
    const t = P(q[0]);
    const k = /س\s*=\s*(-?\d+)/.exec(t); const e = readSI(t, 'مستقيم');
    if (!k || !e) return null;
    return close(num(P(q[1][q[2]])), e.m * +k[1] + e.b);
  },
  g31LineTypes: concept,
  /* ── ٣-٢ ── */
  g32FromSlopePoint(q){
    const m = /بالنقطة\s*\(\s*(-?\d+)\s*،\s*(-?\d+)\s*\)\s*وميله\s*(-?\d+)/.exec(P(q[0]));
    if (!m) return null;
    const x = +m[1], y = +m[2], s = +m[3];
    const a = ansSI(q[1][q[2]]); if (!a) return false;
    return close(a.m, s) && close(a.b, y - s*x);
  },
  g32FromTwoPoints(q){
    const p = twoPts(q[0]); if (!p) return null;
    const a = ansSI(q[1][q[2]]); if (!a) return false;
    return close(a.m, p.s) && close(a.b, p.y1 - p.s*p.x1);
  },
  g32Predict(q){
    const t = P(q[0]);
    const e = readSI(t, 'بالمعادلة'); const k = /بعد\s*(\d+)\s*سنوات/.exec(t);
    if (!e || !k) return null;
    return close(num(P(q[1][q[2]])), e.m * +k[1] + e.b);
  },
  g32WriteFromWords(q){
    const t = P(q[0]);
    const m = /في البداية\s*(-?[\d.]+)[^،]*،\s*ويتغيّر بمقدار\s*(-?[\d.]+)/.exec(t);
    if (!m) return null;
    const a = ansSI(q[1][q[2]]); if (!a) return false;
    return close(a.m, num(m[2])) && close(a.b, num(m[1]));
  },
  g32Method: concept,
  /* ── ٣-٣ ── */
  g33PointSlopeForm(q){
    const m = /بالنقطة\s*\(\s*(-?\d+)\s*،\s*(-?\d+)\s*\)\s*وميله\s*(-?\d+)/.exec(P(q[0]));
    if (!m) return null;
    return psOk(q[1][q[2]], +m[3], +m[1], +m[2]);
  },
  g33FromTwoPointsPS(q){
    const p = twoPts(q[0]); if (!p) return null;
    return psOk(q[1][q[2]], p.s, p.x1, p.y1);
  },
  g33ConvertToSI(q){
    const e = readPS(q[0]); if (!e) return null;
    const a = ansSI(q[1][q[2]]); if (!a) return false;
    return close(a.m, e.m) && close(a.b, e.y1 - e.m*e.x1);
  },
  g33ConvertToStandard(q){
    const e = readPS(q[0]); if (!e) return null;
    const A = P(q[1][q[2]]);
    const m = /(-?\d*)\s*س\s*([+-])\s*(\d*)\s*ص\s*=\s*(-?[\d.]+)/.exec(A);
    if (!m) return false;
    const A1 = m[1] === '' ? 1 : m[1] === '-' ? -1 : +m[1];
    const B1 = (m[2] === '-' ? -1 : 1) * (m[3] === '' ? 1 : +m[3]);
    if (!B1) return false;
    return close(-A1/B1, e.m) && close(num(m[4])/B1, e.y1 - e.m*e.x1);
  },
  g33WhenPS: concept,
  /* ── ٣-٤ ── */
  g34ParallelSlope(q){
    const t = P(q[0]);
    const e = readSI(t, 'مستقيم');
    const said = /يساوي\s*(-?[\d.\/]+)/.exec(t);
    if (!e || !said) return null;
    /* وتُفحَص دعوى السؤالِ نفسِها: «ميله يساوي كذا» */
    if (!close(frac(said[1]), e.m)) return false;
    return close(frac(P(q[1][q[2]])), e.m);
  },
  g34PerpSlope(q){
    const m = /يساوي\s*(-?[\d.\/]+)/.exec(P(q[0])); if (!m) return null;
    const s = frac(m[1]); if (!s) return null;
    return close(frac(P(q[1][q[2]])), -1/s);
  },
  g34Classify(q){
    const t = P(q[0]);
    const m = /المستقيمين\s*ص\s*=\s*\(?(-?[\d.\/]*)\)?\s*س[^و]*وص\s*=\s*\(?(-?[\d.\/]*)\)?\s*س/.exec(t);
    if (!m) return null;
    const one = x => x === '' ? 1 : x === '-' ? -1 : frac(x);
    const a = one(m[1]), b = one(m[2]), A = P(q[1][q[2]]);
    const rel = close(a, b) ? 'par' : close(a*b, -1) ? 'perp' : 'none';
    return rel === 'par' ? /^متوازيان/.test(A)
         : rel === 'perp' ? /^متعامدان/.test(A)
         : /لا متوازيان/.test(A);
  },
  g34LineThroughParallel(q){ return through(q, 'يوازي'); },
  g34LineThroughPerp(q){ return through(q, 'يعامد'); },
  g34HorizVertConcept: concept,
  /* ── ٤-١ ── */
  g41AddSub: ineq, g41WordAtMost: word, g41Phrase(q){
    const t = P(q[0]);
    const m = /ناتج (جمع|طرح)\s*(\S+)\s*و\s*(\d+)\s*(لا يزيد على|لا يقل عن)\s*(\d+)/.exec(t);
    if (!m) return null;
    const v = m[2], sign = m[1] === 'جمع' ? '+' : '-', op = m[4] === 'لا يزيد على' ? '≤' : '≥';
    const want = new RegExp('^' + v + '\\s*\\' + sign + '\\s*' + m[3] + '\\s*' + op + '\\s*' + m[5] + '$');
    return want.test(P(q[1][q[2]]));
  },
  g41GraphConcept(q){
    const t = P(q[0]);
    const m = /المتباينة\s*(\S+)\s*(≤|≥|<|>)\s*(-?\d+)/.exec(t);
    if (!m) return concept(q);
    const right = (m[2] === '>' || m[2] === '≥');
    return right ? /نحو اليمين/.test(P(q[1][q[2]])) : /نحو اليسار/.test(P(q[1][q[2]]));
  },
  g41CheckSolution: check, g45CheckWhichSat: check,
  /* ── ٤-٢ ── */
  g42MulDivPos: ineq, g42MulDivNeg: ineq, g42FracCoeff: ineq,
  g42WordAtLeast: word, g42Concept: concept,
  /* ── ٤-٣ ── */
  g43MultiStep: ineq, g43Distribute: ineq, g43WordMulti: word,
  g43Concept: concept,
  g43EmptyOrAll(q){
    const m = /حل المتباينة:\s*(.+?)\s*\.?$/.exec(P(q[0]).replace('حدّد مجموعة ', ''));
    if (!m) return null;
    const d = splitOps(m[1]); if (d.length !== 2) return null;
    const v = varOf(d[0].t); if (!v) return null;
    const r = solveLinear(d[0].t, d[1].t, d[0].op, v);
    if (!r) return null;
    const A = P(q[1][q[2]]);
    return r.kind === 'all' ? /الحقيقية/.test(A)
         : r.kind === 'empty' ? /الخالية/.test(A) : false;
  },
  /* ── ٤-٤ ── */
  g44TwoSided: ineq, g44OrCompound: ineq, g44WordAnd: word,
  g44Classify: concept,
  g44ReadCompound(q){
    const t = P(q[0]);
    const m = new RegExp('المركّبة\\s*(-?\\d+)\\s*(≤|<)\\s*([' + VARS + '])\\s*(≤|<)\\s*(-?\\d+)').exec(t);
    if (!m) return null;
    const lo = num(m[1]), v = m[3], hi = num(m[5]);
    const loOp = m[2] === '≤' ? '≥' : '>';          /* v ≥ lo */
    const hiOp = m[4];
    const want = new RegExp('^' + v + '\\s*' + loOp + '\\s*' + lo + '\\s*و' + v + '\\s*' + hiOp + '\\s*' + hi + '$');
    return want.test(P(q[1][q[2]]).replace(/ /g, ' '));
  },
  /* ── ٤-٥ ── */
  g45AbsGreater: abs, g45AbsLess: abs, g45WordTolerance: word,
  g45Concept: concept
};

/* ════════ حالّونَ مشتركون ════════ */
function twoPts(stem){
  const m = /بالنقطتين\s*\(\s*(-?\d+)\s*،\s*(-?\d+)\s*\)\s*و\(\s*(-?\d+)\s*،\s*(-?\d+)\s*\)/.exec(P(stem));
  if (!m) return null;
  const x1 = +m[1], y1 = +m[2], x2 = +m[3], y2 = +m[4];
  if (x1 === x2) return null;
  return { x1:x1, y1:y1, x2:x2, y2:y2, s:(y2 - y1)/(x2 - x1) };
}
function readPS(stem){
  const m = /ص\s*([+-])\s*\(?(-?\d+)\)?\s*=\s*(-?[\d.\/]+)\s*\(\s*س\s*([+-])\s*\(?(-?\d+)\)?\s*\)/.exec(P(stem));
  if (!m) return null;
  return { y1:(m[1] === '-' ? 1 : -1) * +m[2], m:frac(m[3]), x1:(m[4] === '-' ? 1 : -1) * +m[5] };
}
function psOk(A, s, x1, y1){
  const m = /ص\s*([+-])\s*\(?(-?\d+)\)?\s*=\s*(-?[\d.\/]+)\s*\(\s*س\s*([+-])\s*\(?(-?\d+)\)?\s*\)/.exec(P(A));
  if (!m) return false;
  const gy = (m[1] === '-' ? 1 : -1) * +m[2], gx = (m[4] === '-' ? 1 : -1) * +m[5];
  return close(frac(m[3]), s) && close(gy, y1) && close(gx, x1);
}
function through(q, kind){
  const m = new RegExp('بالنقطة\\s*\\(\\s*(-?\\d+)\\s*،\\s*(-?\\d+)\\s*\\)\\s*و' + kind + ' المستقيم\\s*ص\\s*=\\s*\\(?(-?[\\d.\\/]*)\\)?\\s*س').exec(P(q[0]));
  if (!m) return null;
  const x = +m[1], y = +m[2], s0 = m[3] === '' ? 1 : m[3] === '-' ? -1 : frac(m[3]);
  const s = kind === 'يوازي' ? s0 : -1/s0;
  const a = ansSI(q[1][q[2]]); if (!a) return false;
  return close(a.m, s) && close(a.b, y - s*x);
}
function ineq(q){
  const t = P(q[0]);
  const m = /حلّ المتباينة(?: المركّبة)?:\s*(.+?)\s*\.?$/.exec(t);
  if (!m) return null;
  let body = m[1].replace(/\.$/, '').trim();
  let mine = null;
  if (/أو/.test(body)){
    const ps = body.split('أو').map(x => one(x.trim()));
    if (ps.some(p => !p || p.kind !== 'bound')) return null;
    mine = { kind:'or', parts:ps.map(p => ({ op:p.op, n:p.n }))
               .sort((a,b) => a.op < b.op ? -1 : a.op > b.op ? 1 : a.n - b.n) };
  } else {
    const d = splitOps(body);
    if (d.length === 3){
      const v = varOf(d[1].t); if (!v) return null;
      const s1 = solveLinear(d[0].t, d[1].t, d[0].op, v);
      const s2 = solveLinear(d[1].t, d[2].t, d[1].op, v);
      if (!s1 || !s2 || s1.kind !== 'bound' || s2.kind !== 'bound') return null;
      const low = /[≥>]/.test(s1.op) ? s1 : s2, up = /[≤<]/.test(s1.op) ? s1 : s2;
      if (low === up) return null;
      mine = { kind:'dbl', v:v, lo:low.n, loOp: low.op === '≥' ? '≤' : '<', hi:up.n, hiOp:up.op };
    } else mine = one(body);
  }
  if (!mine) return null;
  const got = parseSet(q[1][q[2]]);
  return got ? sameSol(mine, got) : false;

  function one(p){
    const d = splitOps(p); if (d.length !== 2) return null;
    const v = varOf(d[0].t) || varOf(d[1].t); if (!v) return null;
    return solveLinear(d[0].t, d[1].t, d[0].op, v);
  }
}
function abs(q){
  const m = /حلّ المتباينة:\s*\|(.+?)\|\s*(≤|≥|<|>)\s*(-?[\d.]+)/.exec(P(q[0]));
  if (!m) return null;
  const v = varOf(m[1]); if (!v) return null;
  const f = toFn(m[1], v); if (!f || !f.a) return null;
  const op = m[2], k = num(m[3]);
  const r1 = (-f.b + k)/f.a, r2 = (-f.b - k)/f.a;
  const lo = Math.min(r1, r2), hi = Math.max(r1, r2);
  const strict = (op === '<' || op === '>');
  let mine;
  if (op === '<' || op === '≤')
    mine = k < 0 ? { kind:'empty' }
         : { kind:'dbl', v:v, lo:lo, loOp:strict ? '<' : '≤', hi:hi, hiOp:strict ? '<' : '≤' };
  else
    mine = k < 0 ? { kind:'all' }
         : { kind:'or', parts:[ { op:strict ? '<' : '≤', n:lo }, { op:strict ? '>' : '≥', n:hi } ]
               .sort((a,b) => a.op < b.op ? -1 : a.op > b.op ? 1 : a.n - b.n) };
  const got = parseSet(q[1][q[2]]);
  return got ? sameSol(mine, got) : false;
}
function check(q){
  const t = P(q[0]);
  const m = /القيمة\s*(\S+)\s*=\s*(-?[\d.]+)\s*تحقّق المتباينة\s*(.+?)\s*[؟?]/.exec(t);
  if (!m) return null;
  const v = m[1].trim(), c = num(m[2]);
  const body = m[3].trim();
  let val, R, op;
  const am = /^\|(.+?)\|\s*(≤|≥|<|>)\s*(-?[\d.]+)$/.exec(body);
  if (am){
    const f = toFn(am[1], v); if (!f) return null;
    val = Math.abs(f.a*c + f.b); op = am[2]; R = num(am[3]);
  } else {
    const d = splitOps(body); if (d.length !== 2) return null;
    const fl = toFn(d[0].t, v), fr = toFn(d[1].t, v);
    if (!fl || !fr) return null;
    val = fl.a*c + fl.b; R = fr.a*c + fr.b; op = d[0].op;
  }
  const ok = op === '<' ? val < R : op === '>' ? val > R : op === '≤' ? val <= R : val >= R;
  const A = P(q[1][q[2]]);
  return ok ? /^نعم/.test(A) : /^لا،/.test(A);
}
/* ── المسائلُ اللفظيّةُ: تُحَلُّ من أرقامِ نصِّها ── */
function word(q){
  const t = P(q[0]), A = q[1][q[2]];
  let m;
  /* ٤-١ ثابتٌ + سعرُ الوحدةِ ≤ السقف */
  if ((m = /قدره\s*(-?[\d.]+)\s*ريالًا[\s\S]*?إضافةً إلى\s*(-?[\d.]+)\s*ريالًا[\s\S]*?دفعه\s*(-?[\d.]+)\s*ريالًا/.exec(t))){
    const n = Math.floor((num(m[3]) - num(m[1])) / num(m[2]));
    return cmp(A, '≤', n);
  }
  /* ٤-٢ معدَّلٌ ثابتٌ ليصل المجموعُ إلى هدفٍ أو أكثر */
  if ((m = /(-?[\d.]+)\s*(?:قطعة|ريالًا|صفحة|كلمة|وحدة)[\s\S]*?المجموع إلى\s*([\d.,]+)\s*أو أكثر/.exec(t))){
    const n = Math.ceil(num(m[2]) / num(m[1]));
    return cmp(A, '≥', n);
  }
  /* ٤-٣ ثمنٌ ثابتٌ + عددٌ × سعرٍ ≤ ما معه */
  if ((m = /ثمنه\s*([\d.,]+)\s*ريالًا[\s\S]*?الواحدة منها\s*([\d.,]+)\s*ريالًا[\s\S]*?معه\s*([\d.,]+)\s*ريالًا/.exec(t))){
    const n = Math.floor((num(m[3]) - num(m[1])) / num(m[2]));
    return cmp(A, '≤', n);
  }
  /* ٤-٤ لا تقلّ عن أ ولا تزيد على ب */
  if ((m = /لا [تي]قل عن\s*(-?[\d.]+)\s*ولا [تي]زيد على\s*(-?[\d.]+)/.exec(t))){
    const got = parseSet(A);
    return got ? sameSol({ kind:'dbl', lo:num(m[1]), loOp:'≤', hi:num(m[2]), hiOp:'≤' },
                           { kind:'dbl', lo:got.lo, loOp:got.loOp, hi:got.hi, hiOp:got.hiOp }) : false;
  }
  /* ٤-٥ أساسٌ ± تذبذب */
  if ((m = /الأساسيّ\s*(-?[\d.]+)\s*،\s*ويمكن أن يتذبذب بمقدار\s*(-?[\d.]+)/.exec(t))){
    const c = num(m[1]), d = num(m[2]);
    const got = parseSet(A);
    return got ? sameSol({ kind:'dbl', lo:c - d, loOp:'≤', hi:c + d, hiOp:'≤' },
                           { kind:'dbl', lo:got.lo, loOp:got.loOp, hi:got.hi, hiOp:got.hiOp }) : false;
  }
  return null;

  function cmp(A, op, n){
    const got = parseSet(A);
    return got && got.kind === 'bound' && got.op === op && close(got.n, n);
  }
}
function concept(q){
  const t = P(q[0]), A = P(q[1][q[2]]);
  for (const [re, want] of CONCEPT)
    if (re.test(t)) return want ? want.test(A) : null;
  return null;
}

/* ════════════════ التشغيل ════════════════ */
const GROUPS = { 'ف٣': ['T1','T2','T3','T4'], 'ف٤': ['V1','V2','V3','V4','V5'] };
const conceptSeen = {};
Object.entries(GROUPS).forEach(([ch, names]) => names.forEach(n => (box[n] || []).forEach(f => {
  const g = f.name, fn = SOLVE[g];
  for (let r = 0; r < N; r++){
    let q = null;
    try { q = f(); } catch(e){ flag(g, 'ترمي استثناءً: ' + e.message, ['', [''], 0, '']); break; }
    if (!q) continue;
    seen[g] = (seen[g] || 0) + 1;
    /* بنيويّ */
    const opts = (q[1] || []).map(P);
    if (opts.length < 3) flag(g, 'خياراتٌ أقلُّ من ثلاثة', q);
    if (!(q[2] >= 0 && q[2] < opts.length)) { flag(g, 'دليلُ الجوابِ خارجُ المدى', q); continue; }
    if (new Set(opts).size !== opts.length) flag(g, 'خيارانِ متطابقان', q);
    /* وبعد العرضِ أيضًا: حذفُ معاملِ الواحدِ قد يُساوي مشتّتَين كانا متمايزَين */
    const shown = opts.map(o => P(box.ax(o)));
    if (new Set(shown).size !== shown.length) flag(g, 'خيارانِ يتطابقان بعد العرض', q);
    if (opts.some(o => !o)) flag(g, 'خيارٌ فارغ', q);
    if (!P(q[0])) flag(g, 'سؤالٌ فارغ', q);
    if (!P(q[3])) flag(g, 'بلا شرح', q);
    if (/undefined|NaN|null/.test(P(q[0]) + opts.join(' ') + P(q[3]))) flag(g, 'فيه undefined أو NaN', q);
    /* رياضيّ */
    if (!fn) { noSolve[g] = (noSolve[g] || 0) + 1; continue; }
    let v = null;
    try { v = fn(q); } catch(e){ flag(g, 'الحالُّ يرمي: ' + e.message, q); continue; }
    if (v === null || v === undefined){
      noSolve[g] = (noSolve[g] || 0) + 1;
      if (fn === concept) conceptSeen[P(q[0]).slice(0,80)] = P(q[1][q[2]]).slice(0,80);
    }
    else if (v === false) flag(g, 'الجوابُ الموسومُ يخالف الحلَّ المستقلّ', q);
    else okN[g] = (okN[g] || 0) + 1;
  }
})));


/* ── المصفاةُ الثالثة: اللسانُ والرسم ── */
/* ⚠️ والمنصوبُ لا ينتهي بـ«ًا» وحدَها: «ساعةً» و«قطعةً» تنوينُهما على
   التاءِ المربوطة، ونجت طفرةُ «عدد ساعةً (ن)» من نمطٍ يطلب الألفَ —
   فالنمطُ يقبل التنوينَ حيث يقع. */
const ACC = '[^\\s،.]*(?:ًا|ةً|ىً|ءً|ًى)';
const LANG = [
  ['معامِلُ الواحدِ مكتوبٌ صراحةً', /(^|[^\d.\/])-?1(?=[سصنقكلم](?![\d]))/],
  ['«كلّ» يليها منصوب',            new RegExp('كلّ?\\s+' + ACC + '(?:\\s|$|\\.|،)')],
  ['«عدد» يليها مفردٌ منصوب',       new RegExp('عددٍ? (?:من )?' + ACC + '(?:\\s|$|\\.|،)')],
  ['«الواحدة منها» لمذكَّر',        /التطبيقات الإضافية ثمن الواحدة منها/],
  /* ⚠️ و«+ 0» لم يكن محروسًا، فنجت طفرةُ إعادتِه: خرج «ص = (1/2)س + 0»
     حين كان المقطعُ صفرًا، وكتابُه يكتبها «ص = (1/2)س». */
  ['«+ 0» مكتوبٌ بعد حدٍّ',          /[سصنقكلمعهوطجحأ²\)]\s*[+−-]\s*0(?![\d.,\/])/]
];
function langCheck(){
  Object.entries(GROUPS).forEach(([ch, names]) => names.forEach(n => (box[n] || []).forEach(f => {
    for (let r = 0; r < N; r++){
      let q = null; try { q = f(); } catch(e){ break; }
      if (!q) continue;
      const shown = [plain(box.ax(q[0]))]
        .concat((q[1] || []).map(o => plain(box.ax(o))))
        .concat([plain(box.ax(q[3]))]);
      shown.forEach(t => {
        LANG.forEach(([name, re]) => { if (re.test(t)) flag(f.name, name, q); });
        /* كسرٌ غيرُ مختصَر، وكسرُ معامِلٍ بلا قوس */
        (t.match(/(\d+)\/(\d+)/g) || []).forEach(x => {
          const [a, b] = x.split('/').map(Number);
          const g = (function G(p, q2){ return q2 ? G(q2, p % q2) : p; })(a, b);
          if (g > 1) flag(f.name, 'كسرٌ غيرُ مختصَر (' + x + ')', q);
        });
        if (/(^|[^(])\d+\/\d+[سصنقكلم]/.test(t))
          flag(f.name, 'كسرُ معامِلٍ بلا قوسَين — يُقرأ مقامُه مضروبًا في المتغيّر', q);
        /* ⚠️ والمعدودُ يتبع عددَه: ٣–١٠ جمعٌ، و١١ فأكثرُ مفردٌ منصوب.
           خرج «بعد 11 سنوات» في ٣-٢ ورأيتُه في المتصفّحِ لا في الكود. */
        /* ⚠️ ولا يُستعمَل \b بعد حرفٍ عربيّ: JS تبنيه على حروفِ اللاتينيّةِ
           وحدَها، فلا حدَّ بين «سنوات» والنقطةِ — ونجت الطفرةُ عليه.
           فالشرطُ أن لا يتبعَه حرفٌ عربيٌّ آخر. */
        (t.match(/(\d+)\s*(سنوات|سنة|أشهر|شهرًا|أسابيع|أسبوعًا|أيّام|أيام|يومًا)(?![\u0621-\u064A])/g) || []).forEach(x => {
          const mm = /(\d+)\s*(\S+)/.exec(x); if (!mm) return;
          const n = +mm[1], w = mm[2];
          const plural = /^(سنوات|أشهر|أسابيع|أيّام|أيام)$/.test(w);
          const want = (n >= 3 && n <= 10);
          if (plural !== want) flag(f.name, 'المعدودُ لا يتبع عددَه («' + x.trim() + '»)', q);
        });
      });
    }
  })));
}
langCheck();

/* ── الخلاصة ── */
module.exports = function math9c34(){
  const issues = [];
  Object.keys(bad).sort().forEach(k => issues.push({
    sev:'خطأ', file:'math9.html',
    msg:k.replace(' ⟂ ', ' — ') + ' (×' + bad[k].n + ') · مثال: ' + String(bad[k].ex).slice(0, 150)
  }));
  let tot = 0, ok = 0, un = 0;
  Object.keys(seen).forEach(g => { tot += seen[g]; ok += okN[g] || 0; un += noSolve[g] || 0; });
  /* ولا يمرُّ الفحصُ وهو لا يفحص: لو سقط التحميلُ خرج العدُّ صفرًا */
  const gens = Object.keys(seen).length;
  if (gens < 40)
    issues.push({ sev:'خطأ', file:'math9.html',
      msg:'مولّداتُ الفصلَين ' + gens + ' والمعروفُ ٤٦ — سقط التحميلُ أو حُذِف بابٌ، فالفحصُ يمرُّ ولا يفحص' });
  if (tot && ok / tot < 0.7)
    issues.push({ sev:'خطأ', file:'math9.html',
      msg:'لم يُحقَّق حسابيًّا إلّا ' + Math.round(100*ok/tot) + '٪ من الأسئلة — تغيّر شكلُ النصِّ فعمي الفحص' });
  return { issues:issues, total:tot, verified:ok, concept:un, gens:gens };
};

if (require.main === module){
  const r = module.exports();
  console.log('مولّدات: ' + r.gens + ' · أسئلة: ' + r.total + ' · حُقِّق حسابيًّا: ' + r.verified +
              ' · مفاهيمُ بلا حلٍّ حسابيّ: ' + r.concept);
  r.issues.forEach(i => console.log('  ❌ ' + i.msg));
  if (!r.issues.length) console.log('  ✅ لا عيب');
}
