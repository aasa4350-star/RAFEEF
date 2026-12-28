/* ══════════════════════════════════════════════════════════════════
   الكلامُ المنقول — مراحلُ لا بطاقةٌ واحدة
   ══════════════════════════════════════════════════════════════════
   قال الأب (٨ ديسمبرَ ٢٠٢٦): «جزّئ الكلام المنقول». وسببُه مقيس:
   بعد توجيهِ الجرعةِ أجاب فهدٌ أربعين سؤالًا فيه وقرأ شرحَه أربعَ
   مرّات، فبقي عند عشرين بالمئةِ في الجرعةِ وثمانيةٍ وثلاثين في
   النموذجِ الكامل — وهو أضعفُ أبوابِه الثمانيةَ عشرَ جميعًا.

   والعلّةُ في البطاقةِ لا في التكرار: «الكلامُ المنقول» أربعُ
   تحويلاتٍ مستقلّةٍ تُعرَض عليه في بطاقةٍ واحدةٍ ويُسأل عنها كلِّها
   في ورقةٍ واحدة — تراجعُ الزمن، وترتيبُ السؤال، وصيغةُ الأمرِ
   والنهي، وأفعالُ النقلِ وما يلزمها. فمن أخطأ لا يدري أيَّها أخطأ،
   ومن أصاب لا يدري أيَّها أتقن.

   فهذه ثلاثُ مراحلَ تُؤخَذ بالترتيب: لا تُفتَح الثانيةُ حتى يستوفيَ
   الأولى، ولكلِّ مرحلةٍ شرحُها وحدَه وأسئلتُها وحدَها.

   ══ ولِمَ زِيدت أسئلةٌ هنا لا في step-bank.js ══════════════════════
   بنكُ ستيبَ موحَّدٌ بحارس: سبعةٌ وأربعون سؤالًا لكلِّ بابٍ من ثمانيةَ
   عشرَ (GRAM_BANK_N)، فالزيادةُ في بابٍ واحدٍ تكسر التوحيدَ ويصيح
   الحارسُ بحقّ. وهذه زيادةٌ تعليميّةٌ لمرحلةٍ رقّت أسئلتُها في بنكِ
   البابِ نفسِه (السؤالُ المنقولُ سبعةُ بنودٍ فقط)، فمحلُّها ملفُّ
   المراحلِ لا البنكُ العامّ. وهي موسومةٌ بوسمِ البابِ نفسِه، فما
   يُحتسَب في التقريرِ هو ما يُدرَّب عليه.
   ══════════════════════════════════════════════════════════════════ */
(function(g){
  "use strict";
  var TAG = '<b>Grammar — Reported Speech:</b> ';
  function S(stem, opts, expl){ return [TAG + stem, opts, 0, expl]; }
  function bare(s){ return String(s == null ? "" : s).replace(/<[^>]*>/g, "").trim(); }

  /* ═══ زيادةُ «السؤالِ المنقول» — سبعةُ بنودٍ لا تكفي مرحلةً ══════
     خمسةُ أسئلةٍ في الجلسةِ وحدُّ العرضِ مرّتان: سبعةُ بنودٍ تنفد في
     ثلاثِ جلساتٍ، وحدُّ «تمّت» ستُّ جلسات — فتدور عليه قبل أن يُحكَم
     له أو عليه. فزِيدت أحدَ عشرَ بندًا على نمطِ ستيبَ نفسِه. */
  var ASK_MORE = [
    S("She asked me ___ I could repeat the answer.",
      ["if","that","what","do"],
      "سؤالُ نعم/لا يُنقَل بـ<b>if</b> أو whether، لا بـthat."),
    S("The officer asked where ___.",
      ["the papers were","were the papers","are the papers","the papers are being"],
      "الترتيبُ خبريٌّ: <b>the papers were</b> — فاعلٌ ثمّ فعل، لا قلبَ ولا do."),
    S("He asked me how ___ to the centre.",
      ["I had come","had I come","did I come","I did come"],
      "<b>I had come</b>: ترتيبٌ خبريٌّ مع تراجعِ الزمن (came ⇐ had come)."),
    S("They asked ___ the bus had already left.",
      ["whether","that","what","when that"],
      "‏<b>whether</b> تؤدّي ما تؤدّيه if في سؤالِ نعم/لا."),
    S("She asked me what ___.",
      ["I wanted","did I want","I want","I did want"],
      "بعد الأداةِ فاعلٌ ثمّ فعل: <b>I wanted</b> — بلا do."),
    S("He wanted to know ___ the test was difficult.",
      ["if","that","what","which that"],
      "«أراد أن يعرف» سؤالٌ منقولٌ أيضًا، ونعم/لا تُنقَل بـ<b>if</b>."),
    S("The examiner asked us why ___ late.",
      ["we were","were we","are we","we are being"],
      "‏why ثمّ فاعلٌ ثمّ فعل: <b>we were</b> — ولا يُقلَب الترتيب."),
    S("She asked me when ___ the result.",
      ["I would get","would I get","will I get","I will get"],
      "ترتيبٌ خبريٌّ مع تراجعِ will ⇐ would: <b>I would get</b>."),
    S("He asked ___ we needed more time.",
      ["whether","that","what","how that"],
      "سؤالُ نعم/لا ⇐ if أو <b>whether</b>."),
    S("I asked him which room ___.",
      ["the class was in","was the class in","is the class in","in the class was"],
      "‏which room أداةٌ، وما بعدها خبريٌّ: <b>the class was in</b>."),
    S("She wondered ___ the ticket cost.",
      ["how much","that how much","what much","how many"],
      "‏<b>how much</b> للمقدارِ غيرِ المعدودِ (الثمن)، وhow many للمعدود.")
  ];

  /* ═══ وزيادةُ «الناقلِ والأمرِ والنهي» — أربعةَ عشرَ بندًا ضيّقة ═══ */
  var VERB_MORE = [
    S("He told me ___ the door open.",
      ["to leave","on leaving","that leave","for leaving"],
      "‏tell + مفعولٌ + مصدرٌ بـto: told me <b>to leave</b>."),
    S("She asked the student ___ his phone away.",
      ["to put","putting","that he puts","put"],
      "الطلبُ: ask + مفعولٌ + <b>to put</b>."),
    S("The coach told them ___ before the match.",
      ["not to eat","to not eat","for not eating","no to eat"],
      "النهيُ <b>not to eat</b>: not تسبق to ولا تتوسّطها."),
    S("He ___ us that the road was closed.",
      ["told","said","said to","spoke"],
      "‏tell تلزمها مفعولٌ مباشر: <b>told</b> us — وsay لا تأخذه إلّا بـto."),
    S("She refused ___ the question.",
      ["to answer","answering","that she answers","answer"],
      "‏refuse يتبعها المصدرُ بـto: <b>to answer</b>."),
    S("The doctor advised him ___ more water.",
      ["to drink","drinking","that he drinks","drink"],
      "‏advise + مفعولٌ + مصدرٍ بـto: advised him <b>to drink</b>.")
  ];

  /* ═══ التصنيفُ: بإشاراتِ الخيارات، مرتّبةً — أوّلُ ما يصدق يحكم ═══
     ولا يُصنَّف بالجذعِ وحدَه: «asked» تقع في المراحلِ الثلاثِ جميعًا
     («asked whether we were ready» تراجعُ زمن، و«asked where I lived»
     سؤالٌ منقول، و«asked me to help» طلبٌ). والخيارُ هو المسؤولُ عنه. */
  var WH = /^(when|why|where|who|whose|which|how|what|what time|how much|how many)$/i;
  var INV = /^(did|do|does|was|were|am|is|are|will|would|has|have|had|can|could|should)\s+(i|you|he|she|it|we|they|the|my|his|her|their)\b/i;
  var SAYV = /^(said|told|spoke|asked|says|tells)(\s+to)?$/i;
  var TO_INF = /^(not\s+)?to\s+[a-z]+$/i;

  function stageOf(q){
    var opts = (q && q[1] ? q[1] : []).map(bare);
    function any(re){ for(var i=0;i<opts.length;i++) if(re.test(opts[i])) return true; return false; }
    function all(re){ for(var i=0;i<opts.length;i++) if(!re.test(opts[i])) return false; return opts.length > 0; }
    /* ٣) الناقلُ وأفعالُه، والأمرُ والنهي */
    if(all(SAYV)) return 3;
    if(any(/^about$/i) && any(/^of that$/i)) return 3;
    if(any(TO_INF) || any(/^to\s+not\s+[a-z]+$/i)) return 3;
    /* ٢) السؤالُ المنقول: أداةٌ أو ترتيبٌ مقلوبٌ في أحدِ الخيارات */
    if(any(/^(if|whether)$/i) || any(WH)) return 2;
    if(any(INV)) return 2;
    /* ١) ما بقي: تراجعُ الزمنِ وظروفُه */
    return 1;
  }

  var STAGES = [
    { n:1, id:"tense", ar:"تراجعُ الزمنِ وظروفُه",
      lesson:"مع ناقلٍ ماضٍ (<b>said</b> · <b>told</b>) يتراجع الزمنُ خطوةً واحدة: "+
        "مضارعٌ ⇐ ماضٍ، وماضٍ أو مضارعٌ تامٌّ ⇐ ماضٍ تامّ، و<b>will</b> ⇐ <b>would</b>، "+
        "و<b>can</b> ⇐ <b>could</b>، و<b>must</b> (للإلزام) ⇐ <b>had to</b>. "+
        "وتتبعه ظروفُه: <b>now</b> ⇐ <b>then</b>، و<b>today</b> ⇐ <b>that day</b>، "+
        "و<b>tomorrow</b> ⇐ <b>the next day</b>، و<b>yesterday</b> ⇐ <b>the day before</b>، "+
        "و<b>here</b> ⇐ <b>there</b>، و<b>ago</b> ⇐ <b>before</b>. "+
        "ولا يتراجع ما زال صادقًا الآن ولا ما نُقِل بناقلٍ مضارعٍ (<b>says</b> · <b>the notice says</b>)." },
    { n:2, id:"ask", ar:"السؤالُ المنقول",
      lesson:"السؤالُ المنقولُ يعود جملةً خبريّة: <b>فاعلٌ ثمّ فعل</b>، بلا قلبٍ وبلا "+
        "<b>do/does/did</b> وبلا علامةِ استفهام. فإن كان سؤالَ نعم/لا بدأناه بـ<b>if</b> "+
        "أو <b>whether</b> (He asked <b>if</b> I needed help)، وإن كان بأداةٍ أبقينا "+
        "الأداةَ ثمّ الترتيبَ الخبريّ (She asked where <b>I lived</b> — لا where did I live). "+
        "ويتراجع الزمنُ فيه كما تراجع في المرحلةِ الأولى.",
      more: ASK_MORE },
    { n:3, id:"verb", ar:"الناقلُ والأمرُ والنهي",
      lesson:"<b>tell</b> يلزمها مفعولٌ (told <b>me</b> that…)، و<b>say</b> لا تأخذه إلّا "+
        "بحرفٍ (said <b>to me</b>). والأمرُ يُنقَل بـ<b>مفعولٍ + to + مصدر</b> "+
        "(told us <b>to wait</b>)، والنهيُ بـ<b>not to</b> — و<b>not</b> تسبق to ولا "+
        "تتوسّطها (not to talk ✓ · to not talk ✗). ومثلُها: "+
        "<b>asked · advised · reminded · warned · promised · offered · refused</b> "+
        "يتبعها to + مصدر، و<b>suggested</b> يتبعها v-ing.",
      more: VERB_MORE }
  ];

  /* بنكُ مرحلةٍ: ما صُنِّف لها من بنكِ البابِ، وما زِيد لها هنا */
  function poolFor(n, doorBank){
    var out = [];
    (doorBank || []).forEach(function(q){ if(stageOf(q) === n) out.push(q); });
    var st = STAGES[n - 1];
    if(st && st.more) st.more.forEach(function(q){ out.push(q); });
    return out;
  }

  g.REP_STAGES = { door:"Reported Speech", list:STAGES, stageOf:stageOf, poolFor:poolFor, TAG:TAG };
})(window);
