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

  function daysLeft(){
    var t = Date.parse(FINALS + "T00:00:00+03:00");
    if(isNaN(t)) return null;
    return Math.ceil((t - Date.now()) / DAY);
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
      if(!cur || n > cur.n) best[key] = { t:t, c:(c || 0), n:n, at:at };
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
    var out = Object.keys(by).map(function(k){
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
      /* الضعفُ أثقلُ من البرودةِ قليلًا، والبرودةُ تُسقَف عند خمسةٍ
         وأربعين يومًا: ما بَرَد شهرَين كمن بَرَد ثلاثة — كلاهما يُراجَع. */
      e.score = (100 - e.pct) + Math.min(e.days, 45) * 0.8;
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

  /* ═══ الخطّة: يومان بندان، ولا تجتمع مادّةٌ مرّتَين في يوم ═══════ */
  function build(rows, who, student, perDay){
    var L = coldSubjects(rows, who, student).concat(lessons(rows, who, student));
    L.sort(function(a, b){ return b.score - a.score; });
    var n = daysLeft();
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

  g.EXAM_FINALS = FINALS;
  g.examDaysLeft = daysLeft;
  g.ExamPlan = { date:FINALS, daysLeft:daysLeft, lessons:lessons, build:build,
                 cold:coldSubjects, pageOf:pageOf, subjOf:subjOf, lessonOf:lessonOf };
})(window);
