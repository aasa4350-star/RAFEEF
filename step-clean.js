/* ══════════════════════════════════════════════════════════════════
   step-clean.js — بنكُ التراكيبِ المحجوزُ لورقةِ القياسِ وحدَه
   ══════════════════════════════════════════════════════════════════
   في ١٦ ديسمبرَ ٢٠٢٦ حجزتُ قطعَ القراءةِ لورقةِ القياسِ بعد أن أكلَ
   التدريبُ ثلاثَ قطعٍ كُتِبت لها صباحًا. وبقيَ نصفُ الورقةِ مكشوفًا:
   اثنان وعشرون بندَ تراكيبَ تُسحَب من البنكِ العامِّ بشرطِ «لم يُعرَض
   قطُّ» — والتدريبُ يأكل ذلك الشرطَ ورقةً بعد ورقة. وبينَ صورتَي الأبِ
   في ذلك اليومِ نزلَ الطازجُ عند حسنٍ من ١٢٢ إلى ٥٦ في عشرين دقيقة.
   فورقةٌ واحدةٌ أخرى وتموت ورقةُ القياسِ لضيقٍ حقيقيٍّ هذه المرّة.

   والحجزُ هنا بالفصلِ لا بالوسم: هذه البنودُ ليست في STEP_BANK أصلًا،
   فلا يصل إليها سحبُ التدريبِ ولو من بابٍ لم أنتبه له — وأبوابُ السحبِ
   في practice.html كثيرة. والوسمُ يُنسى، والفصلُ لا يُنسى.

   أربعةٌ وخمسون بندًا: ثلاثةٌ لكلِّ بابٍ من الثمانيةَ عشرَ، فورقةُ
   القياسِ (اثنان وعشرون) تُسحَب بتغطيةٍ متّزنةٍ لا بما وقع، ويبقى
   لورقةٍ ثانيةٍ متى لزمت.

   الشكلُ شكلُ step-bank.js نفسِه، والصوابُ أوّلًا دائمًا وتخلطه
   shuffleQ عند العرض. ويحرس checks/pages.js ألّا يشترك بندٌ هنا مع
   بندٍ هناك في جذعِه وخياراتِه: فمفتاحُ SeenCap جذعٌ وخيارات، والتطابقُ
   يجعل البندَ «مرئيًّا» وهو لم يُعرَض — فيسقط شرطُ الورقةِ صامتًا.
   ══════════════════════════════════════════════════════════════════ */
(function(){
var T = {
  pres:"Present Tenses", past:"Past Tenses", since:"For / Since / Used to",
  time:"Time Connectors", cond:"If Conditions", rel:"Relative Clauses",
  pron:"Pronouns", count:"Countable / Uncountable", comp:"Comparative / Superlative",
  vform:"Verb + to / ing / base", modal:"Modal Auxiliaries",
  prep:"Prepositions / Articles", pass:"Passive Voice",
  punct:"Capitalization / Punctuation", order:"Word Order / Error ID",
  rep:"Reported Speech", sva:"Subject-Verb Agreement", advb:"Adjectives and Adverbs"
};
function S(t, stem, opts, expl){ return ["<b>Grammar — "+T[t]+":</b> "+stem, opts, 0, expl]; }

var C = [];
C.push(
/* ═══ المضارع ═══ */
S("pres","___ the committee announced the new dates yet?",["Has","Have","Did","Is"],"‏committee مفرَدٌ في المعنى هنا ⇐ has، وyet تُلزِم الحاضرَ التامّ."),
S("pres","My uncle ___ olive trees on his farm every spring.",["plants","is planting","has planted","plant"],"‏every spring عادةٌ متكرّرة ⇐ المضارع البسيط، ومع he نضيف s."),
S("pres","Careful — the ink ___ through the thin paper.",["is soaking","will soak","had soaked","has soaked"],"‏— Careful تُنبِّه إلى ما يجري أمامك الآن ⇐ المضارع المستمرّ."),
/* ═══ الماضي ═══ */
S("past","The lamp went out because the oil ___ completely.",["had burned","will burn","has burned","was burning"],"نفادُ الزيتِ سبقَ انطفاءَ المصباح ⇐ الماضي التامّ: had + p.p."),
S("past","He ___ the rope twice before it finally held.",["tied","had tied","has tied","tying"],"حدثٌ ماضٍ منتهٍ معدودُ المرّات ⇐ الماضي البسيط."),
S("past","The divers ___ since dawn when the storm reached the bay.",["had been working","will be working","have been working","are being worked"],"مدّةٌ متّصلةٌ انتهت عند حدثٍ ماضٍ ⇐ الماضي التامّ المستمرّ."),
/* ═══ for / since / used to ═══ */
S("since","The old mill has stood on that hill ___ more than a century.",["for","since","from","during"],"‏for + مدّةٌ (a century)، وsince لنقطةِ بداية."),
S("since","My grandfather ___ repair clocks before his eyesight weakened.",["used to","is used to","used","was used to"],"عادةٌ ماضيةٌ انقطعت ⇐ used to + مصدر."),
S("since","She has not opened that drawer ___ the day she moved in.",["since","for","ago","until"],"‏since + نقطةُ بدايةٍ محدّدة (the day…)."),
/* ═══ أدوات الربط الزمنيّة ═══ */
S("time","___ the glue dries, the two pieces cannot be separated.",["Once","During","Despite","Unless"],"‏Once بمعنى «متى ما» تربط جملةً كاملةً بزمنٍ لاحق."),
S("time","He checked the pressure ___ he opened the valve.",["before","afterwards","while that","until then"],"‏before + جملةٌ كاملة، والخياراتُ الأخرى لا تربط جملتين هنا."),
S("time","We kept the windows shut ___ the dust settled.",["until","since","as soon","by"],"‏until بمعنى «حتّى» لنهايةِ مدّةٍ مستمرّة."),
/* ═══ الشرط ═══ */
S("cond","If the soil ___ enough salt, the seeds will not sprout.",["contains","will contain","contained","would contain"],"شرطُ النوعِ الأوّل: if + مضارعٌ بسيط، والجوابُ will + مصدر."),
S("cond","If they had covered the well, the water ___ clean.",["would have stayed","will have stayed","would be staying","had been staying"],"شرطُ النوعِ الثالث: if + had + p.p.، والجوابُ would have + p.p."),
S("cond","If I ___ you, I would ask the engineer first.",["were","am","will be","have been"],"شرطُ النوعِ الثاني للنصيحة: if I were you."),
/* ═══ الجمل الوصفيّة ═══ */
S("rel","The well ___ water turned salty was sealed last year.",["whose","which","that","who"],"ملكيّةٌ لغيرِ العاقل ⇐ whose + اسمٌ بلا أداةِ تعريف."),
S("rel","Dammam, ___ lies on the Gulf coast, has a busy port.",["which","that","where","what"],"جملةٌ وصفيّةٌ غيرُ مُعرِّفةٍ بين فاصلتين ⇐ which، وthat ممنوعةٌ فيها."),
S("rel","This is the workshop ___ my father learned the trade.",["where","which","that","when"],"ظرفُ مكانٍ بعد اسمِ مكان ⇐ where."),
/* ═══ الضمائر ═══ */
S("pron","Neither of the brothers remembered ___ own key.",["his","their","its","her"],"‏neither of مفرَدٌ ⇐ ضميرٌ مفرَد: his own key."),
S("pron","The twins divided the task between ___ without arguing.",["themselves","they","their","theirselves"],"بعد حرفِ جرٍّ والفاعلُ نفسُه ⇐ ضميرُ انعكاسٍ: themselves."),
S("pron","___ of the two routes is shorter, but both reach the port.",["Either","Any","None","Each"],"‏either لاختيارِ واحدٍ من اثنين، وany لأكثرَ من اثنين."),
/* ═══ المعدود وغير المعدود ═══ */
S("count","The recipe calls for ___ of flour and two eggs.",["a cup","a few","a many","a several"],"‏flour غيرُ معدود ⇐ يُقاس بوعاءٍ: a cup of flour."),
S("count","There was very ___ traffic on the coastal road at dawn.",["little","few","many","a few"],"‏traffic غيرُ معدود ⇐ little لا few."),
S("count","How ___ salt did you add to the dough?",["much","many","lot","number"],"‏salt غيرُ معدود ⇐ how much."),
/* ═══ المقارنة والتفضيل ═══ */
S("comp","Of the three wells, this one is by far ___.",["the deepest","a deeper","very deep","more deep"],"مفاضلةٌ بين ثلاثةٍ فأكثر ⇐ اسمُ التفضيل مع the."),
S("comp","The second attempt was ___ successful than the first.",["less","least","fewer","little"],"مقارنةٌ بين اثنين بالنقصان ⇐ less + صفةٌ + than."),
S("comp","The earlier we leave, ___ traffic we meet.",["the less","the fewer","less the","the little"],"صيغةُ «كلّما… كلّما»: the + تفضيلٌ … the + تفضيل؛ وtraffic غيرُ معدودٍ ⇐ less."),
/* ═══ الفعل + to / ing / المصدر ═══ */
S("vform","The carpenter avoided ___ the damp wood.",["using","to use","use","used"],"‏avoid يتبعه v-ing دائمًا."),
S("vform","They let the clay ___ in the shade for two days.",["dry","to dry","drying","dried"],"‏let + مفعولٌ + مصدرٌ بلا to."),
S("vform","She refused ___ the offer without reading it.",["to accept","on accepting","for accepting","to accepting"],"‏refuse يتبعه to + مصدر."),
/* ═══ الأفعال الناقصة ═══ */
S("modal","You ___ have left the gate open; the goats got out.",["must","should","can","would"],"استنتاجٌ شبهُ مؤكَّدٍ عن الماضي ⇐ must have + p.p."),
S("modal","Visitors ___ not touch the glass cases.",["may","need","would","could"],"منعٌ بقواعدِ المكان ⇐ may not."),
S("modal","He ___ swim well when he was a boy.",["could","can","may","must"],"قدرةٌ في الماضي ⇐ could."),
/* ═══ حروف الجرّ وأدوات التعريف ═══ */
S("prep","The key was hidden ___ the mat by the door.",["under","on top","between","among"],"‏under للأسفلِ المباشر، وon top تحتاج of."),
S("prep","She is ___ honest worker, and everyone trusts her.",["an","a","the","—"],"‏honest تبدأ بصوتِ عِلّةٍ (الهاءُ صامتة) ⇐ an."),
S("prep","They arrived ___ the station just after midnight.",["at","to","in","on"],"‏arrive at لمكانٍ محدَّد، وarrive in للمدنِ والبلدان."),
/* ═══ المبني للمجهول ═══ */
S("pass","The old bridge ___ last winter after the flood.",["was rebuilt","will rebuild","has rebuilt","is rebuilding"],"الفاعلُ مجهولٌ والزمنُ ماضٍ ⇐ was + p.p."),
S("pass","These jars ___ by hand in a small workshop.",["are made","was made","are making","have made"],"الفاعلُ غيرُ مذكورٍ والفعلُ واقعٌ على الجِرار ⇐ are + p.p."),
S("pass","The results ___ before the end of the week.",["will be announced","will be announcing","have been announcing","will have announced"],"مجهولٌ في المستقبل ⇐ will be + p.p."),
/* ═══ الترقيم والحروف الكبيرة ═══ */
S("punct","Which sentence is written correctly?",["We visited Madinah in April.","we visited madinah in April.","We visited madinah In april.","we Visited Madinah in april."],"أوّلُ الجملةِ واسمُ المدينةِ واسمُ الشهرِ بحرفٍ كبير، وما سواها صغير."),
S("punct","Choose the correct punctuation.",["He asked, \"Where is the key?\"","He asked \"where is the key\"?","He asked, \"where is the key.\"","He asked: \"Where is the key\""],"المقولُ يبدأ بحرفٍ كبيرٍ، وعلامةُ الاستفهامِ داخلَ القوسين، وقبله فاصلة."),
S("punct","Which list is punctuated correctly?",["We packed bread, dates, and water.","We packed bread dates and water.","We packed, bread, dates and water.","We packed bread, dates and, water."],"عناصرُ القائمةِ تُفصَل بفواصلَ بعد كلِّ عنصرٍ قبل and."),
/* ═══ ترتيب الكلمات واكتشاف الخطأ ═══ */
S("order","Choose the correct order.",["She rarely goes to the market alone.","She goes rarely to the market alone.","Rarely she goes to the market alone.","She goes to the market rarely alone."],"ظرفُ التكرارِ (rarely) قبلَ الفعلِ الرئيسِ العاديّ."),
S("order","___ the workers finished the roof before the rain?",["Had","Did had","Have had","Was"],"سؤالُ الماضي التامّ: Had + فاعلٌ + تصريفٌ ثالث."),
S("order","Which sentence has no error?",["Hardly had he spoken when the lights went out.","Hardly he had spoken when the lights went out.","Hardly had he spoke when the lights went out.","Hardly did he had spoken when the lights went out."],"‏Hardly في أوّلِ الجملةِ تقلب الترتيب: had + فاعلٌ + تصريفٌ ثالث."),
/* ═══ الكلام المنقول ═══ */
S("rep","\"I will return the tools tomorrow,\" he said. → He said he ___ the tools the next day.",["would return","will return","has returned","had returned"],"‏will تصير would في الكلامِ المنقول، وtomorrow تصير the next day."),
S("rep","She asked me ___ I had seen the receipt.",["whether","that","what","did"],"سؤالٌ منقولٌ بلا أداةِ استفهامٍ ⇐ whether / if، والترتيبُ ترتيبُ الخبر."),
S("rep","\"Don't open the valve,\" the foreman warned. → The foreman warned us ___ the valve.",["not to open","to not open","that don't open","for not opening"],"النهيُ المنقولُ: warned + مفعولٌ + not to + مصدر."),
/* ═══ تطابق الفاعل والفعل ═══ */
S("sva","Each of the samples ___ a different label.",["carries","carry","are carrying","have carried"],"‏each of + جمعٌ، والفعلُ مفرَدٌ دائمًا."),
/* ⚠️ كان هنا «The number of applicants ___ risen…» فكشفَ الفحصُ أنّه
   بنصِّه وخياراتِه في البنكِ العامِّ أصلًا — ومفتاحُ SeenCap جذعٌ
   وخيارات، فكان يُحسَب «مرئيًّا» عند حسنٍ وهو لم يُعرَض قطُّ، فينقص
   المحجوزُ بندًا في صمت. فأُبدِل، والقاعدةُ نفسُها تُقاس. */
S("sva","A number of villagers ___ already signed the petition.",["have","has","is","was"],"‏a number of جمعٌ ⇐ have، وthe number of مفرَدٌ ⇐ has."),
S("sva","Neither the driver nor the passengers ___ hurt.",["were","was","is","has been"],"مع neither… nor يتبع الفعلُ أقربَ فاعلٍ إليه، وهو passengers جمع."),
/* ═══ الصفات والأحوال ═══ */
S("advb","The gate closed so ___ that no one heard it.",["quietly","quiet","quieter","more quiet"],"وصفُ كيفيّةِ الفعلِ ⇐ حال: quietly."),
S("advb","The milk tasted ___ after two days in the heat.",["sour","sourly","more sour than","sourest"],"بعد فعلِ الحواسّ (taste) تأتي صفةٌ لا حال."),
S("advb","She speaks English ___ enough to follow the lecture.",["well","good","better","best"],"‏well حالٌ تصف speaks، وgood صفةٌ لا تصف فعلًا.")
);

/* ═══ دفعةٌ ثانيةٌ — ١٦ ديسمبرَ ٢٠٢٦ مساءً ═════════════════════════
   فتحَ حسنٌ ورقةَ القياسِ وحدَه فبُنيت فأنفقت قطعتينِ واثنين وعشرين
   بندًا بلا قياس. فصار بينها وبين البناءِ زرٌّ، وزِيدَ المحجوزُ حتّى
   يحتمل أكثرَ من ورقةٍ: بندٌ رابعٌ لكلِّ بابٍ من الثمانيةَ عشرَ، وستّةٌ
   للأبوابِ التي أخطأ فيها حسنٌ في ورقةِ مدرستِه. */
C.push(
S("pres","___ the results been sent to the school yet?",["Have","Has","Did","Are"],"‏results جمعٌ ⇐ have، وyet تُلزِم الحاضرَ التامّ."),
S("pres","___ your brother finished the application form?",["Has","Have","Did","Is"],"‏your brother مفرَدٌ ⇐ has + تصريفٌ ثالث."),
S("pres","The workers ___ the pipe since early morning.",["have been repairing","will be repairing","had been repairing","have been repaired"],"‏since + بدايةٌ وفعلٌ مستمرٌّ ⇐ have been + v-ing."),
S("past","The gate ___ shut before the last lorry arrived.",["had been","was been","has been","is being"],"حدثٌ سبق حدثًا ماضيًا ⇐ had been."),
S("since","They have known each other ___ they were at school.",["since","for","from","while"],"‏since + جملةٌ تُحدِّد نقطةَ البداية."),
S("time","___ finishing the first draft, he put it aside for a week.",["After","Afterwards","Later","Then"],"‏after + v-ing، وما سواها ظروفٌ لا تدخل على المصدرِ هكذا."),
S("cond","Unless the pump ___ repaired, the tank will stay empty.",["is","will be","was","would be"],"‏unless شرطٌ من النوعِ الأوّل ⇐ مضارعٌ بعدها، لا will."),
S("rel","The engineer ___ we met at the port has sent the report.",["whom","which","whose","what"],"مفعولٌ عاقلٌ في جملةٍ وصفيّة ⇐ whom (أو that)."),
S("pron","Someone left ___ bag on the back seat.",["their","his or her own","they","theirs"],"‏someone مبهمٌ، والشائعُ المقبولُ ضميرُ الجمعِ their للملكيّة."),
S("count","We bought two ___ of bread and a jar of honey.",["loaves","loafs","breads","pieces of loaf"],"جمعُ loaf هو loaves، وbread غيرُ معدود."),
S("comp","This road is ___ than the coastal one, though both are long.",["narrower","narrow","more narrow","narrowest"],"مقارنةٌ بين اثنين بصفةٍ قصيرة ⇐ -er، لا more."),
S("vform","He suggested ___ the meeting until Sunday.",["postponing","to postpone","postpone","postponed"],"‏suggest يتبعه v-ing."),
S("modal","She ___ have taken the earlier bus; her car is still here.",["must","should","can","would"],"استنتاجٌ شبهُ مؤكَّدٍ عن الماضي ⇐ must have + p.p."),
S("prep","The letter was written ___ pencil, not in ink.",["in","by","with","on"],"‏in pencil / in ink للأداةِ الكاتبةِ بهذا المعنى."),
S("pass","The fence ___ every spring by the farm workers.",["is repainted","was repainted","is repainting","has repainted"],"فعلٌ متكرّرٌ واقعٌ على السور ⇐ is + p.p."),
S("punct","Which sentence is written correctly?",["On Monday we travelled to Abha with Khalid.","on monday we travelled to abha with khalid.","On monday We travelled to Abha with khalid.","on Monday we Travelled to abha with Khalid."],"اليومُ والمدينةُ والاسمُ وأوّلُ الجملةِ بحرفٍ كبير."),
S("order","___ he explained the rule, the class understood it at once.",["Once","Once that","Than","Since that"],"‏once تربط جملتين مباشرةً بلا that."),
S("order","Which sentence has no error?",["Never have I seen such a crowded hall.","Never I have seen such a crowded hall.","Never have I saw such a crowded hall.","Never did I have seen such a crowded hall."],"‏never في الصدرِ تقلب الترتيب: have + فاعلٌ + تصريفٌ ثالث."),
S("order","___ has the machine been out of service?",["How long","How much","How far","How often"],"السؤالُ عن مدّةٍ مستمرّةٍ ⇐ how long مع الحاضرِ التامّ."),
S("rep","He asked me what time ___ .",["the train left","did the train leave","does the train leave","left the train"],"السؤالُ المنقولُ يأخذ ترتيبَ الخبرِ بلا do/does."),
S("sva","There ___ a broken tile and two loose nails on the step.",["is","are","were","have"],"مع there يتبع الفعلُ أقربَ اسمٍ، وهو a broken tile مفرَد."),
S("sva","Mathematics ___ the subject he finds easiest.",["is","are","were","have been"],"‏mathematics مفرَدٌ وإن انتهى بـs."),
S("advb","He drives more ___ than his brother does.",["carefully","careful","carefuller","care"],"مقارنةُ حالٍ طويل ⇐ more + حالٌ منتهٍ بـly."),
S("advb","The room felt ___ after the window was opened.",["fresh","freshly","fresher than","freshest"],"بعد فعلِ الحالةِ (felt) تأتي صفةٌ لا حال.")
);

/* ═══ دفعةٌ ثالثةٌ — ١٨ ديسمبرَ ٢٠٢٦ ═══════════════════════════════
   بنودٌ محجوزةٌ بصيغةِ السؤالِ وبتوو/إناف: ورقةُ القياسِ لم تكن تقيس
   الشكلَ الذي يسقط فيه حسنٌ أصلًا، فلا يُعرَف أصلَح أم لا. */
C.push(
S("pres","___ the committee seen the second draft?",["Has","Have","Did","Was"],"‏the committee مفرَدٌ في المعنى هنا ⇐ Has + تصريفٌ ثالث."),
S("pres","___ the neighbours complained about the noise?",["Have","Has","Did","Are"],"‏the neighbours جمعٌ ⇐ Have + تصريفٌ ثالث."),
S("pres","Has the parcel ___ since Tuesday?",["been waiting","being waiting","to wait","waited for"],"الحاضرُ التامُّ المستمرُّ في سؤال: has been + v-ing."),
S("past","___ the guard noticed the open window before midnight?",["Had","Did","Has","Was"],"سابقٌ على وقتٍ ماضٍ محدَّد ⇐ Had + تصريفٌ ثالث."),
S("order","Which question is correctly formed?",["Have you ever written a report?","Have you ever wrote a report?","Did you ever written a report?","You have ever written a report?"],"بعد have يأتي التصريفُ الثالثُ written، والسؤالُ يبدأ بالمساعد."),
S("order","Could you explain why ___ ?",["the machine stopped","did the machine stop","stopped the machine","the machine did stop"],"السؤالُ المضمَّنُ يأخذ ترتيبَ الخبر."),
S("order","They have signed it, ___ ?",["haven't they","didn't they","don't they","aren't they"],"الذيلُ يأخذ مساعدَ الجملةِ منفيًّا: haven't they."),
S("advb","The gap was ___ narrow for the pipe to pass.",["too","enough","so","very"],"‏too + صفةٌ + for + مفعولٌ + to."),
S("count","We did not take ___ rope for the whole descent.",["enough","too","many","a few"],"‏rope غيرُ معدودٍ هنا، وenough قبل الاسم."),
S("count","There were ___ volunteers, so the work stopped early.",["too few","too little","too much","quite enough"],"‏volunteers معدودٌ والنقصُ too few.")
);

/* ═══ دفعةٌ رابعةٌ — ١٩ ديسمبرَ ٢٠٢٦ ═════════════════════════════════
   كلُّ ورقةِ قياسٍ تُنفِق اثنين وعشرين بندًا، وجهازُ حسنٍ عليه اثنان
   وعشرون بالضبط: ورقةٌ واحدةٌ ثمّ يجفّ المحجوز. فزِيدت أربعةٌ وعشرون
   لتكفيَ ورقتَين بعد القادمة، ونصيبُ صدرِ السؤالِ فيها مرفوعٌ عمدًا
   لأنّه موضعُ سقوطِه المقيس. */
C.push(
S("pres","___ the supervisor approved the change yet?",["Has","Have","Did","Was"],"‏the supervisor مفرَدٌ وyet تُلزِم الحاضرَ التامّ ⇐ Has."),
S("pres","___ the files been copied to the second drive?",["Have","Has","Did","Was"],"‏the files جمعٌ ⇐ Have been (مجهولٌ في الحاضرِ التامّ)."),
S("pres","How many times ___ he repeated the test?",["has","did","is","does"],"سؤالٌ عن عددِ مرّاتٍ حتّى الآن ⇐ has + تصريفٌ ثالث."),
S("past","___ the alarm rung before you noticed the smoke?",["Had","Did","Has","Was"],"سابقٌ على حدثٍ ماضٍ ⇐ Had + تصريفٌ ثالث."),
S("past","Who ___ the window open last night?",["left","did leave","has left","leaving"],"‏who فاعلٌ فلا يُستعمَل did، والزمنُ ماضٍ منتهٍ ⇐ left."),
S("order","Which question is correctly formed?",["Where has she been working?","Where she has been working?","Where has been she working?","Where she did been working?"],"أداةٌ + مساعدٌ + فاعلٌ + been + v-ing."),
S("order","Do you remember where ___ ?",["you left the folder","did you leave the folder","left you the folder","you did leave the folder"],"سؤالٌ مضمَّنٌ ⇐ ترتيبُ الخبرِ بلا did."),
S("order","She has already paid, ___ ?",["hasn't she","didn't she","doesn't she","isn't she"],"الذيلُ بالمساعدِ نفسِه منفيًّا: hasn't she."),
S("order","Hardly ___ the room when the bell rang.",["had he entered","he had entered","did he entered","he did entered"],"‏hardly في الصدرِ تقلب الترتيب بالماضي التامّ."),
S("modal","___ the samples be kept cold?",["Should","Does","Has","Are should"],"ناقصٌ في سؤالٍ مجهول: Should + فاعلٌ + be + تصريفٌ ثالث."),
S("modal","You ___ not have paid twice; the first receipt was valid.",["should","must","can","would"],"لومٌ على فعلٍ ماضٍ ⇐ should not have + تصريفٌ ثالث."),
S("pass","___ the announcement made before or after the meeting?",["Was","Did","Has","Were"],"‏the announcement مفرَدٌ ومجهولٌ ماضٍ ⇐ Was + تصريفٌ ثالث."),
S("pass","The road ___ while we were away.",["was being widened","had been widening","will be widened","has been widening"],"مجهولٌ مستمرٌّ في الماضي: was being + تصريفٌ ثالث."),
S("rel","The village ___ we stopped had no fuel station.",["where","which","that","whose"],"ظرفُ مكانٍ بعد اسمِ مكانٍ وجملةٌ تامّةٌ بعده ⇐ where."),
S("rel","The clerk ___ we spoke to was helpful.",["whom","which","whose","where"],"مفعولٌ عاقلٌ بعد حرفِ جرٍّ متأخّر ⇐ whom."),
S("pron","Each of the candidates must bring ___ own documents.",["his or her","his and their","him or her","her and their"],"‏each of يُعامَل معاملةَ المفرَد، والصيغةُ القياسيّةُ his or her."),
S("count","How ___ progress has the team made?",["much","many","few","a few"],"‏progress غيرُ معدودٍ ⇐ how much."),
S("count","There wasn't ___ space for the extra chairs.",["enough","too","many","a few"],"‏space غيرُ معدودٍ، وenough قبل الاسم."),
S("comp","This route is ___ the old one, though both take an hour.",["as long as","more long as","so long as","as longer as"],"التساوي: as + صفةٌ + as."),
S("vform","They postponed ___ the decision until Sunday.",["making","to make","make","made"],"‏postpone يتبعه v-ing."),
S("sva","___ the rest of the forms been collected?",["Have","Has","Did","Was"],"‏the rest of + جمعٍ يأخذ جمعًا ⇐ Have been."),
S("sva","Neither of the two answers ___ acceptable.",["is","are","were","have"],"‏neither of يُعامَل معاملةَ المفرَدِ في الاستعمالِ القياسيّ."),
S("advb","The handle was not firm ___ to take the weight.",["enough","too","so","very"],"‏enough بعد الصفةِ: firm enough."),
S("punct","Which sentence is written correctly?",["In March, Dr. Salem visited the new lab.","in march, dr. salem visited the new lab.","In march, Dr. Salem Visited the new lab.","in March, dr Salem visited the new lab."],"أوّلُ الجملةِ واسمُ الشهرِ واللقبُ والاسمُ بحرفٍ كبير.")
);

/* ═══ دفعةٌ خامسةٌ — ٢٢ ديسمبرَ ٢٠٢٦ ═══════════════════════════════
   قِيس المحجوزُ من صفوفِ الخادمِ هذا اليوم: فهدٌ بندان طازجان من مئةٍ
   واثنَي عشرَ وثلاثُ قطعٍ لم تُمَسّ — أي **لا ورقةَ قياسٍ واحدة**،
   واختبارُه بعد تسعةَ عشرَ يومًا؛ وحسنٌ ستّةٌ وأربعون بندًا وخمسُ قطعٍ
   أي ورقتان، واختبارُه بعد أربعةٍ وثلاثين.

   فزِيدت اثنتان وسبعون: أربعةٌ لكلِّ بابٍ من الثمانيةَ عشرَ، فتكفي
   فهدًا ثلاثَ أوراقٍ (أسبوعيّةً حتّى موعدِه) وحسنًا خمسًا. والتوزيعُ
   بالتساوي لا بما وقع، لأنّ cleanMix يسحب من الأبوابِ بالسويّة:
   فبابٌ ينفد يُضيِّق الورقةَ كلَّها وإن بقي في غيرِه فضل. */
C.push(
/* ═══ المضارع ═══ */
S("pres","Water ___ at one hundred degrees at sea level.",["boils","is boiling","has boiled","boil"],"حقيقةٌ ثابتةٌ ⇐ المضارعُ البسيط، ومع water نضيف s."),
S("pres","Listen — somebody ___ at the back door.",["is knocking","will knock","has knocked","had knocked"],"‏Listen تُحيل إلى ما يجري الآن ⇐ المضارعُ المستمرّ."),
S("pres","She ___ for the keys since breakfast.",["has been looking","will be looking","had been looking","would be looking"],"مدّةٌ متّصلةٌ بدأت في الماضي ولم تنتهِ ⇐ الحاضرُ التامُّ المستمرّ."),
S("pres","I don't think she ___ what the letter means.",["understands","is understanding","has understanding","understand"],"‏understand فعلُ حالةٍ لا يأتي مستمرًّا، والفاعلُ she ⇐ understands."),
/* ═══ الماضي ═══ */
S("past","While I ___ the form, the clerk called my name.",["was filling in","did fill in","had filled in","have filled in"],"فعلٌ ممتدٌّ قطعَه حدثٌ قصيرٌ ⇐ الماضي المستمرّ مع while."),
S("past","They ___ the gate by the time we arrived.",["had locked","will lock","have locked","were locking"],"‏by the time + ماضٍ تُلزِم سابقًا عليه ⇐ الماضي التامّ."),
S("past","She ___ to Abha last winter and liked it.",["went","has gone","had gone","going"],"زمنٌ ماضٍ محدَّدٌ منتهٍ (last winter) ⇐ الماضي البسيط."),
S("past","He ___ his wallet, so he could not pay.",["had lost","has lost","will lose","was losing"],"الضياعُ سبقَ العجزَ عن الدفعِ وكلاهما ماضٍ ⇐ الماضي التامّ."),
/* ═══ for / since / used to ═══ */
S("since","We have waited here ___ half an hour.",["for","since","from","along"],"‏for + مدّةٌ (half an hour)."),
S("since","Nothing has changed ___ the new road opened.",["since","for","ago","yet"],"‏since + نقطةُ بدايةٍ (حدثٌ ماضٍ)."),
S("since","There ___ a well in that square, but it was filled in.",["used to be","used to being","is used to be","was used to be"],"حالٌ ماضيةٌ انقطعت ⇐ used to + مصدرٌ مجرَّد."),
S("since","He is not ___ the cold here yet.",["used to","used for","use to","using to"],"الاعتيادُ على شيءٍ: be used to + اسمٍ أو v-ing."),
/* ═══ أدوات الربط الزمنيّة ═══ */
S("time","___ the paint had dried, we moved the shelves back.",["Once","During","Despite","Although"],"‏Once بمعنى «متى ما» تربط جملتَين، وDuring تدخل على اسمٍ لا جملة."),
S("time","Wait here ___ I come back.",["until","since","by","during"],"‏until بمعنى «حتّى» لنهايةِ انتظارٍ مستمرّ."),
S("time","___ we were waiting, the sky cleared.",["While","During","Meanwhile","Although"],"‏While + جملةٌ كاملة، وDuring + اسم، وMeanwhile لا تربط."),
S("time","He had hardly sat down ___ the phone rang.",["when","than","that","while"],"‏hardly … when قرينتان لا تُفارِق إحداهما الأخرى."),
/* ═══ الشرط ═══ */
S("cond","If you ___ the switch, the fan stops.",["press","will press","pressed","would press"],"نتيجةٌ دائمةٌ (النوعُ الصفريّ): if + مضارعٌ بسيطٌ في الطرفَين."),
S("cond","We would have caught the bus if we ___ earlier.",["had left","will leave","would leave","have left"],"النوعُ الثالث: if + had + تصريفٌ ثالث."),
S("cond","Unless the rain ___, the match will be cancelled.",["stops","will stop","stopped","would stop"],"‏unless بمعنى if not: مضارعٌ بسيطٌ بعدها ولا will."),
S("cond","If I had more time, I ___ the whole chapter again.",["would read","will read","would have read","had read"],"النوعُ الثاني: if + ماضٍ بسيط، والجوابُ would + مصدر."),
/* ═══ الجمل الوصفيّة ═══ */
S("rel","The man ___ car was towed is at the desk.",["whose","who","which","whom"],"ملكيّةٌ ⇐ whose + اسمٌ بعدها مباشرةً بلا أداةِ تعريف."),
S("rel","Is this the key ___ you were looking for?",["that","what","who","whose"],"‏that للمفعولِ غيرِ العاقل، وwhat لا تُستعمَل جملةً وصفيّة."),
S("rel","The hall ___ the exam is held has no windows.",["where","which","that","whose"],"ظرفُ مكانٍ وبعده جملةٌ تامّةٌ ⇐ where."),
S("rel","My cousin, ___ works in Jubail, called yesterday.",["who","which","whom","whose"],"فاعلٌ عاقلٌ في جملةٍ غيرِ مُعرِّفةٍ بين فاصلتين ⇐ who."),
/* ═══ الضمائر ═══ */
S("pron","Neither of the brothers brought ___ passport.",["his","their","its","theirs"],"‏neither of يُعامَل معاملةَ المفرَد ⇐ his."),
S("pron","The committee published ___ report in March.",["its","their","it's","its'"],"الهيئةُ وحدةٌ واحدةٌ هنا ⇐ its، وit's اختصارُ it is."),
S("pron","We fixed the leak ___.",["ourselves","ourself","us","our"],"توكيدُ الفاعلِ جمعًا ⇐ ourselves."),
S("pron","Everyone must sign ___ name at the top.",["his or her","his and their","they are his","him or her"],"‏everyone مفرَدٌ في الاستعمالِ القياسيّ ⇐ his or her."),
/* ═══ المعدود وغير المعدود ═══ */
S("count","There is ___ sugar left in the jar.",["little","few","a few","many"],"‏sugar غيرُ معدودٍ ⇐ little، وfew للمعدود."),
S("count","How ___ luggage are you taking?",["much","many","few","a few"],"‏luggage غيرُ معدودٍ ⇐ how much."),
S("count","We bought ___ bread for the trip.",["some","a","few","many"],"غيرُ المعدودِ لا يقبل a ولا العددَ ⇐ some."),
S("count","There weren't ___ chairs for the guests.",["enough","much","a little","less"],"‏chairs معدودٌ، وenough تصلح للنفيِ قبل الاسم."),
/* ═══ المقارنة والتفضيل ═══ */
S("comp","This road is ___ than the coastal one.",["narrower","more narrow","narrowest","as narrow"],"صفةٌ من مقطعَين تنتهي بـy/ow تأخذ er."),
S("comp","Of the three routes, this is ___.",["the shortest","more short","the shorter","most short"],"ثلاثةٌ فأكثرُ ⇐ التفضيلُ بـthe + est."),
S("comp","The second test was ___ difficult as the first.",["as","so","more","than"],"التساوي: as + صفةٌ + as في المُثبَت."),
S("comp","The more you practise, ___ you become.",["the faster","much faster","the fastest","more fast"],"التلازمُ: the + مقارنةٌ … the + مقارنة."),
/* ═══ الفعل + to / ing ═══ */
S("vform","They agreed ___ the deadline.",["to extend","on extending","for extending","to extending"],"‏agree يتبعه المصدرُ بـto."),
S("vform","I don't mind ___ early.",["starting","to start","start","started"],"‏mind يتبعه v-ing."),
S("vform","He made us ___ the whole form again.",["fill","to fill","filling","filled"],"‏make + مفعولٌ + مصدرٌ مجرَّدٌ بلا to."),
S("vform","We look forward to ___ from you.",["hearing","hear","be heard","heard"],"‏to في look forward to حرفُ جرٍّ ⇐ v-ing."),
/* ═══ الأفعال الناقصة ═══ */
S("modal","He ___ be at home; his car is outside.",["must","should","can","would"],"استنتاجٌ شبهُ يقينٍ من قرينةٍ ⇐ must."),
S("modal","We ___ to submit the form before Thursday.",["have","must","should","can"],"‏to بعد الفراغِ تُلزِم have to، والنواقصُ لا تقبلها."),
S("modal","You ___ not smoke in the laboratory.",["must","have","need to","are"],"نهيٌ قاطعٌ ⇐ must not + مصدرٌ مجرَّد."),
S("modal","She ___ have missed the train; she left very early.",["can't","mustn't","shouldn't","needn't"],"نفيُ الاستنتاجِ عن الماضي ⇐ can't have + تصريفٌ ثالث."),
/* ═══ حروف الجرّ والأدوات ═══ */
S("prep","We arrived ___ the airport two hours early.",["at","to","in","on"],"‏arrive at لموضعٍ بعينِه، وarrive in للمدينةِ أو البلد."),
S("prep","The meeting was postponed ___ Monday.",["until","since","from","by"],"‏until لنهايةِ التأجيل، وsince للبدايةِ في الماضي."),
S("prep","He is ___ engineer at the plant.",["an","a","one","the"],"نكرةٌ تبدأ بصوتِ حركةٍ ⇐ an."),
S("prep","Put the receipt ___ the file, not on it.",["in","at","on","over"],"داخلَ الشيءِ ⇐ in، والمقابلةُ في الجملةِ تفسّرها."),
/* ═══ المبنيّ للمجهول ═══ */
S("pass","The gates ___ at nine every evening.",["are closed","close it","are closing","has closed"],"عادةٌ متكرّرةٌ في المجهول: are + تصريفٌ ثالث."),
S("pass","Our car ___ when we got back.",["had been moved","had been moving","will be moved","has been moving"],"مجهولٌ سابقٌ على حدثٍ ماضٍ: had been + تصريفٌ ثالث."),
S("pass","The results will ___ next week.",["be published","have published","be publishing","been published"],"بعد will: be + تصريفٌ ثالث."),
S("pass","This dish ___ with rice.",["is usually served","usually has served","is usually serving","was usually serving"],"الطبقُ يُقدَّم ولا يُقدِّم ⇐ مجهولٌ في المضارع."),
/* ═══ الحرف الكبير وعلامات الترقيم ═══ */
S("punct","Which sentence is written correctly?",["We visited Riyadh, Jeddah, and Abha.","we visited riyadh, jeddah, and abha.","We visited Riyadh Jeddah and Abha.","We Visited Riyadh, Jeddah, And Abha."],"أسماءُ المدنِ بحرفٍ كبير، وفواصلُ العدِّ بينها."),
S("punct","Which sentence is written correctly?",["\u201cWhere is the key?\u201d she asked.","\u201cwhere is the key?\u201d She asked.","\u201cWhere is the key\u201d? she asked.","\u201cWhere is the key?\u201d, she asked."],"علامةُ الاستفهامِ داخلَ القوسَين، ولا فاصلةَ بعدها."),
S("punct","Which sentence is written correctly?",["My brother, who lives in Dammam, is a nurse.","My brother who lives in Dammam, is a nurse.","My brother, who lives in Dammam is a nurse.","My brother who, lives in Dammam, is a nurse."],"الجملةُ غيرُ المُعرِّفةِ بين فاصلتَين: تُفتَح وتُغلَق."),
S("punct","Which sentence is written correctly?",["It rained all day; we stayed indoors.","It rained all day, we stayed indoors.","It rained all day: we stayed indoors?","It rained all day we stayed indoors."],"جملتان تامّتان بلا رابطٍ ⇐ فاصلةٌ منقوطة، والفاصلةُ وحدَها وصلٌ خاطئ."),
/* ═══ ترتيب الكلمات وتحديد الخطأ ═══ */
S("order","Which question is correctly formed?",["How long have they been waiting?","How long they have been waiting?","How long has they been waiting?","How long have been they waiting?"],"أداةٌ + مساعدٌ + فاعلٌ + been + v-ing."),
S("order","Could you tell me ___ ?",["when the office opens","when does the office open","when opens the office","when the office does open"],"سؤالٌ مضمَّنٌ ⇐ ترتيبُ الخبرِ بلا مساعدٍ مقدَّم."),
S("order","Never before ___ such a long queue at the gate.",["had we seen","we had seen","did we saw","we did saw"],"‏Never before في الصدرِ تقلب الترتيب: مساعدٌ + فاعلٌ + تصريفٌ ثالث."),
S("order","Which sentence is correct?",["He speaks English very well.","He speaks very well English.","He speaks English well very.","Very well he speaks English."],"الترتيبُ: فعلٌ + مفعولٌ + كيف، ولا يُفصَل المفعولُ عن فعلِه."),
/* ═══ الكلام المنقول ═══ */
S("rep","He said that he ___ the report the day before.",["had finished","has finished","is finishing","will finish"],"النقلُ يُرجِع الزمنَ خطوةً: الماضي التامُّ مع the day before."),
S("rep","She asked me where I ___.",["lived","do I live","did I live","living"],"السؤالُ المنقولُ خبرٌ: فاعلٌ + فعلٌ بلا قلبٍ ولا do."),
S("rep","They told us ___ in the corridor.",["not to wait","to not wait","that don't wait","for not waiting"],"الأمرُ المنقولُ منفيًّا: not + to + مصدر."),
S("rep","\u201cI will call tomorrow,\u201d he said. He said he ___ the next day.",["would call","will call","would called","is calling"],"‏will تصير would، وtomorrow تصير the next day."),
/* ═══ تطابق الفعل مع الفاعل ═══ */
S("sva","The list of items ___ on the desk.",["is","are","were","have"],"الفاعلُ list مفرَدٌ، وof items نعتٌ لا يغيّر التطابق."),
S("sva","Ten kilometres ___ a long walk.",["is","are","were","have been"],"المقدارُ يُعامَل معاملةَ الوحدةِ الواحدة ⇐ is."),
S("sva","Each of the rooms ___ a window.",["has","have","are having","had been"],"‏each of + جمعٍ يأخذ فعلًا مفرَدًا."),
S("sva","Both of the engines ___ serviced last week.",["were","was","has been","is"],"‏both of جمعٌ، والزمنُ ماضٍ مجهولٌ ⇐ were + تصريفٌ ثالث."),
/* ═══ الصفات والأحوال ═══ */
S("advb","He drove ___ on the wet road.",["carefully","careful","more careful","carefuller"],"وصفُ الفعلِ ⇐ حالٌ بـly."),
S("advb","The soup tastes ___.",["salty","saltily","more saltily","salt"],"أفعالُ الحواسِّ تأخذ صفةً لا حالًا."),
S("advb","She speaks Arabic ___ than her brother.",["better","gooder","more good","best"],"مقارنةُ well شاذّةٌ: better."),
S("advb","The exam was ___ easier than we expected.",["far","very","much more easier","so"],"‏far تُقوّي المقارنةَ، وvery لا تدخل عليها.")
);

window.STEP_CLEAN = C;
})();
