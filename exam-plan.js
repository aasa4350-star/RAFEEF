/* ══════════════════════════════════════════════════════════════════
   exam-plan.js — خطّةُ الأيّامِ الباقيةِ لاختباراتِ الفصلِ الأوّل
   ══════════════════════════════════════════════════════════════════
   قال الأبُ (٢٠ ديسمبرَ ٢٠٢٦): «اختباراتهم النهائية الفصل الدراسي
   الأول تبدأ 3 يناير». فهي خمسةَ عشرَ يومًا من يومِه، ولخمستِهم جميعًا
   لا لاثنَين.

   ⚠️ وليست هي مواعيدَ ستيب — ١٠ و٢٥ يناير في step-months.js: ذاك
   اختبارٌ آخرُ لفهدٍ وحسنٍ وحدَهما. وخلطتُهما في كلامي مرّةً فصُحِّح.

   ═══ ولِمَ لا تُكتَب الخطّةُ بيدٍ ═══════════════════════════════════
   خطّةٌ مكتوبةٌ اليومَ تصير كذبًا بعد ثلاثةِ أيّام: يُراجع الولدُ درسًا
   فيرتفع، ويُهمِل آخرَ فيبرد، والورقةُ في يدِه لا تدري. وقد وقعنا في
   مثلِها: رقمُ «بقي أربعةُ أشهر» بقي مكتوبًا شهرًا كاملًا بعد ما نقص.

   فالخطّةُ تُشتَقُّ من صفوفِه هو كلَّ مرّةٍ تُفتَح فيها الصفحة:
     الأولويّةُ = ضَعفُ الدرسِ + بُعدُ عهدِه
   فما نسبتُه منخفضةٌ وآخرُ عهدٍ به بعيدٌ يتقدَّم، وما رفعه أمسِ يتأخّر
   من تلقاءِ نفسِه بلا أن يَلمس أحدٌ شيئًا.

   ولا يُقارَن ابنٌ بابنٍ هنا ولا في غيرِه: لكلِّ واحدٍ خطّتُه من موادِّه.
   ══════════════════════════════════════════════════════════════════ */
(function(g){
  var DAY = 86400000;
  /* تاريخٌ واحدٌ في موضعٍ واحد: متى تغيّر الموعدُ غُيِّر هنا ولا يُكتَب
     عددُ أيّامٍ في موضعٍ آخرَ البتّة. */
  var FINALS = "2027-01-03";
  /* ═══ ومادّةٌ موعدُها أسبقُ تُكتَب هنا باسمِها ═══════════════════════
     قال الأبُ (٢٢ ديسمبرَ ٢٠٢٦): «اختباره النهائي في 2 يناير» عن
     رياضياتِ حسن. فالموعدُ العامُّ يبقى ٣ يناير، ولهذه المادّةِ موعدُها.
     والمفتاحُ اسمُ المادّةِ كما يراه subjOf (أوّلُ كلمةٍ من اسمِ الجلسة). */
  var BY_SUBJ = { hasan: { "رياضيات": "2027-01-02" } };

  function dateFor(who, subj){
    var m = BY_SUBJ[who] || {};
    return (subj && m[subj]) || FINALS;
  }
  function daysTo(date){
    var t = Date.parse(date + "T00:00:00+03:00");
    if(isNaN(t)) return null;
    return Math.ceil((t - Date.now()) / DAY);
  }
  /* بلا وسيطٍ: الموعدُ العامّ (كما كانت تُنادى). وباسمِ ابنٍ: أسبقُ
     مواعيدِه — فالعدُّ المعروضُ له هو عدُّ أوّلِ ورقةٍ يجلسها لا آخرِها. */
  function daysLeft(who, subj){
    if(who && subj) return daysTo(dateFor(who, subj));
    if(who){
      var m = BY_SUBJ[who] || {}, best = FINALS;
      Object.keys(m).forEach(function(k){ if(m[k] < best) best = m[k]; });
      return daysTo(best);
    }
    return daysTo(FINALS);
  }
  function dateOf(who){
    var m = BY_SUBJ[who] || {}, best = FINALS;
    Object.keys(m).forEach(function(k){ if(m[k] < best) best = m[k]; });
    return best;
  }

  /* صفحةُ كلِّ مادّةٍ لكلِّ ابن — ليفتحَ الدرسَ من الخطّةِ مباشرةً.
     والمفتاحُ أوّلُ كلمةٍ من اسمِ الجلسة («علوم م٣ — 3-1 المادة»). */
  var PAGES = {
    saud:   { "إنجليزي":"english.html", "علوم":"science4.html", "رياضيات":"math4.html", "لغتي":"lughati.html" },
    osama:  { "إنجليزي٥":"english5.html", "إنجليزي":"english5.html", "علوم":"science5.html",
              "رياضيات":"math5.html", "لغتي":"lughati5.html", "إسلامية":"islamic5.html" },
    rafeef: { "رياضيات":"math8.html", "إنجليزي":"english8.html", "لغتي":"lughati8.html", "علوم":"science8.html" },
    hasan:  { "علوم":"science9.html", "إنجليزي":"english9.html", "رياضيات":"math9.html", "لغتي":"lughati9.html" },
    fahad:  {}
  };

  /* ومادّةُ المنهجِ تُعرَف بأوّلِ كلمةٍ من اسمِها: ما عداها (ستيب،
     تحصيلي، قدرات، موهبة، كانجرو، القراءةُ والاستماع…) تدريبٌ عامٌّ لا
     يدخل خطّةَ الاختبارِ المدرسيّ — وإدخالُه يزاحم المنهجَ في أيّامٍ
     معدودة. */
  function subjOf(test){
    var head = String(test || "").split(/—|–/)[0].trim();
    return head.split(/\s+/)[0] || "";
  }
  function pageOf(who, test){
    var m = PAGES[who] || {};
    return m[subjOf(test)] || null;
  }
  function isCurric(who, test){ return !!pageOf(who, test); }

  /* اسمُ الدرسِ داخلَ المادّة: «علوم م٣ — 3-1 المادة» ⇐ «3-1 المادة» */
  function lessonOf(test){
    var t = String(test || "");
    var i = t.search(/—|–/);
    return i < 0 ? t : t.slice(i + 1).trim();
  }

  /* ═══ الطيُّ بالورقةِ لا بالصفّ ═══════════════════════════════════
     الصفوفُ تُحفَظ تِباعًا داخلَ الورقةِ الواحدة (الجزئيُّ ثمّ الأوفى)،
     فلو عُدَّت صفوفًا لَعُدَّت الورقةُ الواحدةُ عشرًا وانقلبت النسبة.
     فلكلِّ pid أوفى صفٍّ وحدَه — وهي قاعدةُ بقيّةِ الموقعِ نفسُها. */
  /* ═══ أوراقُ الفصلِ الأوّلِ وحدَها ═══════════════════════════════
     والاختبارُ على هذا الفصلِ لا على السنة، وسجلُّ الابنِ فيه أوراقٌ من
     الصيفِ وما قبلَه: فلو جُمِعت كلُّها لَخلطت درسًا أخفق فيه في أغسطسَ
     ثمّ رفعه في ديسمبر — قِيس على الموقعِ الحيِّ فإذا «إنجليزي خ٤» عند
     سعودٍ أربعون في المئةِ بالسجلِّ كلِّه وأربعٌ وستّون بأوراقِ الفصل.
     ومئةٌ وعشرون يومًا تُغطّي الفصلَ الأوّلَ من أوّلِه. */
  var WINDOW_DAYS = 120;

  function fold(rows, student){
    var best = {}, floor = Date.now() - WINDOW_DAYS * DAY;
    (rows || []).forEach(function(r){
      var m = (r && r.meta) || {};
      if(student && r.student !== student) return;
      if(m.kind === "activity") return;
      if(m.trusted === false) return;          /* النقرُ السريعُ لا يُبنى عليه */
      /* ⚠️ والمتقاعدُ لا يدخل خطّةَ مراجعةٍ البتّة: أوراقُ الفتريِّ رُفعت
         من الموقعِ كلِّه بطلبِ الأب، فلو دخلت هنا لَقيل للولدِ «راجِع»
         قسمًا لا يَجده. وRR.usable تحجبها في الصفحاتِ الثلاث، وتُحجَب
         هنا كذلك لمن ناداها بصفوفٍ خامٍ — انظر RR.RETIRED. */
      if(g.RR && g.RR.retired && g.RR.retired(r)) return;
      var t = m.test, c = +m.correct, n = +m.total;
      if(!t || !(n > 0)) return;
      var key = t + "\u0000" + (m.pid || m.cid || Math.random());
      var at = Date.parse((m.at || r.created_at) || "") || 0;
      if(at && at < floor) return;
      var cur = best[key];
      /* والمهاراتُ تُحمَل مع الورقة: منها يُعرَف أمِن المفرداتِ الخطأُ
         أم من القاعدة، ولا يُقرَأ الصفُّ مرّتَين. */
      if(!cur || n > cur.n) best[key] = { t:t, c:(c || 0), n:n, at:at, sk:(m.skills || null) };
    });
    return Object.keys(best).map(function(k){ return best[k]; });
  }

  /* الدروسُ مرتَّبةً بالأولويّة. والنسبةُ من مجموعِ أوراقِه في الدرس،
     وآخرُ عهدٍ من أحدثِها. */
  /* ═══ النسبةُ من أحدثِ ثلاثِ أوراقٍ لا من أوراقِ الفصلِ كلِّها ═══════
     والمرادُ «أين هو اليوم» لا «كيف كان»: درسٌ أخفق فيه في سبتمبرَ ثمّ
     رفعه ثلاثَ مرّاتٍ في ديسمبرَ ليس موضعَ مراجعةٍ في أيّامٍ معدودة.
     وقِيس على الموقعِ الحيّ: «إنجليزي خ٤» عند سعودٍ أربعون في المئةِ
     بأوراقِ الفصلِ كلِّها، وأعلى من ذلك بأحدثِ ثلاثٍ.
     وعددُ الأوراقِ (n) يبقى عددَ أوراقِ الفصلِ كلِّها: هو دليلُ العمل. */
  var RECENT_PAPERS = 3;

  function lessons(rows, who, student){
    var by = {};
    fold(rows, student).forEach(function(p){
      if(!isCurric(who, p.t)) return;
      var e = by[p.t] || (by[p.t] = { test:p.t, n:0, at:0, papers:[] });
      e.n++; e.papers.push(p); if(p.at > e.at) e.at = p.at;
    });
    var now = Date.now();
    var out = Object.keys(by).filter(function(k){ return openable(who, k); }).map(function(k){
      var e = by[k];
      e.papers.sort(function(a, b){ return b.at - a.at; });
      var last = e.papers.slice(0, RECENT_PAPERS);
      e.c = 0; e.t = 0;
      last.forEach(function(x){ e.c += x.c; e.t += x.n; });
      e.pct = Math.round(e.c / e.t * 100);
      e.days = Math.max(0, Math.floor((now - e.at) / DAY));
      e.subj = subjOf(e.test);
      e.lesson = lessonOf(e.test);
      /* ولا يُكرَّر اسمُ المادّةِ مرّتَين: صفٌّ قديمٌ اسمُه «إنجليزي خ٤»
         بلا درسٍ كان يُعرَض «إنجليزي — إنجليزي خ٤». */
      if(e.lesson === e.test && e.lesson.indexOf(e.subj) === 0)
        e.lesson = e.lesson.slice(e.subj.length).trim() || "المادّة كلُّها";
      e.href = pageOf(who, e.test);
      /* ═══ ومن أين الخطأُ في الدرس: المفرداتُ أم القاعدة ═══════════════
         قِيس إنجليزيُّ سعودٍ في ٢٢ ديسمبرَ ٢٠٢٦ (٥٧٨ ورقةً · ٦١٪):
         المفرداتُ ٣٦–٣٩٪ في ثلاثِ وحداتٍ والقواعدُ ٨٢–٩٦٪ في أكثرِها.
         ومئتان وأربعةَ عشرَ سؤالًا في «أدوات التنظيف» لم ترفعه عن ٣٦٪ —
         فالأسئلةُ وحدَها لا تُعلِّم كلمةً لم تُحفَظ، وجولاتُ تثبيتِه في
         تلك الوحداتِ ثلاثٌ وسبعٌ وواحدة. فيُقال له من أين يبدأ: الحفظُ
         أوّلًا ثمّ الأسئلة. والمقارنةُ من صفوفِه هو: مهاراتُ «مفردات:»
         في مقابلِ مهاراتِ «قواعد:» داخلَ الدرسِ نفسِه. */
      e.voc = { c:0, t:0 }; e.gram = { c:0, t:0 };
      e.papers.forEach(function(x){
        Object.keys(x.sk || {}).forEach(function(k){
          var bucket = /^مفردات/.test(k) ? e.voc : (/^قواعد/.test(k) ? e.gram : null);
          if(!bucket) return;
          bucket.c += (x.sk[k].c || 0); bucket.t += (x.sk[k].t || 0);
        });
      });
      e.vocPct  = e.voc.t  >= 15 ? Math.round(100 * e.voc.c  / e.voc.t)  : null;
      e.gramPct = e.gram.t >= 15 ? Math.round(100 * e.gram.c / e.gram.t) : null;
      if(e.vocPct !== null && e.vocPct < 70 &&
         (e.gramPct === null || e.gramPct - e.vocPct >= 10))
        e.how = "مفرداتُها " + e.vocPct + "٪" +
          (e.gramPct !== null ? " وقواعدُها " + e.gramPct + "٪" : "") +
          " — ابدأ بـ«🔁 ثبّت» و«🔗 وصّل» قبل الأسئلة";
      /* ⚠️ والوزنُ يُحسَب هنا ويُضاف في سطرِ الرتبةِ أدناه لا قبلَه:
         كُتِب أوّلَ مرّةٍ «e.score +=» قبل «e.score =» فمُحِي في صمتٍ،
         وصار الدرسان سواءً — أمسكه الحارسُ قبل النشر. */
      e.vocPen = (e.vocPct !== null && e.vocPct < 60) ? (60 - e.vocPct) * 0.6 : 0;
      /* الضعفُ أثقلُ من البرودةِ قليلًا، والبرودةُ تُسقَف عند خمسةٍ
         وأربعين يومًا: ما بَرَد شهرَين كمن بَرَد ثلاثة — كلاهما يُراجَع. */
      /* ═══ وورقةٌ من سؤالٍ واحدٍ ليست صفرًا ══════════════════════════
         صدَّرت خطّةَ أسامةَ «اختبار مؤقَّت ⏱️ ٠٪»: ورقتان، إحداهما
         اثنتان وسبعون ثانيةً لعشرةِ أسئلةٍ فطُرِحت (trusted=false)،
         والأخرى سؤالٌ واحدٌ أخطأه وغادر. فصار «صفرٌ في المئة» حكمًا
         على بابٍ لم يُقَس. والخصمُ وحدَه لم يكفِ: مئةٌ ناقصُ خمسةٍ
         وعشرين تبقى أعلى من كلِّ شيء. فما دون خمسةِ أسئلةٍ لا يُدَّعى
         فيه ضعفٌ: يُرفَع إلى خمسين إن كان دونها، ويبقى الخصمُ فيُؤخَّر
         ولا يُحذَف. ولا يُنزَل به عن حقِّه: ورقةٌ صغيرةٌ تامّةُ الصوابِ
         تبقى مئةً — فالجهلُ يُبطِل دعوى الضعفِ لا دعوى القوّةِ معًا. */
      var weak = (e.t < 5) ? Math.max(e.pct, 50) : e.pct;
      /* ═══ والمفرداتُ الضعيفةُ تحت نسبةٍ عاليةٍ ترفع الدرس ════════════
         وحدةُ أسامةَ الأولى ٨١٪ في أحدثِ ثلاثِ أوراقٍ ومفرداتُها ٤٢٪:
         القواعدُ ترفع المجموعَ فتُخفي البابَ الذي يسقط فيه. فيُزاد
         الوزنُ بقدرِ نزولِ المفرداتِ عن الستّين، ولا يُلغى حكمُ النسبةِ. */
      e.score = (100 - weak) + Math.min(e.days, 45) * 0.8 + (e.vocPen || 0);
      return e;
    });
    /* ودرسٌ بأقلَّ من خمسةِ أسئلةٍ لا يُبنى عليه حكمٌ، فيُؤخَّر لا يُحذَف */
    out.forEach(function(e){ if(e.t < 5) e.score -= 25; });
    out.sort(function(a, b){ return b.score - a.score || a.days - b.days; });
    return out;
  }

  /* ═══ ومادّةٌ بلا قياسٍ حديثٍ تُقال، ولا تُحسَب قوّةً ═══════════════
     الفراغُ لا يُفرَّق عن الإتقان: سعودٌ لغتُه ورقةٌ واحدةٌ منذ ثمانيةٍ
     وأربعين يومًا ونسبتُها مئةٌ في المئة — فلو رُتِّبت بالنسبةِ وحدَها
     لَنزلت آخرَ الخطّةِ وهي أخلى ما عنده. فتدخل الخطّةَ باسمِها:
     «ما قِيست». وهذا العيبُ وقع في الموقعِ مرّتَين من قبلُ فكُتِب
     عنوانُه ونُسي — فهو مكتوبٌ هنا ثالثةً. */
  var COLD_DAYS = 21;
  function coldSubjects(rows, who, student){
    var map = PAGES[who] || {}, seen = {}, now = Date.now();
    fold(rows, student).forEach(function(p){
      if(!isCurric(who, p.t)) return;
      var sj = subjOf(p.t);
      if(!seen[sj] || p.at > seen[sj]) seen[sj] = p.at;
    });
    var out = [];
    Object.keys(map).forEach(function(sj){
      var href = map[sj];
      /* الصفحةُ الواحدةُ قد تُسمّى باسمَين («إنجليزي٥» و«إنجليزي») فلا
         تُعَدّ مادّتَين: العبرةُ بالصفحةِ لا بالاسم. */
      if(out.some(function(x){ return x.href === href; })) return;
      var last = 0;
      Object.keys(seen).forEach(function(k){ if(map[k] === href && seen[k] > last) last = seen[k]; });
      var d = last ? Math.floor((now - last) / DAY) : 9999;
      if(d < COLD_DAYS) return;
      out.push({ test:sj, subj:sj, href:href, cold:true, pct:null, n:0, t:0,
                 days:(d === 9999 ? null : d),
                 lesson:(last ? "ما قِيست منذ " + d + " يومًا — افتحها" : "ما فُتِحت قطُّ — افتحها"),
                 score: 70 + Math.min(d, 60) * 0.5 });
    });
    return out;
  }

  /* ═══ درسٌ لم يُفتَح قطُّ لا يُرى في خطّةٍ مبنيّةٍ على الصفوف ══════════
     وهذا عيبٌ في أصلِ البناء، لا في بياناتِ ابنٍ بعينِه: lessons تُرتِّب
     ما عَمِلَ فيه، فما لم يَعمل فيه ليس له صفٌّ فليس له ترتيبٌ فلا يُذكَر
     — وهو أوْلى ما يُذكَر قبل اختبارٍ نهائيّ. وcoldSubjects تُمسِك
     المادّةَ كلَّها إذا بَرَدت ولا تُمسِك درسًا داخلَ مادّةٍ عامرة.

     قِيس عند حسنٍ في ٢٢ ديسمبرَ ٢٠٢٦ (رياضيات م٣، والاختبارُ ٢ يناير):
     الفصلُ الخامسُ خمسةُ دروسٍ، له في أوّلِها أربعُ أوراقٍ، و**أربعةٌ
     لم تُفتَح قطُّ** — ٥-٢ و٥-٣ و٥-٤ و٥-٥. والخطّةُ كانت ترشده إلى
     الفصلِ الثاني (أضعفُ ما قِيس) ولا تذكر الخامسَ بحرفٍ، لأنّ الصمتَ
     لا صفَّ له. فيُقابَل منهجُ المادّةِ بما عَمِل.

     ⚠️ والجدولُ أدناه نسخةٌ من عناوينِ الصفحةِ نفسِها، فإن أُعيدت
     تسميةُ درسٍ هناك ولم يُنقَل هنا صار «لم يُفتَح قطُّ» أبدًا وهو
     يُحَلُّ كلَّ يوم. فيحرسه checks/pages.js: ينتزع عناوينَ الصفحةِ
     ويُطابقها حرفًا. ولا يُكتَب هنا إلّا منهجُ فصلٍ أكّده الأبُ. */
  var TERM_LESSONS = {
    hasan: {
      /* رياضياتُ ثالثٍ متوسط — الفصولُ الخمسةُ كلُّها (قولُ الأبِ ٢٢
         ديسمبر: «الاختبار شامل كل الفصول · اختبار مركزي من وزارة
         التعليم»). ونمطُ معرّفاتِ الدروسِ في الصفحةِ h/r/t/v/s + رقم،
         وما عداه اختبارٌ شاملٌ أو جرعةٌ أو مراجعةٌ لا درس. */
      "رياضيات": { page:"math9.html", ids:"^(h|r|t|v|s)[1-9]$", lessons:{
        "رياضيات م٣ — 1-1 المعادلات":"h1",
        "رياضيات م٣ — 1-2 ذات الخطوة الواحدة":"h2",
        "رياضيات م٣ — 1-3 متعدّدة الخطوات":"h3",
        "رياضيات م٣ — 1-4 متغيّر في الطرفين":"h4",
        "رياضيات م٣ — 1-5 القيمة المطلقة":"h5",
        "رياضيات م٣ — 2-1 العلاقات":"r1",
        "رياضيات م٣ — 2-2 الدوال":"r2",
        "رياضيات م٣ — 2-3 تمثيل المعادلات":"r3",
        "رياضيات م٣ — 2-4 الحل بيانيًّا":"r4",
        "رياضيات م٣ — 2-5 معدّل التغيّر والميل":"r5",
        "رياضيات م٣ — 2-6 المتتابعات الحسابية":"r6",
        "رياضيات م٣ — 3-1 تمثيل المعادلات بيانيًّا":"t1",
        "رياضيات م٣ — 3-2 كتابة المعادلات (ميل ومقطع)":"t2",
        "رياضيات م٣ — 3-3 كتابة المعادلات (ميل ونقطة)":"t3",
        "رياضيات م٣ — 3-4 التوازي والتعامد":"t4",
        "رياضيات م٣ — 4-1 الجمع والطرح":"v1",
        "رياضيات م٣ — 4-2 الضرب والقسمة":"v2",
        "رياضيات م٣ — 4-3 المتعددة الخطوات":"v3",
        "رياضيات م٣ — 4-4 المتباينات المركبة":"v4",
        "رياضيات م٣ — 4-5 القيمة المطلقة":"v5",
        "رياضيات م٣ — 5-1 الحل بيانيًّا":"s1",
        "رياضيات م٣ — 5-2 الحل بالتعويض":"s2",
        "رياضيات م٣ — 5-3 الحذف بالجمع أو الطرح":"s3",
        "رياضيات م٣ — 5-4 الحذف بالضرب":"s4",
        "رياضيات م٣ — 5-5 تطبيقات":"s5"
      }, tests:{
        "رياضيات م٣ — شامل ف١":"allh1", "رياضيات م٣ — شامل ف٢":"allr2",
        "رياضيات م٣ — شامل ف٣":"allt3", "رياضيات م٣ — شامل ف٤":"allv4",
        "رياضيات م٣ — شامل ف٥":"alls5", "رياضيات م٣ — مراجعة اختبار ف٤ 🌙":"rev4"
      } }
    },
    rafeef: {
      /* إنجليزيُّ ثانٍ متوسط: الوحداتُ الثمانُ ومراجعتاها، وكلُّها
         معروضةٌ في صفحتِها (لا فصلَ مخفيّ). */
      "إنجليزي": { page:"english8.html", ids:"^(u[1-9]|exp[1-9])$", lessons:{
        "إنجليزي م٢ — Unit 1":"u1", "إنجليزي م٢ — Unit 2":"u2",
        "إنجليزي م٢ — Unit 3":"u3", "إنجليزي م٢ — Unit 4":"u4",
        "إنجليزي م٢ — مراجعة 1-4":"exp1",
        "إنجليزي م٢ — Unit 5":"u5", "إنجليزي م٢ — Unit 6":"u6",
        "إنجليزي م٢ — Unit 7":"u7", "إنجليزي م٢ — Unit 8":"u8",
        "إنجليزي م٢ — مراجعة 5-8":"exp2"
      }, tests:{
        "إنجليزي م٢ — شامل و1-4":"all1", "إنجليزي م٢ — شامل و5-8":"all2",
        "إنجليزي م٢ — اختبار الوحدات 4-6 📝":"allx",
        "إنجليزي م٢ — اختبار مؤقَّت · الوحدات 1–4 ⏱️":"qz1",
        "إنجليزي م٢ — اختبار مؤقَّت · الوحدات 5–8 ⏱️":"qz2"
      } },
      /* علومُ ثانٍ متوسط: ثلاثَ عشرَ درسًا في ستّةِ فصول، وكلُّها
         معروضةٌ في صفحتِها. وستٌّ منها لم تُفتَح قطُّ (الفصولُ ٤ و٥ و٦)
         والمادّةُ باردةٌ منذ خمسةٍ وثلاثين يومًا — قِيس ٢٢ ديسمبر. */
      "علوم": { page:"science8.html", ids:"^(n|s|m|e|d|g)[1-9]$", lessons:{
        "علوم م٢ — 1-1 أسلوب العلم":"n1",
        "علوم م٢ — 1-2 حل المشكلات":"n2",
        "علوم م٢ — 2-1 المحاليل والذائبية":"s1",
        "علوم م٢ — 2-2 الحموض والقواعد":"s2",
        "علوم م٢ — 3-1 المادة":"m1",
        "علوم م٢ — 3-2 الحرارة وتحولات المادة":"m2",
        "علوم م٢ — 3-3 سلوك الموائع":"m3",
        "علوم م٢ — 4-1 ما الطاقة":"e1",
        "علوم م٢ — 4-2 تحولات الطاقة":"e2",
        "علوم م٢ — 5-1 جهاز الدوران":"d1",
        "علوم م٢ — 5-2 المناعة والمرض":"d2",
        "علوم م٢ — 6-1 الجهاز الهضمي":"g1",
        "علوم م٢ — 6-2 التنفس والإخراج":"g2"
      }, tests:{
        "علوم م٢ — شامل ف١":"all1", "علوم م٢ — شامل ف٢":"all2",
        "علوم م٢ — شامل ف٣":"all3", "علوم م٢ — شامل ف٤":"all4",
        "علوم م٢ — شامل ف٥":"all5", "علوم م٢ — شامل ف٦":"all6"
      } }
    },
    osama: {
      /* إنجليزيُّ خامسٍ ابتدائي: الترحيبُ والوحداتُ ١–٤، وهي كلُّ ما في
         صفحتِه (لا فصلَ ثانٍ مخفيٌّ فيها). */
      "إنجليزي٥": { page:"english5.html", ids:"^(w|u[1-9])$", lessons:{
        "إنجليزي٥ — Welcome":"w",
        "إنجليزي٥ و1 — Personal Interests":"u1",
        "إنجليزي٥ و2 — House Designs":"u2",
        "إنجليزي٥ و3 — Job Paths":"u3",
        "إنجليزي٥ و4 — Glorious Food":"u4"
      }, tests:{
        "إنجليزي٥ — شامل":"all", "إنجليزي٥ — اختبار مؤقَّت ⏱️":"qz"
      } }
    },
    saud: {
      /* إنجليزيُّ رابعٍ ابتدائي: الترحيبُ والوحداتُ ١–٤ وحدَها. والخامسةُ
         إلى الثامنةِ ليست من فصلِه الأوّل — قالها الأبُ في ٨ أكتوبرَ
         ٢٠٢٦ («هذي الأربع حقّ الفصل الأوّل») وتُخفيها الصفحةُ بـTERM2.
         فإن دخلت في الاختبارِ المركزيِّ رُفِع TERM2 هناك وزِيدت هنا،
         ولا يُزاد درسٌ لم يُدرَّس: الخطّةُ تقول «ما فُتِح قطُّ» فتُرسِله
         إلى بابٍ لم يبلغه صفُّه بعد. */
      "إنجليزي": { page:"english.html", ids:"^(w|u[1-9])$", lessons:{
        "إنجليزي و0 — Welcome":"w",
        "إنجليزي و1 — Family":"u1",
        "إنجليزي و2 — Chores":"u2",
        "إنجليزي و3 — Stories":"u3",
        "إنجليزي و4 — After-School":"u4"
      }, tests:{
        "إنجليزي — شامل":"all", "إنجليزي — اختبار مؤقَّت ⏱️":"qz"
      } }
    }
  };
  function termOf(who, subj){
    var m = TERM_LESSONS[who] || {};
    return m[subj] || null;
  }
  function tabOf(who, test){
    var m = TERM_LESSONS[who] || {}, out = null;
    Object.keys(m).forEach(function(sj){
      var e = m[sj] || {};
      if((e.lessons || {})[test]) out = (e.lessons || {})[test];
      else if((e.tests || {})[test]) out = (e.tests || {})[test];
    });
    return out;
  }
  /* ═══ واسمٌ لا بابَ له لا يدخل الخطّة ════════════════════════════════
     في سجلِّ سعودٍ صفوفٌ باسمٍ عامٍّ قديمٍ «إنجليزي خ٤» (ثلاثُ أوراقٍ
     منذ ستّةٍ وستّين يومًا · ٤٠٪)، فتصدّرت خطّتَه لأنّها الأضعفُ
     والأبردُ — ولا تبويبَ في الصفحةِ بهذا الاسم، فاسمُ البندِ «خ٤»
     ولا يُفتَح به شيء. فمتى كان للمادّةِ جدولُ فصلٍ لم يدخل خطّتَها
     إلّا ما يُفتَح: درسٌ من دروسِها أو اختبارٌ من اختباراتِها. وما سواه
     يبقى في بقيّةِ التقريرِ كما هو، فالصفُّ لا يُحذَف إنّما لا يُوجَّه. */
  function openable(who, test){
    var e = termOf(who, subjOf(test));
    if(!e) return true;                      /* مادّةٌ بلا جدولٍ: كما كانت */
    return !!((e.lessons || {})[test] || (e.tests || {})[test]);
  }
  function hrefOf(who, test){
    var pg = pageOf(who, test);
    if(!pg) return null;
    var tab = tabOf(who, test);
    return tab ? (pg + "?who=" + who + "&tab=" + tab) : (pg + "?who=" + who);
  }

  function untouched(rows, who, student){
    var map = (TERM_LESSONS[who] || {}), out = [];
    var done = {}, raw = {};
    fold(rows, student).forEach(function(p){ done[p.t] = 1; });
    /* ═══ وفَرقٌ بين «لم يُفتَح» و«فُتِح ولم يُحتسَب» ════════════════════
         صفّا رفيفَ في «٣-٢ الحرارة» و«٣-٣ سلوك الموائع» ورقتان في
         الدقيقةِ نفسِها (٧ أكتوبر) وُسِمتا trusted=false لسرعةِ النقر،
         فطرحتهما fold بحقٍّ — ولو قيل عنهما «ما فُتِحتا قطُّ» لكان كذبًا
         يعرفه الأبُ من ذاكرتِه فيرتاب في البقيّة. فيُفرَّق: الصفُّ
         الخامُ موجودٌ والقياسُ معدوم. */
    (rows || []).forEach(function(r){
      var m = (r && r.meta) || {};
      if(student && r.student !== student) return;
      if(m.test) raw[m.test] = 1;
    });
    function add(label, isTest){
      if(done[label]) return;
      var seen = !!raw[label];
      out.push({ test:label, subj:subjOf(label), lesson:lessonOf(label),
                 fresh:true, freshTest:!!isTest, untrusted:seen,
                 pct:null, n:0, t:0, days:null,
                 href:pageOf(who, label), link:hrefOf(who, label),
                 /* درسٌ لم يُفتَح أعلى من أبردِ مادّةٍ: الصمتُ قبل اختبارٍ
                    أثقلُ من ضَعفٍ مقيس. والاختبارُ الشاملُ دونَه رتبةً:
                    تركُه ليس كتركِ درسٍ، غيرَ أنّه يبقى فوق المقيسِ
                    القويّ — ومن لم يُجرِّب شاملًا لم يُقَس بما يُقاس به. */
                 score:(isTest ? 85 : (seen ? 100 : 105)) });
    }
    Object.keys(map).forEach(function(sj){
      var e = map[sj] || {};
      Object.keys(e.lessons || {}).forEach(function(L){ add(L, false); });
      /* ═══ والاختبارُ الشاملُ الذي لم يُجرَّب قطُّ ═════════════════════
         قِيس إنجليزيُّ رفيفَ في ٢٢ ديسمبرَ ٢٠٢٦: ٨٩ ورقةً · ٨٧٪،
         ووحداتُها الثمانُ كلُّها مفتوحةٌ — غير أنّ «شامل و5-8» لم
         تُجرَّب قطُّ، والمؤقَّتَين كذلك، وأوفى ما عندها في وحدةٍ ثلاثون
         سؤالًا. فالنسبةُ عاليةٌ وليست قياسًا، والاختبارُ شاملٌ لثمانِ
         وحدات. والخطّةُ لا ترى ما لا صفَّ له، فيُقابَل جدولُ
         اختباراتِها بما جرَّبت. */
      Object.keys(e.tests || {}).forEach(function(L){ add(L, true); });
    });
    return out;
  }

  /* ═══ الخطّة: يومان بندان، ولا تجتمع مادّةٌ مرّتَين في يوم ═══════ */
  function build(rows, who, student, perDay){
    var L = untouched(rows, who, student)
      .concat(coldSubjects(rows, who, student))
      .concat(lessons(rows, who, student));
    /* ومادّةٌ موعدُها أسبقُ تتقدَّم قليلًا: زيادةٌ تُرتِّب بين متساويَين
       ولا تطمس الضعفَ المقيس. */
    L.forEach(function(e){
      e.date = dateFor(who, e.subj);
      e.dleft = daysTo(e.date);
      if(e.dleft !== null) e.score += Math.max(0, 12 - e.dleft) * 2;
      if(!e.link) e.link = hrefOf(who, e.test);
    });
    L.sort(function(a, b){ return b.score - a.score; });
    var n = daysLeft(who);
    if(n === null || n <= 0 || !L.length) return { days:n, lessons:L, plan:[] };
    var per = perDay || 2;
    var pool = L.slice(), plan = [], today = new Date();
    for(var d = 0; d < n && pool.length; d++){
      var items = [], used = {};
      for(var i = 0; i < pool.length && items.length < per; i++){
        if(used[pool[i].subj]) continue;
        used[pool[i].subj] = 1;
        items.push(pool.splice(i, 1)[0]); i--;
      }
      if(!items.length) break;
      var dt = new Date(today.getTime() + d * DAY);
      plan.push({ d:d, date:dt.toISOString().slice(0, 10), items:items });
    }
    return { days:n, lessons:L, plan:plan };
  }

  /* ══════════════════════════════════════════════════════════════
     خطّةُ ستيب — اختبارٌ آخرُ بموعدٍ آخر
     ══════════════════════════════════════════════════════════════
     قال الأبُ (٢٠ ديسمبرَ ٢٠٢٦): «حط اختبارات فهد (٢١ يومًا) وحسن
     (٣٦)». وهما موعدا ستيبَ المحفوظان في step-months.js — ولا يُكتَب
     هنا تاريخٌ ثانٍ البتّة: التاريخُ يُقرأ من هناك، كما يُقرأ تاريخُ
     النهائيِّ من هنا. موضعانِ اثنانِ لاختبارَين اثنَين، لا أكثر.

     ومادّةُ هذه الخطّةِ غيرُ مادّةِ النهائيِّ: النهائيُّ موادُّ المدرسة،
     وستيبُ أبوابُه هذه — القراءةُ والاستماعُ والقواعدُ والمفرداتُ
     والإملاءُ وفكُّ الأصوات، ونماذجُه.

     ⚠️ و«نطق إنجليزي 🗣️» ليس منها عمدًا: ستيبُ لا يقيس النطق، ونسبةُ
     فهدٍ فيه مئةٌ في المئةِ من تسعمئةٍ وخمسٍ وأربعين ورقة — فلو دخلت
     لَرفعت رقمًا لا يُختَبر فيه ولَزاحمت إملاءَه وهو أربعةٌ في المئة. */
  var STEP_MAT = {
    "إملاء إنجليزي ✍️":           "reading.html#dict",
    "قراءة إنجليزي 📖":            "reading.html#read",
    "كلمات إنجليزي 🔤":            "reading.html#vocab",
    "فهم المسموع 🎧":              "reading.html#listen",
    "فهم المسموع — جرعة 💊":       "reading.html#lisdose",
    "فكّ الأصوات 🎧":              "reading.html#listen",
    "قواعد ستيب — جرعة مركّزة 💊": "practice.html&tab=gd",
    /* ⚠️ و«قواعد مركّزة ✏️» ليست هنا وإن كانت بابًا قائمًا: صفوفُها
       صفوفُ نشاطٍ بلا درجة (kind:"activity") — تُحصي ما صحّحه من أخطائِه
       لا نسبةَ إجابة. فلو دخلت لَبقيت أبدًا «ما فُتِحت قطُّ» مهما عمل
       فيها، وهو إنذارٌ كاذبٌ يُفقِد الخطّةَ ثقتَها. وجرعةُ القواعدِ
       (gd) تُقاس وتغطّي البابَ نفسَه. */
    "STEP إنجليزي":                "practice.html&tab=s",
    "STEP — نموذج كامل ⏱️":        "practice.html&tab=sf",
    "STEP — ورقةُ قياسٍ 🔬":        "practice.html&tab=cl"
  };
  /* والبابُ يُسمّى للولدِ باسمٍ يعرفه، لا باسمِ الصفِّ في القاعدة */
  var STEP_AR = {
    "إملاء إنجليزي ✍️": "الإملاء", "قراءة إنجليزي 📖": "القراءة والفهم",
    "كلمات إنجليزي 🔤": "المفردات", "فهم المسموع 🎧": "فهم المسموع",
    "فهم المسموع — جرعة 💊": "جرعة المسموع", "فكّ الأصوات 🎧": "فكّ الأصوات",
    "قواعد ستيب — جرعة مركّزة 💊": "جرعة القواعد",
    "STEP إنجليزي": "أوراق ستيب", "STEP — نموذج كامل ⏱️": "النموذج الكامل",
    "STEP — ورقةُ قياسٍ 🔬": "ورقة القياس"
  };

  function stepHref(test, who){
    var h = STEP_MAT[test];
    if(!h) return null;
    /* الصفحتان تختلفان في طريقةِ فتحِ التبويب: القراءةُ بالمِرساة،
       والتدرُّبُ بالمَعلَمة — فلا يُوحَّد شكلٌ واحدٌ لا تعرفه إحداهما. */
    return h.indexOf("#") >= 0
      ? h.replace("#", "?who=" + who + "#")
      : h.replace("&tab=", "?who=" + who + "&tab=");
  }

  function stepDays(who){
    return (g.stepDaysLeft ? g.stepDaysLeft(who) : null);
  }

  function stepLessons(rows, who, student){
    var by = {};
    fold(rows, student).forEach(function(p){
      if(!STEP_MAT[p.t]) return;
      var e = by[p.t] || (by[p.t] = { test:p.t, n:0, at:0, papers:[] });
      e.n++; e.papers.push(p); if(p.at > e.at) e.at = p.at;
    });
    var now = Date.now();
    var out = Object.keys(by).map(function(k){
      var e = by[k];
      e.papers.sort(function(a, b){ return b.at - a.at; });
      e.c = 0; e.t = 0;
      e.papers.slice(0, RECENT_PAPERS).forEach(function(x){ e.c += x.c; e.t += x.n; });
      e.pct = Math.round(e.c / e.t * 100);
      e.days = Math.max(0, Math.floor((now - e.at) / DAY));
      e.subj = STEP_AR[e.test] || e.test;
      e.lesson = "";
      e.href = stepHref(e.test, who);
      e.score = (100 - e.pct) + Math.min(e.days, 45) * 0.8;
      return e;
    });
    out.forEach(function(e){ if(e.t < 5) e.score -= 25; });
    out.sort(function(a, b){ return b.score - a.score || a.days - b.days; });
    return out;
  }

  /* وبابٌ من أبوابِ ستيبَ لم يُفتَح يُقال باسمِه كمادّةِ المنهجِ سواء */
  function stepCold(rows, who, student){
    var seen = {}, now = Date.now(), out = [];
    fold(rows, student).forEach(function(p){
      if(!STEP_MAT[p.t]) return;
      if(!seen[p.t] || p.at > seen[p.t]) seen[p.t] = p.at;
    });
    Object.keys(STEP_MAT).forEach(function(t){
      /* ولا يُطالَب بجرعةٍ لم تُفتَح له أصلًا: الجرعاتُ وأوراقُ القياسِ
         تُعرَض لمن قِيست أخطاؤه، فمن لا صفَّ له فيها قد لا يكون عنده
         تبويبُها — فلا يُقال له «افتح» بابًا لا يراه. */
      if(/💊|🔬/.test(t)) return;
      var last = seen[t] || 0;
      var d = last ? Math.floor((now - last) / DAY) : 9999;
      if(d < COLD_DAYS) return;
      out.push({ test:t, subj:(STEP_AR[t] || t), href:stepHref(t, who), cold:true,
                 pct:null, n:0, t:0, days:(d === 9999 ? null : d),
                 lesson:(last ? "ما قِيس منذ " + d + " يومًا — افتحه" : "ما فُتِح قطُّ — افتحه"),
                 score: 70 + Math.min(d, 60) * 0.5 });
    });
    return out;
  }

  function stepBuild(rows, who, student, perDay){
    var n = stepDays(who);
    var C = stepCold(rows, who, student), dup = {};
    C.forEach(function(x){ dup[x.test] = 1; });
    /* ⚠️ ولا يُعَدُّ البابُ مرّتَين: بابٌ باردٌ له أوراقٌ قديمةٌ كان يخرج
       سطرًا «افتحه» وسطرًا بنسبتِه في يومٍ آخر — فيُحسَب يومان لبابٍ
       واحد. والسطرُ الباردُ أولى: فيه الخبرُ وفيه النسبةُ لا تُغني. */
    var L = C.concat(stepLessons(rows, who, student).filter(function(x){ return !dup[x.test]; }));
    L.sort(function(a, b){ return b.score - a.score; });
    if(n === null || n <= 0 || !L.length) return { days:n, lessons:L, plan:[] };
    var per = perDay || 2, pool = L.slice(), plan = [], today = new Date();
    for(var d = 0; d < n && pool.length; d++){
      var items = [], used = {};
      for(var i = 0; i < pool.length && items.length < per; i++){
        if(used[pool[i].subj]) continue;
        used[pool[i].subj] = 1;
        items.push(pool.splice(i, 1)[0]); i--;
      }
      if(!items.length) break;
      plan.push({ d:d, date:new Date(today.getTime() + d * DAY).toISOString().slice(0, 10), items:items });
    }
    return { days:n, lessons:L, plan:plan };
  }

  g.EXAM_FINALS = FINALS;
  g.examDaysLeft = daysLeft;
  g.ExamPlan = { date:FINALS, daysLeft:daysLeft, lessons:lessons, build:build,
                 dateFor:dateFor, dateOf:dateOf, untouched:untouched, hrefOf:hrefOf,
                 TERM_LESSONS:TERM_LESSONS, termOf:termOf, tabOf:tabOf,
                 cold:coldSubjects, pageOf:pageOf, subjOf:subjOf, lessonOf:lessonOf,
                 stepBuild:stepBuild, stepLessons:stepLessons, stepCold:stepCold,
                 stepDays:stepDays, stepHref:stepHref, STEP_MAT:STEP_MAT };
})(window);
