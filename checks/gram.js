/* ============================================================
   مدقّق جدول قواعد ستيب

   جدول القواعد الخمسة عشر كان مكتوبًا داخل practice.html، فصفحات
   التقرير لا تعرف أسماء القواعد ولا عددها — فلا تقدر أن تقول للأب
   ما تركه الولد. وخرج الجدول إلى gram-rules.js يقرؤه ثلاث صفحات.

   وهذا الخروج أنشأ ثلاثة مواضع تنفصل بعضها عن بعض بمرور الوقت:

   ١) اسم القاعدة في الجدول واسمها في step-bank.js: المفتاح المحفوظ
      في قاعدة البيانات «Grammar — » + الاسم الإنجليزي حرفًا بحرف.
      فلو كُتب في أحدهما «Modals» وفي الآخر «Modal Auxiliaries» سقط
      الوصل صامتًا: البطاقة تُرسم ولا يصل إليها سؤال، أو السؤال يُحفظ
      ولا تُرسم له بطاقة.

   ٢) GRAM_BANK_N: صفحات التقرير تقول «قطع كذا من ثلاثمئة» وهي
      ١٥ × ٢٠، ولا تحمّل بنك الثلاثمئة لتعدّه. فإن زاد البنك يومًا
      كذب الرقم. فيُفحص هنا أن كل قاعدة فيها هذا العدد بعينه.

   ٣) وسم <script>: صفحةٌ لا تحمّل gram-rules.js تسقط عندها بطاقة
      القواعد أو تخلو من سطر التغطية — بلا خطأٍ في الطرفيّة.
   ============================================================ */
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const ROOT = path.join(__dirname, '..');
/* الصفحات التي تقرأ الجدول — وكلٌّ منها يلزمها الوسم */
const USERS = ['practice.html', 'home.html', 'child.html'];

function loadWin(file, win) {
  const src = fs.readFileSync(path.join(ROOT, file), 'utf8');
  const ctx = { window: win, self: win, globalThis: win };
  vm.createContext(ctx);
  new vm.Script(src, { filename: file }).runInContext(ctx);
  return win;
}

module.exports = function () {
  const issues = [];
  const E = m => issues.push({ sev: 'خطأ', msg: m });
  const W = m => issues.push({ sev: 'تنبيه', msg: m });

  let win = {};
  try { loadWin('gram-rules.js', win); }
  catch (e) { E('gram-rules.js لا يُحمَّل: ' + e.message); return { rules: 0, bankN: 0, issues }; }
  try { loadWin('step-bank.js', win); }
  catch (e) { E('step-bank.js لا يُحمَّل: ' + e.message); return { rules: 0, bankN: 0, issues }; }

  const RULES = win.GRAM_RULES || [];
  const BANK_N = win.GRAM_BANK_N || 0;
  const SB = win.STEP_BANK || [];

  if (!RULES.length) E('window.GRAM_RULES فارغٌ أو غيرُ معرَّف');
  if (!BANK_N) E('window.GRAM_BANK_N غيرُ معرَّف');

  /* ١) سلامةُ كلِّ صفٍّ: أربعةُ نصوصٍ غيرُ فارغة، ولا اسمَ مكرّرًا */
  const byEn = {};
  RULES.forEach((t, i) => {
    const nm = 'GRAM_RULES#' + (i + 1);
    if (!Array.isArray(t) || t.length !== 5) { E(nm + ': الصفُّ ليس خمسةَ عناصر (والخامسُ عددُ بنكِ البابِ منذ ١٠ ديسمبرَ ٢٠٢٦)'); return; }
    t.slice(0, 4).forEach((x, j) => {
      if (typeof x !== 'string' || !x.trim())
        E(nm + ': العنصرُ ' + (j + 1) + ' فارغٌ أو ليس نصًّا');
    });
    if (typeof t[4] !== 'number' || !(t[4] > 0))
      E(nm + ' (' + t[1] + '): عددُ البنكِ ليس رقمًا موجبًا');
    if (byEn[t[0]]) E(nm + ': الاسمُ «' + t[0] + '» مكرّرٌ في الجدول');
    byEn[t[0]] = true;
    /* الشرحُ هو ما يُقرأ قبل الجولة، فسطرٌ قصيرٌ لا يُعلّم قاعدة */
    if (t[3].length < 60) W(nm + ' (' + t[1] + '): شرحُ القاعدةِ ' + t[3].length + ' حرفًا فقط');
  });

  /* ٢) مواضيعُ البنكِ تُقرأ من صدرِ السؤال: <b>Grammar — X:</b> */
  const cnt = {};
  SB.forEach(q => {
    const m = /^<b>Grammar — ([^:<]+):<\/b>/.exec(String((q && q[0]) || ''));
    const k = m ? m[1].trim() : null;
    if (!k) { cnt['??'] = (cnt['??'] || 0) + 1; return; }
    cnt[k] = (cnt[k] || 0) + 1;
  });
  if (cnt['??']) E('step-bank.js: ' + cnt['??'] + ' سؤالًا بلا وسمِ قاعدةٍ في صدرِه');

  /* ٣) الجدولُ والبنكُ يتطابقان اسمًا اسمًا، وعددُ كلِّ صفٍّ هو عددُ
     بنكِه، وGRAM_BANK_N مجموعُها.
     ⚠️ وكان الحارسُ يقابل كلَّ بابٍ برقمٍ واحدٍ (٤٧) لأنّ البنكَ كان
     موحَّدًا. فلمّا وُسِّعت ستُّ أبوابٍ لفهدٍ في ١٠ ديسمبرَ ٢٠٢٦ صار
     الرقمُ الواحدُ كاذبًا على اثنَي عشرَ بابًا — فصار العددُ في الصفِّ
     نفسِه، والمقابلةُ بابًا بابًا. والعددُ يُولَّد بـtools/gen-build.js
     من البنكِ، فلا يُكتَب بيدٍ ولا يُنسى تحديثُه. */
  let sum = 0;
  RULES.forEach(t => {
    const n = cnt[t[0]] || 0;
    sum += (typeof t[4] === 'number' ? t[4] : 0);
    if (!n) { E('القاعدةُ «' + t[1] + '» (' + t[0] + ') في الجدولِ ولا سؤالَ لها في البنك — بطاقةٌ تُرسَم ولا يصل إليها سؤال'); return; }
    if (t[4] !== n)
      E('القاعدةُ «' + t[1] + '»: بنكُها في step-bank.js ' + n + ' سؤالًا والجدولُ يقول ' + t[4] +
        ' — فعددُ «قطع كذا من كذا» في التقريرِ كاذب، فأعِد تشغيلَ tools/gen-build.js');
  });
  if (BANK_N !== sum)
    E('GRAM_BANK_N يقول ' + BANK_N + ' ومجموعُ بنوكِ الأبوابِ ' + sum +
      ' — وهو يُقرأ في صفحةِ الابنِ وصفحةِ الأبِ بوصفِه البنكَ كلَّه، فأعِد تشغيلَ tools/gen-build.js');
  Object.keys(cnt).forEach(k => {
    if (k === '??') return;
    if (!byEn[k]) E('موضوعُ «' + k + '» في step-bank.js وليس في الجدول — ' + cnt[k] +
      ' سؤالًا تُحفظ نتيجتُها ولا تُرسَم لها بطاقةٌ ولا شرح');
  });

  /* ═══ ٣.٥) سلامةُ بنودِ البنكِ نفسِها ══════════════════════════════
     زِيد البنكُ في ٢٤ نوفمبر ٢٠٢٦ من ثلاثِ مئةٍ إلى سبعِ مئةٍ وخمسةٍ،
     وسيزيد. والعطبُ في بندٍ واحدٍ صامتٌ: الطفلُ يحلُّ ولا شيءَ يصيح.
     فهذي أربعةُ مقاييسَ وقعت كلُّها فعلًا في هذا المستودعِ من قبل:
       · شرحٌ بلا عربيّةٍ البتّة — «‏avoid + v-ing.» صيغةٌ لا تعليم،
         وقد صُحِّح منها ثلاثةٌ وأربعون (ثمانيةٌ منها أقدمُ من الزيادة).
         ومثلُه وقع في بنكِ الاستماعِ فصُحِّح مئةٌ وثمانيةٌ وخمسون.
       · بندٌ مكرّرٌ تمامًا — جذعٌ وخياراتٌ سواءٌ، فيُعَدُّ بندَين وهو
         بندٌ، ويُخرِق حدَّ العرضَين من حيث لا يُحتسَب.
       · خياراتٌ ليست أربعةً أو فيها مكرّرٌ — فحظُّ التخمينِ يتغيّر.
       · تحيُّزُ الطول: إن كان الصوابُ هو الأطولَ أكثرَ من المصادفةِ
         تعلَّم الطفلُ أن يَعُدَّ الحروفَ لا أن يقرأ القاعدة. */
  {
    const nrm = s => String(s).replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim();
    const arN = s => String(s).replace(/[^؀-ۿ]/g, '').length;
    let noAr = 0, dupItem = 0, optBad = 0, longest = 0, n4 = 0, firstNoAr = '';
    const seenKey = {};
    SB.forEach(q => {
      const m = /^<b>Grammar — ([^:<]+):<\/b>\s*([\s\S]*)$/.exec(String((q && q[0]) || ''));
      const stem = m ? nrm(m[2]) : nrm(q && q[0]);
      const ex = String((q && q[3]) || '');
      if (!arN(ex)) { noAr++; if (!firstNoAr) firstNoAr = ex.slice(0, 50); }
      const opts = Array.isArray(q && q[1]) ? q[1].map(x => String(x).trim()) : [];
      if (opts.length !== 4 || new Set(opts).size !== 4 || opts.some(x => !x)) optBad++;
      else {
        n4++;
        const L = opts.map(x => x.length), mx = Math.max.apply(null, L);
        if (L[0] === mx && L.filter(x => x === mx).length === 1) longest++;
      }
      const key = stem + '\u0000' + opts.map(nrm).slice().sort().join('|');
      if (seenKey[key]) dupItem++; else seenKey[key] = 1;
    });
    if (noAr)
      E('step-bank.js: ' + noAr + ' شرحًا بلا عربيّةٍ البتّة (مثلًا «' + firstNoAr + '») — صيغةٌ لا تُعلِّم، والطفلُ يقرأ الشرحَ لا الصيغة');
    if (dupItem)
      E('step-bank.js: ' + dupItem + ' بندًا مكرّرًا تمامًا (جذعٌ وخياراتٌ سواء) — يُعَدُّ بندَين وهو بندٌ، فيُخرَق حدُّ العرضَين من حيث لا يُحتسَب');
    /* ═══ ونصيبُ صيغةِ السؤالِ لا يذوب — ١٨ ديسمبرَ ٢٠٢٦ ══════════════
       ورقةُ مدرسةِ حسنٍ ثلاثةُ بنودٍ بصيغةِ السؤالِ من عشرين، أخطأَ
       الثلاثةَ كلَّها — واختارَ «none» فيها جميعًا. وقِيس البنكُ يومَها
       فإذا ٤٢ بندًا من ١٠٤٤ جذعُها سؤالٌ = ٤٪: نُدرّبه على الخبرِ في
       ستٍّ وتسعين من كلِّ مئةٍ ونتركه يسقط في الشكلِ الذي يسقط فيه.
       فزِيدت البنودُ حتّى صار النصيبُ عُشرًا، ويُحرَس ألّا يعود يذوب
       بزيادةِ خبريّاتٍ من حولِه. والحدُّ ٧٪ لا ١٠٪: سقفٌ للتآكلِ لا
       هدفٌ، فالبنكُ ينمو ولا يُطلَب منه أن ينمو متوازنًا بندًا ببند. */
    {
      const qN = SB.filter(q => /\?/.test(String((q && q[0]) || ''))).length;
      const share = SB.length ? (qN / SB.length) : 0;
      if (share < 0.07)
        E('step-bank.js: جذعُه سؤالٌ في ' + qN + ' بندًا من ' + SB.length + ' = ' +
          Math.round(100 * share) + '٪ — وحسنٌ يسقط في صيغةِ السؤالِ بعينِها، فبنكٌ كلُّه خبرٌ يدرّبه على غيرِ موضعِ سقوطِه');
      /* ⚠️ وأوّلُ ما كتبتُ عدَّ المساعدَ في الجذعِ فأعطى أربعةَ عشرَ
         وصاح — وأنفعُ البنودِ ما كان المساعدُ فيها هو الفراغَ نفسَه
         («___ the technician repaired it?»)، فلا يُرى في الجذعِ أبدًا.
         فالعدُّ على ما يُقاس: جذعٌ يبدأ بفراغٍ وينتهي باستفهامٍ وصوابُه
         مساعدٌ، أو جذعٌ يبدأ بالمساعدِ صريحًا. */
      const AUX = /^(Has|Have|Did|Do|Does|Had|Was|Were|Is|Are|Will|Should|May|Would|Could|Can|Must|Shall)$/;
      const aux = SB.filter(q => {
        const st = String((q && q[0]) || '').replace(/^<b>[^<]*<\/b>\s*/, '');
        if (!/\?\s*$/.test(st)) return false;
        if (/^___/.test(st)) return AUX.test(String(((q && q[1]) || [])[0] || '').trim());
        return AUX.test((st.split(/\s+/)[0] || '').replace(/[^A-Za-z]/g, ''));
      }).length;
      if (aux < 25)
        E('step-bank.js: ' + aux + ' بندًا فقط يختبر صدرَ السؤالِ بمساعدٍ (Has/Have/Did…) — وهو موضعُ خطأِ حسنٍ المقيس');
    }
    if (optBad)
      E('step-bank.js: ' + optBad + ' بندًا خياراتُه ليست أربعةً متمايزةً — فحظُّ التخمينِ غيرُ حظِّ الاختبار');
    /* المصادفةُ ٢٥٪، والحدُّ ٤٠٪ سماحًا لتفاوتِ الصياغةِ بلا دلالة */
    if (n4 && (longest / n4) > 0.4)
      E('step-bank.js: الصوابُ هو الخيارُ الأطولُ في ' + Math.round(100 * longest / n4) +
        '٪ من البنودِ (المصادفةُ ٢٥٪) — فيُدرَّب على عدِّ الحروفِ لا على القاعدة');
  }

  /* ٤) كلُّ صفحةٍ تقرأ الجدولَ تحمّله */
  USERS.forEach(f => {
    let h = '';
    try { h = fs.readFileSync(path.join(ROOT, f), 'utf8'); }
    catch (e) { E(f + ' غيرُ موجود'); return; }
    if (h.indexOf('gram-rules.js') < 0)
      E(f + ' يقرأ الجدولَ ولا يحمّل gram-rules.js — يسقط القسمُ أو سطرُ التغطيةِ صامتًا');
  });

  return { rules: RULES.length, bankN: BANK_N, topics: Object.keys(cnt).filter(k => k !== '??').length, issues };
};
