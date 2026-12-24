#!/usr/bin/env node
/* ============================================================
   الفحص الدوريّ — مُشغّلٌ واحد يجمع المدقّقات كلّها.

        node checks/run.js

   يخرج بحالة ١ إن وُجد خطأ، و٠ إن لم يوجد إلّا التنبيهات.

   لماذا هذا الملفّ موجود: قبله كانت المدقّقات تُكتب في مجلّدٍ مؤقّت
   يُمسح مع نهاية كلّ جلسة، فتُعاد كتابتها من الصفر ويُنسى ما فُحص.
   الآن هي في المستودع، تُشغَّل بأمرٍ واحد وتُراجَع في كلّ تعديل.
   ============================================================ */
const pages   = require('./pages');
const answers = require('./answers-en9');
const answers8= require('./answers-en8');
const data    = require('./data');
const audio   = require('./audio');
const think   = require('./think');
const kangaroo= require('./kangaroo');
const eduvid  = require('./eduvid');
const mic     = require('./mic');
const banks   = require('./banks');
const gram    = require('./gram');
const m9c34   = require('./math9-c34');
const azure   = require('./azure');
const nohang  = require('./nohang');

const BAR = '─'.repeat(56);
function head(t){ console.log('\n' + BAR + '\n  ' + t + '\n' + BAR); }

(async () => {
  let errors = 0, warns = 0;

  head('١ · بنية الصفحات والمولّدات');
  const p = pages();
  console.log('صفحات: ' + p.fileCount + ' · مولّدات: ' + p.genCount);
  p.issues.forEach(i => {
    console.log('  ' + (i.sev === 'خطأ' ? '❌' : '⚠️ ') + ' ' + i.file + ' — ' + i.msg);
    i.sev === 'خطأ' ? errors++ : warns++;
  });
  if (!p.issues.length) console.log('  ✅ لا ملاحظات');

  head('٢ · صحّة إجابات الإنجليزي (مطابقةً للكتاب)');
  const a = answers();
  /* عند وجود خطأ نُظهر تفاصيل المدقّق كاملةً، وإلّا اكتفينا بالخلاصة */
  if (a.bad) a.lines.filter(l => l.includes('❌') || l.includes('⚠️')).forEach(l => console.log(l));
  console.log('  ' + (a.bad ? '❌ أخطاء: ' + a.bad : '✅ ' + a.ok + ' مولّدًا سليمًا'));
  errors += a.bad;

  head('٢ب · صحّة إجابات الإنجليزي — ثاني متوسط');
  const a8 = answers8();
  if (a8.bad) a8.lines.filter(l => l.includes('❌') || l.includes('⚠️')).forEach(l => console.log(l));
  console.log('  ' + (a8.bad ? '❌ أخطاء: ' + a8.bad : '✅ ' + a8.ok + ' مولّدًا سليمًا'));
  errors += a8.bad;

  head('٣ · تغطية الصوت');
  const au = audio();
  au.issues.forEach(i => {
    console.log('  ' + (i.sev === 'خطأ' ? '❌' : '⚠️ ') + ' ' + i.msg);
    i.sev === 'خطأ' ? errors++ : warns++;
  });
  if (!au.issues.length) console.log('  ✅ لا ملاحظات');

  head('٤ · مولّدات تقوية التفكير');
  const th = think();
  console.log('مولّدات: ' + th.gens + ' · عيّنات: ' + th.samples);
  th.issues.forEach(i => {
    console.log('  ' + (i.sev === 'خطأ' ? '❌' : '⚠️ ') + ' ' + i.msg);
    i.sev === 'خطأ' ? errors++ : warns++;
  });
  if (!th.issues.length) console.log('  ✅ كل المولّدات سليمة');

  head('٥ · تنوّع أسئلة مهارات التفكير (كانجرو)');
  const kg = kangaroo();
  console.log('بنك المعرفة العامة: ' + kg.gkBank + ' سؤالًا · السعة — ' + kg.caps);
  kg.issues.forEach(i => {
    console.log('  ' + (i.sev === 'خطأ' ? '❌' : '⚠️ ') + ' ' + i.msg);
    i.sev === 'خطأ' ? errors++ : warns++;
  });
  if (!kg.issues.length) console.log('  ✅ لا ملاحظات');

  head('٦ · روابط شرح الدروس (رياضيات المدرسة)');
  const ev = eduvid();
  console.log('دروس: ' + ev.lessons + ' · فيها رابط شرح: ' + ev.linked);
  ev.issues.forEach(i => {
    console.log('  ' + (i.sev === 'خطأ' ? '❌' : '⚠️ ') + ' ' + i.msg);
    i.sev === 'خطأ' ? errors++ : warns++;
  });
  if (!ev.issues.length) console.log('  ✅ لا ملاحظات');

  head('٧ · مسار المايكروفون');
  const mc = mic();
  console.log('صفحات النطق: ' + mc.pages + ' · إصدار أداة النطق: ' + mc.sdk);
  mc.issues.forEach(i => {
    console.log('  ' + (i.sev === 'خطأ' ? '❌' : '⚠️ ') + ' ' + i.msg);
    i.sev === 'خطأ' ? errors++ : warns++;
  });
  if (!mc.issues.length) console.log('  ✅ لا ملاحظات');

  head('٨ · بنوك الأسئلة الثابتة');
  const bk = banks();
  console.log('أقسامٌ تُولّد من بنكٍ ثابت: ' + bk.checked + ' · أسوأ نسبةِ عرضٍ من البنك: ' + bk.worst + '٪');
  bk.issues.forEach(i => {
    console.log('  ' + (i.sev === 'خطأ' ? '❌' : '⚠️ ') + ' ' + i.msg);
    i.sev === 'خطأ' ? errors++ : warns++;
  });
  if (!bk.issues.length) console.log('  ✅ لا ملاحظات');

  head('٨ب · جدول قواعد ستيب');
  const gm = gram();
  console.log('قواعد: ' + gm.rules + ' · مواضيع البنك: ' + gm.topics + ' · أسئلة القاعدة: ' + gm.bankN);
  gm.issues.forEach(i => {
    console.log('  ' + (i.sev === 'خطأ' ? '❌' : '⚠️ ') + ' ' + i.msg);
    i.sev === 'خطأ' ? errors++ : warns++;
  });
  if (!gm.issues.length) console.log('  ✅ لا ملاحظات');

  head('٨ج · أسئلة الفصلَين الثالث والرابع — رياضيات ثالث متوسط');
  const m9 = m9c34();
  console.log('مولّدات: ' + m9.gens + ' · أسئلة وُلّدت: ' + m9.total +
    ' · حُقِّق حسابيًّا بحلٍّ مستقلّ: ' + m9.verified + ' · أسئلةُ مفاهيمَ: ' + m9.concept);
  m9.issues.forEach(i => {
    console.log('  ' + (i.sev === 'خطأ' ? '❌' : '⚠️ ') + ' ' + i.file + ' — ' + i.msg);
    i.sev === 'خطأ' ? errors++ : warns++;
  });
  if (!m9.issues.length) console.log('  ✅ لا ملاحظات');

  head('٩ · خدمة النطق (أزور)');
  const az = await azure();
  console.log('المنطقة: ' + (az.region || '—') +
    ' · الحالة: ' + (az.live === true ? 'تعمل' : az.live === false ? 'متوقّفة' : 'لم تُفحص') +
    (az.used ? ' · استهلاك الشهر: ' + Math.round(az.used.sec / 60) + ' دقيقة من ٣٠٠ (' +
      (az.used.sec / (5 * 3600) * 100).toFixed(1) + '٪)' : ''));
  az.issues.forEach(i => {
    console.log('  ' + (i.sev === 'خطأ' ? '❌' : i.sev === 'تنبيه' ? '⚠️ ' : 'ℹ️ ') + ' ' + i.msg);
    if (i.sev === 'خطأ') errors++; else if (i.sev === 'تنبيه') warns++;
  });
  if (!az.issues.length) console.log('  ✅ لا ملاحظات');

  head('١٠ · طبقة البيانات');
  const d = await data();
  console.log('صفوف: ' + d.rows + ' · اختبارات مختلفة: ' + (d.tests || 0));
  d.issues.forEach(i => {
    console.log('  ' + (i.sev === 'خطأ' ? '❌' : i.sev === 'تنبيه' ? '⚠️ ' : 'ℹ️ ') + ' ' + i.msg);
    if (i.sev === 'خطأ') errors++; else if (i.sev === 'تنبيه') warns++;
  });
  if (!d.issues.length) console.log('  ✅ لا ملاحظات');

  head('١١ · مولّدٌ لا ينتهي');
  const nh = nohang();
  console.log('صفحاتٌ مرّت: ' + nh.pages + ' · عالقة: ' + nh.stuck);
  nh.issues.forEach(i => {
    console.log('  ' + (i.sev === 'خطأ' ? '❌' : '⚠️ ') + ' ' + i.file + ' — ' + i.msg);
    i.sev === 'خطأ' ? errors++ : warns++;
  });
  if (!nh.issues.length) console.log('  ✅ لا ملاحظات');

  head('الخلاصة');
  console.log('  أخطاء: ' + errors + '  ·  تنبيهات: ' + warns);
  console.log(errors ? '  ⛔ يلزم إصلاح.' : '  ✅ الموقع سليم.');
  process.exit(errors ? 1 : 0);
/* ═══ وسقوطُ الفحصِ ليس «سلامةً» ═══════════════════════════════════
   ٧ ديسمبرَ ٢٠٢٦: كتبتُ حارسًا يستعمل دالّةً معرَّفةً في موضعٍ آخر،
   فرمى ReferenceError فسقط الفحصُ كلُّه — ومع ذلك خرج بالرمزِ صفرٍ.
   فكان المِخرَبُ يقرأ «لا أخطاء» فيحسب التخريبَ ناجيًا، ونجت اثنتا
   عشرةَ محاولةٍ كلُّها وما كان حارسٌ يعمل أصلًا. فالخروجُ الآن برمزٍ
   غيرِ صفرٍ صراحةً، والسببُ يُطبَع بـ«⛔ سقط الفحص» ليراه كلُّ قارئٍ
   يبحث عن علامةِ العطب. */
})().catch(e => {
  console.error('\n⛔ سقط الفحص (لم يُفحَص الموقع): ' + (e && e.stack ? e.stack : e));
  process.exitCode = 2;
  process.exit(2);
});
