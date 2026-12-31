/* يولّد «خطّةَ المذاكرة» ملفَّ PDF للطباعة — لكلِّ ابنٍ صفحتُه.
 *
 * طلبُ الأبِ (٣١ ديسمبرَ ٢٠٢٦): «ارسلي الخطة».
 *
 * والخطّةُ ليست مكتوبةً هنا: تُبنى من ExamPlan.build نفسِها التي تبني
 * خطّةَ الموقع، على نتائجِ الأولادِ كما هي في قاعدةِ البيانات. فما
 * يُطبَع هو ما يراه الابنُ على الشاشةِ بعينِه، وإن تغيّرت نتائجُه
 * تغيّرت الورقةُ عند توليدِها من جديد — ولا تُكتَب خطّةٌ باليد تُخالف
 * الشاشةَ بعد يوم.
 *
 * والقراءةُ من قاعدةِ البياناتِ قراءةٌ محضة (SELECT) لا يُكتَب فيها
 * شيء، كما هي قاعدةُ هذا المستودعِ في كلِّ ما يمسُّ نتائجَ الأولاد.
 *
 *   NODE_PATH=/opt/node22/lib/node_modules node tools/gen-plan-pdf.js
 */
'use strict';
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const { chromium } = require('playwright');

const ROOT = path.join(__dirname, '..');
const OUTDIR = path.join(ROOT, 'pdf');

/* العنوانُ والمفتاحُ من config.js لا مكتوبَين هنا — موضعُهما واحد */
function conf(){
  const box = { window: {} };
  vm.runInNewContext(fs.readFileSync(path.join(ROOT, 'config.js'), 'utf8'), box);
  const c = box.window.APP_CONFIG;
  if (!c || !c.supaUrl || !c.supaKey) throw new Error('إعدادُ قاعدةِ البيانات لا يُقرأ من config.js');
  return c;
}
function plan(){
  const box = { window: {} };
  vm.runInNewContext(fs.readFileSync(path.join(ROOT, 'exam-plan.js'), 'utf8'), box);
  const P = box.window.ExamPlan;
  if (!P || typeof P.build !== 'function') throw new Error('ExamPlan.build غيرُ مكشوف');
  return P;
}

const PAGE = 1000, MAX_PAGES = 25;
async function attempts(c){
  let out = [];
  for (let i = 0; i < MAX_PAGES; i++){
    const r = await fetch(c.supaUrl + '/rest/v1/attempts?select=student,created_at,meta' +
      '&order=created_at.desc&limit=' + PAGE + '&offset=' + (i * PAGE),
      { headers: { apikey: c.supaKey, Authorization: 'Bearer ' + c.supaKey } });
    if (!r.ok) throw new Error('قراءةُ المحاولاتِ فشلت: HTTP ' + r.status);
    const j = await r.json();
    out = out.concat(j);
    if (j.length < PAGE) break;
  }
  return out;
}

const KIDS = [['hasan','حسن','ثالث متوسط'], ['rafeef','رفيف','ثاني متوسط'],
              ['osama','أسامة','خامس ابتدائي'], ['saud','سعود','رابع ابتدائي'],
              ['fahad','فهد','ثالث ثانوي']];

const AR = n => String(n).split('').map(d => '٠١٢٣٤٥٦٧٨٩'[+d] || d).join('');
const ARB = n => '<bdi>' + AR(n) + '</bdi>';
const DAYS = ['الأحد','الاثنين','الثلاثاء','الأربعاء','الخميس','الجمعة','السبت'];
const MONTHS = ['يناير','فبراير','مارس','أبريل','مايو','يونيو','يوليو',
                'أغسطس','سبتمبر','أكتوبر','نوفمبر','ديسمبر'];
function arDate(iso){
  const d = new Date(iso + 'T12:00:00+03:00');
  return DAYS[d.getDay()] + ' ' + AR(d.getDate()) + ' ' + MONTHS[d.getMonth()];
}

const CSS = `
  @page { size: A4; margin: 14mm 12mm 15mm; }
  *{ box-sizing:border-box }
  body{ font-family:"FreeSerif","DejaVu Sans",sans-serif; color:#14202b; margin:0; line-height:1.8; font-size:11pt }
  .cover{ text-align:center; padding:3mm 0; border-bottom:2.5px solid #4f46e5; margin-bottom:5mm }
  .cover h1{ margin:0 0 1.5mm; font-size:18pt; color:#3730a3 }
  .cover .sub{ font-size:10.5pt; color:#5b6b78 }
  h2{ font-size:13pt; color:#3730a3; margin:0 0 1mm }
  .who{ border-bottom:2px solid #dcdffa; padding-bottom:2mm; margin-bottom:3mm }
  .who .meta{ color:#5b6b78; font-size:10pt }
  .day{ margin:0 0 3.5mm; page-break-inside:avoid; border-right:3px solid #4f46e5;
        background:#f5f6fd; border-radius:2mm; padding:2mm 3mm }
  .day .hd{ font-weight:700; color:#3730a3; margin-bottom:1mm }
  .it{ display:flex; gap:3mm; align-items:baseline; padding:0.8mm 0 }
  .it .bx{ width:4.5mm; height:4.5mm; border:1.3px solid #8b93b5; border-radius:1mm; flex:none }
  .it .sj{ color:#5b6b78; font-size:9.5pt }
  .none{ color:#5b6b78 }
  .en{ direction:ltr; unicode-bidi:isolate; font-family:"DejaVu Sans",sans-serif }
  .foot{ margin-top:4mm; padding-top:2mm; border-top:1px solid #e4e9ee;
         color:#5b6b78; font-size:8.5pt; text-align:center }
  .brk{ page-break-before:always }
`;
const esc = s => String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');

function childHtml(P, rows, who, name, grade){
  const R = P.build(rows, who, name);
  let h = '<div class="who"><h2>' + esc(name) + '</h2><div class="meta">' + esc(grade) +
    ' — ' + (R.days === null ? 'لا موعدَ محسوب' :
      ('بقي ' + ARB(R.days) + ' ' + (R.days === 1 ? 'يوم' : 'أيّام') +
       ' · أوّلُ ورقةٍ ' + arDate(P.dateOf(who)))) + '</div></div>';
  if (!R.plan.length){
    h += '<div class="none">لا خطّةَ لهذا الابن: لا دروسَ مرشَّحةٌ في جداولِ المنهجِ عنده — ' +
         'وتدريباتُه العامّةُ (قدرات · تحصيلي · ستيب) لا تدخل خطّةَ الاختبارِ المدرسيّ.</div>';
    return h;
  }
  R.plan.forEach(d => {
    h += '<div class="day"><div class="hd">' + arDate(d.date) + '</div>';
    d.items.forEach(it => {
      h += '<div class="it"><span class="bx"></span><span>' + esc(it.test) +
        ' <span class="sj">· ' + esc(it.subj) +
        (it.dleft !== null && it.dleft !== undefined
          ? ' · الاختبار ' + arDate(it.date) : '') + '</span></span></div>';
    });
    h += '</div>';
  });
  return h;
}

(async () => {
  if (!fs.existsSync(OUTDIR)) fs.mkdirSync(OUTDIR, { recursive: true });
  const c = conf(), P = plan();
  const rows = await attempts(c);
  if (!rows.length) throw new Error('لم تُقرأ محاولةٌ واحدة — لا تُطبَع خطّةٌ من فراغ');
  console.log('قُرئت ' + rows.length + ' محاولة');

  const today = new Date(Date.now() + 3 * 3600 * 1000).toISOString().slice(0, 10);
  let body = '<div class="cover"><h1>📅 خطّةُ المذاكرة</h1>' +
    '<div class="sub">مولَّدةٌ من نتائجِ الأولادِ كما هي اليومَ ' + arDate(today) +
    ' — وهي خطّةُ الموقعِ نفسُها لا خطّةٌ أخرى</div></div>';

  const made = [];
  const browser = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium' });
  const pg = await (await browser.newContext()).newPage();
  const wrap = (inner, title) => '<!doctype html><html lang="ar" dir="rtl"><head><meta charset="utf-8">' +
    '<title>' + esc(title) + '</title><style>' + CSS + '</style></head><body>' + inner +
    '<div class="foot">خطّةُ المذاكرة — مولَّدةٌ من بنكِ الموقعِ ونتائجِه (tools/gen-plan-pdf.js)</div>' +
    '</body></html>';

  let first = true;
  for (const [who, name, grade] of KIDS){
    const one = childHtml(P, rows, who, name, grade);
    body += (first ? '' : '<div class="brk"></div>') + one;
    first = false;
    await pg.setContent(wrap('<div class="cover"><h1>📅 خطّةُ ' + esc(name) + '</h1>' +
      '<div class="sub">مولَّدةٌ من نتائجِه كما هي ' + arDate(today) + '</div></div>' + one,
      'خطّة ' + name), { waitUntil: 'load' });
    await pg.pdf({ path: path.join(OUTDIR, 'plan-' + who + '.pdf'), format: 'A4', printBackground: true });
    made.push('plan-' + who + '.pdf');
  }
  await pg.setContent(wrap(body, 'خطّة المذاكرة'), { waitUntil: 'load' });
  await pg.pdf({ path: path.join(OUTDIR, 'plan-all.pdf'), format: 'A4', printBackground: true });
  made.push('plan-all.pdf');
  await browser.close();

  const mf = path.join(OUTDIR, 'manifest.json');
  const old = fs.existsSync(mf) ? JSON.parse(fs.readFileSync(mf, 'utf8')) : {};
  old.plan = { generated: new Date().toISOString(), attempts: rows.length, files: made };
  fs.writeFileSync(mf, JSON.stringify(old, null, 1) + '\n');
  console.log('✅ ' + made.length + ' ملفًّا في pdf/');
})();
