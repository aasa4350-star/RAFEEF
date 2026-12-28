/* ══════════════════════════════════════════════════════════════════
   مهارتان من مهاراتِ القراءةِ الخمسِ لم تكونا في البنكِ البتّة
   ══════════════════════════════════════════════════════════════════
   راجَعنا كُتيِّبَ قياسٍ الرسميَّ في ٢٥ نوفمبرَ ٢٠٢٦، فبان أنّ بنكَنا
   يدرّب أربعًا من مهاراتِ فهمِ المقروءِ الخمسِ ويترك الأولى، ولا يسأل
   عن العنوانِ ولا الفكرةِ العامّةِ قطّ — وهما سؤالان من تسعةٍ في قطعةِ
   العيّنةِ الرسميّة. فهذا الملفُّ يزيدهما على البنكِ عند التحميل.

   ─────────── ١) معنى الكلمةِ في سياقِها ───────────
   كُتيِّبُ قياسٍ الرسميُّ يجعلها أوّلَ مهاراتِ فهمِ المقروءِ الخمس (ص ٩):
   «1. Word Meaning. The test-taker has to select the choice closest in
   meaning to the word as it is in its context.»

   وفي قطعةِ العيّنةِ (ص ١٥–١٧) سؤالان من تسعةٍ من هذا النوع:
   «The word squashing in paragraph (4) is closest in meaning to…»
   و«The word marble in paragraph (5) is closest in meaning to:» —
   أي اثنان وعشرون بالمئةِ من أسئلةِ القراءة.

   وقِيس بنكُنا في ٢٥ نوفمبرَ ٢٠٢٦: خمسُ مئةٍ وأربعةَ عشرَ سؤالَ قراءةٍ،
   وفيها من هذا النوعِ **صفر**. فالطالبُ يتدرّب على أربعٍ من المهاراتِ
   الخمسِ ولا يرى الأولى قطّ.

   ولِمَ جدولٌ واحدٌ لا سؤالٌ لكلِّ قطعة: القطعُ مئةٌ وأربعٌ وخمسون،
   وتأليفُ سؤالٍ لكلٍّ منها يدًا عملٌ طويلٌ يُؤجَّل فلا يقع. والجدولُ
   يُكتَب مرّةً فيغطّي ما وُجدت كلماتُه فيه، ويزيد تلقائيًّا كلّما زِيدت
   قطعة. وكلماتُه مختارةٌ على شرطٍ واحد: **أن يكون معناها ثابتًا لا
   يتقلّب بالسياق** — فـstar التي ضربها الكُتيِّبُ مثلًا للتقلّب ليست
   منها، وكذلك left وhold وaround وcost.

   ⚠️ والاختيارُ حتميٌّ لا عشوائيّ: أوّلُ كلمةٍ من الجدولِ توجد في
   القطعة. وعدّادُ العرضِ (SeenCap) مفتاحُه نصُّ السؤال، فلو تغيّر
   السؤالُ من فتحةٍ إلى فتحةٍ لظنّه العدّادُ سؤالًا جديدًا في كلِّ مرّةٍ
   ولم يُحسَب تكرارُه أبدًا.
   ══════════════════════════════════════════════════════════════════ */
(function(){

  /* [الكلمة, الأقربُ معنًى, ثلاثةُ صوارف] */
  var V = [
    ["evidence",     "proof",                    "opinion",            "rumour",             "question"],
    ["researchers",  "investigators",            "patients",           "teachers",           "builders"],
    ["scholars", "learned experts", "young beginners", "travelling traders", "manual workers"],
    ["engineers",    "designers of structures",    "healers of illness", "growers of crops",   "writers of laws"],
    ["patients",     "people receiving care",      "people giving care", "people paying visits", "people seeking knowledge"],
    ["participants", "people taking part",         "people watching only", "people owning things", "people judging others"],
    ["sample", "a selected part", "a larger group", "a careless mistake", "a valuable prize"],
    ["pattern", "a regular arrangement", "an odd accident", "a sudden shortage", "a silly mistake"],
    ["method",       "a way of doing something",   "a result of doing something", "a reason for doing something", "a mistake in doing something"],
    ["finding",      "a result of research",       "a question for research", "a plan for research", "a guess before research"],
    ["manuscript", "a handwritten document", "a printed poster", "a spoken speech", "a simple drawing"],
    ["treatment", "medical care", "a payment", "a refusal", "a delay"],
    ["nutrients", "substances that nourish", "harmful waste products", "strong chemical poisons", "large factory machines"],
    ["decades", "periods of about ten years", "periods of a single week", "periods of a single month", "periods of a single day"],
    ["centuries", "periods of a hundred years", "periods of about ten years", "periods of a single year", "periods of a single season"],
    ["interval",     "a gap between two points",   "a sum of all amounts", "a final result of counting", "a sudden noise between sounds"],
    ["threshold",    "a point at which something begins", "a total at which counting ends", "an average of several measured values", "a mistake that is repeated often"],
    ["forecast", "a prediction of the future", "a record of the past", "a complaint about the past", "an order given to someone"],
    ["damage",       "harm",                     "repair",             "growth",             "delay"],
    ["erosion", "gradual wearing away", "sudden heavy flooding", "rapid new growth", "careful slow repair"],
    ["drought", "a long dry period without rain", "a heavy storm of cold rain", "a cold long winter without snow", "a strong wind from the sea"],
    ["soil",         "the earth plants grow in",   "the clean water plants need", "the loose sand of deserts", "the solid rock under fields"],
    ["harvest",      "the gathering of crops",   "the planting of seeds","the clearing of land","the watering of fields"],
    ["fertile",      "able to produce much growth", "unable to hold any water", "covered in very cold snow", "newly built and quite empty"],
    ["survive", "stay alive", "die out", "grow quickly", "move away"],
    ["spread", "extend out over a wider area", "shrink back to a smaller area", "stop quite suddenly in one place", "repeat exactly in the same area"],
    ["migrate", "move from one region to another", "stay in one region for ever", "die out in one region quickly", "grow much larger in one region"],
    ["replace",      "put something else in its place", "repair something in its own place", "remove something and leave its place", "copy something exactly as it is"],
    ["reduce", "make smaller", "make larger", "do again", "put off"],
    ["increase", "become much greater", "become much smaller", "stay the same", "fade right away"],
    ["reveal", "make known", "keep hidden", "break down", "say again"],
    ["persist",      "continue",                 "stop",               "weaken",             "vanish"],
    ["scarce",       "in short supply",            "in large supply",    "at low cost",        "of great weight"],
    ["dense", "packed closely together", "spread far apart", "very light indeed", "newly made today"],
    ["remote", "far away", "very nearby", "very crowded", "very modern"],
    ["severe",       "serious",                  "mild",               "brief",              "cheap"],
    ["modest",       "small in size or amount",    "huge in size and amount", "sudden in time or manner", "costly in price or effort"],
    ["device", "a piece of equipment", "a written office rule", "a spoken military order", "a large stone building"],
    ["sensor", "a device that detects", "a simple storage box", "a written paper record", "a steady power supply"],
    ["compound",     "a combined substance",     "a single element",   "an empty space",     "a loud sound"],
    ["archive", "a store of records", "a busy public market", "a brand new invention", "a short sea journey"],
    ["rarely",       "seldom",                   "often",              "always",             "quickly"],
    ["frequently",   "often",                    "seldom",             "never",              "slowly"],
    ["eventually", "in the end", "at the start", "at no time", "for a moment"],
    ["gradually", "slowly over much time", "suddenly without any warning", "rarely and very briefly", "loudly and at once"],
    ["entirely",     "completely",               "partly",             "rarely",             "slowly"],
    ["almost",       "nearly",                   "exactly",            "rarely",             "never"],
    ["simply",       "merely",                   "rarely",             "loudly",             "carefully"],
    ["largely",      "mostly",                   "rarely",             "equally",            "briefly"],
    ["sharply", "suddenly and by a lot", "slowly and by a little", "rarely and for a moment", "quietly and without any notice"],
    ["steadily", "at a regular rate", "in sudden short jumps", "very rarely at all", "in a noisy way"],
    ["slightly", "a little bit", "a great deal", "not at all", "again and again"],
    ["instead", "in place of that", "in addition to that", "as a direct result", "by sheer accident alone"],
    ["despite", "in spite of", "because of that", "thanks to that", "instead of that"],
    ["within",       "inside",                   "outside",            "beyond",             "against"],
    ["faster",       "more quickly",             "more slowly",        "more loudly",        "more rarely"],
    ["expected",     "anticipated",              "forbidden",          "ignored",            "refused"],
    ["several",      "more than two but not many", "exactly two and no one more", "not a single one of them", "each one of them without exception"],
    ["enough",       "sufficient",               "extra",              "missing",            "double"],
    ["wrong",        "incorrect",                "unusual",            "sudden",             "costly"],
    ["effect",       "a result",                 "a cause",            "a reason",           "a plan"],
    ["claim",        "a statement presented as true", "a fact already proven true", "a denial made in writing", "a measurement taken with care"],
    ["built",        "constructed",              "destroyed",          "sold",               "planned"],
    ["spent", "used up", "put aside", "brought in", "turned down"],
    ["carried",      "transported",              "dropped",            "hid",                "measured"],
    ["stopped",      "came to an end",             "began at the start", "went on as before",  "hurried to the end"],
    ["later",        "afterwards",               "earlier",            "immediately",        "never"],
    ["above", "higher than", "just below", "next to", "deep inside"],
    /* زِيدت لتغطيةِ القطعِ التي لم يَقَع فيها شيءٌ ممّا سبق — والشرطُ
       نفسُه: معنًى ثابتٌ لا يتقلّب بالسياق. */
    ["behaviour", "the way someone acts", "a written office rule", "a sudden serious illness", "a strong personal belief"],
    ["species",      "a kind of living thing",     "a single living animal only", "a wide region of land", "a long period of time"],
    ["shelter", "a place of protection", "an open empty field", "a busy covered market", "a long sea journey"],
    ["crops", "plants grown mainly for food", "forests growing in wild places", "machines used on big farms", "rooms used for grain storage"],
    ["variety",      "a range of different kinds", "a single kind of thing", "a large amount of something", "a short period of time"],
    ["narrow",       "not wide",                 "very wide",          "very deep",          "very new"],
    ["individual", "single and separate", "shared by all", "very large indeed", "very old indeed"],
    ["seriously",    "in a grave way",             "in a playful way",   "in a brief way",     "in a cheap way"],
    ["collections",  "groups of gathered items",   "buildings standing quite empty", "orders given in writing", "meetings open to all"],
    ["exist",        "be real or present",         "be gone or absent",  "be banned by law",   "be done over again"],
    ["argue", "give reasons for a view", "agree at once without question", "stay silent about a view", "measure exactly without an error"],
    ["beyond",       "further than",             "nearer than",        "instead of",         "because of"],
    ["rates", "measured amounts per single unit", "total weights of everything inside", "rules written for everyone here", "answers given at the end"],
    ["cause", "the thing that makes something else happen", "the thing that happens as a result", "the question that is asked about it", "the delay before something else finally happens"],
    ["common",       "widespread",               "rare",               "expensive",          "recent"],
    ["difference",   "a way in which things are unlike", "a way in which things are alike", "the total of all the things counted", "a rule that is fixed for ever"],
    ["cannot",       "is not able to",             "is required not to", "does not have to",   "is not going to"],
    ["energy",       "the power to do work",       "the plan written for work", "the place used for storage", "the price fixed for work"],
    /* زِيدت في ٢٦ نوفمبرَ ٢٠٢٦ بعد مراجعةِ ملفٍّ تدريبيٍّ خارجيّ: كلماتُه
       الأكاديميّةُ ليست ملكًا لأحدٍ، وقِيس أيُّها يقع في قطعِنا فعلًا —
       فستٌّ منها لا تقع فيها، وزيادتُها حرفٌ لا عمل، فلم تُزَد.
       ⚠️ و«shift» مثالٌ على ما يحذّر منه الكُتيِّبُ نفسُه في «star»:
       معناها الشائعُ «تحوُّل»، وهي في قطعتِنا الوحيدةِ «industrial
       shifts» أي نوبةُ عمل. فالشرحُ على السياقِ لا على المعجم. */
    ["preserve",     "keep from being lost",       "destroy beyond all repair", "sell in great haste", "measure with great care"],
    ["accurate",     "exactly correct",          "roughly similar",    "very fast",          "widely known"],
    ["reliable", "able to be depended on", "easily broken by daily use", "made just one year ago", "sold at a high price"],
    ["alternative", "another possible choice", "the only option", "a final decision", "a repeated mistake"],
    ["occur", "take place", "die away", "be forbidden", "be measured"],
    ["display",      "show",                     "hide",               "destroy",            "measure"],
    ["adjust", "make allowance for", "ignore it completely", "repeat it exactly", "measure it precisely"],
    ["shift", "a set period of working time", "a sudden change of mind alone", "a long and welcome holiday break", "a written office rule book here"],
    /* وكلمتان أُخِذتا من القطعتَين اللتَين بقيتا بلا سؤالٍ بعد كلِّ ما
       سبق — فالجدولُ يأخذ أوّلَ مطابقةٍ، وزيادةُ كلمةٍ في آخرِه لا تنفع
       قطعةً غُطّيت. فالنافعُ أن تُؤخَذ الكلمةُ من القطعةِ المتروكةِ
       بعينِها، وبها بلغت التغطيةُ ١٣٨ من ١٣٨. */
    ["patient", "showing calm persistence", "receiving medical care", "very quick indeed", "easily annoyed today"],
    ["pedestrians", "people travelling on foot", "drivers of large cars", "builders of new roads", "officers directing the traffic"]
  ];

  var R = window.STEP_READING || [];
  if(!R.length) return;

  /* الحدودُ \b لا تكفي وحدَها: نبحث عن الكلمةِ كما هي لا عن جزءٍ منها،
     فـ"pattern" لا تُلتقَط من "patterns"؟ بل تُلتقَط، وهو مقصود: السؤالُ
     يذكر الصيغةَ التي في القطعةِ نفسِها. */
  function findWord(text, w){
    var re = new RegExp("\\b" + w + "s?\\b", "i");
    var m = re.exec(text);
    return m ? m[0] : null;
  }

  var added = 0;
  R.forEach(function(p){
    if(!p || !p[0] || !Array.isArray(p[1])) return;
    var text = String(p[0]);
    for(var i = 0; i < V.length; i++){
      var row = V[i], shown = findWord(text, row[0]);
      if(!shown) continue;
      p[1].push([
        "The word " + shown + " in the passage is closest in meaning to:",
        [row[1], row[2], row[3], row[4]], 0,
        "اختر المعنى الذي يناسب السياق لا أشهرَ معاني الكلمة — والجواب من القطعة نفسها: أعِد قراءة الجملة التي فيها الكلمة. " +
        "وهذا أوّلُ مهاراتِ فهمِ المقروء في كُتيِّبِ قياس (Word Meaning)، وسؤالان من كلِّ تسعةٍ في قطعتِه النموذجيّة."
      ]);
      added++;
      return;   /* سؤالٌ واحدٌ لكلِّ قطعةٍ فلا تطغى على بقيّةِ المهارات */
    }
  });

  window.STEP_READING_CTX_N = added;

  /* ─────────── ٢) أفضلُ عنوانٍ للقطعة — Best Title ───────────
     كُتيِّبُ قياسٍ (ص ١٤): «As a general rule, reading passages are not
     given a title on the STEP test. Sometimes, though not always, you
     may be asked to select what you think is the best title for a
     passage.» و(ص ١٤ كذلك): «Questions that ask for a title or the
     general meaning of a passage are always the last questions about
     that passage.» وفي قطعةِ العيّنةِ سؤالٌ واحدٌ من تسعةٍ وهو آخرُها.

     وصوارفُه ليست عشوائيّةً، بل على نمطِ الكُتيِّب: عنوانٌ أضيقُ من
     القطعةِ (تفصيلٌ فيها)، وعنوانٌ أوسعُ منها (موضوعٌ عامّ)، وعنوانٌ
     يُحسِن الظنَّ بكلمةٍ وردت فيها ولا يُعبّر عن مقصدِها.

     وهي الآن للقطعِ الطوالِ وحدَها (١٣١–١٥٩ كلمة): قطعةٌ من ثمانٍ
     وخمسين كلمةً بفقرةٍ واحدةٍ لا يُسأل عن عنوانِها سؤالًا ذا معنى.
     وتُعمَّم متى أُلِّفت القطعُ الطوالُ (٤٠٠ كلمةٍ بفقراتٍ مرقّمة).

     والمفتاحُ عبارةٌ مميّزةٌ من نصِّ القطعةِ لا رقمُها في المصفوفة:
     لو زِيدت قطعةٌ في وسطِ الملفِّ لانزاحت الأرقامُ وعُلِّق على كلِّ
     قطعةٍ عنوانُ غيرِها في صمت. */
  var TITLES = [
    ["marked every death on a map", "Mapping the Deaths to Find a Cause", "The Handle of the Broad Street Pump", "The History of Medicine in Old Europe", "How Bad Air Spreads Disease in Cities"],
    ["spoiled by a stray mould", "A Spoiled Dish That Others Had Thrown Away", "Keeping a Laboratory Bench Tidy and Very Clean", "The Long Story of Modern Science in Britain", "How Bacteria Are Grown in Flat Glass Dishes"],
    ["near the Egyptian town of Rosetta", "A Known Script Unlocks a Lost One", "Soldiers Digging in the Ground Near Rosetta", "The Written Languages of the Ancient World", "Why Greek Replaced the Egyptian Writing System"],
    ["Alfred Wegener was a meteorologist", "An Outsider's Question About the Shape of the Coasts", "The Long Coastline of South America and West Africa", "A Short General History of the Modern Earth Sciences", "Why Maps of the Old World Are Often Inaccurate"],
    ["the smell reached the windows of Parliament", "A Smell That Finally Paid for the Sewers", "The Very Hot Summer of the Year 1858", "The Growth of the Old City of London", "How the Parliament Debates and Passes New Laws"],
    ["stomach ulcers were caused by stress", "A Bacterium Overturns a Settled Explanation", "Samples of Inflamed Human Stomach Tissue", "Recent Advances in Modern Australian Medicine", "Why Stress Makes Many People Ill"],
    ["finding how far east or west", "Finding East and West by Keeping the Time", "How Sailors Measure the Height of the Sun", "The Long History of Travel by the Sea", "Why Many Fleets Were Lost in Great Storms"],
    ["a scholar named Eratosthenes", "Measuring the Earth with a Single Shadow", "A Deep Well in a Southern Town", "Learning and Teaching in the Ancient World", "How the Library at Alexandria Was Built"],
    ["Baghdad became a place where books", "Translation as Real Understanding, Not Copying", "The Price of Books in Silver", "The History of the Arabic Language", "How Scholars Travelled to Old Baghdad"],
    ["Richard Doll had expected to find the cause", "Expecting One Cause and Finding Another", "Interviews with Patients in London Hospitals", "The History of Modern British Medicine", "How Motor Traffic Polluted Growing Cities"],
    ["printed books were made to look like manuscripts", "A New Technology Imitating the Old One", "The Wide Margins of Early Printed Books", "The Invention of the First Printing Press", "Why Scribes Refused to Use the Printing"],
    ["Tycho Brahe spent twenty years", "Careful Measurements Outlive a Wrong Model", "Instruments Built on an Island Observatory", "The Early History of Modern Astronomy", "How the Telescope Changed Careful Observation"],
    ["a rubber seal in the joints lost its flexibility", "A Warning That Could Not Be Proved Precisely", "The Unusually Cold Winter Night in Southern Florida", "The Long History of American Manned Space Flight", "How Rubber Seals Are Manufactured in Large Factories"],
    ["a statistician named Abraham Wald", "Armour the Places with No Bullet Holes", "Where the Returning Bombers Had Been Hit", "Statistics Used in the Second World War", "How Aircraft Armour Is Made and Fitted"],
    ["the land above Pompeii was farmed", "The Ash That Destroyed a Town Also Preserved It", "The Unusually Rich Dark Soil Above the Buried Town", "The Volcanoes of Italy and the Lands Around Them", "How the Old Roman Towns Were Planned and Built"],
    ["spent much of 1964 trying to get rid of a noise", "A Noise That Turned Out to Be the Signal", "Testing a Very Sensitive Radio Antenna in New Jersey", "The History of Radio Engineering in the United States", "How to Remove the Interference from Very Careful Measurements"]
  ];

  var titled = 0, orphan = [];
  TITLES.forEach(function(row){
    var hit = null;
    for(var i = 0; i < R.length; i++){
      if(String(R[i][0]).indexOf(row[0]) >= 0){ hit = R[i]; break; }
    }
    if(!hit){ orphan.push(row[0]); return; }
    hit[1].push([
      "What is the best title for this passage?",
      [row[1], row[2], row[3], row[4]], 0,
      "أفضلُ عنوانٍ يشمل القطعةَ كلَّها ولا يزيد عليها: فما كان تفصيلًا فيها أضيقُ منها، وما كان موضوعًا عامًّا أوسعُ منها، وما التقط كلمةً وردت فيها ولم يُعبّر عن مقصدِها ليس عنوانًا. " +
      "وسؤالُ العنوانِ أو الفكرةِ العامّةِ في اختبارِ ستيبَ يكون دائمًا آخرَ أسئلةِ القطعة."
    ]);
    titled++;
  });
  window.STEP_READING_TITLE_N = titled;
  window.STEP_READING_TITLE_ORPHAN = orphan;



})();
