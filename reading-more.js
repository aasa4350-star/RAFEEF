/* ═══ توسعةُ قطعِ القراءةِ لسعودٍ ورفيف — ٢٠ ديسمبر ٢٠٢٦ ═══════════════
   طلبُ الأب: «اكتب» — بعد أن رُفِع حوضُ أسامةَ إلى ثلاثين.

   وكانا آخرَ من بقي دون الشهر: ثمانيَ عشرةَ قطعةً لكلٍّ منهما في كلِّ
   لغة، والقطعةُ واحدةٌ للورقةِ فتعود عليه كلَّ ثماني عشرةَ ورقة. فهذه
   اثنتا عشرةَ لسعودٍ في الإنجليزيّةِ وإحدى عشرةَ في العربيّةِ (حوضُه
   العربيُّ تسعَ عشرةَ)، واثنتا عشرةَ لرفيفَ في كلِّ لغةٍ — فيبلغان
   ثلاثين، شهرًا بلا إعادةٍ عند ورقةٍ في اليوم.

   وعلى مقياسِ كلِّ واحدٍ منهما كما هو مقيسٌ في بنكِه:
     سعود · إنجليزيّ ٥٦–٦٤ كلمةً · عربيّ ٤٥–٥٣ · أربعةُ أسئلةٍ لكلٍّ.
     رفيف · إنجليزيّ ١١٧–١٣١ كلمةً · عربيّ ٧١–٨٩ · خمسةُ أسئلةٍ لكلٍّ.
   وعتبتا الطولِ (READING_MINWORDS) أربعون لسعودٍ وستّون لرفيف، وكلُّ
   ما هنا فوقَهما.

   ⚠️ وبنكا سعودٍ القائمان متوازيان: القطعةُ الإنجليزيّةُ ترجمةُ معنى
   العربيّةِ نفسِها (صورةُ الجدّ · تركي عند جدَّيه · لمى وجدّتُها …).
   وزيادتُه هنا غيرُ متوازية: موضوعٌ لكلِّ قطعةٍ على حدةٍ في اللغتَين،
   لأنّ الشكوى التي نعالجها تكرارُ الموضوعِ على الطفل — ومن حلَّ القسمَين
   في يومٍ واحدٍ كان يقرأ الموضوعَ مرّتَين. والقطعُ القديمةُ تبقى كما هي.

   والمواضيعُ قُوبِلت بما في بنكَيهما قبل الكتابة:
     سعود — ليس فيها صورةٌ قديمةٌ ولا أعمالُ بيتٍ ولا ملعبٌ ولا سوقٌ
       ولا هوايةٌ ولا الدرعيّةُ ولا غسلُ يدَين ولا ألعابٌ قديمةٌ ولا خطٌّ
       ولا حديقةُ مدرسةٍ ولا متحفٌ ولا طبيبُ أسنان.
     رفيف — ليس فيها مقياسُ مطرٍ ولا بطاقةُ مكتبةٍ ولا بذورٌ ولا حافلةٌ
       خطأٌ ولا بركانٌ ولا مفتاحُ بيانو ولا صورةٌ مجهولةٌ ولا شرفةُ
       الجارةِ ولا عنكبوتٌ ولا ألوانُ الضوءِ ولا شمُّ الكلبِ ولا صابونٌ
       ولا برايلُ ولا بصلٌ ولا ترتيبُ المكتبةِ ولا مها ولا نخلةٌ ولا
       سكّةُ الحجاز — ولا (عربيًّا) كتابٌ عائدٌ ولا درجةٌ مكسورةٌ ولا
       بائعُ وردٍ ولا عشُّ حمامٍ ولا مفاتيحُ أمِّ خالدٍ ولا مجرى ماءٍ
       ولا دفترُ تاجرٍ ولا خطٌّ عربيٌّ ولا سرابٌ ولا ابنُ بطّوطةَ ولا
       الإدريسيُّ ولا الرقُّ ولا الأمثالُ ولا القهوةُ ولا الأوتارُ
       الصوتيّةُ ولا البصمة.

   الشكلُ كبنيةِ reading-long.js:
     [نصُّ القطعة, [[السؤال, [الصحيحة, خطأ, خطأ], 0], …]]
   والإجابةُ الصحيحةُ أوّلًا وتُخلَط عند العرض. والعربيُّ بلا شكلٍ كامل. */
(function(){

  /* ───────────────── سعود · رابع ابتدائي · إنجليزيّ ───────────────── */
  var SAUD_EN = [

["A new boy came to our class in the middle of the year. His name was Yousef, and he sat alone at lunch for three days. On the fourth day I took my sandwich and sat beside him. I asked him about his old school, and he talked until the bell rang. Now he plays with us every break. It cost me one lunch.",
 [["When did the new boy come?",["in the middle of the year","at the end of the year","on the first day of school"],0],
  ["How long did Yousef sit alone?",["three days","one week","one month"],0],
  ["What did the writer do on the fourth day?",["sat beside him with a sandwich","told the teacher about the boy","went home early that same day"],0],
  ["What is the lesson of this story?",["a small kind act can change a lot","new boys are quiet for the first few days","lunch is important"],0]]],

["My tooth was loose for two weeks. I pushed it with my tongue every day, but I was afraid to pull it. On Tuesday I bit an apple and the tooth came out on it. There was no pain at all. My mother put it in a small box, and my little sister asked me to keep it to show her friends.",
 [["How long was the tooth loose?",["two weeks","two days","two months"],0],
  ["What came out on the apple?",["the tooth","the box","the apple seed"],0],
  ["Was there any pain?",["no pain at all","a lot of pain","a very little pain"],0],
  ["Why was the writer afraid before?",["he thought pulling it would hurt","he did not like apples much","he wanted to keep it still"],0]]],

["A thin grey cat comes to our gate every evening at the same time. My father says we must not feed it inside the house, so we put water and a little food beside the wall. It never lets us touch it. Last month it brought a kitten, and the kitten is not afraid of us. It sits on the step and waits.",
 [["When does the cat come?",["every evening at the same time","every morning at the same time","once a week in the evening"],0],
  ["Where do they put the food?",["beside the wall","inside the house","on the roof"],0],
  ["What did the cat bring last month?",["a small kitten","another cat","a bird from the garden"],0],
  ["How is the kitten different from the cat?",["it is not afraid of people","it is grey and quite small","it drinks no water or milk"],0]]],

["We had planned to go to the park, but the rain started at nine and did not stop. My brother was angry and sat by the window for an hour. Then my mother brought out a box of old photographs and asked us to put them in order by year. We finished at four. It was the best Friday we had spent at home.",
 [["Where had the family planned to go?",["to the park","to the market","to the blue sea"],0],
  ["What time did the rain start?",["at nine","at four","at noon"],0],
  ["What did the mother bring out?",["a box of old photographs","a board game for the children","lunch"],0],
  ["How did the brother feel at the end?",["he enjoyed the day","he was still angry","he was still asleep"],0]]],

["Our teacher asked us to watch the ants for one week. I put three grains of sugar near the garden wall. For a day nothing happened. Then one ant found them, touched them, and went back. Twenty minutes later there was a line of ants on the same path. I did not see them speak, but the first ant had told the others.",
 [["What did the writer put near the wall?",["three grains of sugar","a piece of bread","a cup of water"],0],
  ["What did the first ant do after touching the sugar?",["went straight back","ate the sugar","stayed there still"],0],
  ["What appeared twenty minutes later?",["a line of ants on the same path","a bird that came for the same food","more sugar on the floor beside the first"],0],
  ["What does the story suggest about ants?",["they can tell each other where food is","they cannot find their food without our help","they work alone and share nothing with others"],0]]],

["Our school bus takes forty minutes, although the school is only ten minutes away by car. The reason is the route: the driver collects children from eleven streets and stops at every corner. I used to think the ride was wasted time. Now I read on the bus, and I have finished four books this term.",
 [["How long does the bus take?",["forty minutes","ten minutes","two hours"],0],
  ["Why is the ride so long?",["the driver collects children from eleven streets","the bus is slow and very old","the road to the school is closed"],0],
  ["What does the writer do on the bus now?",["reads","sleeps","talks"],0],
  ["How many books has the writer finished this term?",["four","eleven","forty"],0]]],

["In summer our teacher keeps a large bottle of water on her desk and tells us to drink before we feel thirsty. She says thirst arrives late: when you feel it, your body has already lost what it needed. We used to drink only at break. Now there is a bottle on every desk, and fewer children get headaches in the last lesson.",
 [["What does the teacher keep on her desk?",["a large bottle of water","a small glass of tea","a bowl of fresh fruit"],0],
  ["What does she say about thirst?",["it arrives late","it comes early","it is not important"],0],
  ["When did the children use to drink?",["only at break","in every lesson","before the school"],0],
  ["What changed in the last lesson of the day?",["fewer children get headaches","the lesson became shorter","the class is noisier"],0]]],

["The bakery near us opens before the sun rises. If you pass at five you will see the baker pulling trays out of the oven. The bread is so hot that he cannot hold it. By seven there is a line at the window, and by nine almost everything is sold. My grandfather says bread bought late is never the same.",
 [["When does the bakery open?",["before the sun rises","at seven in the morning","at nine"],0],
  ["Why can the baker not hold the bread?",["it is too hot","it is too heavy","it is very wet"],0],
  ["What happens by nine?",["almost everything is sold","the baker opens up","the long line begins"],0],
  ["What does the grandfather believe?",["fresh bread is better","bread should be cheap","bread should be bought at nine"],0]]],

["My uncle gave me a small plant in a clay pot and said one sentence: too much water kills more plants than too little. I watered it once a week and kept it near the window. For a month it did nothing. Then two leaves opened in one week. It is now taller than the pot, and I have not forgotten his sentence.",
 [["What did the uncle give the writer?",["a small plant in a clay pot","a bag of seeds for the garden","a watering can made of grey metal"],0],
  ["What was his one sentence about?",["giving a plant too much water","putting it out in the sun","changing the pot of the plant"],0],
  ["How often did the writer water it?",["once a week in the evening","every day in the early morning","twice a day in the morning"],0],
  ["What happened after a month?",["two new leaves opened","the small plant died","it grew small flowers"],0]]],

["In the first week of winter my mother brings a heavy box down from the cupboard. Inside it are the thick clothes: coats, long socks and two hats. The summer clothes go into the box and up it goes again. My sister complains every year that her coat has become small. My mother says the coat did not change; my sister did.",
 [["When does the mother bring down the box?",["in the first week of winter","in the middle of the summer","every month of the long year"],0],
  ["What is inside the box?",["thick clothes","old books","old shoes"],0],
  ["What goes into the box afterwards?",["the summer clothes","nothing but noise","the winter hats"],0],
  ["Why has the sister's coat become small?",["because she has grown","because it was washed","because it is old"],0]]],

["Every Saturday I help my father in his shop for two hours. My job is small: I put the new boxes at the back and move the old ones to the front. My father says that if we do not, the old goods stay behind until they are too old to sell. It took me a month to understand why the order matters.",
 [["How long does the writer help each Saturday?",["two hours","all day","ten minutes"],0],
  ["What is the writer's job?",["moving old boxes to the front","selling the goods to the customers","cleaning the floor of the store"],0],
  ["What happens if they do not do it?",["the old goods stay behind and are not sold","the shop closes its doors at the end of the month","the shelves break"],0],
  ["How long did it take the writer to understand?",["a month","a day","a year"],0]]],

["Our school has a bell that rings by itself at exactly the right minute. Behind the office there is a box with a clock inside it and a row of switches. Last term the electricity went off, and the bell rang nine minutes late for the rest of the day. Every class ended at the wrong time, and nobody knew whose fault it was.",
 [["What is behind the office?",["a small box with a clock and switches","a bell tower that was built long ago","a store room with an old wooden door"],0],
  ["What happened last term?",["the electricity went off for two hours","the bell of the school broke down","the clock was stolen from the office"],0],
  ["How late did the bell ring after that?",["nine minutes","two hours","only one minute"],0],
  ["What was the result?",["every class ended at the wrong time","the school closed for that long day","the bell stopped working completely that day"],0]]]

  ];

  /* ───────────────── سعود · عربيّ ───────────────── */
  var SAUD_AR = [

["في حصة العلوم سألنا المعلم: لماذا نغسل أسناننا كل ليلة ولا يكفي الصباح؟ ثم أجاب: ما يبقى بين الأسنان من الطعام يتغير في الليل والفم ساكن. فإذا نمت ولم تغسل بقي عليها ساعات طويلة وهي تضر، وإذا غسلت قبل النوم نمت وفمك نظيف وقمت وليس فيه شيء.",
 [["عن أي شيء سأل المعلم؟",["غسل الأسنان في الليل","موعد النوم في الليل","أنواع الطعام في البيت"],0],
  ["ماذا يبقى بين الأسنان؟",["بقايا الطعام","الماء البارد","الهواء الداخل"],0],
  ["لماذا الليل أخطر؟",["لأن الفم ساكن والبقايا تبقى ساعات","لأن الأسنان تنام مع صاحبها ليلا","لأن الطعام أكثر في آخر النهار"],0],
  ["ما الفكرة الرئيسة؟",["الغسل في الليل أهم من الصباح","الغسل مرة واحدة يكفي في اليوم","الطعام ضار بالأسنان في كل وقت"],0]]],

["جلست أراقب النمل عند جدار الحديقة. وضعت ثلاث حبات سكر، فمكثت يوما لا يقربها أحد. ثم جاءت نملة واحدة فلمستها ورجعت من حيث أتت. وبعد عشرين دقيقة رأيت صفا طويلا من النمل يمشي على الطريق نفسه ذاهبا وراجعا. ولم أسمع بينها كلاما، ولكنها تفاهمت على شيء.",
 [["كم حبة سكر وضع الكاتب؟",["ثلاثا","واحدة","عشرا"],0],
  ["ماذا فعلت النملة الأولى بعد أن لمست السكر؟",["رجعت من حيث أتت","أكلته هناك في مكانه","بقيت مكانها لا تتحرك"],0],
  ["ماذا رأى بعد قليل؟",["صفا طويلا من النمل","نملة أخرى قادمة إليه","طيرا نزل على السكر"],0],
  ["ما الذي استنتجه الكاتب؟",["أن النمل يتفاهم بغير كلام","أن النمل لا يرى شيئا","أن السكر كثير على النمل"],0]]],

["حافلة مدرستنا تأخذ أربعين دقيقة، والمدرسة لا تبعد عن بيتنا إلا عشر دقائق بالسيارة. والسبب أن السائق يجمع الطلاب من إحدى عشرة شارعا ويقف عند كل زاوية. وكنت أعد هذا الطريق وقتا ضائعا لا ينتفع به، ثم صرت أقرأ فيه كل صباح ومساء، فأتممت أربعة كتب في هذا الفصل وحده.",
 [["كم تأخذ الحافلة؟",["أربعين دقيقة","عشر دقائق","نحو ساعتين"],0],
  ["لماذا يطول الطريق؟",["لأن السائق يجمع الطلاب من شوارع كثيرة","لأن الحافلة قديمة وبطيئة في كل طريق","لأن الطريق إلى المدرسة مغلق هذه الأيام"],0],
  ["ماذا صار الكاتب يفعل في الحافلة؟",["يقرأ","ينام","يلعب"],0],
  ["كم كتابا أتم هذا الفصل؟",["أربعة","أحد عشر","أربعين"],0]]],

["جاء إلى فصلنا طالب جديد في منتصف السنة اسمه يوسف. جلس وحده في الفسحة ثلاثة أيام، فأخذت طعامي في اليوم الرابع وجلست إلى جانبه. سألته عن مدرسته القديمة فتكلم حتى رن الجرس. وهو اليوم يلعب معنا في كل فسحة ويضحك معنا، وما كلفني ذلك كله إلا فسحة واحدة جلستها إلى جانبه.",
 [["متى جاء الطالب الجديد؟",["في منتصف السنة","في أول أيامها","في آخر أيامها"],0],
  ["كم يوما جلس وحده؟",["ثلاثة","يوما واحدا","أسبوعا"],0],
  ["ماذا فعل الكاتب في اليوم الرابع؟",["جلس إلى جانبه بطعامه","أخبر المعلم بكل ما حدث","خرج مبكرا"],0],
  ["ما العبرة من القصة؟",["المعروف القليل يغير كثيرا","الطلاب الجدد صامتون كلهم","الفسحة قصيرة في المدرسة"],0]]],

["أعطاني خالي نبتة صغيرة في إناء من فخار وقال جملة واحدة: الماء الكثير يقتل من النبات أكثر مما يقتل الماء القليل. فكنت أسقيها مرة في الأسبوع وأضعها عند النافذة. فمكثت شهرا كاملا لا يظهر عليها شيء حتى كدت أيأس منها، ثم فتحت ورقتان جديدتان في أسبوع واحد.",
 [["ماذا أعطاه خاله؟",["نبتة في إناء من فخار","بذورا صغيرة في كيس ورقي","إناء فارغا من غير تراب"],0],
  ["عن أي شيء كانت جملته؟",["عن كثرة الماء","عن الشمس الحارة","عن التراب الجاف"],0],
  ["كم مرة كان يسقيها؟",["مرة في الأسبوع","في كل يوم","مرتين في اليوم"],0],
  ["ماذا حدث بعد شهر؟",["فتحت ورقتان جديدتان","ماتت النبتة الصغيرة","كبر الإناء نفسه"],0]]],

["يفتح المخبز قريبنا قبل طلوع الشمس. فإن مررت به في الخامسة رأيت الخباز يخرج صواني طويلة من الفرن، والخبز حار لا يمسكه بيده. فإذا جاءت السابعة وقف الناس صفا عند الشباك، وإذا جاءت التاسعة لم يبق شيء. ويقول جدي: خبز آخر النهار ليس كخبز أوله.",
 [["متى يفتح المخبز؟",["قبل طلوع الشمس","في السابعة صباحا","في التاسعة صباحا"],0],
  ["لماذا لا يمسك الخباز الخبز بيده؟",["لأنه حار","لأنه ثقيل","لأنه مبلل"],0],
  ["ماذا يحدث في التاسعة؟",["لا يبقى شيء","يبدأ البيع فيه","يفتح المخبز أبوابه"],0],
  ["ما رأي الجد؟",["الخبز الطازج أطيب","الخبز غال اليوم","الخبز يشترى متأخرا"],0]]],

["في أول أسبوع من الشتاء تنزل أمي صندوقا ثقيلا من أعلى الخزانة. فيه الثياب السميكة: معاطف وجوارب طويلة وقبعتان من صوف. ثم توضع ثياب الصيف في الصندوق نفسه ويصعد مكانه. وتقول أختي كل سنة إن معطفها صار ضيقا، فتقول أمي: المعطف ما تغير، أنت التي كبرت.",
 [["متى ينزل الصندوق؟",["في أول أسبوع من الشتاء","في وسط فصل الصيف الحار","في كل شهر من السنة"],0],
  ["ماذا في الصندوق؟",["ثياب سميكة","كتب قديمة","أحذية قديمة"],0],
  ["ماذا يوضع فيه بعد ذلك؟",["ثياب الصيف","لا شيء يُذكر","القبعات"],0],
  ["لماذا صار المعطف ضيقا؟",["لأن الأخت كبرت","لأنه غسل مرة","لأنه قديم جدا"],0]]],

["كنا قد عزمنا على الذهاب إلى الحديقة، فنزل المطر في التاسعة ولم يقف. غضب أخي وجلس عند النافذة ساعة كاملة. ثم أخرجت أمي صندوقا كبيرا فيه صور قديمة وطلبت منا أن نرتبها بحسب السنين. فرغنا من ترتيبها في الرابعة بعد الظهر، وكان ذلك أجمل يوم جمعة قضيناه في البيت منذ زمن طويل.",
 [["إلى أين عزموا على الذهاب؟",["إلى الحديقة القريبة","إلى السوق القريب","إلى البحر البعيد"],0],
  ["متى نزل المطر؟",["في التاسعة","في الرابعة","عند الظهر"],0],
  ["ماذا أخرجت الأم؟",["صندوقا فيه صور قديمة","طعاما جاهزا من المطبخ","لعبةً جديدة من الدكان"],0],
  ["كيف انتهى اليوم؟",["كان أجمل يوم قضوه في البيت","بقي الأخ غاضبا إلى آخر اليوم","ناموا باكرا من كثرة التعب ذاك"],0]]],

["في الصيف تضع معلمتنا قارورة ماء كبيرة على طاولتها وتقول: اشربوا قبل أن تعطشوا. فالعطش يأتي متأخرا، وإذا شعرت به فقد فقد جسمك ما يحتاجه. وكنا نشرب في الفسحة وحدها لا غير، فصار على كل طاولة في الفصل قارورة، فقل من يشكو منا صداعا في آخر الحصص.",
 [["ماذا تضع المعلمة على طاولتها؟",["قارورة ماء كبيرة","كأس شاي ساخن","صحن فاكهة طازجة"],0],
  ["ماذا تقول عن العطش؟",["يأتي متأخرا","يأتي مبكرا","لا يضر"],0],
  ["متى كانوا يشربون قبل ذلك؟",["في الفسحة وحدها","في كل حصة","قبل دوام المدرسة"],0],
  ["ما الذي تغير في آخر الحصص؟",["قل من يشكو صداعا","قصرت الحصة في آخر اليوم","كثر الكلام"],0]]],

["أساعد أبي في دكانه كل سبت ساعتين. وعملي يسير: أضع الصناديق الجديدة في آخر الرف وأقدم القديمة إلى أوله. يقول أبي: لو لم نفعل هذا لبقي القديم خلف الجديد حتى يفسد فلا يشتريه أحد. ومضى علي شهر قبل أن أفهم لماذا يهم الترتيب كل هذا.",
 [["كم ساعة يساعد كل سبت؟",["ساعتين","يوما","عشر دقائق"],0],
  ["ما عمله في الدكان؟",["يقدم الصناديق القديمة إلى أول الرف","يبيع للناس حاجاتهم الكثيرة في الدكان","يكنس أرض الدكان في آخر النهار"],0],
  ["ماذا يحدث لو لم يفعلوا ذلك؟",["يبقى القديم حتى يفسد","يغلق الدكان أبوابه مبكرا","ينكسر الرف من الثقل"],0],
  ["كم مضى عليه حتى فهم؟",["شهر","يوم","سنة"],0]]],

["كان ضرسي متحركا أسبوعين. أدفعه بلساني كل يوم ولا أجرؤ على نزعه. وفي يوم الثلاثاء عضضت تفاحة فخرج الضرس عليها، ولم أشعر بألم البتة. ولم أشعر بألم البتة وأنا الذي كنت أخافه. غسلته أمي ووضعته في علبة صغيرة، وطلبت مني أختي الصغيرة أن أبقيه لتريه صديقاتها في المدرسة.",
 [["كم مكث الضرس متحركا؟",["أسبوعين","يومين","شهرين"],0],
  ["على أي شيء خرج الضرس؟",["على تفاحة","على خبز","في الماء"],0],
  ["هل شعر بألم؟",["لم يشعر بألم البتة","بألم شديد في ضرسه","بألم قليل في ضرسه"],0],
  ["لماذا كان خائفا قبل ذلك؟",["ظن أن نزعه يؤلم","لا يحب التفاح الأحمر","أراد أن يبقيه مكانه"],0]]]

  ];

  /* ───────────────── رفيف · ثاني متوسط · إنجليزيّ ───────────────── */
  var RAFEEF_EN = [

["If you hold a metal spoon and a wooden spoon that have been lying in the same room all night, the metal one feels colder. Most people conclude that metal is colder than wood. It is not: both are at exactly the temperature of the room. What your hand reports is not temperature but how fast heat is leaving it. Metal carries heat away quickly, so your skin cools at the point of contact and sends a signal that something cold is there. Wood is a poor carrier, so the heat stays near your fingers and nothing much happens. This is why a metal bench on a cold morning is painful to sit on and a wooden one beside it is not, although a thermometer on each shows the same reading.",
 [["What does the passage say about the two spoons?",["they are at the same temperature","the metal one is much colder","the wooden one is much warmer","the metal one has been cooled"],0],
  ["What does your hand actually report?",["how fast heat is leaving it","the exact temperature of the object","the weight of the cold object","the hardness of the outer surface"],0],
  ["Why does wood feel warmer?",["it carries heat away slowly","it contains heat inside it","it is lighter than metal","it is thicker than metal"],0],
  ["What would a thermometer show on each bench?",["the same reading","a lower reading on metal","a lower reading on wood","no reading"],0],
  ["What is the main point of the passage?",["touch measures heat flow, not temperature","metal should not be used for benches","thermometers are unreliable","wood is a warmer material than metal"],0]]],

["The desert can reach forty-five degrees at noon and fall close to zero before dawn, a swing that no coastal city experiences. Two things cause it. The first is water vapour. Humid air holds warmth near the ground like a blanket, releasing it slowly through the night; desert air is dry, so the heat collected during the day escapes upwards within hours of sunset. The second is the ground itself. Sand heats quickly but stores almost nothing, unlike the sea, which absorbs enormous quantities of heat and gives them back gradually. So the desert has neither a blanket above it nor a reservoir beneath it. Travellers who prepare only for the heat of the day are the ones who suffer at night.",
 [["How cold can the desert become before dawn?",["close to zero","about twenty degrees","about forty-five degrees","below minus ten"],0],
  ["What does humid air do?",["holds warmth near the ground","cools the ground below it","blocks the sunlight by day","carries sand into the air"],0],
  ["Why does sand not keep the heat?",["it stores almost nothing","it reflects heat","it is too dry to warm","it sends the heat into the sea"],0],
  ["What is the sea compared to in this passage?",["a reservoir of heat","a blanket of wool","a desert of sand","a mirror of glass"],0],
  ["Who suffers at night, according to the passage?",["travellers who prepared only for the heat","people who carry water on their backs","people who travel during the hot day","people who live near the open coast"],0]]],

["A vacuum flask keeps tea hot for hours without any power. Inside its outer shell there is a second container, and between the two the air has been pumped out. Heat travels in three ways, and the flask blocks all of them. It cannot be carried by moving air, because there is almost no air in the gap. It cannot pass by contact, because the two walls touch only at a narrow neck. And the walls are coated with a mirror finish, which reflects the heat that would otherwise radiate across the empty space. The design is more than a century old and has hardly changed, because there is very little left to improve: each of the three paths was closed at the beginning.",
 [["What has been removed from the gap between the walls?",["the air","the water inside the walls","the coating","the inner container"],0],
  ["Why can heat not pass by contact?",["the walls touch only at a narrow neck","the walls are thick and made of glass","the walls are cold against the inner flask","the walls are made of thick coloured plastic"],0],
  ["What does the mirror finish do?",["reflects radiated heat","makes the flask attractive","keeps glass strong","stops the tea from spilling"],0],
  ["How many ways does heat travel, according to the passage?",["three","two","five","one"],0],
  ["Why has the design hardly changed?",["all three paths were closed from the start","nobody uses the flasks in the homes today","the materials needed for it are very rare","the design was patented a long time ago"],0]]],

["Look at the end of any long bridge and you will find a gap in the road surface, usually covered with interlocking metal teeth. It is not damage and it is not carelessness. Steel and concrete expand when they are heated, and a bridge of three hundred metres can grow by more than ten centimetres between a winter night and a summer afternoon. If both ends were fixed, that growth would have nowhere to go, and the structure would push against its own supports until something cracked. The gap gives the bridge room to breathe. On a very hot day the teeth close together; on a cold one they open. Engineers calculate the width from the longest expected hot spell, not from the weather on the day of building.",
 [["What is found at the end of a long bridge?",["a gap covered with metal teeth","a warning sign for the drivers","a thick wall of grey stone","a line of very heavy stones"],0],
  ["How much can a three-hundred-metre bridge grow?",["more than ten centimetres","about one short centimetre","about one full metre","about half a metre"],0],
  ["What would happen if both ends were fixed?",["the bridge would push against its supports until something cracked","the bridge would become a great deal stronger than before","nothing would happen to the bridge during the hot summer","the road surface would sink a little at both ends"],0],
  ["What happens to the teeth on a very hot day?",["they close together","they open wider","they are removed","they are covered with tar"],0],
  ["What do engineers base the width on?",["the longest expected hot spell","the day of the building","the width of the road","the weight of the traffic"],0]]],

["Until the middle of the twentieth century, the floor of the ocean was drawn as an almost featureless plain. Marie Tharp, who was not permitted to join the research ships because she was a woman, worked instead from the columns of depth measurements they sent back. Line by line she converted the numbers into a drawing, and a long valley appeared running down the centre of the Atlantic. Her colleague called it girl talk and asked her to check again. She checked, and it was still there. The valley turned out to mark the place where the sea floor is splitting apart, and it became one of the strongest pieces of evidence for the movement of continents, an idea most geologists had rejected for forty years.",
 [["How was the ocean floor drawn before Tharp's work?",["as an almost featureless plain","as a single deep valley","as a range of mountains","as a chain of islands"],0],
  ["Why could she not join the research ships?",["because she was a woman","because she had no training","because she was often ill","because the ships were full"],0],
  ["What did she work from?",["columns of depth measurements","photographs of the floor","samples of old rock","interviews with old sailors"],0],
  ["What did her colleague say at first?",["he dismissed it and asked her to check again","he published it at once without looking at it","he said it was obvious to anyone who looked","he refused to look at it for several days"],0],
  ["What did the valley turn out to show?",["that the sea floor is splitting apart","that the ocean is rather more shallow","that the ships had measured it wrongly","that the Atlantic is slowly drying up"],0]]],

["In the military hospital at Scutari, far more soldiers were dying of disease than of their wounds. Florence Nightingale kept careful records, but she knew that officials in London would not read a table of figures. So she drew them. Her diagram divided the year into twelve wedges, and the area of each wedge showed how many men had died that month; deaths from preventable disease were shaded in blue and filled most of the picture. Anybody could see in a moment what pages of numbers had failed to communicate. The sanitary reforms followed. She is remembered as a nurse, which she was, but she was also one of the first people to understand that a fact badly presented is a fact wasted.",
 [["What were most soldiers dying of?",["disease","their wounds","hunger","the cold"],0],
  ["Why did Nightingale draw her figures?",["officials would not read a table of numbers","she could not write a report by herself","the records of the hospital were lost then","drawing was her hobby in the long evenings"],0],
  ["What did the area of each wedge show?",["how many men died that month","the cost of the daily treatment","the number of the working nurses","the length of the long war"],0],
  ["Which deaths were shaded in blue?",["deaths from preventable disease","deaths from battle wounds","deaths among the nurses","deaths after the reforms"],0],
  ["What is the main idea of the last sentence?",["a fact presented badly is wasted","nursing is difficult","diagrams are decorative","officials are careless readers of long reports"],0]]],

["Stir a cup of tea with a few leaves in it, then stop and watch. You would expect the leaves to be thrown to the edge, the way a passenger is pushed outwards on a turning bus. Instead they gather in a neat heap at the centre. The reason is friction at the bottom of the cup. The liquid near the base is slowed by the china, so it is spun less strongly than the liquid above it. This slower layer is pushed inwards along the floor of the cup, and it drags the leaves with it. The heap at the centre is the visible end of an invisible circulation: water sinking at the rim, crossing the bottom, and rising again in the middle.",
 [["Where do the leaves actually gather?",["at the centre","at the edge","on the surface","around the spoon"],0],
  ["What slows the liquid near the base?",["friction with the china","the leaves","the spoon","the weight of the tea"],0],
  ["Which way is the slower layer pushed?",["inwards along the floor of the cup","outwards to the rim of the cup","straight upwards to the top of it","around the rim in a wide circle"],0],
  ["What does the heap at the centre reveal?",["an invisible circulation in the cup","the shape of the glass cup","the weight of the tea leaves","the temperature of the hot tea"],0],
  ["What comparison does the passage reject?",["a passenger pushed outwards on a turning bus","a stone that is dropped into deep water","a leaf that is carried on the wind","a wheel that turns upon its own axle"],0]]],

["A map cannot show height by drawing a mountain, because a map is flat and seen from directly above. The solution is the contour line: a line joining every point that stands at the same height. If you walked exactly along one, you would never climb or descend. Where the land is steep the lines crowd together, because a short horizontal step carries you up a long way; where it is gentle they spread apart. With practice the pattern becomes a picture. A ring inside a ring is a summit; a line bending upstream in a sharp V is a valley with a river at its point. Walkers read these lines to choose a path before they have seen the ground.",
 [["What does a contour line join?",["points at the same height","the highest peaks on it","the roads of equal length","places with the same rainfall"],0],
  ["What would happen if you walked along one?",["you would never climb or descend","you would reach the summit","you would cross a river","you would walk in a straight line"],0],
  ["What do crowded lines mean?",["the land is steep","the land is flat","the map is old","the area is built up"],0],
  ["What does a ring inside a ring show?",["a summit","a lake","a road","a hollow with no outlet"],0],
  ["Why do walkers read contour lines?",["to choose a path before seeing the ground","to measure the distance between the two towns","to find the towns that lie in valleys","to estimate the weather on the high ground"],0]]],

["My grandfather's watch stopped on the day he died, and the family treated this as a sign. My aunt kept it in a drawer and would not have it repaired. Years later I took it to a watchmaker, who opened the back, looked for a moment and said that the mainspring had simply run down: a mechanical watch must be wound, and nobody had wound it since. He offered to start it again. I asked him to wait, and I sat in his shop for ten minutes thinking about it. Then I said yes. It has kept good time for three years now, and the story has lost nothing: it is still the watch that stopped, and we are the ones who stopped winding it.",
 [["What did the family treat the stopped watch as?",["a sign","a fault","a joke","a warning"],0],
  ["What had actually happened to the watch?",["its mainspring had run down","it was broken in a fall","it was working too fast","its glass had cracked"],0],
  ["Who had wound the watch after the grandfather died?",["no one","the aunt","the watchmaker","the writer, once a year"],0],
  ["What did the writer do before answering?",["sat and thought for ten minutes","asked the aunt about the answer","left the shop without an answer","telephoned his family about the question"],0],
  ["What does the writer conclude?",["the story survives the explanation","the watchmaker was wrong","the watch should have stayed stopped","signs should rarely be believed"],0]]],

["In the exam I read the question as asking which statement was true. It asked which was not true. I answered it carefully, completely and wrongly, and I lost six marks on a question whose content I knew well. Afterwards our teacher said something I have not forgotten: she said that she could teach us the chemistry, but she could not take the exam with us, and that half the marks lost in her subject were lost before any chemistry was needed. Now I read every question twice and underline the small words before I write anything at all, and I feel slightly foolish doing it in front of the others, which is a very cheap price to pay for six marks.",
 [["What did the question actually ask?",["which statement was not true","which single statement was true","which single statement was longest","which single statement was clearest"],0],
  ["How many marks did the writer lose?",["six","two","sixteen","ten"],0],
  ["Did the writer know the content?",["yes, she knew it well","no, she had not studied","just a part of it","she had seen it once"],0],
  ["What did the teacher say about lost marks?",["half of them are lost before any chemistry is needed","they cannot be avoided by a student in the hall","they all come from the hard questions at the end","they are usually given back when the student asks again"],0],
  ["What does the writer do now?",["reads each question twice and underlines small words","answers quickly","leaves hard questions","asks the teacher about the words during the exam"],0]]],

["Our bus leaves the stop at exactly half past six, and the driver has never waited for anybody. One morning a girl from the year below was running down the hill, perhaps forty metres away, with her bag open and papers falling out of it. The driver watched her in the mirror. Then he switched off the engine. Nobody on the bus said a word. She arrived, breathing hard, and picked up what she had dropped with the help of two boys who had got off the bus for her. We left three minutes late and we arrived on time anyway, because he had those three minutes in hand all along and had simply never spent them before.",
 [["When does the bus normally leave?",["at exactly half past six","at six in the morning","only when it is full","when the bus driver arrives"],0],
  ["What was falling out of the girl's bag?",["papers","books","her lunch","her shoes"],0],
  ["What did the driver do?",["switched off the engine","drove away","sounded the horn","told her to run faster"],0],
  ["How late did the bus leave?",["three minutes","ten minutes","not at all","half an hour"],0],
  ["Why did it still arrive on time?",["the driver had three spare minutes he had never used","the road was empty of cars on that early morning","he drove a great deal faster than he normally does","the first lesson of that whole day had been cancelled"],0]]],

["For a month I recorded myself reading a page aloud every evening and then listened to it once. The first recording was difficult to hear: I stopped in the middle of phrases, I read the commas as though they were full stops, and twice I said a word I knew perfectly well in a way I had never intended. Nobody had ever told me any of this, because in class I read in my head. By the second week I was reading the punctuation as it was written, and by the third the stopping had almost gone. The page did not become easier, and no part of it was ever explained to me; I simply became willing to hear myself, and that turned out to be the whole of the difficulty.",
 [["What did the writer do every evening?",["recorded herself reading a page aloud","read a page to herself silently","copied a page into her notebook","read to her much younger sister"],0],
  ["What was wrong with the first recording?",["she stopped in the middle of phrases","it was too quiet to hear clearly","the page she read was too long","the words on the page were unfamiliar"],0],
  ["Why had nobody told her before?",["in class she read in her head","the teacher was absent on that day","she read the pages far too quickly","nobody listens to the reading in class"],0],
  ["What had almost gone by the third week?",["the stopping","her voice","the recordings","the page itself"],0],
  ["What does the writer say was the whole difficulty?",["being willing to hear herself","finding an easier page instead","buying a recorder for herself","reading the page more slowly"],0]]]

  ];

  /* ───────────────── رفيف · عربيّ ───────────────── */
  var RAFEEF_AR = [

["إذا أمسكت ملعقة من حديد وأخرى من خشب تركتا في غرفة واحدة طول الليل، وجدت الحديد أبرد. وليس كذلك: حرارتهما واحدة هي حرارة الغرفة.\n\nوإنما يدك لا تقيس الحرارة، وإنما تقيس سرعة خروجها منها. فالحديد ينقل الحرارة سريعا فيبرد موضع اللمس من جلدك، والخشب ناقل رديء فتبقى حرارة أصابعك عندها.\n\nولهذا يؤلمك مقعد الحديد في الصباح البارد ولا يؤلمك مقعد الخشب الذي بجانبه، ولو وضعت على كل واحد منهما ميزان حرارة لأراك فيهما رقما واحدا لا يختلف.",
 [["ما حرارة الملعقتين؟",["واحدة هي حرارة الغرفة","الحديد أبرد من الخشب","الخشب أدفأ من الحديد"],0],
  ["ماذا تقيس اليد في الحقيقة؟",["سرعة خروج الحرارة منها","درجة الحرارة في الغرفة","وزن الشيء الذي تلمسه"],0],
  ["لماذا يبدو الخشب أدفأ؟",["لأنه ناقل رديء للحرارة","لأنه يخزن الحرارة فيه","لأنه أخف من الحديد"],0],
  ["ماذا يرينا ميزان الحرارة على المقعدين؟",["رقما واحدا","رقمين مختلفين","لا شيء يُذكر"],0],
  ["ما الفكرة الرئيسة؟",["اللمس يقيس انتقال الحرارة لا درجتها","الحديد بارد في كل فصول السنة","الموازين لا تصدق في قياس الحرارة"],0]]],

["تبلغ حرارة الصحراء نحو خمس وأربعين درجة ظهرا، ثم تقارب الصفر قبل الفجر، وهذا الفرق لا تعرفه مدينة ساحلية.\n\nوسببه أمران: بخار الماء، فالهواء الرطب يمسك الحرارة قرب الأرض كاللحاف ويطلقها في الليل رويدا، وهواء الصحراء جاف فتصعد حرارة النهار بعد الغروب بساعات.\n\nوالثاني الأرض نفسها: الرمل يسخن سريعا ولا يكاد يخزن شيئا، بخلاف البحر فإنه يأخذ حرارة عظيمة في النهار ثم يردها في الليل قليلا قليلا.\n\nفليس فوق الصحراء لحاف ولا تحتها خزان، ومن تهيأ لحر النهار وحده لقي في الليل ما لم يحسب له.",
 [["كم تقارب حرارة الصحراء قبل الفجر؟",["الصفر","عشرين","خمسا وأربعين"],0],
  ["بم شبه الهواء الرطب؟",["باللحاف","بالبحر","بالرملِ الناعم"],0],
  ["لماذا لا يحفظ الرمل الحرارة؟",["لأنه لا يكاد يخزن شيئا","لأنه يعكسها سريعا إلى السماء","لأنه جاف لا ماء فيه"],0],
  ["ماذا يفعل البحر بالحرارة؟",["يأخذها ثم يردها قليلا قليلا","يطردها فورا إلى الهواء فوقه","لا يتأثر بها في شيء"],0],
  ["ما الفكرة الرئيسة؟",["سبب اختلاف حر النهار وبرد الليل في الصحراء","أن الصحراء حارة في النهار والليل على السواء","أن البحر بارد في الصيف والشتاء على السواء"],0]]],

["الترمس يحفظ الشاي حارا ساعات بلا كهرباء. وفيه إناء داخل إناء، وقد سحب الهواء من بينهما.\n\nوالحرارة تنتقل بثلاث طرق، وهذا الإناء يسد الثلاث: لا تحملها الهواء المتحرك لأنه لا هواء هناك تقريبا، ولا تمر بالملامسة لأن الجدارين لا يلتقيان إلا عند عنق ضيق، وجدرانه مطلية طلاء كالمرآة يرد الحرارة التي كانت تشع في الفراغ.\n\nوهذا التصميم عمره أكثر من قرن من الزمان ولم يكد يتغير منه شيء، لأنه لم يبق فيه ما يصلح: الطرق الثلاث كلها سدت من أوله.",
 [["ماذا سحب من بين الإناءين؟",["الهواء","الماء","الطلاء"],0],
  ["لماذا لا تنتقل الحرارة بالملامسة؟",["لأن الجدارين لا يلتقيان إلا عند عنق ضيق","لأن الجدار سميك جدا يمنع مرور الحرارة خلاله","لأن الإناء بارد في داخله وفي خارجه سواء"],0],
  ["ما عمل الطلاء الذي كالمرآة؟",["يرد الحرارة المشعة","يزين الإناء خارجا","يقوي الزجاج الرقيق"],0],
  ["كم طريقا للحرارة ذكرت القطعة؟",["ثلاثا","اثنتين","خمسا"],0],
  ["لماذا لم يتغير التصميم؟",["لأن الطرق الثلاث سدت من أوله","لأن أحدا لا يستعمله في البيوت","لقلة المواد اللازمة في صنعه اليوم"],0]]],

["انظر إلى طرف أي جسر طويل تجد في سطح الطريق فجوة عليها أسنان من حديد متداخلة. وليست عطبا ولا إهمالا.\n\nفالحديد والخرسانة يتمددان بالحرارة، وجسر طوله ثلاثمئة متر قد يزيد أكثر من عشرة سنتيمترات بين ليلة شتاء وظهيرة صيف. فلو ثبت طرفاه لما وجدت هذه الزيادة مذهبا، فدفع الجسر دعائمه حتى ينشق منه شيء.\n\nفإذا اشتد الحر تقاربت الأسنان، وإذا برد الجو تباعدت. والمهندس يحسب عرضها على أشد حر متوقع لا على حر يوم البناء.",
 [["ما الذي يوجد في طرف الجسر؟",["فجوة عليها أسنان من حديد","لوحة تحذير مكتوبة بالخط الأحمر","جدار سميك من الحجر الصلب"],0],
  ["كم قد يزيد جسر طوله ثلاثمئة متر؟",["أكثر من عشرة سنتيمترات","سنتيمترا واحدا لا أكثر","مترا واحدا لا أكثر"],0],
  ["ماذا يحدث لو ثبت طرفاه؟",["يدفع دعائمه حتى ينشق","يصير أقوى من قبل","لا شيء يحدث له"],0],
  ["ماذا يحدث للأسنان في شدة الحر؟",["تتقارب","تتباعد","تنزع"],0],
  ["على أي شيء يحسب المهندس عرض الفجوة؟",["على أشد حر متوقع","على حر يوم البناء","على عرض الطريق نفسه"],0]]],

["أنشأ المأمون في بغداد دارا سماها بيت الحكمة، جمع فيها الكتب وأجرى على المترجمين أرزاقا.\n\nولم يكن النقل فيها نقل ألفاظ: كان المترجم يعرف الصنعة التي يترجم فيها، فينقل كتاب الطب طبيب ويصحح الحساب حاسب. وكانوا يقابلون النسخ بعضها ببعض، فإن اختلفت رجعوا إلى أصل ثالث.\n\nوبهذا دخلت كتب اليونان والهند وفارس إلى العربية، ثم خرج منها علم جديد ليس في أصولها، لأن من فهم ما ترجم قدر أن يزيد عليه.",
 [["من أنشأ بيت الحكمة؟",["المأمون","الرشيد","المنصور"],0],
  ["ما شرط المترجم فيها؟",["أن يعرف الصنعة التي يترجم فيها","أن يكون شاعرا","أن يكون من بغداد أو من حولها"],0],
  ["ماذا كانوا يفعلون إذا اختلفت النسخ؟",["يرجعون إلى أصل ثالث","يختارون أقصر النسخ طولا","يتركون الكتاب بلا نسخ"],0],
  ["من أي الأمم نقلوا؟",["اليونان والهند وفارس","من الروم وحدهم","بلاد الصين القديمة"],0],
  ["ما الفكرة الرئيسة؟",["أن الترجمة الواعية أنتجت علما جديدا","أن الكتب كانت كثيرة في ذلك الزمن","أن المترجمين كانوا أغنياء"],0]]],

["الأرقام التي نكتبها اليوم في الحساب نشأت في الهند، ونقلها العرب وزادوا فيها.\n\nوأعظم ما فيها الصفر: فهو ليس عددا يعد به شيء، وإنما علامة تقول إن هذه المرتبة خالية. وبه صار موضع الرقم يدل على قيمته، فالاثنان في ٢٠ غير الاثنين في ٢، وبهذا أمكن أن يكتب العدد الكبير بأحرف قليلة وأن يجمع ويطرح على الورق.\n\nوحين وصلت إلى أوروبا قاومها التجار زمنا طويلا وتمسكوا بأرقامهم القديمة، ثم غلبت في النهاية لأن الحساب بها أسرع وأقل خطأ.",
 [["أين نشأت هذه الأرقام؟",["في الهند","في اليونان","في مصر"],0],
  ["ما الذي تقوله علامة الصفر؟",["إن هذه المرتبة خالية","إن العدد كبير جدا","إن الحساب قد انتهى"],0],
  ["على أي شيء صار موضع الرقم يدل؟",["على قيمته","على اسمه","على لونه"],0],
  ["كيف قوبلت في أوروبا أول الأمر؟",["قاومها التجار زمنا","قبلت فورا بلا تردد","منعت دائما"],0],
  ["لماذا غلبت في النهاية؟",["لأن الحساب بها أسرع","لأنها أجمل في الشكل","لأن الملوك أمروا بها"],0]]],

["الإسطرلاب آلة نحاسية مستديرة كان الفلكي يقيس بها ارتفاع النجم عن الأفق.\n\nيعلقها من حلقة في أعلاها فتستوي قائمة، ثم يدير مسطرة فيها حتى ينظر النجم من ثقبيها، فيقرأ الدرجة على حافتها. ومن ارتفاع نجم معلوم يعرف الوقت ليلا، ويعرف عرض البلد الذي هو فيه، ويستخرج اتجاه القبلة.\n\nوكانت تصنع بأيد دقيقة وتنقش عليها خطوط لا ترى إلا بالتأمل، حتى عدت من أجمل ما صنع من الآلات لا من أنفعه فقط.",
 [["مم كان يصنع الإسطرلاب؟",["من النحاس","من الخشب","من الزجاج"],0],
  ["كيف يستوي قائما؟",["يعلق من حلقة في أعلاه","يوضع على الأرض في مكان مستو","يمسك باليدين"],0],
  ["ماذا يقرأ الفلكي على حافته؟",["الدرجة","اسم النجم","التاريخ"],0],
  ["ما الذي كان يعرفه به؟",["الوقت ليلا وعرض البلد والقبلة","الطقس في تلك البلاد البعيدة","أسماء المدن والمسافات التي بينها"],0],
  ["لماذا عد من أجمل الآلات؟",["لدقة صنعه ونقوشه","لكبر حجمه وثقله","لرخص ثمنه حينها"],0]]],

["وقفت ساعة جدي يوم وفاته، فعدها أهلنا علامة. وضعتها عمتي في درج وأبت أن تصلح.\n\nوبعد سنين حملتها إلى ساعاتي، ففتح ظهرها ونظر لحظة وقال: انتهى زنبركها، والساعة الميكانيكية تدار، ولم يدرها أحد منذ ذلك اليوم. وعرض أن يعيدها، فسألته أن ينتظر، وجلست في دكانه عشر دقائق أفكر، ثم قلت: نعم.\n\nوهي تضبط الوقت منذ ثلاث سنين إلى اليوم، ولم تنقص الحكاية بذلك شيئا: هي الساعة التي وقفت يوم وفاته، ونحن الذين كففنا عن إدارتها بعده.",
 [["كيف عد الأهل وقوف الساعة؟",["علامة","عطبا","مزحة"],0],
  ["ما الذي حدث للساعة في الحقيقة؟",["انتهى زنبركها","كسرت بسقوط","لم تعمل قط"],0],
  ["من أدارها بعد وفاة الجد؟",["لم يدرها أحد","عمته من بعده","الساعاتي في السوق"],0],
  ["ماذا فعل الكاتب قبل أن يجيب؟",["جلس يفكر عشر دقائق","سأل عمته عن ذلك","خرج من الدكان مسرعا"],0],
  ["ما الذي خلص إليه؟",["أن الحكاية تبقى مع معرفة السبب","أن الساعاتي مخطئ","أن الساعة كان يجب أن تبقى واقفة"],0]]],

["قرأت السؤال في الاختبار على أنه يطلب العبارة الصحيحة، وكان يطلب غير الصحيحة. فأجبت إجابة دقيقة تامة خاطئة، وضاعت علي ست درجات في سؤال أعرف مادته.\n\nوقالت معلمتنا بعدها كلمة لم أنسها: أستطيع أن أعلمكن الكيمياء، ولا أستطيع أن أدخل الاختبار معكن، ونصف ما يضيع في مادتي يضيع قبل أن تلزم الكيمياء.\n\nفصرت أقرأ كل سؤال مرتين وأضع خطا تحت الكلمات الصغيرة، وأستحيي من ذلك أمام زميلاتي، وهو ثمن رخيص لست درجات.",
 [["ماذا كان السؤال يطلب؟",["العبارة غير الصحيحة","العبارة الصحيحة الأولى","أطول عبارة فيها"],0],
  ["كم درجة ضاعت؟",["ست","اثنتان","ست عشرة"],0],
  ["هل كانت تعرف مادة السؤال؟",["نعم تعرفها","لا تعرفها","تعرف بعضها"],0],
  ["ماذا قالت المعلمة عن الدرجات الضائعة؟",["نصفها يضيع قبل أن تلزم الكيمياء","لا يمكن تلافيها","تأتي من الأسئلة الصعبة في آخر الورقة"],0],
  ["ماذا صارت تفعل؟",["تقرأ السؤال مرتين وتخط تحت الكلمات الصغيرة","تجيب بسرعة عن كل سؤال قبل قراءته","تترك الصعب منها إلى آخر وقت الاختبار"],0]]],

["تنطلق حافلتنا في السادسة والنصف تماما، وما انتظر السائق أحدا قط.\n\nوفي صباح رأى في المرآة فتاة من الصف الذي دوننا تجري في المنحدر على نحو أربعين مترا، وحقيبتها مفتوحة تتساقط منها الأوراق. فنظر إليها، ثم أطفأ المحرك. ولم ينطق أحد في الحافلة بكلمة.\n\nووصلت تلهث، فلملمت ما سقط من أوراقها ومعها ولدان نزلا من الحافلة يعينانها، ثم تحركنا متأخرين ثلاث دقائق ووصلنا في وقتنا لم نتأخر؛ فقد كانت عنده ثلاث دقائق فضل لم ينفقها قط.",
 [["متى تنطلق الحافلة عادة؟",["في السادسة والنصف تماما","في السادسة صباحا تماما","إذا امتلأت بركابها المعتادين"],0],
  ["ماذا كان يتساقط من حقيبة الفتاة؟",["الأوراق","الكتب","طعامها"],0],
  ["ماذا فعل السائق؟",["أطفأ المحرك","مضى راحلا","نبه بالبوق"],0],
  ["كم تأخرت الحافلة؟",["ثلاث دقائق","عشر دقائق","لم تتأخر"],0],
  ["لماذا وصلوا في وقتهم؟",["لأن عنده ثلاث دقائق فضل لم ينفقها","لأن الطريق كان خاليا من السيارات ذلك اليوم","لأنه أسرع"],0]]],

["سجلت صوتي شهرا وأنا أقرأ صفحة كل مساء، ثم أسمعها مرة واحدة.\n\nوكان أول تسجيل عسيرا علي: أقف في وسط العبارة، وأقرأ الفاصلة كأنها نقطة، ومرتين نطقت كلمة أعرفها حق المعرفة على غير ما أردت. ولم يكن أحد أخبرني بشيء من هذا، لأني في الفصل أقرأ في نفسي.\n\nوفي الأسبوع الثاني صرت أقرأ علامات الترقيم كما كتبت، وفي الثالث كاد الوقوف يذهب كله. ولم تصر الصفحة أسهل مما كانت ولا شرح لي أحد شيئا، وإنما صرت أطيق أن أسمع نفسي، وكان ذلك هو الصعوبة كلها.",
 [["ماذا كانت تفعل كل مساء؟",["تسجل صوتها وهي تقرأ صفحة","تنسخ صفحة واحدة من الكتاب","تقرأ في سرها قبل النوم"],0],
  ["ما عيب أول تسجيل؟",["تقف في وسط العبارة","كان خافتا لا يسمع","كانت الصفحة طويلة جدا"],0],
  ["لماذا لم يخبرها أحد من قبل؟",["لأنها في الفصل تقرأ في نفسها","لغياب المعلمة عن الفصل في ذلك","لأنها تقرأ بسرعة أمام زميلاتها بالفصل"],0],
  ["ما الذي كاد يذهب في الأسبوع الثالث؟",["الوقوف","صوتها","التسجيلات"],0],
  ["ما الذي عدته الصعوبة كلها؟",["أن تطيق سماع نفسها","أن تجد صفحة أسهل","أن تشتري مسجلا جديدا"],0]]],

["كتبت في دفتر سطرا واحدا كل ليلة سنة كاملة: ما الذي تعلمته اليوم. وكنت بعض الليالي لا أجد شيئا، فأجلس حتى أجد، وربما كتبت: تعلمت أني أؤجل.\n\nولما تمت السنة قرأته كله في جلسة. فإذا الأيام التي ظننتها فارغة ليست فارغة، وإذا شكوى واحدة مكررة في اثنين وأربعين سطرا ولم أكن أراها وأنا أكتبها متفرقة.\n\nفعرفت أن أنفع ما في الدفتر ليس ما كتبته فيه ليلة ليلة، وإنما أني قرأته في آخره مجموعا في مكان واحد.",
 [["كم سطرا كانت تكتب كل ليلة؟",["سطرا واحدا","صفحة كاملة","عشرة أسطر"],0],
  ["ماذا كانت تصنع إذا لم تجد شيئا؟",["تجلس حتى تجد","تترك تلك الليلة","تكتب عن الغد"],0],
  ["ماذا تبين لها عن الأيام الفارغة؟",["أنها ليست فارغة","أنها أكثر مما ظنت","أنها لا تذكر"],0],
  ["في كم سطرا تكررت الشكوى الواحدة؟",["اثنين وأربعين","أربعة أسطر","مئة سطر"],0],
  ["ما أنفع ما في الدفتر؟",["أنها قرأته مجموعا","أنه طويل جدا","أنه مرتب جدا"],0]]]

  ];

  try{
    var R = window.READING_LONG;
    if(R){
      if(R.saud && R.saud.en && R.saud.en.pass) R.saud.en.pass = R.saud.en.pass.concat(SAUD_EN);
      if(R.saud && R.saud.ar && R.saud.ar.pass) R.saud.ar.pass = R.saud.ar.pass.concat(SAUD_AR);
      if(R.rafeef && R.rafeef.en && R.rafeef.en.pass) R.rafeef.en.pass = R.rafeef.en.pass.concat(RAFEEF_EN);
      if(R.rafeef && R.rafeef.ar && R.rafeef.ar.pass) R.rafeef.ar.pass = R.rafeef.ar.pass.concat(RAFEEF_AR);
    }
  }catch(e){}
})();
