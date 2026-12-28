/* ══════════════════════════════════════════════════════════════════
   listen-bank.js — بنكُ فهمِ المسموع (نمطُ ستيب)
   ══════════════════════════════════════════════════════════════════
   لِمَ وُضع؟ تقريرُ حسنٍ في الإنجليزي (٥ أكتوبر ٢٠٢٦) أظهر أنّ فهمَ
   المسموعِ — وهو عشرون في المئة من وزنِ ستيب بما نقله الأب — تدرّب
   عليه **مرّةً واحدةً في عمرِه كلِّه** (٦ أغسطس). والإملاءُ المسموعُ
   في الصفحةِ استماعٌ فعليّ، لكنّه إملاءُ كلمةٍ مفردة: يقيس التقاطَ
   الحروفِ لا فهمَ جملةٍ ولا استنتاجَ مقصِدِ المتكلّم — وهذا هو
   المطلوبُ في الاختبار.

   الشكل: { t:"النصُّ المسموع", q:[ [ السؤال، [خيارات — الصحيحُ أوّلًا]، شرحٌ عربيّ ] ] }
   والصحيحُ أوّلٌ دائمًا، وتتكفّل الصفحةُ بخلطِ الخيارات عند العرض —
   فلا ننقل إلى البنكِ انحيازَ موضعٍ كالذي وجدناه في كتيّب القواعد.

   والنصوصُ قصيرةٌ من حياةِ المدرسةِ والسوقِ والمطارِ والعيادة، على
   نمطِ ما يُسأل عنه في ستيب: الفكرةُ العامّة، والتفصيلُ الدقيق،
   والاستنتاجُ (أين هما؟ ماذا سيفعل؟ كيف يشعر؟).
   ══════════════════════════════════════════════════════════════════ */
(function(){
var L = [];
function S(t, qs){ L.push({ t:t, q:qs }); }

/* ═══ المدرسة ═══ */
S("Attention, students. The science exam will start at nine o'clock in room twelve, not room ten. Please bring your own calculator. The library will stay open until four this afternoon.",
 [["Where will the exam take place?",["In room twelve","In room ten","In the library","In the science lab"],
   "قال: in room twelve, not room ten — والتصحيحُ بعد «not» هو الصحيح."],
  ["What must the students bring?",["A calculator","A dictionary","A notebook","A laptop"],
   "‏bring your own calculator — الآلةُ الحاسبة."]]);

S("I'm sorry I missed your class yesterday. I had a bad headache, so my mother took me to the clinic. The doctor said I should rest for two days. Can I get the homework, please?",
 [["Why was the student absent?",["He was ill","He was travelling","He overslept","He had a test"],
   "صداعٌ شديدٌ وزيارةُ عيادة ⇐ كان مريضًا."],
  ["What does he ask for?",["The homework","A book","More time in the exam","A doctor's note"],
   "آخرُ جملةٍ: Can I get the homework."]]);

S("Our school trip has been moved from Tuesday to Thursday because of the weather. The bus will leave at seven in the morning, so do not be late. Bring a jacket; the museum is cold.",
 [["Why was the trip changed?",["Because of the weather","Because the bus broke down","Because the museum closed","Because of exams"],
   "‏because of the weather — بسببِ الطقس."],
  ["What should students bring?",["A jacket","An umbrella","Extra money","Their books"],
   "‏Bring a jacket — المتحفُ بارد."]]);

S("Good morning. I'd like to register for the English course, please. I finished the beginner level last term and my teacher said I can move to the intermediate one.",
 [["What level does the speaker want?",["Intermediate","Beginner","Advanced","He is not sure"],
   "أنهى المبتدئَ ويريد الانتقالَ إلى المتوسّط."],
  ["Where is this conversation happening?",["At a language centre","At a large hospital","At a busy airport","At a large bank"],
   "تسجيلٌ في دورةِ لغة ⇐ معهدُ لغات."]]);

/* ═══ السوق والمطعم ═══ */
S("Excuse me, how much is this blue shirt? — It's ninety riyals, but today there is a twenty percent discount on all shirts. — Great, I'll take two of them.",
 [["How much is the discount?",["Twenty percent","Ninety riyals","Twenty riyals","Half the price of it"],
   "‏a twenty percent discount — خصمُ عشرين في المئة."],
  ["How many shirts does the customer buy?",["Two","One","Three","None"],
   "‏I'll take two of them."]]);

S("Are you ready to order? — Yes, I'll have the grilled chicken with rice, and a glass of water, please. — Would you like soup with that? — No, thank you. Just the chicken.",
 [["What does the customer order?",["Chicken and rice","Soup and bread","Fish and salad","Just some water"],
   "‏grilled chicken with rice."],
  ["Does he want soup?",["No","Yes","Only a little","He asks for it later"],
   "‏No, thank you — رفض الشوربة."]]);

S("I bought this phone last week, but the battery dies after three hours. I have the receipt here. Can I change it, or do I get my money back?",
 [["What is the problem?",["The battery does not last","The screen is broken","The phone is the wrong colour","The phone is too expensive"],
   "‏the battery dies after three hours."],
  ["What does the speaker want?",["An exchange or a refund","A free charger from the shop","A new receipt","A repair appointment"],
   "‏change it, or … my money back."]]);

/* ═══ السفر ═══ */
S("Passengers travelling to Jeddah on flight two-one-four: the departure gate has changed from gate eight to gate fifteen. Boarding will begin in twenty minutes.",
 [["Which gate should passengers go to?",["Gate fifteen","Gate eight","Gate twenty","Gate two"],
   "تغيّرت من الثامنة إلى الخامسة عشرة."],
  ["When does boarding start?",["In twenty minutes","Immediately","In two hours","After the flight lands"],
   "‏in twenty minutes."]]);

S("The train to Dammam leaves at six fifteen, not six fifty. If you miss it, the next one is after two hours. I suggest we take a taxi to the station now.",
 [["When does the train leave?",["At six fifteen","At six fifty","At two o'clock","At five fifteen"],
   "‏six fifteen, not six fifty — انتبه للفرقِ بين fifteen و fifty."],
  ["What does the speaker suggest?",["Taking a taxi now","Waiting for two hours","Taking the next train","Cancelling the long trip"],
   "‏I suggest we take a taxi."]]);

S("Welcome to the hotel. Your room is on the fourth floor, number four-oh-two. Breakfast is served from six to ten in the restaurant downstairs. The pool closes at nine in the evening.",
 [["Where is breakfast served?",["In the restaurant downstairs","On the fourth floor","By the hotel pool","In the guest room"],
   "‏in the restaurant downstairs."],
  ["Until what time is breakfast served?",["Ten o'clock","Nine o'clock","Six o'clock","Four o'clock"],
   "‏from six to ten."]]);

/* ═══ العيادة والخدمات ═══ */
S("The doctor is busy with another patient right now. Your appointment was at four, but you will have to wait about fifteen minutes. Please take a seat.",
 [["Why must the patient wait?",["The doctor is with another patient","The clinic is closed for cleaning","He came on the wrong day","The doctor has left the clinic"],
   "‏busy with another patient."],
  ["How long is the wait?",["About fifteen minutes","About four hours","Until the morning","About two minutes"],
   "‏about fifteen minutes."]]);

S("Your book is two days late, so there is a small fine of five riyals. You can keep the second book for one more week if you need it.",
 [["Where is this conversation?",["In a library","In a bookshop","In a classroom","In a post office"],
   "تأخيرُ كتابٍ وغرامةٌ وتمديدُ الاستعارة ⇐ مكتبة."],
  ["How long can the second book be kept?",["One more week","Two more days","One more month","It must be returned today"],
   "‏one more week."]]);

/* ═══ أخبارٌ وإعلانات ═══ */
S("Tomorrow will be cloudy in the morning with light rain in the afternoon. Temperatures will drop to eighteen degrees at night. Drivers should be careful on wet roads.",
 [["What will the weather be like in the afternoon?",["Light rain","Clear and sunny","Very hot","Snowy"],
   "‏light rain in the afternoon."],
  ["Who is the warning for?",["Drivers","Students","Farmers","Pilots"],
   "‏Drivers should be careful."]]);

S("The new sports hall will open next month. Students can register from Sunday. The fee is one hundred riyals for the whole term, and it is free for those who join the school team.",
 [["When can students register?",["From Sunday","Next month","Today","After the term ends"],
   "‏register from Sunday — والافتتاحُ الشهرَ القادم، فلا تخلط بينهما."],
  ["Who pays nothing?",["Members of the school team","Students in the senior school","Students who are new here","Nobody at the school does"],
   "‏free for those who join the school team."]]);

/* ═══ حواراتٌ تحتاج استنتاجًا ═══ */
S("You look tired today. — I know. I studied until two in the morning for the chemistry test, and then I couldn't sleep at all. — You should rest after school.",
 [["Why is the speaker tired?",["He studied very late","He played football yesterday","He travelled by night","He is rather ill"],
   "‏studied until two in the morning."],
  ["What is the advice?",["To rest after school","To study much more","To see a doctor","To sleep in class"],
   "‏You should rest after school."]]);

S("Did you finish the project? — Almost. I wrote the report, but I still need to draw the charts. I'll send it to you before Friday, I promise.",
 [["Is the project finished?",["No, part of it is left","Yes, it is finished and checked","It has not been started yet","It was cancelled by the teacher"],
   "‏Almost — كتب التقريرَ وبقيت الرسوم."],
  ["When will he send it?",["Before Friday","On Saturday","This evening","Next month"],
   "‏before Friday."]]);

S("I called you three times yesterday but your phone was off. — Sorry, the battery died and I left my charger at my uncle's house. I got it back this morning.",
 [["Why did the speaker not answer?",["His phone had no battery","He was asleep at home","He was angry with him","He had changed his number"],
   "‏the battery died."],
  ["Where was the charger?",["At his uncle's house","In his school bag","At the school itself","In the family car"],
   "‏at my uncle's house."]]);

S("Our team lost the match, but I'm not sad. We played much better than last time, and the coach said we only need more practice before the final.",
 [["How does the speaker feel?",["Not sad, he sees progress","Very angry about the result","Afraid of the new coach","Bored with the football games"],
   "قال I'm not sad وأثنى على تحسّنِ الأداء."],
  ["What does the team need?",["More practice","A new coach","New players","A longer rest"],
   "‏we only need more practice."]]);

S("Could you help me carry these boxes to the second floor? — Of course, but let's use the lift. They look heavy, and the stairs are narrow.",
 [["What does the first speaker ask for?",["Help carrying boxes","Directions to the lift","A new box","Someone to open the door"],
   "‏help me carry these boxes."],
  ["Why does the second speaker prefer the lift?",["The boxes are heavy and the stairs are narrow","The lift is faster than the narrow stairs are","The stairs are closed for repair until next week","He is tired and cannot carry them up there"],
   "‏They look heavy, and the stairs are narrow."]]);

S("I'm thinking of studying engineering, like my brother. But my father says I should choose what I love, not what my family chose. I still have a year to decide.",
 [["What is the speaker's father's advice?",["To choose what he loves","To study engineering like him","To follow his older brother","To decide quickly this year"],
   "‏choose what you love, not what your family chose."],
  ["How much time does he have?",["A year","A month","A week at least","No time left"],
   "‏I still have a year to decide."]]);

/* ═══════════════════════════════════════════════════════════════════
   التوسعةُ الأولى — طلبُ الأب (١٨ نوفمبر ٢٠٢٦) بعد القياس.

   كان البنكُ عشرين نصًّا = أربعين سؤالًا، وحسنٌ أجاب مئةً وأربعةً
   وأربعين سؤالًا في تسعَ عشرةَ جلسة — أي أنّ كلَّ سؤالٍ مرَّ عليه ٣٫٦
   مرّاتٍ في المتوسّط. فصعودُه من ٥٤٪ إلى ٨٤٪ لا يُفصَل فيه الحفظُ عن
   المهارة. ولا يُصلَح ذلك بترتيبٍ ولا بخوارزميّة: البنكُ نفد.

   وزيدت أربعون نصًّا بالشروطِ نفسِها: أربعةُ خيارات، والصحيحُ أوّلٌ
   وتخلطه الصفحة، وسؤالان لكلِّ نصّ — أحدهما تفصيلٌ دقيقٌ والآخرُ فكرةٌ
   أو استنتاج. والمواضيعُ جديدةٌ كلُّها: قوبِلت بالعشرين قبل الكتابة
   فلا بنكٌ ولا مطعمٌ ولا مطارٌ مكرَّر.
   ═══════════════════════════════════════════════════════════════════ */

/* ═══ خدماتٌ ومعاملات ═══ */
S("Your parcel arrived at our branch on Sunday, but nobody was home when we tried to deliver it. You can collect it yourself before Thursday, or we will send it back to the seller.",
 [["What happened when they tried to deliver?",["Nobody was at home","The address was wrong","The parcel was damaged","The branch was closed"],
   "‏nobody was home when we tried to deliver it."],
  ["What happens if he does not collect it?",["It goes back to the seller","It is thrown away at once","The fee doubles after one week","It waits there for another month"],
   "‏we will send it back to the seller."]]);

S("The machine outside is not working, so please use the one inside the branch. If you only need to deposit cash, the counter on your left is faster than waiting here.",
 [["Which machine should the customer use?",["The one inside the branch","The one outside the branch","Both of the two machines","Neither of the two machines"],
   "‏please use the one inside the branch."],
  ["What is faster for depositing cash?",["The counter on the left","The machine inside the branch","The machine outside the branch","The counter on the right"],
   "‏the counter on your left is faster."]]);

S("I need something for a sore throat, please. — This syrup works well, but take it after meals, not before. And if you still feel pain after four days, you should see a doctor.",
 [["When should he take the syrup?",["After meals","Before meals","With water only","At night only"],
   "‏take it after meals, not before."],
  ["What should he do if the pain continues?",["See a doctor","Buy a second bottle","Stop eating","Take two spoons"],
   "‏if you still feel pain after four days, you should see a doctor."]]);

S("The lift in building B is out of order until Wednesday. Staff on the upper floors should use the stairs at the end of the corridor. We are sorry for the trouble.",
 [["Why must people use the stairs?",["The lift is out of order","The corridor is closed for cleaning","The building is full of people","It is good exercise for everybody"],
   "‏The lift in building B is out of order."],
  ["Where are the stairs?",["At the end of the corridor","Next to the lift on each floor","Outside the building","On the roof"],
   "‏the stairs at the end of the corridor."]]);

S("Good afternoon. Your car needs new brakes, and that will take about three hours. We can also change the oil today, but the tyres can wait until your next visit.",
 [["How long will the work take?",["About three hours","About one hour","Some night hours","About three days"],
   "‏that will take about three hours."],
  ["What does the mechanic say can wait?",["The tyres","The brakes","The oil","The battery"],
   "‏the tyres can wait until your next visit."]]);

S("Attention shoppers. A small boy named Faisal is waiting at the customer service desk near the main entrance. If he is with you, please come and collect him now.",
 [["Where is the boy waiting?",["At the customer service desk","At the main gate of the mall","In the toy section","In the car park"],
   "‏waiting at the customer service desk near the main entrance."],
  ["Why is the announcement being made?",["A child is lost","A shop is closing","A sale is starting","The mall is closing"],
   "‏طفلٌ ينتظر ويُطلَب من أهلِه أخذُه ⇐ طفلٌ تائه."]]);

S("Our internet has been very slow since Monday. — Let me check your line. I can see a problem outside the house, so a technician will visit tomorrow between nine and twelve.",
 [["Where is the problem?",["Outside the house","Inside the router","In the computer","At the main office"],
   "‏I can see a problem outside the house."],
  ["When will the technician come?",["Tomorrow morning","This evening","On Monday","Next week"],
   "‏tomorrow between nine and twelve."]]);

S("This month's bill is higher than usual because of the hot weather. If you pay before the twentieth, there is no extra charge. After that, a late fee is added.",
 [["Why is the bill higher?",["Because of the hot weather","Because of a small mistake","Because of a new service","Because of a price rise"],
   "‏higher than usual because of the hot weather."],
  ["What happens after the twentieth?",["A late fee is added","The service stops for everybody","The price falls a little","Nothing changes for the customer"],
   "‏After that, a late fee is added."]]);

S("Could you take me to the central station, please? — Of course, but the main road is closed for repairs, so I will take the ring road. It is a little longer but much faster today.",
 [["Why will the driver take the ring road?",["The main road is closed","The ring road is shorter","The passenger asked for it","There is no traffic today"],
   "‏the main road is closed for repairs."],
  ["What does the driver say about the ring road?",["It is longer but faster","It is shorter and faster","It is longer and slower","It is closed as well"],
   "‏a little longer but much faster today."]]);

S("Welcome to the museum. Photography is allowed in every hall except the one on your right, where the old manuscripts are kept. Please also keep your voice low near them.",
 [["Where is photography not allowed?",["In the manuscripts hall","In the main entrance","In every single hall","In the outer garden"],
   "‏allowed in every hall except the one on your right, where the old manuscripts are kept."],
  ["What else does the guide ask visitors to do?",["Keep their voices low","Leave their heavy bags","Walk a bit quickly","Stay near each other"],
   "‏keep your voice low near them."]]);

/* ═══ المدرسةُ والنشاطُ الطلّابيّ ═══ */
S("The results of the student council election will be announced on Sunday after the second period. The three winners will meet the headmaster at noon to plan this year's activities.",
 [["When will the results be announced?",["On Sunday after the second period","On Sunday in the early morning","On Monday just before the noon","At the end of the week"],
   "‏on Sunday after the second period."],
  ["Why will the winners meet the headmaster?",["To plan this year's activities","To receive their prizes later","To take a group photograph","To repeat the school election"],
   "‏to plan this year's activities."]]);

S("The science fair is in two weeks. Each group needs a poster and a short demonstration, but not a written report. Groups of four are allowed this year, not three.",
 [["What do the groups NOT need?",["A written report","A large poster","A short demonstration","A group name"],
   "‏a poster and a short demonstration, but not a written report."],
  ["How many students can be in a group this year?",["Four","Three","Five","Two"],
   "‏Groups of four are allowed this year, not three."]]);

S("The deadline for the history essay has moved from Wednesday to the following Sunday. Mr Nasser said this is the last change, so anyone who is late after that will lose five marks.",
 [["When is the new deadline?",["The following Sunday","Wednesday","The following Wednesday","The end of term"],
   "‏moved from Wednesday to the following Sunday."],
  ["What happens to late work after the new date?",["It loses five marks","It is not accepted","It is marked normally","It loses half the marks"],
   "‏anyone who is late after that will lose five marks."]]);

S("The robotics club meets every Tuesday in the computer lab, not the workshop. Beginners are welcome, and you do not need to bring anything — all the parts are provided.",
 [["Where does the club meet?",["In the computer lab","In the school workshop","In the school library","In the science lab"],
   "‏in the computer lab, not the workshop."],
  ["What must members bring?",["Cheques","Their own tools","Tools","A small fee"],
   "‏you do not need to bring anything — all the parts are provided."]]);

S("Tomorrow at ten there will be a fire drill. When you hear the bell, leave your bags and walk — do not run — to the football field and wait with your teacher.",
 [["What should students do with their bags?",["Leave them","Carry them","Lock them","Give them to the teacher"],
   "‏leave your bags."],
  ["Where should they go?",["To the football field","To the main gate","To the car park","To the school hall"],
   "‏walk to the football field."]]);

S("The cafeteria will serve only sandwiches this week because the main kitchen is being cleaned. Hot meals come back on Sunday, and the prices will stay the same.",
 [["Why are there no hot meals?",["The kitchen is being cleaned","The cook is away today","Prices went up this week","The cafeteria is closed today"],
   "‏because the main kitchen is being cleaned."],
  ["What will happen to the prices?",["They will stay the same","They will rise a little","They will fall a little","They are not mentioned anywhere"],
   "‏the prices will stay the same."]]);

S("If you want to join the trip to the farm, bring the signed form and forty riyals by Tuesday. Students who bring the money without the form cannot travel.",
 [["What must students bring?",["The signed form and the money","Just the money and nothing else","Just the form and nothing else","A letter from a family doctor"],
   "‏bring the signed form and forty riyals."],
  ["What happens if a student brings the money only?",["He cannot travel","He pays more","He travels anyway","He waits for the next trip"],
   "‏Students who bring the money without the form cannot travel."]]);

S("I left my jacket in the gym on Thursday. — Several jackets are in the lost and found box in the office. Come after the last period and look through them yourself.",
 [["Where should he look for the jacket?",["In the office","In the gym","In the classroom","At the main gate"],
   "‏in the lost and found box in the office."],
  ["When should he come?",["After the last period","Before the school day","During the morning break","On Thursday next week"],
   "‏Come after the last period."]]);

S("Parents are asked not to park in front of the school gate in the morning. Please use the side street instead, so the buses can enter and leave safely.",
 [["Where should parents park?",["In the side street","In front of the gate","Inside the school yard","At the bus stop"],
   "‏Please use the side street instead."],
  ["Why is this asked?",["So the buses can enter and leave safely","Because the gate of the school is broken","Because the street in front is rather narrow","To keep the school quiet in the morning"],
   "‏so the buses can enter and leave safely."]]);

S("Library books can now be reserved online. When the book you want is returned, you will get a message, and it will be kept for you for three days only.",
 [["How can books be reserved now?",["Online","Phone","At the desk only","By email"],
   "‏can now be reserved online."],
  ["How long is the book kept?",["Three days","One week","Until the end of term","One day"],
   "‏kept for you for three days only."]]);

/* ═══ محادثاتٌ بين اثنين — الاستنتاجُ أكثرُ من التفصيل ═══ */
S("You seem quiet today. Is everything all right? — I'm fine, just thinking. My cousin is moving to another city next month, and we have been neighbours since we were children.",
 [["How does the speaker probably feel?",["Sad about his cousin leaving","Angry with his older cousin","Excited about the coming move","Worried about the coming exam"],
   "جارٌ منذ الطفولةِ وسيرحل ⇐ حزنٌ لا غضبٌ ولا فرح."],
  ["What is happening next month?",["His cousin is moving away","He is moving away soon","His cousin is visiting them","They are starting a school"],
   "‏My cousin is moving to another city next month."]]);

S("Did you watch the match last night? — No, I had to finish my project. But my brother told me the score, so please don't describe the goals. I want to see it myself tonight.",
 [["Why didn't he watch the match?",["He was finishing a project","He was asleep by then","He does not like football","The television was badly broken"],
   "‏I had to finish my project."],
  ["What does he ask his friend not to do?",["Describe the goals","Tell him the score","Watch it again","Come tonight"],
   "‏please don't describe the goals."]]);

S("This recipe says two cups of flour, but I only have one. — Then make half of everything else too: one egg instead of two, and half a cup of milk. It will still work.",
 [["What is the problem?",["There is not enough flour","There are no eggs left","There is no fresh milk","The recipe itself is missing"],
   "‏two cups of flour, but I only have one."],
  ["What is the advice?",["Halve all the other amounts","Buy more flour and sugar","Use water instead of it","Try another recipe for it"],
   "‏make half of everything else too."]]);

S("Excuse me, where is the bookshop? — Go up to the first floor, turn left at the coffee shop, and it is at the end, next to the bank. If you reach the cinema, you have gone too far.",
 [["Where should she turn left?",["At the coffee shop","At the old bank","At the old cinema","At the glass lift"],
   "‏turn left at the coffee shop."],
  ["What does it mean if she reaches the cinema?",["She has walked too far","She has arrived at it","She must then turn right","The coffee shop is closed"],
   "‏If you reach the cinema, you have gone too far."]]);

S("I finished the novel you lent me. — Already? What did you think? — The beginning was slow, but the last fifty pages changed my mind completely. I'll bring it back on Sunday.",
 [["What did he think of the novel?",["He disliked the start but liked the end","He liked it from the start to end","He disliked it from the start to end","He did not finish it to the end"],
   "‏The beginning was slow, but the last fifty pages changed my mind."],
  ["When will he return it?",["On Sunday","Today","Next month","He will keep it"],
   "‏I'll bring it back on Sunday."]]);

S("Shall we go to the beach on Friday? — The forecast says wind and dust. Why don't we wait for Saturday? The weather will be clear, and the road will be quieter too.",
 [["Why not go on Friday?",["Wind and dust are expected","The beach is closed then","It will rain that day","They are busy that day"],
   "‏The forecast says wind and dust."],
  ["What is one reason to go on Saturday?",["The road will be quieter","It will be much cheaper","The beach opens much later","Their friends will come too"],
   "‏the road will be quieter too."]]);

S("My grandfather always says the same thing: do the hard task first, while your mind is fresh. I used to laugh at that, but this year I tried it, and my marks went up.",
 [["What is the grandfather's advice?",["Do the hard task first","Rest a while before studying","Study late at the night","Ask for help early enough"],
   "‏do the hard task first, while your mind is fresh."],
  ["How did the speaker feel about it before?",["He used to laugh at it","He used to follow it closely","He rarely heard it before now","He argued about it with him"],
   "‏I used to laugh at that."]]);

S("Which plan should I choose? — If you call a lot, take the first one. If you mostly use the internet, the second is better value. Both cost the same every month.",
 [["Which plan suits someone who uses the internet a lot?",["The second one","The first one","Either of them","Neither of them"],
   "‏If you mostly use the internet, the second is better value."],
  ["What is the same in both plans?",["The monthly cost","The internet speed","The number of calls","The contract length"],
   "‏Both cost the same every month."]]);

S("I'm looking for a summer course, not a job. — The university runs one in July for three weeks. It is free for school students, but you must apply before the end of May.",
 [["How long is the course?",["Three weeks","One week","Three months","One summer"],
   "‏in July for three weeks."],
  ["What must he do before the end of May?",["Apply for a place","Pay the full fee","Pass a written test","Visit the university itself"],
   "‏you must apply before the end of May."]]);

S("The delivery came, but one of the three boxes is missing. — I'm sorry about that. I can send the missing box tomorrow, or refund that part of your order. Which do you prefer?",
 [["What is the problem?",["One box did not arrive","The boxes were badly damaged","The order was rather late","The address was quite wrong"],
   "‏one of the three boxes is missing."],
  ["What are the two choices?",["Receive it tomorrow or get the money back","Wait a week longer or cancel the order","Keep it or return it to the shop","Pay more for it or pay much less"],
   "‏send the missing box tomorrow, or refund that part."]]);

/* ═══ إعلاناتٌ ورسائلُ صوتيّة ═══ */
S("This is a message for Khalid. Your appointment on Monday has been moved to Tuesday at the same time. Please press one to confirm, or call us back before Sunday evening.",
 [["What has changed?",["The day of the appointment","The time of the appointment","The place of the appointment","The doctor at the appointment"],
   "‏moved to Tuesday at the same time — اليومُ تغيّر لا الساعة."],
  ["What should he do if he cannot press one?",["Call back before Sunday evening","Come on Monday morning anyway","Send a short text message","Wait for another phone call"],
   "‏call us back before Sunday evening."]]);

S("Because of the sandstorm, schools in the eastern districts will start two hours late tomorrow. Schools in the north will open at the usual time. Drivers should be careful on the ring road.",
 [["Which schools start late?",["Those in the eastern districts","Those in the far north","Schools across the city districts","Those in the southern districts"],
   "‏schools in the eastern districts will start two hours late."],
  ["What are drivers warned about?",["To be careful on the ring road","To avoid the centre of the city","To stay at home for the morning","To use the public transport this morning"],
   "‏Drivers should be careful on the ring road."]]);

S("Flight three-oh-eight to Riyadh is delayed by one hour because of a technical check. Passengers may stay in the lounge, and we will announce the new boarding time at six.",
 [["Why is the flight delayed?",["Because of a technical check","Because of the bad weather","Because the crew is late","Because of a short strike"],
   "‏because of a technical check."],
  ["When will the new boarding time be announced?",["At six","In one hour","At three-oh-eight","Tomorrow"],
   "‏we will announce the new boarding time at six."]]);

S("Thank you for staying with us. Checkout is at twelve, but if you need a late checkout we can give you until two for no extra charge today. Just tell reception this morning.",
 [["What is the normal checkout time?",["Twelve","Two","Ten","Eleven"],
   "‏Checkout is at twelve."],
  ["What must the guest do to get a late checkout?",["Tell reception this morning","Pay an extra fee","Book one more night","Call after twelve noon"],
   "‏Just tell reception this morning."]]);

S("One ticket to Abha, please. — The morning bus is full, but there are seats on the two o'clock one. It arrives at nine in the evening, and it stops once for a meal.",
 [["Which bus can he take?",["The two o'clock bus","The early morning bus","The late evening bus","Each of the buses"],
   "‏The morning bus is full, but there are seats on the two o'clock one."],
  ["How many stops does it make?",["One","Two","None","Three"],
   "‏it stops once for a meal."]]);

S("The swimming pool will close for maintenance from the first to the tenth of next month. Members will not pay for those days, and the time will be added to the end of their subscription.",
 [["How long will the pool be closed?",["Ten days","One month","One week","Two weeks"],
   "من الأوّلِ إلى العاشر ⇐ عشرةُ أيّام."],
  ["What happens to the members' money?",["The days are added to their subscription","It is returned to them in cash","It is lost and not given back","They pay half of it next month"],
   "‏the time will be added to the end of their subscription."]]);

S("The second-hand bicycle is in good condition, but the front tyre needs changing. I'm asking three hundred riyals, and I can deliver it free if you live inside the city.",
 [["What is wrong with the bicycle?",["The front tyre needs changing","The brakes are worn out","It is very old now","The seat is badly broken"],
   "‏the front tyre needs changing."],
  ["When is delivery free?",["If the buyer lives inside the city","If he pays for it in cash","If he buys it on that day","At each hour of the working day"],
   "‏I can deliver it free if you live inside the city."]]);

S("Volunteers are needed for the book fair next weekend. You do not need experience, but you must be able to work both days, Friday and Saturday, from four until eight.",
 [["What is required of volunteers?",["To work both days","To have some experience","To bring their books","To pay a fee"],
   "‏you must be able to work both days."],
  ["What hours will they work?",["From four until eight","From eight until four","During the night hours","Early in the morning"],
   "‏from four until eight."]]);

S("I have two tickets for the match, but my friend cannot come now. If anyone wants the second one, message me before Thursday. I'm not selling it — it's free.",
 [["Why is the ticket available?",["His friend cannot come","He bought too many","He changed his mind","The match was moved"],
   "‏my friend cannot come now."],
  ["How much does the ticket cost?",["Cheques","The full price","Half","It is not said"],
   "‏I'm not selling it — it's free."]]);

S("Please remember that the hall must be empty by five, because another group uses it after us. Take your chairs back to the store room and switch off the lights before you leave.",
 [["Why must the hall be empty by five?",["Another group uses it","It is cleaned then","The building closes then","The lights go off"],
   "‏because another group uses it after us."],
  ["What are two things they must do?",["Return the chairs and switch off the lights","Lock the front door and leave the key","Clean the floor and close the two windows","Move the tables and open the two windows"],
   "‏Take your chairs back to the store room and switch off the lights."]]);

/* ═══ توسيعُ ٢٠ نوفمبر ٢٠٢٦ — تسعون نصًّا ═══════════════════════
   طلبُ الأب: «ما أبي التكرار يزيد عن مرّتين … وحتى التحصيلي».
   وستّون نصًّا بسؤالَين سعتُها مئتان وأربعون عرضًا، والجلسةُ ستّةُ
   أسئلة، فأربعون جلسةً ثمّ دورةٌ جديدة. فصارت مئةً وخمسين نصًّا
   وثلاثَ مئةِ سؤالٍ — ستُّ مئةِ عرضٍ، أي مئةُ جلسةٍ قبل الدورةِ الثانية. */
S("Good morning. This is a reminder that the school bus will not stop at the corner of King Street this week. The road is being repaired, so please wait at the mosque instead. The bus will come ten minutes earlier than usual.",
 [["Where should students wait this week?",["At the mosque","At the corner of King Street","At school","At the bus station"],
   "قال: please wait at the mosque instead — بدلًا من الزاوية."],
  ["What else has changed?",["The bus comes earlier","The bus comes later","There is no bus","The bus is bigger"],
   "‏ten minutes earlier than usual — أبكرَ بعشرِ دقائق."]]);

S("Hello, I bought these shoes last Thursday, but when I got home I found that one of them has a mark on the side. I still have the receipt. I would prefer another pair in the same size rather than my money back.",
 [["What is wrong with the shoes?",["One has a mark on it","They are the wrong size","They are the wrong colour for the printed page","They are too expensive"],
   "‏a mark on the side — علامةٌ في الجانب."],
  ["What does the customer want?",["Another pair the same size","His money returned to him","A larger size of it","A discount on the price"],
   "قال: another pair in the same size rather than my money back."]]);

S("Attention passengers on flight six-two-one to Dubai. Boarding will begin at gate fourteen, not gate four as printed on your ticket. Passengers travelling with small children may board first. We expect to leave on time.",
 [["Which gate should passengers use?",["Gate fourteen","Gate four","Gate six","Gate twenty-one"],
   "‏gate fourteen, not gate four — والتصحيحُ بعد «not»."],
  ["Who may board first?",["Passengers with small children","Passengers in the front rows","Passengers without luggage","Passengers over sixty"],
   "‏travelling with small children may board first. — أصحابُ الأطفالِ الصغارِ يصعدون أوّلًا."]]);

S("Thank you for calling the clinic. Doctor Salem is not available on Wednesday, but he can see you on Thursday at four, or on Saturday morning. If the pain becomes worse before then, please come to the emergency department.",
 [["When can the patient see the doctor?",["On Thursday afternoon","On Wednesday afternoon","On Friday morning","On Saturday evening"],
   "‏Thursday at four — أي بعد الظهر."],
  ["What should the patient do if the pain gets worse?",["Go to the emergency department","Wait until the next Saturday","Call again on Wednesday morning","Take more of the medicine"],
   "قال: please come to the emergency department."]]);

S("Excuse me, I am looking for the city library. Walk straight to the end of this street, then turn left at the bank. It is the tall grey building opposite the post office. It takes about five minutes on foot.",
 [["Where should the person turn?",["Left at the bank","Right at the bank","Left at the post office","Right at the library"],
   "‏turn left at the bank. — يسارًا عند المصرف."],
  ["What is the library opposite?",["The post office","The main bank","A girls' school","The large hospital"],
   "‏opposite the post office — مقابلَ مكتبِ البريد."]]);

S("I am afraid your parcel has not arrived yet. According to our system it left the warehouse on Monday and is now in the city, but the driver could not find your address. Could you confirm the building number for me?",
 [["What is the problem with the parcel?",["The driver could not find the address","It was sent to another nearby branch","It was damaged on the way there","It went to another city by mistake"],
   "‏the driver could not find your address. — السائقُ لم يجد العنوان."],
  ["What does the speaker ask for?",["The building number","A new address","Payment","A signature at the end of the form"],
   "قال: confirm the building number."]]);

S("Welcome to the museum. Photography is allowed in the main hall but not in the room with the old manuscripts, because the light damages the paper. Bags larger than a laptop must be left at the desk near the entrance.",
 [["In which room is photography forbidden?",["In the manuscripts room","In the main hall","At the main entrance","In the outer garden"],
   "‏not in the room with the old manuscripts. — لا في غرفةِ المخطوطات."],
  ["Why is it not allowed there?",["The light harms the paper","The room is too small","Visitors make too much noise","The objects there are new"],
   "‏the light damages the paper. — الضوءُ يُتلِف الورق."]]);

S("Our meeting tomorrow will be shorter than planned. I have to leave at eleven for another appointment, so let us begin with the budget and leave the new website until next week. Please read the figures before you come.",
 [["Why will the meeting be shorter?",["The speaker has another appointment","The room is needed elsewhere","Fewer people will come today","The subject is quite easy"],
   "‏I have to leave at eleven for another appointment. — عنده موعدٌ آخرُ في الحاديةَ عشرة."],
  ["What will be discussed tomorrow?",["The budget","The new website","Both equally","Neither"],
   "‏begin with the budget and leave the website until next week. — الميزانيّةُ اليومَ والموقعُ الأسبوعَ القادم."]]);

S("I have been studying English for three years, but I still find listening the hardest part. Reading is easier because I can go back and look again. When people speak quickly I lose the first word and then everything after it.",
 [["Which skill does the speaker find hardest?",["Listening","Reading","Writing","Speaking"],
   "قال: I still find listening the hardest part."],
  ["Why is reading easier for the speaker?",["He can look again","It is much shorter","He reads rather slowly","He likes the subject"],
   "‏I can go back and look again. — في القراءةِ يرجع وينظر ثانيةً."]]);

S("This is an announcement for all residents. The water will be cut off tomorrow between nine in the morning and two in the afternoon while the pipes are cleaned. Please fill a container tonight. We are sorry for the trouble.",
 [["When will the water be cut off?",["From nine until two","From two until nine","During the night hours","Late in the night"],
   "‏between nine in the morning and two in the afternoon. — من التاسعةِ صباحًا إلى الثانيةِ بعد الظهر."],
  ["What are residents advised to do?",["Fill a container tonight","Leave the top floor","Call the main office","Boil the tap water"],
   "قال: please fill a container tonight."]]);

S("The restaurant is full at the moment, but a table by the window will be free in about twenty minutes. If you prefer, we have seats outside now. The kitchen closes at ten thirty, so there is still plenty of time.",
 [["What is offered immediately?",["Seats outside","A table by the window","A room","A table upstairs"],
   "‏we have seats outside now. — مقاعدُ في الخارجِ متاحةٌ الآن."],
  ["When does the kitchen close?",["At ten thirty","At ten","At eleven","At twenty past ten"],
   "‏The kitchen closes at ten thirty. — المطبخُ يُغلِق العاشرةَ والنصف."]]);

S("Your essay was well organised and your examples were clear, but you used the same three words again and again. Next time choose different words for the same idea. Also check your last paragraph: you repeated the introduction.",
 [["What did the teacher praise?",["The organisation and examples","The vocabulary and spelling","The length of it","The handwriting of it"],
   "‏well organised and your examples were clear. — أثنى على التنظيمِ والأمثلة."],
  ["What was wrong with the last paragraph?",["It repeated the introduction","It was too short","It had no examples","It was quite missing"],
   "قال: you repeated the introduction."]]);

S("I would like to open an account, please. I have my identity card and a letter from my employer, but I do not have a bill with my address on it. Can I bring that tomorrow, or must I wait until I have everything?",
 [["What document is missing?",["A bill showing the address","The identity card of the customer","The employer's letter","A photograph"],
   "قال: I do not have a bill with my address on it."],
  ["What does the customer ask?",["Whether he can bring it tomorrow","Whether the new account is free","How much he should first deposit","Where the other branch is found"],
   "‏Can I bring that tomorrow. — سأل: أجيءُ بها غدًا؟"]]);

S("Rain is expected from Thursday evening until Saturday morning, with strong wind on Friday. If you are travelling north, leave early: the mountain road is often closed when the wind is this strong. Sunday should be clear.",
 [["When is the wind strongest?",["On Friday","On Thursday","On Saturday","On Sunday"],
   "‏with strong wind on Friday. — الريحُ الشديدةُ يومَ الجمعة."],
  ["Why should travellers leave early?",["The mountain road may close","The traffic is very heavy","The petrol stations will shut","The buses will stop running"],
   "‏the mountain road is often closed when the wind is this strong. — طريقُ الجبلِ يُغلَق مع هذه الريح."]]);

S("My brother and I share a room, and he studies late while I like to sleep early. We argued about it for a month until we agreed on a rule: the big light goes off at ten, and after that he uses a small lamp at his desk.",
 [["What was the disagreement about?",["When to turn off the light","Who cleans the room each day","The size of the meeting room","Noise from the street outside it"],
   "الخلافُ على وقتِ النوم والضوء."],
  ["How was it settled?",["The big light goes off at ten and he uses a lamp","The brother moved out of the room and went to another one","They stopped studying in that room and each went to his own","They bought thick curtains for the window and hung them up there"],
   "‏the big light goes off at ten, and after that he uses a small lamp. — الضوءُ الكبيرُ يُطفأ العاشرةَ ثمّ مصباحٌ صغير."]]);

S("Tickets bought online cost twenty-five, and tickets bought at the door cost thirty. Students pay half price with a valid card. The doors open at six, but the performance does not begin until seven, so come early for a good seat.",
 [["How much is a ticket at the door?",["Thirty","Twenty-five","Fifteen","Seven"],
   "‏at the door cost thirty. — على البابِ ثلاثون."],
  ["What time does the performance begin?",["At seven","At six","At half past six","At half past seven"],
   "‏the performance does not begin until seven. — العرضُ يبدأ السابعة."]]);

S("I applied for the job three weeks ago and I have not heard anything. I am calling to ask whether the position has been filled, because I have another offer and I must answer it by Sunday. I would rather work with you.",
 [["Why is the caller phoning?",["To ask whether the job is still open","To accept the job that was offered him","To refuse the job that was offered him","To ask about the salary and the hours"],
   "‏to ask whether the position has been filled. — يسأل: هل شُغِلت الوظيفة؟"],
  ["What is the caller's deadline?",["Sunday","Three weeks","Monday","Tomorrow"],
   "‏I must answer it by Sunday. — عليه الجوابُ قبل الأحد."]]);

S("The hotel has a room on the second floor with a view of the street, or a quieter room at the back with no view. Breakfast is included in both. If you want the quiet one, I should tell you that the lift does not reach that side.",
 [["What is the disadvantage of the quiet room?",["The lift does not reach it","It has no breakfast for the guests","It costs more","It is on the street"],
   "قال: the lift does not reach that side."],
  ["What is included in both rooms?",["Breakfast","A street view","Lift access","Parking"],
   "‏Breakfast is included in both. — الفطورُ في الغرفتَين كلتَيهما."]]);

S("Please read the question twice before you answer. Last year many students lost marks not because they did not know the material but because they answered a different question from the one on the paper. Take two minutes to plan.",
 [["Why did students lose marks last year?",["They answered the wrong question","They ran out of time","They did not study enough","They wrote far too little"],
   "‏they answered a different question from the one on the paper. — أجابوا سؤالًا غيرَ المكتوب."],
  ["What does the speaker advise?",["Reading twice and planning","Writing quickly","Answering the easy questions first","Asking the teacher"],
   "‏read the question twice … Take two minutes to plan. — اقرأه مرّتَين وخطِّط دقيقتَين."]]);

S("I used to drive to work, but parking near the office became impossible and I was spending an hour looking for a space. Now I take the train and walk the last part. It takes the same time, but I arrive in a better mood.",
 [["Why did the speaker stop driving?",["Parking was impossible","The car broke down","The train is cheaper","The office moved"],
   "‏parking near the office became impossible. — الوقوفُ قربَ المكتبِ تعذّر."],
  ["What does the speaker say about the journey now?",["It takes the same time but he feels better","It is a great deal faster than it was","It is much slower than it was before now","It is more expensive than it was before now"],
   "‏It takes the same time, but I arrive in a better mood. — الوقتُ نفسُه والمِزاجُ أحسن."]]);

S("The library will be closed for two weeks in July while the shelves are replaced. Books borrowed in June may be kept until August without a fine. The reading room upstairs will stay open for students with examinations.",
 [["What will stay open in July?",["The reading room upstairs","The main lending library","The main borrowing desk","The children's reading room"],
   "‏The reading room upstairs will stay open. — قاعةُ المطالعةِ في الأعلى تبقى مفتوحة."],
  ["What happens to books borrowed in June?",["They may be kept until August","They must be returned in June","They are lost from the record","A small fine is charged daily"],
   "‏may be kept until August without a fine. — تُبقى إلى أغسطس بلا غرامة."]]);

S("Could you look at this photograph? We are trying to decide which one to put on the front page. The first one is sharper, but the second one shows the whole crowd. I think the crowd matters more than the detail here.",
 [["What is the advantage of the second photograph?",["It shows the whole crowd","It is sharper than that","It is sharper in colour","It is larger than that"],
   "‏the second one shows the whole crowd. — الثانيةُ تُظهِر الحشدَ كلَّه."],
  ["Which does the speaker prefer?",["The second one","The first one","Neither of them","Both of them"],
   "‏the crowd matters more than the detail — فيُفضّل الثانية."]]);

S("I need to return this book, but I have lost the receipt. I can show you the message that came to my phone when I paid. If a receipt is necessary, I understand, but I hope the message is enough because I paid by card.",
 [["What has the customer lost?",["The receipt","The book","The card","The phone"],
   "قال: I have lost the receipt."],
  ["What can the customer show instead?",["A message on the phone","Another receipt from the shop","A bank statement on paper","A cheque from the bank"],
   "‏the message that came to my phone when I paid. — الرسالةُ التي وصلت هاتفَه عند الدفع."]]);

S("Our team plays on Saturday at five. The pitch is the one behind the new school, not the old one near the market. Bring both shirts, because if the other team wears white we will have to change. Be there by half past four.",
 [["Which pitch will be used?",["The one behind the new school","The one near the old market","The hall inside the old school","The stadium in the city centre"],
   "‏behind the new school, not the old one near the market. — خلفَ المدرسةِ الجديدةِ لا القديمة."],
  ["Why should players bring both shirts?",["In case the other team wears white","Because it may rain during the match","Because one of them is too small","For the photograph after the match ends"],
   "‏if the other team wears white we will have to change. — إن لبِس الخَصمُ الأبيضَ لزِم التغيير."]]);

S("The course lasts eight weeks, with one evening class and one online session each week. There is no final examination, but you must hand in four short pieces of work. Students who miss more than three classes cannot receive the certificate.",
 [["How is the course assessed?",["By four short pieces of work","By one final written examination paper","By the attendance of the class","By an interview at the end"],
   "‏no final examination, but … four short pieces of work. — لا اختبارَ نهائيٌّ بل أربعةُ أعمالٍ قصيرة."],
  ["How many classes may a student miss?",["Three","Four","Eight","None"],
   "‏more than three classes — فثلاثٌ هي الحدّ."]]);

S("I am sorry, the price on the shelf was not changed after the offer ended last week. The correct price is forty. I understand that is annoying, and since the mistake was ours I will give you the lower price this time.",
 [["Why was the price on the shelf wrong?",["The offer had ended and the label was not changed","The product was new and had just come to the shop","The customer misread it","The system failed"],
   "‏the price on the shelf was not changed after the offer ended. — السعرُ لم يُحدَّث بعد انتهاءِ العرض."],
  ["What will the customer pay?",["The lower price","Forty riyals altogether","By a cheque","Double the price"],
   "‏I will give you the lower price this time. — سيُعطيه السعرَ الأقلَّ هذه المرّة."]]);

S("Before you use the machine, read the sticker on the side. It must be switched off at the wall before you open the top, and the filter has to be dry. Most of the problems we are called about come from a wet filter.",
 [["What must be done before opening the top?",["Switch it off at the wall","Remove the filter from the top","Fill it with cold water first","Read the manual of the machine"],
   "‏It must be switched off at the wall before you open the top. — يُفصَل من الحائطِ قبل فتحِ الغطاء."],
  ["What causes most problems?",["A wet filter","A broken switch","Too much use","Some old stickers"],
   "‏Most of the problems … come from a wet filter. — أكثرُ الأعطالِ من مُرشِّحٍ رطب."]]);

S("My grandfather left school at twelve and taught himself to read the newspaper. He used to say that the hardest part was not the words but believing that a man his age could still learn. He read every day until he was eighty.",
 [["What did the grandfather teach himself?",["To read the newspaper","To write long letters","A second new language","The simple school mathematics"],
   "‏taught himself to read the newspaper. — علّم نفسَه قراءةَ الصحيفة."],
  ["What did he find hardest?",["Believing he could still learn","The long words in it","Finding the newspapers each day","His own poor weak eyesight"],
   "قال: not the words but believing that a man his age could still learn."]]);

S("Please note that the lecture has moved to the hall on the ground floor because more students registered than expected. The slides will be online on Sunday, but the examples we do together in class will not be, so come if you can.",
 [["Why did the lecture move?",["More students registered than expected","The room was badly damaged","The lecturer himself was changed","It was far too noisy"],
   "‏more students registered than expected. — المسجّلون أكثرُ من المتوقَّع."],
  ["What will not be online?",["The examples done in class","The slides","The reading list for the term","The timetable"],
   "‏the examples we do together in class will not be. — أمثلةُ الصفِّ لن تُنشَر."]]);

S("I ordered the blue one, and the one that came is black. I do not mind the colour very much, but I bought it as a gift and the person asked for blue. Can you send the blue one and collect this at the same time?",
 [["What is the problem with the order?",["The colour is wrong","The size is wrong","It arrived rather late","It is badly damaged"],
   "‏I ordered the blue one, and the one that came is black. — طلب الأزرقَ فجاءه الأسود."],
  ["What does the speaker ask the shop to do?",["An exchange at the same visit","A refund of the full money","A discount on the next order","An apology from the shop owner"],
   "‏send the blue one and collect this at the same time. — تبديلٌ في الزيارةِ نفسِها."]]);

S("The train to the airport leaves from platform three every twenty minutes. It is faster than the bus and the ticket costs the same, but there is no space for very large suitcases, so take the bus if you are carrying one.",
 [["Why might someone choose the bus?",["To carry a very large suitcase","Because it is a bit faster","Because it is a bit cheaper","Because it is much more frequent"],
   "‏no space for very large suitcases, so take the bus if you are carrying one. — لا مكانَ للحقائبِ الكبيرةِ فالباصُ أولى."],
  ["How often does the train run?",["Every twenty minutes","Three times hourly","Once each hour","Twice a day"],
   "‏every twenty minutes. — كلَّ عشرين دقيقة."]]);

S("I have marked the test papers. The average was better than last time, and nobody failed. However, almost everyone lost marks on question seven, so we will go through that question together before we start the new chapter.",
 [["What will the class do next?",["Go through question seven","Start the new chapter at once","Take the test again","Correct each other's papers"],
   "‏we will go through that question together before we start the new chapter. — سؤالُ سبعةٍ قبل الفصلِ الجديد."],
  ["What does the teacher say about the results?",["Better than last time, with no failures","Worse than it was the last time","The same as the last time again","A few of the students passed it"],
   "‏The average was better than last time, and nobody failed. — المعدّلُ أحسنُ ولا راسبَ فيهم."]]);

S("Excuse me, is this seat taken? I have a ticket for seat fourteen but someone is sitting in it, and he says his ticket also says fourteen. I think one of us has yesterday's date. Could you check them both, please?",
 [["What is the problem on the train?",["Two passengers have the same seat number","The seat is broken in that carriage","The passenger has lost his own ticket","The train is full of other passengers"],
   "‏his ticket also says fourteen. — تذكرتُه أيضًا أربعةَ عشر — مقعدٌ واحدٌ لاثنَين."],
  ["What does the passenger suspect?",["One ticket is for the wrong day","The other man is lying about it","The seat number is missing from it","The train was changed at the station"],
   "‏one of us has yesterday's date. — يُرجّح أنّ إحدى التذكرتَين بتاريخِ أمس."]]);

S("The shop opens at nine, but deliveries arrive at seven, so somebody must be here early. We take turns: one week each. If you cannot come on your week, swap with someone and tell me, and do not simply leave the door locked.",
 [["How is the early duty arranged?",["Each person takes a week in turn","The manager comes in early by himself","Nobody comes early at the shop now","Two people come in early each day"],
   "‏We take turns: one week each. — بالتناوبِ أسبوعًا لكلِّ واحد."],
  ["What must someone do if they cannot come?",["Swap and tell the speaker","Stay at home that day","Call the delivery driver directly","Open the shop rather late"],
   "‏swap with someone and tell me. — يُبادِل غيرَه ويُخبِر المسؤول."]]);

S("I enjoyed the film, but it was half an hour too long. The first part was excellent and I forgot I was watching a screen, then the story stopped moving and the same point was made three times. The ending was worth waiting for.",
 [["What did the speaker dislike?",["The middle, where the story stopped moving","The beginning, where the story moved slowly","The ending, which came far too quickly","The sound, which was often rather poor"],
   "‏the story stopped moving and the same point was made three times. — الوسطُ توقّفت فيه الحكايةُ وأُعيدت الفكرةُ ثلاثًا."],
  ["What does the speaker say about the ending?",["It was worth waiting for","It was rather disappointing indeed","It was far too quick","It was rather confusing indeed"],
   "‏The ending was worth waiting for. — النهايةُ استحقّت الانتظار."]]);

S("Do not put the medicine in the kitchen cupboard above the cooker: heat makes it weaker. Keep it somewhere cool and dark, and check the date on the box every few months. Anything older than the date should be taken to the pharmacy.",
 [["Why is the cupboard above the cooker unsuitable?",["Heat weakens the medicine","It is too high","It is too dark","Children can reach it"],
   "‏heat makes it weaker. — الحرارةُ تُضعِف الدواء."],
  ["What should be done with old medicine?",["Take it to the pharmacy","Throw it in the bin","Keep it for later use","Give it away to others"],
   "‏should be taken to the pharmacy. — يُردُّ إلى الصيدليّة."]]);

S("The new system saves time once you learn it, but the first week is slower than the old way. Nearly everyone who complained in the first week stopped complaining by the third. Please be patient and write down what confuses you.",
 [["What does the speaker say about the first week?",["It is slower than the old way","It is faster than the old way","It is the same as it was","It is the easiest of the three"],
   "‏the first week is slower than the old way. — الأسبوعُ الأوّلُ أبطأُ من القديم."],
  ["What does the speaker ask people to do?",["Be patient and note what confuses them","Return to the old system once again","Work for longer hours in the week","Train each other during the work hours"],
   "‏be patient and write down what confuses you. — الصبرُ وتدوينُ ما يُلبِس."]]);

S("My flight was cancelled and the next one was full, so I took a train instead and arrived six hours late. The airline paid for the train, which I did not expect. I was angry at the airport and much less angry by the evening.",
 [["How did the speaker finally travel?",["By train","By a later flight","By car","By bus"],
   "‏I took a train instead. — رَكِب القطارَ بدلًا من الطائرة."],
  ["What surprised the speaker?",["The airline paid for the train","The train was empty of people","The flight left ahead of time","Nobody apologised to him for it"],
   "‏The airline paid for the train, which I did not expect. — الشركةُ دفعت ثمنَ القطارِ وهو لم يتوقّع ذلك."]]);

S("If you are new to the gym, start with twenty minutes and add five minutes a week. People who begin with an hour usually stop within a month. The exercise you keep doing is worth more than the exercise you do perfectly once.",
 [["What is advised for beginners?",["Twenty minutes, adding five a week","A full hour from the start","Three hours in a single week","No exercise for the first month"],
   "‏start with twenty minutes and add five minutes a week. — عشرون دقيقةً ثمّ خمسٌ كلَّ أسبوع."],
  ["What is the speaker's main point?",["Continuing matters more than doing it perfectly once","Short exercise is useless for a beginner here","Beginners should rest a week before they start","The gym is far too expensive for him"],
   "‏The exercise you keep doing is worth more than the exercise you do perfectly once. — الدوامُ على القليلِ خيرٌ من كمالٍ مرّةً واحدة."]]);

S("I am sorry to say the position has been given to someone else. Your interview was strong and the committee discussed you for a long time. If a similar job opens here in the next few months, I would like to call you first.",
 [["What is the news?",["Someone else was given the job","The job is still open now","The interview must be repeated again","The job was cancelled by them"],
   "‏the position has been given to someone else. — الوظيفةُ أُعطِيت غيرَه."],
  ["What does the speaker offer?",["To call first about a similar job","A different job in another branch now","Advice on the interviews of the future","Money for the travel to the branch"],
   "‏I would like to call you first. — يَعِد بأن يتّصل به أوّلًا إن فُتِح مثلُها."]]);

S("Please remember to bring your own water bottle on the trip. There is a tap at the site but nothing is sold there, and the walk from the car park takes half an hour in the sun. Wear a hat and comfortable shoes.",
 [["What is available at the site?",["A tap","A shop","A restaurant","A bench"],
   "‏There is a tap at the site but nothing is sold there. — حَنفيّةٌ موجودةٌ ولا بيعَ هناك."],
  ["How long is the walk from the car park?",["Half an hour","About ten minutes","About an hour","Just five minutes"],
   "‏takes half an hour in the sun. — نصفُ ساعةٍ في الشمس."]]);

S("The engine noise you described is probably the belt, not the gearbox. The belt is cheap and we can change it today. If the noise continues afterwards, bring the car back and we will look at the gearbox without charging you again.",
 [["What does the mechanic think is wrong?",["The belt","The gearbox","The engine itself","The brakes"],
   "‏probably the belt, not the gearbox. — الحزامُ لا ناقلُ الحركة."],
  ["What happens if the noise continues?",["They will check the gearbox at no extra charge","The customer must pay for the repair work again","The car will be replaced with another of them","Little can be done about it by the garage"],
   "‏we will look at the gearbox without charging you again. — يُفحَص ناقلُ الحركةِ بلا أجرٍ ثانٍ."]]);

S("I learned more from the month I spent helping in my uncle's shop than from a year of reading about business. Nobody explained anything; I watched what happened when a customer was unhappy, and I remembered it because it mattered.",
 [["Where did the speaker learn most?",["In the uncle's shop","From the old books","At the old school","From a short course"],
   "‏I learned more from the month I spent helping in my uncle's shop. — شهرٌ في دكّانِ عمِّه أنفعُ من سنةِ قراءة."],
  ["Why does the speaker remember the lessons?",["Because they mattered at the time","Because they were written down carefully","Because they were repeated each day","Because they were simple and short"],
   "‏I remembered it because it mattered. — ثبت في ذهنِه لأنّه كان ذا أثر."]]);

S("Our office will move to the fourth floor at the end of the month. The lift is often slow in the morning, so the stairs may be quicker. The new space is smaller, which means we will share desks and book a desk the day before.",
 [["What is the disadvantage of the new office?",["It is smaller, so desks are shared","It has no lift in the building","It is further away from the station","It is right on the ground floor"],
   "‏The new space is smaller, which means we will share desks. — المكانُ أصغرُ فتُشترَك المكاتب."],
  ["How will desks be arranged?",["Booked the day before","By first to arrive","By the staff seniority","In no fixed order"],
   "‏book a desk the day before. — يُحجَز المكتبُ قبلَه بيوم."]]);

S("The recipe says thirty minutes, but in my oven it needs forty. Every oven is different, so look at the colour rather than the clock. When a knife comes out clean it is ready, and five minutes more will not improve it.",
 [["What does the speaker advise watching?",["The colour rather than the clock","The clock on the kitchen wall","The temperature of the hot oven","The recipe written in the book"],
   "‏look at the colour rather than the clock. — اللونُ لا الساعة."],
  ["How can you tell it is ready?",["A knife comes out clean","It smells sweet and warm","Thirty full minutes have passed","It stops rising in height"],
   "‏When a knife comes out clean it is ready. — إذا خرجت السكّينُ نظيفةً فقد استوى."]]);

S("You may use a dictionary in the first part of the examination but not in the second. Phones must be switched off, not silent, and left in your bag at the front of the room. You will have ten minutes to read before you write.",
 [["When is a dictionary allowed?",["In the first part only","In the second part only","In both parts of it","In neither part of it"],
   "‏in the first part … but not in the second. — في الجزءِ الأوّلِ وحدَه."],
  ["What must be done with phones?",["Switched off and left at the front","Set to silent and kept in hand","Kept in a pocket during the test","Given to the teacher at the start"],
   "‏switched off, not silent, and left in your bag at the front. — مُطفأةٌ لا صامتةٌ وفي الحقيبةِ أمامًا."]]);

S("I have been teaching this class for six years and the question I am asked most often is whether grammar matters. It matters less than people fear and more than they hope: nobody fails for one mistake, and nobody passes with fifty.",
 [["What question is the speaker asked most?",["Whether grammar matters","How long the course is","How to pass","Which book to buy"],
   "‏whether grammar matters. — هل للقواعدِ أثرٌ؟"],
  ["What is the speaker's answer?",["Less than feared but more than hoped","It does not matter to him now","It is the thing that matters most","It depends on the teacher of it"],
   "‏It matters less than people fear and more than they hope. — أقلُّ مـمّا يخافون وأكثرُ مـمّا يرجون."]]);

S("The parcel locker is behind the supermarket. You will get a code by message; type it on the screen and the door opens. If the locker is full the driver leaves the parcel at the desk inside instead, and the message will say so.",
 [["How is the locker opened?",["By typing a code from a message","With a key from the office desk","By the driver who brought it there","With a card from the front desk"],
   "‏You will get a code by message; type it on the screen. — رمزٌ في رسالةٍ يُكتَب على الشاشة."],
  ["What happens if the locker is full?",["The parcel is left at the desk inside","It is returned to the sender that day","It is delivered to the home address instead","It waits a day at the depot nearby"],
   "‏the driver leaves the parcel at the desk inside. — يُترَك الطلبُ عند المكتبِ في الداخل."]]);

S("I asked for a window seat and got one, but I did not think about the wing. I could see nothing for four hours except metal. Next time I will choose a row in front of it, even if it costs a little more.",
 [["What was the problem with the seat?",["The wing blocked the view","It was by the aisle","It did not recline back","It was at the back"],
   "‏I could see nothing … except metal — الجناحُ حجب المنظر."],
  ["What will the speaker do next time?",["Choose a row in front of the wing","Choose an aisle seat near the front door","Not take a window seat on long flights","Fly at night rather than in the day"],
   "‏choose a row in front of it. — صفًّا أمامَ الجناح."]]);

S("Our class is collecting books for the hospital. They must be in good condition and suitable for children, and please do not bring textbooks: the hospital asked for stories. The box is outside the staff room until Thursday.",
 [["What kind of books are wanted?",["Children's stories in good condition","Textbooks","Books about science and ancient history","Books in English only"],
   "‏suitable for children … the hospital asked for stories. — قصصٌ للأطفالِ لا كتبًا دراسيّة."],
  ["Where should books be left?",["Outside the staff room","At the main hospital","In the school library","With the class teacher"],
   "‏The box is outside the staff room. — الصندوقُ خارجَ غرفةِ المعلّمين."]]);

S("The bill includes service, so there is no need to add anything. If you would like to pay separately, tell us before we bring the machine, because afterwards we have to cancel the whole amount and start again.",
 [["What does the bill include?",["Service","A discount","Delivery","Tax only"],
   "‏The bill includes service. — الفاتورةُ فيها الخِدمة."],
  ["When should separate payment be mentioned?",["Before the machine is brought","After paying","At the beginning of the meal","It cannot be done"],
   "‏tell us before we bring the machine. — يُقال قبل إحضارِ جهازِ الدفع."]]);

S("I signed up for the morning session because I thought I would be fresher, but I am not a morning person and I spent the first hour half asleep. I have moved to the evening group and I am learning twice as fast.",
 [["Why did the speaker choose the morning?",["Expecting to be fresher","It was cheaper","It was the only one","A friend was in it"],
   "‏I thought I would be fresher. — ظنّ أنّه أنشطُ في الصباح."],
  ["What was the result of moving?",["Learning twice as fast","Making no real difference","Missing even more classes","Learning a bit slower"],
   "‏I am learning twice as fast. — صار تعلّمُه ضِعفَ ما كان."]]);

S("Please do not reply to the message you received this morning asking for your password. It did not come from us. We never ask for a password by message, and anyone who does is not from this company, whatever the address looks like.",
 [["What should people not do?",["Reply with their password","Change their own password","Open the company website","Call the main office"],
   "‏do not reply to the message … asking for your password. — لا يُجاب من يطلب كلمةَ السِّرّ."],
  ["What does the company say about passwords?",["They never ask for one by message","They ask for one once a year","They ask for one by phone instead","They ask for one in writing instead"],
   "‏We never ask for a password by message. — الشركةُ لا تطلبها برسالةٍ أبدًا."]]);

S("The road will be one lane each way for six weeks. Journeys at eight in the morning may take twice as long, but after ten the delay is small. If you can start work later for these weeks, this is the time to ask.",
 [["When is the delay worst?",["At eight in the morning","After ten in the morning","In the evening after work","At night after the work"],
   "‏at eight in the morning may take twice as long. — الثامنةُ صباحًا الضِّعف."],
  ["What does the speaker suggest drivers do?",["Asking to start work later","Using another road each morning","Walking to the work instead","Working from home each day"],
   "‏If you can start work later for these weeks, this is the time to ask. — يُطلَب تأخيرُ بدايةِ الدوامِ هذه الأسابيع."]]);

S("I kept a list of every word I looked up, and after two months I noticed that I had looked up the same forty words again and again. I made cards for those forty and the problem disappeared. The list was more useful than the dictionary.",
 [["What did the list reveal?",["The same forty words were looked up repeatedly","The dictionary he was using was out of date","Reading was too hard","Vocabulary was easy"],
   "‏I had looked up the same forty words again and again. — أربعون كلمةً يرجع إليها دائمًا."],
  ["What did the speaker do about it?",["Made cards for those forty words","Bought a better dictionary from the shop","Stopped looking words up","Read easier books"],
   "‏I made cards for those forty. — صنع بطاقاتٍ لتلك الأربعين."]]);

S("Visitors must sign in at reception and wear the badge where it can be seen. If you leave the building during the day, sign out and in again, even for a few minutes: in an emergency the list is what tells us who is inside.",
 [["What must visitors do with the badge?",["Wear it visibly","Keep it in a pocket","Return it","Show it only once"],
   "‏wear the badge where it can be seen. — البطاقةُ ظاهرةٌ لا مخفيّة."],
  ["Why must visitors sign out and in?",["The list shows who is inside in an emergency","To record the working hours of each visiting guest","To collect the post that has come for them","For the car park at the back of it"],
   "‏in an emergency the list is what tells us who is inside. — في الطوارئِ القائمةُ تُبيّن مَن في المبنى."]]);

S("My neighbour knocked on the door at midnight to say my car lights were on. I had been in a hurry and forgotten them. If he had not come, the battery would have been flat in the morning and I would have missed an interview.",
 [["Why did the neighbour knock?",["The car lights were left on","The car was blocking the road","There was a noise outside it","To borrow something from the house"],
   "‏my car lights were on. — أنوارُ سيّارتِه مُشعَلة."],
  ["What would have happened otherwise?",["A flat battery and a missed interview","A fine of some riyals to pay","A stolen car and a long walk","A long wait for the next bus"],
   "‏the battery would have been flat … I would have missed an interview. — لفَرَغت البطّاريّةُ وفاتته المقابلة."]]);

S("The course fee can be paid in three parts, but the first part must be paid before the first class. If you stop attending after the second month there is no refund, so please be sure you can give the time before you start.",
 [["When is the first payment due?",["Before the first class","After the first month","At the very end","In three parts throughout"],
   "‏the first part must be paid before the first class. — القِسطُ الأوّلُ قبل الحصّةِ الأولى."],
  ["What happens if someone leaves after two months?",["No money is returned","Half is given back","The money is returned","The place is held"],
   "‏there is no refund. — لا تُردُّ النقود."]]);

S("I used to think a good presentation needed many slides. Then I watched a colleague speak for ten minutes with one picture and hold everyone's attention. The slides were never the point: I was using them to avoid preparing properly.",
 [["What changed the speaker's view?",["A colleague who used one picture","A book about presenting to an audience","A failed presentation","A training course"],
   "‏I watched a colleague speak for ten minutes with one picture. — زميلٌ تكلّم عشرَ دقائقَ بصورةٍ واحدة."],
  ["What does the speaker admit?",["Slides were a way to avoid preparing","The slides are usually wrong in them","He cannot speak well before a crowd","Pictures are usually better than written words"],
   "‏I was using them to avoid preparing properly. — كانت الشرائحُ هربًا من الإعدادِ الجيّد."]]);

S("Please note the clinic no longer takes appointments by message. Call between eight and eleven, or use the website at any hour. If you have had an appointment with us in the last year, the website will already know your details.",
 [["How can an appointment be made?",["By phone in the morning or online any time","By message to the clinic at the night hours","At the clinic itself during the hours of work","By a letter that is sent to the clinic"],
   "‏Call between eight and eleven, or use the website at any hour. — هاتفًا من الثامنةِ إلى الحاديةَ عشرةَ أو بالموقعِ أيَّ وقت."],
  ["Who already has details on the website?",["Patients seen in the last year","The patients who are new here","The patients from the other clinics","Patients over sixty years of age"],
   "‏had an appointment with us in the last year. — مَن زارهم في السنةِ الماضية."]]);

S("The examination hall has no clock, so wear a watch. There will be an announcement when thirty minutes remain and again at ten. Do not ask the invigilators the time: they are told not to answer, and it wastes your minutes.",
 [["How will students know the time?",["By their own watch and two announcements","From a clock out in the hall","By asking the invigilators in the hall","They will not know the time then"],
   "لا ساعةَ في القاعة، فساعةُ اليد وإعلانان."],
  ["When is the second announcement?",["When ten minutes remain","When thirty minutes remain","At the very start","At the very end"],
   "‏again at ten — عند بقاءِ عشرِ دقائق."]]);

S("I have looked at your application. The qualifications are fine, but you have left the second page empty, and we cannot process it without the dates of your previous jobs. Send that page and I will put it in this week's group.",
 [["What is wrong with the application?",["The second page is empty","The qualifications are not enough","It arrived after the date","The name is quite missing"],
   "‏you have left the second page empty. — الصفحةُ الثانيةُ فارغة."],
  ["What will happen when it is complete?",["It joins this week's group","It is sent back again","It waits for a month","It is refused by them"],
   "‏I will put it in this week's group. — تُضَمُّ إلى دفعةِ هذا الأسبوع."]]);

S("We close at eight, but the kitchen takes its last order at half past seven. If you arrive after that we can still serve cold dishes and drinks. On Fridays the kitchen works until nine because the market stays open late.",
 [["When is the last hot order taken on a normal day?",["At half past seven","At eight this evening","At seven this evening","At nine this evening"],
   "‏the kitchen takes its last order at half past seven. — آخرُ طلبٍ ساخنٍ السابعةَ والنصف."],
  ["Why is Friday different?",["The market stays open late","More of the staff work","It is a public holiday","The kitchen is cleaned then"],
   "‏because the market stays open late. — لأنّ السوقَ يتأخّر في الإغلاق."]]);

S("I thought the problem was my pronunciation, but my teacher recorded me and we listened together. The sounds were fine; I was speaking so quietly that half the words disappeared. Now I practise standing up, and people understand me.",
 [["What did the recording reveal?",["The speaker was too quiet","The pronunciation was rather poor","The grammar was quite wrong","The speed was too fast"],
   "‏I was speaking so quietly that half the words disappeared. — صوتُه خفيضٌ فذهب نصفُ الكلمات."],
  ["What does the speaker do now?",["Practises standing up","Speaks more slowly","Uses a microphone","Writes before speaking"],
   "‏Now I practise standing up. — صار يتدرّب واقفًا."]]);

S("The bus pass costs ninety for a month or nine hundred for a year. If you travel every working day the year pass saves two months. If you travel three days a week it is cheaper to buy single tickets, so count before you choose.",
 [["How much does the year pass save a daily traveller?",["The cost of two months","A quarter of the price","Half the price of it","The cost of one month"],
   "‏the year pass saves two months. — اشتراكُ السنةِ يوفّر شهرَين."],
  ["What is advised for someone travelling three days a week?",["Buying single tickets","The year pass","The month pass","Walking to work"],
   "‏it is cheaper to buy single tickets. — التذاكرُ المفردةُ أرخصُ لثلاثةِ أيّام."]]);

S("Thank you all for coming early. Two things before we begin: the fire door at the back must stay clear, and the recording will be shared with the group who could not attend, so please say your name before you ask a question.",
 [["Why should people say their name?",["The session is being recorded for others","To register the attendance at the session","For the fire list at the door","For the certificate given at the end"],
   "‏the recording will be shared … so please say your name. — التسجيلُ يُرسَل للغائبين فيُذكَر الاسم."],
  ["What must stay clear?",["The fire door at the back","The front row of the long seats","The corridor","The car park"],
   "‏the fire door at the back must stay clear. — بابُ الحريقِ في الخلفِ يبقى خاليًا."]]);

S("My daughter refused to read anything for two years. Then she found a book about horses in a friend's house and finished it in three days. The subject was what mattered, not the reading. I had been buying her the wrong books.",
 [["What changed the daughter's attitude?",["A book on a subject she loved","A new teacher at her new school","A reading course she took that year","A reward that was promised to her"],
   "‏she found a book about horses … finished it in three days. — كتابٌ عن الخيلِ أتمّته في ثلاثةِ أيّام."],
  ["What does the parent conclude?",["The subject mattered, not the reading itself","Reading cannot be taught to a child","Children should choose less of their reading","Books are too expensive for a family"],
   "‏The subject was what mattered, not the reading. — الموضوعُ هو المهمُّ لا القراءةُ نفسُها."]]);

S("If the machine shows a red light, do not press the button again. Wait thirty seconds and the light turns green by itself. Pressing twice sends two orders, and we have had people charged for two coffees they did not want.",
 [["What should be done when the light is red?",["Wait thirty seconds","Press the button again","Call for help","Switch it off"],
   "‏Wait thirty seconds and the light turns green by itself. — ثلاثون ثانيةً ويخضَرُّ من نفسِه."],
  ["What happens if the button is pressed twice?",["Two orders are sent","Nothing happens at once","The machine stops working","The money is returned"],
   "‏Pressing twice sends two orders. — ضغطتان طلبان."]]);

S("The hotel is two streets from the beach, not on it, which is why it costs less. The walk takes four minutes. The rooms at the front are noisy until about eleven because of the restaurants, so ask for the back if you sleep early.",
 [["Why is the hotel cheaper?",["It is not directly on the beach","It is old and needs some repair","It has no breakfast for the guests","It is small and has few rooms"],
   "‏two streets from the beach, not on it, which is why it costs less. — شارعان عن الشاطئِ فرَخُص."],
  ["Who should ask for a room at the back?",["People who sleep early","Families with small children","People with small cars","Guests who stay long"],
   "‏ask for the back if you sleep early. — الخلفُ لمن ينام مبكّرًا."]]);

S("I was told the report had to be ten pages. I wrote ten pages and my manager asked me to cut it to four. She said nobody had ever read past the second page, and the length was a habit rather than a rule. The four-page version was better.",
 [["What did the manager ask for?",["A four-page version","A longer report","Some more examples","A different subject"],
   "‏asked me to cut it to four. — طلبت تقليصَه إلى أربع."],
  ["What was the manager's reason?",["Nobody read past the second page","The printer was broken that week","The paper for it was expensive","The deadline for it was near"],
   "‏nobody had ever read past the second page. — لا أحدَ قرأ بعد الصفحةِ الثانية."]]);

S("All students taking the examination abroad must bring the original of their identity document, not a copy, and the printed confirmation. Candidates without both are turned away at the door, and the fee is not returned.",
 [["What must candidates bring?",["The original document and the printed confirmation","A copy of the document and a photograph","The printed confirmation","A photograph"],
   "‏the original … not a copy, and the printed confirmation. — الأصلُ لا الصورةُ مع التأكيدِ المطبوع."],
  ["What happens to candidates who lack them?",["They are turned away and lose the fee","They sit the test on a later day","They pay the fee again on that day","They are allowed in after a short wait"],
   "‏turned away at the door, and the fee is not returned. — يُمنَع ولا تُردُّ الرسوم."]]);

S("The leak is coming from the flat above, not from your pipes. I can stop the water at the main tap, but somebody must speak to your neighbour before the ceiling is repaired, or it will happen again in a month.",
 [["Where is the leak coming from?",["The flat above","The speaker's pipes","The flat roof","The main tap"],
   "‏from the flat above, not from your pipes. — من الشقّةِ العُلويّةِ لا من أنابيبِه."],
  ["What must happen before the repair?",["Someone must speak to the neighbour","The flat must first be emptied","New pipes must be bought first","The water must be tested first"],
   "‏somebody must speak to your neighbour before the ceiling is repaired. — يُكلَّم الجارُ قبل إصلاحِ السقف."]]);

S("I used to answer messages the moment they arrived, and I felt busy all day without finishing anything. Now I look at them three times: morning, after lunch and before I leave. People wait two hours and nobody has complained.",
 [["What did the speaker change?",["Checking messages three set times a day","Answering each message a great deal faster","Ignoring the messages that come each day","Working for longer hours each single day"],
   "‏Now I look at them three times. — ثلاثُ مرّاتٍ في اليوم: صباحًا وبعد الغداءِ وقبل الخروج."],
  ["What was the result?",["Nobody complained about waiting","People complained a lot","The work took longer","The messages then increased"],
   "‏People wait two hours and nobody has complained. — ينتظرون ساعتَين ولم يشتكِ أحد."]]);

S("The gate code changes on the first of every month, and the new one is put on the notice board three days before. If you forget it, the guard will let you in during the day but not after ten at night, so write it down.",
 [["Where is the new code announced?",["On the notice board","By a text message","At the main gate","By the night guard"],
   "‏put on the notice board three days before. — في لوحةِ الإعلاناتِ قبلَه بثلاثةِ أيّام."],
  ["When will the guard not help?",["After ten at night","During the working day","On the weekend days","In the early morning"],
   "‏not after ten at night. — لا بعد العاشرةِ ليلًا."]]);

S("The temperature will reach forty-three tomorrow, the highest this year. Outdoor work should stop between eleven and four. Drink before you feel thirsty: by the time you are thirsty your body has already lost too much.",
 [["When should outdoor work stop?",["Between eleven and four","During the night hours","Between four and eleven","Just at the noon"],
   "‏between eleven and four. — بين الحاديةَ عشرةَ والرابعة."],
  ["What is the advice about drinking?",["Drink before feeling thirsty","Drink when feeling thirsty","Drink very cold water","Drink after the work"],
   "‏Drink before you feel thirsty. — اشرب قبل أن تعطَش."]]);

S("I marked the same mistake in your work four times this term, and I realised I was writing the correction but never explaining the rule. That was my fault. Today we will spend the whole lesson on it and you will teach it back to me.",
 [["What does the teacher admit?",["Correcting without explaining the rule","Marking the work too harshly","Forgetting the lesson of it","Teaching the class too fast"],
   "‏I was writing the correction but never explaining the rule. — كان يُصحّح ولا يشرح القاعدة."],
  ["What will the students do today?",["Spend the lesson on it and teach it back","Take a short test on it at the end","Write a new essay about the same subject again","Read the pages of it silently in the class"],
   "‏you will teach it back to me. — يشرحونها له هم."]]);

S("Please take the lift to the third floor and turn right. The waiting area is on the left and the nurse will call you by number, not by name. If your number is called and you have stepped out, you go to the end of the list.",
 [["How are patients called?",["By number","By name","In order of arrival","By the doctor"],
   "‏call you by number, not by name. — بالرقمِ لا بالاسم."],
  ["What happens if a patient is absent when called?",["They go to the end of the list","They are called again at the very end","They lose the appointment and come another day","They are seen first when they come back"],
   "‏you go to the end of the list. — يُؤخَّر إلى آخرِ القائمة."]]);

S("The first time I spoke English on the phone I understood nothing and I put the phone down. The second time I said one sentence: please speak more slowly. It worked immediately, and I wished somebody had told me years earlier.",
 [["What did the speaker do the first time?",["Ended the call","Asked for help","Spoke rather slowly","Wrote notes down"],
   "‏I put the phone down. — أغلق المكالمةَ أوّلَ مرّة."],
  ["What sentence helped?",["Please speak more slowly","I do not understand","Call me back later","Say that once again"],
   "‏please speak more slowly. — جملةٌ واحدةٌ: تكلّم أبطأَ، فنفعت."]]);

S("The books on the top two shelves may not be taken out of the room. You may photograph a page for study but not a whole chapter. The photocopier is for staff only, and the machine downstairs takes cards rather than coins.",
 [["Which books may not be borrowed?",["Those on the top two shelves","Those of them in the main library","The new ones","Those in English"],
   "‏The books on the top two shelves may not be taken out. — كتبُ الرفَّين الأعلَيَين لا تُستعار."],
  ["What does the machine downstairs accept?",["Cards","Coins","Notes","Cheques"],
   "‏takes cards rather than coins. — بالبطاقةِ لا بالنقدِ المعدنيّ."]]);

S("I have reduced the price twice and nobody has called. My brother says the photographs are the problem: they were taken in the evening and the rooms look dark. I am going to take new ones in the morning before I lower it again.",
 [["What does the brother blame?",["The photographs","The price","The location","The season"],
   "‏the photographs are the problem. — الصورُ هي العلّةُ عند أخيه."],
  ["What will the speaker do next?",["Take new photographs in the morning","Reduce the price again at once","Stop selling the house for now","Change the agent of the house"],
   "‏take new ones in the morning before I lower it again. — صورٌ جديدةٌ صباحًا قبل تخفيضٍ آخر."]]);

S("Students who finish early may leave, but once you leave you cannot return, and you must hand in everything including the question paper. Those who stay should sit quietly: the last twenty minutes are when careless mistakes are found.",
 [["What must a student who leaves hand in?",["Everything, including the question paper","Just the answer sheets themselves","The printed question paper itself","The rough paper and pens"],
   "‏hand in everything including the question paper. — يُسلَّم كلُّ شيءٍ وورقةُ الأسئلةِ معه."],
  ["Why does the speaker value the last twenty minutes?",["Careless mistakes are found then","The hall is much quieter","The marks are then doubled","The answers are then given"],
   "‏the last twenty minutes are when careless mistakes are found. — في العشرين الأخيرةِ تُكتشَف أخطاءُ السهو."]]);

S("We received your complaint about the noise. The work is licensed until the end of next month and we cannot stop it, but the licence does not allow it before seven in the morning. If it starts earlier, note the time and call us.",
 [["Can the work be stopped?",["No, it is licensed until next month","Yes, it can be stopped at once","Yes, at weekends and in the evenings","Yes, during the night hours of it"],
   "‏we cannot stop it. — العملُ مُرخَّصٌ فلا يُوقَف."],
  ["What should the resident do if work starts before seven?",["Note the time and call","Speak to the workers directly","Write a letter of complaint","Little can be done here"],
   "‏note the time and call us. — يُدوَّن الوقتُ ويُتَّصَل."]]);

S("My first job interview went badly because I had prepared answers and the questions were different. The second time I prepared three stories instead and used whichever fitted. Stories are flexible; memorised answers are not.",
 [["Why did the first interview go badly?",["The prepared answers did not fit the questions","The speaker arrived late for the second interview","The job was wrong for the speaker himself","The interviewer was unkind to him at first"],
   "‏I had prepared answers and the questions were different. — حفَظ أجوبةً فجاءت أسئلةٌ غيرُها."],
  ["What did the speaker prepare the second time?",["Three stories to adapt","Ten fully written answers","A set of notes","A long written list"],
   "‏I prepared three stories instead and used whichever fitted. — ثلاثُ حكاياتٍ يُنتقى منها ما يناسب."]]);

S("The address is the same but the entrance has moved to the side street because of the building work. There is a small sign, but people walk past it, so look for the blue door beside the bakery. We are on the first floor.",
 [["Where is the entrance now?",["On the side street, beside the bakery","At the front of the building as before","Behind the building","On the first floor"],
   "‏the entrance has moved to the side street … the blue door beside the bakery. — البابُ الأزرقُ في الشارعِ الجانبيِّ جانبَ المخبز."],
  ["Why do people miss it?",["The sign is small","There is no sign","It is often closed","It is rather dark"],
   "‏There is a small sign, but people walk past it. — اللوحةُ صغيرةٌ فيمرُّ الناسُ عنها."]]);

S("We are looking for someone who can work two evenings and one weekend day. Experience is useful but we will train the right person. What we cannot train is turning up on time, so please do not apply if the hours are difficult for you.",
 [["What will the employer train?",["The work itself, for the right person","The timekeeping of the person they hire","The way the money is counted there","The experienced staff who have done it"],
   "‏we will train the right person. — يُدرَّب المناسبُ على العمل."],
  ["What is the employer unwilling to overlook?",["Not arriving on time","A lack of experience","A lack of qualifications","The age of applicants"],
   "‏What we cannot train is turning up on time. — الالتزامُ بالوقتِ لا يُدرَّب."]]);

S("I planned to revise everything twice. After a week I saw that there was not enough time, so I chose the four topics that carry the most marks and left the rest. I scored higher than the year I tried to cover all of it.",
 [["What was the original plan?",["To revise everything twice","To revise four topics","To study with a friend","To take a course"],
   "‏I planned to revise everything twice. — كانت الخطّةُ مراجعةَ كلِّ شيءٍ مرّتَين."],
  ["What was the result of the change?",["A higher score than before","A lower score than before","The same score as before","The second exam was missed"],
   "‏I scored higher than the year I tried to cover all of it. — درجتُه أعلى من سنةِ المراجعةِ الشاملة."]]);

S("The train is running twelve minutes late because of a signal fault further down the line. Passengers changing at the junction should not worry: the connecting service has been told to wait. Those going to the end of the line are not affected.",
 [["Why is the train late?",["A signal fault down the line","Bad weather along the line today","Too many passengers on the platform","A broken engine on the train"],
   "‏because of a signal fault further down the line. — عطبٌ في الإشارةِ أبعدَ في الخطّ."],
  ["What has been arranged for passengers changing trains?",["The connecting service will wait","A bus will be provided","Tickets will be refunded","They must take a later train"],
   "‏the connecting service has been told to wait. — القطارُ الموصِّلُ أُمِر بالانتظار."]]);

S("If you cannot attend, tell us at least two days before and we will offer your place to someone on the waiting list. People who simply do not come are not given a place next term, because the list is long and the room is small.",
 [["How much notice is required?",["At least two days","A week at least","One day at least","No notice is needed"],
   "‏at least two days before. — قبلَه بيومَين على الأقلّ."],
  ["What happens to people who do not come without telling anyone?",["They are refused a place next term","They pay a fine at the office","They pay for the term once again","They are called by the office staff"],
   "‏are not given a place next term. — لا مقعدَ لهم الفصلَ القادم."]]);

S("The new phone is thinner and the picture is better, but the battery is smaller and mine lasts until the evening instead of the next morning. If you charge at your desk you will not notice. If you travel, keep the old one.",
 [["What is worse about the new phone?",["The battery lasts less long","The quality of the pictures","The weight of the phone","The price of the phone"],
   "‏the battery is smaller and mine lasts until the evening instead of the next morning. — البطّاريّةُ أصغرُ فتنتهي مساءً لا صباحَ الغد."],
  ["Who should keep the old phone?",["People who travel","People who charge at a desk","Everyone","Nobody"],
   "‏If you travel, keep the old one. — المسافرُ يُبقي القديم."]]);

S("I was invited to speak for forty minutes and I said yes without asking who the audience was. They turned out to be beginners and my talk was for specialists. Half of them left. Now the first question I ask is who will be listening.",
 [["What went wrong?",["The talk did not match the audience","The talk was far too short for them","The room was wrong","Nobody came"],
   "‏They turned out to be beginners and my talk was for specialists. — الحضورُ مبتدئون والحديثُ للمختصّين."],
  ["What does the speaker always ask now?",["Who will be listening","How long to speak","Where the room is","What the fee is"],
   "‏the first question I ask is who will be listening. — أوّلُ سؤالٍ: مَن المستمعون؟"]]);

/* ═══ التوسعةُ الثانية (٤ ديسمبر ٢٠٢٦) — طلبُ الأب: «وسّع البنك ٥٠ مقطع» ═══
   لا لأنّ البنكَ نفد — قِيس فكان أكثرُ مقطعٍ تكرارًا عند فهدٍ ثلاثَ مرّاتٍ
   والوسيطُ مرّةً واحدة — بل لأنّ شهرَه الأخيرَ يحتمل جلساتٍ أكثرَ ممّا مضى.
   والمواضعُ جديدةٌ لا تكرارٌ لما في الأعلى: البنكُ والفندقُ والطيرانُ
   والصيانةُ والرياضةُ والعملُ والجيرةُ والمواصلات. */

/* ═══ البنك والمعاملات ═══ */
S("Good morning. Your card was refused at the machine because you typed the wrong number three times. The card is now locked for twenty-four hours. You can still withdraw cash here at the counter today if you bring your identity card.",
 [["Why was the card locked?",["The wrong number was typed three times","The account had no money in it","The card had expired some time ago","The machine at the bank was broken"],
   "قال: wrong number three times ⇐ أُقفلت لثلاثِ محاولاتٍ خاطئة."],
  ["What can the customer still do today?",["Withdraw cash at the counter","Use another machine","Order a new card at once","Nothing until tomorrow"],
   "‏withdraw cash here at the counter today — بشرطِ إحضارِ الهويّة."]]);

S("The transfer you sent on Sunday has not arrived because the account number is one digit short. The money is still with us, not lost. Come in with the correct number and we will send it again today at no extra charge.",
 [["What went wrong with the transfer?",["The account number was incomplete","The bank was closed on Sunday","The amount was too large","The name was spelled wrongly"],
   "قال: the account number is one digit short — ينقصه رقم."],
  ["What does he say about the money?",["It is still with the bank","It was returned to the sender's card","It was sent to another person","It will take a week to appear"],
   "‏The money is still with us, not lost."]]);

S("I would like to close the savings account but keep the current one. There is no fee for closing, but any interest for this month is only paid at the end of it. If you can wait nine days you will not lose it.",
 [["What does the customer want to do?",["Close one account and keep another","Close both of the two accounts","Open a new savings account today","Move the money between two banks"],
   "‏close the savings account but keep the current one."],
  ["Why is waiting nine days suggested?",["So the month's interest is paid","So the fee is much smaller","So that the manager can sign","So that a new card arrives"],
   "الفائدةُ تُدفع في آخرِ الشهر، وبقي تسعةُ أيّام."]]);

/* ═══ الفندق والسفر ═══ */
S("Your room will not be ready before two o'clock because the guests before you left late. You may leave your bags with us and use the pool meanwhile. Breakfast is served until ten, so you have missed it today.",
 [["Why is the room not ready?",["The earlier guests left late","The hotel is fully booked","The lift is badly broken","The cleaning staff are absent"],
   "‏the guests before you left late."],
  ["What is the guest offered in the meantime?",["To leave the bags and use the pool","A free breakfast in the restaurant of it","A different hotel of the same class nearby","A discount on the price of the room"],
   "‏leave your bags with us and use the pool."]]);

S("This is the final call for flight six-two-one to Riyadh. The gate has changed from B4 to B9. Passengers who have not boarded should go there now. The gate closes ten minutes before departure.",
 [["What has changed?",["The gate number","The departure time","The flight number","The final destination"],
   "‏The gate has changed from B4 to B9."],
  ["When does the gate close?",["Ten minutes before departure","When the plane lands","At the final call","Twenty minutes after boarding"],
   "‏The gate closes ten minutes before departure."]]);

S("I am afraid your bag is above the weight allowed by four kilos. You can either pay for the extra weight at the desk over there, or move some things into your hand luggage, which is still light.",
 [["What is the problem with the bag?",["It is four kilos too heavy","It is clearly the wrong size","It is not closed up properly","It belongs to some other passenger"],
   "‏above the weight allowed by four kilos."],
  ["What is the second choice offered?",["Move things into the hand luggage","Leave the bag behind at the airport","Take a later flight","Pay at the gate"],
   "‏move some things into your hand luggage."]]);

S("The train to Dammam is delayed by about forty minutes because of work on the line near the second station. Tickets remain valid. If you prefer, you may use them on the bus leaving from platform one in ten minutes.",
 [["Why is the train delayed?",["Work is being done on the line","The driver of the train is ill","The weather is bad along the line","The train is full of other people"],
   "‏because of work on the line."],
  ["What alternative is offered?",["A bus from platform one","A refund at the desk","A later train at no cost","A taxi paid by the company"],
   "‏you may use them on the bus leaving from platform one."]]);

/* ═══ الصيانة والخدمات ═══ */
S("The engineer came this morning but could not enter because nobody was at home. He has left a card. Please book another visit on the website; the next free morning is Thursday, though afternoons are available sooner.",
 [["Why did the visit fail?",["Nobody was at home","The address was wrong","The engineer was ill","The part had not arrived"],
   "‏could not enter because nobody was at home."],
  ["What is said about Thursday?",["It is the next free morning","It is fully booked that week","It is the last day available","It is an afternoon visit instead"],
   "‏the next free morning is Thursday."]]);

S("Your washing machine is still under guarantee, so the repair itself costs nothing. However, if the fault turns out to be the result of a blocked pipe in the house, the visit will be charged at eighty riyals.",
 [["What does the guarantee cover?",["The repair itself","Any visit to the house","Blocked pipes","A new machine"],
   "‏the repair itself costs nothing."],
  ["When would eighty riyals be charged?",["If the fault is a blocked pipe in the house","If the machine in the house is old and worn","If the visit is in the evening or at night","If a part for it must be ordered from abroad"],
   "‏if the fault … a blocked pipe in the house, the visit will be charged."]]);

S("The water will be cut off in the whole street tomorrow from eight in the morning until noon while the main pipe is replaced. Please fill what you need tonight. The company says the work may finish earlier, not later.",
 [["How long will the water be cut off?",["From eight until noon","Until late tomorrow night","For two full days","Until the late evening"],
   "‏from eight in the morning until noon."],
  ["What does the company say about the time?",["It may finish earlier, not later","It will certainly be late again","It cannot be known for sure","It will last for two days"],
   "‏the work may finish earlier, not later."]]);

/* ═══ العمل ═══ */
S("The meeting has been moved to the small room on the third floor because the large one is being painted. Bring your own copy of the report; the printer there is out of order and we have not had time to fix it.",
 [["Why has the room changed?",["The large room is being painted","The small room is much quieter","More people are coming this time","The lift there is badly broken"],
   "‏because the large one is being painted."],
  ["Why must they bring their own copy?",["The printer there is out of order","The report is secret and not shared","There is no paper left in it","The meeting is short and starts early"],
   "‏the printer there is out of order."]]);

S("I will not be able to send the figures before Wednesday. The accounts for November only closed yesterday, and I would rather give you numbers that are right than numbers that are early.",
 [["When will the figures be sent?",["Not before Wednesday","Today","Yesterday","At the end of November"],
   "‏I will not be able to send the figures before Wednesday."],
  ["What is the speaker's reason?",["Accuracy matters more than speed","The office is closed today","The computer is badly broken","Nobody asked him for them"],
   "‏numbers that are right than numbers that are early."]]);

S("Welcome to the team. Your first week will be with Mr Faris, who will show you how we record orders. Do not worry about speed at the beginning; every new person here takes about a month to become quick.",
 [["What will happen in the first week?",["Mr Faris will train the new worker","The new worker will work on reception","There will be a long written test","The team will travel for the week"],
   "‏Your first week will be with Mr Faris, who will show you."],
  ["What does the speaker say about speed?",["It takes about a month to become quick","It must be learned within the first week","It is the most important thing of work","It cannot be learned by a new worker"],
   "‏every new person here takes about a month to become quick."]]);

/* ═══ الرياضة والصحّة ═══ */
S("The match on Friday will be played without spectators because of the repairs to the north stand. Tickets already bought will be valid for the next home match, or the money can be returned at the club office.",
 [["Why will there be no spectators?",["The north stand is being repaired","The weather is bad that day","The match was moved to Friday","Far too few tickets were sold"],
   "‏because of the repairs to the north stand."],
  ["What can ticket holders do?",["Use them for the next home match or get the money back","Watch the match from outside the ground on a large screen there","Exchange them for food and drink at the ground on the day","Nothing can be done with them once the match has been played"],
   "‏valid for the next home match, or the money can be returned."]]);

S("Your ankle is not broken, but the muscle around it is badly stretched. Keep your weight off it for ten days and put ice on it twice a day. Running again before then will make it worse, not stronger.",
 [["What is wrong with the ankle?",["A badly stretched muscle","A clearly broken bone","An infection in it","No serious injury found"],
   "‏not broken, but the muscle … badly stretched."],
  ["What is the warning?",["Running too early will make it worse","Ice should not be used on it","Ten days of rest is not enough","He should see another doctor about it"],
   "‏Running again before then will make it worse."]]);

S("The pharmacy does not have this medicine in stock today, but the branch near the hospital does. If you cannot go there, we can order it and it will arrive here tomorrow before midday.",
 [["Where is the medicine available today?",["At the branch near the hospital","At this pharmacy","At the hospital pharmacy itself this morning","Nowhere in the city"],
   "‏the branch near the hospital does."],
  ["When would an order arrive?",["Tomorrow before midday","This evening","Within an hour of this telephone call","After three days"],
   "‏it will arrive here tomorrow before midday."]]);

/* ═══ السكن والجيرة ═══ */
S("The lift in our building has been out of order since Saturday. The company says the part is coming from abroad and may take two weeks. Until then, please do not leave bags in the stairway; someone may fall.",
 [["Why will the repair take so long?",["The part is coming from abroad","The company is closed this month","Nobody has reported it as yet","The old lift must be replaced"],
   "‏the part is coming from abroad and may take two weeks."],
  ["What are residents asked not to do?",["Leave bags in the stairway","Use the lift","Open the windows","Park in front of the door"],
   "‏please do not leave bags in the stairway."]]);

S("I am sorry about the noise last night. We were moving furniture in before the weekend because the lorry could only come at that hour. It will not happen again — everything is inside now.",
 [["Why was there noise?",["Furniture was being moved in","A large party was held","Repairs were being done there","The upstairs neighbours were arguing"],
   "‏We were moving furniture in."],
  ["Why was it done so late?",["The lorry could only come then","It was much cooler at night","The lift was free that night","The neighbours were away that night"],
   "‏the lorry could only come at that hour."]]);

/* ═══ المواصلات والطريق ═══ */
S("Take the second turning on the right, not the first; the first only leads to the car park. After that, go straight for about two hundred metres and the entrance is on your left, beside a small garden.",
 [["Which turning should be taken?",["The second on the right","The first on the right","The second on the left","The one after the garden"],
   "‏the second turning on the right, not the first."],
  ["What is beside the entrance?",["A small garden","A car park","A petrol station","A bus stop"],
   "‏the entrance is on your left, beside a small garden."]]);

S("The road to the airport is closed for two hours this afternoon for a cycling race. Drivers should use the ring road instead and allow an extra twenty minutes. The closure begins at one o'clock exactly.",
 [["Why is the road closed?",["For a cycling race","For the road repairs","Because of an accident","Because of the weather"],
   "‏for a cycling race."],
  ["What should drivers allow?",["An extra twenty minutes","An extra two hours","No extra time whatever","Some other airport instead"],
   "‏allow an extra twenty minutes."]]);

/* ═══ المتاجر والطلبات ═══ */
S("The shirt you ordered is out of stock in blue, so we have sent the grey one instead. If you prefer to wait, the blue will be back in about three weeks and we will exchange it at no cost.",
 [["Why was a different colour sent?",["The blue was out of stock","The grey one was a little cheaper","The order said grey","The blue was damaged"],
   "‏out of stock in blue, so we have sent the grey one."],
  ["What is said about exchanging it?",["It costs nothing","It costs a small fee","It is refused","It must be done today"],
   "‏we will exchange it at no cost."]]);

S("Your order will arrive between four and six this evening. The driver will call you before he comes. If nobody answers, he will leave it with the security man at the gate rather than take it back.",
 [["When will the order arrive?",["Between four and six this evening","Tomorrow morning","Within an hour of this telephone call","At the weekend"],
   "‏between four and six this evening."],
  ["What happens if nobody answers?",["It is left with the security man","It is taken back to the shop","It is left right at the door","The order is cancelled by the shop"],
   "‏he will leave it with the security man at the gate."]]);

S("You can return anything within fourteen days if it has not been used and you have the receipt. Food and medicine cannot be returned at all, and that rule comes from the ministry, not from us.",
 [["What are the conditions for returning goods?",["Within fourteen days, unused, with the receipt","Within a month with no other conditions","Just on the same day of buying","Just with the box it came in"],
   "‏within fourteen days if it has not been used and you have the receipt."],
  ["What cannot be returned?",["Food and medicine","Clothes","Electrical goods","Anything bought in a sale"],
   "‏Food and medicine cannot be returned at all."]]);

S("I asked for the small size and this is the large one. I do not want the money back; I would simply like the right size. The receipt is here, and I bought it less than an hour ago.",
 [["What does the customer want?",["The correct size","Her money returned","A different colour","A discount on the price"],
   "‏I do not want the money back; I would simply like the right size."],
  ["When was the item bought?",["Less than an hour ago","On the day before this","Some time in last week","She does not remember when"],
   "‏I bought it less than an hour ago."]]);

/* ═══ المطعم ═══ */
S("I am sorry, the fish is finished this evening. The chicken and the lamb are both available, and the soup of the day is vegetable. If you are in a hurry, the chicken takes about ten minutes less.",
 [["What is not available?",["The fish","The chicken","The lamb","The soup"],
   "‏the fish is finished this evening."],
  ["What is suggested for someone in a hurry?",["The chicken","The lamb","The soup","Cold dishes"],
   "‏the chicken takes about ten minutes less."]]);

S("The bill includes a service charge of ten per cent, so there is no need to add anything. If you were not happy with the service, tell the manager and it will be taken off without any argument.",
 [["What is already in the bill?",["A ten per cent service charge","A charge for home delivery here","A discount of ten per cent","A tip of five per cent"],
   "‏The bill includes a service charge of ten per cent."],
  ["What can an unhappy customer do?",["Tell the manager to have it removed","Pay just half of the final bill","Leave the place without paying the bill","Complain to the ministry about the shop"],
   "‏tell the manager and it will be taken off."]]);

/* ═══ المدرسة والجامعة ═══ */
S("The results will be published on the website on Sunday at noon, not in the building. Students who think there is a mistake have five working days to ask for their paper to be looked at again.",
 [["Where will the results be published?",["On the website","On the building notice board","By message to each student","In the newspaper"],
   "‏on the website on Sunday at noon, not in the building."],
  ["How long is there to question a result?",["Five working days","Five weeks","One day","Until the next term"],
   "‏five working days to ask for their paper to be looked at again."]]);

S("Anyone who misses more than a quarter of the classes cannot sit the final exam, whatever his marks are. Medical absence does not count against you, but the paper from the clinic must reach the office within a week.",
 [["What stops a student sitting the exam?",["Missing more than a quarter of the classes","Low marks in the homework through the term","Arriving late once at the start of term","Missing one class at the start of term"],
   "‏misses more than a quarter of the classes cannot sit the final exam."],
  ["What is said about medical absence?",["It does not count if the paper arrives within a week","It is rarely accepted by the office of the school here","It needs no paper from the doctor who saw the student","It counts like the other absences whatever the paper may say"],
   "‏Medical absence does not count against you, but the paper … within a week."]]);

S("The lecture is at eight, but the hall is locked until ten to eight. Please wait in the corridor and do not knock on the door; another group is finishing a test inside and the noise disturbs them.",
 [["When is the hall opened?",["At ten to eight","At eight exactly","At half past seven","Only for the test group"],
   "‏the hall is locked until ten to eight."],
  ["Why should they not knock?",["Another group is finishing a test","The lecturer is asleep","The door is broken","It is against the rules to touch it"],
   "‏another group is finishing a test inside."]]);

S("Bring a pencil, not a pen, for the answer sheet, because the machine cannot read ink. Mobile phones must be left in the bag at the front of the room; having one in your pocket counts as cheating.",
 [["Why is a pencil needed?",["The machine cannot read ink","Pens are not allowed in the building","Pencils are easier to correct","The sheet is thin"],
   "‏the machine cannot read ink."],
  ["What counts as cheating?",["Having a phone in your pocket","Leaving the phone in the bag","Using a pencil in the hall","Arriving late to the exam hall"],
   "‏having one in your pocket counts as cheating."]]);

/* ═══ العيادة والموعد ═══ */
S("The doctor is running about half an hour behind this morning because of an emergency. If you cannot wait, I can move you to four o'clock today or to the same time tomorrow, whichever suits you.",
 [["Why is the doctor late?",["Because of an emergency","Because he arrived late","Because the clinic opened late","Because of too many patients"],
   "‏running about half an hour behind … because of an emergency."],
  ["What is the patient offered?",["A later time today or the same time tomorrow","A different doctor at the same time this afternoon","The money he paid for the visit back again","Nothing but a place on the list next week"],
   "‏move you to four o'clock today or to the same time tomorrow."]]);

S("Take one tablet after breakfast and one after dinner, never on an empty stomach. If you forget one, do not take two together; just take the next one at its usual time.",
 [["When should the tablets be taken?",["After meals","Before meals","At any time","Yes, at night"],
   "‏after breakfast and … after dinner, never on an empty stomach."],
  ["What if a dose is forgotten?",["Take the next one at its usual time","Take two of them together the next time","Stop the medicine and ask the doctor again","Start again from the beginning of the course"],
   "‏do not take two together; just take the next one at its usual time."]]);

/* ═══ الاتّصال الهاتفيّ ═══ */
S("I am calling about the advertisement for the flat. Is it still free? And does the price include water and electricity, or are they paid separately? I would like to see it before the weekend if possible.",
 [["What is the caller asking about?",["A flat in an advertisement","A job in the advertisement","A used car for sale","A place at the school"],
   "‏calling about the advertisement for the flat."],
  ["What does he want to know about the price?",["Whether water and electricity are included","Whether it can be reduced further","Whether it is paid each month","Whether it includes the furniture too"],
   "‏does the price include water and electricity."]]);

S("He is not at his desk at the moment. He should be back after two. Would you like to leave your number, or shall I ask him to call you on the one we already have on the file?",
 [["Where is the person wanted?",["Away from his desk until after two","On holiday for a second week now","In another branch of the same company","At home ill for the second day"],
   "‏not at his desk … back after two."],
  ["What two choices are offered?",["Leave a number or be called on the one on file","Call again later in the day or write him a letter","Wait on the line or come in person to the office","Speak to a colleague now or send an email to him"],
   "‏leave your number, or … call you on the one we already have."]]);

/* ═══ إعلاناتٌ عامّة ═══ */
S("The library will close two hours early on Wednesday for the yearly count of the books. Anything borrowed that week may be kept three extra days without a fine, since the system will be switched off.",
 [["Why will the library close early?",["For the yearly count of the books","For the repairs that are being done","Because of a public holiday this week","Because of the few readers that week"],
   "‏for the yearly count of the books."],
  ["What is allowed that week?",["Keeping borrowed books three extra days","Borrowing many more books than usual","Taking the books without recording them","Returning the books late each month"],
   "‏may be kept three extra days without a fine."]]);

S("Because of the sandstorm, outdoor activities are cancelled today and all classes will be held inside. Parents collecting children should use the side gate; the main gate will stay closed until the wind drops.",
 [["Why are outdoor activities cancelled?",["Because of a sandstorm","Because of heavy rain","Because of an exam","Because of urgent repairs"],
   "‏Because of the sandstorm."],
  ["Which gate should parents use?",["The side gate","The main gate","The back gate","Each of them"],
   "‏Parents … should use the side gate."]]);

S("The swimming pool will be shut for cleaning on Monday and Tuesday. Members who come on those days may use the pool at the other branch free of charge; just show your card at the desk there.",
 [["When is the pool shut?",["Monday and Tuesday","The whole week","Just on Monday","At the weekend"],
   "‏shut for cleaning on Monday and Tuesday."],
  ["What may members do instead?",["Use the other branch free of charge","Get their money back from the club","Swim in the early morning hours instead","Wait until the next week begins again"],
   "‏may use the pool at the other branch free of charge."]]);

S("Please note that the car park behind the building is for visitors only. Staff cars left there after nine will be marked, and a second warning means the car is moved to the far park at the owner's cost.",
 [["Who may use the car park behind the building?",["Visitors","Staff","Anyone after nine","Nobody"],
   "‏the car park behind the building is for visitors only."],
  ["What happens after a second warning?",["The car is moved at the owner's cost","The car is locked where it stands now","A fine is paid at the front desk","Nothing happens to the car or its owner"],
   "‏a second warning means the car is moved … at the owner's cost."]]);

S("The new bus timetable starts on the first of next month. The seven o'clock bus will leave at ten to seven instead, and a new bus will be added at half past eight for people who work later.",
 [["What happens to the seven o'clock bus?",["It will leave at ten to seven","It will be cancelled for that day","It will leave at half past eight","It will run twice in the morning"],
   "‏The seven o'clock bus will leave at ten to seven instead."],
  ["Who is the new bus for?",["People who work later","Students","Visitors","People going to the airport"],
   "‏a new bus … for people who work later."]]);

S("Keys found in the hall have been taken to the office on the ground floor. The owner should describe them before taking them; we have had two people this month claiming keys that were not theirs.",
 [["Where are the keys now?",["In the ground floor office","In the main entrance hall","With the night security man","At the nearby police station"],
   "‏taken to the office on the ground floor."],
  ["Why must the owner describe them?",["Because people have claimed keys that were not theirs","Because the office is busy at this time of year","Because there are many keys","Because of a new rule"],
   "‏two people this month claiming keys that were not theirs."]]);

S("The wifi password has been changed this morning. The new one is written on the card at the reception desk, and it changes every month for safety. Please do not send it to people outside the building.",
 [["Where is the new password?",["On a card at the reception desk","In an email sent to everyone today","On the router in the main office","With the manager of the main office"],
   "‏written on the card at the reception desk."],
  ["How often does it change?",["Every month","Every week","Every day","Only when there is a problem"],
   "‏it changes every month for safety."]]);

S("We cannot accept the form without a copy of the identity card. You may send the copy by email today and bring the original when you come on Sunday; the form itself is already complete and correct.",
 [["What is missing?",["A copy of the identity card","A signature at the end of the form","A photograph","The fee"],
   "‏cannot accept the form without a copy of the identity card."],
  ["What is said about the form?",["It is already complete and correct","It must be written out again","It has the wrong date written","It is the wrong form altogether"],
   "‏the form itself is already complete and correct."]]);

S("The exhibition is free for school groups but you must book, because only forty people are allowed inside at one time. Groups that arrive without booking are usually asked to come back in the afternoon.",
 [["Why must groups book?",["Only forty people are allowed inside at once","The exhibition costs money for each of them","The building is far away from the city","There is one guide for the large building"],
   "‏only forty people are allowed inside at one time."],
  ["What happens to groups without a booking?",["They are usually asked to return in the afternoon","They are turned away for good with no exception","They pay a fee at the door of it","They wait at the door until a guide comes"],
   "‏asked to come back in the afternoon."]]);

/* ═══ متفرّقات ═══ */
S("The photographs you sent are too small to print at that size. If you have the originals from the camera, send those instead; the ones from the phone message have already been made smaller by the application.",
 [["What is wrong with the photographs?",["They are too small to print at that size","They are the wrong colour for the printed page","They arrived too late for the printing of it","They show the wrong building in each of them"],
   "‏too small to print at that size."],
  ["Why are the phone pictures small?",["The application made them smaller","The camera was rather old","They were taken at night","They were sent out twice"],
   "‏already been made smaller by the application."]]);

S("The course is in the evening, from six to eight, twice a week for two months. It is suitable for people who already read English but find speaking difficult; it is not for complete beginners.",
 [["How long does the course last?",["Two months","Two weeks","Six months","Two days"],
   "‏twice a week for two months."],
  ["Who is the course for?",["People who read English but find speaking hard","Complete beginners","Teachers of English who work in the primary schools","Children only"],
   "‏not for complete beginners."]]);

S("I have read your letter and I agree with most of it, but the date in the second paragraph is wrong: the agreement was signed in March, not in May. Please correct it before it is sent.",
 [["What does the speaker think of the letter?",["He agrees with most of it","He disagrees with part of it","He has not read it yet","He finds it a bit short"],
   "‏I agree with most of it."],
  ["What must be corrected?",["The date of the agreement","The name in the first line","The address","The signature"],
   "‏the date in the second paragraph is wrong."]]);

S("Because the sun is strong between eleven and three, the work on the roof will be done early in the morning and again after four. Nobody is allowed up there in the middle of the day.",
 [["When will the roof work be done?",["Early morning and after four","Between eleven and three today","Late at night each day","During the hours of night"],
   "‏early in the morning and again after four."],
  ["Why is the middle of the day avoided?",["The sun is strong then","The workers take rest then","The roof is wet then","It is the prayer time"],
   "‏the sun is strong between eleven and three."]]);

S("The price you were given last month is no longer valid because the materials have gone up. The new price is nine hundred riyals, and I can hold it for ten days only if you confirm in writing.",
 [["Why has the price changed?",["The materials have gone up","The work is bigger","The old price was a mistake","The customer waited too long"],
   "‏the materials have gone up."],
  ["How can the new price be held?",["By confirming in writing within ten days","By paying half of the price today","By calling the manager of the branch","It cannot be held at that price"],
   "‏hold it for ten days only if you confirm in writing."]]);

S("He speaks very quickly on the telephone, so write down the number as he says it and read it back to him. It is better to take one extra minute than to call the wrong person twice.",
 [["What is the advice about the number?",["Write it down and read it back","Ask him to send it by message","Remember it carefully until the call ends","Ask someone else to listen to it"],
   "‏write down the number as he says it and read it back."],
  ["What reason is given?",["Checking is better than calling the wrong person","He may not answer the telephone again today","The line is bad and hard to hear","He changes his number often without telling anybody"],
   "‏better to take one extra minute than to call the wrong person twice."]]);

S("The battery lasts about six hours if you use the screen at half brightness. At full brightness it is nearer four. Charging it overnight every night will shorten its life within a year or so.",
 [["How long does the battery last at half brightness?",["About six hours","About four hours","Night hours","Less than an hour"],
   "‏about six hours if you use the screen at half brightness."],
  ["What is said to shorten the battery's life?",["Charging it overnight every night","Using it at half brightness","Letting it empty once a week","Using it outdoors"],
   "‏Charging it overnight every night will shorten its life."]]);

window.LISTEN_BANK = L;
})();
