/* ============================================================
   تشخيص المايكروفون — مشتركٌ بين كلّ صفحات النطق.

   بلاغ الأب (٢٦ أغسطس ٢٠٢٦): «حسن أتعبَته هذي» ومعها صورةٌ لرسالة
   «تعذّر المايكروفون. افتح الموقع في Safari واسمح بالمايكروفون» —
   وهو في Safari أصلًا. فالنصيحة طريقٌ مسدود: يفعل ما قيل له فيعود
   إليه الكلام نفسه.

   وأصل العلّة أنّ الرسالة كانت واحدةً لكلّ الأسباب: المنع، وانشغال
   المايك بمكالمة، وغياب الجهاز، ومتصفّحٍ داخل تطبيق. فكنّا نُخفي
   السبب الحقيقيّ خلف نصيحةٍ لا تنفع إلّا في حالةٍ واحدة.

   فصرنا نسأل المتصفّح نفسه عند الإخفاق وحده — لا قبله، لئلّا نُشغل
   المايك مرّتين على آيفون — ثمّ نقول له ما الذي منعه بالضبط وما يصنع.

   وهذا في ملفٍّ واحد لأنّ أربع صفحاتٍ تستعمله: reading.html
   وquiz.html وenglish.html وtalk.html — وكانت كلّها تحمل نسخةً من
   الرسالة العامّة نفسها. ونسخُها أربعًا يعني أن تُصلَح واحدةٌ
   وتبقى ثلاث.
   ============================================================ */
(function(g){

  /* ═══ وسمُ النسخة — لأنّي كنت أُصلح وأسأل ثمّ لا أدري ماذا جرّبوا ═══
     صفحاتُ الموقع تُخزَّن في المتصفّح عشر دقائق (max-age=600)، وسفاري
     على آيفون يُبقي التبويب المفتوح بنسخته القديمة أطول من ذلك بكثير.
     فيصلح العطلُ في المستودع، ويفتح الطفل تبويبه القديم فيرى العطل
     نفسه، فيقول الأب «ما ضبط» — وأنا أحسب أنّ الإصلاح أخفق فأشحن
     إصلاحًا لعطلٍ لم يعد موجودًا. وهذا ما ضيّع علينا بلاغين.

     فصار لكلّ نسخةٍ وسمٌ يُحفظ مع كلّ إخفاقٍ في الجدول: فإذا جاء
     بلاغٌ نظرتُ إلى الوسم، فإن كان قديمًا فالمسألة تخزينٌ لا عطل —
     يُغلق التبويب ويُفتح من جديد. ووسمُ الملفّ هذا هو نفسه المكتوب
     في وسم <script> في الصفحات (mic-help.js?v=…)، فأيّ اختلافٍ
     بينهما يوقفه المدقّق قبل الشحن. */
  var BUILD = "20260906-2";

  function inAppBrowser(){
    var ua = navigator.userAgent || "";
    if(/FBAN|FBAV|Instagram|Line|Twitter|WhatsApp|Snapchat|MicroMessenger|OKApp/i.test(ua)) return true;
    /* على iOS كلّ متصفّحٍ حقيقيّ يذكر Safari في هويّته،
       ومتصفّح التطبيقات (WKWebView) لا يذكرها */
    var ios = /iP(hone|od|ad)/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1);
    return ios && !/Safari/.test(ua) && !/CriOS|FxiOS|EdgiOS/.test(ua);
  }

  /* tail: جملةٌ تخصّ الصفحة تُذيَّل بها الرسالة (ماذا يفعل الطفل الآن) */
  function diagnose(cb, tail){
    tail = tail || "";
    if(inAppBrowser()){
      cb('❌ المايكروفون لا يعمل داخل متصفّح التطبيقات. اضغط <b>«···»</b> ثمّ '+
         '<b>«فتح في Safari»</b> وأعد المحاولة.' + tail); return;
    }
    if(!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia){
      cb('❌ متصفّحك لا يدعم تسجيل الصوت. جرّب <b>Safari</b> محدَّثًا.' + tail); return;
    }
    if(!g.isSecureContext && location.protocol !== "https:" && location.hostname !== "localhost"){
      cb('❌ التسجيل يحتاج اتّصالًا آمنًا (https).' + tail); return;
    }
    navigator.mediaDevices.getUserMedia({ audio:true }).then(function(st){
      try{ st.getTracks().forEach(function(t){ t.stop(); }); }catch(e){}
      /* المايك مسموحٌ وشغّال — فالعلّة في الشبكة أو في خدمة النطق */
      cb('❌ المايكروفون شغّال، لكن خدمة تقييم النطق ما استجابت. '+
         'تأكّد من الإنترنت وأعد المحاولة.' + tail);
    }).catch(function(e){
      /* ═══ السببُ يُفرَّق بالإجراءِ لا بالاسم — ٧ ديسمبرَ ٢٠٢٦ ═══════
         بلاغ الأب: حسنٌ أجاب أسئلةَ القطعةِ ولم تُسجَّل قراءتُه. وصفُّه
         قال: level-error · NotFoundError · Edge — أي أنّ الحاسبَ لم يجد
         جهازَ إدخالٍ أصلًا. وكان يُقال له حينئذٍ «ما لقيت مايكروفونًا في
         الجهاز» ثمّ يُسكَت عنه: خبرٌ صادقٌ بلا إجراء، فيقف لا يدري.
         ولكلِّ سببٍ إجراؤه، والإجراءُ يختلف بالجهازِ لا بالسببِ وحدَه:
         تعليماتُ سفاري لا تنفع من هو على ويندوز — وثلاثةٌ وعشرون من
         إخفاقاتِ حسنٍ الأحدِ والثلاثين على Edge في الحاسب. */
      var n = (e && (e.name || e.message)) || "";
      var ua = navigator.userAgent || "";
      var win = /Windows/.test(ua);
      var ios = /iP(hone|od|ad)/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1);
      var sub = function(s){
        return '<div style="font-weight:400;font-size:.88rem;margin-top:6px;line-height:1.9">'+s+'</div>';
      };
      if(/NotAllowed|Permission|SecurityError/i.test(n)){
        cb('❌ المايكروفون <b>ممنوع</b> لهذا الموقع.' +
          (ios
            ? sub('في Safari: اضغط <b>«ﺃﺍ»</b> يسار شريط العنوان ← <b>إعدادات الموقع</b> ← '+
                  '<b>المايكروفون</b> ← <b>سماح</b>، ثمّ حدّث الصفحة.<br>'+
                  'وإن ما ظهر الخيار: <b>الإعدادات</b> ← <b>Safari</b> ← <b>المايكروفون</b> ← <b>سؤال</b> أو <b>سماح</b>.')
            : sub('اضغط <b>🔒 القفل</b> يسار شريط العنوان ← <b>الأذونات</b> (أو <b>إعدادات الموقع</b>) ← '+
                  '<b>المايكروفون</b> ← <b>سماح</b>، ثمّ حدّث الصفحة.' +
                  (win ? '<br>وإن بقي ممنوعًا: <b>إعدادات ويندوز</b> ← <b>الخصوصية والأمان</b> ← '+
                         '<b>المايكروفون</b> ← فعّل وصولَ التطبيقاتِ والمتصفّح.' : ''))) + tail);
      } else if(/NotFound|DevicesNotFound|Overconstrained/i.test(n)){
        /* ولا يُقال لمن هو على الجوّالِ «افتح الصفحةَ من الجوّال» */
        cb('❌ ما لقيت مايكروفونًا في هذا الجهاز.' +
          sub((ios
              ? 'تأكّد أنّ مايكَ الجهازِ غيرُ مغطًّى ولا مكتوم، وأنّ سمّاعةً لاسلكيّةً ليست ماسكتَه. '+
                'ثمّ اضغط <b>🎤 اختبر المايك</b>.'
              : '<b>أسرعُ حلٍّ:</b> افتح الصفحةَ من <b>الجوّال</b> واقرأ القطعةَ منه.' +
                (win ? '<br>أو وصّل سمّاعةً أو مايكًا، ثمّ: <b>الإعدادات</b> ← <b>النظام</b> ← '+
                       '<b>الصوت</b> ← <b>الإدخال</b> واختر الجهاز، ثمّ ارجع واضغط <b>🎤 اختبر المايك</b>.'
                     : '<br>أو وصّل مايكًا واخترْه من إعداداتِ الصوت، ثمّ اضغط <b>🎤 اختبر المايك</b>.')) +
              '<br>وأسئلتُك هنا محفوظةٌ على أيّة حال، ما ضاع منها شيء.') + tail);
      } else if(/NotReadable|TrackStart|AbortError/i.test(n)){
        cb('❌ المايكروفون <b>مشغولٌ ببرنامجٍ آخر</b> (مكالمة أو تسجيل أو اجتماع).' +
          sub('أغلِق البرنامجَ الذي يستعمله، ثمّ اضغط <b>🎤 اختبر المايك</b> قبل أن تقرأ.') + tail);
      } else {
        cb('❌ تعذّر فتح المايكروفون' + (n ? ' ('+n+')' : '') + '.' +
          sub('حدّث الصفحةَ وأعد المحاولة، وإن تكرّر فاقرأ القطعةَ من <b>الجوّال</b>.') + tail);
      }
    });
  }

  /* يضع الرسالة المشخَّصة مكان الرسالة العامّة.
     onFail يُنادى فورًا لا بعد التشخيص: الطفل محبوسٌ الآن، ولا ينتظر
     جوابَ المتصفّح ليُفتح له الطريق. reset يُعيد الزرّ إلى حاله. */
  function fail(statusEl, btn, opts){
    opts = opts || {};
    if(statusEl){
      statusEl.style.color="var(--bad)";
      statusEl.innerHTML="⏳ أتحقّق من سبب تعذّر المايكروفون...";
    }
    if(opts.onFail){ try{ opts.onFail(); }catch(e){} }
    diagnose(function(msg){
      if(statusEl){ statusEl.style.color="var(--bad)"; statusEl.innerHTML=msg; }
      if(opts.reset){ try{ opts.reset(); }catch(e){} }
      else if(btn){ btn.disabled=false; }
    }, opts.tail);
  }

  /* أداة النطق تُحمَّل من الشبكة. وكانت رسالة «جرّب بعد ثانية» تعود
     أبدًا إن لم تصل — فيضغط الطفل ويضغط ولا شيء يتغيّر. فننتظر مدّةً
     ثمّ نُقرّ بالعجز، ولا نتركه يضغط على بابٍ لن يُفتح. */
  function waitSDK(statusEl, btn, onReady, onGiveUp, waited){
    if(g.SpeechSDK){ onReady(); return; }
    waited = waited || 0;
    if(waited >= 6000){ onGiveUp(); return; }
    if(statusEl){ statusEl.style.color="var(--muted)"; statusEl.textContent="⏳ جارٍ تحميل أداة النطق..."; }
    if(btn){ btn.disabled = true; }
    setTimeout(function(){ waitSDK(statusEl, btn, onReady, onGiveUp, waited+500); }, 500);
  }

  /* ===== إذن المايكروفون قبل بدء التعرّف =====
     بلاغ الأب (٤ سبتمبر ٢٠٢٦) بصورة شاشة حسن على آيفون: نافذة سفاري
     «Would Like to Access the Microphone» ظاهرة، وخلفها زرّ التسجيل أحمر
     أي إنّ أزور بدأت تستمع فعلًا. فمهلة الصمت الأوّليّ (٨ ثوانٍ) تمشي
     والطفل مشغولٌ بقراءة النافذة والضغط على Allow — ثمّ يتكلّم وقد ضاع
     نصف وقته أو كلّه، فلا يُلتقط شيء ولا يُحفظ شيء.
     العلّة أنّ أحدًا لم يكن يطلب الإذن صراحةً: أزور تطلبه ضمنًا حين تبدأ،
     فيتسابق الطلب والعدّاد. فصرنا نطلبه أوّلًا ونبدأ بعده — فيأخذ الطفل
     نافذة الاستماع كاملةً. وإن رُفض الإذن ظهر السبب الحقيقيّ (diagnose)
     بدل «ما سمعتك» الغامضة.
     ═══ فتحُ المايك مرّةً واحدة — بلاغ الأب (٥ سبتمبر ٢٠٢٦) ═══
     «التسجيل عند أسامة متعطل». وهو تكرارٌ لبلاغ ٣١ أغسطس: «أسامة كلّ
     الأقسام تقبل معه إلّا قراءة القطعة». وقد أعدنا يومها بناء قراءة
     القطعة على دوراتٍ من recognizeOnceAsync فلم يُشفَ.

     والعلّة الحقيقية أعمق: كانت كلّ دورةٍ تفتح المايكروفون من جديد
     بـ AudioConfig.fromDefaultMicrophoneInput()، فقراءةُ قطعةٍ واحدة
     تفتح المايك وتغلقه عشر مرّاتٍ أو أكثر. وهذا أشدّ ما يكون هشاشةً
     على سفاري/آيفون. ولهذا كانت الكلمة المفردة تنجح معه (فتحٌ واحد)
     وتفشل القطعة (فتحٌ متكرّر) — وهو الفرق الذي وصفه بنفسه.

     ثمّ زدنا الطين بلّةً في ٢ سبتمبر: صارت ensure تفتح المايك لتأخذ
     الإذن ثمّ **تغلقه فورًا**، فتفتحه أزور بعدها من جديد. ففتحتان
     متعاقبتان قبل أن ينطق الطفل حرفًا، والأولى تستهلك إيماءة الضغط
     التي يشترطها سفاري للثانية.

     ═══ وقد نُقض هذا كلّه بالدليل (٦ سبتمبر ٢٠٢٦) ═══
     جرّبنا يومها إمساك المسار وتسليمه لأزور مرّةً واحدة، فانقلب الأمر
     إلى ما هو أسوأ: انقطعت المحادثة من دورها الثاني عند الأربعة جميعًا.
     وبيانات الجدول قاطعة — قبل ٥ سبتمبر ٣٠ جلسةً في ٦٤ دورًا بصفر
     إخفاق، وبعده كلّ جلسةٍ دورٌ واحدٌ بالضبط وعشرات الإخفاقات.
     والسبب أنّ المسار المستعمَل في سياقٍ صوتيٍّ أُغلق لا يعود يُعطي
     صوتًا في سياقٍ جديد على سفاري، والمكتبة تُغلق السياق بعد كلّ تعرّف.

     فرجعنا إلى مسارٍ جديدٍ لكلّ تعرّف (fromDefaultMicrophoneInput)، وهو
     ما كان يعمل أربعة أيّامٍ بلا إخفاق. والدوالّ أدناه (stream/release/
     releaseSoon) بقيت لأنّ الصفحات تستدعيها، ولم تعد تُمسك شيئًا.
     وتبقى فتحةُ الإذن في ensure ثمّ تُحرَّر فورًا — وهي حال ٢ سبتمبر
     التي عملت فيها المحادثة بصفر إخفاق. */
  function streamAlive(){
    var s = g.__micStream;
    if(!s || !s.active) return false;
    try{
      var ts = s.getAudioTracks ? s.getAudioTracks() : s.getTracks();
      for(var i=0;i<ts.length;i++){ if(ts[i].readyState === "live") return true; }
    }catch(e){}
    return false;
  }
  function stream(){ return streamAlive() ? g.__micStream : null; }
  function release(){
    if(_relTo){ clearTimeout(_relTo); _relTo = null; }
    var s = g.__micStream; g.__micStream = null;
    if(!s) return;
    try{ s.getTracks().forEach(function(t){ t.stop(); }); }catch(e){}
  }
  var _relTo = null;
  /* تحريرٌ مؤجَّل: نقرتان متتابعتان على كلمتين تُعيدان استعمال المسار
     نفسه بلا فتحٍ جديد، ثمّ يُغلق من تلقائه إن سكت الطفل. */
  function releaseSoon(ms){
    if(_relTo) clearTimeout(_relTo);
    _relTo = setTimeout(function(){ _relTo = null; if(!g.__paBusy) release(); }, ms || 20000);
  }
  function keep(){ if(_relTo){ clearTimeout(_relTo); _relTo = null; } }

  /* إعدادُ الصوت لأزور: مسارُنا الحيّ إن وُجد، وإلّا المايك الافتراضيّ
     (وهو ما كان يُستعمل دائمًا قبل هذا الإصلاح) حتى لا ينكسر شيء. */
  /* ═══ لكلّ تعرّفٍ مسارُ مايكٍ جديد — لا مسارٌ مُعادُ استعماله ═══
     بلاغ الأب (٦ سبتمبر ٢٠٢٦): «المحادثات ما تضبط معهم». والبيانات
     دلّت على اليوم بعينه:

       ٠١–٠٤ سبتمبر: ٣٠ جلسةً · ٦٤ دورًا · صفر إخفاق
       ٠٥ سبتمبر:     ٦ جلسات · ٦ أدوار  · ٧ إخفاقات
       ٠٦ سبتمبر:     جلسة    · دورٌ واحد · ١١ إخفاقًا

     والعمود الحاسم «الأدوار»: قبل الخامس كانت الأدوار أكثر من الجلسات
     (حوارٌ متّصل)، ومنذ الخامس صارت كلّ جلسةٍ دورًا واحدًا بالضبط —
     أي أنّ الدور الأوّل ينجح والثاني يموت بلا ردٍّ حتى تنقضي المهلة.
     وذلك يوم شحنتُ «فتح المايك مرّةً واحدة» وتسليمَ مسارٍ مُمسَك.

     والسبب معروفٌ في سفاري: المسار (MediaStream) إذا استُعمل في
     MediaStreamAudioSourceNode ثمّ أُغلق سياقُه الصوتيّ، لم يعد يُعطي
     صوتًا في سياقٍ جديد — فيسمع أزور صمتًا فلا يردّ. والمكتبة تُغلق
     السياق بعد كلّ تعرّف، فيصحّ الدور الأوّل ويصمت ما بعده.

     فرجعنا إلى ما كان يعمل أربعة أيّامٍ بصفر إخفاق: مسارٌ جديد لكلّ
     تعرّفٍ عبر fromDefaultMicrophoneInput. وإمساكُ المسار لا يُوفّر
     شيئًا يُذكر مقابل أن يقطع الحوار من دوره الثاني. */
  function audioConfig(SDK){
    return SDK.AudioConfig.fromDefaultMicrophoneInput();
  }

  /* ═══ قياسُ ما يصل من المايكِ فعلًا ══════════════════════════════
     بلاغ الأب (٢٧ أكتوبر ٢٠٢٦): «حسن الصوت ما يلقط — قراءة القطعة».
     وسجلُّه قاطع: آخرُ قراءةٍ ناجحةٍ ٢٣ أكتوبر، ثمّ انتقل إلى حاسبٍ
     بمتصفّحِ Edge فصارت خمسُ محاولاتٍ في ثلاثةِ أيّامٍ كلُّها
     «session-no-audio»: الجلسةُ تُفتح في سبعِ مئةِ جزءٍ من الثانية،
     ثمّ لا يصل صوتٌ قطّ — لا speechStartDetected ولا نتيجةٌ جزئيّة،
     وheard=false في كلِّ دورة. ولو كان الإذنُ ممنوعًا لجاء خطأٌ آخر
     (no-session)، فالإذنُ مُعطًى والمسارُ صامت: جهازُ الإدخالِ
     الافتراضيُّ في ويندوز ليس المايكَ الذي يتكلّم فيه، أو هو مكتوم.

     وأسوأُ ما في ذلك أنّه كان يقرأ ثلاثَ عشرةَ ثانيةً إلى إحدى
     وستّين، ثمّ يُقال له «ما التقطتُ صوتك» — بعد أن ضاعت قراءتُه.

     فههنا قياسٌ مباشر: نفتح مسارًا قصيرًا ونقيس طاقةَ الصوت (RMS).
     وهو منفصلٌ تمامًا عن مسارِ أزور (لا نُمسك مسارًا ولا نُسلّمه،
     وتلك تجربةُ ٦ سبتمبر التي قطعت الحوارَ من دورِه الثاني) — ولذلك
     يُغلَق كلُّ شيءٍ عند الانتهاء: المسارُ والسياقُ الصوتيّ معًا. */
  var LVL_DEAD = 0.004;   /* دونه صمتٌ رقميٌّ — لا تَبلغه حتّى ضجّةُ الغرفة */
  var LVL_WEAK = 0.020;   /* دونه صوتٌ ضعيفٌ جدًّا لمن يقرأ جهرًا */
  function level(ms, onTick, onDone){
    var out = { peak:0, n:0, err:null }, done = false;
    function end(){ if(done) return; done = true;
      if(tm){ clearTimeout(tm); tm = null; }
      try{ if(st) st.getTracks().forEach(function(t){ t.stop(); }); }catch(e){}
      try{ if(ctx && ctx.close) ctx.close(); }catch(e){}
      try{ onDone(out); }catch(e){}
    }
    var ctx = null, st = null, tm = null, t0 = Date.now();
    var AC = g.AudioContext || g.webkitAudioContext;
    if(!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia || !AC){
      out.err = "unsupported"; end(); return end; }
    /* تُطفأ المعالجاتُ الثلاث: كبحُ الضجيجِ قد يُصفّر ضجّةَ الغرفةِ
       فيبدو المايكُ السليمُ ميّتًا، وهو عكسُ ما نقيس. */
    navigator.mediaDevices.getUserMedia({ audio:{ echoCancellation:false,
        noiseSuppression:false, autoGainControl:false } })
    .then(function(s){
      if(done){ try{ s.getTracks().forEach(function(t){ t.stop(); }); }catch(e){} return; }
      st = s;
      try{
        ctx = new AC();
        var src = ctx.createMediaStreamSource(s), an = ctx.createAnalyser();
        an.fftSize = 1024; src.connect(an);
        var buf = new Uint8Array(an.fftSize);
        (function tick(){
          if(done) return;
          an.getByteTimeDomainData(buf);
          var sum = 0;
          for(var i = 0; i < buf.length; i++){ var d = (buf[i] - 128) / 128; sum += d * d; }
          var rms = Math.sqrt(sum / buf.length);
          out.n++; if(rms > out.peak) out.peak = rms;
          if(onTick){ try{ onTick(rms, out.peak); }catch(e){} }
          if(ms && Date.now() - t0 >= ms){ end(); return; }
          tm = setTimeout(tick, 100);
        })();
      }catch(e){ out.err = String(e && (e.name || e.message) || e); end(); }
    })
    .catch(function(e){ out.err = String(e && (e.name || e.message) || e); end(); });
    return end;
  }

  /* ما يُقال له حين لا يصل صوت — وهو الحالُ الذي لا تنفع فيه «اقرأ
     أعلى»: رفعُ الصوتِ على مايكٍ لا يُقرأ منه لا يُغيّر شيئًا. */
  function deadMicMsg(){
    var ua = navigator.userAgent || "";
    var win = /Windows/.test(ua);
    return '🔇 <b>المايك ما يوصل منه صوت.</b> الجلسة فُتحت وما جاها ولا صوت — '+
      'يعني المشكلة في اختيار المايك بالجهاز مو في قراءتك.' +
      (win ? '<div style="font-weight:400;font-size:.88rem;margin-top:6px;line-height:1.9">'+
        '١) اضغط على <b>🔒 قفل العنوان</b> فوق ← <b>الأذونات</b> ← <b>المايكروفون</b>: '+
        'اختر المايك الصحيح (مو «Stereo Mix»).<br>'+
        '٢) ويندوز: <b>الإعدادات</b> ← <b>النظام</b> ← <b>الصوت</b> ← <b>الإدخال</b> — '+
        'كلّم وشوف الشريط يتحرّك، واختر الجهاز اللي يتحرّك شريطه.<br>'+
        '٣) <b>الخصوصية والأمان</b> ← <b>المايكروفون</b> ← فعّل الوصول للتطبيقات والمتصفّح.<br>'+
        '٤) لو عندك سمّاعة برأس: تأكّد مو مكتومة من زرّها.</div>'
      : '<div style="font-weight:400;font-size:.88rem;margin-top:6px;line-height:1.9">'+
        'افتح إعدادات الصوت في جهازك واختر مايكًا يتحرّك شريطه وأنت تتكلّم، '+
        'وتأكّد أنّه مو مكتوم.</div>');
  }

  /* صوتٌ يصل لكنّه أخفُّ من أن تُقيّمه أزور. وهذا ضدُّ deadMicMsg تمامًا:
     هناك المايكُ لا يُقرأ منه فرفعُ الصوتِ عبث، وهنا هو الدواءُ عينُه.
     وُضع لعلّةِ حسنٍ في أكتوبر: ستّةُ أيّامٍ من «ما وصلني صوت» وسببُها
     مايكٌ واطٍ لا ميّت، ولم تنكشف إلّا حين ضغط زرَّ الاختبار. فالصفحةُ
     تقولها له الآن من نفسِها وهو يقرأ، لا بعد أن تضيع المحاولة. */
  function weakMicMsg(){
    return '🔉 <b>صوتك واطي</b> — قرّب الجهاز من فمك وارفع صوتك شوي، '+
           'عشان خدمة التقييم تقدر تسمعك. كمّل قراءتك ولا توقف.';
  }

  function ensure(statusEl, onReady, onDenied){
    /* الإذنُ يُطلب مرّةً واحدة في عمر الصفحة، ثمّ نمضي فورًا. وهذا ليس
       تحسينًا للسرعة: طلبُ getUserMedia قبل كلّ دورٍ يفتح مسارًا ثمّ
       يغلقه في اللحظة التي تفتح فيها أزور مسارها — وهي المزاحمة نفسها
       التي وصفناها. فتحةٌ واحدةٌ للإذن، وما بعدها لأزور وحدها. */
    if(g.__micGranted){ onReady(); return; }
    if(!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia){ onReady(); return; }
    if(statusEl){ statusEl.style.color="var(--muted)";
      statusEl.innerHTML="🎤 اضغط <b>Allow</b> للسماح بالمايكروفون، وبعدها أستمع لك."; }
    /* نافذة الإذن نافذةُ نظامٍ فوق الصفحة، وصفحات الاختبار تعدّ الغياب خروجًا.
       فنُمدّد مهلة السماح قبل الطلب وبعده لئلّا يُحسب على الطفل خروجٌ لم
       يفعله لمجرّد أنّه سمح للمايكروفون — بلاغ ٤ سبتمبر ٢٠٢٦. */
    g.__micGrace = Date.now() + 30000;
    navigator.mediaDevices.getUserMedia({ audio:true }).then(function(st){
      /* نُحرّر مسار الإذن فورًا: أزور تفتح مسارها لكلّ تعرّف، وإمساكُ
         مسارنا لا يُفيدها ويُبقي مؤشّر التسجيل مضاءً بلا سبب. */
      try{ st.getTracks().forEach(function(t){ t.stop(); }); }catch(e){}
      g.__micGranted = true;
      g.__micGrace = Date.now() + 15000;
      onReady();
    }).catch(function(){ g.__micGrace = Date.now() + 15000; onDenied(); });
  }

  /* ═══ لماذا أخفق التسجيل — كما تقوله أزور نفسها ═══
     بلاغ الأب (٥ سبتمبر ٢٠٢٦): «الكلمات مضبوطة، لكن قراءة القطعة
     والمحادثة ما ضبطت». وهذا ثالث بلاغٍ في المسألة نفسها، وقد خمّنتُ
     مرّتين قبله فأخطأت: مرّةً في نوع التعرّف ومرّةً في عدد فتحات المايك.

     وسببُ الخطأ أنّي لم أكن أملك خبرًا واحدًا عمّا جرى على أجهزتهم:
     الموقع كلّه لم يكن فيه سطرٌ يقرأ سبب الإلغاء. فكلّ إخفاقٍ — سواءٌ
     أكان انقطاع شبكةٍ أم رفض مصادقةٍ أم نفاد الحصّة أم مايكًا مشغولًا —
     كان يُعرض على الطفل جملةً واحدة: «ما وضح الصوت، اقرأ أعلى». فيرفع
     صوته ولا ينفع، ولا يبقى منه أثرٌ نعرف به ما جرى.

     فصرنا نسأل أزور: NoMatch أم Canceled؟ وإن أُلغي فبأيّ رمز
     (AuthenticationFailure، ConnectionFailure، Forbidden، TooManyRequests،
     ServiceTimeout...) وبأيّ تفصيل. ونضمّ إليه وصف الجهاز والمتصفّح،
     فيُحفظ صفًّا نقرؤه بدل أن نخمّن مرّةً رابعة. */
  /* ex: الاستثناء الذي وقع أثناء قراءة نتيجة التقييم (إن وقع).
     أضيف بعد أن جاءت صفوف أسامة بسببٍ فارغ (٥ سبتمبر ٢٠٢٦): أزور تُرجع
     «RecognizedSpeech» ومع ذلك لا نحصل على كلمات — فالسبب ليس صمتًا ولا
     إلغاءً، بل شيءٌ في نتيجة التقييم نفسها. فنُسجّل حالة النتيجة كما
     تُسمّيها أزور، وطول النصّ الذي فهمته، وهل في جوابها حقلُ تقييم نطقٍ
     أصلًا، ونصّ الاستثناء إن وقع — فبهذه الأربعة يُعرف الموضع بلا تخمين. */
  function why(SDK, result, err, ex){
    var o = { reason:null, code:null, detail:null, res:null, txt:null, pa:null };
    try{
      var RR = SDK && SDK.ResultReason;
      if(result){
        /* اسم الحالة لا رقمها: enum تُولّد المفتاحين، فنأخذ غير الرقميّ */
        if(RR){ for(var k in RR){ if(!/^\d+$/.test(k) && RR[k] === result.reason){ o.res = k; break; } } }
        if(o.res == null && result.reason != null) o.res = "#"+result.reason;
        if(typeof result.text === "string") o.txt = result.text.length;
        if(typeof result.json === "string") o.pa = /PronunciationAssessment/.test(result.json);
      }
      if(ex){ o.detail = "تقييم: "+String((ex && (ex.message || ex)) || "").slice(0, 200); }
      if(result && RR){
        if(result.reason === RR.NoMatch){
          o.reason = "nomatch";
          try{ var nd = SDK.NoMatchDetails.fromResult(result); o.code = String(nd.reason); }catch(e){}
          return o;
        }
        if(result.reason === RR.Canceled){
          o.reason = "canceled";
          try{
            var c = SDK.CancellationDetails.fromResult(result);
            /* اسم الرمز أنفع من رقمه: Forbidden أوضح من 8 */
            var names = SDK.CancellationErrorCode || {};
            var ec = c.ErrorCode != null ? c.ErrorCode : c.errorCode;
            o.code = (typeof ec === "number" && names[ec]) ? String(names[ec]) : (ec != null ? String(ec) : null);
            o.detail = String(c.errorDetails || "").slice(0, 300);
          }catch(e){}
          return o;
        }
      }
    }catch(e){}
    if(err){ o.reason = "error"; o.detail = String((err && (err.message || err)) || "").slice(0, 300); return o; }
    /* سمعت أزور كلامًا ولم نحصل على تقييم: حالةٌ ثالثة لا صمتٌ ولا إلغاء،
       وكانت تُحفظ سببًا فارغًا فلا تدلّ على شيء. */
    if(o.reason == null && o.res) o.reason = "noassess";
    return o;
  }

  /* وصفُ الجهاز — مختصرٌ بلا ما يُعرّف بشخصٍ، إنّما ما يُفسّر عطلًا */
  function env(){
    var ua = navigator.userAgent || "";
    var ios = /iP(hone|od|ad)/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1);
    var m = /OS (\d+)[_.](\d+)/.exec(ua);
    var br = /CriOS/.test(ua) ? "chrome-ios" : /FxiOS/.test(ua) ? "firefox-ios" :
             /EdgiOS/.test(ua) ? "edge-ios" : ios ? "safari" :
             /Edg\//.test(ua) ? "edge" : /Chrome/.test(ua) ? "chrome" :
             /Firefox/.test(ua) ? "firefox" : /Safari/.test(ua) ? "safari" : "other";
    return { ios:ios, osv:(m ? m[1]+"."+m[2] : null), br:br,
             inApp:inAppBrowser(), online:(navigator.onLine !== false) };
  }

  /* مغادرة الصفحة تُغلق المايك — لا يُترك مفتوحًا بعد انتهاء الدرس */
  try{
    g.addEventListener("pagehide", release);
    g.addEventListener("beforeunload", release);
  }catch(e){}

  g.MIC = {
    level: level, deadMicMsg: deadMicMsg, weakMicMsg: weakMicMsg, LVL_DEAD: LVL_DEAD, LVL_WEAK: LVL_WEAK, inAppBrowser:inAppBrowser, diagnose:diagnose, fail:fail, waitSDK:waitSDK,
            ensure:ensure, stream:stream, release:release, releaseSoon:releaseSoon,
            keep:keep, audioConfig:audioConfig, why:why, env:env, build:BUILD };
})(window);
