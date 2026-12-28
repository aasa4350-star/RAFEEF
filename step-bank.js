/* ══════════════════════════════════════════════════════════════════
   step-bank.js — بنك قواعد STEP (٣٠٠ سؤال، ١٥ موضوعًا)
   ══════════════════════════════════════════════════════════════════
   المصدر: كتيّب «Most Frequently Repeated Grammar Rules in STEP 2026»
   (منصّة عايد الأكاديمية) — ٩٦ صفحة، ١٥ موضوعًا، ٣٠٠ سؤال.

   لِمَ لم نأخذه كما هو؟ لأنّنا قِسناه أوّلًا فوجدنا ثلاثة عيوب في
   «تصميم» الأسئلة لا في مضمونها:

   ١) موضع الإجابة الصحيحة مُنحاز انحيازًا شديدًا:
        B = ١٦٥/٣٠٠ (٥٥٪) · A = ٧١ · C = ٦٢ · D = ٢ فقط (٠٫٧٪)
      وفي أقسامٍ بعينها: for/since ‏B في ١٨ من ٢٠، والمبني للمجهول
      ‏١٧ من ٢٠، واكتشاف الخطأ ‏٩ من ١٠. أي أنّ الطالب لو ظلّل B
      في الثلاثمئة كلّها بلا قراءةٍ لأخذ ٥٥٪ — فيتعلّم عادةً غالطة
      يدخل بها الاختبار الحقيقيّ.
      العلاج: نكتب الإجابة الصحيحة في الموضع الأوّل دائمًا (idx=0)،
      وتتكفّل shuffleQ في practice.html بخلط الخيارات عند العرض،
      فتصير الاحتمالات ٢٥٪ لكلّ موضع. وكتابتها أوّلًا دائمًا يمنع
      أن ننقل إليها انحيازًا من عندنا.

   ٢) ٣٥ سؤالًا (١٢٪) مشوّشاتها كلماتٌ غير موجودة في الإنجليزيّة:
      hourses · minuteses · dropses · factses · pauseses ·
      suggestionses · consistenter · realisticer · badder ·
      usefullest · repeatest · slowlier · «is try» · «have revise» ·
      «had checked tomorrow». تُشطب من أوّل نظرة فيصير السؤال
      خيارين. العلاج: استبدلناها بمشوّشاتٍ صحيحة الصياغة خاطئة
      المعنى — وهي الّتي تُقاس بها القاعدة فعلًا.

   ٣) ٥٥ سؤالًا من ٢٩٨ فيها إعلانٌ للبائع (VIP، تليجرام، المنصّة،
      «سجّل اليوم»). نُزعت كلّها وأُبدلت بسياقٍ دراسيٍّ محايد.

   وأربعةُ أسئلةٍ صحّحنا حكمها لأنّ فيها جوابين مقبولين أو تناقضًا:
     • الضمائر ٣ تقبل they/their مع everyone، والضمائر ١٨ ترفضها مع
       one of the teachers — فوحّدنا الحكم ونصصنا عليه في الشرح.
     • «Students ___ not leave the room» كان may، وshould صحيحةٌ
       أيضًا — فعدّلنا السياق ليصير الجواب واحدًا.
     • «He chose the ___ route» كان shortest، وshorter صحيحةٌ نحويًّا
       — فنصصنا في المتن على عدد الطرق.
     • «___ he opened the booklet, he checked the page number» كان
       Before والمعنى مقلوب — فأُعيدت صياغته.

   الشكل: [ متن السؤال , [خيارات — الصحيح أوّلًا] , 0 , شرح عربيّ ]
   ووسم <b>Grammar — الموضوع:</b> في أوّل المتن هو ما تقرؤه
   skillOf لتسمية المهارة في التقرير، و/Grammar/ في REMTOPICS
   يظلّ مطابِقًا فلا ينكسر القسم العلاجيّ.
   ══════════════════════════════════════════════════════════════════ */
(function(){
var T = {
  pres:"Present Tenses", past:"Past Tenses", since:"For / Since / Used to",
  time:"Time Connectors", cond:"If Conditions", rel:"Relative Clauses",
  pron:"Pronouns", count:"Countable / Uncountable", comp:"Comparative / Superlative",
  vform:"Verb + to / ing / base", modal:"Modal Auxiliaries",
  prep:"Prepositions / Articles", pass:"Passive Voice",
  punct:"Capitalization / Punctuation", order:"Word Order / Error ID",
  rep:"Reported Speech",
  /* زِيدتا في ٢٦ نوفمبرَ ٢٠٢٦: كلتاهما بندٌ مستقلٌّ في قائمةِ التراكيبِ
     بكُتيِّبِ قياسٍ الرسميِّ (ص ١٨): «subject/verb agreement» و«correct
     use of adjectives, adverbs…»، ولم تكن لهما قاعدةٌ عندنا — وكان
     التطابقُ مبثوثًا في «اكتشافِ الخطأ» والصفةُ والظرفُ عَرَضًا. */
  sva:"Subject-Verb Agreement", advb:"Adjectives and Adverbs"
};
function S(t, stem, opts, expl){ return ["<b>Grammar — "+T[t]+":</b> "+stem, opts, 0, expl]; }

var B = [];

/* ═══ ١) أزمنة المضارع — Present Tenses ═══ */
B.push(
S("pres","Right now, the research team ___ the final report.",["is reviewing","will review","has reviewed","was reviewed"],"‏right now تدلّ على حدثٍ جارٍ الآن ⇐ المضارع المستمرّ: is + v-ing."),
S("pres","Sara usually ___ her vocabulary notebook before breakfast.",["checks","is checking","has checked","check"],"‏usually عادةٌ متكرّرة ⇐ المضارع البسيط، ومع she نضيف s."),
S("pres","Look! That child ___ to copy the sentence from the board.",["is trying","will try","had tried","has tried"],"‏!Look تُنبِّه إلى شيءٍ يحدث أمامك الآن ⇐ المضارع المستمرّ."),
S("pres","We ___ in Riyadh this month while our house is being painted.",["are staying","will stay","had stayed","have stayed"],"‏this month ترتيبٌ مؤقّت لا عادة ⇐ المضارع المستمرّ."),
S("pres","I can't lend you the book because I ___ it yet.",["haven't finished","didn't finish","am not finishing","don't finish"],"‏yet مع أثرٍ باقٍ في الحاضر ⇐ الحاضر التامّ: have/has + p.p."),
S("pres","The phone ___ constantly today, and I cannot focus.",["has been ringing","will be ringing","had been ringing","has been rung"],"‏today مدّةٌ لم تنتهِ + تكرار مستمرّ ⇐ الحاضر التامّ المستمرّ."),
S("pres","He ___ English since he joined the class.",["has been studying","will be studying","had been studying","has been studied"],"‏since تُحدِّد بداية فعلٍ ما زال مستمرًّا ⇐ has been + v-ing."),
S("pres","This is the third mock test I ___ this week.",["have taken","will take","had taken","am taking"],"‏this week أسبوعٌ لم ينتهِ ⇐ الحاضر التامّ."),
S("pres","Why ___ at me like that? Did I say something strange?",["are you looking","do you look","have you looked","you are looking"],"سؤالٌ عن فعلٍ يجري الآن ⇐ are + you + v-ing."),
S("pres","The train to Dammam ___ at 6:15 every morning.",["leaves","is leaving","left","has left"],"جدولٌ ثابتٌ متكرّر ⇐ المضارع البسيط."),
S("pres","We ___ for over two hours, so let us take a short break.",["have been practicing","will be practicing","had been practicing","have been practiced"],"مدّةٌ متّصلة بالحاضر ‏(for two hours)‏ ⇐ الحاضر التامّ المستمرّ."),
S("pres","The soup smells great. ___ your mother ___ dinner?",["Is / cooking","Does / cook","Has / cooked","Did / cook"],"رائحةٌ تُشمّ الآن ⇐ حدثٌ جارٍ: Is she cooking؟"),
S("pres","I ___ this method; it really helps with grammar questions.",["like","am liking","was liking","liking"],"‏like فعلُ حالةٍ لا يُستخدَم في الأزمنة المستمرّة ⇐ المضارع البسيط."),
S("pres","Be quiet! The lecturer ___ an important point about clauses.",["is explaining","will explain","had explained","has explained"],"‏!Be quiet تدلّ على حدثٍ يجري في هذه اللحظة ⇐ المضارع المستمرّ."),
S("pres","Many students ___ that punctuation is easy, but it often causes mistakes.",["think","are thinking","thought","has thought"],"حقيقةٌ عامّةٌ متكرّرة ⇐ المضارع البسيط؛ و‏think فعلُ رأيٍ لا يُستمرّ هنا."),
S("pres","My brother ___ in Jeddah since 2014.",["has lived","will live","is living","was living"],"‏since + نقطةُ بداية ⇐ الحاضر التامّ: has lived."),
S("pres","She ___ hard since January, and her results show it.",["has been trying","will be trying","had been trying","will have tried"],"‏since يوجِب زمنًا تامًّا؛ والاستمرار يُبرَز بـ has been + v-ing."),
S("pres","Water ___ at 100°C under normal conditions.",["boils","is boiling","has boiled","boiled"],"حقيقةٌ علميّةٌ ثابتة ⇐ المضارع البسيط."),
S("pres","Look — we ___ the same unit again because the exam is close.",["are revising","will revise","had revised","have revised"],"‏— Look تُشير إلى ما يجري الآن ⇐ المضارع المستمرّ."),
S("pres","How long ___ you ___ for the test?",["have / been preparing","have / been prepared","are / being prepared","will / be preparing"],"‏?How long عن مدّةٍ ما زالت جارية ⇐ have you been + v-ing.")
);

/* ═══ ٢) أزمنة الماضي — Past Tenses ═══ */
B.push(
S("past","When I arrived, the class ___ already ___.",["had / started","has / started","was / started","started / —"],"حدثٌ سبق حدثًا ماضيًا آخر ⇐ الماضي التامّ: had + p.p."),
S("past","She ___ notes while the teacher was explaining relative clauses.",["was taking","will take","had taken","has taken"],"فعلان جاريان في الماضي معًا ⇐ الماضي المستمرّ في الاثنين."),
S("past","We ___ the answer only after we had read the last sentence carefully.",["understood","understand","had understood","are understanding"],"الحدث المتأخّر يُصاغ ماضيًا بسيطًا، والأسبق had + p.p. وقد ورد في المتن."),
S("past","They ___ for an hour before the bus finally came.",["had been waiting","will be waiting","had been waited","have been waiting"],"مدّةٌ متّصلة انتهت قبل حدثٍ ماضٍ ⇐ الماضي التامّ المستمرّ."),
S("past","I ___ my old notebook yesterday and found useful rules inside.",["opened","open","have opened","am opening"],"‏yesterday وقتٌ ماضٍ منتهٍ ⇐ الماضي البسيط."),
S("past","While Ali ___ to the center, he saw an advertisement for the course.",["was walking","will walk","has walked","had walked"],"‏While + فعلٌ طويلٌ جارٍ قطعه حدثٌ قصير ⇐ الماضي المستمرّ."),
S("past","By the time he applied, he ___ the exam twice.",["had taken","will take","has taken","was taking"],"‏By the time + ماضٍ ⇐ ما قبله بالماضي التامّ."),
S("past","The students were tired because they ___ all night.",["had been studying","will be studying","have been studying","are being studied"],"سببٌ استمرّ مدّةً وانتهى قبل حالةٍ ماضية ⇐ had been + v-ing."),
S("past","I ___ to call you, but my phone battery died.",["was going","will go","have gone","am going"],"نيّةٌ في الماضي لم تتمّ ⇐ was going to."),
S("past","When the lights went out, we ___ a full mock test.",["were doing","will do","have done","had done"],"حدثٌ قصير قطع فعلًا جاريًا ⇐ الماضي المستمرّ للفعل الجاري."),
S("past","She ___ the answer immediately because she had reviewed the rule earlier.",["knew","knows","has known","was knowing"],"ماضٍ بسيط؛ و‏know فعلُ حالةٍ لا يأتي مستمرًّا."),
S("past","He ___ very nervous during his first speaking practice, but he became confident later.",["felt","feels","had felt","is feeling"],"حالةٌ في وقتٍ ماضٍ محدّد ⇐ الماضي البسيط."),
S("past","The coach ___ us a strategy after he had marked the errors.",["gave","gives","was giving","has given"],"الحدث اللاحق ماضٍ بسيط، والأسبق had + p.p."),
S("past","At 8 p.m. yesterday, I ___ the last five questions.",["was checking","will check","have checked","had checked"],"لحظةٌ محدّدة في الماضي والفعل جارٍ فيها ⇐ الماضي المستمرّ."),
S("past","They ___ each other for years before they became business partners.",["had known","will know","are knowing","have known"],"مدّةٌ سبقت حدثًا ماضيًا ⇐ الماضي التامّ (و‏know لا يأتي مستمرًّا)."),
S("past","I didn't recognize her at first because she ___ her glasses.",["wasn't wearing","didn't wear","hasn't worn","hadn't wear"],"وصفُ حالٍ مرافقةٍ للحظةِ الماضي ⇐ الماضي المستمرّ."),
S("past","We ___ to leave when the rain suddenly started.",["were about","have been about","are about","had about"],"‏be about to = على وشك؛ وفي الماضي: were about to."),
S("past","After the test ended, everyone ___ their answers anxiously.",["discussed","discusses","was discussed","is discussing"],"‏After + ماضٍ ⇐ الجواب ماضٍ بسيط ومعلوم لا مجهول."),
S("past","The printer didn't work because someone ___ it in.",["hadn't plugged","didn't plug","hasn't plugged","wasn't plugging"],"سببٌ أسبق من عطلٍ ماضٍ ⇐ الماضي التامّ المنفيّ."),
S("past","He ___ grammar for years before he finally took the test.",["had been studying","will be studying","is being studied","has been studying"],"مدّةٌ متّصلة انتهت قبل حدثٍ ماضٍ ⇐ had been + v-ing.")
);

/* ═══ ٣) for / since / used to ═══ */
B.push(
S("since","I have studied with this teacher ___ March.",["since","for","from","during"],"‏since + نقطةُ بداية (شهر، سنة، حدث). و‏for للمدّة."),
S("since","We have been in the hall ___ nearly two hours.",["for","since","at","from"],"‏for + مدّةٌ زمنيّة (ساعتان)."),
S("since","She ___ drink coffee, but now she has it every morning.",["didn't use to","is used to","was used to","gets used to"],"‏but now تدلّ على نفي العادة سابقًا ⇐ didn't use to."),
S("since","I am getting used to ___ long reading passages.",["solving","solve","to solve","solved"],"‏get used to + اسم أو v-ing."),
S("since","He is used to ___ early for revision classes.",["waking","wake","to wake","woke"],"‏be used to + اسم أو v-ing."),
S("since","They have lived here ___ 2019.",["since","for","during","by"],"‏since + سنةٌ محدّدة."),
S("since","My father used to ___ me grammar quizzes on weekends.",["give","giving","gave","to give"],"‏used to + المصدر المجرّد."),
S("since","It took me weeks to get used to ___ under time pressure.",["working","work","to work","worked"],"التعوُّدُ على فعلٍ: get used to + v-ing."),
S("since","We have known each other ___ a very long time.",["for","since","by","until"],"‏for + مدّة (a long time)."),
S("since","Nora did not use to ___ online courses, but now she prefers them.",["like","liked","liking","to like"],"‏did not use to + المصدر المجرّد."),
S("since","Are you used to ___ English instructions all day?",["reading","read","to read","reads"],"التعوُّدُ حالةً مستقرّةً: be used to + v-ing."),
S("since","The center has offered support ___ many years.",["for","since","from","during"],"‏many years مدّة ⇐ for."),
S("since","I have wanted to improve my English ___ I saw my first score report.",["since","for","during","while"],"‏since قد تكون حرفَ جرٍّ أو رابطًا لجملةٍ تُحدِّد نقطةَ البداية."),
S("since","He used to ___ careless with articles, but now he checks every sentence.",["be","being","was","to be"],"‏used to + المصدر المجرّد: used to be."),
S("since","You will soon get used to ___ these grammar patterns.",["seeing","see","to see","saw"],"التعوُّدُ على فعلٍ: get used to + v-ing."),
S("since","I wasn't used to ___ so many difficult distractors in one test.",["facing","face","to face","faced"],"‏be used to + v-ing، والنفي لا يغيّر القاعدة."),
S("since","She has worked as a tutor ___ last summer.",["since","for","during","until"],"‏last summer نقطةُ بداية ⇐ since."),
S("since","We used to ___ paper dictionaries before apps became common.",["use","using","used","to use"],"‏used to + المصدر المجرّد."),
S("since","The students have practiced sentence order ___ weeks.",["for","since","during","from"],"‏weeks مدّةٌ غير محدّدةِ البداية ⇐ for."),
S("since","By the second mock, I was used to ___ the timer next to me.",["having","have","to have","had"],"التعوُّدُ حالةً مستقرّةً: be used to + v-ing.")
);
/* ═══ ٤) روابط الزمن — Time Connectors ═══ */
B.push(
S("time","___ I was revising, my friend sent me a screenshot of a question.",["While","After","Until","Because"],"‏While + فعلٌ طويلٌ جارٍ في الماضي يقطعه حدثٌ قصير."),
S("time","Call me ___ you finish the mock test.",["when","while","until","during"],"‏when + حدثٌ يتمّ ثمّ يترتّب عليه غيره."),
S("time","We had to wait ___ the examiner arrived.",["until","after","since","while"],"‏until = إلى أن؛ الانتظار يمتدّ إلى لحظةِ الوصول."),
S("time","___ he opened the book, he wrote his name on the cover.",["Before","While","Since","Until"],"الكتابةُ على الغلاف سبقت الفتح ⇐ Before."),
S("time","The students started writing ___ the bell rang, without wasting a second.",["as soon as","at the time","as long as","in spite of"],"‏as soon as = فورَ أن؛ و«بلا إهدار ثانية» تُثبِتها."),
S("time","___ I see the word \"unless\", I read the sentence twice.",["Whenever","Until","Before","Since"],"‏Whenever = كلّما؛ عادةٌ متكرّرة كلّما تحقّق الشرط."),
S("time","He was taking notes ___ the teacher was speaking.",["while","after","until","before"],"فعلان جاريان في الوقت نفسه ⇐ while."),
S("time","Finish question 20 ___ you move to the next section.",["before","while","after","since"],"ترتيبٌ لازم: إتمامُ السؤال يسبق الانتقال ⇐ before."),
S("time","___ she had submitted the form, she noticed a spelling error.",["After","Until","While","Because"],"‏had submitted ماضٍ تامّ ⇐ الرابط After."),
S("time","I will send you the file ___ I receive the final version.",["once","until","while","although"],"‏once = بمجرّد أن؛ ولا نضع will بعدها."),
S("time","___ they were discussing conditionals, the power suddenly failed.",["While","Until","After","Before"],"جملةٌ مستمرّةٌ قطعها حدثٌ مفاجئ ⇐ While."),
S("time","Do not leave the room ___ the supervisor tells you to.",["until","after","while","since"],"النهي يمتدّ إلى أن يأذن المراقب ⇐ until."),
S("time","___ the test began, several students were still nervous.",["Before","While","Until","Because"],"‏still nervous قبل البداية ⇐ Before."),
S("time","She smiled ___ she saw her improved score.",["when","until","before","since"],"ردُّ فعلٍ لحظةَ الرؤية ⇐ when."),
S("time","___ the class had ended, the teacher answered extra questions.",["After","While","Before","Until"],"‏had ended يستدعي رابطًا للّاحق ⇐ After."),
S("time","Keep practicing ___ your timing becomes natural.",["until","while","because","since"],"الاستمرار إلى أن يتحقّق الهدف ⇐ until."),
S("time","___ he was driving, he listened to an English podcast.",["While","Before","Since","Until"],"فعلٌ جارٍ يرافقه فعلٌ آخر ⇐ While."),
S("time","___ you have read all the options, choose the best answer.",["Once","While","Until","Although"],"‏Once + حاضرٌ تامّ = بعد أن تُتِمّ."),
S("time","I recognized the trap only ___ I reached the last sentence.",["when","until","before","although"],"‏only when = لم أُدرِكها إلّا لحظةَ وصولي."),
S("time","___ the students are waiting, the coach checks the attendance.",["While","After","Since","Until"],"حدثان متوازيان في الحاضر ⇐ While.")
);

/* ═══ ٥) الجمل الشرطية — If Conditions ═══ */
B.push(
S("cond","If you heat ice, it ___.",["melts","would melt","melted","has melted"],"الشرط الصفريّ (حقيقةٌ علميّة): If + مضارع بسيط، مضارع بسيط."),
S("cond","If I have enough time tonight, I ___ the passive voice again.",["will review","was reviewing","would review","had reviewed"],"الشرط الأوّل: If + مضارع بسيط، will + مصدر."),
S("cond","If he ___ harder, he would score above 90.",["studied","studies","had studied","will study"],"الشرط الثاني (فرضٌ مخالف للحاضر): If + ماضٍ بسيط، would + مصدر."),
S("cond","If they had left earlier, they ___ the first session.",["would have caught","will have caught","would be catching","had been caught"],"الشرط الثالث: If + had + p.p.، would have + p.p."),
S("cond","If I were you, I ___ the repeated question types first.",["would study","am studying","will study","had studied"],"‏If I were you نصيحةٌ فرضيّة ⇐ would + مصدر."),
S("cond","If she ___ the instructions carefully, she would not have made that mistake.",["had read","will read","was reading","has read"],"جوابٌ بصيغة would not have + p.p. ⇐ الشرط ماضٍ تامّ."),
S("cond","You will improve quickly if you ___ practicing every day.",["keep","kept","had kept","will keep"],"الشرط الأوّل: بعد if مضارعٌ بسيط ولو تأخّرت الجملة."),
S("cond","If the course had included live correction, it ___ even stronger.",["would have been","will have been","could have been","should have been"],"‏had included ⇐ الشرط الثالث: would have been."),
S("cond","If he ___ more patient, he could explain the rule better.",["were","will be","had been","is"],"فرضٌ مخالف للحاضر ⇐ were مع جميع الضمائر في الشرط الثاني."),
S("cond","If water did not exist, life ___ impossible.",["would be","has been","is being","will be"],"‏did not exist فرضٌ غير واقعيّ ⇐ would be."),
S("cond","If you mix red and blue, you ___ purple.",["get","would get","got","are getting"],"نتيجةٌ حتميّةٌ دائمة ⇐ الشرط الصفريّ بمضارعين بسيطين."),
S("cond","If I ___ about the mock earlier, I would have joined.",["had known","will know","was knowing","have known"],"‏would have joined ⇐ الشرط الثالث: had known."),
S("cond","If the students finish early, they ___ extra review time.",["will get","would get","were getting","had gotten"],"احتمالٌ واقعيّ في المستقبل ⇐ الشرط الأوّل."),
S("cond","If she were not so tired, she ___ the last ten questions now.",["would be solving","would have solved","will be solving","had been solving"],"‏now تُبرز الاستمرار ⇐ would be + v-ing."),
S("cond","If he had taken more notes, he ___ the difference between for and since now.",["would remember","remembered","will remember","would have remembered"],"شرطٌ مختلط: ماضٍ تامّ في الشرط ونتيجةٌ في الحاضر ⇐ would + مصدر."),
S("cond","If you ___ to sound more natural, read model sentences aloud.",["want","wanted","had wanted","would want"],"أمرٌ مبنيٌّ على شرطٍ واقعيّ ⇐ مضارعٌ بسيط بعد if."),
S("cond","If it ___ tomorrow, the event will be online.",["rains","rain","rained","had rained"],"لا نضع will بعد if؛ والمضارع البسيط يفيد المستقبل هنا."),
S("cond","If they had listened to the advice, they ___ in this situation now.",["would not be","would not have been","are not","will not be"],"‏now تربط نتيجةً حاضرةً بشرطٍ ماضٍ ⇐ would not be."),
S("cond","If I ___ enough money, I would enroll today.",["had","have","had had","will have"],"‏would enroll ⇐ الشرط الثاني: had."),
S("cond","If the answer choices look similar, you ___ compare the grammar around the blank.",["should","should have","would","had"],"نصيحةٌ للحاضر ⇐ should + مصدر.")
);

/* ═══ ٦) جمل الوصل — Relative Clauses ═══ */
B.push(
S("rel","The teacher ___ explained the rule became well known.",["who","which","where","whose"],"‏who للعاقل في موضع الفاعل."),
S("rel","This is the book ___ helped me most.",["that","who","where","when"],"‏that لغير العاقل (ويصحّ which)."),
S("rel","The student ___ score improved the fastest followed the plan exactly.",["whose","who","which","whom"],"‏whose للملكيّة: درجتُه هو."),
S("rel","The room ___ we took the mock was unusually quiet.",["where","which","whose","whom"],"‏where للمكان."),
S("rel","I remember the day ___ I first understood conditionals.",["when","where","which","whose"],"‏when للزمان."),
S("rel","The center offers support to learners ___ need extra practice.",["who","whose","where","which"],"‏who للعاقل فاعلًا."),
S("rel","This is the strategy ___ many top students rely on.",["that","who","where","when"],"‏that لغير العاقل مفعولًا، و‏on في آخر الجملة."),
S("rel","The writer, ___ articles are widely shared, also teaches grammar.",["whose","who","which","that"],"‏whose للملكيّة: مقالاتُه."),
S("rel","The city in ___ he studied was far from his hometown.",["which","who","whose","where"],"بعد حرف الجرّ نستخدم which لغير العاقل، لا where."),
S("rel","Anyone ___ wants the extra sheet should ask the teacher.",["who","which","where","whose"],"‏Anyone عاقل ⇐ who."),
S("rel","The sentence ___ you underlined is actually correct.",["that","who","whom","when"],"‏that لغير العاقل في موضع المفعول."),
S("rel","That is the reason ___ I slowed down in the last section.",["why","where","which","whose"],"‏why بعد reason."),
S("rel","The coach ___ we met after class gave smart advice.",["whom","which","where","whose"],"‏whom للعاقل في موضع المفعول."),
S("rel","This is the only question ___ confused almost everyone.",["that","whom","whose","where"],"بعد only وbest وsuperlative نستخدم that."),
S("rel","The boy ___ sister teaches English got full marks.",["whose","who","which","whom"],"‏whose للملكيّة: أختُه."),
S("rel","The month ___ registrations usually rise is August.",["when","where","which","whose"],"‏when للزمان (month)."),
S("rel","The desk on ___ the papers were placed was wet.",["which","where","who","whose"],"بعد حرف الجرّ on نستخدم which."),
S("rel","Students ___ rush often lose easy marks.",["who","which","whose","where"],"‏who للعاقل جمعًا كان أو مفردًا."),
S("rel","The explanation ___ she posted last night was very clear.",["that","whom","where","whose"],"‏that لغير العاقل مفعولًا."),
S("rel","The exam center, ___ was renovated recently, looks much better now.",["which","that","whose","where"],"جملةٌ وصفيّةٌ غير محدِّدة بين فاصلتين ⇐ which، ولا تصحّ that.")
);
/* ═══ ٧) الضمائر — Pronouns ═══
   ملاحظة: الكتيّب الأصل كان يقبل their مع everyone (سؤال ٣) ويرفضها
   مع one of the teachers (سؤال ١٨) — حكمان متناقضان لحالةٍ واحدة.
   وحّدنا الحكم: they/their للمفرد المجهول الجنس، وإذا كان الجنس
   معلومًا نصصنا عليه في المتن فلا يبقى للسؤال إلّا جوابٌ واحد. */
B.push(
S("pron","Neither Ahmed nor Khalid brought ___ ID card.",["his","their","our","its"],"‏Neither A nor B مفردٌ، والاسمان مذكّران ⇐ his."),
S("pron","The printer stopped working because ___ ink had run out.",["its","it's","their","his"],"‏its ضميرُ ملكيّةٍ لغير العاقل؛ و‏it's اختصارُ it is."),
S("pron","Everyone should check ___ answers before submitting.",["their","his","its","our"],"‏everyone مفردٌ شكلًا، وthey/their هي المعتمدة له عند جهلِ الجنس."),
S("pron","I told Sarah that the notebook was ___.",["hers","her","she","herself"],"بعد was نحتاج ضميرَ ملكيّةٍ مستقلًّا ⇐ hers (لا يتبعه اسم)."),
S("pron","Between you and ___, this trap appears very often.",["me","I","myself","mine"],"بعد حرف الجرّ between نضع ضميرَ المفعول ⇐ me."),
S("pron","The coach introduced ___ to the new students.",["himself","he","him","his"],"الفاعل والمفعول شخصٌ واحد ⇐ الضميرُ الانعكاسيّ."),
S("pron","We enjoyed ___ during the final review session.",["ourselves","us","our","ours"],"‏enjoy oneself تعبيرٌ ثابت ⇐ ourselves مع we."),
S("pron","If anyone calls, tell ___ I will respond later.",["them","him","he","their"],"‏anyone مجهولُ الجنس ⇐ them في موضع المفعول."),
S("pron","This grammar section is easier than the previous ___.",["one","ones","it","that"],"‏one تنوب عن اسمٍ مفردٍ معدودٍ سبق ذكره."),
S("pron","The red markers are mine; the blue ___ are the teacher's.",["ones","one","them","it"],"‏ones تنوب عن اسمٍ جمعٍ سبق ذكره."),
S("pron","Each of the girls brought ___ own notebook.",["her","their","its","our"],"‏Each of + جمع = مفردٌ، والجنس معلومٌ (girls) ⇐ her."),
S("pron","The students blamed ___ for not reading carefully.",["themselves","them","theirs","their"],"لومُ الفاعلِ نفسَه ⇐ الضميرُ الانعكاسيّ الجمعيّ."),
S("pron","My bag is black, but ___ is brown.",["hers","her","she","herself"],"مقارنةُ ملكيّةٍ بلا اسمٍ بعدها ⇐ hers."),
S("pron","Who did you invite? The teacher invited Ali and ___.",["me","I","mine","myself"],"موضعُ مفعولٍ بعد invited، والمتكلّم غيرُ الفاعل ⇐ me."),
S("pron","The center updated ___ website this week.",["its","it's","their","hers"],"‏the center مؤسّسةٌ مفردةٌ غيرُ عاقلة ⇐ its."),
S("pron","She looked at ___ in the mirror and smiled.",["herself","she","her","hers"],"النظرُ إلى الذات ⇐ herself."),
S("pron","That answer is not ___; it is theirs.",["ours","our","us","we"],"مقابلُ theirs ضميرُ ملكيّةٍ مستقلّ ⇐ ours."),
S("pron","One of the female teachers forgot ___ keys on the desk.",["her","their","its","hers"],"‏One of + جمع = مفردٌ، والجنس معلومٌ ⇐ her (وhers لا يتبعها اسم)."),
S("pron","The mistake was ___, so I corrected it immediately.",["mine","my","me","myself"],"‏mine ضميرُ ملكيّةٍ مستقلّ؛ و‏my يلزمها اسمٌ بعدها."),
S("pron","The manager asked Layla and ___ to stay after class.",["me","I","mine","myself"],"موضعُ مفعولٍ بعد asked ⇐ me.")
);

/* ═══ ٨) المعدود وغير المعدود — Countable / Uncountable ═══ */
B.push(
S("count","We need ___ information before making a final decision.",["more","many","a few","several"],"‏information غيرُ معدودٍ فلا تصحّ معه many ولا a few ⇐ more."),
S("count","There are not many ___ in this passage, but the grammar is tricky.",["words","information","advice","equipment"],"‏many تلزمها جمعٌ معدود ⇐ words."),
S("count","She gave me two useful ___ about articles.",["pieces of advice","piece of advice","bits of advices","pieces of advices"],"‏advice غيرُ معدودٍ فلا يُجمَع، ويُعَدّ بـ a piece of advice."),
S("count","How much ___ do you usually need for a full mock test?",["time","hours","minutes","times"],"‏?How much تلزمها غيرُ المعدود ⇐ time (ومع الجمع نقول How many)."),
S("count","Only a little ___ was left in the bottle.",["water","waters","drops","bottles"],"‏a little + غيرُ معدود ⇐ water."),
S("count","I bought several ___ to organize my notes.",["folders","folder","furniture","stationery"],"‏several + جمعٌ معدود ⇐ folders."),
S("count","Much of the ___ in that video is practical.",["information","tips","suggestions","examples"],"‏Much of + غيرُ معدود، والفعل is يؤكّد الإفراد."),
S("count","There wasn't much ___ left before the bell.",["time","times","minutes","hours"],"‏much + غيرُ معدود ⇐ time."),
S("count","A great deal of ___ is required for accurate editing.",["patience","patient","patients","patiences"],"‏a great deal of + غيرُ معدود؛ و‏patience صبرٌ وpatients مرضى."),
S("count","There were very few ___ in his final draft.",["errors","error","information","feedback"],"‏few + جمعٌ معدود ⇐ errors."),
S("count","Could you give me some ___ on sentence order?",["advice","advices","an advice","many advice"],"‏advice غيرُ معدودٍ فلا a ولا جمعٌ ولا many."),
S("count","The teacher asked us to bring ___ paper for the quiz.",["some","a","many","a few"],"‏paper بمعنى الورق غيرُ معدود ⇐ some paper."),
S("count","Too many ___ can make the paragraph unclear.",["adjectives","advice","information","research"],"‏Too many + جمعٌ معدود ⇐ adjectives."),
S("count","I need a bit of ___ before I start another set.",["rest","rests","breaks","pauses"],"‏a bit of + غيرُ معدود ⇐ rest."),
S("count","Several ___ were absent from the extra workshop.",["students","student","information","equipment"],"‏Several + جمعٌ معدود، والفعل were يؤكّده."),
S("count","How many ___ has she taken this month?",["tests","test","advice","practice"],"‏?How many + جمعٌ معدود ⇐ tests."),
S("count","There is little ___ that the new format will be easier.",["evidence","evidences","proofs","facts"],"‏little + غيرُ معدود؛ و‏evidence لا يُجمَع."),
S("count","We received a lot of ___ after the free lesson.",["feedback","feedbacks","advices","an advice"],"‏feedback غيرُ معدودٍ فلا يُجمَع."),
S("count","The librarian bought new ___ for learners.",["books","book","information","equipments"],"‏new + جمعٌ معدود هنا ⇐ books؛ و‏equipment لا يُجمَع."),
S("count","Not much ___ was available online about that minor rule.",["information","details","examples","notes"],"‏Not much + غيرُ معدود ⇐ information.")
);

/* ═══ ٩) المقارنة والتفضيل — Comparative / Superlative ═══ */
B.push(
S("comp","This mock is ___ than the one we solved yesterday.",["harder","hard","hardest","more hard"],"‏than تلزمها صيغةُ المقارنة؛ والصفةُ القصيرة تأخذ er لا more."),
S("comp","Aya is the ___ student in the Saturday group.",["most consistent","more consistent","very consistent","most consistently"],"‏the + in the group ⇐ التفضيل، والصفةُ الطويلة تأخذ most."),
S("comp","The second explanation was ___ than the first.",["clearer","clearest","more clearly","most clear"],"مقارنةٌ بين اثنين ⇐ clearer (صفةٌ لا حال)."),
S("comp","Of all the samples, this one is the ___.",["most realistic","more realistic","very realistic","most realistically"],"‏Of all ⇐ التفضيل."),
S("comp","My new schedule is much ___ than my old one.",["better","good","best","more good"],"مقارنةُ good شاذّةٌ: good → better → best."),
S("comp","That was the ___ distractor in the whole test.",["worst","worse","bad","badly"],"‏the + in the whole test ⇐ التفضيل، وتفضيلُ bad هو worst."),
S("comp","The teacher spoke ___ than usual so everyone could follow.",["more slowly","most slowly","very slow","the slowest"],"‏spoke فعلٌ يُوصَف بحالٍ ⇐ مقارنةُ الحال: more slowly."),
S("comp","This lesson is not as ___ as the previous one.",["long","longer","longest","more long"],"‏as … as يلزمها الصفةُ المجرّدة."),
S("comp","Which section is ___ for you: reading or grammar?",["more challenging","most challenging","very challenging","a challenge"],"مقارنةٌ بين اثنين فقط ⇐ المقارنة لا التفضيل."),
S("comp","The more you practice, the ___ you become.",["more confident","most confident","very confident","most confidently"],"صيغةُ التناسب: the more … the more."),
S("comp","This sentence is ___ complicated than it looks.",["less","least","little","few"],"‏less + صفةٌ طويلة = مقارنةٌ تنقيصيّة."),
S("comp","Of the two routes, he chose the ___ one.",["shorter","shortest","short","shortly"],"المقارنةُ بين اثنين تكون بـ er لا est، ولو دخلت the."),
S("comp","Today's class was by far the ___ of the month.",["most useful","more useful","very useful","most usefully"],"‏by far توكيدٌ للتفضيل."),
S("comp","My sister is ___ at punctuation than I am.",["better","good","best","well"],"‏than ⇐ مقارنة؛ ومقارنةُ good هي better."),
S("comp","The full version is slightly ___ than the free sample.",["longer","long","longest","the longest"],"‏slightly تُوصِف مقارنةً، و‏than تُثبِتها."),
S("comp","No other student in the hall was ___ than Reem.",["more prepared","most prepared","very prepared","best prepared"],"‏No other … than صيغةُ مقارنةٍ تُفيد معنى التفضيل."),
S("comp","The earlier you start, the ___ stressful it feels.",["less","little","least","fewer"],"صيغةُ التناسب مع صفةٍ طويلة: the less stressful."),
S("comp","This rule is one of the ___ topics in the test.",["most repeated","more repeated","very repeated","most repeatedly"],"‏one of the + تفضيلٌ + جمع."),
S("comp","His latest score is ___ than all his previous ones.",["higher","high","highest","more high"],"‏than ⇐ المقارنة، والصفةُ القصيرة تأخذ er."),
S("comp","The explanation on page 4 is the ___ part for beginners.",["easiest","easier","easy","more easy"],"‏the + part واحدةٌ من كثير ⇐ التفضيل: easiest.")
);
/* ═══ ١٠) الفعل الثاني — Verb + to / ing / base ═══ */
B.push(
S("vform","I decided ___ the whole unit twice.",["to review","for reviewing","on reviewing","to reviewing"],"بعد decide نستخدم to + المصدر."),
S("vform","She enjoys ___ tricky sentence-order questions.",["solving","solve","to solve","solved"],"بعد enjoy نستخدم v-ing."),
S("vform","We hope ___ the final file tonight.",["to receive","for receiving","on receiving","to receiving"],"بعد hope نستخدم to + المصدر."),
S("vform","He avoided ___ directly without evidence.",["guessing","to guess","guess","guessed"],"بعد avoid نستخدم v-ing."),
S("vform","My teacher made me ___ the paragraph again.",["read","to read","reading","reads"],"بعد make + مفعول نستخدم المصدرَ المجرّد بلا to."),
S("vform","They agreed ___ after Maghrib for revision.",["to meet","for meeting","on meeting","to meeting"],"بعد agree نستخدم to + المصدر."),
S("vform","I do not mind ___ the explanation in Arabic first.",["hearing","hear","to hear","heard"],"بعد mind نستخدم v-ing."),
S("vform","She refused ___ the wrong option.",["to choose","on choosing","for choosing","to choosing"],"بعد refuse نستخدم to + المصدر."),
S("vform","We practiced ___ the differences between tenses.",["identifying","identify","to identify","identified"],"بعد practice نستخدم v-ing."),
S("vform","Let him ___ the answer before you explain.",["finish","to finish","finishing","finishes"],"بعد let + مفعول نستخدم المصدرَ المجرّد."),
S("vform","I forgot ___ the link, so I asked for it again.",["to save","for saving","on saving","to saving"],"‏forget + to = نسي أن يفعل (فلم يفعله)."),
S("vform","I will never forget ___ my first high score.",["getting","get","to get","got"],"‏forget + v-ing = نسيان ذكرى شيءٍ حدث فعلًا."),
S("vform","The coach suggested ___ a timing strategy.",["using","to use","use","used"],"بعد suggest نستخدم v-ing."),
S("vform","We plan ___ a new mock next week.",["to take","for taking","on taking","to taking"],"بعد plan نستخدم to + المصدر."),
S("vform","He stopped ___ because the teacher entered.",["talking","to talk","talk","talked"],"‏stop + v-ing = توقّف عن الفعل نفسه."),
S("vform","He stopped ___ a snack on the way to class.",["to buy","on buying","for buying","to buying"],"‏stop + to = توقّف لكي يفعل شيئًا آخر."),
S("vform","She seems ___ the passive voice well now.",["to understand","for understanding","on understanding","to understanding"],"بعد seem نستخدم to + المصدر."),
S("vform","The students kept ___ despite the difficult options.",["working","work","to work","worked"],"‏keep + v-ing = واصَل."),
S("vform","I want ___ whether this answer is acceptable.",["to know","on knowing","for knowing","to knowing"],"بعد want نستخدم to + المصدر."),
S("vform","The manager allowed us ___ the sample file.",["to download","for downloading","on downloading","to downloading"],"‏allow + مفعول + to + المصدر.")
);

/* ═══ ١١) الأفعال المساعدة الناقصة — Modal Auxiliaries ═══ */
B.push(
S("modal","You ___ bring a printed ID to the test center.",["must","can","might","would"],"إلزامٌ من نظامٍ رسميّ ⇐ must."),
S("modal","Students ___ not leave the room without permission.",["may","would","will","might"],"‏may not = منعٌ رسميّ (غير مسموح)."),
S("modal","If you want a high score, you ___ review the basic rules first.",["should","must have","might","cannot"],"نصيحةٌ لا إلزام ⇐ should."),
S("modal","That answer ___ be right; it breaks the sentence structure.",["cannot","must","can","should"],"استحالةٌ منطقيّةٌ في الحاضر ⇐ cannot."),
S("modal","___ you please send me the latest schedule?",["Could","Must","Should","May not"],"‏?Could you please طلبٌ مؤدَّب."),
S("modal","You ___ memorize every question, but you should know the patterns.",["do not have to","are not supposed to","are not allowed to","ought not to be"],"‏don't have to = لا لزوم؛ و‏mustn't = محرَّم — والفرقُ بينهما مصيدةٌ متكرّرة."),
S("modal","He ___ have missed the message; I sent it twice.",["cannot","must","should","would"],"‏can't have + p.p. = استحالةُ حدوثِ شيءٍ في الماضي."),
S("modal","They ___ arrive late if traffic gets worse.",["might","must","should have","cannot"],"احتمالٌ ضعيف ⇐ might."),
S("modal","When I was younger, I ___ solve grammar questions very quickly.",["could","may","must","should"],"قدرةٌ في الماضي ⇐ could."),
S("modal","You ___ smoke inside the training hall.",["must not","do not have to","could","would"],"تحريمٌ لا مجرّد عدمِ لزوم ⇐ must not."),
S("modal","The result is not final; they ___ update it later.",["may","must not","cannot","should have"],"احتمالٌ مفتوح ⇐ may."),
S("modal","We ___ have started earlier; now we are rushing.",["should","can","might","must"],"‏should have + p.p. = لومٌ على ما لم يُفعَل."),
S("modal","She ___ speak both Arabic and English confidently.",["can","must","should","would"],"قدرةٌ في الحاضر ⇐ can."),
S("modal","If you need extra help, you ___ ask your teacher.",["can","must have","might not","ought"],"إتاحةُ خيارٍ ⇐ can."),
S("modal","He ___ be exhausted; he has completed three full mocks today.",["must","may","cannot","should"],"استنتاجٌ شبهُ يقينيّ من دليل ⇐ must."),
S("modal","You ___ have told me earlier; I could have helped.",["should","must","may","would"],"‏should have + p.p. = عتَبٌ على تركِ الفعل."),
S("modal","This old rule ___ still appear in the exam, so do not ignore it.",["may","must not","cannot","should have"],"احتمالُ الوقوع ⇐ may."),
S("modal","We ___ use dictionaries during the official test.",["cannot","might","can","would"],"منعٌ بالنظام ⇐ cannot."),
S("modal","___ I ask a question about the answer key?",["May","Should","Must","Need"],"‏?May I استئذانٌ مؤدَّب."),
S("modal","She ___ have understood the trap because she chose the safest structure.",["must","cannot","should","might not"],"‏must have + p.p. = استنتاجٌ عن ماضٍ من دليلٍ قائم.")
);

/* ═══ ١٢) حروف الجرّ وأدوات التعريف — Prepositions / Articles ═══ */
B.push(
S("prep","We have class ___ 7:30 p.m.",["at","in","on","by"],"‏at + ساعةٌ محدّدة."),
S("prep","The grammar workshop is ___ Monday.",["on","in","at","for"],"‏on + يومٌ من أيّام الأسبوع."),
S("prep","My cousin lives ___ Riyadh.",["in","on","at","to"],"‏in + مدينةٌ أو بلد."),
S("prep","He arrived ___ the airport very early.",["at","in","on","from"],"‏arrive at + مكانٌ محدّد (مطار، محطّة)؛ و‏arrive in + مدينة."),
S("prep","I saw her ___ the morning, but not in the evening.",["in","on","at","for"],"‏in the morning / afternoon / evening، و‏at night شاذّة."),
S("prep","There is ___ unusual pattern in this question.",["an","a","the","zero article"],"‏an قبل الصوت المتحرّك، و‏unusual تبدأ بصوتِ /ʌ/."),
S("prep","She bought ___ umbrella before the rain started.",["an","a","the","some"],"‏umbrella تبدأ بصوتٍ متحرّك ⇐ an."),
S("prep","We visited ___ old library near the center.",["an","a","the","zero article"],"‏old تبدأ بصوتٍ متحرّك ⇐ an."),
S("prep","___ sun was shining when we left the exam hall.",["The","A","An","Zero article"],"‏the مع الفريد في الكون: the sun, the moon."),
S("prep","I need ___ pen and ___ notebook.",["a / a","an / an","the / the","a / the"],"كلٌّ منهما نكرةٌ مفردةٌ تبدأ بصوتٍ ساكن ⇐ a / a."),
S("prep","We stayed ___ a small hotel near the station.",["at","on","for","to"],"‏stay at + فندقٌ أو مكانُ إقامة."),
S("prep","The files are ___ the desk.",["on","at","in","to"],"‏on للسطح الملامس."),
S("prep","My father usually reads ___ night.",["at","in","on","during"],"‏at night تعبيرٌ ثابتٌ خارجٌ عن قاعدة in."),
S("prep","She has an appointment ___ Friday afternoon.",["on","in","at","to"],"إذا اقترن جزءُ اليوم باسمِ يومٍ صرنا إلى on."),
S("prep","We met ___ the entrance to the building.",["at","in","on","for"],"‏at + نقطةٌ محدّدة (مدخل، باب)."),
S("prep","He was born ___ 2007.",["in","on","at","by"],"‏in + سنةٌ أو شهر."),
S("prep","I saw the answer key ___ a website last week.",["on","in","at","to"],"المواقعُ والشبكةُ تأخذ on: on a website / on the internet."),
S("prep","Please put the books ___ the bag.",["in","on","at","by"],"‏in للداخل المُحتوى."),
S("prep","We sat ___ the beach and reviewed irregular verbs.",["on","in","at","from"],"‏on the beach للسطح المفتوح."),
S("prep","___ Nile is one of the world's most famous rivers.",["The","A","An","Zero article"],"‏the مع أسماء الأنهار والبحار والمحيطات.")
);
/* ═══ ١٣) المبني للمجهول — Passive Voice ═══ */
B.push(
S("pass","The final report ___ next week.",["will be published","will be publishing","has been publishing","had been publishing"],"مجهولُ المستقبل: will be + p.p."),
S("pass","English ___ in many countries.",["is spoken","has spoken","is speaking","was speaking"],"مجهولُ المضارع البسيط: is/are + p.p."),
S("pass","The mistakes ___ before the file was uploaded.",["were corrected","was corrected","have corrected","are correcting"],"مجهولُ الماضي البسيط: was/were + p.p."),
S("pass","A new mock test ___ by the team right now.",["is being prepared","has been prepared","will be prepared","had been preparing"],"‏right now ⇐ مجهولُ المضارع المستمرّ: is being + p.p."),
S("pass","The answers ___ yet.",["have not been announced","have not been announcing","were not being announced","had not been announcing"],"مجهولُ الحاضر التامّ: have not been + p.p."),
S("pass","The room ___ before the students arrived.",["had been cleaned","had been cleaning","has been cleaning","will be cleaned"],"مجهولُ الماضي التامّ: had been + p.p."),
S("pass","More examples should ___ in the next edition.",["be included","have included","been included","being included"],"بعد الفعل الناقص: modal + be + p.p."),
S("pass","This rule is often ___ by beginners.",["misunderstood","misunderstand","misunderstanding","misunderstands"],"‏is + p.p. ⇐ التصريف الثالث."),
S("pass","Our messages ___ as soon as possible yesterday.",["were answered","answered","are answered","have been answered"],"‏yesterday ماضٍ منتهٍ ⇐ were + p.p."),
S("pass","The project ___ by three editors over the last month.",["has been reviewed","was being reviewed","has been reviewing","had been reviewing"],"‏over the last month مدّةٌ متّصلة ⇐ has been + p.p."),
S("pass","The invitation must ___ before Friday.",["be sent","have sent","to send","being sent"],"بعد الفعلِ الناقصِ يأتي المجهولُ بصيغةٍ واحدةٍ: must + be + p.p."),
S("pass","Arabic notes ___ to simplify difficult points.",["are added","have added","are adding","was adding"],"حقيقةٌ متكرّرة بالمجهول ⇐ are + p.p."),
S("pass","The old files ___ after the update last week.",["were deleted","was deleted","have delete","are deleting"],"زمنٌ ماضٍ معلومٌ مع جمعٍ: last week ⇐ were + p.p."),
S("pass","By the time we logged in, the session ___ by the teacher.",["had been started","had been starting","has been started","will be started"],"‏by the teacher تُوجِب المجهول، وسبقُ الحدث يُوجِب الماضي التامّ."),
S("pass","A free sample ___ to new students every month.",["is given","has given","has giving","was giving"],"‏every month عادةٌ متكرّرة بالمجهول ⇐ is + p.p."),
S("pass","The quiz cannot ___ after submission.",["be changed","have changed","been changed","be changing"],"بعد الناقصِ المنفيِّ: cannot + be + p.p."),
S("pass","Several grammar banks ___ recently on the website.",["have been uploaded","was being uploaded","have been uploading","had been uploading"],"‏recently مع أثرٍ باقٍ ⇐ have been + p.p."),
S("pass","The lesson was interesting because real examples ___.",["were used","was used","had using","have used"],"الفاعلُ مجهولٌ والمفعولُ هو المسنَد إليه ⇐ were used."),
S("pass","The registration link ___ at the bottom of each page.",["is placed","has placed","was placing","has place"],"وصفُ حالٍ ثابتة بالمجهول ⇐ is + p.p."),
S("pass","The students ___ to bring their phones into the hall.",["are not allowed","do not allow","were not allowing","is not allowed"],"‏be allowed to + مصدر؛ والطلّاب مفعولٌ لا فاعل.")
);

/* ═══ ١٤) الحروف الكبيرة وعلامات الترقيم — Capitalization / Punctuation ═══ */
B.push(
S("punct","Choose the correctly written sentence.",["I met Mr. Ahmed in Jeddah on Monday.","i met mr. Ahmed in jeddah on monday.","I met mr Ahmed in Jeddah on monday.","I met Mr ahmed in Jeddah on Monday."],"‏I والأسماءُ والمدنُ وأيّامُ الأسبوع بحرفٍ كبير، و‏.Mr بنقطة."),
S("punct","Choose the sentence with correct capitalization and punctuation.",["My sister, who lives in Riyadh, teaches English.","my sister, who lives in Riyadh teaches english.","My sister who lives in Riyadh teaches english.","my sister who lives in riyadh, teaches English."],"الجملةُ الوصفيّةُ غيرُ المحدِّدة بين فاصلتين، و‏English لغةٌ بحرفٍ كبير."),
S("punct","Choose the correctly punctuated question.",["Where did you buy the book?","Where did you buy the book.","where did you buy the book?","Where did you buy the book,"],"السؤالُ المباشر يبدأ بحرفٍ كبير وينتهي بعلامةِ استفهام."),
S("punct","Choose the sentence with the correct apostrophe.",["The teacher's advice was helpful.","The teachers advice was helpful.","The teacher advice's was helpful.","The teachers's advice was helpful."],"ملكيّةُ المفرد: الاسم + 's."),
S("punct","Choose the correctly written sentence.",["In August, we visit Makkah every year.","In august we visit Makkah every year.","In August we visit makkah every year.","in August, we visit Makkah every year."],"أسماءُ الشهور والمدن بحرفٍ كبير، والعبارةُ الاستهلاليّة تُتبَع بفاصلة."),
S("punct","Choose the sentence with correct punctuation.",["The course includes grammar, reading, and listening.","The course includes, grammar reading and listening.","The course includes grammar reading and, listening.","The course includes grammar reading and listening"],"عناصرُ التعداد تُفصَل بفواصل، ولا فاصلةَ بعد الفعل."),
S("punct","Choose the correctly edited sentence.",["If you need help, contact the teacher.","If you need help contact the teacher.","if you need help, contact the teacher.","If you need help contact the teacher"],"جملةُ الشرط المتقدّمة تُتبَع بفاصلة، والبدايةُ بحرفٍ كبير."),
S("punct","Choose the sentence with correct capitalization.",["My favorite subject is English grammar.","My favorite subject is english grammar.","My Favorite subject is English Grammar.","my favorite subject is English grammar."],"أسماءُ اللغات بحرفٍ كبير، وأسماءُ المواد العامّة لا."),
S("punct","Choose the correctly punctuated sentence.",["Students often say, \"Articles are easy,\" but they still make mistakes.","Students often say articles are easy but they still make mistakes.","Students often say, articles are easy but they still make mistakes.","students often say \"Articles are easy\", but they still make mistakes"],"القولُ المباشر: فاصلةٌ قبل الاقتباس، وأوّلُه بحرفٍ كبير، والفاصلةُ داخل علامتي التنصيص."),
S("punct","Choose the correct sentence.",["The exam starts at 8:00 a.m. sharp.","The exam starts at 8:00 A.M sharp","the exam starts at 8:00 a.m sharp.","The exam starts at 8:00 a.m sharp"],"‏.a.m اختصارٌ بنقطتين، والجملةُ تبدأ بحرفٍ كبير وتنتهي بنقطة."),
S("punct","Choose the sentence with correct punctuation.",["After the mock, we reviewed every mistake.","After the mock we reviewed every mistake.","After the mock; we reviewed every mistake.","after the mock, we reviewed every mistake."],"العبارةُ الاستهلاليّة تُتبَع بفاصلةٍ لا بفاصلةٍ منقوطة."),
S("punct","Choose the correctly written sentence.",["It's a difficult rule, but you can master it.","Its a difficult rule, but you can master it.","Its' a difficult rule but you can master it.","It's a difficult rule but, you can master it."],"‏it's = it is؛ و‏its ملكيّة. وفاصلةٌ قبل but الرابطة لجملتين."),
S("punct","Choose the sentence with correct capitalization and punctuation.",["We studied nouns, verbs, and adjectives in class.","we studied nouns, verbs and adjectives in class.","We studied nouns verbs and adjectives in Class.","We studied nouns verbs, and adjectives in class"],"بدايةٌ بحرفٍ كبير وتعدادٌ مفصولٌ بفواصل، و‏class اسمٌ عامّ."),
S("punct","Choose the correct sentence.",["My brother asked, \"When is the lesson?\"",'my brother asked "When is the lesson"?','My brother asked "when is the lesson?"','My brother asked, "When is the lesson".'],"فاصلةٌ قبل الاقتباس، وأوّلُه بحرفٍ كبير، وعلامةُ الاستفهام داخل التنصيص."),
S("punct","Choose the correctly punctuated sentence.",["Ali, however, preferred to study alone.","Ali however preferred, to study alone.","Ali however, preferred to study alone","ali, however preferred to study alone."],"‏however معترضةٌ فتُحصَر بين فاصلتين."),
S("punct","Choose the sentence with correct possessive punctuation.",["The students' notebooks were collected.","The students notebooks' were collected.","The student's notebooks' were collected.","The students notebooks were collected."],"ملكيّةُ الجمع المنتهي بـ s: الفاصلةُ العليا بعد الـ s."),
S("punct","Choose the correct sentence.",["Because the hall was cold, many students wore jackets.","Because the hall was cold many students wore jackets.","because the hall was cold, many students wore jackets.","Because the hall was cold; many students wore jackets."],"الجملةُ التابعةُ المتقدّمة تُتبَع بفاصلة."),
S("punct","Choose the correctly written sentence.",["Our teacher is from Canada, and she teaches English.","our teacher is from canada, and she teaches English.","Our teacher is from Canada and she teaches english.","Our teacher is from canada and she teaches english."],"أسماءُ الدول واللغات بحرفٍ كبير، وفاصلةٌ قبل and الرابطة لجملتين."),
S("punct","Choose the sentence with correct punctuation.",["Please bring a pencil, an eraser, and your ID.","Please bring a pencil an eraser and your ID.","Please bring, a pencil, an eraser and your ID.","please bring a pencil, an eraser, and your ID"],"تعدادٌ من ثلاثةٍ يُفصَل بفواصل، ولا فاصلةَ بعد الفعل."),
S("punct","Choose the correctly edited sentence.",["In my opinion, this is the most useful chapter.","In my opinion this is the most useful chapter","in my opinion, this is the most useful chapter.","In my opinion; this is the most useful chapter."],"العبارةُ الاستهلاليّة تُتبَع بفاصلة، والجملةُ تبدأ بحرفٍ كبير.")
);

/* ═══ ١٥) ترتيب الجملة واكتشاف الخطأ — Word Order / Error ID ═══
   في الأصل كانت خيارات أسئلة «اكتشاف الخطأ» حروفًا (A/B/C/D) والجواب
   ‏B في تسعةٍ من عشرة. جعلنا الخيارات هي المقاطعَ نفسها، فصار الخلط
   نافعًا والانحيازُ زائلًا، والطالبُ يقرأ الخطأ لا يحفظ موضعه. */
B.push(
S("order","Choose the best word order: always / checks / before submitting / she / her answers",["She always checks her answers before submitting.","She checks always her answers before submitting.","Always she checks her answers before submitting.","She her answers always checks before submitting."],"ظرفُ التكرار يتقدّم الفعلَ الرئيس: she always checks."),
S("order","Choose the best word order: to the center / went / after Maghrib / we / yesterday",["We went to the center after Maghrib yesterday.","Went we to the center yesterday after Maghrib.","We after Maghrib went yesterday to the center.","Yesterday went we to the center after Maghrib."],"الترتيبُ الطبيعيّ: فاعل + فعل + مكان + زمان."),
S("order","Choose the best word order: has / this year / taken / three mock tests / he",["He has taken three mock tests this year.","Has he taken this year three mock tests.","He this year has taken three mock tests.","He has this year taken three mock tests."],"المساعدُ والفعلُ الرئيس لا يُفصَل بينهما بظرفِ زمان."),
S("order","Choose the best word order: in the library / quietly / were studying / the students",["The students were studying quietly in the library.","Were studying the students quietly in the library.","Quietly the students in the library were studying.","The students in the library quietly were studying."],"الترتيب: فاعل + فعل + حالٌ (كيف) + مكان."),
S("order","Choose the best word order: never / I / have / such / seen / a confusing item",["I have never seen such a confusing item.","Never I have seen such a confusing item.","I never have seen such a confusing item.","Seen I have never such a confusing item."],"‏never تأتي بعد المساعد وقبل الفعل الرئيس."),
S("order","Choose the best word order: a useful file / sent / last night / the coach / us",["The coach sent us a useful file last night.","Sent the coach us a useful file last night.","The coach us sent last night a useful file.","A useful file the coach sent us last night."],"المفعولُ غيرُ المباشر (us) يتقدّم المفعولَ المباشر بلا حرفِ جرّ."),
S("order","Choose the best word order: at the end of the lesson / asked / several questions / the students",["The students asked several questions at the end of the lesson.","Asked the students several questions at the end of the lesson.","Several questions the students asked at the end of the lesson.","The students several questions asked at the end of the lesson."],"الترتيبُ الخبريّ: فاعل + فعل + مفعول + ظرفُ زمان."),
S("order","Choose the best word order: read / the instructions / carefully / before you answer",["Read the instructions carefully before you answer.","Read carefully the instructions before you answer.","Carefully the instructions read before you answer.","The instructions read carefully before you answer."],"في الأمر: الفعلُ أوّلًا ثمّ المفعولُ ثمّ الحال — ولا يُفصَل الفعلُ عن مفعوله بالحال."),
S("order","Choose the best word order: usually / on Fridays / we / have / an extra workshop",["We usually have an extra workshop on Fridays.","Usually we have on Fridays an extra workshop.","We have usually an extra workshop on Fridays.","We an extra workshop usually have on Fridays."],"‏usually تتقدّم الفعلَ الرئيس have."),
S("order","Choose the best word order: has / recently / the website / uploaded / new samples",["The website has recently uploaded new samples.","Has the website recently uploaded new samples.","The website recently has uploaded new samples.","Uploaded the website has recently new samples."],"في الخبر: المساعد ثمّ الظرف ثمّ الفعلُ الرئيس."),
S("order","Identify the incorrect part: Neither of the answers / were / acceptable / to the examiner.",["were","Neither of the answers","acceptable","to the examiner"],"‏Neither of + جمع يُعامَل مفردًا ⇐ was لا were."),
S("order","Identify the incorrect part: She suggested / to review / the article rules / before bedtime.",["to review","She suggested","the article rules","before bedtime"],"بعد suggest نستخدم v-ing ⇐ suggested reviewing."),
S("order","Identify the incorrect part: The information / were / useful / for beginners.",["were","The information","useful","for beginners"],"‏information غيرُ معدودٍ يُعامَل مفردًا ⇐ was."),
S("order","Identify the incorrect part: If I will see / the teacher / tomorrow, / I will ask him.",["If I will see","the English teacher soon,","maybe tomorrow after class,","I will ask him"],"لا نضع will بعد if في الشرط الأوّل ⇐ If I see."),
S("order","Identify the incorrect part: He is used to / solve / difficult items / quickly.",["solve","He is used to","difficult items","quickly"],"‏be used to + اسم أو v-ing ⇐ solving."),
S("order","Identify the incorrect part: This is / the most easiest / chapter / in the file.",["the most easiest","This one is","chapter to study","in the file"],"لا نجمع most مع est ⇐ the easiest."),
S("order","Identify the incorrect part: The report / was publish / last week / in Riyadh.",["was publish","The report","last week","in Riyadh"],"المجهولُ يلزمه التصريفُ الثالث ⇐ was published."),
S("order","Identify the incorrect part: My brother / do not / like / timed mock tests.",["do not","My brother","like","timed mock tests"],"فاعلٌ مفردٌ غائب ⇐ does not."),
S("order","Identify the incorrect part: We arrived / in / the airport / today.",["in","We arrived","the airport","today"],"‏arrive at + مكانٌ محدّد ⇐ at the airport."),
S("order","Identify the incorrect part: There are / too much / mistakes / in this paragraph.",["too much","There are","mistakes","in this paragraph"],"‏mistakes جمعٌ معدود ⇐ too many.")
);


/* ══════════════════════════════════════════════════════════════════
   زيادةُ ٢٤ نوفمبر ٢٠٢٦ — أربعُ مئةٍ وخمسةُ بنودٍ، سبعةٌ وعشرون لكلِّ قاعدة
   ══════════════════════════════════════════════════════════════════
   قال الأب: «حسن عنده اختبارُ ستيبَ بعد أربعةِ أشهر». وعدّادُ العرضِ لم
   يوجد إلّا في ٢٠ نوفمبر، وفي صفوفِ حسنٍ جلسةٌ واحدةٌ تحمل مفاتيح —
   فكلُّ ما رآه قبلَ ذلك بلا ذاكرة: سحب ٩٥٣ سؤالًا من بنكٍ فيه ٣٩٨ على
   أربعةِ أشهرٍ بلا أيِّ حدّ. فنسبتُه الصاعدةُ فيها معرفةُ سؤالٍ رآه، لا
   معرفةُ قاعدةٍ — والدليلُ حاضرٌ: خمسون بالمئةٍ في «قواعدَ مركّزة» على
   نفسِ القواعدِ بأسئلةٍ من أخطائه هو.

   والحسابُ: مئةٌ وعشرون يومًا × أربعةِ أسئلةِ تراكيبَ في الورقةِ الموزونةِ
   = أربعُ مئةٍ وثمانون سحبةً، وبحدِّ العرضَين يلزم مئتان وأربعون بندًا
   جديدًا على الأقلّ. فهذي أربعُ مئةٍ وخمسةٌ — تكفي الأشهرَ الأربعةَ
   ويبقى فضلٌ، وتُغذّي جرعةَ فهدٍ أيضًا فبنوكُ قواعدِه الستِّ تتّسع.

   والزيادةُ متساويةٌ على القواعدِ الخمسَ عشرةَ لا مُثقَلةٌ على الضعيفِ منها:
   لأنّ GRAM_BANK_N يَعِد صفحاتِ التقريرِ بأنّ بنكَ كلِّ قاعدةٍ عددٌ واحدٌ
   («حلّيت كذا من كذا»)، وتوجيهُ الجهدِ إلى الضعيفِ موضعُه الجرعةُ التي
   تسحب من قواعدَ بعينِها — لا حجمُ البنك.
   ══════════════════════════════════════════════════════════════════ */

/* ═══ ١) أزمنة المضارع — Present Tenses (زيادة) ═══ */
B.push(
S("pres","The committee ___ every Monday to review new applications.",["meets","is meeting","has met","meet"],"عادةٌ متكرّرةٌ (every Monday) ⇐ المضارعُ البسيط، وcommittee مفردٌ ⇐ meets."),
S("pres","Listen! Someone ___ on the door downstairs.",["is knocking","will knock","has knocked","had knocked"],"‏!Listen تُنبِّه إلى ما يحدث الآن ⇐ المضارعُ المستمرّ."),
S("pres","I ___ three units already, so only two are left.",["have covered","will cover","am covering","was covering"],"‏already مع أثرٍ باقٍ في الحاضر ⇐ الحاضرُ التامّ."),
S("pres","How long ___ she ___ at this centre?",["has / worked","is / working","does / work","has / working"],"سؤالٌ عن مدّةٍ ما زالت ⇐ has worked."),
S("pres","The bus ___ from platform two at a quarter past seven.",["departs","is departing","has departed","depart"],"جدولٌ ثابتٌ ⇐ المضارعُ البسيط."),
S("pres","He ___ to understand relative clauses these days.",["is beginning","begins","has begun to be","begin"],"‏these days ترتيبٌ مؤقّتٌ جارٍ ⇐ المستمرّ."),
S("pres","I ___ what you mean, but the sentence is still unclear.",["see","am seeing","have seen it","sees"],"‏see بمعنى الفهمِ لا يأتي مستمرًّا ⇐ I see."),
S("pres","They ___ in the same building since the course started.",["have been living","will be living","had been living","would be living"],"‏since مع فعلٍ ما زال مستمرًّا ⇐ have been living."),
S("pres","The earth ___ around the sun once a year.",["travels","is travelling","has travelled","travel"],"حقيقةٌ علميّةٌ ⇐ المضارعُ البسيط."),
S("pres","She ___ never ___ a timed test before today.",["has / taken","is / taking","does / take","had / taking"],"‏never مع خبرةٍ حتى الآن ⇐ الحاضرُ التامّ."),
S("pres","Where ___ your cousin ___ at the moment?",["is / staying","does / stay","has / stayed","is / stay"],"‏at the moment ⇐ المضارعُ المستمرّ."),
S("pres","Ali ___ the gym twice a week, but this week he is resting.",["attends","is attending","has attended","attend"],"عادةٌ ⇐ البسيط، والاستثناءُ في الجملةِ الثانية."),
S("pres","I ___ this book for two weeks and I am only halfway through.",["have been reading","will be reading","had been reading","would be reading"],"مدّةٌ متّصلةٌ لم تنتهِ ⇐ الحاضرُ التامُّ المستمرّ."),
S("pres","That explanation ___ perfect sense to me now.",["makes","is making","has made","make"],"حالةٌ لا حدثٌ جارٍ ⇐ البسيط."),
S("pres","The students ___ their projects this week, so the lab is busy.",["are finishing","will finish","have finished","had finished"],"‏this week مدّةٌ لم تنتهِ وعملٌ جارٍ ⇐ المستمرّ."),
S("pres","He ___ coffee; he prefers tea with his revision.",["does not drink","is not drinking","has not drunk","did not drink"],"عادةٌ منفيّةٌ ⇐ does not drink."),
S("pres","We ___ each other since primary school.",["have known","will know","are knowing","was knowing"],"‏since مع فعلِ حالةٍ ⇐ الحاضرُ التامّ."),
S("pres","Prices ___ sharply this year, according to the report.",["have risen","rise","are rising to","rose"],"‏this year مدّةٌ لم تنتهِ ونتيجةٌ ظاهرةٌ ⇐ الحاضرُ التامّ."),
S("pres","___ this bus ___ to the test centre?",["Does / go","Is / go","Has / gone","Do / go"],"سؤالٌ عن حقيقةٍ ثابتةٍ ⇐ does go."),
S("pres","I ___ of changing my study plan next month.",["am thinking","think","have thought of it","thinks"],"‏think of بمعنى التفكيرِ في نيّةٍ ⇐ المستمرّ."),
S("pres","The teacher ___ already ___ the marked papers back.",["has / given","is / gave","does / give","have / given"],"‏already ⇐ الحاضرُ التامّ، والفاعلُ مفردٌ ⇐ has."),
S("pres","My laptop ___ slowly whenever I open too many tabs.",["runs","is running","has run","run"],"عادةٌ متكرّرةٌ مع whenever ⇐ البسيط."),
S("pres","They ___ for the final exam for a month now.",["have been preparing","will be preparing","are preparing since","had been preparing"],"‏for a month now ⇐ الحاضرُ التامُّ المستمرّ."),
S("pres","This soup ___ too salty for me.",["tastes","is tasting","has tasted","taste"],"‏taste فعلُ إحساسٍ لا يأتي مستمرًّا هنا ⇐ tastes."),
S("pres","Our team ___ two matches so far this season.",["has won","will win","is winning","was winning"],"‏so far مع موسمٍ لم ينتهِ ⇐ الحاضرُ التامّ."),
S("pres","Be careful — the floor ___ still wet.",["is","has been being","does be","are"],"وصفُ حالٍ آنيّةٍ ⇐ is."),
S("pres","She ___ her notes every evening before she sleeps.",["reviews","is reviewing","has reviewed","review"],"عادةٌ يوميّةٌ ⇐ البسيط مع s.")
);

/* ═══ ٢) أزمنة الماضي — Past Tenses (زيادة) ═══ */
B.push(
S("past","He ___ the door quietly and left before anyone noticed.",["closed","closing","had closed","has closed"],"فعلٌ منتهٍ في زمنٍ معلومٍ ⇐ الماضي البسيط."),
S("past","They ___ dinner when the power suddenly went out.",["were having","will have","have had","had had"],"فعلٌ كان جاريًا قطعه غيرُه ⇐ الماضي المستمرّ."),
S("past","She told us that she ___ the book twice before.",["had read","will read","was reading","has read"],"سابقٌ لحدثٍ ماضٍ (before) ⇐ الماضي التامّ."),
S("past","I ___ in Jeddah for three years before I moved to Riyadh.",["had lived","am living","was living","have lived"],"مدّةٌ انتهت قبل حدثٍ ماضٍ ⇐ had lived."),
S("past","While she ___ for the bus, she revised the irregular verbs.",["was waiting","will wait","had waited","has waited"],"‏while مع فعلٍ جارٍ في الماضي ⇐ was waiting."),
S("past","By the time the teacher came in, we ___ the first page.",["had finished","will finish","were finishing","have finished"],"‏by the time + ماضٍ ⇒ ما سبقه بالماضي التامّ."),
S("past","He ___ for two hours when his friend finally called.",["had been studying","will be studying","is being studied","has been studying"],"مدّةٌ متّصلةٌ سبقت لحظةً ماضيةً ⇐ had been studying."),
S("past","The sun ___ brightly when we reached the top of the hill.",["was shining","will shine","had shone","has shone"],"وصفُ خلفيّةٍ جاريةٍ عند لحظةٍ ماضية ⇐ المستمرّ."),
S("past","Last night I ___ to review, but I fell asleep early.",["intended","was intending to","intending","have intended"],"نيّةٌ منتهيةٌ في زمنٍ معلوم ⇐ الماضي البسيط."),
S("past","Nobody ___ the announcement because the room was too noisy.",["heard","hearing","had heard","has heard"],"‏hear فعلُ إدراكٍ لا يأتي مستمرًّا هنا ⇐ الماضي البسيط."),
S("past","She ___ her phone on the table and forgot it there.",["left","leaving","had left","has left"],"حدثان متتاليان في الماضي ⇐ البسيطُ في الاثنَين."),
S("past","When I called, they ___ already ___ home.",["had / gone","have / gone","were / gone","did / go"],"سابقٌ لحدثٍ ماضٍ ومعه already ⇐ had gone."),
S("past","He didn't pass because he ___ the instructions at all.",["hadn't read","didn't read it","wasn't reading","hasn't read"],"سببٌ سبق النتيجةَ الماضيةَ ⇐ الماضي التامُّ منفيًّا."),
S("past","At this time last year, I ___ for the same test.",["was preparing","will prepare","had prepared","have prepared"],"لحظةٌ محدّدةٌ في الماضي والفعلُ جارٍ فيها ⇐ المستمرّ."),
S("past","The road was wet because it ___ all morning.",["had been raining","will be raining","would be raining","has been raining"],"مدّةٌ متّصلةٌ أثرُها ظاهرٌ في الماضي ⇐ had been raining."),
S("past","We ___ the match on TV when the referee stopped the game.",["were watching","will watch","had watched","have watched"],"فعلٌ جارٍ قطعه حدثٌ ⇐ المستمرّ."),
S("past","After he ___ the form, he sent it by email.",["had completed","completed it","was completing","has completed"],"‏after + الماضي التامِّ لترتيبٍ صريح."),
S("past","I ___ her since we were children, so I trusted her advice.",["had known","will know","was knowing","have known"],"معرفةٌ سابقةٌ لموقفٍ ماضٍ ⇐ had known."),
S("past","The students ___ noisy until the teacher raised her hand.",["were","had been being","were being been","being"],"وصفُ حالٍ ماضيةٍ ⇐ were."),
S("past","He ___ his keys yesterday, so he waited outside for an hour.",["lost","losing","had lost it","has lost"],"حدثٌ منتهٍ بزمنٍ معلوم ⇐ الماضي البسيط."),
S("past","They ___ about the change, which is why they were surprised.",["had not been told","were not being told","have not been told","had not been telling"],"مجهولٌ في الماضي التامِّ لسببٍ سابق ⇐ had not been told."),
S("past","Just as I ___ the last answer, the bell rang.",["was writing","will write","had written","have written"],"‏just as مع فعلٍ جارٍ ⇐ المستمرّ."),
S("past","She ___ three cities before she settled in Dammam.",["had visited","will visit","was visiting","has visited"],"‏before + ماضٍ ⇒ ما قبله بالماضي التامّ."),
S("past","I didn't call you because I ___ you were busy.",["thought","thinking","had thought","have thought"],"رأيٌ في لحظةٍ ماضيةٍ ⇐ الماضي البسيط."),
S("past","The two teams ___ for the final when the storm began.",["were preparing","will prepare","had prepared","have prepared"],"فعلٌ جارٍ قطعه حدثٌ مفاجئ ⇐ المستمرّ."),
S("past","He admitted that he ___ the question before answering.",["had not understood","did not understand it","was not understanding","has not understood"],"سابقٌ للإقرارِ الماضي ⇐ الماضي التامّ."),
S("past","We ___ at the airport at six and left at seven.",["arrived","arriving","had arrived","have arrived"],"حدثان بزمنَين معلومَين ⇐ الماضي البسيط.")
);

/* ═══ ٣) for / since وused to — For / Since / Used to (زيادة) ═══ */
B.push(
S("since","The shop has been closed ___ the beginning of Ramadan.",["since","for","from since","during"],"‏since + نقطةُ بداية."),
S("since","They waited at the gate ___ about twenty minutes.",["for","since","from","during for"],"‏for + مدّة."),
S("since","I ___ live near the sea, but we moved inland last year.",["used to","use to","am used to","was used to"],"عادةٌ ماضيةٌ انقطعت ⇐ used to + مصدر."),
S("since","She is not used to ___ so early on weekends.",["getting up","get up","got up","gets up"],"التعوُّدُ حالةً مستقرّةً: be used to + v-ing."),
S("since","Nothing has changed here ___ my last visit.",["since","for","from","while"],"‏since + حدثٌ نقطةُ بداية."),
S("since","Did you ___ play football when you were at school?",["use to","used to","be used to","using to"],"في السؤالِ والنفيِ تُجرَّد: did you use to."),
S("since","He has been a volunteer ___ over a decade.",["for","since","from","along"],"‏for + مدّةٌ (over a decade)."),
S("since","It took her a month to get used to ___ in a new city.",["living","live","lived","lives"],"التعوُّدُ على فعلٍ: get used to + v-ing."),
S("since","We have not spoken ___ the day of the interview.",["since","for","from","after since"],"‏since + يومٌ بعينِه."),
S("since","My uncle used to ___ a small bookshop downtown.",["own","owned","owning","owns"],"‏used to + مصدرٌ مجرَّد."),
S("since","They have been friends ___ ages.",["for","since","from","by"],"‏for + مدّةٌ غيرُ محدّدة (ages)."),
S("since","I am slowly getting used to ___ the keyboard without looking.",["using","use","used","uses"],"التعوُّدُ الجاري: getting used to + v-ing."),
S("since","How long is it ___ you last took a full mock?",["since","for","from","that since"],"‏It is ... since + ماضٍ بسيط."),
S("since","There ___ be a bus stop right here, but they removed it.",["used to","use to","is used to","was using to"],"‏there used to be للماضي المنقطع."),
S("since","The office has been under repair ___ three weeks now.",["for","since","from","along for"],"‏for + ثلاثةُ أسابيعَ مدّةٌ."),
S("since","She is used to ___, so the crowded bus does not bother her.",["city life","city living","living city life in","to live city"],"‏be used to + اسمٍ ⇐ used to city life."),
S("since","I have not eaten anything ___ breakfast.",["since","for","from","during"],"‏since + وجبةٌ نقطةُ بداية."),
S("since","She didn't use to ___ grammar, but now she enjoys it.",["enjoy","enjoys","enjoyed","enjoying"],"بعد didn't use to مصدرٌ مجرَّد."),
S("since","We have lived in this flat ___ almost ten years.",["for","since","from","within"],"‏for + عشرُ سنواتٍ مدّةٌ."),
S("since","Are you getting used to ___ with a timer?",["working","work","worked","works"],"التعوُّدُ على فعلٍ: get used to + v-ing."),
S("since","The results have been available ___ last Thursday.",["since","for","from","by"],"‏since + يومٌ معيَّن."),
S("since","My father used to ___ us to school every morning.",["drive","drove","driving","drives"],"‏used to + مصدرٌ مجرَّد."),
S("since","I have been revising these two rules ___ hours.",["for","since","from","over since"],"‏for + ساعاتٌ مدّةٌ."),
S("since","He soon got used to ___ in English during meetings.",["speaking","speak","spoke","speaks"],"التعوُّدُ في الماضي: got used to + v-ing."),
S("since","It has rained every day ___ we arrived.",["since","for","from","while"],"‏since + جملةٌ ماضيةٌ نقطةُ بداية."),
S("since","Nurses are used to ___ and long night shifts.",["pressure","pressured","be pressure","pressuring them"],"‏be used to + اسمٍ ⇐ used to pressure."),
S("since","We used to ___ handwritten notes before we bought tablets.",["keep","kept","keeping","keeps"],"‏used to + مصدرٌ مجرَّد.")
);

/* ═══ ٤) روابط الزمن — Time Connectors (زيادة) ═══ */
B.push(
S("time","___ you arrive at the centre, send me a short message.",["As soon as","At the time","In spite of","As long as"],"‏as soon as = فورَ أن، ويناسب حدثًا لحظيًّا."),
S("time","He kept reading ___ his eyes started to hurt.",["until","while","before","as soon as"],"‏until = إلى أن."),
S("time","___ the examiner collects the papers, no one may write.",["Once","During","Until","Since"],"‏once = متى ما، لحدثٍ يُنهي ما قبله."),
S("time","We revised the whole unit ___ the holiday.",["during","while","until","as"],"‏during + اسمٌ، وwhile + جملةٌ."),
S("time","___ she was reading, her brother was solving maths.",["While","Until","Before","Once"],"فعلان جاريان في وقتٍ واحدٍ ⇐ while."),
S("time","Do not open the booklet ___ you are told to.",["until","while","once","as soon as"],"نهيٌ إلى أن يُؤذَن ⇐ until."),
S("time","___ finishing the first section, check your name on the sheet.",["Before","Until","While","Since"],"‏before + v-ing تصحّ، وuntil لا تُتبَع بـv-ing هكذا."),
S("time","He had left ___ we got to the hall.",["by the time","at the time","in spite of","as soon as"],"‏by the time + ماضٍ ⇒ ما قبله ماضٍ تامّ."),
S("time","___ the bell rings, stop writing immediately.",["The moment","As if","In case","Even if"],"‏the moment = اللحظةَ التي، مثلُ as soon as."),
S("time","I will wait here ___ you come back.",["until","while","before","once"],"انتظارٌ ممتدٌّ إلى حدثٍ ⇐ until."),
S("time","___ he had checked his answers, he raised his hand.",["After","Until","While","As soon"],"‏after + الماضي التامِّ لترتيبٍ صريح."),
S("time","She listens to podcasts ___ driving to work.",["while","during","until","since"],"‏while + v-ing تصحّ للفعلِ المصاحب."),
S("time","___ I opened the file, the application crashed.",["The instant","As if","In case","No sooner"],"‏the instant = في اللحظةِ التي، لحدثٍ لحظيّ."),
S("time","Keep the receipt ___ the results are announced.",["until","while","once","as"],"حفظٌ ممتدٌّ إلى موعدٍ ⇐ until."),
S("time","___ we were discussing the answer, the teacher wrote the rule.",["While","Until","Once","Before"],"فعلان جاريان ⇐ while."),
S("time","He always checks the spelling ___ he submits anything.",["before","until","while","since"],"ترتيبٌ ثابتٌ ⇐ before."),
S("time","___ the lesson ended, half the class had already left.",["By the time","At the time","In spite of","In the moment"],"‏by the time + ماضٍ ⇒ ما قبله ماضٍ تامّ."),
S("time","We will start ___ everyone is seated.",["once","until","while","during"],"‏once = متى ما تمَّ الشرط."),
S("time","___ the storm, all outdoor classes were cancelled.",["During","While","Until","Once"],"‏during + اسمٌ (the storm)."),
S("time","Stay in your seat ___ the supervisor finishes counting.",["until","once","before","during"],"بقاءٌ إلى أن ينتهي ⇐ until."),
S("time","___ she had submitted the answer, she noticed the trap.",["Just after","As if","In case","No sooner"],"‏just after + ماضٍ تامٍّ لترتيبٍ قريب."),
S("time","He reads the question twice ___ choosing an option.",["before","until","while","since"],"‏before تُتبَع بالمصدرِ الصريح: before + v-ing."),
S("time","___ you have finished, put your pencil down.",["Once","Until","While","During"],"‏once + حاضرٍ تامٍّ لحدثٍ منجَز."),
S("time","They talked quietly ___ the examiner was away.",["while","until","before","during"],"مدّةٌ مصاحبةٌ ⇐ while."),
S("time","I did not understand the rule ___ I saw the example.",["until","while","during","once"],"‏not ... until = لم أفهم إلّا حين."),
S("time","___ the first week of the course, we only revised basics.",["In","While","Until","Once"],"‏in + مدّةٌ زمنيّةٌ معرَّفةٌ (in the first week)."),
S("time","Check the time ___ you start the last section.",["as soon as","as long as","at the time","in case of"],"‏as soon as لحدثٍ متّصلٍ بالبداية.")
);

/* ═══ ٥) الجمل الشرطية — If Conditions (زيادة) ═══ */
B.push(
S("cond","Unless you ___ the directions carefully, you may lose easy marks.",["read","will read","reading","had read"],"‏unless = if not، وبعدها مضارعٌ لا will ⇐ unless you read."),
S("cond","___ I known about the deadline, I would have applied last week.",["Had","If","Have","Would"],"قلبُ الشرطِ الثالث: يُحذَف if ويُقدَّم had ⇐ Had I known."),
S("cond","___ you to ask the teacher, she would explain the rule twice.",["Were","Was","If","Are"],"قلبُ الشرطِ الثاني بصيغةِ were to ⇐ Were you to ask."),
S("cond","We will begin on time provided that everyone ___ before eight.",["arrives","will arrive","arrived","would arrive"],"‏provided that شرطٌ واقعيٌّ ⇐ مضارعٌ بسيط، ومع everyone نضيف s."),
S("cond","Take an umbrella in case it ___ on the way back.",["rains","will rain","would rain","rained"],"‏in case يتبعها مضارعٌ لاحتمالٍ مستقبليّ ⇐ in case it rains."),
S("cond","If you had told me yesterday, I ___ waiting outside now.",["would not be","will not be","would not have been","am not"],"شرطٌ ماضٍ ونتيجةٌ حاضرةٌ (مختلط) ⇐ would not be."),
S("cond","If she ___ the key with her, we would have opened the door yesterday.",["had brought","will bring","would bring","has brought"],"نتيجةٌ would have + p.p. ⇒ الشرطُ had + p.p. ⇐ had brought."),
S("cond","I would have answered faster if the font ___ clearer.",["had been","has been","would be","is being"],"الشرطُ الثالثُ يلزمه had been لا was."),
S("cond","Unless the weather ___, the trip will continue as planned.",["worsens","will worsen","worsened","would worsen"],"‏unless + مضارعٌ بسيط، ومع المفردِ s ⇐ unless the weather worsens."),
S("cond","If the two choices ___ the same meaning, pick the shorter one.",["have","will have","had","would have"],"الشرطُ الأوّلُ (نصيحةٌ واقعيّة): if + مضارع."),
S("cond","___ he not been absent, he would have heard the explanation himself.",["Had","If","Was","Did"],"قلبُ الشرطِ الثالثِ بالنفي ⇐ Had he not been."),
S("cond","She would be more confident today if she ___ more practice last term.",["had done","has done","would do","is doing"],"شرطٌ ماضٍ ونتيجةٌ حاضرةٌ (مختلط) ⇐ had done."),
S("cond","If I ___ you, I would not skip the listening section.",["were","am","will be","had been"],"الشرطُ الثاني للنصيحة: if I were."),
S("cond","You can borrow my notes as long as you ___ them tomorrow.",["return","will return","returned","would return"],"‏as long as شرطٌ واقعيٌّ ⇐ مضارعٌ بسيط."),
S("cond","If a sentence starts with a time clause, you ___ a comma after it.",["put","will have put","putting","had put"],"حقيقةٌ ثابتةٌ (الشرطُ الصفريّ): if + مضارع، مضارع."),
S("cond","If anyone ___ after the bell, the door will already be closed.",["arrives","arrive","will arrive","arrived"],"‏anyone مفردٌ ⇐ arrives، والشرطُ الأوّلُ بلا will بعد if."),
S("cond","If they ___ the budget in time, the project would not have stopped.",["had increased","will increase","would increase","have increased"],"ماضٍ فائتٌ لم يحدث ⇐ الشرطُ الثالث: had increased."),
S("cond","Ice ___ if you leave it in the sun for an hour.",["melts","is melting","would melt","melted"],"حقيقةٌ علميّةٌ ⇒ الشرطُ الصفريُّ بمضارعَين."),
S("cond","If I had a car, I ___ you to the center every morning.",["would drive","will drive","would have driven","drove"],"الشرطُ الثاني: if + ماضٍ، would + مصدر."),
S("cond","He would not be so tired today if he ___ earlier last night.",["had slept","has slept","would sleep","is sleeping"],"شرطٌ ماضٍ ونتيجةٌ حاضرةٌ ⇐ had slept."),
S("cond","If you ___ not understand a question, read it again slowly.",["do","will","would","did"],"أمرٌ بعد شرطٍ واقعيّ ⇐ if you do not understand."),
S("cond","Review the rule tonight; ___ you will forget it by Monday.",["otherwise","unless","in case","provided"],"‏otherwise = وإلّا، وتُستعمَل بعد فاصلةٍ منقوطةٍ بجملةٍ تامّة."),
S("cond","If the printer ___ working, we would have finished the copies.",["had kept","has kept","is keeping","would keep"],"نتيجةٌ would have finished ⇒ شرطٌ had + p.p."),
S("cond","If I ___ the answer to this one, I would tell you right now.",["knew","know","had known","would know"],"فرضٌ مخالفٌ للحاضرِ ⇐ الشرطُ الثاني: knew."),
S("cond","Oil floats if you ___ it into a glass of water.",["pour","will pour","poured","would pour"],"حقيقةٌ ثابتةٌ ⇒ مضارعٌ في الطرفَين."),
S("cond","If she had not helped me, I ___ the deadline completely.",["would have missed","will have missed","will be missing","had been missing"],"شرطٌ ثالثٌ ونتيجتُه would have + p.p."),
S("cond","If you ___ practising every day, your score will stop improving.",["stop","will stop","stopped","would stop"],"الشرطُ الأوّل: if + مضارع، will في النتيجةِ وحدَها.")
);

/* ═══ ٦) جمل الوصل — Relative Clauses (زيادة) ═══ */
B.push(
S("rel","The woman ___ car was blocking the gate apologized at once.",["whose","who","which","that"],"ملكيّةٌ لعاقل ⇐ whose car."),
S("rel","The village ___ my grandfather was born is now a city.",["in which","on which","that in","where in"],"مكانٌ بعد حرفِ جرٍّ ⇐ in which = where."),
S("rel","He is the only candidate ___ answered every question.",["that","which","whose","what"],"بعد only نستعمل that لا who."),
S("rel","My laptop, ___ I bought last year, still works perfectly.",["which","that","what","whose"],"بين فاصلتَين لا تصحّ that ⇐ which."),
S("rel","The man to ___ I spoke was the head of the centre.",["whom","who","which","that"],"بعد حرفِ الجرِّ نستعمل whom لا who."),
S("rel","This is the best explanation ___ I have ever read.",["that","which","what","whom"],"بعد التفضيلِ (the best) نستعمل that."),
S("rel","The reason ___ he left early was never explained.",["why","which","where","whose"],"بعد reason نستعمل why."),
S("rel","Everything ___ you need is in the first chapter.",["that","what","which","who"],"بعد everything نستعمل that لا what."),
S("rel","The students, most of ___ were beginners, finished on time.",["whom","who","which","them"],"‏most of + whom للعاقلِ بعد فاصلة."),
S("rel","She works for a company ___ products are sold worldwide.",["whose","which","that","who"],"ملكيّةٌ لغيرِ العاقلِ أيضًا بـwhose."),
S("rel","The shelf on ___ I left the file has been moved.",["which","that","where","whom"],"بعد حرفِ الجرِّ نستعمل which لغيرِ العاقل."),
S("rel","Anything ___ helps you remember the rule is worth trying.",["that","what","which","who"],"بعد anything نستعمل that."),
S("rel","The year ___ the centre opened was 2014.",["when","which","where","whose"],"زمانٌ ⇐ when."),
S("rel","Riyadh, ___ is the capital, hosts the main test centre.",["which","that","where","what"],"اسمُ علمٍ بين فاصلتَين ⇐ which."),
S("rel","The teacher ___ class I joined last term retired recently.",["whose","who","whom","which"],"ملكيّةٌ ⇐ whose class."),
S("rel","He described the exact moment ___ he understood the difference.",["when","which","where","why"],"لحظةٌ زمنيّةٌ ⇐ when."),
S("rel","There is nothing ___ can replace daily practice.",["that","what","which","who"],"بعد nothing نستعمل that."),
S("rel","The applicants, all of ___ had passed, were interviewed again.",["whom","who","which","them"],"‏all of + whom للعاقلِ بعد فاصلة."),
S("rel","This is the shop ___ sells second-hand textbooks.",["that","who","whose","where"],"فاعلٌ لغيرِ العاقل ⇐ that."),
S("rel","The point ___ you raised in class deserves more time.",["that","what","whose","where"],"مفعولٌ لغيرِ العاقل ⇐ that أو which."),
S("rel","I met a man ___ brother studies at the same university.",["whose","who","whom","which"],"ملكيّةٌ ⇐ whose brother."),
S("rel","The method by ___ they measured the results was unusual.",["which","that","whom","what"],"بعد by نستعمل which لغيرِ العاقل."),
S("rel","Those ___ arrive late will sit at the back.",["who","which","whose","whom"],"‏those للعاقل فاعلًا ⇐ who."),
S("rel","The hall ___ we sat was far too cold.",["where","which","that","whose"],"مكانٌ بلا حرفِ جرٍّ ⇐ where."),
S("rel","She is the kind of person ___ never gives up.",["who","which","whose","whom"],"عاقلٌ فاعلٌ ⇐ who."),
S("rel","The file ___ pages were torn had to be reprinted.",["whose","which","that","who"],"ملكيّةٌ لغيرِ العاقل ⇐ whose pages."),
S("rel","All ___ glitters is not gold.",["that","what","which","who"],"بعد all نستعمل that لا what.")
);

/* ═══ ٧) الضمائر — Pronouns (زيادة) ═══ */
B.push(
S("pron","My cousin and ___ joined the same group.",["I","me","myself","mine"],"فاعلٌ معطوفٌ ⇐ ضميرُ الفاعل: I."),
S("pron","The teacher gave the sheets to Omar and ___.",["me","I","myself","mine"],"بعد حرفِ الجرِّ to نضع ضميرَ المفعول: me."),
S("pron","Each of the boys answered ___ own paper.",["his","their","its","theirs"],"‏each of + جمعٍ يُعامَل مفردًا ⇐ his."),
S("pron","Neither of the sisters remembered ___ password.",["her","their","its","hers"],"‏neither of مفردٌ، والمقصودُ مؤنّثٌ ⇐ her."),
S("pron","The committee published ___ final decision yesterday.",["its","their","it's","theirs"],"‏committee ككيانٍ واحدٍ ⇐ its، وit's = it is."),
S("pron","He hurt ___ while moving the heavy boxes.",["himself","him","his","he"],"الفاعلُ والمفعولُ واحدٌ ⇐ الانعكاسيّ."),
S("pron","They finished the work by ___ without any help.",["themselves","them","their","theirs"],"‏by + الانعكاسيِّ = بأنفسِهم."),
S("pron","Is this pen yours or ___?",["mine","my","me","my one"],"ضميرُ ملكيّةٍ مستقلٌّ لا يتبعه اسمٌ ⇐ mine."),
S("pron","Somebody left ___ bag under the chair.",["their","his or her own self","its","theirs"],"‏somebody يُشار إليه بـtheir في الاستعمالِ المعاصر."),
S("pron","The two answers look alike, but ___ is correct.",["neither","none","either of them not","both"],"‏neither = لا هذا ولا ذاك، وتُستعمَل مع اثنَين."),
S("pron","We helped ___ during the group revision.",["one another","each another","each other's","another one"],"‏one another للتبادلِ بين أكثرَ من اثنَين."),
S("pron","___ of the three files opened on my laptop.",["None","Neither","No one","Either"],"‏none للثلاثةِ وأكثر، وneither للاثنَين."),
S("pron","She did the whole project ___.",["herself","her","hers","she"],"توكيدٌ بالانعكاسيّ ⇐ herself."),
S("pron","The dog wagged ___ tail when it saw us.",["its","it's","his","their"],"ملكيّةُ غيرِ العاقلِ ⇐ its."),
S("pron","Both of the teachers brought ___ laptops.",["their","his","its","theirs"],"‏both جمعٌ ⇐ their."),
S("pron","My sister is taller than ___ am.",["I","me","myself","mine"],"قبل الفعلِ am يلزم ضميرُ الفاعلِ ⇐ than I am."),
S("pron","This is a matter between her and ___.",["me","I","myself","mine"],"بعد between ضميرُ المفعولِ ⇐ me."),
S("pron","Everybody has ___ own way of revising.",["their","its","his or hers","theirs"],"‏everybody + their own في الاستعمالِ المعاصر."),
S("pron","The blue markers are hers and the red ___ are mine.",["ones","one","things","them"],"‏ones تنوب عن جمعٍ مذكورٍ قبلَها."),
S("pron","Ali and Saud reminded ___ of the deadline.",["each other","themselves each","one another's","them both"],"‏each other للتبادلِ بين اثنَين."),
S("pron","I could not find my book, so I borrowed ___.",["hers","her","her's","she"],"ضميرُ ملكيّةٍ مستقلٌّ ⇐ hers بلا فاصلةٍ عُليا."),
S("pron","Few of the students brought ___ calculators.",["their","his","its","theirs"],"‏few جمعٌ ⇐ their."),
S("pron","The problem solved ___ after the update.",["itself","its","it","himself"],"الانعكاسيُّ لغيرِ العاقل ⇐ itself."),
S("pron","Who is at the door? It is only ___.",["me","I myself am","mine","my"],"في الكلامِ المعتادِ نقول It is me."),
S("pron","Her explanation was clearer than ___.",["his","him","he","his one"],"المقارنةُ بضميرِ ملكيّةٍ مستقلٍّ ⇐ his."),
S("pron","All of the equipment was in ___ place.",["its","their","it's","theirs"],"‏equipment غيرُ معدودٍ يُعامَل مفردًا ⇐ its."),
S("pron","Let us keep this news to ___.",["ourselves","us","our","ourself"],"‏keep to + الانعكاسيّ، وجمعُه ourselves.")
);

/* ═══ ٨) المعدود وغير المعدود — Countable / Uncountable (زيادة) ═══ */
B.push(
S("count","The manager asked for ___ on the new design before Friday.",["feedback","a feedback","feedbacks","some feedbacks"],"‏feedback غيرُ معدودٍ: لا a ولا جمع."),
S("count","We bought new ___ for the science laboratory last month.",["equipment","equipments","an equipment","many equipment"],"‏equipment غيرُ معدودٍ دائمًا ⇐ new equipment."),
S("count","He gave us ___ about choosing the right preposition.",["a useful tip","a useful advice","an useful advice","some useful advices"],"‏advice غيرُ معدود؛ والمعدودُ المقابلُ له tip ⇐ a useful tip."),
S("count","There is ___ evidence that short daily sessions work better.",["little","few","a few","many"],"‏evidence غيرُ معدودٍ ⇐ little لا few."),
S("count","How ___ luggage are you taking on the trip?",["much","many","few","several"],"‏luggage غيرُ معدودٍ ⇐ how much."),
S("count","She packed ___ of clothes for the whole week.",["plenty","a plenty","many","much"],"‏plenty of تصلح للمعدودِ وغيرِه، ولا تُسبَق بـa."),
S("count","The teacher wrote ___ on the board before the lesson.",["a few words","a few word","few words there","a little word"],"‏words جمعٌ معدود ⇐ a few words."),
S("count","We did not have ___ to finish the last paragraph.",["enough time","enough times","many time","a time"],"‏time هنا مدّةٌ غيرُ معدودة ⇐ enough time."),
S("count","___ of the furniture in the new office was imported.",["Most","Many","A few","Several"],"‏furniture غيرُ معدودٍ ⇐ most of the furniture."),
S("count","I need ___ of milk for this recipe.",["a litre","a litres","the litre","many litre"],"غيرُ المعدودِ يُعَدُّ بوحدةٍ ⇐ a litre of milk."),
S("count","There were ___ chairs than we expected in the hall.",["fewer","less","little","much less"],"‏chairs معدودٌ ⇐ fewer لا less."),
S("count","The passage contains ___ difficult vocabulary.",["a lot of","a great deal","many of the","a number of"],"‏vocabulary غيرُ معدودٍ ⇐ a lot of، وa number of للمعدودِ وحدَه."),
S("count","He showed ___ patience with the beginners.",["great","a great","many","a lot"],"‏patience غيرُ معدودٍ يُوصَف بـgreat بلا a."),
S("count","___ students were able to answer the last question.",["Only a few","Only a little","Only few of","Much of the"],"‏students معدودٌ ⇐ a few، وonly a few صيغةٌ مألوفة."),
S("count","Could you give me ___ of paper, please?",["a sheet","a paper","some papers","the sheet"],"الورقُ غيرُ معدودٍ ويُعَدُّ بـa sheet of paper."),
S("count","There is not ___ room left in the suitcase.",["much","many","a few","several"],"‏room بمعنى المتّسعِ غيرُ معدودٍ ⇐ not much room."),
S("count","The report included ___ about last year's results.",["some data","some datas","a data","many data pieces"],"‏data تُعامَل غيرَ معدودٍ في الاستعمالِ العامّ ⇐ some data."),
S("count","We received ___ complaints about the new schedule.",["several","much","a great deal of","a little"],"‏complaints جمعٌ معدود ⇐ several."),
S("count","How ___ progress have you made this week?",["much","many","few","several"],"‏progress غيرُ معدودٍ ⇐ how much progress."),
S("count","She bought two ___ of bread on the way home.",["loaves","breads","loaf","bread"],"الخبزُ غيرُ معدودٍ ويُعَدُّ بـloaves of bread."),
S("count","There was ___ traffic on the ring road this morning.",["heavy","a heavy","many","several"],"‏traffic غيرُ معدودٍ ⇐ heavy traffic بلا a."),
S("count","The course does not require ___ previous knowledge.",["much","many","a few","several"],"‏knowledge غيرُ معدودٍ ⇐ not much knowledge."),
S("count","He has read ___ of the articles on the reading list.",["most","almost","the most all","much"],"‏most of + the + جمعٍ معدود."),
S("count","They offered us ___ on how to organize the paragraph.",["some guidance","some guidances","a guidance","many guidance"],"‏guidance غيرُ معدود: لا a ولا جمع."),
S("count","___ of the chairs in the second row were broken.",["Two","Much","A great deal","A little"],"‏chairs معدودٌ ⇒ يُعَدُّ بعددٍ لا بألفاظِ غيرِ المعدود."),
S("count","We wasted ___ money on books we never opened.",["a lot of","a great deal","many of the","a number of"],"‏money غيرُ معدودٍ ⇐ a lot of money."),
S("count","The box contained ___ of different sizes.",["scissors","a scissors","scissor","many scissor"],"‏scissors جمعٌ دائمٌ لا مفردَ له في الاستعمال.")
);

/* ═══ ٩) المقارنة والتفضيل — Comparative / Superlative (زيادة) ═══ */
B.push(
S("comp","This chair is ___ comfortable as the one in the library.",["as","so","more","than"],"‏as ... as تلزمها الصفةُ المجرّدةُ بين asين."),
S("comp","He runs ___ than his younger brother.",["faster","more fast","fastest","more faster"],"صفةٌ قصيرةٌ ⇐ er، ولا نجمعها مع more."),
S("comp","That was the ___ interesting part of the whole lecture.",["least","less","fewer","lesser"],"‏the least للتفضيلِ الأدنى."),
S("comp","Reading twice is ___ safer than guessing once.",["far","very","too","so"],"‏far تُقوّي صيغةَ المقارنةِ، وvery لا تصحّ معها."),
S("comp","She is ___ of the three sisters.",["the tallest","most tall","the taller","more tall"],"ثلاثةٌ وأكثرُ ⇐ التفضيل: the tallest."),
S("comp","The sooner you begin, the ___ you will finish.",["earlier","early","earliest","more early"],"صيغةُ التناسب: the + مقارنة ... the + مقارنة."),
S("comp","This method is not ___ as I expected.",["as simple","as simpler","so simpler","more simple"],"‏not as + صفةٌ مجرّدةٌ + as."),
S("comp","My handwriting is ___ worse than my brother's.",["much","very","too","more"],"‏much تُقوّي المقارنةَ، وvery لا تصحّ مع worse."),
S("comp","Of all the mistakes, this one is the ___ to notice.",["hardest","harder","most hard","more hard"],"صفةٌ قصيرةٌ ⇐ est."),
S("comp","He speaks English ___ fluently than he writes it.",["more","most","much","very"],"الظرفُ الطويلُ يأخذ more."),
S("comp","This bag is twice ___ expensive as that one.",["as","more","so","than"],"‏twice as + صفةٌ + as."),
S("comp","Which of the two answers is ___?",["the better","the best","much best","more good"],"بين اثنَين نستعمل the better."),
S("comp","Nothing is ___ than reading the question carefully.",["more important","most important","importanter","the most important"],"بعد nothing نستعمل صيغةَ المقارنةِ مع than."),
S("comp","The second test was ___ difficult as the first.",["just as","just more","just so","just than"],"‏just as ... as للتعادل."),
S("comp","This is by far ___ explanation in the book.",["the clearest","most clear","the clearer","more clear"],"‏by far + تفضيلٌ معرَّف."),
S("comp","He is ___ experienced teacher I have ever met.",["the most","the more","a most","a more"],"‏the most + صفةٌ طويلةٌ للتفضيل."),
S("comp","Her score is higher than ___.",["mine","my","me","my one"],"المقارنةُ بضميرِ الملكيّةِ المستقلّ ⇐ mine."),
S("comp","The traffic today is worse than ___ yesterday.",["it was","it is","than was","it has"],"تُكمَل المقارنةُ بزمنِها ⇐ than it was yesterday."),
S("comp","This chapter is ___ shorter than the previous one.",["slightly","very","too","so"],"‏slightly تُلطِّف المقارنةَ، وvery لا تصحّ معها."),
S("comp","Of the four options, option B is ___ likely to be correct.",["the least","the less","less of","the fewer"],"‏the least + صفةٌ للتفضيلِ الأدنى."),
S("comp","He arrived ___ than everyone else in the group.",["earlier","early","earliest","more early"],"صفةٌ تنتهي بـy ⇐ ier."),
S("comp","The more I revise, the ___ mistakes I make.",["fewer","less","fewest","least"],"‏mistakes معدودٌ ⇐ fewer."),
S("comp","This question is ___ the easiest in the section.",["probably","very","too","as"],"‏probably تُسبِق التفضيلَ، وvery لا تُقوّيه."),
S("comp","No answer was ___ clear as the first one.",["as","so clear","more","than"],"في النفيِ تصحّ as ... as."),
S("comp","Jeddah is one of the ___ cities in the Kingdom.",["largest","larger","most large","more large"],"‏one of the + تفضيلٍ + جمعٍ."),
S("comp","My new plan works ___ better than the old one.",["far","very","too","most"],"‏far better صيغةٌ مألوفةٌ لتقويةِ المقارنة."),
S("comp","The exam was less stressful ___ I had imagined.",["than","as","that","then"],"‏less ... than، وthen ظرفُ زمانٍ لا أداةُ مقارنة.")
);

/* ═══ ١٠) الفعل الثاني — Verb + to / ing / base (زيادة) ═══ */
B.push(
S("vform","She managed ___ the whole section in twelve minutes.",["to finish","on finishing","for finishing","to finishing"],"‏manage + to + مصدر."),
S("vform","He denied ___ the answer from his neighbour.",["copying","to copy","copy","copied"],"الإنكارُ يُتبَع بالمصدرِ الصريح: deny + v-ing."),
S("vform","They let us ___ the hall five minutes early.",["leave","to leave","leaving","left"],"‏let + مفعولٌ + مصدرٌ مجرَّد."),
S("vform","I look forward to ___ the results next month.",["seeing","see","to see","saw"],"‏to هنا حرفُ جرٍّ لا أداةُ مصدرٍ: look forward to + v-ing."),
S("vform","We expect him ___ on time tomorrow.",["to arrive","on arriving","for arriving","to arriving"],"‏expect + مفعولٌ + to + مصدر."),
S("vform","She admitted ___ the instructions too quickly.",["reading","to read","read","reads"],"الإقرارُ يُتبَع بالمصدرِ الصريح: admit + v-ing."),
S("vform","The rule is worth ___ twice before the exam.",["reviewing","to review","review","reviewed"],"ما يستحقُّ الفعلَ: be worth + v-ing."),
S("vform","He offered ___ me with the difficult items.",["to help","on helping","for helping","to helping"],"‏offer + to + مصدر."),
S("vform","Would you mind ___ the window open?",["leaving","to leave","leave","left"],"الاستئذانُ بـmind يُتبَع بالمصدرِ الصريح: mind + v-ing."),
S("vform","I cannot afford ___ time on one question.",["to waste","on wasting","for wasting","to wasting"],"‏afford + to + مصدر."),
S("vform","She is thinking of ___ for the next session.",["registering","register","to register","registered"],"بعد حرفِ الجرِّ of نضع v-ing."),
S("vform","Nothing can stop him from ___ hard.",["working","to work","work","worked"],"المنعُ من فعلٍ: stop somebody from + v-ing."),
S("vform","They warned us ___ the last page blank.",["not to leave","for not leaving","not to leaving","not to left"],"‏warn + مفعولٌ + not to + مصدر."),
S("vform","He insisted on ___ the fee himself.",["paying","to pay","pay","paid"],"بعد حرفِ الجرِّ on مصدرٌ صريحٌ: insist on + v-ing."),
S("vform","We were made ___ the test again.",["to take","for taking","on taking","to taking"],"‏make في المجهولِ تأخذ to: were made to take."),
S("vform","I would rather ___ in the morning than at night.",["study","to study","studying","studied"],"‏would rather + مصدرٌ مجرَّد."),
S("vform","She succeeded in ___ her score by ten points.",["raising","to raise","raise","raised"],"بعد حرفِ الجرِّ in مصدرٌ صريحٌ: succeed in + v-ing."),
S("vform","The teacher reminded me ___ the answer sheet.",["to sign","on signing","for signing","to signing"],"‏remind + مفعولٌ + to + مصدر."),
S("vform","I regret ___ you that the session is full.",["to inform","informing you","for informing","on informing"],"‏regret to inform صيغةٌ رسميّةٌ للإبلاغِ الحاضر."),
S("vform","He regretted ___ the earlier deadline.",["missing","to miss","miss","missed"],"‏regret + v-ing للأسفِ على ما مضى."),
S("vform","It is no use ___ about the time now.",["complaining","to complain","complain","complained"],"لا جدوى من فعلٍ: it is no use + v-ing."),
S("vform","They encouraged her ___ for the scholarship.",["to apply","on applying","for applying","to applying"],"‏encourage + مفعولٌ + to + مصدر."),
S("vform","I heard him ___ the rule out loud twice.",["repeat","to repeat","repeated","repeats"],"أفعالُ الحسِّ + مفعولٌ + مصدرٌ مجرَّدٌ للفعلِ التامّ."),
S("vform","She avoided ___ eye contact during the interview.",["making","to make","make","made"],"التجنُّبُ يُتبَع بالمصدرِ الصريح: avoid + v-ing."),
S("vform","We decided against ___ the trip this year.",["taking","to take","take","took"],"بعد against نضع v-ing."),
S("vform","He promised ___ me the file before midnight.",["to send","on sending","for sending","to sending"],"‏promise + to + مصدر."),
S("vform","There is no point in ___ the same mistake again.",["repeating","to repeat","repeat","repeated"],"لا فائدةَ في فعلٍ: no point in + v-ing.")
);

/* ═══ ١١) الأفعال الناقصة — Modal Auxiliaries (زيادة) ═══ */
B.push(
S("modal","You ___ worry about the last section; it is the easiest.",["need not","must not","do not","may not"],"‏need not = لا لزومَ للقلق، وmust not نهيٌ لا يناسب المعنى."),
S("modal","The lights are off, so they ___ have gone home already.",["must","can","should not","need"],"استنتاجٌ شبهُ يقينيٍّ ⇐ must have + p.p."),
S("modal","He ___ have taken my notebook; he was not even here.",["cannot","must","should","may"],"استحالةٌ في الماضي ⇐ cannot have + p.p."),
S("modal","You ___ have checked the answer key before arguing.",["should","must","can","may"],"لومٌ على ما لم يُفعَل ⇐ should have + p.p."),
S("modal","Visitors ___ park in front of the gate at any time.",["may not","need not","do not have to","could not"],"نهيٌ رسميٌّ في اللافتات ⇐ may not."),
S("modal","I ___ swim when I was six, but I have forgotten how.",["could","can","may","must"],"قدرةٌ ماضيةٌ ⇐ could."),
S("modal","___ you mind closing the window, please?",["Would","Should","Must","May"],"طلبٌ مؤدَّبٌ ⇐ Would you mind + v-ing."),
S("modal","She ___ be at the library; she said she had a class now.",["cannot","must","should","will"],"استحالةٌ في الحاضرِ بناءً على دليل ⇐ cannot be."),
S("modal","We ___ submit the form by Sunday or we lose the place.",["have to","may not","could not","might not"],"إلزامٌ من ظرفٍ خارجيٍّ ⇐ have to."),
S("modal","You ___ to bring your own calculator for this test.",["do not need","must not have","are not able","may not want"],"‏do not need to = لا لزوم، وتُتبَع بـto."),
S("modal","It ___ rain later, so take a jacket just in case.",["might","must","should","can"],"احتمالٌ غيرُ مؤكَّدٍ ⇐ might."),
S("modal","He ___ not have understood the instructions; he did the wrong page.",["may","should","did","does"],"احتمالٌ في الماضي ⇐ may not have + p.p."),
S("modal","Students ___ to wear the badge inside the building.",["are required","were required","should be","may be"],"بعد required نضع to، وmust لا تُتبَع بـto."),
S("modal","___ I use your pen for a second?",["Could","Must","Would","Should"],"استئذانٌ مؤدَّبٌ ⇐ Could I."),
S("modal","You ___ not have paid; the entry was free, so your money was wasted.",["need","did","can","may"],"دفع فعلًا ولا لزومَ للدفع ⇐ need not have + p.p. وليست استنتاجًا بأنّه لم يدفع."),
S("modal","The road is closed, so we ___ take the long way.",["will have to","must not","do not have to","may not"],"إلزامٌ مستقبليٌّ ⇐ will have to."),
S("modal","That ___ be the answer, but I am not completely sure.",["could","must","cannot","should not"],"احتمالٌ ضعيفٌ ⇐ could be."),
S("modal","He ___ speak three languages fluently by the age of twelve.",["could","can","may","must"],"قدرةٌ في الماضي ⇐ could."),
S("modal","You ___ better write the date on every page.",["had","would","should","have"],"‏had better = من الأفضلِ لك، نصيحةٌ قويّة."),
S("modal","Passengers ___ remain seated until the plane stops.",["must","may","need","could"],"إلزامٌ في التعليماتِ الرسميّة ⇐ must."),
S("modal","She ___ have been studying all night; she looks exhausted.",["must","can","need","should not"],"استنتاجٌ عن فعلٍ ممتدٍّ في الماضي ⇐ must have been + v-ing."),
S("modal","___ we meet an hour earlier to go over the rules?",["Shall","Must","Need","Would"],"عرضٌ أو اقتراحٌ مع we ⇐ Shall we."),
S("modal","You ___ not tell anyone the questions; it is forbidden.",["must","need","do","would"],"تحريمٌ صريحٌ ⇐ must not."),
S("modal","He ___ pass if he keeps this pace.",["ought to","had ought","must to","should to"],"‏ought to + مصدر، وهي قريبةٌ من should."),
S("modal","I ___ rather take the test in the morning.",["would","should","could","must"],"‏would rather + مصدرٌ مجرَّدٌ للتفضيل."),
S("modal","The file ___ be opened without the password — the system simply refuses.",["cannot","must not","need not","may"],"القرينةُ تقول إنّ النظامَ يرفض، فهو عجزٌ تقنيٌّ لا نهيٌ ⇐ cannot be opened."),
S("modal","They left four hours ago, so they ___ have arrived by now; the trip takes two hours.",["should","must not","need","could not"],"أربعُ ساعاتٍ تكفي رحلةً ساعتَين، فالتوقُّعُ منطقيٌّ ⇐ should have + p.p.")
);

/* ═══ ١٢) حروف الجر وأدوات التعريف — Prepositions / Articles (زيادة) ═══ */
B.push(
S("prep","He has been absent ___ last Tuesday.",["since","from","at","on"],"‏since + نقطةُ بدايةٍ في الزمن."),
S("prep","She is good ___ explaining difficult rules.",["at","in","on","for"],"البراعةُ في شيءٍ بـat: good at + v-ing."),
S("prep","We depend ___ the schedule published on the site.",["on","of","in","at"],"الاعتمادُ على شيءٍ بـon: depend on."),
S("prep","I am interested ___ joining the evening group.",["in","on","at","for"],"الاهتمامُ بشيءٍ بـin: interested in + v-ing."),
S("prep","The answer is ___ page twelve.",["on","in","at","to"],"‏on page + رقم."),
S("prep","He walked ___ the hall without looking back.",["out of","out from","outside of the","from out"],"‏out of = من داخلِ شيءٍ إلى خارجِه."),
S("prep","She is afraid ___ making spelling mistakes.",["of","from","to","for"],"الخوفُ من شيءٍ بـof: afraid of + v-ing."),
S("prep","I congratulated him ___ his high score.",["on","for","about","with"],"التهنئةُ على شيءٍ بـon: congratulate somebody on something."),
S("prep","The file is similar ___ the one we used last term.",["to","with","as","like to"],"الشبهُ بشيءٍ بـto: similar to."),
S("prep","___ honest student would never copy an answer.",["An","A","The","(no article)"],"‏honest تبدأ بصوتٍ متحرّكٍ (الهاءُ لا تُنطَق) ⇐ an."),
S("prep","He is ___ university student in his final year.",["a","an","the","(no article)"],"‏university تبدأ بصوتِ yu الساكنِ ⇐ a."),
S("prep","We travelled to ___ United Arab Emirates last winter.",["the","a","an","(no article)"],"أسماءُ الدولِ المركّبةُ تأخذ the."),
S("prep","___ honesty of this witness was never in doubt.",["The","(no article)","A","An"],"الاسمُ المعنويُّ إذا خُصِّص بـ of أخذ الأداةَ The."),
S("prep","She plays ___ piano beautifully.",["the","a","an","(no article)"],"آلاتُ الموسيقى تأخذ the."),
S("prep","He went to ___ hospital to visit his uncle.",["the","a","an","(no article)"],"هنا الزيارةُ لمكانٍ بعينِه ⇐ the hospital."),
S("prep","My brother is ___ best player on the team.",["the","a","an","(no article)"],"التفضيلُ يأخذ the."),
S("prep","They arrived ___ Riyadh late at night.",["in","at","to","on"],"‏arrive in + مدينةٌ، وarrive at + مكانٌ صغير."),
S("prep","I apologized ___ being late.",["for","of","to","about"],"الاعتذارُ عن شيءٍ بـfor: apologize for + v-ing."),
S("prep","This book belongs ___ the library, not to me.",["to","for","with","at"],"الملكيّةُ والانتسابُ بـto: belong to."),
S("prep","He succeeded ___ raising his grammar score.",["in","at","on","to"],"النجاحُ في شيءٍ بـin: succeed in."),
S("prep","We will discuss it ___ the end of the lesson.",["at","in","on","to"],"‏at the end of = عند نهايةِ شيء."),
S("prep","___ the end, everyone passed the course.",["In","At","On","To"],"‏in the end = أخيرًا، بعد تقلُّبٍ."),
S("prep","She is responsible ___ collecting the answer sheets.",["for","of","to","on"],"المسؤوليّةُ عن شيءٍ بـfor: responsible for + v-ing."),
S("prep","The meeting was postponed ___ next Sunday.",["until","for","since","from"],"‏postponed until + موعدٌ."),
S("prep","He is married ___ a teacher from Abha.",["to","with","of","for"],"الزواجُ بفلانٍ بـto لا with: married to."),
S("prep","Put your name ___ the top of the page.",["at","on","in","to"],"أعلى الشيءِ بـat: at the top of."),
S("prep","I prefer tea ___ coffee in the evening.",["to","than","over than","from"],"التفضيلُ بـto لا than: prefer A to B.")
);

/* ═══ ١٣) المبني للمجهول — Passive Voice (زيادة) ═══ */
B.push(
S("pass","The results ___ by the committee at the moment.",["are being reviewed","will be reviewed","had been reviewing","have been reviewing"],"المجهولُ المستمرُّ الحاضر: is/are being + p.p."),
S("pass","This bridge ___ in 1998 by a local company.",["was built","was build","is built","has built"],"ماضٍ مجهولٌ: was + التصريفُ الثالث."),
S("pass","The parcel ___ to the wrong address yesterday.",["was delivered","was deliver","is delivered","has delivering"],"ماضٍ مجهولٌ بزمنٍ معلوم."),
S("pass","All the questions ___ before the bell rang.",["had been answered","had been answering","will be answered","has been answering"],"ماضٍ تامٌّ مجهولٌ: had been + p.p."),
S("pass","The new rule ___ from next semester.",["will be applied","will apply to be","is applying","will applied"],"مستقبلٌ مجهولٌ: will be + p.p."),
S("pass","The hall ___ twice a week by the cleaning team.",["is cleaned","was cleaning","is cleaning","has cleaned"],"مضارعٌ بسيطٌ مجهولٌ: is + p.p."),
S("pass","Nothing ___ about the delay so far.",["has been said","has been saying","will be said","had been saying"],"حاضرٌ تامٌّ مجهولٌ: has been + p.p."),
S("pass","The documents must ___ before Thursday.",["be signed","signed","being signed","to be signed"],"بعد الناقصِ: modal + be + p.p."),
S("pass","He ___ a certificate at the end of the course.",["was given","was gave","has gave","is giving"],"مجهولٌ بمفعولٍ غيرِ مباشرٍ ⇐ he was given."),
S("pass","The road ___ while we were waiting in the car.",["was being repaired","had been repairing","will be repaired","has been repairing"],"المجهولُ المستمرُّ الماضي: was being + p.p."),
S("pass","English ___ as a second language in many schools here.",["is taught","was teaching","is teaching","has taught"],"مضارعٌ مجهولٌ: is + p.p."),
S("pass","The announcement ___ yet, so we are still waiting.",["has not been made","has not been making","was not being made","had not been making"],"‏yet مع الحاضرِ التامِّ المجهولِ المنفيّ."),
S("pass","These shoes ___ in Italy.",["were made","were make","is making","are making"],"ماضٍ مجهولٌ ⇐ were made."),
S("pass","The samples ___ to the laboratory tomorrow morning.",["will be sent","will be sending","have been sending","will have sent"],"مستقبلٌ مجهولٌ: will be + p.p."),
S("pass","The window ___ by the strong wind last night.",["was broken","was break","broke by","is broken"],"ماضٍ مجهولٌ + by للفاعل."),
S("pass","Phones ___ to be switched off during the test.",["are required","has required","are requiring","was requiring"],"مجهولٌ مع to + مصدرٍ ⇐ are required to be."),
S("pass","The office ___ since the manager travelled.",["has not been used","has not been using","is not being used","had not been using"],"‏since مع الحاضرِ التامِّ المجهول."),
S("pass","This form should ___ in black ink only.",["be filled","have filled","been filled","being filled"],"بعد الناقصِ يأتي المجهولُ: should + be + p.p."),
S("pass","A second chance ___ to anyone who missed the session.",["is offered","was offering","is offering","has offered"],"مضارعٌ مجهولٌ: is + p.p."),
S("pass","The old desks ___ away before the new ones arrived.",["had been taken","had been taking","will be taken","has been taking"],"ماضٍ تامٌّ مجهولٌ: had been + p.p."),
S("pass","We ___ that the deadline had changed.",["were not told","did not tell","were not telling","have not told"],"مجهولٌ لفعلٍ بمفعولَين ⇐ we were not told."),
S("pass","The project ___ by two teams at the same time.",["is being handled","has been handling","will be handled","had been handling"],"المجهولُ المستمرُّ الحاضر."),
S("pass","Her article ___ in a well-known journal last year.",["was published","was publish","has publish","is published"],"ماضٍ مجهولٌ بزمنٍ معلوم."),
S("pass","Nothing can ___ until the file is checked.",["be decided","have decided","been decided","being decided"],"بعد الناقصِ يأتي المجهولُ: can + be + p.p."),
S("pass","The gate ___ at eight every evening.",["is locked","locks it","is locking","has locked"],"عادةٌ ثابتةٌ بالمجهول: is + p.p."),
S("pass","The classes ___ online because of the weather.",["were held","were hold","has held","are holding"],"ماضٍ مجهولٌ من hold ⇐ were held."),
S("pass","A new version ___ right now, so wait a little.",["is being uploaded","has been uploading","will be uploaded","had been uploading"],"المجهولُ المستمرُّ الحاضرُ مع right now.")
);

/* ═══ ١٤) الحروف الكبيرة والترقيم — Capitalization / Punctuation (زيادة) ═══ */
B.push(
S("punct","Choose the correctly written sentence.",["We arrived on Friday, and the course began on Saturday.","We arrived on friday, and the course began on saturday.","We arrived on Friday and, the course began on Saturday.","we arrived on Friday, and the course began on Saturday."],"أيّامُ الأسبوعِ بحرفٍ كبير، وفاصلةٌ قبل and الرابطةِ لجملتَين تامّتَين."),
S("punct","Choose the sentence with correct punctuation.",["Although it was late, he kept revising.","Although it was late he kept revising.","Although, it was late he kept revising.","Although it was late; he kept revising."],"فاصلةٌ بعد العبارةِ الاستهلاليّةِ (Although …)، ولا فاصلةَ بعد although نفسِها."),
S("punct","Choose the correctly written sentence.",["She asked, \"Is the answer final?\"","She asked \"Is the answer final?\".","She asked, \"is the answer final?\"","She asked: \"Is the answer final\"?"],"فاصلةٌ قبل المقولِ، وأوّلُه بحرفٍ كبير، وعلامةُ الاستفهامِ داخلَ القوسَين."),
S("punct","Choose the sentence with the correct apostrophe.",["The children's answers were collected.","The childrens' answers were collected.","The childrens answers were collected.","The children's answer's were collected."],"‏children جمعٌ لا ينتهي بـs ⇐ 's."),
S("punct","Choose the correctly written sentence.",["I speak Arabic, English, and a little French.","I speak arabic, english, and a little french.","I speak Arabic English and a little French.","I speak Arabic, English and, a little French."],"أسماءُ اللغاتِ بحرفٍ كبير، وفواصلُ القائمةِ بينها."),
S("punct","Choose the sentence with correct punctuation.",["My answer was wrong; I had misread the question.","My answer was wrong, I had misread the question.","My answer was wrong I had misread the question.","My answer was wrong: and I had misread the question."],"جملتان تامّتان بلا رابطٍ ⇐ فاصلةٌ منقوطة."),
S("punct","Choose the correctly written sentence.",["We studied in Makkah last Ramadan.","We studied in makkah last ramadan.","We Studied in Makkah last Ramadan.","we studied in Makkah last Ramadan."],"أسماءُ المدنِ والشهورِ بحرفٍ كبير، والأفعالُ بحرفٍ صغير."),
S("punct","Choose the sentence with correct punctuation.",["He bought three things: a pen, a ruler, and glue.","He bought three things, a pen, a ruler, and glue.","He bought three things; a pen, a ruler, and glue.","He bought: three things a pen, a ruler and glue."],"النقطتان تُقدِّمان قائمةً بعد جملةٍ تامّة."),
S("punct","Choose the correctly written sentence.",["Dr. Salem teaches physics at the university.","dr. Salem teaches Physics at the University.","Dr Salem teaches Physics at the university.","Dr. salem teaches physics at the University."],"اللقبُ المختصرُ بحرفٍ كبيرٍ ونقطةٍ، وأسماءُ المواد العامّةِ بحرفٍ صغير."),
S("punct","Choose the sentence with correct punctuation.",["The test, which lasted two hours, was fair.","The test which lasted two hours, was fair.","The test, which lasted two hours was fair.","The test; which lasted two hours; was fair."],"الجملةُ المعترضةُ بين فاصلتَين لا واحدة."),
S("punct","Choose the correctly written sentence.",["It's important to check its spelling.","Its important to check it's spelling.","It's important to check it's spelling.","Its' important to check its spelling."],"‏it's = it is، وits ملكيّةٌ بلا فاصلةٍ عُليا."),
S("punct","Choose the sentence with correct punctuation.",["First, read the question; then, choose the answer.","First read the question then choose the answer.","First, read the question, then, choose the answer.","First: read the question; then choose, the answer."],"فاصلةٌ بعد الظرفِ الاستهلاليِّ وفاصلةٌ منقوطةٌ بين الجملتَين."),
S("punct","Choose the correctly written sentence.",["My uncle, a retired teacher, still reads daily.","My uncle a retired teacher still reads daily.","My uncle, a retired teacher still reads daily.","My uncle; a retired teacher; still reads daily."],"البدلُ المفسِّرُ بين فاصلتَين."),
S("punct","Choose the sentence with correct capitalization.",["We celebrate Eid al-Fitr every year.","We celebrate eid al-fitr every year.","We Celebrate Eid Al-Fitr Every Year.","we celebrate Eid al-Fitr every year."],"أسماءُ المناسباتِ بحرفٍ كبيرٍ في أوّلِها، والأفعالُ بصغير."),
S("punct","Choose the correctly punctuated sentence.",["Did he say, \"The deadline has moved\"?","Did he say \"the deadline has moved?\"","Did he say, \"the deadline has moved\"?","Did he say: \"The deadline has moved.\"?"],"علامةُ الاستفهامِ للجملةِ الكبرى فتخرج من القوسَين، والمقولُ يبدأ بكبير."),
S("punct","Choose the sentence with correct possessive punctuation.",["This is James's notebook.","This is Jamess notebook.","This is James notebook's.","This is Jame's notebook."],"الاسمُ المفردُ المنتهي بـs يأخذ 's في الاستعمالِ الشائع."),
S("punct","Choose the correctly written sentence.",["Unfortunately, the session was cancelled.","Unfortunately the session, was cancelled.","Unfortunately the session was cancelled,","unfortunately, the session was cancelled."],"الظرفُ الاستهلاليُّ تتبعه فاصلةٌ وأوّلُ الجملةِ بحرفٍ كبير."),
S("punct","Choose the sentence with correct punctuation.",["He works hard; however, he still needs practice.","He works hard, however, he still needs practice.","He works hard however he still needs practice.","He works hard; however he still needs practice,"],"‏however بين جملتَين: فاصلةٌ منقوطةٌ قبلَها وفاصلةٌ بعدَها."),
S("punct","Choose the correctly written sentence.",["I was born in May, in the city of Abha.","I was born in may, in the City of Abha.","I was born in May in the city of abha.","i was born in May, in the city of Abha."],"الشهورُ والمدنُ بحرفٍ كبير، وcity اسمٌ عامٌّ بصغير."),
S("punct","Choose the sentence with correct punctuation.",["The answer is simple: read twice.","The answer is simple; read twice,","The answer is simple, read twice.","The answer, is simple: read twice."],"النقطتان تُقدِّمان توضيحًا بعد جملةٍ تامّة."),
S("punct","Choose the correctly written sentence.",["She studies at King Saud University.","She studies at king saud university.","She Studies at King Saud university.","she studies at King Saud University."],"الأسماءُ الخاصّةُ للمؤسّساتِ بحرفٍ كبيرٍ في كلِّ كلمة."),
S("punct","Choose the sentence with correct punctuation.",["Yes, I checked every page.","Yes I checked every page.","Yes; I checked every page.","Yes: I checked, every page."],"‏Yes في بداية الجوابِ تتبعها فاصلةٌ."),
S("punct","Choose the correctly written sentence.",["The teachers' room is on the second floor.","The teachers room's is on the second floor.","The teacher's room is on the second floor of teachers.","The teachers's room is on the second floor."],"جمعٌ منتهٍ بـs ⇐ الفاصلةُ العُليا بعدَه وحدَها."),
S("punct","Choose the sentence with correct punctuation.",["We left early, so we avoided the traffic.","We left early so, we avoided the traffic.","We left early so we avoided, the traffic.","We left early; so, we avoided the traffic."],"فاصلةٌ قبل so الرابطةِ لجملتَين تامّتَين."),
S("punct","Choose the correctly written sentence.",["He read the Quran after Fajr prayer.","He read the quran after fajr prayer.","He Read the Quran After Fajr Prayer.","he read the Quran after Fajr prayer."],"الأسماءُ المقدَّسةُ والصلواتُ المسمّاةُ بحرفٍ كبيرٍ في أوّلِها."),
S("punct","Choose the sentence with correct punctuation.",["Bring the following: a pencil, an eraser, and water.","Bring the following, a pencil, an eraser and water.","Bring the following; a pencil an eraser and water.","Bring, the following: a pencil an eraser, and water."],"النقطتان بعد following ثمّ فواصلُ القائمة."),
S("punct","Choose the correctly written sentence.",["\"Read the question twice,\" she advised.","\"Read the question twice\", she advised.","\"read the question twice,\" she advised.","\"Read the question twice\" she advised."],"الفاصلةُ داخلَ القوسَين قبل she advised، والمقولُ يبدأ بحرفٍ كبير.")
);

/* ═══ ١٥) ترتيب الجملة واكتشاف الخطأ — Word Order / Error ID (زيادة) ═══ */
B.push(
S("order","Identify the incorrect part: She speaks / fluently English / with her / cousins abroad.",["fluently English","She speaks","with her","cousins abroad"],"الترتيبُ: فعلٌ + مفعولٌ + ظرفٌ ⇐ speaks English fluently."),
S("order","Identify the incorrect part: He goes / always / to the library / daily.",["always","He goes","to the library","daily"],"ظرفُ التكرارِ قبل الفعلِ الرئيس ⇐ He always goes."),
S("order","Identify the incorrect part: I have / seen never / such a clear / explanation.",["seen never","I really have","such a clear","explanation"],"بعد المساعدِ: have never seen."),
S("order","Identify the incorrect part: We discussed / about the answer / for ten minutes / yesterday.",["about the answer","We all discussed","for ten minutes","yesterday after class"],"‏discuss فعلٌ متعدٍّ بلا about ⇐ discussed the answer."),
S("order","Identify the incorrect part: She is / enough old / to sit / the official test.",["enough old","She is","to sit","the official test"],"‏enough تأتي بعد الصفةِ ⇐ old enough."),
S("order","Identify the incorrect part: There is / too many / noise / in this hall.",["too many","There is","noise","in this hall"],"‏noise غيرُ معدودٍ ⇐ too much noise."),
S("order","Identify the incorrect part: He explained / us the rule / before the second / attempt.",["us the rule","He clearly explained","before the second","attempt last week"],"‏explain يلزمها to للمخاطَب: explained the rule to us."),
S("order","Identify the incorrect part: Despite of / the noise, / she finished / the section.",["Despite of","the noise,","she finished","the section"],"‏despite بلا of، وin spite of بـof."),
S("order","Identify the incorrect part: Nearly everyone / were ready / for the / final session.",["were ready","Nearly everyone","for the","final session"],"‏everyone مفردٌ ⇐ was ready."),
S("order","Identify the incorrect part: I asked him / what time / is it / at the gate.",["is it","I asked him","what time","at the gate"],"في السؤالِ غيرِ المباشرِ يعود الترتيبُ خبريًّا ⇐ what time it is."),
S("order","Identify the incorrect part: The news / are good / for all / the candidates.",["are good","The news","for all","the candidates"],"‏news مفردٌ ⇐ The news is good."),
S("order","Identify the incorrect part: She returned / back home / after the / long exam.",["back home","She returned","after the","long exam"],"‏return تعني الرجوعَ فلا تُزاد back ⇐ returned home."),
S("order","Identify the incorrect part: He is / one of / the student / who passed.",["the student","He is","one of","who passed"],"‏one of + جمعٍ ⇐ one of the students."),
S("order","Identify the incorrect part: They suggested / me to review / the first two / units.",["me to review","They kindly suggested","the first two","units this week"],"‏suggest + v-ing أو that ⇐ suggested that I review."),
S("order","Identify the incorrect part: This is / a my / favourite chapter / in the book.",["a my","This one is","favourite chapter","in the book"],"لا تُجمَع a مع ضميرِ الملكيّة ⇐ my favourite chapter."),
S("order","Identify the incorrect part: I enjoy / to read / long passages / in the morning.",["to read","I enjoy","long passages","in the morning"],"‏enjoy تُتبَع بالمصدرِ الصريح: enjoy reading."),
S("order","Identify the incorrect part: Hardly / I had / finished when / the bell rang.",["I had","Hardly","finished when","the bell rang"],"بعد hardly يُقدَّم المساعدُ ⇐ Hardly had I finished."),
S("order","Identify the incorrect part: She has / a beautiful / red big / new notebook.",["red big","She has","a beautiful","new notebook"],"ترتيبُ الصفات: الحجمُ قبل اللون ⇐ big red."),
S("order","Identify the incorrect part: He married / with a / teacher from / his city.",["with a","He married","teacher from","his city"],"‏marry متعدٍّ بلا with ⇐ married a teacher."),
S("order","Identify the incorrect part: The police / is investigating / the missing / answer sheets.",["is investigating","The police","the missing","answer sheets"],"‏police جمعٌ ⇐ are investigating."),
S("order","Identify the incorrect part: I look / forward to / meet you / next week.",["meet you","I look","forward to","next week"],"‏to هنا حرفُ جرٍّ لا أداةُ مصدرٍ: look forward to meeting you."),
S("order","Identify the incorrect part: Neither Ali / nor his / brothers was / in the hall.",["brothers was","Neither Ali","nor his","in the hall"],"مع neither ... nor يتبع الفعلُ الأقربَ ⇐ were."),
S("order","Identify the incorrect part: She told / that she / would come / before noon.",["She told","that she","would come","before noon"],"‏tell يلزمها مفعولٌ ⇐ She told me that…، وsay بلا مفعولٍ ⇐ She said that…"),
S("order","Identify the incorrect part: It was / such a difficult question / that / nobody solved it not.",["nobody solved it not","In fact it was","such a difficult question","in the exam that"],"نفيٌ مزدوجٌ ⇐ nobody solved it."),
S("order","Identify the incorrect part: The amount / of mistakes / was smaller / this time.",["The amount","of mistakes","was smaller","this time"],"‏amount لغيرِ المعدودِ، وmistakes معدودٌ ⇐ The number of mistakes."),
S("order","Identify the incorrect part: Do you know / where is / the examination / hall?",["where is","Do you know","the examination","hall?"],"سؤالٌ داخليٌّ ⇐ where the examination hall is."),
S("order","Identify the incorrect part: He plays / the football / every Friday / with friends.",["the football","He plays","every Friday","with friends"],"أسماءُ الرياضاتِ بلا the ⇐ plays football.")
);

/* ═══ ١٦) الكلام المنقول — Reported Speech ═══
   زِيدت في ٢٤ نوفمبر ٢٠٢٦: كُتيِّبُ قياسٍ الرسميُّ يذكرها صريحًا في
   قائمةِ التراكيب («verb tense (including irregular verb forms, the
   conditional, passive/active voice, reported speech, and modals)»)،
   وبنكُنا سبعُ مئةٍ وخمسةُ بنودٍ ولا بندَ فيها للكلامِ المنقول. */
B.push(
S("rep","He said that he ___ very tired after the trip, but he is fine now.",["was","is","has been","were"],"«ما زال بخيرٍ الآن» تقطع الصلةَ بالحاضر ⇒ يتراجع الزمن: is ⇐ was."),
S("rep","She told me that she ___ the whole chapter the night before.",["had reviewed","will review","has reviewed","was reviewing"],"ماضٍ بسيطٌ في الأصلِ يتراجع إلى الماضي التامِّ: reviewed ⇐ had reviewed."),
S("rep","They said they ___ call us as soon as they arrived.",["would","will","shall","are going"],"‏will تتراجع إلى would."),
S("rep","He said he ___ swim when he was six.",["could","can","will","may"],"‏can تتراجع إلى could."),
S("rep","The teacher said we ___ bring our own calculators.",["had to","has to","must to","are having to"],"‏must للإلزامِ تتراجع إلى had to."),
S("rep","She ___ me that the office was closed.",["told","said","told to","spoke"],"‏tell يلزمها مفعولٌ ⇐ told me، وsay بلا مفعول."),
S("rep","He ___ that the deadline had changed.",["said","told","told to","spoke"],"‏say بلا مفعولٍ ⇐ said that."),
S("rep","He asked me ___ I had finished the form.",["whether","that","what","did"],"سؤالٌ بنعم/لا يُنقَل بـif أو whether."),
S("rep","She asked me where ___.",["I lived","did I live","I live","I did live"],"في السؤالِ المنقولِ يعود الترتيبُ خبريًّا بلا do."),
S("rep","He asked what time ___.",["the class started","did the class start","does the class start","started the class"],"الترتيبُ خبريٌّ: فاعلٌ ثمّ فعل."),
S("rep","The supervisor told us ___ during the test.",["not to talk","for not talking","to not talk","that don't talk"],"النهيُ يُنقَل بـtold + مفعولٌ + not to + مصدر."),
S("rep","She told him ___ the window.",["to close","for closing","on closing","that close"],"الأمرُ يُنقَل بـtold + مفعولٌ + to + مصدر."),
S("rep","He said he had seen that film ___.",["before","ago","yesterday","last night"],"‏ago في المنقولِ تصير before."),
S("rep","She said she would send the file ___.",["the next day","the same day","on the day","in next day"],"‏tomorrow تصير the next day."),
S("rep","He said he was busy ___.",["that day","today itself","this day","the day"],"‏today تصير that day."),
S("rep","She said she had been waiting ___ for an hour.",["there","here","in there","at here"],"‏here تصير there."),
S("rep","She ___ to me that the result was ready.",["said","told","spoke","asked"],"‏say to somebody صحيحةٌ، وtell لا تُتبَع بـto، وspoke/asked لا تُتبَعان بـthat هكذا."),
S("rep","She said she was reading a book ___.",["at that moment","at this time","at this moment","in the now"],"‏now تصير then أو at that moment."),
S("rep","The report says that water ___ at 100°C.",["boils","boiled","had boiled","was boiling"],"الفعلُ الناقلُ مضارعٌ وحقيقةٌ ثابتةٌ ⇒ لا تراجعَ في الزمن."),
S("rep","He says that he ___ busy at the moment.",["is","was","had been","were"],"الناقلُ مضارعٌ (says) ⇒ لا تراجع، وat the moment تُلزِم الحاضر."),
S("rep","She told us that the sun ___ in the east.",["rises","rose","had risen","was rising"],"حقيقةٌ علميّةٌ ثابتةٌ لا تتراجع ولو كان الناقلُ ماضيًا."),
S("rep","He said that he ___ me the next week.",["would visit","will visit","has visit","is visiting"],"‏will ⇐ would مع الزمنِ المنقول."),
S("rep","They said they ___ already finished the first section.",["had","have","were","did"],"الحاضرُ التامُّ يتراجع إلى الماضي التامّ."),
S("rep","She asked me ___ her with the last question.",["to help","helping","that I help","help"],"الطلبُ يُنقَل بـasked + مفعولٌ + to + مصدر."),
S("rep","He asked ___ anyone had seen his notebook.",["if","that","what","whether that"],"سؤالٌ بنعم/لا ⇒ if أو whether، لا that."),
S("rep","The clerk asked me how old ___.",["I was","was I","am I","I am being"],"الترتيبُ خبريٌّ في السؤالِ المنقول."),
S("rep","She said she ___ never been to Abha before.",["had","has","was","did"],"الحاضرُ التامُّ يتراجع إلى الماضي التامّ: has never been ⇐ had never been."),
S("rep","He explained that the result ___ announced the following week.",["would be","will be","has been","was being"],"مجهولٌ مستقبليٌّ يتراجع: will be ⇐ would be."),
S("rep","They admitted that they ___ the instructions.",["had not read","did not read it","have not read","were not reading"],"الماضي البسيطُ المنفيُّ يتراجع إلى الماضي التامّ."),
S("rep","She suggested ___ the meeting to Sunday.",["moving","to move","that moving","move"],"‏suggest + v-ing، ولا تُتبَع بـto + مصدر."),
S("rep","He offered ___ me to the centre.",["to drive","driving","that he drives","drive"],"‏offer + to + مصدر."),
S("rep","She promised ___ late again.",["not to be","for not being","to not be","that not be"],"‏promise + not to + مصدر."),
S("rep","He warned us ___ the wet floor.",["about","that","to","of that"],"التحذيرُ من شيءٍ بـabout: warn somebody about something."),
S("rep","She advised me ___ the rule twice before the exam.",["to review","reviewing","that I review","review"],"‏advise + مفعولٌ + to + مصدر."),
S("rep","He reminded me ___ my name on the sheet.",["to write","on writing","that write","for writing"],"‏remind + مفعولٌ + to + مصدر."),
S("rep","\"I will wait here,\" she said. → She said she ___ wait there.",["would","will","is going to","shall"],"نقلُ will إلى would، وhere إلى there."),
S("rep","\"Do you need help?\" he asked. → He asked ___ I needed help.",["if","that","do","what"],"سؤالُ نعم/لا ⇒ if."),
S("rep","\"Don't touch the screen,\" the examiner said. → The examiner told us ___ the screen.",["not to touch","to not touch","for not touching","that don't touch"],"النهيُ ⇒ not to + مصدر."),
S("rep","\"I am studying now,\" he said. → He said he ___ studying then.",["was","is","had been","were"],"المضارعُ المستمرُّ يتراجع إلى الماضي المستمرّ."),
S("rep","\"We have moved,\" they said. → They said they ___ moved.",["had","have","were","did"],"الحاضرُ التامُّ ⇒ الماضي التامّ."),
S("rep","She wondered ___ the result would be ready.",["when","that","if when","what time that"],"‏wonder تُتبَع بأداةِ استفهامٍ ثمّ ترتيبٍ خبريّ."),
S("rep","He did not say ___ he had changed his mind.",["why","that why","what for","reason"],"أداةُ الاستفهامِ وحدَها بلا that."),
S("rep","The nurse told the child ___ afraid.",["not to be","to not be","for not being","do not be"],"‏not to + مصدرٌ للنهي."),
S("rep","He said that his brother ___ in Dammam for ten years before moving to Riyadh.",["had lived","has lived","will live","was living"],"حالةٌ انتهت قبل حدثٍ ماضٍ ⇒ الماضي التامّ: had lived."),
S("rep","Yesterday she asked whether we ___ ready to start.",["were","are","have been","be"],"‏yesterday تقطع الصلةَ بالحاضرِ ⇒ are ⇐ were."),
S("rep","He insisted that he ___ seen the message.",["had not","has not","did not","was not"],"الحاضرُ التامُّ المنفيُّ ⇒ الماضي التامّ."),
S("rep","The notice says that phones ___ be switched off.",["must","have","should to","had"],"‏must في لافتةٍ وناقلٍ مضارعٍ (says) تبقى كما هي.")
);

/* ═══ ١٧) تطابقُ الفاعلِ والفعل — Subject-Verb Agreement ═══
   كُتيِّبُ قياسٍ (ص ١٨) يفردها بندًا مستقلًّا بين بنودِ التراكيب. وأخطأ
   فيها الأبُ في ورقتِه (Everyone / were ready)، وهي من أكثرِ ما يُسأل
   عنه لأنّ العربيّةَ لا تطابق فيها الفاعلَ بالطريقةِ نفسِها. */
B.push(
S("sva","Everyone in the two classes ___ already received the timetable.",["has","have","are","were"],"‏everyone وeverybody وsomeone ونحوُها مفردةٌ دائمًا مهما كثُر من بعدَها."),
S("sva","Each of the applicants ___ asked to bring two photographs.",["was","were","have been","are"],"‏each of + جمعٍ: الفاعلُ each وهو مفردٌ ⇒ was."),
S("sva","Neither of the two answers ___ completely correct.",["is","are","were","have been"],"‏neither of مفردةٌ في الاستعمالِ الرسميِّ ⇒ is."),
S("sva","One of the teachers who ___ in the staff room is from Abha.",["are","is","was","has been"],"الفعلُ في جملةِ الوصلِ يتبع who وهي تعود على teachers الجمعِ ⇒ are."),
S("sva","The number of applicants ___ risen sharply this year.",["has","have","are","were"],"‏the number of + جمعٍ: الفاعلُ number مفردٌ ⇒ has."),
S("sva","A number of students ___ still waiting outside.",["are","is","has","was"],"‏a number of = many ⇒ الفعلُ جمعٌ، بخلاف the number of."),
S("sva","There ___ three reasons for the delay.",["are","is","was","has been"],"مع there يتبع الفعلُ ما بعدَه، وهو reasons الجمع."),
S("sva","There ___ very little evidence for that claim.",["is","are","were","have been"],"‏evidence غيرُ معدودٍ ⇒ مفرد."),
S("sva","The box of old files ___ been moved to the second floor.",["has","have","are","were"],"الفاعلُ box لا files: ما بين الفاعلِ والفعلِ لا يغيّر العدد."),
S("sva","The list of names ___ printed on the back of the sheet.",["is","are","were","have been"],"الفاعلُ list مفردٌ، وof names عبارةٌ وصفيّةٌ لا تغيّره."),
S("sva","Neither the manager nor the employees ___ aware of the change.",["were","was","has been","is"],"مع neither … nor يتبع الفعلُ أقربَ الاسمَين، وهو employees."),
S("sva","Neither the employees nor the manager ___ aware of the change.",["was","were","have been","are"],"بالقربِ نفسِه: الأقربُ هنا manager المفرد."),
S("sva","Either the teacher or her assistants ___ going to open the hall.",["are","is","was","has been"],"‏either … or كذلك بالقرب: assistants جمع."),
S("sva","The teacher, as well as her students, ___ invited to the ceremony.",["was","were","have been","are"],"‏as well as عبارةٌ معترضةٌ لا تجعل الفاعلَ جمعًا."),
S("sva","The principal, along with two teachers, ___ attending the meeting.",["is","are","were","have been"],"‏along with مثلُ as well as: الفاعلُ principal وحدَه."),
S("sva","Both the report and the summary ___ due on Sunday.",["are","is","was","has been"],"‏both … and تربط فاعلَين ⇒ جمع."),
S("sva","Mathematics ___ never been his strongest subject.",["has","have","are","were"],"أسماءُ العلومِ المنتهيةِ بـics مفردةٌ: mathematics, physics, economics."),
S("sva","The news from the committee ___ encouraging.",["is","are","were","have been"],"‏news مفردةٌ وإن انتهت بـs."),
S("sva","The police ___ still looking for two witnesses.",["are","is","was","has been"],"‏police جمعٌ دائمًا في الإنجليزيّةِ البريطانيّةِ والرسميّة."),
S("sva","The equipment in the two laboratories ___ checked every term.",["is","are","were","have been"],"‏equipment غيرُ معدودٍ ⇒ مفرد."),
S("sva","The furniture in the new offices ___ arrived yesterday.",["has","have","are","were"],"‏furniture غيرُ معدودٍ ⇒ has."),
S("sva","Ten kilometres ___ a long way to walk before sunrise.",["is","are","were","have been"],"المسافةُ والمدّةُ والمالُ إذا عُومِلت وحدةً واحدةً فهي مفرد."),
S("sva","Two hours ___ enough for the whole paper.",["is","are","were","have been"],"المدّةُ وحدةٌ واحدة ⇒ مفرد."),
S("sva","Fifty riyals ___ too much for a single notebook.",["is","are","were","have been"],"المبلغُ وحدةٌ واحدة ⇒ مفرد."),
S("sva","Half of the water ___ already been used.",["has","have","are","were"],"مع النسبِ والكسورِ يتبع الفعلُ الاسمَ بعد of: water غيرُ معدود."),
S("sva","Half of the students ___ already submitted the form.",["have","has","is","was"],"بالقاعدةِ نفسِها: students جمع."),
S("sva","Most of the information ___ taken from one report.",["was","were","have been","are"],"‏most of + غيرِ معدودٍ ⇒ مفرد."),
S("sva","Most of the applications ___ arrived before the deadline.",["have","has","is","was"],"‏most of + جمعٍ ⇒ جمع."),
S("sva","Not one of the answers ___ acceptable to the committee.",["was","were","have been","are"],"‏not one of مفردةٌ قطعًا، بخلاف none of التي يقبل فيها الاستعمالُ الشائعُ الجمعَ — فلا تُبنى عليها مسألة."),
S("sva","A pair of scissors ___ missing from the drawer.",["is","are","were","have been"],"الفاعلُ pair مفردٌ وإن كان scissors جمعًا في الشكل."),
S("sva","The committee ___ its final decision last night.",["announced","announce","have announced","are announcing"],"اسمُ الجماعةِ إذا عُومِل كيانًا واحدًا فهو مفرد، ويعود عليه its."),
S("sva","People in that district ___ asked for a new school.",["have","has","is","was"],"‏people جمعٌ ولا تأخذ s."),
S("sva","Three children ___ waiting at the gate.",["are","is","was","has been"],"‏children جمعُ child ⇒ جمع."),
S("sva","Every student and every teacher ___ a copy of the plan.",["has","have","are","were"],"‏every … and every … تبقى مفردة."),
S("sva","Bread and butter ___ served with every meal here.",["is","are","were","have been"],"ما رُكِّب فصار شيئًا واحدًا يُعامَل مفردًا."),
S("sva","The manager and the accountant ___ signed the form.",["have","has","is","was"],"فاعلان مختلفان بـand ⇒ جمع."),
S("sva","Physics ___ taught in the laboratory on Tuesdays.",["is","are","were","have been"],"‏physics مفردةٌ كـmathematics."),
S("sva","A lot of time ___ wasted on the first question.",["was","were","have been","are"],"‏a lot of + غيرِ معدودٍ ⇒ مفرد."),
S("sva","A lot of students ___ joined the new programme.",["have","has","is","was"],"‏a lot of + جمعٍ ⇒ جمع."),
S("sva","The results of the second experiment ___ not yet been published.",["have","has","is","was"],"الفاعلُ results جمعٌ، وof the experiment لا تغيّره."),
S("sva","Each of the three answers ___ a different reason.",["gives","give","are giving","have given"],"‏each of مفردةٌ ⇒ gives."),
S("sva","Somebody in the back rows ___ left a bag on the chair.",["has","have","are","were"],"‏somebody مفردةٌ مهما كان ما بعدَها."),
S("sva","The members of staff ___ divided about the new timetable.",["are","is","has","was"],"الفاعلُ members جمعٌ صريحٌ، فلا يُترَك الحكمُ لاختلافِ الإنجليزيّتَين في staff وحدَها."),
S("sva","Neither answer ___ acceptable.",["is","are","were","have been"],"‏neither بلا of تأخذ اسمًا مفردًا وفعلًا مفردًا."),
S("sva","The only one of the students who ___ late was Salem.",["was","were","have been","are"],"‏the only one تُرجِع who إلى one المفردِ لا إلى students."),
S("sva","Measles ___ now rare in the Kingdom.",["is","are","were","have been"],"أسماءُ الأمراضِ المنتهيةِ بـs مفردةٌ: measles, diabetes."),
S("sva","Twenty per cent of the sample ___ incomplete.",["was","were","have been","are"],"النسبةُ تتبع ما بعد of: sample مفرد.")
);

/* ═══ ١٨) الصفةُ والظرف — Adjectives and Adverbs ═══
   كُتيِّبُ قياسٍ (ص ١٨): «correct use of adjectives, adverbs, definite/
   indefinite articles, prepositions…». وكانت عندنا عَرَضًا في أبوابٍ
   أخرى ولا قاعدةَ لها. ومصائدُها ثلاثٌ: الفعلُ الرابطُ يأخذ صفةً لا
   ظرفًا، وظروفٌ معناها يتغيّر بالـly (hard/hardly)، وصفاتٌ تنتهي بـly
   أصلًا فلا تُصاغ ظرفًا (friendly). */
B.push(
S("advb","She answered the examiner's question ___ and sat down.",["quietly","quiet","more quiet","quietest"],"الظرفُ يصف الفعلَ answered ⇒ quietly."),
S("advb","The new printer works ___ than the old one.",["better","gooder","more good","best"],"ظرفُ good هو well، وتفضيلُه better."),
S("advb","He drives very ___ on the ring road.",["carefully","careful","care","carefulness"],"ما وصف الفعلَ drives فهو ظرف."),
S("advb","The soup tastes ___ with a little salt.",["good","well","goodly","better than"],"الأفعالُ الرابطةُ (taste, smell, look, feel, seem, sound) تأخذ صفةً لا ظرفًا."),
S("advb","After the long flight she felt ___.",["tired","tiredly","tiring","more tiredly"],"‏feel فعلٌ رابطٌ ⇒ صفة."),
S("advb","The announcement sounded ___ to everyone in the hall.",["strange","strangely","stranger than","strangest"],"‏sound رابطٌ ⇒ صفة."),
S("advb","The second question seemed ___ than the first.",["easier","more easily","easiest","easily"],"‏seem رابطٌ، والمقارنةُ بصفةٍ لا ظرف."),
S("advb","He remained ___ even when the room grew noisy.",["calm","calmly","more calmly","calmness"],"‏remain رابطٌ ⇒ صفة."),
S("advb","She has been ill, but she looks ___ again now.",["well","good","goodly","better looking"],"‏well صفةٌ بمعنى معافًى بعد الأفعالِ الرابطة، وgood لا تؤدّيها هنا."),
S("advb","He speaks English very ___ for a beginner.",["well","good","best","goodly"],"ظرفُ الطريقةِ بعد الفعلِ speaks هو well."),
S("advb","She studied ___ for three weeks before the test.",["hard","hardly","harder than","hardest"],"‏hard ظرفٌ بمعنى بجدٍّ، وhardly معناها بالكاد."),
S("advb","He ___ ever misses a lesson.",["hardly","hard","harder","hardest"],"‏hardly ever = نادرًا جدًّا."),
S("advb","I have not seen him ___.",["lately","late","later","latest"],"‏lately = مؤخّرًا، وlate = متأخّرًا."),
S("advb","The bus arrived ten minutes ___.",["late","lately","later than","latest"],"‏late هنا ظرفُ وقتٍ بمعنى متأخّرًا."),
S("advb","It is ___ ten o'clock; we should start.",["nearly","near","nearer","nearest"],"‏nearly = تقريبًا، وnear = قريبًا مكانًا."),
S("advb","The committee was ___ concerned about the delay.",["deeply","deep","deeper","deepest"],"‏deeply للمعنى المجازيّ، وdeep للعمقِ الماديّ."),
S("advb","The method proved ___ effective in the second trial.",["highly","high","higher","highest"],"‏highly للدرجةِ المعنويّة، وhigh للارتفاعِ الماديّ."),
S("advb","Students may enter the exhibition ___ of charge this week.",["free","freely","freer","freest"],"‏free of charge = بلا مقابل، وهي عبارةٌ ثابتةٌ لا تدخلها ly."),
S("advb","The audience was ___ made up of teachers.",["mostly","most","more","almost"],"‏mostly = في معظمِه، وmost صفةُ تفضيلٍ لا ظرفُ نسبة."),
S("advb","She is a very ___ neighbour.",["friendly","friendlily","friend","friendlier than"],"‏friendly صفةٌ تنتهي بـly أصلًا، ولا ظرفَ لها بهذا البناء."),
S("advb","He gave a ___ answer to a difficult question.",["lively","livelily","live","livelier"],"‏lively صفةٌ لا ظرف."),
S("advb","The newspaper appears on a ___ basis.",["weekly","weeklily","week","weeks"],"‏weekly وdaily وmonthly صفاتٌ وظروفٌ بلا تغيير."),
S("advb","The lecture was ___; half the row fell asleep.",["boring","bored","bore","boredly"],"‏-ing تصف مصدرَ الشعور، و-ed تصف من يشعر."),
S("advb","By the end of the hour the students were ___.",["bored","boring","bore","boringly"],"الطلّابُ هم من يشعر ⇒ bored."),
S("advb","The result was ___, since nobody had expected it.",["surprising","surprised","surprise","surprisingly bad"],"النتيجةُ مصدرُ الدهشة ⇒ surprising."),
S("advb","She was ___ by the news from the committee.",["surprised","surprising","surprise","surprisingly"],"هي من يشعر ⇒ surprised، ومع by نحتاج اسمَ مفعول."),
S("advb","The instructions were ___ and nobody knew what to do.",["confusing","confused","confuse","confusingly"],"التعليماتُ مصدرُ الحيرة ⇒ confusing."),
S("advb","The paper was ___ difficult for a first attempt.",["too","so","very much","enough"],"‏too + صفةٌ = أكثرُ من اللازم، ويتبعها عادةً to + مصدر."),
S("advb","The hall was not large ___ for all the candidates.",["enough","too","so","very"],"‏enough تأتي بعدَ الصفةِ لا قبلَها."),
S("advb","It was ___ a long passage that few finished it.",["such","so","very","too"],"‏such + اسمٌ موصوف، وso + صفةٌ وحدَها."),
S("advb","The passage was ___ long that few finished it.",["so","such","such a","too"],"‏so + صفةٌ مجرّدةٌ + that."),
S("advb","He is ___ the best reader in the class.",["easily","easy","easier","easiest"],"‏easily هنا ظرفُ توكيدٍ بمعنى بلا منازع."),
S("advb","They worked ___ than they had worked the week before.",["more carefully","more careful","carefully more","most carefully"],"مقارنةُ الظرفِ الطويلِ: more + الظرفُ بـly، لا more + الصفة، ولا صيغةُ التفضيلِ مع than."),
S("advb","Of all the groups, hers finished ___.",["fastest","most fast","faster","the most fastly"],"‏fast ظرفٌ قصيرٌ وتفضيلُه fastest."),
S("advb","The second draft was ___ better than the first.",["much","very","so","too"],"‏much وfar وa lot تُقوّي صيغةَ المقارنة، وvery لا تصحّ معها."),
S("advb","She was ___ tired to check her answers again.",["too","very","so","enough"],"‏too + صفةٌ + to + مصدرٌ = أكثرُ من أن."),
S("advb","He speaks ___ quickly for me to follow.",["too","very","so","enough"],"‏too مع الظرفِ كذلك."),
S("advb","The design is ___ unique, so it needs no comparison.",["absolutely","very","more","most"],"الصفاتُ المطلقةُ (unique, perfect, impossible) تُقوّى بـabsolutely لا بـvery."),
S("advb","It is a ___ old wooden table.",["big","bigly","more big","biggest"],"ترتيبُ الصفات: رأيٌ ثمّ حجمٌ ثمّ عمرٌ ثمّ مادّة ⇒ big old wooden."),
S("advb","She bought a ___ silk scarf.",["beautiful red","red beautiful","beautifully red","red beautifully"],"الرأيُ قبلَ اللون: beautiful red."),
S("advb","He answered ___ and then explained his reasoning.",["briefly","brief","briefer","briefest"],"ظرفٌ يصف answered."),
S("advb","The two methods gave ___ different results.",["completely","complete","completer","completest"],"الظرفُ يصف الصفةَ different ⇒ completely."),
S("advb","I could ___ hear the announcement over the noise.",["barely","bare","barer","barest"],"‏barely = بالكاد، وbare صفةٌ بمعنى عارٍ."),
S("advb","The answer was ___ correct, but it lost a mark for spelling.",["perfectly","perfect","more perfect","perfectest"],"الظرفُ يصف الصفةَ correct."),
S("advb","She explained the method ___ than her colleague did.",["more thoroughly","more thorough","thoroughly more","most thoroughly"],"‏more + الظرفِ المنتهي بـly، والصفةُ لا تصف الفعل، وصيغةُ التفضيلِ لا تُستعمَل مع than."),
S("advb","The room was ___ quiet during the last ten minutes.",["unusually","unusual","more unusual","unusualest"],"الظرفُ يصف الصفةَ quiet."),
S("advb","He felt ___ about forgetting the appointment.",["bad","badly","worse than","baddest"],"‏feel رابطٌ ⇒ صفة؛ وfeel badly تعني ضعفَ حاسّةِ اللمس.")
);

/* ═══ زيادةُ ١٠ ديسمبرَ ٢٠٢٦ — أبوابُ فهدٍ الستُّ الأضعفُ ═══════════
   طلبَ الأبُ: «سوّها» — جرعةٌ على أبوابِه الضعيفةِ وتوسيعُ بنكِها.

   ولِمَ التوسيعُ قبلَ الجرعة؟ لأنّ الجرعةَ لا تفتح بابًا رصيدُه
   الطازجُ دون عشرين بندًا (GD_MIN_FRESH)، وفهدٌ أبلى البنكَ كلَّه:
   poolDiag.n0 في نموذجِه بلغ **صفرًا** في ٩ ديسمبرَ، ثمّ ١٨٪ فـ٢٨٪
   فـ٣٧٪ بعد أن فتحَ SeenCap دوراتٍ جديدة. فإعادةُ الترتيبِ وحدَها
   كانت تُقدِّم أبوابًا لا رصيدَ فيها فتُتجاوَز صامتةً، ويعود إلى
   الأبوابِ المستهلَكةِ نفسِها.

   وقياسُ اليومِ على ٢١٠٩ أسئلةِ نحوٍ من جلساتِه الموثوقةِ وحدَها
   (نموذجُه الكاملُ وأوراقُه القصيرةُ معًا) — وكلُّها داخلَ ثلاثين
   يومًا، فلا نافذةَ «قبلَها» تُقارَن. مرتَّبةً بالحدِّ الأدنى لثقةِ
   ٩٥٪ لا بالنسبةِ المجرّدة، لئلّا تتقدّم عيّنةٌ صغيرةٌ على عيّنةٍ
   كبيرةٍ بالحظّ:

     Adjectives/Adverbs ٣٦٪ (15/42 · حدُّه ٢٣٪)  ← أسوأُها، ولم يتحرّك
     Passive Voice      ٤٠٪ (31/77 · ٣٠٪)
     Time Connectors    ٤١٪ (29/70 · ٣١٪)
     Word Order/Error   ٤٢٪ (30/72 · ٣١٪)
     Relative Clauses   ٤٣٪ (32/74 · ٣٣٪)
     Past Tenses        ٤١٪ (54/131 · ٣٣٪)

   فهذه الستُّ أُضيف إلى كلٍّ منها عشرون بندًا جديدًا — ٤٧ ⇒ ٦٧ —
   فيُفتَح البابُ بالرصيدِ الطازجِ وحدَه بلا انتظارِ دورةٍ جديدة.

   ⚠️ والعشرون في كلِّ بابٍ أرضٌ لم تُمَسَّ في السبعةِ والأربعين
   قبلَها، لا إعادةَ صياغةٍ لها: قرأتُ بنكَ كلِّ بابٍ كلَّه قبلَ
   الكتابة. فالصفةُ مثلًا كان فيها good/well وhard/hardly
   وlate/lately وthe -ing/-ed، وليس فيها less/the least ولا
   «the more ... the faster» ولا enough + اسمٌ ولا such + جمعٌ ولا
   further/farther ولا «the better of the two» — فهذه هي الزيادة.

   والشكلُ كما هو: الصحيحُ أوّلًا، ومشوّشاتٌ صحيحةُ الصياغةِ خاطئةُ
   الموضع — لا كلمةً غيرَ موجودةٍ في الإنجليزيّةِ تُشطَب من أوّلِ نظرة. */

/* ═══ ١٨) الصفةُ والظرف — Adjectives and Adverbs (زيادة ٢) ═══ */
B.push(
S("advb","This section is ___ difficult than the previous one.",["less","lesser","least","fewer"],"المقارنةُ بالنقصان: less + صفةٌ + than؛ وlesser لا تُبنى هكذا، وfewer للمعدود."),
S("advb","Of the three methods, that one was the ___ useful.",["least","less","lesser","littlest"],"أدنى التفضيلِ بالنقصان: the least + صفة."),
S("advb","The more you practise, the ___ you become.",["faster","fast","fastest","more fast"],"بناءُ «the + مقارنة ... the + مقارنة»: the more ... the faster."),
S("advb","We did not have ___ time to check the last page.",["enough","enough of","too","so"],"‏enough قبلَ الاسمِ وبعدَ الصفة: enough time لا time enough، وenough of تحتاج اسمًا معرَّفًا."),
S("advb","They were ___ long passages that we skipped two of them.",["such","so","such a","very"],"‏such + جمعٌ بلا a، وso مع الصفةِ وحدَها."),
S("advb","There were ___ options that I lost focus completely.",["so many","so much","such many","too many of"],"‏so many + معدودٍ جمعٍ + that؛ وso much لغيرِ المعدود."),
S("advb","She needs ___ practice before the official test.",["further","farther","far","furthest"],"‏further للمزيدِ المعنويّ، وfarther للمسافةِ الماديّة."),
S("advb","He is two years ___ than I am.",["older","elder","more old","oldest"],"‏elder صفةٌ لا تأتي مع than؛ والمقارنةُ older than."),
S("advb","His score was ___ higher than last time — only two marks.",["slightly","slight","slighter","slightest"],"ظرفٌ يُضعِف المقارنة: slightly higher، وslight صفة."),
S("advb","This method is ___ used in Saudi schools.",["widely","wide","wider","widest"],"‏widely للانتشار، وwide للعرضِ الماديّ."),
S("advb","The official results will be announced ___.",["shortly","short","shorter","shortest"],"‏shortly = قريبًا زمنًا، وshort = قصيرًا."),
S("advb","The examiner watched the candidates ___ during the last section.",["closely","close","closer","closest"],"‏closely = بدقّةٍ وانتباه، وclose ظرفُ مسافة."),
S("advb","He has always been ___ in grammar rules more than in reading.",["interested","interesting","interest","interestingly"],"من يشعر يوصَف بـ-ed: interested in."),
S("advb","The last part of the story was ___, so nobody left early.",["exciting","excited","excite","excitingly"],"القصّةُ مصدرُ الشعور ⇒ -ing."),
S("advb","This version is ___ than the first draft.",["clearer","more clearer","most clear","clearest"],"لا تُجمَع ‎-er مع more، ولا تأتي صيغةُ التفضيلِ مع than."),
S("advb","He did ___ in the second attempt than in the first.",["worse","bad","worst","more bad"],"ظرفُ badly تفضيلُه worse؛ وbad صفةٌ لا تصف did، وworst لا تأتي مع than."),
S("advb","After two hours of grammar I needed something ___.",["easy","easily","more easily","easiest"],"الصفةُ تأتي بعدَ something وanything وnothing لا قبلَها."),
S("advb","She ___ late for the morning session.",["is never","never is","is not never","never be"],"ظرفُ التكرارِ بعدَ be: is never late."),
S("advb","The first section was ___ easy, but the second was hard.",["fairly","fair","fairer","fairest"],"‏fairly ظرفُ درجةٍ بمعنى إلى حدٍّ ما، وfair صفة."),
S("advb","Of the two methods, this one is the ___.",["better","best","more better","gooder"],"مع اثنَين تُستعمَل المقارنةُ معرَّفةً: the better of the two، لا the best.")
);

/* ═══ ١٣) المبني للمجهول — Passive Voice (زيادة ٢) ═══ */
B.push(
S("pass","The window ___ broken during the match yesterday.",["got","getting","to get","gets"],"‏get + التصريفِ الثالثِ مجهولٌ دارجٌ للحدثِ المفاجئ، وبزمنٍ ماضٍ ⇒ got."),
S("pass","This form needs ___ before Thursday.",["to be signed","to have signed","to being signed","to be signing"],"‏need + to be + p.p. حين يكون الفاعلُ هو المفعولَ في المعنى."),
S("pass","The second paragraph needs ___ completely.",["rewriting","to rewrite","rewrite","rewritten"],"‏need + v-ing تحمل معنى المجهول: needs rewriting = يحتاج أن يُعاد كتابتُه."),
S("pass","He does not like ___ corrected in front of the whole class.",["being","to being","been","be"],"بعد like يأتي v-ing، ومجهولُه being + p.p."),
S("pass","Candidates ___ to arrive thirty minutes before the test.",["are supposed","are supposing","did suppose","are suppose"],"‏be supposed to + مصدرٌ = من المفترضِ أن، وهي صيغةُ مجهولٍ ثابتة."),
S("pass","By Friday all the results ___ announced.",["will have been","will have being","will be been","have been being"],"مجهولُ المستقبلِ التامّ: will have been + p.p."),
S("pass","It ___ that the test format will change next year.",["is said","has said","is saying","was saying"],"‏it is said that = يُقال إنّ، مجهولٌ بفاعلٍ مجهول."),
S("pass","The building ___ to be more than a hundred years old.",["is believed","has believed","is believing","was believing"],"‏be believed to + مصدرٌ = يُعتقَد أنّه."),
S("pass","The meeting ___ off because of the weather.",["was called","is call","was call","has call"],"الأفعالُ المركّبةُ تُبنى للمجهولِ كاملةً: was called off."),
S("pass","We ___ to repeat the whole section after the interruption.",["were made","were make","are make","were making"],"‏make في المجهولِ تأخذ to: were made to repeat، وفي المعلومِ بلا to."),
S("pass","She ___ her essay checked by the teacher before she submitted it.",["had","was","has been","did"],"‏have + مفعولٌ + التصريفُ الثالثُ = يجعل الأمرَ يُفعَل له."),
S("pass","The notes ___ by the teacher were much clearer than mine.",["written","wrote","writing","were written"],"اختصارُ جملةِ الوصلِ المجهولة: which were written ⇒ written."),
S("pass","The questions ___ from the old booklet were the easiest.",["taken","took","taking","were taken"],"‏which were taken ⇒ taken، ولا يصحُّ فعلان مُسنَدان في جملةٍ واحدة."),
S("pass","The examination hall ___ on the second floor.",["is located","was locating","is locating","has located"],"‏be located وصفُ موضعٍ ثابتٍ بالمجهول."),
S("pass","The timetable ___ changed from next term.",["is going to be","is going to get","was going to be","is gone to be"],"مجهولُ going to: is going to be + p.p."),
S("pass","Before the renovation, this hall ___ as a library.",["was used","is using","was using","is used"],"ماضٍ مجهولٌ: was used as؛ وwas used to معناها معتادٌ على."),
S("pass","The old file ___ deleted; nobody had asked for that.",["should not have been","should not have being","should not be being","would not have been"],"مجهولُ الناقصِ التامِّ المنفيّ: should not have been + p.p."),
S("pass","___ corrected in front of others is unpleasant for any student.",["Being","To being","Been","Be"],"‏being + p.p. تصحُّ فاعلًا في أوّلِ الجملة."),
S("pass","There ___ no changes made to the schedule this week.",["were","was","have","are being"],"الخبرُ جمعٌ ⇒ there were، وmade اختصارُ which were made."),
S("pass","The form must be filled in ___ a black pen only.",["with","by","from","of"],"‏by للفاعل، وwith للأداة.")
);

/* ═══ ٤) روابط الزمن — Time Connectors (زيادة ٢) ═══ */
B.push(
S("time","___ had he sat down than the bell rang.",["No sooner","Hardly","As soon as","Immediately"],"‏no sooner ... than بناءٌ ثابت، وhardly تُقابَل بـwhen لا بـthan."),
S("time","___ had we started the section when the power failed.",["Hardly","No sooner","Soon","Immediately after"],"‏hardly ... when بناءٌ ثابتٌ مع قلبِ الترتيب: hardly had we."),
S("time","Please submit the form ___ Thursday at the latest.",["by","until","till","since"],"‏by لموعدٍ نهائيٍّ لحدثٍ واحد، وuntil لامتدادٍ حتى لحظة."),
S("time","The evening session runs ___ four to six every Tuesday.",["from","since","between","at"],"‏from ... to للمدّةِ بين وقتَين."),
S("time","___ he was leaving the hall, the examiner called his name.",["As","Until","By the time","Since"],"‏as = في أثناءِ أن، مثلُ while مع فعلٍ جارٍ."),
S("time","___ I open this file, I find a mistake I had not noticed.",["Every time","By the time","Until","Since"],"‏every time = كلّما، لعادةٍ تتكرّر مع كلِّ مرّة."),
S("time","___ you sit the test, start with the reading section.",["The next time","By the time","Until the time","Since the time"],"‏the next time = في المرّةِ القادمةِ التي."),
S("time","We revised the whole unit and ___ took a short quiz.",["afterwards","after","until","since"],"‏afterwards ظرفٌ يقف وحدَه، وafter رابطٌ يحتاج ما بعدَه."),
S("time","She marked the papers; ___, we prepared the hall.",["meanwhile","while","during","until"],"‏meanwhile ظرفٌ يقف وحدَه بين جملتَين، وwhile رابطٌ لا يُفصَل بفاصلة."),
S("time","First read the whole question, ___ look at the options.",["then","than","that","when"],"‏then للترتيب، وthan للمقارنة — واللبسُ بينهما من أكثرِ ما يقع."),
S("time","He sat the official test three months ___.",["ago","before","since","past"],"‏ago بعد المدّةِ للماضي من الآن، وbefore تحتاج نقطةً سابقة."),
S("time","You may keep the book ___ you need it.",["as long as","as far as","as soon as","as much as"],"‏as long as = طُولَ ما، للمدّةِ المشروطة."),
S("time","___ the announcement, the hall became completely silent.",["Following","Follow","Followed","To follow"],"‏following + اسمٌ = بعدَ، وهي صيغةٌ ظرفيّةٌ ثابتة."),
S("time","___ finishing the first section, he checked the clock.",["On","At","In","With"],"‏on + v-ing = فورَ أن."),
S("time","All answers must be uploaded ___ midnight.",["no later than","no later that","not later than","no sooner than"],"‏no later than = في موعدٍ لا يتجاوز؛ وno sooner than معناها لا قبل."),
S("time","___, he has sat four full mock tests this month.",["So far","So long","By far","Until now that"],"‏so far = حتى الآن؛ وby far لتقويةِ المقارنة."),
S("time","The official results usually arrive ___ two weeks.",["within","since","until","for"],"‏within + مدّةٌ = في غضون."),
S("time","He stayed completely calm ___ the whole session.",["throughout","while","since","by"],"‏throughout + اسمٌ = طُولَ، وwhile تحتاج جملة."),
S("time","The short break is ___ ten and half past ten.",["between","from","among","within"],"‏between A and B لنقطتَين، وamong لثلاثةٍ فأكثر."),
S("time","He apologized at once, but ___ the examiner had already left.",["by then","by that","until then","since then"],"‏by then = مع ذلك الوقت، وتناسب الماضيَ التامَّ قبلَها.")
);

/* ═══ ١٥) ترتيب الجملة واكتشاف الخطأ — Word Order / Error ID (زيادة ٢) ═══ */
B.push(
S("order","Choose the best word order: is / could you tell me / the examination hall / where",["Could you tell me where the examination hall is?","Could you tell me where is the examination hall?","Could you tell me the examination hall where is?","Where could you tell me is the examination hall?"],"السؤالُ المضمَّنُ يأخذ ترتيبَ الخبر: where + فاعلٌ + فعل، لا ترتيبَ السؤالِ المباشر."),
S("order","Choose the best word order: up / I / it / looked / in the dictionary",["I looked it up in the dictionary.","I looked up it in the dictionary.","I it looked up in the dictionary.","I looked up in the dictionary it."],"الضميرُ يقع بين الفعلِ وحرفِه في الأفعالِ المركّبةِ المنفصلة: looked it up."),
S("order","Choose the best word order: such a clear explanation / never / I / have / seen",["Never have I seen such a clear explanation.","Never I have seen such a clear explanation.","Never seen I have such a clear explanation.","I never have seen such a clear explanation."],"إذا تقدّم ظرفُ النفيِ (never, rarely, seldom) انقلبَ الترتيب: never + مساعدٌ + فاعل."),
S("order","She passed the first section, and ___.",["so did her brother","so her brother did","so does her brother","also did her brother"],"‏so + مساعدٌ + فاعلٌ للموافقةِ في الإيجاب، ويطابق زمنَ الجملةِ الأولى."),
S("order","I did not finish the last page, and ___.",["neither did he","neither he did","nor he did","either did he"],"‏neither + مساعدٌ + فاعلٌ للموافقةِ في النفي."),
S("order","You have checked all your answers, ___?",["haven't you","didn't you","don't you","aren't you"],"السؤالُ الذيليُّ يأخذ مساعدَ الجملةِ نفسَه منفيًّا: have ⇒ haven't you."),
S("order","They ___ agreed to repeat the whole section.",["all","all of","every","each of"],"‏all تتبع الضميرَ مباشرةً: they all agreed؛ وall of تحتاج اسمًا معرَّفًا بعدَها."),
S("order","Identify the incorrect part: Each of / the students / have / booklets.",["have","Each of","the students","booklets"],"‏each of + جمعٍ يأخذ فعلًا مفردًا: has."),
S("order","Identify the incorrect part: Despite / he was tired, / he finished / everything.",["Despite","he was tired,","he finished","everything"],"‏despite + اسمٌ أو v-ing؛ ومع الجملةِ نقول although."),
S("order","Identify the incorrect part: She has / much / friends / in that class.",["much","She has","friends","in that class"],"‏friends معدودٌ جمعٌ ⇒ many لا much."),
S("order","Identify the incorrect part: I prefer / reading than / writing essays / in English.",["reading than","I prefer","writing essays","in English"],"‏prefer A to B لا prefer A than B."),
S("order","Identify the incorrect part: He is / interesting / in grammar / rules.",["interesting","He is","in grammar","rules"],"من يشعر يوصَف بـ-ed: interested in."),
S("order","Identify the incorrect part: The both / answers / were acceptable / today.",["The both","exam answers","were acceptable","today morning"],"‏both لا تُعرَّف بـthe قبلَها: both answers أو both of the answers."),
S("order","Identify the incorrect part: It depends / of the / difficulty / of the passage.",["of the","It depends","difficulty","of the passage"],"‏depend on لا depend of."),
S("order","Identify the incorrect part: He succeeded / to pass / the test / last month.",["to pass","He succeeded","the test","last month"],"‏succeed تأخذ in + v-ing لا المصدرَ بـto: succeeded in passing."),
S("order","Identify the incorrect part: Let me / to check / the second / long paragraph.",["to check","Let me","the second","long paragraph"],"بعد let يأتي المصدرُ بلا to: let me check."),
S("order","Identify the incorrect part: There is / five minutes / left before / the bell.",["There is","five minutes","left before","the bell"],"الخبرُ جمعٌ ⇒ there are five minutes."),
S("order","Identify the incorrect part: One of / my friend / failed / the first section.",["my friend","One of","failed","the first section"],"‏one of + جمعٍ معرَّف: one of my friends."),
S("order","Identify the incorrect part: I have / a good news / for you this / morning.",["a good news","I really have","for you this","morning before class"],"‏news غيرُ معدودٍ فلا تدخلها a: good news."),
S("order","Identify the incorrect part: He can / to answer / all the questions / in ten minutes.",["to answer","He can","all the questions","in ten minutes"],"بعد الفعلِ الناقصِ مصدرٌ بلا to: can answer.")
);

/* ═══ ٦) جمل الوصل — Relative Clauses (زيادة ٢) ═══ */
B.push(
S("rel","The committee, ___ meets once a month, approved the new timetable.",["which","who","whose","where"],"الهيئةُ شيءٌ لا شخص، وجملةُ الوصلِ غيرُ المحدِّدةِ بعد الفاصلةِ تأخذ which."),
S("rel","My notes, ___ were in the bag, got wet in the rain.",["which","that","who","whose"],"بعد الفاصلةِ لا تصحُّ that في جملةِ الوصل ⇒ which."),
S("rel","The teacher with ___ I studied last year has retired.",["whom","who","that","which"],"بعد حرفِ الجرِّ مباشرةً تأتي whom لا who ولا that."),
S("rel","This is a method the details ___ have never been published.",["of which","of whom","whose of","which of"],"للأشياءِ نقول the details of which؛ وwhose تتقدّم على موصوفِها لا تتأخّر عنه."),
S("rel","A room ___ windows face north stays cool all day.",["whose","which","that","of which"],"‏whose تصحُّ للأشياءِ أيضًا بمعنى «الذي نوافذُه»."),
S("rel","I still do not understand ___ he meant by that answer.",["what","that","which","who"],"‏what = ما، وتحمل موصوفَها معها؛ وthat تحتاج اسمًا سابقًا."),
S("rel","He finished the section ten minutes early, ___ surprised the examiner.",["which","that","what","who"],"‏which تعود على الجملةِ كلِّها بعد الفاصلة، وthat لا تفعل."),
S("rel","The students ___ in the front row finished first.",["sitting","sat","who sitting","which sat"],"اختصارُ جملةِ الوصل: who were sitting ⇒ sitting."),
S("rel","The questions ___ from the old booklet were much easier.",["taken","took","taking","that taking"],"اختصارُ المجهول: which were taken ⇒ taken."),
S("rel","___ finishes the paper first may leave the hall quietly.",["Whoever","Whomever","Whatever","Whichever"],"‏whoever = من، وهي فاعلُ finishes فلا تصحُّ whomever."),
S("rel","___ you write in the booklet must be in pen.",["Whatever","Whoever","Whichever","However"],"‏whatever = أيُّ شيءٍ، والمكتوبُ شيءٌ لا شخص."),
S("rel","Choose ___ option seems clearest to you.",["whichever","whatever","whoever","whomever"],"‏whichever للاختيارِ من عددٍ محدودٍ معلومٍ (الخيارات)."),
S("rel","He wrote ten essays, ___ were excellent.",["many of which","many of them","many of who","which of many"],"بعد الفاصلةِ: كمٌّ + of which؛ وof them تحتاج and أو فاصلةً منقوطة."),
S("rel","Two students were absent, ___ had informed the teacher.",["neither of whom","neither of them","neither of which","either of whom"],"الأشخاصُ ⇒ whom، واثنان ⇒ neither لا none."),
S("rel","He is one of the students who ___ hardest in the class.",["work","works","working","is working"],"الفعلُ في جملةِ الوصلِ يطابق students الجمعَ لا one."),
S("rel","Anyone who ___ late will wait outside until the break.",["arrives","arrive","arriving","is arrive"],"‏anyone مفردٌ ⇒ arrives."),
S("rel","This is the student ___ I helped with the passive yesterday.",["whom","who he","that him","which"],"المفعولُ ⇒ whom، ولا يُعاد الضميرُ بعدَها."),
S("rel","The reason ___ he withdrew was never explained.",["for which","of which","in which","by which"],"‏the reason for which = السببُ الذي من أجلِه، وwhy تؤدّيها."),
S("rel","The library, ___ I spent most of last term, has been closed.",["in which","on which","where in","that in"],"حرفُ الجرِّ + which للمكان: in which = where."),
S("rel","Those ___ names appear on the list should come forward.",["whose","who","whom","which"],"‏whose للملكيّة: الذين أسماؤهم.")
);

/* ═══ ٢) أزمنة الماضي — Past Tenses (زيادة ٢) ═══ */
B.push(
S("past","Every summer we ___ visit our grandfather in Taif.",["would","will","are","have"],"‏would للعادةِ الماضيةِ المتكرّرة، مثلُ used to."),
S("past","The answer was obvious, so I ___ to look it up.",["did not need","did not needed","had not need","was not need"],"‏did not need to = لم أحتج أصلًا."),
S("past","It was the first time he ___ a full model in one sitting.",["had sat","will sit","has sat","was sitting"],"بعد it was the first time يأتي الماضي التامّ."),
S("past","I wish I ___ the instructions before I started.",["had read","will read","have read","would read"],"‏wish عن ماضٍ فائتٍ ⇒ الماضي التامّ."),
S("past","If only he ___ revising a week earlier!",["had started","will start","has started","would start"],"‏if only للتحسُّرِ على ماضٍ ⇒ had + p.p."),
S("past","He ___ losing his pencil before every single test.",["was always","always was","has always been","always"],"‏was + always + v-ing للعادةِ المزعجةِ المتكرّرةِ في الماضي."),
S("past","By then she ___ the whole unit twice.",["had revised","will revise","has revised","was revising"],"‏by then نقطةٌ في الماضي سبقَها الحدث ⇒ الماضي التامّ."),
S("past","He ___ down on the bench for a short rest.",["lay","laid","lied","lain"],"ماضي lie (يستلقي) هو lay؛ وlaid ماضي lay (يضع)، وlied ماضي lie (يكذب)."),
S("past","She ___ her hand to ask about the second option.",["raised","rose","risen","raise"],"‏raise تأخذ مفعولًا وماضيها raised؛ وrose ماضي rise بلا مفعول."),
S("past","The bell ___ before I had finished the last page.",["rang","rung","ringed","ring"],"ماضي ring هو rang، وrung تصريفٌ ثالث."),
S("past","I ___ never ___ such a long passage before that day.",["had / seen","have / seen","did / see","was / seeing"],"‏before that day نقطةٌ في الماضي ⇒ الماضي التامُّ المنفيّ."),
S("past","He ___ in Abha in 2008 and moved to Riyadh as a child.",["was born","did born","is born","has born"],"‏be born مجهولٌ دائمًا، وبزمنٍ ماضٍ معلومٍ ⇒ was born."),
S("past","___ you check your answers before you handed in the booklet?",["Did","Were","Have","Had"],"سؤالُ الماضي البسيط: Did + فاعلٌ + مصدر."),
S("past","However hard he tried, he ___ not solve the last item.",["could","can","will","shall"],"ماضي can هو could."),
S("past","We ___ leave the hall before the results were announced.",["had to","did must","have to","must to"],"ماضي must هو had to."),
S("past","He ___ two full hours revising the passive yesterday.",["spent","spend","was spending","has spent"],"‏spend + مدّةٌ + v-ing، وبزمنٍ ماضٍ منتهٍ ⇒ spent."),
S("past","It ___ him almost an hour to finish the reading section.",["took","take","was taking","has taken"],"‏it took + شخصٌ + مدّةٌ + to + مصدر."),
S("past","___ three spelling mistakes on the very first page.",["There were","There was","It were","There have"],"الخبرُ جمعٌ في زمنٍ ماضٍ ⇒ there were."),
S("past","The session ___ at eight and ended at half past nine.",["began","begun","begin","was beginning"],"ماضي begin هو began، وbegun تصريفٌ ثالث."),
S("past","He ___ to the centre yesterday to collect the certificate.",["went","has gone","going","had gone"],"‏yesterday زمنٌ ماضٍ منتهٍ ⇒ الماضي البسيط.")
);

/* ═══ صيغةُ السؤالِ — زِيدت في ١٨ ديسمبرَ ٢٠٢٦ ══════════════════════
   ورقةُ مدرسةِ حسنٍ كان فيها ثلاثةُ بنودٍ بصيغةِ السؤال (١٤ · ١٦ · ١٨)
   فاختارَ «none» في الثلاثةِ كلِّها — وهو أوضحُ ما في تشخيصِه: العطبُ
   في صدرِ السؤالِ بـhave/has لا في التصريفِ الثالث.

   ثمّ قِيس البنكُ على ذلك فإذا ٤٢ بندًا من ١٠٤٤ جذعُها سؤالٌ = ٤٪،
   وورقةُ مدرستِه ثلاثةٌ من عشرين = ١٥٪. فنحن ندرّبه في ٩٦٪ من بنودِنا
   على الصيغةِ الخبريّةِ، ونتركه يسقط في الشكلِ الذي يسقط فيه.

   فزِيدت هنا أربعةٌ وأربعون بندًا جذعُها سؤالٌ: صدرُ المساعدِ
   (Have/Has · Do/Does · Did · Had · Was/Were · Will)، والسؤالُ
   المضمَّن، والسؤالُ الذيليّ، وقلبُ الترتيبِ بعد النفي. ومعها ستّةَ
   عشرَ بندًا في too/enough — وهو البابُ الأوّلُ في دليلِ قياسٍ الشائعِ
   وعندنا منه اثنا عشرَ بندًا في البنكِ كلِّه. */
B.push(
/* ── صدرُ السؤالِ: الحاضرُ التامّ ── */
S("pres","___ the technician repaired the lift yet?",["Has","Have","Did","Is"],"‏the technician مفرَدٌ ⇐ Has + فاعلٌ + تصريفٌ ثالث، وyet تُلزِم الحاضرَ التامّ."),
S("pres","___ your parents arrived from Jeddah?",["Have","Has","Did","Are"],"‏your parents جمعٌ ⇐ Have + فاعلٌ + تصريفٌ ثالث."),
S("pres","___ anyone seen my notebook this morning?",["Has","Have","Did","Does"],"‏anyone يُعامَل معاملةَ المفرَد ⇐ Has + تصريفٌ ثالث."),
S("pres","Has the committee ___ its decision?",["announced","announce","announcing","announces"],"بعد has يأتي التصريفُ الثالثُ لا المصدرُ ولا المضارع."),
S("pres","Have the results ___ out yet?",["come","came","coming","comes"],"بعد have يأتي التصريفُ الثالث، وتصريفُ come الثالثُ come نفسُه."),
S("pres","How long ___ she worked at the clinic?",["has","does","is","did"],"‏?how long عن مدّةٍ ما زالت جاريةً ⇐ has + تصريفٌ ثالث."),
S("pres","___ you ever been to Abha?",["Have","Did","Are","Do"],"‏ever مع تجربةِ العمر ⇐ Have you ever been."),
S("pres","Why ___ the engineer not signed the form?",["has","did","is","does"],"الصيغةُ حاضرٌ تامٌّ منفيٌّ في سؤال: why has … not signed."),
S("pres","___ it stopped raining outside?",["Has","Have","Did","Is"],"‏it مفرَدٌ ⇐ Has + تصريفٌ ثالث."),
S("pres","___ your brother finished his assignment?",["Has","Have","Did","Does"],"‏your brother مفرَدٌ ⇐ Has، وبعدها التصريفُ الثالث."),
/* ── صدرُ السؤالِ: مساعداتٌ أخرى ── */
S("past","___ the delivery arrive before noon?",["Did","Does","Has","Was"],"سؤالُ الماضي البسيط: Did + فاعلٌ + مصدرٌ مجرَّد."),
S("past","___ they already left when you called?",["Had","Did","Have","Were"],"سؤالُ الماضي التامّ: Had + فاعلٌ + تصريفٌ ثالث."),
S("past","What ___ you doing when the power went off?",["were","did","have","are"],"الماضي المستمرُّ في سؤال: were + فاعلٌ + v-ing."),
S("past","Did the committee ___ the report last week?",["review","reviewed","reviews","reviewing"],"بعد did يأتي المصدرُ المجرَّدُ لا الماضي."),
S("past","Where ___ the keys when you last saw them?",["were","was","did","have"],"‏the keys جمعٌ ⇐ were."),
S("pres","___ this machine need oil every month?",["Does","Do","Is","Has"],"‏this machine مفرَدٌ في المضارعِ البسيط ⇐ Does + مصدرٌ مجرَّد."),
S("pres","___ the workers use the side entrance?",["Do","Does","Is","Has"],"‏the workers جمعٌ ⇐ Do + مصدرٌ مجرَّد."),
S("pres","Does the library ___ on Fridays?",["open","opens","opened","opening"],"بعد does يأتي المصدرُ المجرَّدُ بلا s."),
S("modal","___ I borrow your calculator for a minute?",["May","Do","Am","Have"],"طلبُ الإذنِ بأدبٍ ⇐ May I + مصدر."),
S("modal","___ you mind closing the door?",["Would","Do you would","Are","Have"],"طلبٌ مهذَّبٌ ثابتُ الصيغة: Would you mind + v-ing."),
S("modal","___ we have to bring our own tools?",["Do","Are","Have","Must"],"‏have to في السؤالِ تأخذ do/does/did."),
S("pass","___ the results announced on the website?",["Were","Did","Have","Was"],"‏the results جمعٌ، والمجهولُ في الماضي ⇐ Were + تصريفٌ ثالث."),
S("pass","___ the room cleaned every evening?",["Is","Does","Has","Did"],"مجهولٌ في المضارعِ البسيط ⇐ Is + تصريفٌ ثالث."),
S("pass","Has the bridge ___ since the flood?",["been repaired","had repaired","being repaired","be repaired"],"المجهولُ في الحاضرِ التامّ: has been + تصريفٌ ثالث."),
S("count","How ___ luggage are you taking with you?",["much","many","few","a few"],"‏luggage غيرُ معدودٍ ⇐ how much."),
S("count","How ___ attempts did he make before it worked?",["many","much","little","a little"],"‏attempts معدودٌ جمعٌ ⇐ how many."),
S("sva","___ either of the printers working today?",["Is","Are","Do","Have"],"‏either of يُعامَل معاملةَ المفرَد ⇐ Is."),
S("sva","___ there any chairs left in the hall?",["Are","Is","Have","Does"],"‏chairs جمعٌ ⇐ Are there."),
/* ── السؤالُ المضمَّنُ: ترتيبُ الخبرِ لا السؤال ── */
S("order","Could you tell me where ___ ?",["the office is","is the office","does the office","is an office"],"السؤالُ المضمَّنُ يأخذ ترتيبَ الخبر: فاعلٌ ثمّ فعل."),
S("order","I wonder why ___ so early.",["he left","did he leave","he did leave","left he"],"السؤالُ المضمَّنُ بلا do/did وبترتيبِ الخبر."),
S("order","Do you know when ___ ?",["the bus arrives","does the bus arrive","the bus does arrive","arrives the bus"],"بعد when المضمَّنةِ يأتي الفاعلُ ثمّ الفعلُ بلا مساعد."),
S("order","She asked me how much ___ .",["the repair cost","did the repair cost","cost the repair","the repair did cost"],"سؤالٌ مضمَّنٌ منقول ⇐ ترتيبُ الخبر."),
/* ── السؤالُ الذيليُّ ── */
S("order","You have finished the form, ___ ?",["haven't you","didn't you","don't you","aren't you"],"الذيلُ يأخذ مساعدَ الجملةِ نفسَه منفيًّا: have ⇐ haven't you."),
S("order","He didn't call you yesterday, ___ ?",["did he","didn't he","does he","has he"],"الجملةُ منفيّةٌ فالذيلُ مثبَتٌ بالمساعدِ نفسِه: did he."),
S("order","They are waiting outside, ___ ?",["aren't they","don't they","isn't it","haven't they"],"المساعدُ are ⇐ الذيلُ aren't they."),
S("order","Let's start now, ___ ?",["shall we","will we","don't we","shan't we"],"ذيلُ let's ثابت: shall we."),
/* ── قلبُ الترتيبِ بعد النفيِ وما شابهه ── */
S("order","Rarely ___ such a careful piece of work.",["have I seen","I have seen","I did saw","did I saw"],"‏rarely في الصدرِ تقلب الترتيب: مساعدٌ + فاعلٌ + تصريفٌ ثالث."),
S("order","Not only ___ the form, but he also signed it.",["did he read","he has read","he did read","read he has"],"‏not only في الصدرِ تقلب الترتيب: did + فاعلٌ + مصدر."),
S("order","No sooner ___ than the lights went out.",["had we sat down","we had sat down","we were sat down","did we sat down"],"‏no sooner … than تقلب الترتيبَ بالماضي التامّ."),
S("order","So ___ the queue that we left.",["long was","was long","long it was","it was long"],"‏so + صفةٌ في الصدرِ تقلب الترتيب: so long was the queue."),
S("order","Which sentence is a correct question?",["Where did you put the receipt?","Where you did put the receipt?","Where did you put the receipt.","Where you have put the receipt?"],"سؤالُ الماضي: أداةٌ + did + فاعلٌ + مصدرٌ + علامةُ استفهام."),
S("order","Which sentence is written correctly?",["Has she ever flown to Cairo?","Has she ever flew to Cairo?","Did she ever flown to Cairo?","She has ever flown to Cairo?"],"بعد has يأتي التصريفُ الثالثُ flown، والسؤالُ يبدأ بالمساعد."),
S("rep","He asked whether ___ the documents.",["I had received","did I receive","had I received","I did receive"],"السؤالُ المنقولُ يأخذ ترتيبَ الخبرِ ويتراجع زمنُه."),
S("rep","She wanted to know what time ___ .",["the session started","did the session start","started the session","the session did start"],"منقولٌ مضمَّنٌ ⇐ ترتيبُ الخبرِ بلا do/did."),
S("time","___ you press the switch, the fan starts.",["As soon as","As soon that","So soon as","Soon as that"],"‏as soon as تربط جملتين كاملتين."),
/* ── too / enough ── */
S("advb","The sand was ___ hot to walk on barefoot.",["too","very much","enough","so much"],"‏too + صفةٌ + to تدلّ على مانعٍ: حارٌّ لدرجةِ المنع."),
S("advb","The rope was not strong ___ to hold the load.",["enough","too","very","much"],"‏enough تأتي بعد الصفةِ: strong enough."),
S("advb","He spoke ___ quietly for us to hear him.",["too","enough","very","so"],"‏too + ظرفٌ + for + مفعولٌ + to: بهدوءٍ يمنع السماع."),
S("advb","Which sentence is correct?",["She is old enough to drive.","She is enough old to drive.","She is too old enough to drive.","She is enough to old drive."],"‏enough بعد الصفةِ لا قبلَها."),
S("advb","The box was light ___ for a child to lift.",["enough","too","so","much"],"‏enough بعد الصفةِ، و‏for + مفعولٌ + to."),
S("advb","It was ___ late to change the booking.",["too","enough","very much","many"],"‏too + صفةٌ + to للمانع، وvery لا تُفيد المنع."),
S("count","There were ___ chairs, so some guests stood.",["too few","too little","too much","quite enough"],"‏chairs معدودٌ والنقصُ يُقال too few."),
S("count","We added ___ salt to the soup and spoiled it.",["too much","too many","quite enough","a few"],"‏salt غيرُ معدودٍ والزيادةُ تُقال too much."),
S("count","There are ___ applicants for only three places.",["too many","too much","quite enough","a little"],"‏applicants معدودٌ جمعٌ والزيادةُ too many."),
S("count","We don't have ___ time to finish today.",["enough","too","many","a few"],"‏enough قبل الاسمِ: enough time."),
S("count","Which sentence is correct?",["There is too much traffic today.","There are too much traffic today.","There is too many traffic today.","There is enough much traffic today."],"‏traffic غيرُ معدودٍ ⇐ is + too much."),
S("count","He bought ___ bread for the whole week.",["enough","too many","a few","several"],"‏bread غيرُ معدودٍ، وenough تأتي قبل الاسم."),
S("advb","The question was ___ difficult that nobody answered.",["so","too","enough","very"],"‏so + صفةٌ + that للنتيجة، وtoo تُتبَع بـto لا بـthat."),
S("advb","Which sentence is correct?",["The tea is too hot to drink.","The tea is too hot to drink it.","The tea is too much hot to drink.","The tea is hot too to drink."],"في بناءِ too … to لا يُعاد المفعولُ بعد الفعل."),
S("count","Are there ___ copies for everyone?",["enough","too","much","a little"],"‏enough قبل الاسمِ المعدودِ الجمع."),
S("advb","She did not run fast ___ to catch the bus.",["enough","too","so","very"],"‏enough بعد الظرفِ: fast enough.")
);

B.push(
S("pres","___ the new timetable been posted on the board?",["Has","Have","Did","Was"],"‏the timetable مفرَدٌ ⇐ Has been (مجهولٌ في الحاضرِ التامّ)."),
S("pres","___ the children had their lunch?",["Have","Has","Did","Are"],"‏children جمعٌ شاذٌّ ⇐ Have + تصريفٌ ثالث."),
S("pres","How many pages ___ you written so far?",["have","did","are","do"],"‏so far تُلزِم الحاضرَ التامّ ⇐ have you written."),
S("pres","___ he been waiting long?",["Has","Have","Did","Was"],"‏he مفرَدٌ ⇐ Has been + v-ing."),
S("pres","Who ___ taken my pen?",["has","have","did","does"],"‏who فاعلٌ مفرَدُ المعنى هنا ⇐ has taken."),
S("pres","___ the shop opened yet, or is it still closed?",["Has","Have","Did","Is"],"‏yet مع الحاضرِ التامّ، وthe shop مفرَدٌ ⇐ Has."),
S("pres","What ___ happened to the second copy?",["has","have","did","is"],"‏what مفرَدٌ في المعنى هنا ⇐ has happened."),
S("pres","___ you finished, or do you need more time?",["Have","Has","Did","Are"],"‏you تأخذ have دائمًا في الحاضرِ التامّ."),
S("pres","___ the driver taken the parcel already?",["Has","Have","Did","Was"],"‏already مع الحاضرِ التامّ، والفاعلُ مفرَدٌ ⇐ Has."),
S("pres","___ it rained here since Monday?",["Has","Have","Did","Was"],"‏since مع الحاضرِ التامّ، وit مفرَدٌ ⇐ Has."),
S("past","___ you see who closed the gate?",["Did","Have","Were","Do"],"حدثٌ ماضٍ منتهٍ ⇐ Did + مصدرٌ مجرَّد."),
S("past","Where ___ the meeting held last Thursday?",["was","did","has","were"],"مجهولٌ في الماضي والفاعلُ مفرَدٌ ⇐ was held."),
S("past","___ anyone told him before the meeting started?",["Had","Did","Has","Was"],"سابقٌ على حدثٍ ماضٍ ⇐ Had + تصريفٌ ثالث."),
S("past","How ___ the fire start?",["did","was","has","does"],"سؤالُ الماضي البسيط ⇐ did + مصدرٌ مجرَّد."),
S("past","___ the two of you working together then?",["Were","Was","Did","Have"],"‏the two of you جمعٌ ⇐ Were + v-ing."),
S("modal","___ the door be locked at night?",["Should","Does","Has","Is should"],"ناقصٌ في السؤالِ: Should + فاعلٌ + be + تصريفٌ ثالث."),
S("modal","___ he able to finish before sunset?",["Was","Did","Has","Could he was"],"‏be able to في الماضي ⇐ Was he able to."),
S("modal","___ I have to repeat the whole unit?",["Do","Am","Have","Must"],"‏have to في سؤالِ المضارع ⇐ Do I have to."),
S("pass","When ___ the results be announced?",["will","are","have","did"],"المجهولُ في المستقبل ⇐ will be + تصريفٌ ثالث."),
S("pass","___ these forms signed by the manager?",["Are","Is","Does","Has"],"‏these forms جمعٌ ⇐ Are + تصريفٌ ثالث."),
S("pass","Was the sample ___ before it was sent?",["tested","test","testing","tests"],"بعد was في المجهولِ يأتي التصريفُ الثالث."),
S("count","How much ___ is left in the tank?",["fuel","fuels","a fuel","many fuel"],"‏fuel غيرُ معدودٍ فلا يُجمَع ولا يأخذ a."),
S("count","How many ___ did the shop receive?",["orders","order","ordering","an order"],"‏how many تُتبَع بجمعٍ معدود."),
S("sva","___ each of the files been checked?",["Has","Have","Did","Are"],"‏each of يُعامَل معاملةَ المفرَد ⇐ Has been."),
S("sva","___ the news been confirmed?",["Has","Have","Did","Were"],"‏news غيرُ معدودٍ ويأخذ مفرَدًا ⇐ Has."),
S("rel","Do you know the man ___ repaired the pump?",["who","which","whose","where"],"الموصوفُ عاقلٌ وفاعلٌ ⇐ who."),
S("order","Which question is correctly formed?",["How long has he been here?","How long he has been here?","How long has been he here?","How long he did been here?"],"الترتيب: أداةٌ + مساعدٌ + فاعلٌ + تصريفٌ ثالث."),
S("order","Which question is correctly formed?",["Why didn't they answer?","Why they didn't answer?","Why didn't answered they?","Why not they answered?"],"‏why + مساعدٌ منفيٌّ + فاعلٌ + مصدرٌ مجرَّد."),
S("order","Which sentence is correct?",["I don't know what he wants.","I don't know what does he want.","I don't know what wants he.","I don't know what he does want."],"السؤالُ المضمَّنُ بترتيبِ الخبرِ بلا do/does."),
S("order","Tell me when ___ .",["the session ends","does the session end","ends the session","the session does end"],"مضمَّنٌ ⇐ فاعلٌ ثمّ فعلٌ بلا مساعد."),
S("order","She hasn't replied yet, ___ ?",["has she","hasn't she","did she","does she"],"الجملةُ منفيّةٌ فالذيلُ مثبَتٌ بالمساعدِ نفسِه: has she."),
S("order","There is a spare key, ___ ?",["isn't there","isn't it","doesn't it","aren't there"],"ذيلُ there is هو isn't there."),
S("order","Seldom ___ a mistake like that.",["does he make","he has made","he does make","makes he does"],"‏seldom في الصدرِ تقلب الترتيب: does + فاعلٌ + مصدر."),
S("order","Only after the exam ___ his error.",["did he notice","he has noticed","he did notice","noticed he did"],"‏only after في الصدرِ تقلب الترتيب."),
S("rep","I asked him whether ___ the key.",["he had taken","had he taken","did he take","he did take"],"المنقولُ بترتيبِ الخبرِ وبتراجعِ الزمن."),
S("time","___ the alarm sounded, everyone stood up.",["The moment","At the moment of","In moment","The moment that was"],"‏the moment تعمل عمل as soon as فتربط جملتين."),
S("advb","Is the hall large ___ for sixty people?",["enough","too","so","very"],"‏enough بعد الصفةِ: large enough."),
S("advb","The print was ___ small for me to read.",["too","enough","so","very"],"‏too + صفةٌ + for + مفعولٌ + to."),
S("count","Did you bring ___ water for the trip?",["enough","too","many","a few"],"‏water غيرُ معدودٍ، وenough قبل الاسم."),
S("count","Were there ___ seats for all of them?",["enough","too","much","a little"],"‏enough قبل الاسمِ المعدودِ الجمع.")
);

/* ═══ زيادةُ ٢٢ ديسمبرَ ٢٠٢٦ — أبوابُ جرعةِ فهدٍ التي جفَّ رصيدُها ═══════
   قِيس بنكُ فهدٍ هذا اليومَ بابًا بابًا (الطازجُ = ما لم يبلغ حدَّ
   العرضَين في سجلِّه هو):
     Verb + to / ing / base   ٠ من ٤٧      If Conditions      ١ من ٤٧
     Modal Auxiliaries        ٦ من ٥٣      Time Connectors    ٧ من ٦٩
     Relative Clauses         ٩ من ٦٨
   والنافذةُ لا تفتح بابًا دون عشرينَ بندًا طازجًا (GD_MIN_FRESH)، فهذه
   الخمسةُ كانت تُتجاوَز في صمتٍ — وهي أوائلُ ترتيبِه: الربطُ الزمنيُّ
   ٤٥٪ والوصفيّةُ ٤٥٪ والناقصةُ ٤٥٪. أي أنّ جرعتَه كانت تُدرِّبه على
   المعدودِ والمضارعِ (٤٨٪ و٤٦٪) وتترك أضعفَ أبوابِه بلا تدريبٍ أصلًا.
   فزِيد عشرون بندًا لكلٍّ منها: أربعُ جلساتٍ لكلِّ بابٍ على الأقلّ. */
B.push(
/* ═══ الفعل الثاني ═══ */
S("vform","He promised ___ the form before Thursday.",["to send","on sending","for sending","to sending"],"‏promise + to + مصدر."),
S("vform","Do you recall ___ the receipt in the folder?",["putting","to put","put","puts"],"التذكُّرُ بمعنى الاستحضارِ يُتبَع بالمصدرِ الصريح: recall + v-ing."),
S("vform","The manager allowed us ___ early.",["to leave","on leaving","for leaving","to leaving"],"‏allow + مفعولٌ + to + مصدر."),
S("vform","I am used to ___ with noise around me.",["working","work","to work","worked"],"‏be used to + v-ing: الاعتيادُ على حال."),
S("vform","We postponed ___ until Sunday.",["deciding","to decide","decide","decided"],"التأجيلُ يُتبَع بالمصدرِ الصريح: postpone + v-ing."),
S("vform","They risked ___ the whole session.",["losing","to lose","lose","lost"],"المخاطرةُ تُتبَع بالمصدرِ الصريح: risk + v-ing."),
S("vform","He seems ___ the point.",["to understand","on understanding","for understanding","to understanding"],"‏seem + to + مصدر."),
S("vform","Please remember ___ the lights.",["to switch off","on switching off","for switching off","to switching off"],"‏remember + to = تذكُّرُ واجبٍ لم يُفعَل بعد."),
S("vform","I regret ___ you that the seat is taken.",["to tell","on telling","for telling","to telling"],"‏regret + to + مصدرٌ لإبلاغِ خبرٍ الآن، وregret + v-ing للندمِ على ما مضى."),
S("vform","The children were made ___ their shoes.",["to remove","for removing","on removing","to removing"],"‏make في المجهولِ تستردُّ to: were made to + مصدر."),
S("vform","She kept ___ the same mistake.",["making","to make","make","made"],"‏keep + v-ing: الاستمرارُ على الفعل."),
S("vform","It is no use ___ about it now.",["complaining","to complain","complain","complained"],"لا جدوى من كذا: it is no use + v-ing."),
S("vform","We had better ___ now.",["leave","to leave","leaving","left"],"‏had better + مصدرٌ مجرَّدٌ بلا to."),
S("vform","He failed ___ the deadline.",["to meet","on meeting","for meeting","to meeting"],"‏fail + to + مصدر."),
S("vform","I would rather ___ at home tonight.",["stay","to stay","staying","stayed"],"‏would rather + مصدرٌ مجرَّد."),
S("vform","Imagine ___ in that queue for an hour.",["standing","to stand","stand","stood"],"التخيُّلُ يُتبَع بالمصدرِ الصريح: imagine + v-ing."),
S("vform","They encouraged him ___ again.",["to apply","on applying","for applying","to applying"],"‏encourage + مفعولٌ + to + مصدر."),
S("vform","She finished ___ the report at noon.",["writing","to write","write","wrote"],"الفراغُ من فعلٍ يُتبَع بالمصدرِ الصريح: finish + v-ing."),
S("vform","You need ___ twice before you sign.",["to read","on reading","for reading","to reading"],"‏need في الإثباتِ الشخصيِّ + to + مصدر."),
S("vform","He is capable of ___ the whole list.",["memorising","to memorise","memorise","memorised"],"بعد حرفِ الجرِّ of مصدرٌ صريحٌ: capable of + v-ing."),
/* ═══ الأفعال الناقصة ═══ */
S("modal","You ___ take an umbrella; it looks like rain.",["should","would","may not","can't"],"نصيحةٌ ⇐ should."),
S("modal","He ___ speak three languages when he was young.",["could","can","may","must"],"قدرةٌ في الماضي ⇐ could."),
S("modal","___ I borrow your pen for a moment?",["May","Will","Shall","Would"],"استئذانٌ ⇐ May I."),
S("modal","We ___ hurry; the gate closes in five minutes.",["must","may","could","would"],"ضرورةٌ عاجلةٌ ⇐ must."),
S("modal","She ___ be in the office; the lights are off.",["can't","mustn't","shouldn't","needn't"],"نفيُ الاستنتاجِ ⇐ can't be."),
S("modal","You ___ have waited; the form was already signed.",["needn't","mustn't","couldn't","shouldn't"],"‏needn't have + تصريفٌ ثالث: فعلَ ما لا لزومَ له."),
S("modal","He ___ have taken the early bus; he was here at seven.",["must","should","can","would"],"استنتاجٌ شبهُ يقينٍ عن الماضي ⇐ must have."),
S("modal","Students ___ not use a phone during the test.",["must","have","need","are"],"نهيٌ قاطعٌ ⇐ must not + مصدرٌ مجرَّد."),
S("modal","___ you mind if I opened the window?",["Would","Will","Should","May"],"استئذانٌ مؤدَّبٌ بصيغةِ الماضي ⇐ Would you mind."),
S("modal","I ___ rather you did not mention it.",["would","should","could","might"],"‏would rather + جملةٌ بالماضي للتفضيل."),
S("modal","You ___ to check the date before booking.",["ought","should","must","had"],"‏to بعد الفراغِ تُلزِم ought to وحدَها."),
S("modal","He ___ well have left already.",["may","can","shall","will"],"‏may well have + تصريفٌ ثالث: ترجيحٌ قويّ."),
S("modal","___ we start, or do you want to wait?",["Shall","Will","Do","Would"],"عرضٌ واستشارةٌ بالمتكلِّمين ⇐ Shall we."),
S("modal","You ___ not have carried it alone; I was there.",["should","must","can","will"],"لومٌ على ما مضى ⇐ should not have + تصريفٌ ثالث."),
S("modal","The letter ___ arrive tomorrow if we post it today.",["should","must","can","shall"],"توقُّعٌ مرجَّحٌ ⇐ should."),
S("modal","She ___ to have told us earlier.",["ought","should","must","had"],"‏ought to have + تصريفٌ ثالث، وto تعيّنها."),
S("modal","___ you be able to come on Friday?",["Will","Do","Shall","May"],"الاستقبالُ مع be able to ⇐ Will."),
S("modal","Nobody ___ enter without a pass.",["may","might","would","could"],"منعُ الإذنِ العامِّ ⇐ may not/may في الإثباتِ المقنَّن."),
S("modal","We ___ have to pay a fee next year.",["might","must","ought","should"],"احتمالُ لزومٍ في المستقبلِ ⇐ might have to."),
S("modal","He ___ be tired; he has been driving all day.",["must","can","may not","shouldn't"],"استنتاجٌ من قرينةٍ حاضرةٍ ⇐ must be."),
/* ═══ أدوات الربط الزمنيّة ═══ */
S("time","___ the bell rang, the hall emptied.",["As soon as","As soon that","So soon as","Soon as that"],"‏as soon as ثلاثُ كلماتٍ لا تُنقَص."),
S("time","I will wait here ___ you finish.",["until","since","by","during"],"‏until لنهايةِ انتظارٍ مستمرّ."),
S("time","___ the repairs, the road was closed.",["During","While","Although","When"],"‏During + اسمٌ، وWhile + جملة."),
S("time","He left ___ the meeting had ended.",["after","after that","afterwards","later than"],"‏after + جملةٌ كاملة، وافterwards ظرفٌ لا يربط."),
S("time","___ you are ready, we will begin.",["When","While","During","Since"],"‏When لنقطةِ بدءٍ مشروطةٍ بالزمن."),
S("time","She has not called ___ last Thursday.",["since","for","from","by"],"‏since + نقطةُ بدايةٍ في الماضي."),
S("time","___ he was reading, the power went out.",["While","During","Meanwhile","Although"],"‏While + جملةٌ ممتدّةٌ قطعَها حدثٌ قصير."),
S("time","We will leave ___ the rain stops.",["as soon as","as soon when","so soon as","as soon that"],"‏as soon as تربط جملتَين بلا فاصل."),
S("time","___ arriving, he asked for the file.",["On","In","At","By"],"‏on + v-ing بمعنى «فور أن»."),
S("time","The shop stays open ___ midnight.",["until","since","during","by"],"‏until لامتدادٍ إلى وقتٍ، وby لإنجازٍ قبلَه."),
S("time","___ the time we arrived, the gate was locked.",["By","Until","Since","During"],"‏by the time + جملةٌ: عند حلولِ ذلك الوقت."),
S("time","He waited ___ an hour before leaving.",["for","since","during","by"],"‏for + مدّةٌ معدودة."),
S("time","___ she finished the course, she found work.",["After","Afterwards","Later","Then"],"‏After + جملةٌ كاملة، والثلاثةُ الباقيةُ ظروفٌ لا تربط."),
S("time","___ the exam is over, we will travel.",["Once","During","Despite","Unless"],"‏Once بمعنى «متى ما» تربط جملتَين."),
S("time","Hardly had the train stopped ___ the doors opened.",["when","than","that","while"],"‏hardly … when قرينتان لا تُفارِق إحداهما الأخرى."),
S("time","No sooner had he sat down ___ the phone rang.",["than","when","that","then"],"‏no sooner … than قرينتان."),
S("time","I have not seen him ___ ages.",["for","since","from","during"],"‏for + مدّةٌ ولو كانت مبهمةً (ages)."),
S("time","___ finishing the test, check the page numbers.",["Before","Beforehand","Early","Prior"],"‏before + v-ing، والباقي ظروفٌ أو تحتاج to."),
S("time","He read the notice ___ signing it.",["before","before that","beforehand","previously"],"‏before + v-ing، ولا تربط الظروفُ فعلًا بفعل."),
S("time","___ the whole week she said nothing.",["Throughout","While","Although","Whenever"],"‏Throughout + اسمُ مدّةٍ بمعنى «طوالَ»."),
/* ═══ الجمل الوصفيّة ═══ */
S("rel","The book ___ I borrowed is on the shelf.",["that","what","who","whose"],"مفعولٌ غيرُ عاقلٍ ⇐ that، وwhat لا تقع وصفيّة."),
S("rel","The woman ___ answered the phone was helpful.",["who","which","whom","whose"],"فاعلٌ عاقلٌ ⇐ who."),
S("rel","Riyadh, ___ is the capital, lies inland.",["which","that","where","what"],"جملةٌ غيرُ مُعرِّفةٍ بين فاصلتَين ⇐ which، وthat ممنوعةٌ فيها."),
S("rel","The house ___ roof was damaged has been repaired.",["whose","which","that","who"],"ملكيّةٌ ⇐ whose + اسمٌ بلا أداةِ تعريف."),
S("rel","This is the shop ___ I bought the lamp.",["where","which","that","who"],"ظرفُ مكانٍ وبعده جملةٌ تامّةٌ ⇐ where."),
S("rel","The reason ___ he resigned is unclear.",["why","which","what","where"],"بعد reason نستعمل why."),
S("rel","The day ___ we arrived was very hot.",["when","which","what","where"],"ظرفُ زمانٍ بعد اسمِ زمانٍ ⇐ when."),
S("rel","Students ___ finish early may leave.",["who","which","whom","whose"],"فاعلٌ عاقلٌ جمعٌ ⇐ who."),
S("rel","The letter, ___ was sent in May, never arrived.",["which","that","what","who"],"غيرُ مُعرِّفةٍ بين فاصلتَين ⇐ which."),
S("rel","He is the only one ___ knows the password.",["who","which","whom","what"],"بعد the only one نستعمل who للعاقلِ الفاعل."),
S("rel","The man to ___ I spoke was the manager.",["whom","who","which","whose"],"بعد حرفِ الجرِّ المتقدِّمِ نستعمل whom."),
S("rel","Everything ___ he said was recorded.",["that","what","which","who"],"بعد everything نستعمل that لا what."),
S("rel","The car ___ was parked outside has gone.",["that","who","whose","what"],"فاعلٌ غيرُ عاقلٍ ⇐ that."),
S("rel","My uncle, ___ car you borrowed, is here.",["whose","which","who","whom"],"ملكيّةٌ لعاقلٍ ⇐ whose + اسم."),
S("rel","The village ___ he grew up has changed.",["where","which","that","what"],"مكانٌ وبعده جملةٌ تامّةٌ ⇐ where."),
S("rel","I met a girl ___ brother studies with me.",["whose","who","which","whom"],"ملكيّةٌ ⇐ whose + اسمٌ (brother)."),
S("rel","The office ___ we visited was closed.",["that","where","what","whose"],"‏visit فعلٌ متعدٍّ فالاسمُ مفعولُه ⇐ that لا where."),
S("rel","The hall was full, ___ surprised us.",["which","that","what","who"],"‏which تعود على الجملةِ كلِّها بعد فاصلة."),
S("rel","Anyone ___ wants a copy should ask.",["who","which","whom","whose"],"بعد anyone نستعمل who."),
S("rel","The period ___ the shop was closed cost them money.",["during which","on which","that in","during that"],"مدّةٌ تحتاج حرفَ جرٍّ قبل الموصول: during which."),
/* ═══ الشرط ═══ */
S("cond","If you heat ice, it ___.",["melts","will melt","melted","would melt"],"النوعُ الصفريُّ لحقيقةٍ ثابتةٍ: مضارعٌ بسيطٌ في الطرفَين."),
S("cond","If it rains tomorrow, we ___ indoors.",["will stay","have stayed","would stay","was staying"],"النوعُ الأوّل: if + مضارعٌ، والجوابُ will + مصدر."),
S("cond","If I were taller, I ___ reach the shelf.",["could","can","will","shall"],"النوعُ الثاني: الجوابُ would/could + مصدر."),
S("cond","If they had asked, we ___ them.",["would have helped","will have helped","would be helping","had been helping"],"النوعُ الثالث: would have + تصريفٌ ثالث."),
S("cond","___ you need help, call me.",["If","Unless","Although","Whether"],"شرطٌ مثبَتٌ ⇐ If."),
S("cond","If he ___ harder, he would pass.",["worked","works","will work","has worked"],"النوعُ الثاني: if + ماضٍ بسيط."),
S("cond","We will miss the flight ___ we leave now.",["unless","if","although","whether"],"‏unless = if not: لن نلحقَ إلّا أن نخرجَ الآن."),
S("cond","If the file ___ saved, the work is lost.",["is not","will not be","were not","had not been"],"النوعُ الأوّلُ/الصفريُّ: مضارعٌ بعد if ولو كان منفيًّا."),
S("cond","If I had known, I ___ differently.",["would have acted","will have acted","would be acting","had been acting"],"النوعُ الثالث: would have + تصريفٌ ثالث."),
S("cond","She would come ___ she were invited.",["if","unless","although","whether"],"جوابُ النوعِ الثاني يتقدّم، وif تُدخِل شرطَه."),
S("cond","If you ___ me earlier, I could have come.",["had told","have told","are telling","would tell"],"النوعُ الثالث: if + had + تصريفٌ ثالث."),
S("cond","The plant dies if it ___ water.",["does not get","will not get","did not get","had not got"],"النوعُ الصفريُّ: مضارعٌ بسيطٌ في الطرفَين."),
S("cond","If the road is closed, we ___ the long way.",["will take","have taken","would take","was taking"],"النوعُ الأوّل: will + مصدرٌ في الجواب."),
S("cond","___ I known the answer, I would have said so.",["Had","If","Have","Should"],"قلبُ النوعِ الثالث: Had + فاعلٌ + تصريفٌ ثالثٌ بلا if."),
S("cond","If he were here, he ___ what to do.",["would know","will know","has known","was knowing"],"النوعُ الثاني: الجوابُ would + مصدرٌ لا ماضٍ."),
S("cond","You will not finish ___ you start now.",["unless","if","though","whether"],"‏unless بمعنى if not: لن تفرغَ إلّا أن تبدأَ الآن."),
S("cond","If the lid ___ tightly, nothing spills.",["is closed","closes it","were closed","had been closed"],"مجهولٌ في النوعِ الصفريِّ: is + تصريفٌ ثالث."),
S("cond","If we had left earlier, we ___ the traffic.",["would have avoided","will have avoided","will be avoiding","had been avoiding"],"النوعُ الثالث: would have + تصريفٌ ثالث."),
S("cond","___ you should see him, give him this note.",["If","Unless","Whether","Although"],"‏if you should: احتمالٌ ضعيفٌ مع أمرٍ في الجواب."),
S("cond","If I ___ you, I would check the dates.",["were","am","will be","have been"],"النصيحةُ بصيغةِ النوعِ الثاني: if I were you.")
);

window.STEP_BANK = B;
})();
