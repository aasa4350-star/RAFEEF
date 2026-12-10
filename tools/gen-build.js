#!/usr/bin/env node
/* بصمةُ البناء: تُحسَب من محتوى الصفحاتِ والبنوكِ بعد حجبِ رقمِ البناءِ
   نفسِه — فلا تدور البصمةُ على ذاتِها.    node tools/gen-build.js  */
'use strict';
const fs=require('fs'), path=require('path'), crypto=require('crypto');
const ROOT=path.join(__dirname,'..');
function files(){
  const html=fs.readdirSync(ROOT).filter(f=>/\.html$/.test(f)).sort();
  const js=fs.readdirSync(ROOT).filter(f=>/\.js$/.test(f) && f!=='version.json').sort();
  return html.concat(js);
}
function sig(){
  const h=crypto.createHash('sha1');
  for(const f of files()){
    const s=fs.readFileSync(path.join(ROOT,f),'utf8')
      .replace(/build-check\.js\?v=[0-9a-f]+/g,'build-check.js?v=_');
    h.update(f+'\0'+s+'\0');
  }
  return h.digest('hex').slice(0,10);
}
/* ═══ عددُ بنكِ كلِّ قاعدةٍ يُولَّد من البنكِ لا يُكتَب بيدٍ ═══════════
   كان بنكُ ستيبَ موحَّدًا (٤٧ لكلِّ بابٍ) فكفى رقمٌ واحدٌ GRAM_BANK_N
   تقرؤه صفحاتُ التقريرِ بلا تحميلِ البنك. وانكسر التوحيدُ في ١٠
   ديسمبرَ ٢٠٢٦ حين وُسِّعت أبوابُ فهدٍ الستُّ الأضعفُ (٤٧ ⇒ ٦٧)، فصار
   العددُ في صفِّ القاعدةِ نفسِها عنصرًا خامسًا، وGRAM_BANK_N مجموعَها.

   ويُولَّد هنا لأنّ الرقمَ المكتوبَ بيدٍ يُنسى: كلُّ زيادةٍ في البنكِ
   تكذّب التقريرَ في صمتٍ حتى يصيح الحارس. فالآن تُعاد الكتابةُ مع كلِّ
   بناءٍ — وchecks/gram.js يبقى حارسًا على أنّها جرت. */
/* ⚠️ ويُشغَّل البنكُ لا يُقرأ نصًّا: step-bank.js يبني الوسمَ في
   الدالّةِ S («<b>Grammar — » + T[t] + «:</b> ») فلا يوجد الوسمُ
   مكتوبًا في الملفِّ أصلًا. وأوّلُ ما كتبتُ عدَّ بالنصِّ فأعطى بابَين
   لا ثمانيةَ عشرَ، وكتبَ المجموعَ «٢» — وصاح حارسُ checks/gram.js. */
function gramCounts(){
  const vm=require('vm');
  const box={ window:{} }; box.window.window=box.window;
  vm.createContext(box);
  vm.runInContext(fs.readFileSync(path.join(ROOT,'step-bank.js'),'utf8'), box);
  const cnt={};
  (box.window.STEP_BANK||[]).forEach(q=>{
    const m=/^<b>Grammar — ([^:<]+):<\/b>/.exec(String((q&&q[0])||''));
    if(m) cnt[m[1].trim()]=(cnt[m[1].trim()]||0)+1;
  });
  if(!Object.keys(cnt).length) throw new Error('step-bank.js لم يُعطِ بنكًا — لا تُكتَب أعدادٌ من فراغ');
  const P=path.join(ROOT,'gram-rules.js');
  let s=fs.readFileSync(P,'utf8'), hit=0, miss=[];
  /* الصفُّ: ["إنجليزيّ","عربيّ","يوتيوب",\n "شرحٌ"(,عدد)?] */
  s=s.replace(/^(  \["([^"]+)","[^"]*","[^"]*",\n   "[\s\S]*?")(?:,\d+)?\](,?)$/gm,
    (all,head,en,comma)=>{
      if(cnt[en]===undefined){ miss.push(en); return all; }
      hit++; return head+','+cnt[en]+']'+comma;
    });
  const total=Object.keys(cnt).reduce((a,k)=>a+cnt[k],0);
  s=s.replace(/window\.GRAM_BANK_N = \d+;/,'window.GRAM_BANK_N = '+total+';');
  fs.writeFileSync(P,s);
  return { rules:hit, total:total, miss:miss };
}

module.exports={ sig, files, gramCounts };
if(require.main===module){
  const gc=gramCounts();
  if(gc.miss.length) console.log('⚠️  أبوابٌ في الجدولِ وليست في البنك: '+gc.miss.join(' · '));
  console.log('عددُ بنكِ القواعد: '+gc.rules+' بابًا · '+gc.total+' سؤالًا');
  const v=sig();
  let n=0;
  for(const f of fs.readdirSync(ROOT).filter(x=>/\.html$/.test(x))){
    const p=path.join(ROOT,f); let s=fs.readFileSync(p,'utf8');
    if(!/build-check\.js\?v=/.test(s)) continue;
    const t=s.replace(/build-check\.js\?v=[0-9a-f]+/g,'build-check.js?v='+v);
    if(t!==s){ fs.writeFileSync(p,t); n++; }
  }
  fs.writeFileSync(path.join(ROOT,'version.json'), JSON.stringify({ v:v })+'\n');
  console.log('بصمةُ البناء: '+v+'  ·  صفحاتٌ حُدِّثت: '+n);
}
