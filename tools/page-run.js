/* يشغّل صفحةً من صفحاتِ الموقعِ في بيئةٍ معزولةٍ ويردُّ سياقَها، ليُقرأ
 * منها ما تبنيه الصفحةُ نفسُها (مولّداتُها وساحبُ ورقتِها) لا نسخةٌ
 * منه مكتوبةٌ في أداةِ الطباعة.
 *
 * ولِمَ: «ورقةُ الطباعةِ يجب أن تكون ورقةَ الشاشةِ نفسَها» قاعدةٌ
 * جاريةٌ في هذا المستودعِ منذ tools/gen-papers-pdf.js — فإن نُسخ
 * المولّدُ إلى الأداةِ تخالف المطبوعُ الشاشةَ أوّلَ تعديل.
 *
 * والبيئةُ وهميّةٌ كاملةً: لا شبكةَ ولا تخزينَ ولا صفحةَ حقيقيّة —
 * تُبتلَع نداءاتُ DOM كلُّها، فلا يكتب التشغيلُ شيئًا في أيِّ مكان.
 */
'use strict';
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const ROOT = path.join(__dirname, '..');

function scripts(html){
  const inline = [...html.matchAll(/<script(?![^>]*\bsrc=)[^>]*>([\s\S]*?)<\/script>/gi)].map(m => m[1]);
  const srcs = [...html.matchAll(/<script[^>]*\bsrc=["']([^"']+)["']/gi)].map(m => m[1].split('?')[0]);
  return { inline, srcs };
}

/* عنصرٌ وهميٌّ يبتلع أيَّ نداء: الصفحاتُ تلمس style وclassList وdataset
   وغيرَها، ولا يعنينا منها شيءٌ هنا. (الهيكلُ من checks/pages.js) */
function makeCtx(who){
  const noop = () => {};
  const anything = new Proxy({}, { get:(t, k) => (typeof k === 'string' ? noop : undefined), set:() => true });
  /* ⚠️ وquerySelectorAll على عنصرٍ تردُّ مصفوفةً لا noop: الصفحةُ
     تكتب ‎e.querySelectorAll("button").forEach(...)‎ فيسقط التشغيلُ
     عندها ويضيع ما بعدَه من تعريفات. */
  const el = new Proxy({ style:anything, dataset:{}, classList:anything, children:[], childNodes:[],
                         querySelectorAll:() => [], getElementsByTagName:() => [] },
    { get:(t, k) => (k in t ? t[k] : (typeof k === 'string' ? noop : undefined)), set:() => true });
  const ctx = {
    window:{}, document:{
      getElementById:() => el, querySelector:() => el, querySelectorAll:() => [],
      createElement:() => el, addEventListener:noop, body:el, documentElement:el,
      readyState:'complete', title:''
    },
    navigator:{ platform:'', userAgent:'', onLine:true },
    localStorage:{ getItem:() => null, setItem:noop, removeItem:noop },
    sessionStorage:{ getItem:() => null, setItem:noop, removeItem:noop },
    location:{ search:'?who=' + (who || 'hasan'), href:'', hash:'' },
    fetch:() => new Promise(() => {}),
    setTimeout:noop, setInterval:noop, clearTimeout:noop, clearInterval:noop,
    requestAnimationFrame:noop, matchMedia:() => ({ matches:false, addEventListener:noop }),
    /* ⚠️ وURLSearchParams لازمٌ: أوّلُ سطرٍ في صفحاتِ المنهجِ يقرأ به
       ?who=، فإن غاب رمى السطرُ الأوّلُ ولم يُعرَّف شيءٌ بعدَه البتّة
       — وكان الخطأُ صامتًا: «المولّداتُ غيرُ موجودة». */
    URLSearchParams, TextEncoder, TextDecoder, btoa, atob,
    console, Math, Date, JSON, Intl, Promise, Object, Array, String, Number, Boolean, RegExp, Error,
    alert:noop, confirm:() => false, addEventListener:noop, performance:{ now:() => 0 }
  };
  ctx.window = ctx;
  ctx.self = ctx;
  ctx.globalThis = ctx;
  return ctx;
}

/* يشغّل الصفحةَ ويردُّ سياقَها. ويرمي إن لم تُشغَّل — فلا تُطبَع ورقةٌ
   من صفحةٍ لم تُقرَأ. */
function runPage(file, who){
  const p = path.join(ROOT, file);
  if (!fs.existsSync(p)) throw new Error('الصفحةُ غيرُ موجودة: ' + file);
  const html = fs.readFileSync(p, 'utf8');
  const { inline, srcs } = scripts(html);
  const ctx = makeCtx(who);
  vm.createContext(ctx);
  for (const s of srcs){
    const sp = path.join(ROOT, s.replace(/\?.*$/, ''));
    if (fs.existsSync(sp)){ try { vm.runInContext(fs.readFileSync(sp, 'utf8'), ctx); } catch(e){} }
  }
  for (const src of inline){ try { vm.runInContext(src, ctx); } catch(e){} }
  return ctx;
}

module.exports = { runPage };
