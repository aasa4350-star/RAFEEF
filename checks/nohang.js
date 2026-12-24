#!/usr/bin/env node
/* ══════════════════════════════════════════════════════════════════
   حارسُ التعليق — مولّدٌ يدور بلا نهاية
   ──────────────────────────────────────────────────────────────────
   في ٢٥ ديسمبرَ ٢٠٢٦ عَلِق الفحصُ كلُّه تسعًا وعشرين دقيقةً ثمّ قُطِع:
   gOdd في كانجرو تُستدعى بلا مستوًى فيصير حدُّ ri من NaN، فتضع NaN في
   جدولِ المرئيّ ثمّ لا تقبل غيرَه، فـwhile(maj.length<3) لا تنتهي.
   وكان الأمرُ ينجو بالصدفةِ منذ أشهر: الفحصُ يُشغّل المولّدَ مرّةً
   ليعرفَ شكلَه، فإن وقع الفرعُ المحروسُ نجا وإن وقع الآخرُ علِق —
   نصفًا بنصف. فالعلّةُ لم تكن جديدةً، وإنّما ظهرت حين وقعت القرعة.

   ولا يُمسَك مثلُ هذا من داخلِ العمليّةِ: جافاسكربت لا تُقاطَع نفسَها
   في دورانٍ متزامن. فيُشغَّل لكلِّ صفحةٍ طفلٌ مستقلٌّ بمهلة، وإن مضت
   المهلةُ فالاسمُ الأخيرُ على stderr هو المولّدُ العالِق.
   ══════════════════════════════════════════════════════════════════ */
const fs = require('fs'), path = require('path');
const { execFileSync } = require('child_process');
const ROOT = path.join(__dirname, '..');
const BUDGET = +(process.env.HANG_BUDGET || 90000);
const TRIALS = +(process.env.HANG_TRIALS || 60);

function nohang(){
  const issues = [];
  const files = fs.readdirSync(ROOT).filter(f => f.endsWith('.html')).sort();
  let pages = 0, stuck = 0;
  for (const f of files){
    /* الصفحاتُ بلا مولّداتٍ يخرج طفلُها فورًا، فلا تُستثنى بقائمةٍ تُنسى */
    let err = null, last = '';
    try {
      execFileSync(process.execPath, [path.join(__dirname, 'nohang-one.js'), f, String(TRIALS)],
        { timeout: BUDGET, stdio:['ignore','ignore','pipe'], encoding:'utf8' });
    } catch(e){ err = e; }
    if (err){
      const se = String((err.stderr || '')).trim().split('\n');
      last = se[se.length - 1] || '(لا شيء)';
      if (err.killed || err.signal){
        stuck++;
        issues.push({ sev:'خطأ', file:f, msg:'مولّدٌ لا ينتهي: مضت '+Math.round(BUDGET/1000)+
          ' ثانيةً والطفلُ عند «'+last+'» — دورانٌ بلا حدٍّ أو حدٌّ من NaN' });
      } else {
        issues.push({ sev:'تنبيه', file:f, msg:'طفلُ حارسِ التعليقِ سقط: '+
          String(err.message).slice(0, 80) });
      }
      continue;
    }
    pages++;
  }
  return { issues, pages, stuck };
}
module.exports = nohang;
if (require.main === module){
  const r = nohang();
  console.log('صفحاتٌ مرّت: ' + r.pages + ' · عالقة: ' + r.stuck);
  r.issues.forEach(i => console.log('  ' + (i.sev === 'خطأ' ? '❌' : '⚠️ ') + ' ' + i.file + ' — ' + i.msg));
  process.exit(r.stuck ? 1 : 0);
}
