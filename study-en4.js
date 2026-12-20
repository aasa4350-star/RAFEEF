/* ═══ احفظ · ثبّت · جمل — داخل كلِّ وحدةٍ في english.html ═══════════════
   طلبُ الأب (٨ أكتوبر ٢٠٢٦): «في كلّ درس حطّ حفظ كلماته وجمله، وحطّ
   تثبيت، وتمارين على الجمل وترتيب الكلمات».

   المادّةُ من book-en4.js (منقولةٌ من صفحاتِ الكتاب)، لا من بنكِ الأسئلة،
   فما يحفظه الطفلُ هو ما في كتابه.

   - احفظ: قائمةُ الكلمات والجمل بأقسامِ الكتاب، مع 🔊، و«غطِّ المعنى».
   - ثبّت: سؤالُ معنى (اختيار) على صناديقِ التكرار المتباعد: ما يُصيبه
     يرجع بعد ١ ثمّ ٣ ثمّ ٧ ثمّ ١٤ يومًا، وما يُخطئه يرجع في الجولةِ نفسِها
     ثمّ من الغد. الحالةُ في localStorage لكلِّ طفلٍ على حدة.
   - جمل: ترتيبُ الكلمات وإكمالُ الفراغ من جملِ الوحدة.
   النتائجُ تُحفظ في التقرير كغيرها (saveScore). */
(function(){
  var DAY = 864e5, GAPS = [0, 1, 3, 7, 14, 30];   /* أيّامُ كلِّ صندوق */

  function esc(s){ return String(s).replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;"); }
  function shuf(a){ for(var i=a.length-1;i>0;i--){ var j=Math.floor(Math.random()*(i+1)); var t=a[i]; a[i]=a[j]; a[j]=t; } return a; }
  function words(s){ return String(s).trim().split(/\s+/).filter(Boolean); }
  /* ‏كانت العتبةُ ثلاثَ كلماتٍ، فكانت «What's wrong?» و«Don't laugh.»
     و«You're welcome.» تسقط من الجملِ إلى قائمةِ المفردات: تُعرَض بزرِّ
     🔊 ولا تدخل تمرينَ الترتيب. وهي أقصرُ ما عندهم وأحوجُ ما يُدرَّب.
     فصارت كلمتين.

     والقالبُ («How often…?» و«Can you / he / she …?») ليس جملةً فيبقى
     في المفردات؛ وكان يسقط من القائمتَين معًا فلا يُرى أصلًا. أمّا سطرُ
     السؤالِ وجوابِه المفصولُ بـ« — » فجملتان وإن حمل شَرطةً مائلةً في
     شِقِّه الثاني، فلا يُردُّ بعلامتِها وإلّا نزل كاملًا بين المفردات. */
  function isSentence(e){
    if(!/[.?!]$/.test(e) || words(e).length < 2) return false;
    return / — /.test(e) || !/[\/…→]/.test(e);
  }
  /* ═══ النطقُ يعمل في أيّ صفحةٍ تُركَّب فيها الوحدة ═══════════════════
     صفحةُ سعودٍ فيها azureSpeak وspeakEN، وصفحةُ حسنٍ ليس فيها واحدٌ
     منهما — فلو بقي النداءُ عليهما وحدَهما لظهر زرُّ 🔊 ولم يَنطق، وهو
     عطبٌ صامت: الزرُّ موجودٌ ويُضغط ولا يُسمَع شيء. فإن غابا نطقنا
     بمحرّكِ المتصفّح مباشرةً، وإن حضرا قُدِّما لأنّ صوتَهما أحسن. */
  function say(t){
    var txt = String(t).replace(/[«»…]/g, "");
    try{
      if(window.azureSpeak) return window.azureSpeak(txt);
      if(window.speakEN)    return window.speakEN(txt);
      speechSynthesis.cancel();
      try{ speechSynthesis.resume(); }catch(e){}   /* iOS قد يُعلّق المحرّك */
      var u = new SpeechSynthesisUtterance(txt); u.lang = "en-US"; u.rate = 0.9;
      var cands = speechSynthesis.getVoices().filter(function(x){ return /^en/i.test(x.lang); });
      var good  = cands.filter(function(x){ return /(natural|neural|enhanced|premium|samantha|daniel|karen|serena|aria|guy|jenny)/i.test(x.name); });
      var v = good[0] || cands[0]; if(v) u.voice = v;
      speechSynthesis.speak(u);
    }catch(e){}
  }
  try{ speechSynthesis.getVoices(); }catch(e){}

  /* عناصرُ الحفظ: الكلماتُ والعبارات (لا الجمل ولا سطورُ القواعد) */
  function vocab(unit){
    var seen = {}, out = [];
    unit.sections.forEach(function(s){
      s.items.forEach(function(it){
        var e = it[0], a = it[1];
        if(isSentence(e) || /^قاعدة/.test(a) || /[؀-ۿ]/.test(e)) return;
        a = a.replace(/^(منتظم|شاذ):\s*/, "");
        if(seen[e]) return; seen[e] = 1; out.push([e, a]);
      });
    });
    return out;
  }
  /* الجمل: تُقسَم السؤالُ والجوابُ عند « — » فكلٌّ منهما جملة */
  function sentences(unit){
    var seen = {}, out = [];
    unit.sections.forEach(function(s){
      s.items.forEach(function(it){
        if(!isSentence(it[0]) && !/ — /.test(it[0])) return;
        it[0].split(/ — /).forEach(function(p, k, all){
          p = p.trim();
          if(!isSentence(p) || /[\/…→]/.test(p) || words(p).length > 10 || seen[p]) return;
          seen[p] = 1; out.push([p, all.length > 1 ? it[1] : it[1]]);
        });
      });
    });
    return out;
  }

  /* ── حالةُ التثبيت: مفتاحٌ لكلِّ طفلٍ ووحدة ── */
  /* ═══ الوحدةُ تخدم أيَّ كتاب ═══════════════════════════════════════
     كانت مربوطةً بـBOOK_EN4 وبـ«سعود» نصًّا، وقد طلب الأب (٨ أكتوبر
     ٢٠٢٦) أن تُعادَ لحسنٍ من كتابِه. فصارت تقرأ الكتابَ من
     window.STUDY_BOOK إن وُضِع، وإلّا فالرابعُ كما كان — فلا تتغيّر
     صفحةُ سعودٍ بحرف. ومفتاحُ التخزينِ يحمل وسمَ الكتابِ مع اسمِ
     الابن، فلا يلتقي «u1» من كتابٍ بـ«u1» من آخر. */
  function BK(){ return window.STUDY_BOOK || window.BOOK_EN4 || null; }
/* ═══ الجولةُ الناقصةُ تُحفَظ أيضًا ═══════════════════════════════
   بلاغُ الأب (٢ نوفمبر ٢٠٢٦): «حسن يقول إنّه حلَّ التثبيتَ والجملَ
   وما طلع لي في التقرير». وكان محقًّا: الحفظُ كان في finish() وحدَها،
   فمن بدأ الجولةَ ولم يُتمَّها لا يُسجَّل له شيءٌ البتّة — لا سطرَ
   ولا أثر.

   وهي العلّةُ نفسُها التي شكا منها من قبلُ في دروسٍ أخرى («حلّ ٣
   دروس وما طلع إلا درسان»)، وعولجت هناك بالحفظِ الجزئيِّ ونُسيت
   هنا. وبقيّةُ الموقعِ تحفظ الجزئيَّ: القراءةُ والإملاءُ والكلماتُ
   ودروسُ الرياضيات.

   ويُحفَظ بمعرّفِ الجولةِ نفسِه (pid) فلا يصير صفَّين: التقريرُ
   يأخذ أوفى صفٍّ لكلِّ pid. */
function partSaver(label, pid){
  var savedN = 0;
  function put(done, total, meta){
    if(!(done >= 1) || done <= savedN || done >= total) return;
    savedN = done;
    try{ if(window.saveScore) saveScore(label, (meta && meta.__right) || 0, done, pid, meta); }catch(e){}
  }
  put.seal = function(n){ savedN = n; };       /* بعد التمامِ لا جزئيَّ بعده */
  put.wire = function(fn){
    document.addEventListener("visibilitychange", function(){ if(document.hidden) fn(); });
    window.addEventListener("pagehide", fn);
  };
  return put;
}

  function TAG(){ return window.STUDY_TAG || "en4"; }
  function memKey(id){ return "memo_" + TAG() + "_" + (window.who || "saud") + "_" + id; }
  function memLoad(id){ try{ return JSON.parse(localStorage.getItem(memKey(id))) || {}; }catch(e){ return {}; } }
  function memSave(id, m){ try{ localStorage.setItem(memKey(id), JSON.stringify(m)); }catch(e){} }

  var CSS = ''+
  '.st-bar{display:flex;gap:6px;flex-wrap:wrap;margin:0 0 14px}'+
  '.st-bar button{flex:1;min-width:76px;border:1.5px solid var(--line);background:var(--card);color:var(--ink);padding:10px 4px;border-radius:12px;font-weight:800;font-size:.9rem;cursor:pointer;font-family:inherit}'+
  '.st-bar button.on{background:var(--good);border-color:var(--good);color:#fff}'+
  '.st-sec{background:var(--card);border:1px solid var(--line);border-radius:14px;margin-bottom:12px;box-shadow:var(--shadow);overflow:hidden}'+
  '.st-sec h4{margin:0;padding:10px 14px;background:var(--bg);font-size:.95rem;color:var(--accent)}'+
  '.st-tools a.st-pdf{display:inline-block;text-decoration:none;border:1.5px solid var(--line);background:var(--card);color:var(--ink);padding:9px 12px;border-radius:12px;font-weight:800;font-size:.86rem;margin-inline-start:6px}'+
  '.st-row{display:flex;align-items:center;gap:8px;padding:8px 12px;border-top:1px solid var(--line)}'+
  '.st-row .e{flex:1;direction:ltr;text-align:left;font-weight:800;unicode-bidi:isolate}'+
  '.st-row .a{flex:1;color:var(--muted);font-size:.95rem}'+
  '.st-row .a.hid{color:transparent;background:var(--bg);border-radius:8px;cursor:pointer;user-select:none}'+
  '.st-row .a.hid::after{content:"اضغط للمعنى";color:var(--muted);font-size:.8rem}'+
  '.st-sp{border:0;background:var(--accent);color:#fff;border-radius:9px;padding:5px 9px;cursor:pointer;font-size:.9rem}'+
  '.st-tools{display:flex;gap:8px;flex-wrap:wrap;margin-bottom:12px}'+
  '.st-tools button{border:1.5px solid var(--accent);background:transparent;color:var(--accent);padding:8px 12px;border-radius:11px;font-weight:800;cursor:pointer;font-family:inherit}'+
  '.st-tools button.on{background:var(--accent);color:#fff}'+
  '.st-card{background:var(--card);border:1px solid var(--line);border-radius:16px;padding:16px;box-shadow:var(--shadow);margin-bottom:12px}'+
  '.st-big{font-size:1.45rem;font-weight:800;text-align:center;margin:6px 0 12px}'+
  '.st-big.en{direction:ltr}'+
  '.st-opts{display:grid;gap:8px}'+
  '.st-opts button{border:1.5px solid var(--line);background:transparent;color:var(--ink);padding:12px;border-radius:12px;font-size:1.02rem;cursor:pointer;font-family:inherit}'+
  '.st-opts button.en{direction:ltr}'+
  '.st-opts button.ok{background:var(--good-bg);border-color:var(--good);color:var(--good);font-weight:800}'+
  '.st-opts button.no{background:var(--bad-bg);border-color:var(--bad);color:var(--bad)}'+
  '.st-prog{font-size:.85rem;color:var(--muted);text-align:center;margin-bottom:8px}'+
  '.st-meter{height:8px;background:var(--bg);border-radius:6px;overflow:hidden;margin:6px 0 2px}'+
  '.st-meter i{display:block;height:100%;background:var(--good)}'+
  '.st-chips{display:flex;flex-wrap:wrap;gap:8px;direction:ltr;justify-content:center;min-height:48px;padding:8px;border-radius:12px}'+
  '.st-chips.built{background:var(--bg);border:1.5px dashed var(--line)}'+
  '.st-chips button{border:1.5px solid var(--accent);background:var(--card);color:var(--ink);padding:8px 12px;border-radius:10px;font-size:1.05rem;font-weight:700;cursor:pointer;font-family:inherit}'+
  '.st-fb{text-align:center;font-weight:800;margin-top:10px;min-height:1.6em}'+
  '.st-act{display:flex;gap:8px;margin-top:12px}'+
  '.st-act button{flex:1;border:0;background:var(--accent);color:#fff;padding:11px;border-radius:12px;font-weight:800;cursor:pointer;font-family:inherit}'+
  '.st-act button.ghost{background:transparent;border:1.5px solid var(--accent);color:var(--accent)}'+
  '.st-hint{color:var(--muted);text-align:center;font-size:.95rem}'+
  '.st-pair{display:grid;grid-template-columns:1fr 1fr;gap:10px;margin:10px 0 2px}'+
  '.st-col{display:grid;gap:8px;align-content:start}'+
  '.st-pair button{border:1.5px solid var(--line);background:var(--card);color:var(--ink);padding:11px 8px;border-radius:12px;font-weight:700;font-size:.98rem;cursor:pointer;font-family:inherit;min-height:46px}'+
  '.st-pair button.en{direction:ltr;unicode-bidi:isolate}'+
  '.st-pair button.sel{border-color:var(--accent);background:var(--accent);color:#fff}'+
  '.st-pair button.ok{background:var(--good-bg);border-color:var(--good);color:var(--good);font-weight:800}';

  function injectCss(){
    if(document.getElementById("st-css")) return;
    var s = document.createElement("style"); s.id = "st-css"; s.textContent = CSS; document.head.appendChild(s);
  }

  /* ════════ 📖 احفظ ════════ */
  function learn(box, id, unit){
    var hide = false;
    function draw(){
      var h = '<div class="intro"><b>📖 احفظ:</b> كلماتُ الوحدة وجملُها من كتابك. اسمع كلَّ كلمةٍ 🔊 وردِّدها، ثمّ غطِّ المعنى واختبر نفسك.</div>'+
        '<div class="st-tools"><button data-hide class="'+(hide?'on':'')+'">'+(hide?'👀 أظهر المعاني':'🙈 غطِّ المعنى')+'</button>'+
        /* ═══ نسخةٌ للطباعة ═══════════════════════════════════════════
           طلبُ الأب (٩ أكتوبر ٢٠٢٦): «ملف PDF للكلمات والجمل ومعناها —
           ملف لكلّ وحدة وملف شامل للفصل». وهي مولَّدةٌ من هذا الملفِّ
           نفسِه بـtools/gen-book-pdf.js، فلا تتخالف الورقةُ والشاشة.
           واسمُ الملفِّ لاتينيٌّ عمدًا: الاسمُ العربيُّ في الرابطِ يحتاج
           ترميزًا يختلف بين المتصفّحات. */
        '<a class="st-pdf" href="pdf/'+TAG()+'-'+id+'.pdf" target="_blank" rel="noopener">⬇️ PDF الوحدة</a>'+
        '<a class="st-pdf" href="pdf/'+TAG()+'-term1.pdf" target="_blank" rel="noopener">⬇️ PDF الفصل كامل</a>'+
        '</div>';
      unit.sections.forEach(function(s){
        h += '<div class="st-sec"><h4>'+esc(s.t)+'</h4>';
        s.items.forEach(function(it){
          var rtl = /[؀-ۿ]/.test(it[0]);
          h += '<div class="st-row">'+
            (rtl ? '' : '<button class="st-sp" data-say="'+esc(it[0])+'">🔊</button>')+
            '<span class="e"'+(rtl?' style="direction:rtl;text-align:right"':'')+'>'+esc(it[0])+'</span>'+
            '<span class="a'+(hide?' hid':'')+'">'+esc(it[1])+'</span></div>';
        });
        h += '</div>';
      });
      box.innerHTML = h;
      box.querySelector("[data-hide]").onclick = function(){ hide = !hide; draw(); };
      box.querySelectorAll("[data-say]").forEach(function(b){ b.onclick = function(){ say(b.dataset.say); }; });
      box.querySelectorAll(".a.hid").forEach(function(a){ a.onclick = function(){ a.classList.remove("hid"); }; });
    }
    draw();
  }

  /* ════════ 🔁 ثبّت ════════ */
  function memo(box, id, unit){
    var V = vocab(unit);
    function stats(){
      var m = memLoad(id), now = Date.now(), learned = 0, due = 0;
      V.forEach(function(v){ var s = m[v[0]]; if(s && s.b >= 3) learned++; if(!s || s.due <= now) due++; });
      return { learned: learned, due: due, total: V.length };
    }
    function home(){
      var st = stats(), pct = Math.round(st.learned / st.total * 100);
      box.innerHTML = '<div class="intro"><b>🔁 ثبّت:</b> سؤالٌ سريعٌ عن معنى كلِّ كلمة. ما تعرفه يرجع لك بعد أيّام لتتأكّد أنّه ثبت، وما تخطئ فيه يرجع لك اليوم وبكرة.</div>'+
        '<div class="st-card"><div>ثبّتَّ <b>'+st.learned+'</b> من <b>'+st.total+'</b> كلمة</div>'+
        '<div class="st-meter"><i style="width:'+pct+'%"></i></div>'+
        '<div class="st-hint" style="margin-top:8px">'+(st.due ? 'عليك اليوم <b>'+st.due+'</b> كلمة' : '🎉 خلّصت كلمات اليوم! ارجع بكرة')+'</div>'+
        '<div class="st-act"><button data-go>'+(st.due ? 'ابدأ (١٠ كلمات) ▶' : 'راجع على كل حال ▶')+'</button></div></div>';
      box.querySelector("[data-go]").onclick = function(){ round(st.due === 0); };
    }
    function round(force){
      var m = memLoad(id), now = Date.now();
      var due = V.filter(function(v){ var s = m[v[0]]; return !s || s.due <= now; });
      /* القديمُ المستحقُّ أوّلًا، ثمّ الجديد */
      due.sort(function(a, b){ var sa = m[a[0]], sb = m[b[0]]; return (sa ? 0 : 1) - (sb ? 0 : 1); });
      var pick = (force || !due.length) ? shuf(V.slice()).slice(0, 10) : due.slice(0, 10);
      pick = shuf(pick);
      var queue = pick.map(function(v){ return { v: v, rev: Math.random() < .35 }; });
      var firstTry = {}, right = 0, done = 0, n = pick.length, pid = window.newPid ? newPid() : null, t0 = Date.now();
      var label = "تثبيت إنجليزي " + id.replace("u", "و") + " 🔁";
      var part = partSaver(label, pid);
      function partLeave(){ part(done, n, { mode:"memo", unit:id, tag:TAG(),
        unitTitle:(unit && unit.title) || id, dur:Math.round((Date.now()-t0)/1000),
        partial:true, __right:right, skills:{ "حفظ: مفردات الكتاب":{ c:right, t:done } } }); }
      part.wire(partLeave);
      function next(){
        if(!queue.length) return finish();
        var q = queue.shift(), v = q.v;
        var pool = shuf(V.filter(function(x){ return x[0] !== v[0] && x[1] !== v[1]; })).slice(0, 3);
        var opts = shuf(pool.concat([v]));
        var h = '<div class="st-prog">'+done+' / '+n+'</div><div class="st-card">';
        if(q.rev){
          h += '<div class="st-hint">وش هي بالإنجليزي؟</div><div class="st-big">'+esc(v[1])+'</div><div class="st-opts">';
          opts.forEach(function(o, k){ h += '<button class="en" data-k="'+k+'">'+esc(o[0])+'</button>'; });
        } else {
          h += '<div class="st-hint">وش معناها؟ <button class="st-sp" data-say>🔊</button></div><div class="st-big en">'+esc(v[0])+'</div><div class="st-opts">';
          opts.forEach(function(o, k){ h += '<button data-k="'+k+'">'+esc(o[1])+'</button>'; });
        }
        h += '</div><div class="st-fb"></div></div>';
        box.innerHTML = h;
        var sp = box.querySelector("[data-say]"); if(sp){ sp.onclick = function(){ say(v[0]); }; say(v[0]); }
        var answered = false;
        box.querySelectorAll(".st-opts button").forEach(function(b){
          b.onclick = function(){
            if(answered) return; answered = true;
            var ok = opts[+b.dataset.k] === v, fb = box.querySelector(".st-fb");
            box.querySelectorAll(".st-opts button").forEach(function(x){ x.disabled = true; if(opts[+x.dataset.k] === v) x.classList.add("ok"); });
            if(!ok) b.classList.add("no");
            var mm = memLoad(id), s = mm[v[0]] || { b: 0, due: 0 };
            if(!(v[0] in firstTry)){ firstTry[v[0]] = ok; if(ok) right++; done++;
              /* الصندوقُ يتحرّك بالمحاولةِ الأولى فقط في الجولة */
              s.b = ok ? Math.min(s.b + 1, GAPS.length - 1) : 0;
              s.due = Date.now() + (ok ? GAPS[s.b] * DAY : DAY);
              mm[v[0]] = s; memSave(id, mm);
            }
            if(!ok) queue.push({ v: v, rev: !q.rev });   /* يرجع في نفسِ الجولة */
            fb.style.color = ok ? "var(--good)" : "var(--bad)";
            fb.innerHTML = (ok ? "✅ صح! " : "❌ ") + '<span dir="ltr">' + esc(v[0]) + '</span> = ' + esc(v[1]);
            if(q.rev) say(v[0]);
            setTimeout(next, ok ? 900 : 2200);
          };
        });
      }
      function finish(){
        part.seal(n);
        if(window.saveScore) saveScore(label, right, n, pid, { mode: "memo", unit: id, tag: TAG(), unitTitle: (unit && unit.title) || id, dur: Math.round((Date.now() - t0) / 1000),
          skills: { "حفظ: مفردات الكتاب": { c: right, t: n } },
          missed: Object.keys(firstTry).filter(function(k){ return !firstTry[k]; }) });
        box.innerHTML = '<div class="st-card"><div class="st-big">'+(right === n ? '🌟' : '👍')+' '+right+' / '+n+'</div>'+
          '<div class="st-hint">'+(right === n ? 'ممتاز! كلّها صح من أوّل مرّة.' : 'الكلمات اللي غلطت فيها بترجع لك بكرة لين تثبت.')+'</div>'+
          '<div class="st-act"><button data-more>جولة ثانية ▶</button><button class="ghost" data-home>رجوع</button></div></div>';
        box.querySelector("[data-more]").onclick = function(){ round(false); };
        box.querySelector("[data-home]").onclick = home;
      }
      next();
    }
    home();
  }

  /* ════════ ✍️ اكتب ════════
     الفكرةُ الثانيةُ من الثلاثِ التي طلبها الأب: ورقةُ كتابةٍ لكلِّ وحدة.
     موادُّها في write-guided.js — سؤالٌ وكلماتٌ ملزِمةٌ من الوحدةِ نفسِها
     وبداياتُ جملٍ ونموذجٌ للمقارنة.

     وما يُقاس يُقال باسمِه: الحاسوبُ يَعُدُّ الكلماتِ الملزِمةَ وشكلَ
     الجُمَل — عددَها، وأن تبدأ بحرفٍ كبيرٍ وتنتهيَ بعلامة، وألّا تكون
     كلمتَين. أمّا المعنى وصحّةُ التركيبِ فلا يحكم فيهما برنامج، ولذلك
     يُحفَظ نصُّ ما كتبه ليقرأه أبوه في التقرير. ومن قيل له «١٠٠٪» وهو
     يكتب جملًا مكسورةً فقد غُشَّ — فاسمُ الدرجةِ هنا «درجةُ الشكل». */
  function wgOf(id){ var b = window.WRITE_GUIDED || {}; return (b[TAG()] || {})[id] || null; }

  /* ويُقسَّم بلا نظرٍ خلفيٍّ ((?<=…)): بعضُ أجهزةِ البيتِ قديمةٌ لا تعرفه،
     وخطأُ صياغةٍ في تعبيرٍ نمطيٍّ يُسقِط الملفَّ كلَّه عند التحميل — فلا
     «احفظ» ولا «ثبّت» ولا «جمل» لأحدٍ من الأربعة. */
  function wgSents(t){
    return (String(t || "").replace(/\s+/g, " ").match(/[^.!?]+[.!?]*/g) || [])
      .map(function(s){ return s.trim(); }).filter(Boolean);
  }
  /* والكلمةُ تُقبَل بتصريفِها: من كتب working out وقد طُلب work out لم
     يُخطئ، فالمقصودُ أن يستعملها لا أن ينسخها حرفًا بحرف. */
  function wgHas(text, w){
    /* والتصريفُ يُقبَل على كلِّ كلمةٍ من العبارةِ لا على آخرِها وحدَها:
       «work out» المطلوبةُ تُقبَل من «working out» — وأوّلُ صياغةٍ كانت
       تسمح باللاحقةِ في الآخرِ فقط فردَّتها، وهي الصورةُ الأشيعُ في
       كتابةِ الولد. */
    var SUF = "(?:s|es|ed|d|ing)?";
    var esc = String(w).trim().split(/\s+/).map(function(t){
      return t.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + SUF;
    }).join("\\s+");
    return new RegExp("(^|[^A-Za-z])" + esc + "([^A-Za-z]|$)", "i").test(String(text || ""));
  }
  function wgCheck(text, spec){
    var S = wgSents(text), must = (spec && spec.must) || [], min = (spec && spec.min) || 3;
    var used = [], missing = [];
    must.forEach(function(w){ (wgHas(text, w) ? used : missing).push(w); });
    var enough = S.length >= min;
    var caps = S.length > 0 && S.every(function(s){ return /^[A-Z]/.test(s); });
    var stops = S.length > 0 && S.every(function(s){ return /[.!?]$/.test(s); });
    var full = S.length > 0 && S.every(function(s){ return s.split(/\s+/).filter(Boolean).length >= 4; });
    var right = used.length + (enough ? 1 : 0) + (caps ? 1 : 0) + (stops ? 1 : 0) + (full ? 1 : 0);
    return { sents:S, used:used, missing:missing, enough:enough, caps:caps, stops:stops, full:full,
             right:right, total:must.length + 4 };
  }

  function write(box, id, unit){
    var spec = wgOf(id);
    if(!spec){ box.innerHTML = '<div class="intro">لا ورقةَ كتابةٍ لهذه الوحدةِ بعد. قل لوالدك.</div>'; return; }
    var label = "كتابة إنجليزي " + id.replace("u", "و") + " ✍️";
    var saved = false, pid = window.newPid ? newPid() : null, t0 = Date.now(), draft = "";
    /* ═══ النموذجُ لا يُرى قبلَ التسليم ═══════════════════════════════
       أوّلُ صياغةٍ كانت تكشفه مع أوّلِ مراجعة، فمن راجع ثمّ نسخ النموذجَ
       في الحقلِ خرج بتسعةٍ من تسعة — فحصتُها بيدي فوقعت. فالمراجعةُ
       تعرض القائمةَ وحدَها، ولا يَنزل النموذجُ إلّا بعد أن يُسلِّم.
       وتسليمُه هو المحفوظُ في التقرير: المراجعةُ إرشادٌ لا درجة، وورقةُ
       الكتابةِ ما استقرَّ عليه لا أوّلَ ما كتب. */
    function stash(){
      /* ومن كتب ولم يُسلِّم لا يضيع أثرُه: صفُّ نشاطٍ بلا درجةٍ ومعه نصُّه */
      if(saved || wgSents(draft).length < 1) return;
      saved = true;
      try{ if(window.saveScore) saveScore(label, 0, 0, pid, {
        kind:"activity", mode:"write", unit:id, tag:TAG(), unitTitle:(unit && unit.title) || id,
        submitted:0, dur: Math.round((Date.now() - t0) / 1000), text: draft }); }catch(e){}
    }
    document.addEventListener("visibilitychange", function(){ if(document.hidden) stash(); });
    window.addEventListener("pagehide", stash);

    function key(){ return "wg_" + TAG() + "_" + (window.who || "saud") + "_" + id; }
    function loadDraft(){ try{ return localStorage.getItem(key()) || ""; }catch(e){ return ""; } }
    function saveDraft(v){ try{ localStorage.setItem(key(), v); }catch(e){} }

    function home(){
      draft = draft || loadDraft();
      if(saved){
        box.innerHTML = '<div class="intro"><b>✍️ اكتب:</b> سُلِّمت ورقةُ هذه الوحدةِ في هذه الجلسة. '+
          'افتح وحدةً أخرى، أو ارجع غدًا بورقةٍ جديدة.</div>'+
          '<div class="st-card"><div class="st-sec"><div class="st-row">'+
          '<span class="e" style="line-height:1.9">'+esc(draft)+'</span></div></div></div>';
        return;
      }
      var h = '<div class="intro"><b>✍️ اكتب:</b> '+esc(spec.ask)+'<br>'+
        'واستعمل هذه الكلماتِ من وحدتك، واكتب <b>'+spec.min+'</b> جملٍ على الأقلّ.</div>'+
        '<div class="st-card"><div class="st-prog">الكلماتُ الملزِمة</div>'+
        '<div class="st-chips">'+spec.must.map(function(w){
          return '<button data-say="'+esc(w)+'" type="button">'+esc(w)+' 🔊</button>'; }).join("")+'</div>';
      if(spec.frame && spec.frame.length)
        h += '<p class="st-hint" style="margin-top:10px">إن وقفتَ فابدأ هكذا:</p>'+
          '<div class="st-sec">'+spec.frame.map(function(f){
            return '<div class="st-row"><span class="e">'+esc(f)+'</span></div>'; }).join("")+'</div>';
      h += '<textarea data-txt rows="7" dir="ltr" lang="en" spellcheck="false" autocorrect="off" '+
        'autocapitalize="off" autocomplete="off" placeholder="Write here…" '+
        'style="width:100%;margin-top:12px;padding:12px;border:1.5px solid var(--line);border-radius:12px;'+
        'background:var(--bg);color:var(--ink);font-family:inherit;font-size:1.02rem;line-height:1.8;direction:ltr;text-align:left">'+
        esc(draft)+'</textarea>'+
        '<p class="st-hint" style="margin:8px 0 0">التصحيحُ التلقائيُّ مُطفأٌ عمدًا: نريد كتابتَك أنت.</p>'+
        '<div class="st-act"><button data-go>راجِع كتابتي ✍️</button></div></div>';
      box.innerHTML = h;
      var ta = box.querySelector("[data-txt]");
      ta.oninput = function(){ draft = ta.value; saveDraft(draft); };
      box.querySelectorAll("[data-say]").forEach(function(b){ b.onclick = function(){ say(b.dataset.say); }; });
      box.querySelector("[data-go]").onclick = function(){
        draft = ta.value; saveDraft(draft);
        if(wgSents(draft).length < 1){ ta.focus(); return; }
        show(wgCheck(draft, spec), false);
      };
    }

    function submit(r){
      saved = true;
      try{ if(window.saveScore) saveScore(label, r.right, r.total, pid, {
        mode:"write", unit:id, tag:TAG(), unitTitle:(unit && unit.title) || id,
        submitted:1, dur: Math.round((Date.now() - t0) / 1000), text: draft,
        used: r.used, missing: r.missing, sents: r.sents.length, min: spec.min }); }catch(e){}
      show(r, true);
    }

    function show(r, done){
      function row(ok, t){
        return '<div class="st-row"><span style="font-size:1.1rem">'+(ok ? "✅" : "❌")+'</span>'+
          '<span class="a" style="flex:1;color:var(--ink)">'+t+'</span></div>';
      }
      var h = '<div class="st-card"><div class="st-big">✍️ '+r.right+' / '+r.total+'</div>'+
        '<div class="st-prog">درجةُ <b>الشكلِ</b> والكلماتِ الملزِمة — لا درجةُ المعنى</div>'+
        '<div class="st-sec"><h4>الكلماتُ الملزِمة</h4>'+
        spec.must.map(function(w){ return row(r.used.indexOf(w) >= 0, '<span dir="ltr">'+esc(w)+'</span>'); }).join("")+
        '</div>'+
        '<div class="st-sec"><h4>شكلُ الجُمَل</h4>'+
        row(r.enough, 'كتبتَ '+r.sents.length+' جملٍ والمطلوبُ '+spec.min)+
        row(r.caps, 'كلُّ جملةٍ تبدأ بحرفٍ كبير')+
        row(r.stops, 'كلُّ جملةٍ تنتهي بنقطةٍ أو علامة')+
        row(r.full, 'لا جملةَ أقصرُ من أربعِ كلمات')+
        '</div>';
      h += '<p class="st-hint" style="margin-top:10px">والمعنى وصحّةُ التركيبِ لا يحكم فيهما الموقع — '+
        'كتابتُك محفوظةٌ في التقريرِ ليقرأها والدُك.</p>';
      if(done)
        h += '<div class="st-sec"><h4>نموذجٌ للمقارنة — لا جوابٌ وحيد</h4>'+
          '<div class="st-row"><button class="st-sp" data-say="'+esc(spec.model)+'">🔊</button>'+
          '<span class="e" style="line-height:1.9">'+esc(spec.model)+'</span></div></div>'+
          '<p class="st-hint">سُلِّمت ورقتُك ومعها نصُّها.</p>'+
          '<div class="st-act"><button data-back class="ghost">ارجع إلى ورقتك ✍️</button></div></div>';
      else
        h += '<p class="st-hint">عدِّل ما تحته ❌ ثمّ راجِع من جديد — المراجعةُ لا تُحفَظ. '+
          'وإذا استقرَّت ورقتُك فسلِّمها، وعندها يَنزل النموذجُ للمقارنة.</p>'+
          '<div class="st-act"><button data-send>سلِّم الورقة ✅</button>'+
          '<button data-back class="ghost">ارجع وعدِّل ✍️</button></div></div>';
      box.innerHTML = h;
      box.querySelectorAll("[data-say]").forEach(function(b){ b.onclick = function(){ say(b.dataset.say); }; });
      box.querySelector("[data-back]").onclick = home;
      var sd = box.querySelector("[data-send]");
      if(sd) sd.onclick = function(){ submit(wgCheck(draft, spec)); };
    }
    home();
  }

  /* ════════ 🔗 وصّل ════════
     فكرةٌ رآها الأب في موقعِ أ. خالد الشايع (englishsmile.org) وطلب
     بناءها من موادِّنا: تسخينٌ خفيفٌ قبل التمرين — ستُّ كلماتٍ من
     وحدتِك ومعانيها مبعثرةً، تَصِلُ كلًّا بمعناه.

     وليست لعبةً بلا قياس: الدرجةُ هي ما وصَلْتَه من أوّلِ محاولة، فمن
     جرَّب حتّى أصاب لم يُحسَب له. ولولا ذلك لكانت كلُّ جولةٍ مئةً في
     المئة — تملأ تقريرَ الأبِ بما لا يدلّ على شيء.

     وما أخطأ فيه يدخل قائمةَ «الكلماتُ التي يتعثّر فيها» نفسَها
     (meta.missed) التي يقرؤها الأبُ في التقرير، فلا تنشأ قائمةٌ ثانية.

     والكلماتُ تدور: يُؤخَّر ما وُصِل حديثًا ويُقدَّم ما لم يُعرَض — وإلّا
     كانت الستُّ هي الستَّ كلَّ ليلة. */
  function pairKey(id){ return "pair_" + TAG() + "_" + (window.who || "saud") + "_" + id; }
  function pairLoad(id){ try{ return JSON.parse(localStorage.getItem(pairKey(id))) || {}; }catch(e){ return {}; } }
  function pairSave(id, m){ try{ localStorage.setItem(pairKey(id), JSON.stringify(m)); }catch(e){} }

  /* والانتقاءُ وحدَه دالّةٌ مستقلّةٌ مكشوفةٌ على STUDY.__pick ليَفحصَه
     checks/pages.js بتشغيلِه لا بقراءةِ نصِّه: دورانُ الكلماتِ أوّلُ ما
     يَعطَب صامتًا — تعمل اللعبةُ وتُحفَظ الدرجةُ وتبقى الستُّ هي الستَّ.
     ويُنتقى من ضِعفِ العددِ الأقدمِ عهدًا ثمّ يُخلَط: فلا يَثبت الترتيبُ
     ولا يَخرج ما وُصِل أمسِ ما بقي في الوحدةِ ما لم يُوصَل. */
  function pairPick(V, seen, take){
    var fresh = [], used = [];
    V.forEach(function(v){ (seen[v[0]] ? used : fresh).push(v); });
    /* ما لم يُوصَل قطُّ يتقدَّم كلَّه: فلا يرجع ما وُصِل أمسِ وفي الوحدةِ
       كلماتٌ لم تُمَسّ. وكان الانتقاءُ من ضِعفِ العددِ الأقدمِ عهدًا فخرج
       المَوسومُ مع الطازجِ وتكرّر — قِيس: ٢٤ كلمةً في أربعِ جولاتٍ
       خرجت ٢٠ مختلفةً لا ٢٤. */
    used.sort(function(a, b){ return seen[a[0]] - seen[b[0]]; });
    var cand = shuf(fresh).concat(shuf(used.slice(0, Math.min(take * 2, used.length))));
    return cand.slice(0, Math.min(take, cand.length));
  }

  function pair(box, id, unit){
    var V = vocab(unit), N = 6;
    if(V.length < 4){
      box.innerHTML = '<div class="intro"><b>🔗 وصّل:</b> كلماتُ هذه الوحدةِ أقلُّ من أن تُوصَل. قل لوالدك.</div>';
      return;
    }
    var label = "توصيل إنجليزي " + id.replace("u", "و") + " 🔗";
    var take = Math.min(N, V.length);

    function home(){
      var seen = pairLoad(id), fresh = 0;
      V.forEach(function(v){ if(!seen[v[0]]) fresh++; });
      box.innerHTML = '<div class="intro"><b>🔗 وصّل:</b> تسخينٌ قبل التمرين — '+take+' كلماتٍ من وحدتك ومعانيها مبعثرة. '+
        'صِلْ كلَّ كلمةٍ بمعناها. <b>والمحسوبُ ما تصيبه من أوّلِ مرّة</b>، فلا تُجرِّب على عمياء.</div>'+
        '<div class="st-card"><div class="st-prog">في وحدتك <b>'+V.length+'</b> كلمة — '+
        (fresh ? ('لم تُوصَل منها بعد <b>'+fresh+'</b>') : 'وصَلْتَها كلَّها مرّةً على الأقلّ، فتدور عليك من جديد')+'</div>'+
        '<div class="st-act"><button data-go>ابدأ الجولة 🔗</button></div></div>';
      box.querySelector("[data-go]").onclick = play;
    }

    function play(){
      /* الأقدمُ عهدًا أوّلًا: ما لم يُعرَض قطُّ عهدُه صفرٌ فيتقدّم */
      var round = pairPick(V, pairLoad(id), take);
      var L = shuf(round.map(function(r, i){ return { i:i, t:r[0] }; }));
      var R = shuf(round.map(function(r, i){ return { i:i, t:r[1] }; }));
      var pid = window.newPid ? newPid() : null, t0 = Date.now();
      var part = partSaver(label, pid);
      var done = {}, missed = {}, right = 0, sel = null;

      function meta(){
        var ms = Object.keys(missed);
        return { mode:"pair", unit:id, tag:TAG(), unitTitle:(unit && unit.title) || id,
                 dur: Math.round((Date.now() - t0) / 1000), missed: ms, __right: right };
      }
      function stamp(){
        var s = pairLoad(id), now = Date.now();
        round.forEach(function(r){ s[r[0]] = now; });
        pairSave(id, s);
      }
      part.wire(function(){ part(Object.keys(done).length, take, meta()); });

      function draw(){
        var h = '<div class="st-card"><div class="st-prog">'+
          'وصَلْتَ <b>'+Object.keys(done).length+'</b> من <b>'+take+'</b> · من أوّلِ مرّة: <b>'+right+'</b></div>'+
          '<div class="st-meter"><i style="width:'+Math.round(Object.keys(done).length / take * 100)+'%"></i></div>'+
          '<div class="st-pair">';
        h += '<div class="st-col">'+L.map(function(x){
          return '<button data-s="L" data-i="'+x.i+'" class="en'+(done[x.i] ? ' ok' : '')+'">'+esc(x.t)+'</button>';
        }).join("")+'</div>';
        h += '<div class="st-col">'+R.map(function(x){
          return '<button data-s="R" data-i="'+x.i+'" class="ar'+(done[x.i] ? ' ok' : '')+'">'+esc(x.t)+'</button>';
        }).join("")+'</div>';
        h += '</div><div class="st-fb" data-fb></div></div>';
        box.innerHTML = h;
        box.querySelectorAll(".st-pair button").forEach(function(b){ b.onclick = function(){ tap(b); }; });
        if(sel){
          var cur = box.querySelector('[data-s="'+sel.s+'"][data-i="'+sel.i+'"]');
          if(cur) cur.classList.add("sel");
        }
      }
      function fb(t, cls){
        var e = box.querySelector("[data-fb]");
        if(e){ e.textContent = t; e.style.color = cls === "ok" ? "var(--good)" : (cls === "no" ? "var(--bad)" : "var(--muted)"); }
      }
      function tap(b){
        var s = b.dataset.s, i = +b.dataset.i;
        if(done[i] !== undefined){ if(s === "L") say(round[i][0]); return; }
        if(!sel){ sel = { s:s, i:i }; draw(); fb("", ""); return; }
        if(sel.s === s){ sel = { s:s, i:i }; draw(); return; }       /* بدَّل اختيارَه في العمودِ نفسِه */
        var ok = (sel.i === i);
        if(ok){
          var first = !missed[round[i][0]];
          done[i] = 1; if(first) right++;
          sel = null; draw();
          fb(first ? "✅ صحّ — من أوّلِ مرّة" : "✅ صحّ", "ok");
          part(Object.keys(done).length, take, meta());
          if(Object.keys(done).length === take) finish();
        } else {
          /* ويُعَدُّ على الكلمةِ الإنجليزيّةِ في المحاولةِ لا على الكلمتَين:
             هي الكلمةُ التي ادّعى لها هذا المعنى، وهي ما يُراجَع. ولو
             عُدَّ على الطرفَين لكلّفته النقرةُ الواحدةُ درجتَين. */
          var w = round[(sel.s === "L") ? sel.i : i][0];
          missed[w] = (missed[w] || 0) + 1;
          sel = null; draw();
          fb("❌ ما تطابقا — جرّب غيرَه", "no");
        }
      }
      function finish(){
        stamp();
        part.seal(take);
        try{ if(window.saveScore) saveScore(label, right, take, pid, meta()); }catch(e){}
        var p = Math.round(right / take * 100);
        var h = '<div class="st-card"><div class="st-big">🔗 '+right+' / '+take+'</div>'+
          '<div class="st-prog">'+p+'٪ من أوّلِ مرّة</div>';
        h += '<div class="st-sec">'+round.map(function(r){
          return '<div class="st-row"><button class="st-sp" data-say="'+esc(r[0])+'">🔊</button>'+
            '<span class="e">'+esc(r[0])+'</span><span class="a">'+esc(r[1])+'</span></div>';
        }).join("")+'</div>';
        var ms = Object.keys(missed);
        if(ms.length) h += '<p class="st-hint">تعثّرتَ في: <b dir="ltr">'+ms.map(esc).join(" · ")+'</b> — اسمعها مرّةً وردِّدها.</p>';
        h += '<div class="st-act"><button data-again>جولة أخرى 🔄</button></div></div>';
        box.innerHTML = h;
        box.querySelectorAll("[data-say]").forEach(function(b){ b.onclick = function(){ say(b.dataset.say); }; });
        box.querySelector("[data-again]").onclick = play;
      }
      draw();
    }
    home();
  }

  /* ════════ 🧩 جمل ════════ */
  function sent(box, id, unit){
    var S = sentences(unit), V = vocab(unit);
    var vocTokens = {};
    V.forEach(function(v){ words(v[0]).forEach(function(w){ w = w.replace(/[^A-Za-z']/g, ""); if(w.length > 2) vocTokens[w.toLowerCase()] = w; }); });
    var tokList = Object.keys(vocTokens);
    function home(){
      box.innerHTML = '<div class="intro"><b>🧩 جمل:</b> جملٌ من كتابك. رتّب الكلمات لتكوّن الجملة، وأكمل الفراغ بالكلمة الصحيحة.</div>'+
        '<div class="st-card"><div class="st-hint">جولة من ٨ تمارين (٤ ترتيب + ٤ فراغ)</div>'+
        '<div class="st-act"><button data-go>ابدأ ▶</button></div></div>';
      box.querySelector("[data-go]").onclick = round;
    }
    function round(){
      var order = shuf(S.slice()).slice(0, 4).map(function(s){ return { k: "order", s: s }; });
      var fills = shuf(S.filter(function(s){ return words(s[0]).some(function(w){ return vocTokens[w.replace(/[^A-Za-z']/g, "").toLowerCase()]; }); })).slice(0, 4).map(function(s){ return { k: "fill", s: s }; });
      var list = shuf(order.concat(fills)), i = 0, right = 0, pid = window.newPid ? newPid() : null, t0 = Date.now();
      var SK = { "جمل: ترتيب الكلمات": { c: 0, t: 0 }, "جمل: إكمال الفراغ": { c: 0, t: 0 } };
      var label = "جمل إنجليزي " + id.replace("u", "و") + " 🧩";
      var part = partSaver(label, pid);
      function partLeave(){ part(i, list.length, { mode:"sentences", unit:id, tag:TAG(),
        unitTitle:(unit && unit.title) || id, dur:Math.round((Date.now()-t0)/1000),
        partial:true, __right:right }); }
      part.wire(partLeave);
      function next(){
        if(i >= list.length) return finish();
        var ex = list[i++]; (ex.k === "order" ? orderEx : fillEx)(ex.s);
      }
      function done(ok, kind){
        var sk = SK[kind === "order" ? "جمل: ترتيب الكلمات" : "جمل: إكمال الفراغ"]; sk.t++; if(ok){ sk.c++; right++; }
      }
      function head(kind){ return '<div class="st-prog">'+(i)+' / '+list.length+'</div><div class="st-card"><div class="st-hint">'+kind+'</div>'; }
      function orderEx(s){
        var target = words(s[0]), pool = shuf(target.map(function(w, k){ return { w: w, k: k }; }));
        /* لا نعرضها مرتّبةً من البداية */
        if(pool.every(function(p, k){ return p.k === k; }) && pool.length > 1) pool.reverse();
        var built = [];
        box.innerHTML = head('🔀 رتّب الكلمات') + '<div class="st-hint" style="margin:4px 0 10px">'+esc(s[1])+'</div>'+
          '<div class="st-chips built" data-built></div><div class="st-chips" data-pool style="margin-top:10px"></div>'+
          '<div class="st-fb"></div><div class="st-act"><button data-chk>تحقّق ✅</button><button class="ghost" data-clr>امسح</button></div></div>';
        var bEl = box.querySelector("[data-built]"), pEl = box.querySelector("[data-pool]"), fb = box.querySelector(".st-fb"), fin = false;
        function draw(){
          bEl.innerHTML = built.map(function(p, k){ return '<button data-b="'+k+'">'+esc(p.w)+'</button>'; }).join("");
          pEl.innerHTML = pool.map(function(p, k){ return built.indexOf(p) < 0 ? '<button data-p="'+k+'">'+esc(p.w)+'</button>' : ''; }).join("");
          bEl.querySelectorAll("[data-b]").forEach(function(b){ b.onclick = function(){ if(fin) return; built.splice(+b.dataset.b, 1); draw(); }; });
          pEl.querySelectorAll("[data-p]").forEach(function(b){ b.onclick = function(){ if(fin) return; built.push(pool[+b.dataset.p]); draw(); }; });
        }
        draw();
        box.querySelector("[data-clr]").onclick = function(){ if(fin) return; built = []; draw(); };
        box.querySelector("[data-chk]").onclick = function(){
          if(fin) return;
          if(built.length < target.length){ fb.style.color = "var(--warn)"; fb.textContent = "رتّب كلّ الكلمات أوّلًا"; return; }
          fin = true;
          var ok = built.map(function(p){ return p.w; }).join(" ") === target.join(" ");
          done(ok, "order");
          fb.style.color = ok ? "var(--good)" : "var(--bad)";
          fb.innerHTML = (ok ? "✅ صح!" : "❌ الصحيح:") + '<div dir="ltr" style="margin-top:4px">' + esc(s[0]) + '</div>';
          say(s[0]);
          var c = box.querySelector("[data-chk]"); c.textContent = "التالي ▶"; c.onclick = next;
          box.querySelector("[data-clr]").style.display = "none";
        };
      }
      function fillEx(s){
        var ws = words(s[0]);
        var cand = []; ws.forEach(function(w, k){ var c = w.replace(/[^A-Za-z']/g, ""); if(vocTokens[c.toLowerCase()]) cand.push(k); });
        var k = cand[Math.floor(Math.random() * cand.length)], raw = ws[k], ans = raw.replace(/[^A-Za-z']/g, "");
        var shown = ws.map(function(w, j){ return j === k ? w.replace(ans, "____") : w; }).join(" ");
        var others = shuf(tokList.filter(function(t){ return t !== ans.toLowerCase(); })).slice(0, 2).map(function(t){ return vocTokens[t]; });
        var opts = shuf(others.concat([ans]));
        box.innerHTML = head('✏️ أكمل الفراغ') + '<div class="st-big en" style="font-size:1.2rem">'+esc(shown)+'</div>'+
          '<div class="st-hint" style="margin-bottom:10px">'+esc(s[1])+'</div><div class="st-opts">'+
          opts.map(function(o, j){ return '<button class="en" data-k="'+j+'">'+esc(o)+'</button>'; }).join("")+
          '</div><div class="st-fb"></div><div class="st-act" style="display:none"><button data-nx>التالي ▶</button></div></div>';
        var fin = false;
        box.querySelectorAll(".st-opts button").forEach(function(b){
          b.onclick = function(){
            if(fin) return; fin = true;
            var ok = opts[+b.dataset.k] === ans; done(ok, "fill");
            box.querySelectorAll(".st-opts button").forEach(function(x){ x.disabled = true; if(opts[+x.dataset.k] === ans) x.classList.add("ok"); });
            if(!ok) b.classList.add("no");
            var fb = box.querySelector(".st-fb"); fb.style.color = ok ? "var(--good)" : "var(--bad)";
            fb.innerHTML = (ok ? "✅ صح!" : "❌") + '<div dir="ltr" style="margin-top:4px">' + esc(s[0]) + '</div>';
            say(s[0]);
            var a = box.querySelector(".st-act"); a.style.display = "flex"; box.querySelector("[data-nx]").onclick = next;
          };
        });
      }
      function finish(){
        var n = list.length;
        part.seal(n);
        if(window.saveScore) saveScore(label, right, n, pid, { mode: "sentences", unit: id, tag: TAG(), unitTitle: (unit && unit.title) || id, dur: Math.round((Date.now() - t0) / 1000), skills: SK });
        box.innerHTML = '<div class="st-card"><div class="st-big">'+(right === n ? '🌟' : '👍')+' '+right+' / '+n+'</div>'+
          '<div class="st-act"><button data-more>جولة ثانية ▶</button><button class="ghost" data-home>رجوع</button></div></div>';
        box.querySelector("[data-more]").onclick = round;
        box.querySelector("[data-home]").onclick = home;
      }
      next();
    }
    home();
  }

  /* يُركَّب فوق أسئلةِ الوحدة: ينقل ما رسمته render() إلى قسم «أسئلة»
     ويضع أمامه شريطَ الأقسام. ويبقى القسمُ المختار إن أُعيد الرسم. */
  window.STUDY = {
    has: function(id){ var b=BK(); return !!(b && b[id]); },
    __pick: pairPick,            /* للفحصِ وحدَه — انظر pairPath في checks/pages.js */
    __check: wgCheck,            /* ومثلُه — انظر writePath */
    mount: function(sec, id){
      if(!this.has(id)) return;
      injectCss();
      var unit = BK()[id];
      var qpane = document.createElement("div");
      while(sec.firstChild) qpane.appendChild(sec.firstChild);
      var bar = document.createElement("div"); bar.className = "st-bar";
      var MODES = [["learn", "📖 احفظ"], ["pair", "🔗 وصّل"], ["memo", "🔁 ثبّت"], ["sent", "🧩 جمل"]];
      /* وورقةُ الكتابةِ لا تُعرَض إلّا حيث كُتِبت: وحدةٌ بلا ورقةٍ تفتح
         قسمًا فارغًا يُقال فيه «قل لوالدك» — وهو إحراجٌ بلا فائدة. */
      if(wgOf(id)) MODES.push(["write", "✍️ اكتب"]);
      MODES.push(["quiz", "📝 أسئلة"]);
      bar.innerHTML = MODES.map(function(m){ return '<button data-m="'+m[0]+'">'+m[1]+'</button>'; }).join("");
      var pane = document.createElement("div");
      sec.appendChild(bar); sec.appendChild(pane); sec.appendChild(qpane);
      function show(m){
        sec._stMode = m;
        bar.querySelectorAll("button").forEach(function(b){ b.classList.toggle("on", b.dataset.m === m); });
        qpane.style.display = m === "quiz" ? "" : "none";
        pane.style.display = m === "quiz" ? "none" : "";
        if(m === "learn") learn(pane, id, unit);
        else if(m === "pair") pair(pane, id, unit);
        else if(m === "memo") memo(pane, id, unit);
        else if(m === "sent") sent(pane, id, unit);
        else if(m === "write") write(pane, id, unit);
        else pane.innerHTML = "";
      }
      bar.querySelectorAll("button").forEach(function(b){ b.onclick = function(){ show(b.dataset.m); }; });
      show(sec._stMode || "learn");
    }
  };
})();
