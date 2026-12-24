#!/usr/bin/env node
/* ══════════════════════════════════════════════════════════════════
   طفلُ حارسِ التعليق: يُشغّل مولّداتِ صفحةٍ واحدةٍ ويطبع اسمَ كلِّ
   مولّدٍ على stderr قبل تشغيلِه، فإن عَلِق أحدُهم بقي اسمُه آخرَ سطرٍ
   فيعرفه الأبُ (أو من يقرأ) من غيرِ تخمين. يُشغَّل من checks/nohang.js
   في عمليّةٍ مستقلّةٍ بمهلة، لأنّ دورانًا لا ينتهي في جافاسكربت لا
   يُقطَع من داخلِ العمليّةِ نفسِها.
   ══════════════════════════════════════════════════════════════════ */
const fs = require('fs'), path = require('path'), vm = require('vm');
const { scripts, makeCtx } = require('./pages.js');
const ROOT = path.join(__dirname, '..');
const f = process.argv[2], N = +(process.argv[3] || 60);
const html = fs.readFileSync(path.join(ROOT, f), 'utf8');
const { inline, srcs } = scripts(html);
const ctx = makeCtx();
for (const s of srcs){
  const p = path.join(ROOT, s.replace(/\?.*$/, ''));
  if (fs.existsSync(p)) { try { vm.runInContext(fs.readFileSync(p, 'utf8'), ctx); } catch(e){} }
}
for (const src of inline){ try { vm.runInContext(src, ctx); } catch(e){} }
const declared = [...new Set([...inline.join('\n')
  .matchAll(/\b(?:var|let|const)\s+([A-Za-z_$][\w$]*)\s*=\s*\[/g)].map(m => m[1]))];
const fns = new Map();
for (const k of declared){
  let v; try { v = vm.runInContext(k, ctx); } catch(e){ continue; }
  if (!Array.isArray(v) || !v.length) continue;
  if (v.every(x => typeof x === 'function')) for (const fn of v) if (!fns.has(fn)) fns.set(fn, (fn.name || k));
}
/* ولا يُسأل عن شكلِ المُخرَجِ قبل التشغيل: العلّةُ الأولى كانت في
   المولّدِ الذي يُرجِع null أحيانًا ويدور أبدًا أحيانًا — فلو جُرِّب
   مرّةً واحدةً لتقرير «أهو مولّدُ سؤالٍ أم لا» لنجا بنصفِ احتمال.
   فكلُّ دالّةٍ في مصفوفةِ دوالَّ تُشغَّل مرارًا: بلا مستوًى وبمستوًى. */
for (const [fn, nm] of fns){
  fs.writeSync(2, nm + '\n');
  for (let r = 0; r < N; r++){ try { fn(); } catch(e){} try { fn(r % 4); } catch(e){} }
}
fs.writeSync(2, '✔\n');
