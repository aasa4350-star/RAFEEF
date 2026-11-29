#!/usr/bin/env node
/* ============================================================
   توليدُ جدولِ أزمنةِ المقاطع — audio/dur.json

       node tools/gen-audio-dur.js

   لِمَ وُضع؟ جلسةُ فهمِ المسموعِ في ٢٥ نوفمبرَ ٢٠٢٦ سُجّلت ٨/١٢ في
   **أربعٍ وخمسين ثانية**، وصوتُ الحوارِ الطويلِ وحدَه مع أسئلتِه سبعٌ
   وتسعون ثانيةً فأكثر. فحُسِبت في نسبتِه وهي غيرُ ممكنة.

   وفحصُ الثقةِ كان يسأل: هل خرج من الصفحة؟ هل أعاد السماع؟ هل قرأ
   السؤال؟ — ولم يسأل: هل مرَّ من الزمنِ ما يكفي لأن يُسمَع الصوتُ
   أصلًا؟ وهذا الحدُّ وحدَه ماديٌّ لا تقديريّ: القطعةُ المقروءةُ يُمكن
   مسحُها بالعينِ في نصفِ الزمنِ المقدَّر — وقد سقط لي بابٌ زمنيٌّ على
   القراءةِ أربعَ مرّاتٍ لهذا السبب — أمّا المقطعُ الصوتيُّ فطولُه
   طولُه، لا يُسمَع في أقلَّ منه بحال.

   فهذا الجدولُ يقيس كلَّ مقطعٍ بـffprobe مرّةً واحدةً، وتقرؤه الصفحةُ
   فتعرف كم كان يلزم. والقيمةُ بالثواني مقرَّبةً لعُشر.
   ============================================================ */
'use strict';
const fs = require('fs'), path = require('path'), cp = require('child_process');
const ROOT = path.join(__dirname, '..'), AUDIO = path.join(ROOT, 'audio');
const man = JSON.parse(fs.readFileSync(path.join(AUDIO, 'manifest.json'), 'utf8'));
const outP = path.join(AUDIO, 'dur.json');
const prev = fs.existsSync(outP) ? JSON.parse(fs.readFileSync(outP, 'utf8')) : {};
const rels = new Set();
Object.keys(man).forEach(sec => {
  const m = man[sec];
  if (m && typeof m === 'object') Object.keys(m).forEach(k => { if (typeof m[k] === 'string') rels.add(m[k]); });
});
const list = [...rels];
console.log('مقاطعُ الفهرس: ' + list.length + ' · محسوبٌ سلفًا: ' + list.filter(r => prev[r]).length);
const out = {};
let done = 0, missing = 0, fresh = 0;
for (const rel of list) {
  if (prev[rel]) { out[rel] = prev[rel]; done++; continue; }
  const abs = path.join(AUDIO, rel);
  if (!fs.existsSync(abs)) { missing++; continue; }
  try {
    const s = cp.execSync('ffprobe -v error -show_entries format=duration -of csv=p=0 ' +
      JSON.stringify(abs), { encoding: 'utf8' }).trim();
    const d = Math.round(parseFloat(s) * 10) / 10;
    if (d > 0) { out[rel] = d; fresh++; }
  } catch(e){ missing++; }
  if ((++done) % 150 === 0) process.stdout.write('  … ' + done + '\n');
}
fs.writeFileSync(outP, JSON.stringify(out));
console.log('كُتِب audio/dur.json: ' + Object.keys(out).length + ' مقطعًا (جديدٌ ' + fresh + ') · مفقودٌ ' + missing);
