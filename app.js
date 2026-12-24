
      (function(){
        "use strict";
        var $ = function(id){ return document.getElementById(id); };
        var state = { credits:0, sofiCash:0, sponsored:0, donated:0, done:0, ledgerSeq:0, donateAmt:25, lastApplication:null, chatWith:"Traniece Porter", postType:"Update", donations:[], activityLog:[], applications:0, launches:0, tickets:[], ticketSeq:0, isMember:false, memberName:"", creditsSpent:0, certificates:[], certSeq:0, enrollments:[], enrollmentSeq:0, vendors:[], vendorSeq:0, postedEvents:[] };
        /* Membership ladder — levels count credits SPENT sponsoring children (never held credits) plus donations made */
        var LEVELS = [
          { name:"Silver", spent:0, donated:0 },
          { name:"Gold", spent:1000, donated:100 },
          { name:"Platinum", spent:30000, donated:500 },
          { name:"Diamond", spent:150000, donated:2500 },
          { name:"Elite", spent:500000, donated:5000 },
          { name:"VIP Elite", spent:1000000, donated:10000, donatedOver:true }
        ];
        function levelIndex(){
          var idx = 0;
          for (var i = 0; i < LEVELS.length; i++){
            var L = LEVELS[i];
            var donOk = L.donatedOver ? state.donated > L.donated : state.donated >= L.donated;
            if (state.creditsSpent >= L.spent && donOk) idx = i;
          }
          return idx;
        }
        function requireMember(what){
          if (state.isMember) return true;
          toast("Members only — sign up free first to " + what + ". You start as a Silver member.");
          go("membership");
          return false;
        }
        function renderMembership(){
          var lvlEl = $("mem-level"); if (!lvlEl) return;
          var idx = levelIndex();
          var cur = LEVELS[idx], next = LEVELS[idx + 1] || null;
          lvlEl.textContent = state.isMember ? (cur.name + (state.memberName ? " — " + state.memberName : "")) : "Guest — not a member yet";
          $("mem-spent").textContent = state.creditsSpent.toLocaleString();
          $("mem-donated").textContent = state.donated.toLocaleString();
          var spentPct = next ? Math.min(100, Math.round(state.creditsSpent / next.spent * 100)) : 100;
          var donPct = next ? Math.min(100, Math.round(state.donated / next.donated * 100)) : 100;
          $("mem-spent-bar").style.width = spentPct + "%";
          $("mem-donated-bar").style.width = donPct + "%";
          $("mem-next").textContent = !state.isMember
            ? "Sign up as a member and your progress toward Gold appears here. Your level and progress are tracked on your member account and are visible in Traniece's back office."
            : (next
              ? "Next level: " + next.name + " — spend " + (next.spent - state.creditsSpent).toLocaleString() + " more credits sponsoring children and donate $" + Math.max(0, next.donated - state.donated).toLocaleString() + " more to reach it. Held credits don't count — only credits spent on sponsorships."
              : "You hold the top level — VIP Elite. A million credits spent sponsoring children and over $10,000 donated.");
          var rungs = document.querySelectorAll("#ladder .rung");
          for (var r = 0; r < rungs.length; r++){
            var on = state.isMember && rungs[r].getAttribute("data-rung") === cur.name;
            rungs[r].className = "rung" + (on ? " current" : "");
          }
          var gate = $("member-gate-note");
          if (gate) gate.style.display = state.isMember ? "none" : "block";
          var statusLine = $("member-status-line");
          if (statusLine && state.isMember){
            statusLine.innerHTML = "";
            var b = document.createElement("strong");
            b.textContent = "You are a member — " + cur.name + " level" + (state.memberName ? ", " + state.memberName : "") + ".";
            statusLine.appendChild(b);
            statusLine.appendChild(document.createTextNode(" The activity board, sponsorship, donations, and tickets are open to you. Keep raising up: spend credits sponsoring children and donate toward the next level."));
          }
          var joinBtn = $("member-join-btn");
          if (joinBtn && state.isMember){ joinBtn.textContent = "Membership Active — " + cur.name + " Member"; }
        }
        var toastTimer = null;
        function toast(msg){
          var t = $("toast"); t.textContent = msg; t.classList.add("show");
          clearTimeout(toastTimer); toastTimer = setTimeout(function(){ t.classList.remove("show"); }, 3400);
        }

        /* ---------- Router: every link opens its own page ---------- */
        var VIEWS = ["home","programs","program-stop","program-wins","program-dominion","photos","photos-team","photos-events","photos-record","how","activities","activity","give","donate","alonde","promote","faq","tutorial","tut-1","tut-2","tut-3","tut-4","tut-5","tut-6","tut-7","tut-8","tut-9","tut-10","sofi-cash","story","story-march20","story-mentoring","story-frontpage","story-calendar","story-talladega","story-channel","story-record","scholarships","dominion-scholarships","membership","levels","events","events-season","tartarian","ticket","enroll","vendor","watch","community","connect","call","apply","agreement","connections","admin","backoffice","download","android","iphone"];
        function parseHash(){
          var h = window.location.hash.replace(/^#\/?/, "");
          var parts = h.split("/");
          var view = parts[0] || "home";
          var notFound = VIEWS.indexOf(view) === -1;
          if (notFound) view = "home";
          return { view: view, section: parts[1] || null, notFound: notFound };
        }
        function showView(){
          var r = parseHash();
          var nf = $("notfound");
          if (nf) nf.hidden = !r.notFound;
          for (var i = 0; i < VIEWS.length; i++){
            var el = $("view-" + VIEWS[i]);
            if (el) el.className = "view" + (!r.notFound && VIEWS[i] === r.view ? " active" : "");
          }
          var navs = document.querySelectorAll("[data-nav]");
          var navKey = r.view;
          if (r.view === "ticket" || r.view === "enroll" || r.view === "vendor" || r.view === "events-season") navKey = "events";
          else if (r.view.indexOf("program") === 0) navKey = "programs";
          else if (r.view.indexOf("story-") === 0) navKey = "story";
          else if (r.view.indexOf("photos-") === 0) navKey = "photos";
          else if (r.view.indexOf("tut-") === 0) navKey = "tutorial";
          else if (r.view === "activity") navKey = "activities";
          else if (r.view === "call") navKey = "connect";
          else if (r.view === "alonde" || r.view === "donate") navKey = "give";
          else if (r.view === "levels") navKey = "membership";
          else if (r.view === "dominion-scholarships") navKey = "scholarships";
          for (var j = 0; j < navs.length; j++){
            if (navs[j].getAttribute("data-nav") === navKey) navs[j].setAttribute("aria-current","page");
            else navs[j].removeAttribute("aria-current");
          }
          if (r.view === "ticket" && typeof ticketEvents !== "undefined" && typeof renderTicketPage === "function") renderTicketPage(r.section);
          if (r.view === "enroll" && typeof renderEnrollPage === "function") renderEnrollPage(r.section);
          if (r.view === "vendor" && typeof renderVendorPage === "function") renderVendorPage(r.section);
          if (r.view === "watch" && typeof renderWatchGate === "function") renderWatchGate();
          if (typeof renderAdminGate === "function") renderAdminGate();
          if (r.view === "activity" && typeof renderActivityPage === "function" && typeof activities !== "undefined") renderActivityPage(r.section);
          if (r.view === "activities" && typeof renderActHub === "function") renderActHub();
          if (r.view !== "watch" && typeof pauseFeed === "function") pauseFeed();
          if (r.section){
            var target = $(r.section);
            if (target){ setTimeout(function(){ target.scrollIntoView(); }, 60); return; }
          }
          window.scrollTo(0,0);
        }
        document.body.className += (document.body.className ? " " : "") + "routed";
        window.addEventListener("hashchange", showView);
        showView();
        function go(view, section){
          var f;
          if (view === "home" && !section) f = "index.html";
          else if (view === "tartarian" && !section) f = "tartarian.html";
          else if (section) f = view + "-" + section + ".html";
          else f = view + ".html";
          window.location.href = f;
        }

        /* ---------- Administrator gate: admin + back office stay locked until sign-in ---------- */
        var adminUnlocked = false;
        var ADMIN_PASS = "SteppersAdmin1";
        function renderAdminGate(){
          var al = $("admin-locked"), am = $("admin-main"), bl = $("bo-locked"), bm = $("bo-main");
          if (al) al.hidden = adminUnlocked;
          if (am) am.hidden = !adminUnlocked;
          if (bl) bl.hidden = adminUnlocked;
          if (bm) bm.hidden = !adminUnlocked;
        }
        function wireGate(btnId, passId, msgId){
          var btn = $(btnId), inp = $(passId), msg = $(msgId);
          function attempt(){
            if (inp && inp.value === ADMIN_PASS){
              adminUnlocked = true;
              inp.value = "";
              if (msg) msg.textContent = "";
              renderAdminGate();
            } else if (msg){
              msg.textContent = "That password doesn't open this door — use the administrator password shown on this gate.";
            }
          }
          if (btn) btn.addEventListener("click", attempt);
          if (inp) inp.addEventListener("keydown", function(e){ if (e.key === "Enter" || e.keyCode === 13){ e.preventDefault(); attempt(); } });
        }
        wireGate("admin-unlock", "admin-pass", "admin-msg");
        wireGate("bo-unlock", "bo-pass", "bo-msg");
        renderAdminGate();

        /* ---------- Sidebar + Pages dropdown ---------- */
        var sidebarEl = $("sidebar"), sideOverlayEl = $("side-overlay"), pagesPanelEl = $("pages-panel");
        function closeMenus(){
          if (sidebarEl) sidebarEl.classList.remove("open");
          if (sideOverlayEl) sideOverlayEl.classList.remove("show");
          if (pagesPanelEl) pagesPanelEl.classList.remove("open");
        }
        var sbOpenBtn = $("sidebar-open");
        if (sbOpenBtn) sbOpenBtn.addEventListener("click", function(){
          var wasOpen = sidebarEl && sidebarEl.classList.contains("open");
          closeMenus();
          if (!wasOpen && sidebarEl){ sidebarEl.classList.add("open"); if (sideOverlayEl) sideOverlayEl.classList.add("show"); }
        });
        var sbCloseBtn = $("sidebar-close");
        if (sbCloseBtn) sbCloseBtn.addEventListener("click", closeMenus);
        if (sideOverlayEl) sideOverlayEl.addEventListener("click", closeMenus);
        var pagesBtn = $("pages-btn");
        if (pagesBtn) pagesBtn.addEventListener("click", function(ev){
          ev.stopPropagation();
          if (pagesPanelEl) pagesPanelEl.classList.toggle("open");
        });
        document.addEventListener("click", function(ev){
          if (pagesPanelEl && pagesPanelEl.classList.contains("open") && !pagesPanelEl.contains(ev.target)) pagesPanelEl.classList.remove("open");
        });
        var menuLinks = document.querySelectorAll("#sidebar a, #pages-panel a");
        for (var mi = 0; mi < menuLinks.length; mi++) menuLinks[mi].addEventListener("click", closeMenus);
        window.addEventListener("hashchange", closeMenus);

        /* ---------- Call page: dial pad ---------- */
        var dialCode = "";
        var dialDisplayEl = $("dial-display");
        function renderDial(){ if (dialDisplayEl) dialDisplayEl.textContent = dialCode || "—"; }
        var padBtns = document.querySelectorAll("[data-digit]");
        for (var pi = 0; pi < padBtns.length; pi++){
          padBtns[pi].addEventListener("click", function(){
            if (dialCode.length < 12) dialCode += this.getAttribute("data-digit");
            renderDial();
          });
        }
        var dialClearBtn = $("dial-clear");
        if (dialClearBtn) dialClearBtn.addEventListener("click", function(){ dialCode = dialCode.slice(0, -1); renderDial(); });
        function dialCall(video){
          if (!dialCode){ toast("Dial a code first — any numbers. Give the same code to the person you are calling."); return; }
          var url = "https://meet.jit.si/320SteppersCall" + dialCode + "#config.disableDeepLinking=true" + (video ? "" : "&config.startWithVideoMuted=true");
          window.open(url, "_blank", "noopener");
        }
        var dialVoiceBtn = $("dial-voice");
        if (dialVoiceBtn) dialVoiceBtn.addEventListener("click", function(){ dialCall(false); });
        var dialVideoBtn = $("dial-video");
        if (dialVideoBtn) dialVideoBtn.addEventListener("click", function(){ dialCall(true); });
        renderDial();

        /* ---------- Purse ---------- */
        function renderPurse(){
          $("purse-credits").textContent = state.credits;
          $("purse-sofi").textContent = "$" + state.sofiCash;
          $("purse-sponsored").textContent = state.sponsored;
          $("purse-donated").textContent = "$" + state.donated;
          $("purse-done").textContent = state.done;
          $("sponsor-count").textContent = state.sponsored;
          $("sponsor-word").textContent = state.sponsored === 1 ? "child" : "children";
          $("sponsor-purse").textContent = state.credits;
          var canSponsor = state.credits >= 300;
          $("sponsor-btn").disabled = !canSponsor;
          $("sponsor-btn-2").disabled = !canSponsor;
          if (typeof renderMembership === "function") renderMembership();
        }
        function earnCredits(n, why){
          state.credits += n; renderPurse();
          if (why) toast("+" + n + " credits — " + why);
        }

        /* ---------- SoFi toggle ---------- */
        var btnNew = $("btn-new"), btnHave = $("btn-have");
        function setSofi(which){
          var isNew = which === "new";
          btnNew.setAttribute("aria-pressed", isNew ? "true" : "false");
          btnHave.setAttribute("aria-pressed", isNew ? "false" : "true");
          $("sofi-new").hidden = !isNew;
          $("sofi-have").hidden = isNew;
        }
        btnNew.addEventListener("click", function(){ setSofi("new"); });
        btnHave.addEventListener("click", function(){ setSofi("have"); });

        /* ---------- Activities ---------- */
        var activities = [
          { id:"watch-video", name:"Watch a 320 Steppers video", desc:"Watch one team performance or story video all the way through, right in the app.", mins:"About 5 min", credits:50, cash:0, band:"Quick" },
          { id:"comment", name:"Comment with encouragement", desc:"Leave a real, kind comment on a Steppers post — the girls read these.", mins:"About 5 min", credits:50, cash:0, band:"Quick" },
          { id:"rate-apps", name:"Rate the family apps", desc:"Download one family app and leave an honest star rating and review.", mins:"About 5 min", credits:50, cash:0, band:"Quick" },
          { id:"post-program", name:"Post the program", desc:"Share a 320 Steppers program post to your own page or story.", mins:"About 5 min", credits:50, cash:0, band:"Quick" },
          { id:"quiz", name:"Scholarship quiz", desc:"Take the short in-app quiz on how the family scholarships work.", mins:"About 5 min", credits:50, cash:0, band:"Quick" },
          { id:"learn-story", name:"Learn the 320 story", desc:"Complete the lesson on Bron's story, the Fallen Soldiers, and the non-violence commitments.", mins:"15–30 min", credits:100, cash:0, band:"Standard" },
          { id:"autism-training", name:"Autism awareness training", desc:"Finish the Everybody Wins module: what autism is and is not, and how inclusive events are run.", mins:"15–30 min", credits:100, cash:0, band:"Standard" },
          { id:"support-video", name:"Record a support video", desc:"Record a short video cheering on the team or standing against gun violence, and post it to your channel.", mins:"15–30 min", credits:100, cash:0, band:"Standard" },
          { id:"mentoring-module", name:"Mentoring module & test", desc:"Complete one mentoring training module and pass its subject test.", mins:"15–30 min", credits:100, cash:0, band:"Standard" },
          { id:"rakuten", name:"Join Rakuten — cashback, no bank account needed", desc:"Cashback activity — no bank account needed. Download Rakuten through the program's referral and complete what's required in the app — make your first purchase through Rakuten. As soon as you do it, you get 300 credits. Your referral also creates funds for the program.", mins:"About 5 min", credits:300, cash:0, band:"Cashback · 300 credits", url:"https://www.rakuten.com/r/EMPERO467", urlName:"Rakuten" },
          { id:"upside", name:"Join Upside — cashback, no bank account needed", desc:"Cashback activity — no bank account needed. Download Upside through the program and complete what's required in the app. When you sign up, enter invite code WNS2G4 where the app asks for a promo code — enter it before you claim any offers — then claim your first gas or food offer and make a first purchase of $10 or more. As soon as you do it, you get 300 credits. Your referral also creates funds for the program.", mins:"About 5 min", credits:300, cash:0, band:"Cashback · 300 credits", url:"https://www.upside.com", urlName:"Upside" },
          { id:"ibotta-fetch", name:"Join Ibotta / Fetch — cashback, no bank account needed", desc:"Cashback activity — no bank account needed. Download Ibotta or Fetch through the program's referral and complete what's required in the app — scan your first receipt. As soon as you do it, you get 300 credits. Your referral also creates funds for the program.", mins:"About 5 min", credits:300, cash:0, band:"Cashback · 300 credits", url:"https://ibotta.onelink.me/iUfE/8cc13c64?friend_code=szqdlcs", urlName:"Ibotta" },
          { id:"sofi-open", name:"Open your SoFi accounts — first time", desc:"New to SoFi? Open free SoFi checking and savings through the program's referral link. The $10 new-member money lands in your own SoFi account — real cash, not credits. First-time members only.", mins:"One-time step", credits:0, cash:10, band:"SoFi step", url:"https://www.sofi.com/invite/coach?gcp=819595d8-81db-41e2-aeb1-b7b16ebc9e87&isAliasGcp=false&siid=a0df5fa8-96c7-45cc-976f-ff45ca553dbf" },
          { id:"sofi-crypto", name:"Load $25 into SoFi crypto", desc:"Open a SoFi crypto account through the referral link and load $25 — a qualifying crypto purchase of $500 within 30 days, on SoFi's live crypto referral terms, is what earns the bonus: SoFi credits $25 in SOFID to your SoFi, and this program adds 1,000 credits — enough to sponsor several children at 300 credits each.", mins:"One-time step", credits:1000, cash:25, band:"SoFi crypto", url:"https://www.sofi.com/invite/coach?gcp=819595d8-81db-41e2-aeb1-b7b16ebc9e87&isAliasGcp=false&siid=a0df5fa8-96c7-45cc-976f-ff45ca553dbf" }
        ];
        var actsEl = $("acts");
        var doneActs = {};
        function actPay(a){
          var payKind = a.cash && a.credits ? "both" : (a.cash ? "cash" : "credits");
          var payLabel = payKind === "both" ? "Pays both — SoFi cash + credits" : (payKind === "cash" ? "Pays SoFi cash" : "Pays credits");
          var valueLabel = payKind === "both" ? "$" + a.cash + " SoFi cash + " + a.credits.toLocaleString() + " credits" : (payKind === "cash" ? "$" + a.cash + " into your SoFi" : "+" + a.credits + " credits");
          var doneLabel = payKind === "both" ? "Completed — $" + a.cash + " SoFi cash and " + a.credits.toLocaleString() + " credits are yours ✓"
            : (payKind === "cash" ? "Completed — $" + a.cash + " SoFi cash is yours ✓" : "Completed — credits added to your purse ✓");
          return { payKind: payKind, payLabel: payLabel, valueLabel: valueLabel, doneLabel: doneLabel };
        }
        function renderActHub(){
          if (!actsEl) return;
          actsEl.innerHTML = "";
          activities.forEach(function(a){
            var p = actPay(a);
            var card = document.createElement("a"); card.className = "act act-link"; card.href = "activity-" + a.id + ".html";
            card.innerHTML = "<h3></h3>" +
              "<div class='meta'><span class='chip'></span><span class='chip " + (p.payKind === "credits" ? "credits" : "pay-" + p.payKind) + "'></span><span class='chip val'></span></div>" +
              "<span class='btn btn-plum'>Open This Activity</span>" +
              "<span class='done-note'></span>";
            card.querySelector("h3").textContent = a.name;
            var chips = card.querySelectorAll(".chip");
            chips[0].textContent = a.band + " · " + a.mins;
            chips[1].textContent = p.payLabel;
            chips[2].textContent = p.valueLabel;
            if (doneActs[a.id]){
              card.classList.add("done");
              var dn = card.querySelector(".done-note");
              dn.textContent = p.doneLabel; dn.style.display = "block";
            }
            actsEl.appendChild(card);
          });
        }
        function renderActivityPage(slug){
          var host = $("activity-detail"); if (!host) return;
          var a = null;
          activities.forEach(function(x){ if (x.id === slug) a = x; });
          if (!a) a = activities[0];
          var p = actPay(a);
          var tagEl = $("activity-tag"); if (tagEl) tagEl.textContent = "Activity · " + a.band;
          var titleEl = $("activity-title"); if (titleEl) titleEl.textContent = a.name;
          host.innerHTML = "";
          var card = document.createElement("div"); card.className = "act";
          card.innerHTML = "<h3></h3><p></p>" +
            "<div class='meta'><span class='chip'></span><span class='chip " + (p.payKind === "credits" ? "credits" : "pay-" + p.payKind) + "'></span><span class='chip val'></span></div>" +
            "<div class='bar'><i></i></div>" +
            "<button class='btn btn-plum act-btn' type='button'>Do This Activity</button>" +
            "<p class='ext-note' style='display:none;margin-top:8px'></p>" +
            "<span class='done-note'></span>";
          card.querySelector("h3").textContent = a.name;
          card.querySelector("p").textContent = a.desc;
          var chips = card.querySelectorAll(".chip");
          chips[0].textContent = a.band + " · " + a.mins;
          chips[1].textContent = p.payLabel;
          chips[2].textContent = p.valueLabel;
          card.querySelector(".done-note").textContent = p.doneLabel;
          var btn = card.querySelector(".act-btn");
          if (a.url){
            var urlName = a.urlName || "SoFi";
            btn.textContent = "Go to " + urlName + " — Through the Program Referral \u2192";
            var extNote = card.querySelector(".ext-note");
            extNote.style.display = "block";
            extNote.textContent = "Opens " + urlName + " in a new tab through the program's referral link. Do the step there, then come back to this tab — this page marks it done and your purse keeps the credit.";
          }
          if (doneActs[a.id]){
            card.classList.add("done");
            btn.style.display = "none";
            card.querySelector(".done-note").style.display = "block";
          }
          btn.addEventListener("click", function(){
            if (!requireMember("do activities")) return;
            if (a.url){ window.open(a.url, "_blank", "noopener"); }
            btn.disabled = true; btn.textContent = "Working…";
            var bar = card.querySelector(".bar"); bar.style.display = "block";
            var fill = bar.querySelector("i"); var pct = 0;
            var iv = setInterval(function(){
              pct += 20; fill.style.width = pct + "%";
              if (pct >= 100){
                clearInterval(iv);
                card.classList.add("done");
                btn.style.display = "none"; bar.style.display = "none";
                card.querySelector(".done-note").style.display = "block";
                doneActs[a.id] = true;
                state.done += 1;
                state.activityLog.push({ who:"You (this visit)", what:a.name, credits:a.credits, cash:a.cash });
                if (a.cash) state.sofiCash += a.cash;
                if (a.credits) state.credits += a.credits;
                renderPurse();
                var bits = [];
                if (a.cash) bits.push("$" + a.cash + " SoFi cash");
                if (a.credits) bits.push("+" + a.credits.toLocaleString() + " credits");
                toast(bits.join(" + ") + " — " + a.name);
                if (typeof renderBackOffice === "function") renderBackOffice();
              }
            }, 220);
          });
          host.appendChild(card);
        }
        renderActHub();

        /* ---------- Sponsor + certificates of appreciation ---------- */
        function renderCertificates(){
          var list = $("cert-list"); if (!list) return;
          list.innerHTML = "";
          var empty = $("certs-empty");
          if (empty) empty.style.display = state.certificates.length ? "none" : "block";
          state.certificates.forEach(function(c){
            var li = document.createElement("li");
            li.innerHTML = "<span class='rid'></span> — <strong>Certificate of Appreciation</strong><br />For sponsoring <span class='cchild'></span> into a 320 Steppers scholarship program · Issued to <span class='cby'></span> · Recorded in Traniece&rsquo;s back office";
            li.querySelector(".rid").textContent = c.no;
            li.querySelector(".cchild").textContent = c.child;
            li.querySelector(".cby").textContent = c.by;
            list.appendChild(li);
          });
        }
        function sponsor(){
          if (!requireMember("sponsor a child")) return;
          if (state.credits < 300) return;
          state.credits -= 300; state.sponsored += 1; state.creditsSpent += 300;
          /* Every sponsorship issues a certificate of appreciation naming the child —
             at every level. It shows in the member's account and is counted in the back office. */
          var childInput = $("sponsor-child");
          var childName = childInput ? childInput.value.replace(/^\s+|\s+$/g, "") : "";
          if (!childName) childName = "a child of the 320 Steppers";
          state.certSeq += 1;
          var certNo = "320-CERT-" + ("000" + state.certSeq).slice(-4);
          var certBy = state.memberName || "You (this visit)";
          state.certificates.push({ no:certNo, child:childName, by:certBy });
          $("cert-by").textContent = certBy;
          $("cert-child-name").textContent = childName;
          $("cert-no").textContent = "Certificate " + certNo + " · One certificate per child sponsored · Recorded in Traniece's back office";
          $("cert").className = "cert show";
          if (childInput) childInput.value = "";
          renderCertificates();
          renderPurse();
          if (typeof renderBackOffice === "function") renderBackOffice();
          toast("You sponsored " + childName + " — certificate of appreciation issued (" + certNo + "). " + state.sponsored + (state.sponsored === 1 ? " child" : " children") + " sponsored so far.");
          go("give");
        }
        if($("sponsor-btn"))$("sponsor-btn").addEventListener("click", sponsor);
        if($("sponsor-btn-2"))$("sponsor-btn-2").addEventListener("click", sponsor);

        /* ---------- Donate ---------- */
        var causeBtns = document.querySelectorAll(".cause-btn");
        function syncCauseBtns(){
          var cur = $("cause").value;
          for (var ci = 0; ci < causeBtns.length; ci++){
            causeBtns[ci].setAttribute("aria-pressed", causeBtns[ci].getAttribute("data-cause") === cur ? "true" : "false");
          }
        }
        for (var cb = 0; cb < causeBtns.length; cb++){
          causeBtns[cb].addEventListener("click", function(){
            $("cause").value = this.getAttribute("data-cause");
            syncCauseBtns();
          });
        }
        if($("cause"))$("cause").addEventListener("change", syncCauseBtns);
        syncCauseBtns();
        var amtBtns = document.querySelectorAll(".amt[data-amt]");
        for (var d = 0; d < amtBtns.length; d++){
          amtBtns[d].addEventListener("click", function(){
            for (var x = 0; x < amtBtns.length; x++) amtBtns[x].setAttribute("aria-pressed","false");
            this.setAttribute("aria-pressed","true");
            state.donateAmt = parseInt(this.getAttribute("data-amt"), 10);
            renderPurse();
          });
        }
        if($("donate-btn"))$("donate-btn").addEventListener("click", function(){
          if (!requireMember("donate")) return;
          var cause = $("cause").value;
          state.donated += state.donateAmt; state.ledgerSeq += 1;
          var rid = "320-RECORD-" + ("000" + state.ledgerSeq).slice(-4);
          state.donations.push({ who:"You (this visit)", cause:cause, amt:state.donateAmt, rid:rid });
          if (typeof renderBackOffice === "function") renderBackOffice();
          var li = document.createElement("li");
          li.innerHTML = "<span class='rid'></span> — <strong></strong> · <span class='amt-lbl'></span><br />Status: <span class='status'>Recorded — send the payment SoFi to SoFi</span> · The sending happens in your SoFi app, outside this one. Follow this record here until it shows Delivered.";
          li.querySelector(".rid").textContent = rid;
          li.querySelector("strong").textContent = cause;
          li.querySelector(".amt-lbl").textContent = "$" + state.donateAmt + " · SoFi-to-SoFi payment";
          $("ledger").insertBefore(li, $("ledger").firstChild);
          $("letter-body").textContent = "Thank you for giving $" + state.donateAmt + " toward " + cause.toLowerCase() + " for the children of the 320 Steppers — a real payment, sent SoFi to SoFi. Because of your donation, this will happen — and your record " + rid + " will show it when it does.";
          $("letter").className = "letter show";
          renderPurse();
          toast("Donation recorded — now send $" + state.donateAmt + " SoFi to SoFi to (478) 352-9749 (" + rid + ")");
        });

        /* ---------- Scholarships ---------- */
        var scholarships = [
          { name:"Dominion Youth & Young Adult Scholarship", from:"Dominion Network", cat:"youth", ages:"Ages 5–21 · guardian consent at every step",
            value:"Awarded in services that build a young creator's future",
            desc:"School first. Enter through your school, train with adult mentors, and learn broadcasting, publishing, and syndication. The award is services in kind — TV carriage, radio airtime, production, training, and a published book. Only scholarship holders receive their own channel and station.",
            req:["Complete the training","Build a catalog of 1,000+ uploads","Grow 10,000+ genuine followers","Keep a clean PG-13 record"] },
          { name:"Dominion Station Partner Scholarship", from:"Dominion Network", cat:"adults", ages:"Adults · creators & professionals",
            value:"Your own TV and radio station, reaching 134 countries",
            desc:"A scholarship-scale opportunity for adults ready to build something of their own: your own station on Dominion Network, training included, your content and masters stay yours. Established creators with a large genuine audience and real viewership may qualify for waived entry — ask through the application.",
            req:["Bring your work and your audience","Complete partner training","Run your station under the PG-13 family standard"] },
          { name:"Stop the Violence — Fallen Soldiers Track", from:"320 Steppers", cat:"320", ages:"Children & families, from anywhere",
            value:"A 320 Steppers scholarship track",
            desc:"Traniece's anti-gun-violence track: learn the 320 story, earn certification, stand up locally, and carry the message — with memorial plaques presented to families who have lost someone. Training and service build your scholarship file.",
            req:["Guardian sign-off for children","Complete the story & stance training","Take part in local observances and events"] },
          { name:"Everybody Wins — Autism Awareness Track", from:"320 Steppers", cat:"320", ages:"Children with autism & their families",
            value:"A 320 Steppers scholarship track",
            desc:"The inclusion track built on Prom 2022: awareness training for families and young mentors, autism-aware events where every participant receives an award, and trained buddies for every child. The guardian is a full participant here, not just a signature.",
            req:["Guardian-led throughout","Complete awareness training","Take part in Everybody Wins events"] },
          { name:"320 Steppers — Channel Track", from:"320 Steppers · Dominion Network", cat:"320", ages:"Girls 4–18 & their families",
            value:"A 320 Steppers scholarship track",
            desc:"Join the team through the program: training, homework expectations, fitness, and performance readiness on Traniece's ladder — and appear on her Dominion channel as you earn your place. Your training record and channel standing build your scholarship file.",
            req:["Guardian sign-off and consent","Climb the training ladder","Earn your place on the channel"] }
        ];
        var scholSel = $("f-schol");
        scholarships.forEach(function(s){
          var o = document.createElement("option"); o.value = s.name; o.textContent = s.name + " — " + s.from;
          scholSel.appendChild(o);
        });
        ["320 Steppers — Stop the Violence: Fallen Soldiers Track","320 Steppers — Everybody Wins: Autism Awareness Track","320 Steppers — Channel Track"].forEach(function(n){
          var exists = false;
          for (var oi = 0; oi < scholSel.options.length; oi++) if (scholSel.options[oi].value === n) exists = true;
          if (!exists){ var o = document.createElement("option"); o.value = n; o.textContent = n; scholSel.appendChild(o); }
        });
        var scholsEl = $("schols");
        function renderSchols(filter){
          scholsEl.innerHTML = "";
          scholarships.forEach(function(s){
            if (filter !== "all" && s.cat !== filter) return;
            var card = document.createElement("article"); card.className = "schol";
            var reqHtml = "";
            s.req.forEach(function(r){ reqHtml += "<li>" + r + "</li>"; });
            card.innerHTML = "<div class='from'></div><h3></h3><div class='value'></div><p></p><ul>" + reqHtml + "</ul>" +
              "<div class='foot'><button class='btn btn-plum' type='button'>Start Application</button><span class='ages'></span></div>";
            card.querySelector(".from").textContent = s.from;
            card.querySelector("h3").textContent = s.name;
            card.querySelector(".value").textContent = s.value;
            card.querySelector("p").textContent = s.desc;
            card.querySelector(".ages").textContent = s.ages;
            card.querySelector("button").addEventListener("click", function(){ startApplication(s.name); });
            scholsEl.appendChild(card);
          });
        }
        renderSchols("all");
        var filterBtns = document.querySelectorAll("[data-filter]");
        for (var f = 0; f < filterBtns.length; f++){
          filterBtns[f].addEventListener("click", function(){
            for (var x = 0; x < filterBtns.length; x++) filterBtns[x].setAttribute("aria-pressed","false");
            this.setAttribute("aria-pressed","true");
            renderSchols(this.getAttribute("data-filter"));
          });
        }
        function startApplication(name){
          scholSel.value = name;
          go("apply");
          toast("Scholarship selected — complete your free application.");
          setTimeout(function(){ var n = $("f-name"); if (n) n.focus(); }, 500);
        }
        var startBtns = document.querySelectorAll(".start-btn");
        for (var s2 = 0; s2 < startBtns.length; s2++){
          startBtns[s2].addEventListener("click", function(){ startApplication(this.getAttribute("data-schol")); });
        }

        /* ---------- Community feed ---------- */
        var storiesData = [
          { img:"assets/traniece.jpg", label:"Traniece" },
          { img:"assets/team.jpg", label:"The Team" },
          { img:"assets/shirt.jpg", label:"Stop the Violence" },
          { img:"assets/prom.jpg", label:"Everybody Wins" },
          { img:"assets/talladega.jpg", label:"Talladega" },
          { img:"assets/plaque.jpg", label:"For Families" }
        ];
        var storiesEl = $("stories");
        storiesData.forEach(function(s){
          var d = document.createElement("div"); d.className = "story-item";
          d.innerHTML = "<div class='ring'><img alt='' /></div><span></span>";
          d.querySelector("img").src = s.img;
          d.querySelector("span").textContent = s.label;
          storiesEl.appendChild(d);
        });
        var feedPosts = [
          { name:"Traniece Porter", meta:"Head of 320 Steppers · Warner Robins", type:"Update", img:"assets/team.jpg",
            text:"Family, this is your app now. Post your wins here, lift each other up here — and when your content is ready, launch it to my channel on Dominion so the world sees what Warner Robins built. Mentoring first. Dance second. Always.",
            likes:32, comments:[{ who:"Coach Princess", text:"Let's go, ladies! 💜" }, { who:"A Proud Guardian", text:"My daughter has grown so much here. Thank you, Traniece." }] },
          { name:"Traniece Porter", meta:"Fallen Soldiers Track", type:"Event", img:"assets/shirt.jpg",
            text:"Stop the Violence. Every name on the Fallen Soldiers shirt was somebody's whole world. Our girls carry this message into every room they enter — that's the work, and it counts toward your scholarship file.",
            likes:47, comments:[{ who:"Team Mom", text:"Bron's name will never be forgotten. 320 forever." }] },
          { name:"320 Steppers", meta:"Everybody Wins Track", type:"Event", img:"assets/prom.jpg",
            text:"Everybody Wins isn't a slogan — at our prom, every single participant receives an award. Families: awareness training for the next prom is open on the activity board.",
            likes:28, comments:[{ who:"Guardian of a Winner", text:"My son still sleeps with his award by the bed. Everybody really does win." }] }
        ];
        var feedEl = $("feed");
        function initials(name){ var p = name.split(" "); return (p[0].charAt(0) + (p.length > 1 ? p[p.length-1].charAt(0) : "")).toUpperCase(); }
        function buildPost(p, isMine){
          var el = document.createElement("article"); el.className = "post";
          var commentsHtml = "";
          p.comments.forEach(function(c){ commentsHtml += "<p><strong></strong> <span></span></p>"; });
          el.innerHTML =
            "<div class='p-head'>" +
              (p.avatar ? "<img class='avatar' alt='' />" : "<div class='avatar ini'></div>") +
              "<div><div class='p-name'></div><div class='p-meta'></div></div>" +
              "<span class='chip p-type'></span>" +
            "</div>" +
            "<p class='p-text'></p>" +
            (p.img ? "<img class='p-img' alt='' />" : "") +
            "<div class='p-actions'>" +
              "<button class='mini-btn like-btn' type='button'>♥ <span class='like-n'></span></button>" +
              "<button class='mini-btn comment-toggle' type='button'>💬 Comments</button>" +
              "<button class='mini-btn launch-btn' type='button'>🚀 Launch to Dominion</button>" +
              "<span class='launch-opts'><button class='mini-btn lo' data-t='TV Channel' type='button'>📺 TV Channel</button><button class='mini-btn lo' data-t='Radio' type='button'>🎙 Radio</button><button class='mini-btn lo' data-t='TV + Radio' type='button'>TV + Radio</button></span>" +
              "<span class='launched-badge'>✓ Launched</span>" +
            "</div>" +
            "<div class='comments'><div class='c-list'>" + commentsHtml + "</div>" +
              "<div class='comment-row'><input type='text' placeholder='Add a kind comment…' aria-label='Add a comment' /><button class='mini-btn c-send' type='button'>Post</button></div>" +
            "</div>";
          el.querySelector(".p-name").textContent = p.name;
          el.querySelector(".p-meta").textContent = p.meta;
          el.querySelector(".p-type").textContent = p.type;
          el.querySelector(".p-text").textContent = p.text;
          if (p.avatar) el.querySelector("img.avatar").src = p.avatar;
          else el.querySelector(".avatar.ini").textContent = initials(p.name);
          if (p.img) el.querySelector("img.p-img").src = p.img;
          var cps = el.querySelectorAll(".c-list p");
          p.comments.forEach(function(c, i){
            if (!cps[i]) return;
            cps[i].querySelector("strong").textContent = c.who;
            cps[i].querySelector("span").textContent = c.text;
          });
          var likeN = el.querySelector(".like-n"); likeN.textContent = p.likes;
          var liked = false;
          el.querySelector(".like-btn").addEventListener("click", function(){
            liked = !liked; likeN.textContent = p.likes + (liked ? 1 : 0);
          });
          var commentsBox = el.querySelector(".comments");
          el.querySelector(".comment-toggle").addEventListener("click", function(){
            commentsBox.className = commentsBox.className.indexOf("show") > -1 ? "comments" : "comments show";
          });
          var cInput = el.querySelector(".comment-row input");
          el.querySelector(".c-send").addEventListener("click", function(){
            var v = cInput.value.replace(/^\s+|\s+$/g, ""); if (!v) return;
            var np = document.createElement("p");
            np.innerHTML = "<strong>You</strong> <span></span>";
            np.querySelector("span").textContent = v;
            el.querySelector(".c-list").appendChild(np);
            cInput.value = "";
            earnCredits(50, "comment posted");
          });
          var launchBtn = el.querySelector(".launch-btn");
          var launchOpts = el.querySelector(".launch-opts");
          var launchedBadge = el.querySelector(".launched-badge");
          launchBtn.addEventListener("click", function(){
            launchOpts.className = "launch-opts show";
            launchBtn.disabled = true; launchBtn.textContent = "Launch to…";
          });
          var loBtns = launchOpts.querySelectorAll(".lo");
          for (var li2 = 0; li2 < loBtns.length; li2++){
            loBtns[li2].addEventListener("click", function(){
              var target = this.getAttribute("data-t");
              launchOpts.className = "launch-opts";
              launchBtn.className = "mini-btn launched"; launchBtn.textContent = "✓ Launched to " + target;
              launchedBadge.textContent = "✓ On Traniece's Dominion " + target + " — she sets its play time in her Administrator";
              launchedBadge.className = "launched-badge show";
              state.launches += 1;
              earnCredits(100, "content launched to Dominion " + target);
              if (typeof renderBackOffice === "function") renderBackOffice();
              toast("Launched to Traniece's Dominion " + target + ".");
            });
          }
          return el;
        }
        feedPosts.forEach(function(p){ feedEl.appendChild(buildPost(p, false)); });
        var typeBtns = document.querySelectorAll(".post-type");
        for (var t = 0; t < typeBtns.length; t++){
          typeBtns[t].addEventListener("click", function(){
            for (var x = 0; x < typeBtns.length; x++) typeBtns[x].setAttribute("aria-pressed","false");
            this.setAttribute("aria-pressed","true");
            state.postType = this.getAttribute("data-type");
          });
        }
        if($("post-btn"))$("post-btn").addEventListener("click", function(){
          var name = $("post-name").value.replace(/^\s+|\s+$/g, "") || "A 320 Member";
          var text = $("post-text").value.replace(/^\s+|\s+$/g, "");
          if (!text){ toast("Write something first — your community wants to hear it."); return; }
          var p = { name:name, meta:"320 Steppers Member · Just now", type:state.postType, text:text, likes:0, comments:[] };
          feedEl.insertBefore(buildPost(p, true), feedEl.firstChild);
          $("post-text").value = "";
          earnCredits(50, "community post");
          toast("Posted to the 320 Community. Launch it to Dominion when you're ready.");
        });

        /* ---------- Connect: members + texting ---------- */
        var members = [
          { name:"Traniece Porter", role:"Head of 320 Steppers · Founder", img:"assets/traniece.jpg", seed:"Welcome to 320 Steppers, family. I'm Traniece — mentoring first, dance second. Tell me what you and your girls need." },
          { name:"Princess Heath-Dawson", role:"Head Coach · DJDS / Triple D", ini:true, seed:"Hey! Coach Princess here. Practice questions, choreography, schedules — ask me here." },
          { name:"Howard Jordan", role:"Fitness Coach · NeveRest Academy", ini:true, seed:"Coach Howard. Fitness training for the team runs through me — let's get stronger together." },
          { name:"Antonio Marshall", role:"Fitness Coach · NeveRest Academy", ini:true, seed:"Coach Antonio here. Conditioning, stretching, staying ready — message me." },
          { name:"320 Community Room", role:"Everyone · group thread", ini:true, seed:"Welcome to the community room! Introduce yourself and tell us where you're stepping from. 💜" }
        ];
        var threads = {};
        var memberListEl = $("member-list");
        members.forEach(function(m){
          threads[m.name] = [{ from:"them", text:m.seed }];
          var li = document.createElement("li");
          var b = document.createElement("button"); b.type = "button";
          b.setAttribute("aria-pressed", m.name === state.chatWith ? "true" : "false");
          b.innerHTML = (m.img ? "<img alt='' />" : "<span class='avatar'></span>") + "<span><span class='m-name'></span><span class='m-role'></span></span>";
          if (m.img) b.querySelector("img").src = m.img;
          else b.querySelector(".avatar").textContent = initials(m.name);
          b.querySelector(".m-name").textContent = m.name;
          b.querySelector(".m-role").textContent = m.role;
          b.addEventListener("click", function(){
            state.chatWith = m.name;
            var btns = memberListEl.querySelectorAll("button");
            for (var i = 0; i < btns.length; i++) btns[i].setAttribute("aria-pressed","false");
            b.setAttribute("aria-pressed","true");
            renderChat();
          });
          li.appendChild(b); memberListEl.appendChild(li);
        });
        function renderChat(){
          $("chat-title").textContent = "Messages — " + state.chatWith;
          var box = $("chat-box"); box.innerHTML = "";
          threads[state.chatWith].forEach(function(msg){
            var d = document.createElement("div");
            d.className = "bubble " + (msg.from === "me" ? "me" : "them");
            d.textContent = msg.text;
            box.appendChild(d);
          });
          box.scrollTop = box.scrollHeight;
        }
        function sendChat(){
          var v = $("chat-input").value.replace(/^\s+|\s+$/g, ""); if (!v) return;
          threads[state.chatWith].push({ from:"me", text:v });
          $("chat-input").value = "";
          renderChat();
        }
        if($("chat-send"))$("chat-send").addEventListener("click", sendChat);
        if($("chat-input"))$("chat-input").addEventListener("keydown", function(e){ if (e.key === "Enter" || e.keyCode === 13) sendChat(); });
        renderChat();

        /* ---------- Connections: family apps ---------- */
        var familyApps = [
          { name:"320 Steppers", desc:"You are here — Traniece Porter's scholarship tracks, community, and channel launching pad.", here:true },
          { name:"Dominion Network", desc:"The family's broadcast network — TV and radio in 134 countries. Where 320 content launches, and where the big scholarships live." },
          { name:"HIIYAH", desc:"The family's communications app. 320 Steppers texting, voice, video, and live run on HIIYAH's WebRTC-over-Jitsi protocols." },
          { name:"PMI God's Eye", desc:"The device, the test, and the community — home of the $20,000 God's Eye Scholarship." },
          { name:"OPS Juniors", desc:"For ages 4–13: the Blockchain and Mindset books and the activity game — where the youngest scholars start." },
          { name:"FinSwap", desc:"Financial literacy and your own self-custody wallet — the apps track for generating funds and building savings." },
          { name:"Excalibur Line", desc:"Careers and contracts rising with the Fort Valley factory and Rail Academy, launching 2027." },
          { name:"Clear Magic Mall", desc:"The family marketplace — where the Stop the Violence and Fallen Soldiers shirts sell through F.L.B Design." },
          { name:"Omni Rides", desc:"Ride and drive as a business — partners keep more here, and awards spend across the family." },
          { name:"Sleep Over", desc:"Stay and host as an owner — the family's hospitality app, connected to the same awards system." }
        ];
        var appsEl = $("apps-grid");
        familyApps.forEach(function(a){
          var card = document.createElement("div"); card.className = "app-card";
          card.innerHTML = "<h3></h3><p></p>" + (a.here ? "<span class='here'>● You are in this app</span>" : "<a class='btn btn-ghost' target='_blank' rel='noopener' href='https://energysc.org/apps.html' style='align-self:flex-start'>Open in the Family Apps</a>");
          card.querySelector("h3").textContent = a.name;
          card.querySelector("p").textContent = a.desc;
          appsEl.appendChild(card);
        });

        /* ---------- Membership sign-up ---------- */
        var memberForm = $("member-form"), memberMsg = $("member-msg");
        memberForm.addEventListener("submit", function(e){
          e.preventDefault();
          var mName = $("m-name").value.replace(/^\s+|\s+$/g, "");
          var mContact = $("m-contact").value.replace(/^\s+|\s+$/g, "");
          if (!mName || !mContact){
            memberMsg.textContent = "Please add your name and an email or phone — that is your membership account.";
            memberMsg.className = "form-msg err"; return;
          }
          if (!$("m-agree").checked){
            memberMsg.textContent = "Please check the box to accept the sign-up agreement — it includes the membership levels and what each one requires.";
            memberMsg.className = "form-msg err"; return;
          }
          state.isMember = true; state.memberName = mName;
          memberMsg.textContent = "Welcome, " + mName + " — your membership account is open at Silver. Activities, sponsorship, donations, and tickets are now open to you. Raise up: Gold takes 1,000 credits spent sponsoring children plus $100 in donations.";
          memberMsg.className = "form-msg ok";
          renderMembership();
          if (typeof renderBackOffice === "function") renderBackOffice();
          if (typeof renderWatchGate === "function") renderWatchGate();
          toast("Membership open — you are a Silver member. Welcome to 320 Steppers.");
        });

        /* ---------- Application form ---------- */
        var form = $("apply-form"), msg = $("form-msg");
        function showMsg(text, ok){
          msg.textContent = text;
          msg.className = "form-msg " + (ok ? "ok" : "err");
        }
        form.addEventListener("submit", function(e){
          e.preventDefault();
          var name = $("f-name").value.replace(/^\s+|\s+$/g, "");
          var age = parseInt($("f-age").value, 10);
          var contact = $("f-contact").value.replace(/^\s+|\s+$/g, "");
          var statement = $("f-statement").value.replace(/^\s+|\s+$/g, "");
          var guardian = $("f-guardian").value.replace(/^\s+|\s+$/g, "");
          var sign = $("f-sign").value.replace(/^\s+|\s+$/g, "");
          var consent = $("f-consent").checked;
          if (!name || isNaN(age) || !contact || !statement){
            showMsg("Please complete your name, age, contact, and your one-paragraph statement — every part of the merit file matters.", false); return;
          }
          if (age < 18 && (!guardian || !sign)){
            showMsg("For anyone under 18, the guardian's name and the guardian's typed sign-off are required — a child participates only with their guardian's sign-off.", false); return;
          }
          if (!consent){
            showMsg("Please check the sign-off box to complete the application.", false); return;
          }
          state.lastApplication = { name:name, age:age, contact:contact, scholarship:scholSel.value, statement:statement, guardian:guardian || name, sign:sign || name };
          if (!state.isMember){ state.isMember = true; state.memberName = guardian || name; renderMembership(); }
          $("dl-summary").disabled = false;
          state.applications += 1;
          if (typeof renderBackOffice === "function") renderBackOffice();
          showMsg("Application started for " + name + " — " + scholSel.value + ". It joins the program's review queue, where applications are sorted for approval under Traniece's team. Download your summary below to keep your copy.", true);
          toast("Free application submitted — welcome to 320 Steppers.");
        });
        if($("dl-summary"))$("dl-summary").addEventListener("click", function(){
          var a = state.lastApplication; if (!a) return;
          var text = "320 STEPPERS — SCHOLARSHIP APPLICATION SUMMARY\n" +
            "==============================================\n" +
            "Participant: " + a.name + " (age " + a.age + ")\n" +
            "Contact: " + a.contact + "\n" +
            "Scholarship / track: " + a.scholarship + "\n" +
            "Guardian: " + a.guardian + "\n" +
            "Guardian sign-off (typed signature): " + a.sign + "\n\n" +
            "Statement of purpose:\n" + a.statement + "\n\n" +
            "Joining is free. Scholarships are earned and judged on merit.\n" +
            "320 Steppers · Headed by Traniece Porter · Warner Robins, Georgia\n" +
            "An Omni-Present Solutions family app\n";
          var blob = new Blob([text], { type:"text/plain" });
          var url = URL.createObjectURL(blob);
          var link = document.createElement("a");
          link.href = url; link.download = "320-steppers-application.txt";
          document.body.appendChild(link); link.click();
          document.body.removeChild(link);
          setTimeout(function(){ URL.revokeObjectURL(url); }, 2000);
        });

        /* ---------- Install ---------- */
        var installBtns = document.querySelectorAll(".install-btn");
        for (var ib = 0; ib < installBtns.length; ib++){
          installBtns[ib].addEventListener("click", function(){
            var pop = $("install-pop");
            pop.className = pop.className.indexOf("show") > -1 ? "" : "show";
          });
        }

        /* ---------- Back to top (the one floating helper) ---------- */
        var toTopBtn = $("to-top");
        window.addEventListener("scroll", function(){
          toTopBtn.className = window.scrollY > 600 ? "show" : "";
        }, { passive:true });
        toTopBtn.addEventListener("click", function(){
          var reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
          window.scrollTo({ top:0, behavior: reduce ? "auto" : "smooth" });
        });
        if($("install-close"))$("install-close").addEventListener("click", function(){ $("install-pop").className = ""; });

        /* ---------- Studio: TV shortcut + podcast recording ---------- */
        if($("tv-make"))$("tv-make").addEventListener("click", function(){
          for (var x = 0; x < typeBtns.length; x++){
            var on = typeBtns[x].getAttribute("data-type") === "TV Video";
            typeBtns[x].setAttribute("aria-pressed", on ? "true" : "false");
            if (on) state.postType = "TV Video";
          }
          var c = document.querySelector(".composer");
          if (c) c.scrollIntoView({ behavior:"smooth", block:"center" });
          setTimeout(function(){ $("post-text").focus(); }, 500);
          toast("TV Video selected — compose your visual post above.");
        });
        var mediaRecorder = null, audioChunks = [], podAudio = $("pod-audio"), podStatus = $("pod-status"), recBtn = $("pod-rec"), isRec = false;
        recBtn.addEventListener("click", function(){
          if (isRec && mediaRecorder){ mediaRecorder.stop(); return; }
          if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia || typeof MediaRecorder === "undefined"){
            podStatus.textContent = "This browser can't record here — no problem: write the episode up below and launch it, then record it in the studio. The launch is what counts.";
            return;
          }
          navigator.mediaDevices.getUserMedia({ audio:true }).then(function(stream){
            audioChunks = [];
            mediaRecorder = new MediaRecorder(stream);
            mediaRecorder.ondataavailable = function(e){ if (e.data && e.data.size) audioChunks.push(e.data); };
            mediaRecorder.onstop = function(){
              isRec = false; recBtn.textContent = "● Record Podcast";
              var blob = new Blob(audioChunks, { type:"audio/webm" });
              podAudio.src = URL.createObjectURL(blob);
              podAudio.style.display = "block";
              podStatus.textContent = "Recorded. Play it back above — if it sounds like you, launch it to Dominion Radio.";
              stream.getTracks().forEach(function(tr){ tr.stop(); });
            };
            mediaRecorder.start();
            isRec = true; recBtn.textContent = "■ Stop Recording";
            podStatus.textContent = "Recording… speak your piece, then tap Stop Recording.";
          }).catch(function(){
            podStatus.textContent = "Microphone wasn't allowed here — write the episode up below and launch it instead. The launch is what counts.";
          });
        });
        if($("pod-launch"))$("pod-launch").addEventListener("click", function(){
          var title = $("pod-title").value.replace(/^\s+|\s+$/g, "");
          var desc = $("pod-desc").value.replace(/^\s+|\s+$/g, "");
          if (!title){ toast("Give your podcast episode a title first."); return; }
          var who = $("post-name").value.replace(/^\s+|\s+$/g, "") || "A 320 Member";
          var p = { name:who, meta:"320 Radio · Podcast · Just now", type:"Radio Podcast",
            text:"🎙 " + title + (desc ? " — " + desc : "") + " · Launched to Traniece's Dominion Radio, where she sets its play time.",
            likes:0, comments:[] };
          feedEl.insertBefore(buildPost(p, true), feedEl.firstChild);
          state.launches += 1;
          earnCredits(100, "podcast launched to Dominion Radio");
          if (typeof renderBackOffice === "function") renderBackOffice();
          toast("Podcast launched to Traniece's Dominion Radio.");
        });

        /* ---------- Administrator: her content + schedule ---------- */
        var adminItems = [
          { title:"320 Steppers — Team Introduction", kind:"TV", img:"assets/team.jpg", note:"The team's welcome piece for the channel — who the Steppers are and what 320 means." },
          { title:"Stop the Violence — Traniece's Message", kind:"TV", img:"assets/shirt.jpg", note:"Her anti-gun-violence message and the Fallen Soldiers story, told by Traniece." },
          { title:"Everybody Wins — Prom Highlights", kind:"TV", img:"assets/prom.jpg", note:"Prom highlights from Autism Awareness Month — every participant received an award." },
          { title:"Prepare for the Unexpected — Radio Talk", kind:"Radio", img:"", note:"Traniece's motto as a radio talk segment for Dominion Radio." },
          { title:"Fallen Soldiers Remembrance — Radio", kind:"Radio", img:"", note:"The names, the families, and the plaques — a remembrance segment for radio." },
          { title:"Talladega — Main Stage Story", kind:"TV", img:"assets/talladega.jpg", note:"How a Warner Robins mentoring team reached the Talladega main stage, October 2, 2022." }
        ];
        var DAYS = ["Monday","Tuesday","Wednesday","Thursday","Friday","Saturday","Sunday","Daily"];
        var TIMES = ["6:00 AM","9:00 AM","12:00 PM","3:00 PM","6:00 PM","8:00 PM"];
        var schedule = [];
        function renderSchedule(){
          var list = $("schedule-list"); list.innerHTML = "";
          $("schedule-empty").style.display = schedule.length ? "none" : "block";
          schedule.forEach(function(s){
            var li = document.createElement("li");
            li.innerHTML = "<span class='rid'></span> — <strong></strong><br />Plays: <span class='status'></span>";
            li.querySelector(".rid").textContent = s.kind === "Radio" ? "🎙 RADIO" : "📺 TV";
            li.querySelector("strong").textContent = s.title;
            li.querySelector(".status").textContent = s.day + " · " + s.time;
            list.appendChild(li);
          });
        }
        var adminList = $("admin-list");
        adminItems.forEach(function(item){
          var box = document.createElement("div"); box.className = "admin-item";
          box.innerHTML =
            (item.img ? "<img alt='' />" : "") +
            "<h4></h4>" +
            "<span class='chip'></span>" +
            "<p></p>" +
            "<div class='edit-box'>" +
              "<input type='text' aria-label='Edit title' />" +
              "<textarea aria-label='Edit description'></textarea>" +
              "<button class='mini-btn save-edit' type='button'>Save Changes</button>" +
            "</div>" +
            "<div class='sched-row'>" +
              "<button class='mini-btn edit-btn' type='button'>✎ Edit</button>" +
              "<select class='day-sel' aria-label='Play day'></select>" +
              "<select class='time-sel' aria-label='Play time'></select>" +
              "<button class='mini-btn set-time' type='button'>Set Play Time</button>" +
            "</div>";
          if (item.img) box.querySelector("img").src = item.img;
          var titleEl = box.querySelector("h4"); titleEl.textContent = item.title;
          box.querySelector(".chip").textContent = item.kind === "Radio" ? "🎙 Dominion Radio" : "📺 Dominion TV";
          var noteEl = box.querySelector("p"); noteEl.textContent = item.note;
          var daySel = box.querySelector(".day-sel"), timeSel = box.querySelector(".time-sel");
          DAYS.forEach(function(dy){ var o = document.createElement("option"); o.value = dy; o.textContent = dy; daySel.appendChild(o); });
          TIMES.forEach(function(tm){ var o = document.createElement("option"); o.value = tm; o.textContent = tm; timeSel.appendChild(o); });
          var editBox = box.querySelector(".edit-box");
          var editTitle = editBox.querySelector("input"), editNote = editBox.querySelector("textarea");
          box.querySelector(".edit-btn").addEventListener("click", function(){
            editTitle.value = item.title; editNote.value = item.note;
            editBox.className = editBox.className.indexOf("show") > -1 ? "edit-box" : "edit-box show";
          });
          box.querySelector(".save-edit").addEventListener("click", function(){
            var nt = editTitle.value.replace(/^\s+|\s+$/g, ""), nn = editNote.value.replace(/^\s+|\s+$/g, "");
            if (nt) item.title = nt;
            item.note = nn;
            titleEl.textContent = item.title; noteEl.textContent = item.note;
            editBox.className = "edit-box";
            toast("Saved — her channel carries the updated version.");
          });
          box.querySelector(".set-time").addEventListener("click", function(){
            schedule.push({ kind:item.kind, day:daySel.value, time:timeSel.value, title:item.title });
            renderSchedule();
            toast("Scheduled: " + item.title + " — " + daySel.value + " " + timeSel.value + " (" + item.kind + ")");
          });
          adminList.appendChild(box);
        });
        renderSchedule();

        /* ---------- Back office: live dashboard from this app ---------- */
        function renderBackOffice(){
          var roster = members.length; /* her team & coaches on the roster */
          $("bo-logins").textContent = roster + (state.done > 0 || state.donations.length > 0 ? 1 : 0);
          $("bo-donors").textContent = state.donations.length;
          $("bo-donated").textContent = "$" + state.donated;
          $("bo-acts").textContent = state.done;
          $("bo-apps").textContent = state.applications;
          $("bo-apps2").textContent = state.applications;
          $("bo-launches").textContent = state.launches;
          $("bo-sponsored").textContent = state.sponsored;
          $("bo-certs").textContent = state.certificates.length;
          var certListEl = $("bo-cert-list"); certListEl.innerHTML = "";
          $("bo-certs-empty").style.display = state.certificates.length ? "none" : "block";
          state.certificates.forEach(function(c){
            var li = document.createElement("li");
            li.innerHTML = "<span class='rid'></span> — <strong>Certificate of Appreciation</strong><br /><span class='cby'></span> sponsored <span class='cchild'></span> · shown in the sponsor&rsquo;s member account";
            li.querySelector(".rid").textContent = c.no;
            li.querySelector(".cby").textContent = c.by;
            li.querySelector(".cchild").textContent = c.child;
            certListEl.appendChild(li);
          });
          $("bo-sched").textContent = schedule.length;
          var boLvl = LEVELS[levelIndex()];
          $("bo-mem-level").textContent = state.isMember ? (boLvl.name + (state.memberName ? " — " + state.memberName : "")) : "Guest — no membership yet";
          $("bo-mem-spent").textContent = state.creditsSpent.toLocaleString();
          $("bo-mem-donated").textContent = "$" + state.donated.toLocaleString();
          $("bo-mem-sponsored").textContent = state.sponsored;
          var dl = $("bo-donations"); dl.innerHTML = "";
          $("bo-donations-empty").style.display = state.donations.length ? "none" : "block";
          state.donations.forEach(function(dn){
            var li = document.createElement("li");
            li.innerHTML = "<span class='rid'></span> — <strong></strong><br /><span class='dwho'></span> · <span class='damt'></span> · Status: <span class='status'>Received — in progress</span>";
            li.querySelector(".rid").textContent = dn.rid;
            li.querySelector("strong").textContent = dn.cause;
            li.querySelector(".dwho").textContent = dn.who;
            li.querySelector(".damt").textContent = "$" + dn.amt + " · SoFi-to-SoFi payment";
            dl.appendChild(li);
          });
          var al = $("bo-activities"); al.innerHTML = "";
          $("bo-activities-empty").style.display = state.activityLog.length ? "none" : "block";
          state.activityLog.forEach(function(a){
            var li = document.createElement("li");
            li.innerHTML = "<strong></strong> — <span class='awhat'></span> · <span class='status'></span>";
            li.querySelector("strong").textContent = a.who;
            li.querySelector(".awhat").textContent = a.what;
            var abits = [];
            if (a.cash) abits.push("$" + a.cash + " SoFi cash");
            if (a.credits) abits.push("+" + a.credits.toLocaleString() + " credits");
            li.querySelector(".status").textContent = abits.join(" + ");
            al.appendChild(li);
          });
          $("bo-tickets-n").textContent = state.tickets.length;
          $("bo-tickets-total").textContent = "$" + ticketTotal();
          var tl = $("bo-tickets"); tl.innerHTML = "";
          $("bo-tickets-empty").style.display = state.tickets.length ? "none" : "block";
          state.tickets.forEach(function(t){
            var li = document.createElement("li");
            li.innerHTML = "<span class='rid'></span> — <strong></strong><br /><span class='twho'></span> · <span class='ttype'></span> · <span class='ttot'></span> · Status: <span class='status'>Recorded — payment SoFi to SoFi, sent offline</span>";
            li.querySelector(".rid").textContent = t.rid;
            li.querySelector("strong").textContent = t.event;
            li.querySelector(".twho").textContent = t.who;
            li.querySelector(".ttype").textContent = t.type + " × " + t.qty;
            li.querySelector(".ttot").textContent = "$" + t.total;
            tl.appendChild(li);
          });
          $("bo-enroll-n").textContent = state.enrollments.length;
          var enl = $("bo-enrollments"); enl.innerHTML = "";
          $("bo-enrollments-empty").style.display = state.enrollments.length ? "none" : "block";
          state.enrollments.forEach(function(en){
            var li = document.createElement("li");
            li.innerHTML = "<span class='rid'></span> — <strong></strong><br /><span class='ewho'></span> · <span class='eparty'></span> · Status: <span class='status'>Enrolled — place held</span>";
            li.querySelector(".rid").textContent = en.rid;
            li.querySelector("strong").textContent = en.event;
            li.querySelector(".ewho").textContent = en.who;
            li.querySelector(".eparty").textContent = "Party of " + en.party;
            enl.appendChild(li);
          });
          $("bo-vendors-n").textContent = state.vendors.length;
          var vl = $("bo-vendors"); vl.innerHTML = "";
          $("bo-vendors-empty").style.display = state.vendors.length ? "none" : "block";
          state.vendors.forEach(function(v){
            var li = document.createElement("li");
            li.innerHTML = "<span class='rid'></span> — <strong></strong><br /><span class='vmeta'></span><br />Status: <span class='status'>On the vendor list — to be confirmed</span>";
            li.querySelector(".rid").textContent = v.rid;
            li.querySelector("strong").textContent = v.biz + " (" + v.who + ")";
            li.querySelector(".vmeta").textContent = v.kind + " · " + v.eventName;
            vl.appendChild(li);
          });
          var pl = $("bo-people"); pl.innerHTML = "";
          members.forEach(function(m){
            var li = document.createElement("li");
            li.innerHTML = "<span><span class='m-name'></span><span class='m-role'></span></span><span class='status' style='font-weight:700;color:var(--good)'>● In</span>";
            li.querySelector(".m-name").textContent = m.name;
            li.querySelector(".m-role").textContent = m.role;
            pl.appendChild(li);
          });
        }

        /* ---------- Her assistant: the mini Goddess (admin side, her scope only) ---------- */
        var gLog = $("goddess-log");
        function gSay(who, text, links){
          var d = document.createElement("div");
          d.className = "bubble " + (who === "me" ? "me" : "them");
          d.textContent = text;
          if (links && links.length){
            var row = document.createElement("div");
            row.className = "bubble-nav";
            links.forEach(function(L){
              if (L.url){
                var a = document.createElement("a");
                a.className = "bubble-go" + (L.gold ? " gold" : "");
                a.textContent = L.label;
                a.href = L.url; a.target = "_blank"; a.rel = "noopener";
                row.appendChild(a);
              } else {
                var b = document.createElement("button");
                b.type = "button";
                b.className = "bubble-go" + (L.gold ? " gold" : "");
                b.textContent = L.label;
                b.addEventListener("click", function(){ go(L.view, L.section); });
                row.appendChild(b);
              }
            });
            d.appendChild(row);
          }
          gLog.appendChild(d);
          gLog.scrollTop = gLog.scrollHeight;
          if (who !== "me" && $("goddess-speak").checked && window.speechSynthesis){
            try { var u = new SpeechSynthesisUtterance(text); window.speechSynthesis.cancel(); window.speechSynthesis.speak(u); } catch(e){}
          }
        }
        function goddessAnswer(qRaw){
          var q = qRaw.toLowerCase();
          if (/(pay|send|wire|transfer|cash out)/.test(q) && /(donor|member|child|them|money|payment)/.test(q)){
            return "That one stays offline and stays with you and Jay — payments are handled by escrow or by Jay sending directly. I track the numbers; I never move money. If you'd like, I can pull the exact figures a payment would be based on.";
          }
          if (/approv/.test(q)){
            return "Approvals stay with you — and anything flagged goes to Jay's pile. I can line the items up for you: right now there are " + state.applications + " application(s) in the review queue from this visit.";
          }
          if (/summar|numbers|how (are|is)|dashboard|overview/.test(q)){
            return "Here's your office, Traniece: " + state.donations.length + " donation(s) totaling $" + state.donated + " in SoFi-to-SoFi payments · " + state.tickets.length + " event ticket purchase(s) totaling $" + ticketTotal() + " · " + state.done + " activities completed · " + state.sponsored + " child(ren) sponsored by activities · " + state.certificates.length + " certificate(s) of appreciation issued · " + state.applications + " application(s) started · " + state.launches + " piece(s) of content launched to Dominion · " + schedule.length + " play time(s) set on your TV & radio schedule.";
          }
          if (/donat|donor|gave|gift/.test(q)){
            if (!state.donations.length) return "No donations recorded yet in this visit. The moment one is recorded on the Sponsor & Donate page, it lands in your back office with the donor, the cause, and its record number — and I'll read it back to you here.";
            var parts = [];
            state.donations.forEach(function(dn){ parts.push(dn.who + " gave $" + dn.amt + " (SoFi to SoFi) to " + dn.cause + " (" + dn.rid + ")"); });
            return "On the record: " + parts.join(" · ") + ". Total: $" + state.donated + " in real SoFi-to-SoFi payments — donations are never credits. Every one is tracked to delivery, and each donor gets a letter of appreciation signed by the children.";
          }
          if (/activit|doing|participat/.test(q)){
            if (!state.activityLog.length) return "Nobody has completed an activity yet in this visit. Activities are the engine — every finished one pays credits, and guardians sponsor children by doing them. Completed activities appear in your back office by person, the moment they're done.";
            var seen = {};
            state.activityLog.forEach(function(a){ seen[a.who] = (seen[a.who] || 0) + 1; });
            var out = [];
            for (var k in seen) out.push(k + " — " + seen[k] + " activit" + (seen[k] === 1 ? "y" : "ies"));
            return "Doing the activities right now: " + out.join(" · ") + ". Latest: " + state.activityLog[state.activityLog.length - 1].what + ".";
          }
          if (/draft|reply|thank|letter|message/.test(q)){
            var last = state.donations[state.donations.length - 1];
            if (last) return "Here's a draft for your approval — nothing sends until you say so: \"Thank you for standing with the 320 Steppers. Your $" + last.amt + " donation toward " + last.cause.toLowerCase() + " is on the record (" + last.rid + "), and the children will sign your letter of appreciation themselves. — Traniece\" Want it warmer, shorter, or with a practice update added?";
            return "Here's a draft for your approval — nothing sends until you say so: \"Family, thank you for standing with the 320 Steppers. Mentoring first, dance second — and because of you, our girls keep stepping. — Traniece\" Tell me who it's for and I'll shape it to them.";
          }
          if (/attention|need|next|should i|to do/.test(q)){
            var bits = [];
            if (state.applications > 0) bits.push(state.applications + " application(s) waiting in your review queue");
            if (schedule.length === 0) bits.push("no play times set yet — your Administrator can fix that in a minute");
            if (state.donations.length > 0) bits.push(state.donations.length + " donation(s) to acknowledge with letters");
            if (!bits.length) return "Nothing is pressing, Traniece. Your queue is clear in this visit. A good next step: set this week's play times in your Administrator, so your TV and radio run themselves.";
            return "On your plate: " + bits.join(" · ") + ". Start wherever you like — I'll walk with you.";
          }
          if (/schedule|play time|tv|radio|channel|content|edit/.test(q)){
            return "Your channel lives in your Administrator — the gold door at the top of this office. There you edit your own content and set play times for your TV channel and your radio. So far " + schedule.length + " play time(s) are set. It opens your channel only — not the whole Dominion Network.";
          }
          if (/alonde|homeless|blanket|feeding/.test(q)){
            return "Alonde's program, Traniece: your daughter feeds the homeless through 320 Steppers — hamburgers and hot dogs served fresh at her feeding days, and warm blankets for neighbors to take along. Her spotlight is live on her own page in the app, her full Q&A sheet is on the Questions page, her program sponsor levels ($25 / $50 / $100 / $250+) are on her page, a copy-ready donate message is on the Promote page, and her two free community feedings — Wed Dec 9, 6–8 PM at The Department Venues in Warner Robins, and Fri Dec 11, 6–8 PM at The Community Center in Pineview — lead the Events board with free enrollment. Donations for her program are recorded on the Donate page, SoFi to SoFi.";
          }
          if (/sponsor|certificate/.test(q)){
            return "Sponsorship runs on activities, never cash and never votes: " + state.sponsored + " child(ren) sponsored so far by activities, at 300 credits each — and credits do nothing else. Every sponsorship issues a certificate of appreciation naming the child: " + state.certificates.length + " certificate(s) issued so far, each listed in the sponsor's member account and counted right here in your back office. Uniforms, trips, and every other cause are donations: real payments sent SoFi to SoFi. Every activity a guardian finishes is in your back office by name.";
          }
          if (/ticket|event/.test(q)){
            if (!state.tickets.length) return "No event tickets recorded yet in this visit. Ticket purchases from the Events & Tickets pages land here with the buyer, the event, the ticket type, and the record number — each one a real-money purchase the buyer pays SoFi to SoFi, with the sending handled offline.";
            var tp = [];
            state.tickets.forEach(function(t){ tp.push(t.who + " — " + t.qty + " × " + t.type + " for " + t.event + " ($" + t.total + ", " + t.rid + ")"); });
            return "Tickets on the record: " + tp.join(" · ") + ". Total: $" + ticketTotal() + " in real-money ticket purchases — buyers send from their SoFi to the program's SoFi, and the sending stays offline.";
          }
          return "I'm here inside your office, Traniece — your content, your back office, your channel. Ask me to summarize your numbers, read back donations, say who's doing activities, draft a reply, or tell you what needs attention. Approvals, sends, and money stay with you and Jay.";
        }
        function gLinksFor(qRaw){
          var q = qRaw.toLowerCase();
          if (/schedule|play time|tv|radio|channel|content|edit/.test(q)) return [navTo("Open Your Administrator", "admin", null, true)];
          if (/alonde|homeless|blanket|feeding/.test(q)) return [navTo("Alonde's Spotlight", "alonde", null, true), navTo("Donate to Her Program", "donate"), navTo("Feedings on the Events Board", "events"), navTo("Sponsor & Donate", "give")];
          if (/donat|donor|gave|gift|sponsor|certificate/.test(q)) return [navTo("Open Sponsor & Donate", "give", null, true)];
          if (/ticket|event/.test(q)) return [navTo("Open Events & Tickets", "events", null, true)];
          if (/activit|doing|participat/.test(q)) return [navTo("Open the Activity Board", "activities", null, true)];
          if (/summar|numbers|dashboard|overview|attention|need|next|should i|to do/.test(q)) return [navTo("Open Your Administrator", "admin")];
          return null;
        }
        function goddessAsk(text){
          var q = (text || "").replace(/^\s+|\s+$/g, "");
          if (!q) return;
          gSay("me", q);
          setTimeout(function(){ gSay("her", goddessAnswer(q), gLinksFor(q)); }, 350);
        }
        gSay("her", "Traniece, I'm your assistant — the Goddess, in miniature, for this app. I watch your back office so you don't have to do everything by yourself — and when an answer lives on another page, my buttons take you straight to it. Talk to me, or tap one of the questions below.");
        if($("goddess-send"))$("goddess-send").addEventListener("click", function(){ goddessAsk($("goddess-input").value); $("goddess-input").value = ""; });
        if($("goddess-input"))$("goddess-input").addEventListener("keydown", function(e){ if (e.key === "Enter" || e.keyCode === 13){ goddessAsk(this.value); this.value = ""; } });
        var gqBtns = document.querySelectorAll(".gq");
        for (var gi = 0; gi < gqBtns.length; gi++){
          gqBtns[gi].addEventListener("click", function(){ goddessAsk(this.getAttribute("data-q")); });
        }
        var rec = null;
        var SR = window.SpeechRecognition || window.webkitSpeechRecognition;
        if($("goddess-mic"))$("goddess-mic").addEventListener("click", function(){
          if (!SR){ toast("Voice isn't available in this browser — type your question and she'll answer."); return; }
          if (rec){ rec.stop(); rec = null; this.textContent = "🎙 Talk"; return; }
          rec = new SR(); rec.lang = "en-US";
          var btn = this; btn.textContent = "● Listening…";
          rec.onresult = function(ev){
            var said = ev.results[0][0].transcript;
            btn.textContent = "🎙 Talk"; rec = null;
            goddessAsk(said);
          };
          rec.onend = function(){ btn.textContent = "🎙 Talk"; rec = null; };
          rec.onerror = function(){ btn.textContent = "🎙 Talk"; rec = null; };
          rec.start();
        });

        /* ---------- Discreet Goddess presence: public side — she navigates, not just answers ---------- */
        var pubLog = $("goddess-pub-log");
        var DONATE_LINK = null;
        function navTo(label, view, section, gold){ return { label: label, view: view, section: section || null, gold: !!gold }; }
        function navOut(label, url, gold){ return { label: label, url: url, gold: !!gold }; }
        DONATE_LINK = navTo("♥ Donate to Alonde — Feed the Homeless", "donate", null, true);
        function closePop(){ $("goddess-pop").className = ""; }
        function pubSay(who, text, links){
          var d = document.createElement("div");
          d.className = "bubble " + (who === "me" ? "me" : "them");
          d.textContent = text;
          if (links && links.length){
            var row = document.createElement("div");
            row.className = "bubble-nav";
            links.forEach(function(L){
              if (L.url){
                var a = document.createElement("a");
                a.className = "bubble-go" + (L.gold ? " gold" : "");
                a.textContent = L.label;
                a.href = L.url; a.target = "_blank"; a.rel = "noopener";
                row.appendChild(a);
              } else {
                var b = document.createElement("button");
                b.type = "button";
                b.className = "bubble-go" + (L.gold ? " gold" : "");
                b.textContent = L.label;
                b.addEventListener("click", function(){ closePop(); go(L.view, L.section); });
                row.appendChild(b);
              }
            });
            d.appendChild(row);
          }
          pubLog.appendChild(d);
          pubLog.scrollTop = pubLog.scrollHeight;
        }
        /* destination matcher: turns "take me to…" / "where is…" into a page */
        function destFor(q){
          if (/homeless|feed(ing)? the|blanket/.test(q)) return { say: "Alonde's program feeds the homeless — hamburgers, hot dogs, and warm blankets, through 320 Steppers. Donations are recorded on the Donate page. Tap below and I'll take you there.", links: [DONATE_LINK, navTo("See Her Spotlight", "alonde")] };
          if (/rall(y|ies)|feeding|community meal/.test(q)) return { say: "Alonde's free community feedings lead the Events & Tickets board — tap below and I'll take you right to them. Enroll free on either one to save your place.", links: [navTo("Take Me to the Feedings", "events", null, true)] };
          if (/scholarship/.test(q)) return { say: "The Dominion TV and radio scholarships live on one board here — with Traniece's three tracks. Tap below and I'll take you straight there.", links: [navTo("Take Me to Scholarships", "scholarships", null, true), navTo("Start the Free Application", "apply")] };
          if (/apply|application|enroll in/.test(q)) return { say: "One free application starts any scholarship or track — for a child, the guardian fills it in and signs off. Tap below and I'll take you to it.", links: [navTo("Take Me to the Application", "apply", null, true)] };
          if (/join|sign up|sign-up|member|membership/.test(q)) return { say: "Joining is free and it's step one for everything — you start as a Silver member. Tap below and I'll take you to the sign-up.", links: [navTo("Take Me to Membership — Free", "membership", null, true)] };
          if (/activit|credit|purse|earn/.test(q)) return { say: "The activity board is where every activity pays — credits, SoFi cash, or both — and your purse lives there too. Tap below and I'll take you to it.", links: [navTo("Take Me to Activities & Credits", "activities", null, true)] };
          if (/sponsor|donat|give|donate/.test(q)) return { say: "Sponsoring a child with 300 credits and donating SoFi-to-SoFi both live on the Sponsor & Donate page. Tap below and I'll take you there.", links: [navTo("Take Me to Sponsor & Donate", "give", null, true)] };
          if (/event|ticket|christmas ball|father daughter|car show|\bprom\b|workshop/.test(q)) return { say: "Everything coming up is on the Events & Tickets board. Tap below and I'll take you there.", links: [navTo("Take Me to Events & Tickets", "events", null, true)] };
          if (/watch|video|photo|feed/.test(q)) return { say: "Watch is the members' video and photo room — swipe up and the next one plays. It's members-only, so it opens once you're signed up. Tap below and I'll take you.", links: [navTo("Take Me to Watch", "watch", null, true)] };
          if (/tutorial|guide|how (do|to) use|show me around|tour/.test(q)) return { say: "The Tutorial walks the whole app step by step, and every topic ends with the button to that page. Tap below and I'll take you.", links: [navTo("Take Me to the Tutorial", "tutorial", null, true)] };
          if (/story|traniece|bron|who is she/.test(q)) return { say: "Her Story is Traniece's page — Bron, March 20, and how a mentoring dance team became a movement. Tap below and I'll take you.", links: [navTo("Take Me to Her Story", "story", null, true)] };
          if (/faq|question|answers/.test(q)) return { say: "The Questions page has the straight answers families ask — costs, credits vs. money, sponsorship, donations, and Alonde's whole program Q&A. Tap below and I'll take you.", links: [navTo("Take Me to Questions", "faq", null, true)] };
          if (/download|install|home screen|get the app/.test(q)) return { say: "Get the App has the Android and iPhone steps for putting 320 Steppers on your home screen. Tap below and I'll take you.", links: [navTo("Take Me to Get the App", "download", null, true)] };
          if (/connect|call|text|message|live/.test(q)) return { say: "Connect is where members text and open voice, video, and live rooms. Tap below and I'll take you.", links: [navTo("Take Me to Connect", "connect", null, true)] };
          if (/community|studio|podcast|launch|dominion/.test(q)) return { say: "Community & Studio is where members post, cut podcasts, and launch content to Traniece's Dominion channel. Tap below and I'll take you.", links: [navTo("Take Me to Community & Studio", "community", null, true)] };
          if (/agreement|terms/.test(q)) return { say: "The sign-up agreement holds every term in one place — levels, perks, and all the money terms. Tap below and I'll take you.", links: [navTo("Take Me to the Agreement", "agreement", null, true)] };
          if (/promote|share|invite|qr|spread/.test(q)) return { say: "Spread the Word has your ready-to-send invitation, the family QR code, and Alonde's copy-ready donate message. Tap below and I'll take you.", links: [navTo("Take Me to Spread the Word", "promote", null, true)] };
          if (/vendor/.test(q)) return { say: "Vendor sign-up puts you on the list for her events — food tables, goods, cars, services. Tap below and I'll take you.", links: [navTo("Take Me to Vendor Sign-Up", "vendor", null, true)] };
          if (/family|connections|other apps/.test(q)) return { say: "Family Connections shows the whole Omni-Present Solutions family and how this app ties to each one. Tap below and I'll take you.", links: [navTo("Take Me to Family Connections", "connections", null, true)] };
          if (/how it works|how does (this|it) work/.test(q)) return { say: "How It Works lays out the free path step by step — sign up, SoFi, activities, credits, scholarship. Tap below and I'll take you.", links: [navTo("Take Me to How It Works", "how", null, true)] };
          if (/alonde|spotlight/.test(q)) return { say: "Alonde's spotlight — her feeding-the-homeless and blanket program — is on her own page. Tap below and I'll take you straight to it.", links: [navTo("Take Me to Alonde's Spotlight", "alonde", null, true), DONATE_LINK] };
          if (/home|front page|start|beginning|main/.test(q)) return { say: "Taking you to the front page — every door in the app starts there.", links: [navTo("Take Me Home", "home", null, true)] };
          return null;
        }
        function pubAnswer(qRaw){
          var q = qRaw.toLowerCase();
          if (/split|percent|fee|how much does (she|traniece|ops|jay) (make|get|keep)|revenue|salary|commission/.test(q)){
            return { t: "That's not mine to answer — private numbers aren't part of the public program. Money terms live in the sign-up agreement, and anything beyond that goes to Jay. What I can do is take you to any page here — just say where you're headed.", links: [navTo("Read the Sign-Up Agreement", "agreement"), navTo("🎓 Scholarships", "scholarships")] };
          }
          if (/take me|bring me|carry me|go to|get me to|show me|open the|i want to go|i need to go|where is|where'?s the|where do i find|how do i get|i'?m lost|im lost|lost|navigate|directions|menu|headed|heading/.test(q)){
            var dest = destFor(q);
            if (dest) return { t: dest.say, links: dest.links };
            return { t: "Tell me where you're headed and I'll take you straight there — or tap any of these:", links: [DONATE_LINK, navTo("Join Free", "membership"), navTo("🎓 Scholarships", "scholarships"), navTo("Activities & Credits", "activities"), navTo("Sponsor & Donate", "give"), navTo("Events & Tickets", "events"), navTo("Tutorial — Find Everything", "tutorial")] };
          }
          if (/alonde|homeless|blanket/.test(q)){
            return { t: "Alonde Hylton is Coach Shaky's daughter — and she leads a program of her own through 320 Steppers: feeding the homeless. At her feeding days she serves hamburgers and hot dogs to neighbors in need and gives out warm blankets to take along. The program runs on donations, recorded on the Donate page. Tap a button below and I'll take you straight to her spotlight, the Donate page, her feedings, or Sponsor & Donate.", links: [DONATE_LINK, navTo("Her Spotlight", "alonde"), navTo("Her Free Feedings", "events"), navTo("Sponsor & Donate", "give")] };
          }
          if (/rally|rallies|hot dog|hamburger|wamaz|pineview|department venues|feeding/.test(q)){
            return { t: "Alonde's free community feedings serve hamburgers and hot dogs to neighbors in need, with warm blankets to take along. Wednesday, December 9, 6–8 PM at The Department Venues, 830 N. Houston, Warner Robins, GA 31093. And Friday, December 11, 6–8 PM at The Community Center, Pineview, GA. Both feedings lead the Events & Tickets board — tap below, I'll take you there, and tap Enroll Free on either one to save your place.", links: [navTo("Take Me to the Feedings", "events", null, true)] };
          }
          if (/sponsor her|her program|program sponsor/.test(q)){
            return { t: "Sponsoring Alonde's program lives on her page, in the panel called 'Donate to Alonde's Program' — tap below and I'll take you straight to it. The levels from Coach Shaky's flyer: Supporter $25 (your name in her thank-you post), Superstar $50 (thank-you post plus your name on the feeding-day thank-you board), Headliner $100 (feeding-day signage, a social media feature, and a video thank-you from Alonde), and Presenting Sponsor $250+ (top billing at her feeding days, a featured thank-you video, and your business name on her program posts). To sponsor, contact Traniece Porter at (478) 352-9749 or Traneiceporter@yahoo.com. That's separate from sponsoring a child into a scholarship with 300 credits — that one is activities, never cash.", links: [navTo("Take Me to Alonde's Page", "alonde", null, true)] };
          }
          if (/scholarship|apply|application/.test(q)){
            return { t: "The scholarships on this app's board are the Dominion TV and radio scholarships and Traniece's three tracks. Pick one and tap Start Application; the application is free, and for a child the guardian signs off. Tap below and I'll take you straight there.", links: [navTo("Take Me to Scholarships", "scholarships", null, true), navTo("Start the Free Application", "apply")] };
          }
          if (/cost|free|pay|price|money to join|charge/.test(q)){
            return { t: "Joining is free — every step. This is not you paying to get into the program; it's an investment in yourself. You open your own accounts, you do activities, and the activities pay you credits — and credits do exactly one thing: sponsor a child into a scholarship program. Nothing you need to get in costs anything. Tap below and I'll take you to the free sign-up.", links: [navTo("Join Free — Membership", "membership", null, true), navTo("See How It Works", "how")] };
          }
          if (/sofi|bank|account/.test(q)){
            return { t: "Members open free SoFi checking and savings through the program's link, so money moves SoFi-to-SoFi. New to SoFi? There's a $10 joining piece. Already have SoFi but no crypto account? The SoFi crypto referral is your door — $25 in SOFID for a qualifying $500 crypto purchase within 30 days, on SoFi's terms through June 30, 2027. For a child, the guardian holds the accounts. The SoFi steps are laid out on How It Works — tap below and I'll take you.", links: [navTo("Take Me to the SoFi Steps", "how", null, true)] };
          }
          if (/sponsor|certificate/.test(q)){
            return { t: "Guardians sponsor children by doing activities — not cash, not votes. Sponsoring a child takes at least 300 credits: build your purse to 300 on the activity board, direct it to sponsorship, and one child is sponsored into a scholarship program. For every child you sponsor, you receive a certificate of appreciation naming that child — one per child, at every membership level — shown in your member account and recorded in Traniece's back office. The program reports the count back. Tap below and I'll take you to the board or the sponsorship page.", links: [navTo("Earn Credits — Activity Board", "activities"), navTo("Sponsor a Child", "give", null, true)] };
          }
          if (/activit|credit/.test(q)){
            return { t: "The board's scale is final and simple: every Standard activity (15–30 minutes) pays 100 credits, and every Quick activity (about 5 minutes) pays 50 credits. Some activities pay real cash instead: the first-time SoFi step pays the $10 new-member money into your SoFi, and loading $25 into SoFi crypto pays $25 in your SoFi plus 1,000 credits — enough to sponsor several children at once. Rakuten, Upside, and Ibotta/Fetch are on the board too — cashback activities that need no bank account, and each one pays its own reward of 300 credits: download the app through the program's referral, complete what's required in it, and as soon as you do, you get 300 credits. Activities, sponsorship, donations, and tickets are members-only — sign up free first; every member starts at Silver and raises up to Gold, Platinum, Diamond, Elite, and VIP Elite on credits spent sponsoring children plus donations made. Credits have exactly one use: sponsoring a child into a scholarship program, at 300 credits per sponsorship. Credits aren't cash, they never pay for uniforms, trips, programs, or tickets, and donations are never made with credits — a donation is a real payment sent SoFi to SoFi. Tap below and I'll take you to the board.", links: [navTo("Take Me to the Activity Board", "activities", null, true), navTo("Join Free First", "membership")] };
          }
          if (/donat|give|uniform|trip/.test(q)){
            return { t: "Donations are real payments — never credits. You send your donation SoFi to SoFi, from your own SoFi account to the program's SoFi, toward any of the children's causes: team uniforms, performance trips, dance shoes, practice gear, costumes, competition and showcase entry fees, transportation and gas to events, healthy snacks and meals for practice days, book bags and school supplies, prom dresses and suits, sensory-friendly supplies for the autism events, toys and gifts for the Sisterhood Christmas Ball, coats and winter items, or memorial plaques for the fallen soldiers' families. The sending happens in your SoFi app, outside this one; record it on the Sponsor & Donate page so it is written to the program's record and tracked to delivery, and donors receive a letter of appreciation signed by the children. Tap below and I'll take you to that page.", links: [navTo("Take Me to Sponsor & Donate", "give", null, true)] };
          }
          if (/guardian|sign.?off|child|kid|parent/.test(q)){
            return { t: "Children join from anywhere, and a child participates only with a parent or guardian's sign-off — the guardian leads the application, holds the accounts, supervises, and can withdraw the child at any time. The application is where it starts — tap below and I'll take you.", links: [navTo("Take Me to the Application", "apply", null, true), navTo("Questions for Families", "faq")] };
          }
          if (/traniece|320|bron|story|who/.test(q)){
            return { t: "320 Steppers is Traniece Porter's mentoring dance team in Warner Robins, Georgia — mentoring first, dance second. She founded it for her brother Bron: 320 is his date, March 20. Her motto for the girls: prepare for the unexpected. Her full story is on its own page — tap below and I'll take you.", links: [navTo("Take Me to Her Story", "story", null, true)] };
          }
          if (/ticket|christmas ball|father daughter|car show|workshop|\bprom\b|event/.test(q)){
            return { t: "Events live on the Events & Tickets board — and right now two free community feedings with Alonde lead it: Wednesday, December 9 in Warner Robins and Friday, December 11 in Pineview, both 6–8 PM, free for everyone. Traniece's season events — the Sisterhood Christmas Ball, the Father Daughter Dance, the Everybody Wins autism-awareness prom, the car show, and the dance workshops — each have their own ticket page. Tickets are real-money purchases, never credits: record yours in the app, it is written to her back office, and you send the payment from your SoFi to the program's SoFi — the sending itself is handled offline, outside the app. Tap below and I'll take you to the board.", links: [navTo("Take Me to Events & Tickets", "events", null, true)] };
          }
          if (/app|download|install|phone/.test(q)){
            return { t: "You can install this app right from the Get the App page — Android and iPhone steps are there, and it works on any device, Galaxy S9 to laptop. If a device can't install, the whole program still runs here in the browser. Tap below and I'll take you to the steps.", links: [navTo("Take Me to Get the App", "download", null, true)] };
          }
          if (/live|call|voice|text|message|podcast|radio|tv|dominion|launch/.test(q)){
            return { t: "Members text, call, and go live from the Connect page — voice and video run on WebRTC through public Jitsi, the same approach as HIIYAH. Content is made in the Community studio — visuals for TV, podcasts for radio — and launched to Traniece's channel on the Dominion Network. Tap below and I'll take you to either one.", links: [navTo("Take Me to Connect", "connect", null, true), navTo("Community & Studio", "community")] };
          }
          return { t: "I can take you anywhere in the public program: scholarships, joining free, activities and credits, sponsoring a child, donations, getting the app — and Alonde's homeless program: her spotlight, her two free feedings, and how to donate to it. Just tell me where you're headed, or tap one of these:", links: [DONATE_LINK, navTo("🎓 Scholarships", "scholarships"), navTo("Join Free", "membership"), navTo("Activities & Credits", "activities"), navTo("Tutorial — Find Everything", "tutorial")] };
        }
        pubSay("her", "Welcome to 320 Steppers — I'm the Goddess, and my job here is getting you where you're going. Tell me what you came for — donating to Alonde's homeless program, joining free, scholarships, activities, sponsoring a child — and I'll answer with a button that takes you straight there. Or tap a destination up top and skip the typing.", [DONATE_LINK, navTo("Join Free", "membership"), navTo("🎓 Scholarships", "scholarships"), navTo("Activities & Credits", "activities")]);
        if($("goddess-fab"))$("goddess-fab").addEventListener("click", function(){
          var pop = $("goddess-pop");
          pop.className = pop.className.indexOf("show") > -1 ? "" : "show";
          if (pop.className === "show") setTimeout(function(){ $("goddess-pub-input").focus(); }, 100);
        });
        if($("goddess-close"))$("goddess-close").addEventListener("click", function(){ $("goddess-pop").className = ""; });
        function pubAsk(){
          var v = $("goddess-pub-input").value.replace(/^\s+|\s+$/g, ""); if (!v) return;
          pubSay("me", v); $("goddess-pub-input").value = "";
          setTimeout(function(){ var a = pubAnswer(v); pubSay("her", a.t, a.links); }, 300);
        }
        var destBtns = document.querySelectorAll("#goddess-pop [data-dest]");
        for (var di = 0; di < destBtns.length; di++){
          destBtns[di].addEventListener("click", function(){
            var key = this.getAttribute("data-dest");
            closePop(); go(key);
          });
        }
        if($("goddess-pub-send"))$("goddess-pub-send").addEventListener("click", pubAsk);
        if($("goddess-pub-input"))$("goddess-pub-input").addEventListener("keydown", function(e){ if (e.key === "Enter" || e.keyCode === 13) pubAsk(); });

        /* ---------- Promote & rate ---------- */
        var copyAlonde = $("copy-alonde");
        if (copyAlonde) copyAlonde.addEventListener("click", function(){
          var ta = $("alonde-text");
          ta.focus(); ta.select();
          if (navigator.clipboard && navigator.clipboard.writeText){
            navigator.clipboard.writeText(ta.value).then(function(){
              toast("Donate message copied — send it everywhere Alonde's people are.");
            }, function(){
              toast("The donate message is selected — copy it and send it on.");
            });
          } else {
            var ok = false;
            try { ok = document.execCommand("copy"); } catch(e){}
            toast(ok ? "Donate message copied — send it everywhere Alonde's people are." : "The donate message is selected — copy it and send it on.");
          }
        });
        if($("copy-invite"))$("copy-invite").addEventListener("click", function(){
          var ta = $("invite-text");
          ta.focus(); ta.select();
          var done = false;
          if (navigator.clipboard && navigator.clipboard.writeText){
            navigator.clipboard.writeText(ta.value).then(function(){
              toast("Invitation copied — send it to two people.");
              earnCredits(50, "inviting 2 to the program");
            }, function(){
              toast("Your invitation is selected — copy it and send it to two people.");
            });
            done = true;
          }
          if (!done){
            var ok = false;
            try { ok = document.execCommand("copy"); } catch(e){}
            toast(ok ? "Invitation copied — send it to two people." : "Your invitation is selected — copy it and send it to two people.");
            if (ok) earnCredits(50, "inviting 2 to the program");
          }
        });
        var myRating = 0, ratingPaid = false;
        var starBtns = document.querySelectorAll(".stars button");
        function paintStars(){
          for (var i = 0; i < starBtns.length; i++){
            var on = parseInt(starBtns[i].getAttribute("data-star"), 10) <= myRating;
            starBtns[i].textContent = on ? "★" : "☆";
            starBtns[i].setAttribute("aria-pressed", on ? "true" : "false");
          }
        }
        for (var si = 0; si < starBtns.length; si++){
          starBtns[si].addEventListener("click", function(){
            myRating = parseInt(this.getAttribute("data-star"), 10);
            paintStars();
            $("rate-msg").innerHTML = "";
            var strong = document.createElement("strong");
            strong.textContent = "You rated 320 Steppers " + myRating + " of 5 stars.";
            $("rate-msg").appendChild(strong);
            $("rate-msg").appendChild(document.createTextNode(" Thank you — ratings like yours are how families find Traniece, and how her platform grows."));
            if (!ratingPaid){ ratingPaid = true; earnCredits(50, "rating the app"); }
            toast("Rated " + myRating + " stars — thank you for promoting her platform.");
          });
        }

        /* ---------- Events & tickets ---------- */
        var ticketEvents = [
          { slug:"rally-war", name:"Alonde's Community Feeding — Warner Robins", img:"assets/alonde.jpg",
            alt:"Alonde Hylton feeding the community — free hamburgers and hot dogs, and warm blankets for neighbors in need",
            blurb:"A free community feeding with Alonde Hylton and the 320 Steppers — free hamburgers and hot dogs for everyone, and warm blankets for neighbors in need. Come eat, come serve, come be part of her program.",
            detail:"Wednesday, December 9, 2026 · 6–8 PM · The Department Venues, 830 N. Houston, Warner Robins, GA 31093 · Free for everyone",
            types:[{ label:"Free Community Feeding — Save My Place", price:0 }] },
          { slug:"rally-pineview", name:"Alonde's Community Feeding — Pineview", img:"assets/alonde.jpg",
            alt:"Alonde Hylton feeding the community — free hamburgers and hot dogs, and warm blankets for neighbors in need",
            blurb:"The second free community feeding in Alonde's program — free hamburgers and hot dogs for everyone, and warm blankets for neighbors in need, served by Alonde and the 320 Steppers.",
            detail:"Friday, December 11, 2026 · 6–8 PM · The Community Center, Pineview, GA · Free for everyone",
            types:[{ label:"Free Community Feeding — Save My Place", price:0 }] },
          { slug:"ball", name:"Sisterhood Christmas Ball", img:"assets/ball.jpg",
            alt:"Sisterhood Christmas Ball flyer — December 19th, CEO Traneice Porter, hosted by Klassy Ladez",
            blurb:"Her December celebration for girls and women of all ages — sisters, mothers, aunts, and grandmothers from all the surrounding counties, dressed their best and honored together. Hosted by Klassy Ladez.",
            detail:"A fixture of her season — the next date is announced on her channel and in the Community.",
            types:[{ label:"General Admission", price:25 }, { label:"VIP Sister Table Seat", price:50 }] },
          { slug:"father-daughter", name:"Father Daughter Dance", img:"assets/father-daughter.jpg",
            alt:"Father Daughter Dance flyer — 320 Steppers presents, June 5th, best-dressed dad and daughter awards per age group",
            blurb:"Dads and daughters, dressed their best — with best-dressed awards for dad-and-daughter pairs in every age group. Hosted by Klassy Ladez.",
            detail:"A fixture of her season — the next date is announced on her channel and in the Community.",
            types:[{ label:"Dad & Daughter Pair", price:30 }, { label:"Each Additional Daughter", price:10 }] },
          { slug:"prom", name:"Everybody Wins Prom — Autism Awareness", img:"assets/prom.jpg",
            alt:"Prom 2022 flyer for Autism Awareness Month — Everybody Wins, all participants receive awards",
            blurb:"The prom where everybody wins: children with autism are the honored guests, and every single participant receives an award — nobody goes home a loser. Honored guests attend free with their guardian.",
            detail:"Held for Autism Awareness Month — the next date is announced on her channel and in the Community.",
            types:[{ label:"Honored Guest — Child with Autism (with Guardian)", price:0 }, { label:"Family & Supporter Ticket", price:15 }] },
          { slug:"car-show", name:"320 Steppers Car Show", img:"assets/carshow.jpg",
            alt:"Car Show flyer — July 24, CEO Traneice Porter, Boss Ryders and Boss Ryders Elite, Changin Lanez, and Dem Jeep Girls checking in",
            blurb:"Her car show with the local clubs — Boss Ryders and Boss Ryders Elite, Changin' Lanez, and Dem Jeep Girls checking in. Show your car, or come see the best of the county.",
            detail:"A fixture of her season — the next date is announced on her channel and in the Community.",
            types:[{ label:"Spectator", price:10 }, { label:"Show Car Entry", price:25 }] },
          { slug:"workshops", name:"Dance Workshops", img:"assets/workshop.jpg",
            alt:"Dance Workshop flyer — hosted by 320 Steppers, CEO Traniece Porter, July 23–25, with professional choreographers Mike Damont and Fendii",
            blurb:"Dance workshops with professional choreographers — full days of classes, a meal and a snack for every dancer, and training that counts on the girls' ladder.",
            detail:"A fixture of her season — the next dates are announced on her channel and in the Community.",
            types:[{ label:"Single Day Pass", price:30 }, { label:"Both Days Pass", price:50 }] }
        ];
        var currentTicket = "ball";
        function ticketTotal(){
          var t = 0;
          state.tickets.forEach(function(x){ t += x.total; });
          return t;
        }
        function renderEventCards(el, filter){
          if (!el) return;
          el.innerHTML = "";
          ticketEvents.forEach(function(ev){
            if (filter && !filter(ev)) return;
            var card = document.createElement("article"); card.className = "track";
            card.innerHTML = "<img alt='' /><div class='body'><h3></h3><p></p><p class='fineprint'></p><div class='foot'><div class='ev-actions'><a class='btn btn-gold enroll-a'>Enroll Free</a><a class='btn btn-plum ticket-a'>Get Tickets</a><a class='btn btn-ghost vendor-a'>Vendor Sign Up</a></div></div></div>";
            var img = card.querySelector("img"); img.src = ev.img; img.alt = ev.alt;
            card.querySelector("h3").textContent = ev.name;
            card.querySelector("p").textContent = ev.blurb;
            card.querySelector(".fineprint").textContent = ev.detail;
            card.querySelector(".enroll-a").href = "enroll-" + ev.slug + ".html";
            var link = card.querySelector(".ticket-a");
            link.href = "ticket-" + ev.slug + ".html";
            link.textContent = "Get Tickets";
            card.querySelector(".vendor-a").href = "vendor-" + ev.slug + ".html";
            el.appendChild(card);
          });
        }
        function renderPostedEvents(){
          var el = $("events-posted"); if (!el) return;
          el.innerHTML = "";
          var empty = $("events-posted-empty");
          if (empty) empty.style.display = state.postedEvents.length ? "none" : "block";
          state.postedEvents.forEach(function(ev, i){
            var card = document.createElement("article"); card.className = "track";
            card.innerHTML = "<img alt='' /><div class='body'><h3></h3><p class='fineprint' style='font-weight:700;color:var(--gold)'></p><p></p><p class='fineprint where'></p><div class='foot'><div class='ev-actions'><a class='btn btn-gold enroll-a'>Enroll Free</a><a class='btn btn-ghost vendor-a'>Vendor Sign Up</a></div></div></div>";
            var img = card.querySelector("img"); img.src = ev.img; img.alt = ev.name + " — posted by Coach Shaky";
            card.querySelector("h3").textContent = ev.name;
            card.querySelector(".fineprint").textContent = "🗓 " + ev.when;
            card.querySelectorAll("p")[1].textContent = ev.about;
            card.querySelector(".where").textContent = ev.where ? ("📍 " + ev.where) : "";
            card.querySelector(".enroll-a").href = "enroll.html";
            card.querySelector(".vendor-a").href = "vendor.html";
            el.appendChild(card);
          });
        }
        renderEventCards($("events-grid"), function(ev){ return ev.slug.indexOf("rally") === 0; });
        renderEventCards($("season-grid"), function(ev){ return ev.slug.indexOf("rally") !== 0; });
        renderPostedEvents();
        function updateTicketTotal(){
          var sel = $("tk-type");
          var price = parseInt(sel.value, 10) || 0;
          var qty = parseInt($("tk-qty").value, 10);
          if (isNaN(qty) || qty < 1) qty = 1;
          $("tk-total").textContent = "$" + (price * qty);
        }
        function renderTicketLedger(){
          var ul = $("tk-ledger"); ul.innerHTML = "";
          state.tickets.forEach(function(t){
            if (t.slug !== currentTicket) return;
            var li = document.createElement("li");
            li.innerHTML = "<span class='rid'></span> — <strong></strong><br /><span class='twho'></span> · <span class='ttot'></span><br />Status: <span class='status'></span>";
            li.querySelector(".rid").textContent = t.rid;
            li.querySelector("strong").textContent = t.type + " × " + t.qty;
            li.querySelector(".twho").textContent = t.who;
            li.querySelector(".ttot").textContent = t.total > 0 ? "$" + t.total + " · SoFi-to-SoFi payment" : "Free — honored guest";
            li.querySelector(".status").textContent = t.total > 0 ? "Recorded — send the payment SoFi to SoFi" : "Recorded — your place is held";
            ul.appendChild(li);
          });
        }
        function renderTicketPage(slug){
          var ev = null;
          ticketEvents.forEach(function(x){ if (x.slug === slug) ev = x; });
          if (!ev) ev = ticketEvents[0];
          currentTicket = ev.slug;
          $("tk-title").textContent = ev.name;
          $("tk-blurb").textContent = ev.blurb + " " + ev.detail;
          var tkE = $("tk-enroll"); if (tkE) tkE.href = "enroll-" + ev.slug + ".html";
          var tkV = $("tk-vendor"); if (tkV) tkV.href = "vendor-" + ev.slug + ".html";
          var img = $("tk-img"); img.src = ev.img; img.alt = ev.alt;
          var sel = $("tk-type"); sel.innerHTML = "";
          ev.types.forEach(function(t){
            var o = document.createElement("option");
            o.value = t.price;
            o.textContent = t.label + (t.price > 0 ? " — $" + t.price : " — Free");
            o.setAttribute("data-label", t.label);
            sel.appendChild(o);
          });
          updateTicketTotal();
          renderTicketLedger();
        }
        if($("tk-type"))$("tk-type").addEventListener("change", updateTicketTotal);
        if($("tk-qty"))$("tk-qty").addEventListener("input", updateTicketTotal);
        if($("tk-buy"))$("tk-buy").addEventListener("click", function(){
          if (!requireMember("buy event tickets")) return;
          var ev = null;
          ticketEvents.forEach(function(x){ if (x.slug === currentTicket) ev = x; });
          if (!ev) return;
          var sel = $("tk-type");
          var opt = sel.options[sel.selectedIndex];
          var price = parseInt(sel.value, 10) || 0;
          var qty = parseInt($("tk-qty").value, 10);
          if (isNaN(qty) || qty < 1) qty = 1;
          if (qty > 20) qty = 20;
          var who = $("tk-name").value.replace(/^\s+|\s+$/g, "") || "A guest (this visit)";
          var total = price * qty;
          state.ticketSeq += 1;
          var rid = "320-TICKET-" + ("000" + state.ticketSeq).slice(-4);
          state.tickets.push({ who:who, event:ev.name, slug:ev.slug, type:opt.getAttribute("data-label"), qty:qty, total:total, rid:rid });
          renderTicketLedger();
          if (typeof renderBackOffice === "function") renderBackOffice();
          if (total > 0) toast("Tickets recorded (" + rid + ") — now send $" + total + " from your SoFi to the program's SoFi.");
          else toast("Recorded (" + rid + ") — your honored-guest place is held.");
        });

        /* ---------- Events: lookup, enrollment, vendors, posting ---------- */
        function findEvent(key){
          if (typeof ticketEvents === "undefined") return null;
          var found = null;
          ticketEvents.forEach(function(x){ if (x.slug === key) found = { key:key, name:x.name, img:x.img, alt:x.alt, blurb:x.blurb, meta:x.detail }; });
          if (found) return found;
          if (key && key.indexOf("posted-") === 0){
            var idx = parseInt(key.slice(7), 10);
            var p = state.postedEvents[idx];
            if (p) return { key:key, name:p.name, img:p.img, alt:p.name + " — posted by Coach Shaky", blurb:p.about, meta:(p.when ? p.when : "") + (p.where ? " · " + p.where : "") };
          }
          return null;
        }
        var currentEnroll = "ball";
        function renderEnrollLedger(){
          var ul = $("en-ledger"); if (!ul) return;
          ul.innerHTML = "";
          state.enrollments.forEach(function(en){
            if (en.key !== currentEnroll) return;
            var li = document.createElement("li");
            li.innerHTML = "<span class='rid'></span> — <strong></strong><br /><span class='ewho'></span> · <span class='eparty'></span><br />Status: <span class='status'>Enrolled — your place is on the list</span>";
            li.querySelector(".rid").textContent = en.rid;
            li.querySelector("strong").textContent = en.event;
            li.querySelector(".ewho").textContent = en.who;
            li.querySelector(".eparty").textContent = "Party of " + en.party;
            ul.appendChild(li);
          });
        }
        function renderEnrollPage(key){
          var ev = findEvent(key) || findEvent("ball");
          if (!ev) return;
          currentEnroll = ev.key;
          $("en-title").textContent = "Enroll — " + ev.name;
          $("en-blurb").textContent = ev.blurb;
          var img = $("en-img"); img.src = ev.img; img.alt = ev.alt;
          $("en-meta").textContent = ev.meta || "";
          renderEnrollLedger();
        }
        var enrollForm = $("enroll-form");
        if (enrollForm) enrollForm.addEventListener("submit", function(e){
          e.preventDefault();
          var ev = findEvent(currentEnroll);
          var msg = $("enroll-msg");
          var name = $("en-name").value.replace(/^\s+|\s+$/g, "");
          var contact = $("en-contact").value.replace(/^\s+|\s+$/g, "");
          if (!name || !contact){
            msg.textContent = "Please add your name and an email or phone — that is how her team holds your place and reaches you.";
            msg.className = "form-msg err"; return;
          }
          var party = parseInt($("en-party").value, 10);
          if (isNaN(party) || party < 1) party = 1;
          if (party > 30) party = 30;
          state.enrollmentSeq += 1;
          var rid = "320-ENROLL-" + ("000" + state.enrollmentSeq).slice(-4);
          state.enrollments.push({ who:name, contact:contact, event:ev ? ev.name : "Event", key:currentEnroll, party:party, rid:rid });
          msg.textContent = "You're enrolled, " + name + " — party of " + party + " for " + (ev ? ev.name : "the event") + " (" + rid + "). Your name is on the list in Traniece's back office.";
          msg.className = "form-msg ok";
          renderEnrollLedger();
          if (typeof renderBackOffice === "function") renderBackOffice();
          toast("Enrolled free (" + rid + ") — see you at " + (ev ? ev.name : "the event") + ".");
        });

        function fillVendorEvents(selected){
          var sel = $("v-event"); if (!sel) return;
          sel.innerHTML = "";
          var any = document.createElement("option");
          any.value = "any"; any.textContent = "Any event — put me where I'm needed most";
          sel.appendChild(any);
          if (typeof ticketEvents !== "undefined") ticketEvents.forEach(function(ev){
            var o = document.createElement("option");
            o.value = ev.slug; o.textContent = ev.name;
            sel.appendChild(o);
          });
          state.postedEvents.forEach(function(p, i){
            var o = document.createElement("option");
            o.value = "posted-" + i; o.textContent = p.name + (p.when ? " — " + p.when : "");
            sel.appendChild(o);
          });
          if (selected){
            for (var i = 0; i < sel.options.length; i++){
              if (sel.options[i].value === selected){ sel.selectedIndex = i; break; }
            }
          }
        }
        function renderVendorLedger(){
          var ul = $("vendor-ledger"); if (!ul) return;
          ul.innerHTML = "";
          state.vendors.forEach(function(v){
            var li = document.createElement("li");
            li.innerHTML = "<span class='rid'></span> — <strong></strong><br /><span class='vmeta'></span><br />Status: <span class='status'>On the vendor list — her team confirms before the event</span>";
            li.querySelector(".rid").textContent = v.rid;
            li.querySelector("strong").textContent = v.biz;
            li.querySelector(".vmeta").textContent = v.kind + " · " + v.eventName;
            ul.appendChild(li);
          });
        }
        function renderVendorPage(key){
          fillVendorEvents(key || null);
          renderVendorLedger();
        }
        var vendorForm = $("vendor-form");
        if (vendorForm) vendorForm.addEventListener("submit", function(e){
          e.preventDefault();
          var msg = $("vendor-msg");
          var biz = $("v-biz").value.replace(/^\s+|\s+$/g, "");
          var name = $("v-name").value.replace(/^\s+|\s+$/g, "");
          var contact = $("v-contact").value.replace(/^\s+|\s+$/g, "");
          if (!biz || !name || !contact){
            msg.textContent = "Please add your business or vendor name, your name, and an email or phone — that is the vendor list her team works from.";
            msg.className = "form-msg err"; return;
          }
          if (!$("v-agree").checked){
            msg.textContent = "Please check the box so her team knows you understand how vendor confirmation works.";
            msg.className = "form-msg err"; return;
          }
          var sel = $("v-event");
          var evKey = sel.value;
          var evName = evKey === "any" ? "Any event" : sel.options[sel.selectedIndex].textContent;
          state.vendorSeq += 1;
          var rid = "320-VENDOR-" + ("000" + state.vendorSeq).slice(-4);
          state.vendors.push({ biz:biz, who:name, contact:contact, kind:$("v-kind").value, eventKey:evKey, eventName:evName, note:$("v-note").value.replace(/^\s+|\s+$/g, ""), rid:rid });
          msg.textContent = "You're on the vendor list, " + biz + " (" + rid + ") — " + $("v-kind").value + " for " + evName + ". Traniece's team confirms vendors before each event.";
          msg.className = "form-msg ok";
          renderVendorLedger();
          if (typeof renderBackOffice === "function") renderBackOffice();
          toast("Vendor sign-up recorded (" + rid + ") — welcome to the team that makes the room work.");
        });

        var postEventForm = $("post-event-form");
        if (postEventForm) postEventForm.addEventListener("submit", function(e){
          e.preventDefault();
          var msg = $("pe-msg");
          var name = $("pe-name").value.replace(/^\s+|\s+$/g, "");
          var when = $("pe-when").value.replace(/^\s+|\s+$/g, "");
          if (!name || !when){
            msg.textContent = "Give the event a name and a date & time — that's what the board shows first.";
            msg.className = "form-msg err"; return;
          }
          state.postedEvents.push({ name:name, when:when, where:$("pe-where").value.replace(/^\s+|\s+$/g, ""), about:$("pe-about").value.replace(/^\s+|\s+$/g, "") || "A new 320 Steppers event — posted by Coach Shaky.", img:$("pe-photo").value });
          msg.textContent = "Posted — “" + name + "” is live on the Events board now, open for enrollment and vendor sign-up.";
          msg.className = "form-msg ok";
          postEventForm.reset();
          renderPostedEvents();
          fillVendorEvents(null);
          toast("Event posted — it's live on the Events board.");
        });

        /* ---------- Watch: members' TikTok-style feed ---------- */
        var FEED = [
          { type:"video", src:"assets/intro.mp4", poster:"assets/team.jpg", fit:"contain", kind:"Video · The Intro", cap:"The 320 Steppers intro — who we are, what we stand for, and the door we open: scholarships. Welcome to 320. 💜", link:"membership.html", linkText:"Join Free — Become a Member" },
          { type:"video", src:"assets/clip-team.mp4", poster:"assets/team.jpg", kind:"Moment · The Team", cap:"The team in black and gold. Mentoring first, dance second — in every room we walk into.", link:"story.html", linkText:"Read Her Story" },
          { type:"photo", src:"assets/alonde.jpg", kind:"★ Alonde · Feeding the Homeless", cap:"Alonde — Coach Shaky's daughter — feeds the homeless through 320 Steppers: hamburgers and hot dogs served with love, and a warm blanket to take along. This is her program, and it runs on donations.", link:"donate.html", linkText:"♥ Donate to Alonde" },
          { type:"photo", src:"assets/traniece.jpg", kind:"Photo · Coach Shaky", cap:"“I will never change to fit in — I will be exactly who I am, and the right people will always be by my side.” — Traniece Porter, founder.", link:"story.html", linkText:"Her Story" },
          { type:"video", src:"assets/clip-talladega.mp4", poster:"assets/talladega.jpg", kind:"Moment · Talladega", cap:"October 2, 2022 — a mentoring team from Warner Robins on the main stage at Talladega Superspeedway, ahead of the YellaWood 500.", link:"events.html", linkText:"See Her Events" },
          { type:"photo", src:"assets/prom.jpg", kind:"Photo · Everybody Wins", cap:"Prom 2022, Autism Awareness Month: the honored guests, and every single participant received an award. Nobody goes home a loser.", link:"enroll-prom.html", linkText:"Enroll Free — Everybody Wins Prom" },
          { type:"video", src:"assets/clip-prom.mp4", poster:"assets/prom.jpg", kind:"Moment · Everybody Wins", cap:"Everybody Wins is a promise, not a theme: children with autism honored, celebrated, and awarded — every one of them.", link:"scholarships.html", linkText:"See the Scholarships" },
          { type:"photo", src:"assets/father-daughter.jpg", kind:"Photo · Father Daughter Dance", cap:"Dads and daughters, dressed their best — best-dressed awards in every age group. Hosted by Klassy Ladez.", link:"enroll-father-daughter.html", linkText:"Enroll Free — Father Daughter Dance" },
          { type:"video", src:"assets/clip-ball.mp4", poster:"assets/ball.jpg", kind:"Moment · The Ball", cap:"The Sisterhood Christmas Ball — sisters, mothers, aunts, and grandmothers from all the surrounding counties, honored together.", link:"enroll-ball.html", linkText:"Enroll Free — Christmas Ball" },
          { type:"photo", src:"assets/carshow.jpg", kind:"Photo · The Car Show", cap:"Boss Ryders, Changin' Lanez, and Dem Jeep Girls in the building. Her events pull the whole car community in.", link:"vendor-car-show.html", linkText:"Vend at the Car Show" },
          { type:"video", src:"assets/clip-shirt.mp4", poster:"assets/shirt.jpg", kind:"Moment · Stop the Violence", cap:"The orange shirt. Ten names on the back of the Fallen Soldiers shirt — including her brother Bron. Say their names.", link:"scholarships.html", linkText:"The Fallen Soldiers Track" },
          { type:"photo", src:"assets/plaque.jpg", kind:"Photo · For the Families", cap:"The 320 Steppers present engraved memorial plaques to families who have lost someone. This one is for Lakeetha Monique Love.", link:"give.html", linkText:"Sponsor & Donate" },
          { type:"photo", src:"assets/workshop.jpg", kind:"Photo · The Workshops", cap:"Two days of classes with professional choreographers — and a meal and a snack for every dancer.", link:"enroll-workshops.html", linkText:"Enroll Free — Dance Workshops" }
        ];
        var watchFeedEl = $("watch-feed");
        var feedObserver = null;
        function makeSlide(item){
          var s = document.createElement("div"); s.className = "slide";
          var media;
          if (item.type === "video"){
            media = document.createElement("video");
            media.src = item.src; media.loop = true; media.muted = true; media.setAttribute("muted", "");
            media.playsInline = true; media.setAttribute("playsinline", "");
            media.preload = "metadata";
            if (item.fit === "contain") media.style.objectFit = "contain";
            if (item.poster) media.poster = item.poster;
            media.setAttribute("aria-label", item.cap);
          } else {
            media = document.createElement("img");
            media.className = "media kb"; media.src = item.src; media.alt = item.cap;
          }
          s.appendChild(media);
          var kind = document.createElement("span"); kind.className = "kindtag"; kind.textContent = item.kind || "";
          s.appendChild(kind);
          if (item.type === "video"){
            var snd = document.createElement("button"); snd.type = "button"; snd.className = "sound"; snd.textContent = "🔇"; snd.setAttribute("aria-label", "Turn sound on or off");
            snd.addEventListener("click", function(ev2){
              ev2.stopPropagation();
              media.muted = !media.muted;
              snd.textContent = media.muted ? "🔇" : "🔊";
            });
            s.appendChild(snd);
            var bp = document.createElement("div"); bp.className = "bigplay"; bp.innerHTML = "<span>▶</span>";
            s.appendChild(bp);
            s.addEventListener("click", function(){
              if (media.paused){ media.play(); s.className = "slide"; }
              else { media.pause(); s.className = "slide paused"; }
            });
          }
          var rail = document.createElement("div"); rail.className = "rail";
          var like = document.createElement("button"); like.type = "button"; like.textContent = "♥"; like.setAttribute("aria-label", "Love this post");
          var cnt = document.createElement("span"); cnt.className = "cnt"; cnt.textContent = "0";
          var loves = 0;
          like.addEventListener("click", function(ev2){
            ev2.stopPropagation();
            var on = like.className.indexOf("liked") > -1;
            like.className = on ? "" : "liked";
            loves += on ? -1 : 1;
            cnt.textContent = loves;
          });
          rail.appendChild(like); rail.appendChild(cnt);
          var cBtn = document.createElement("button"); cBtn.type = "button"; cBtn.textContent = "💬"; cBtn.setAttribute("aria-label", "Open the community");
          cBtn.addEventListener("click", function(ev2){ ev2.stopPropagation(); go("community"); });
          rail.appendChild(cBtn);
          var shBtn = document.createElement("button"); shBtn.type = "button"; shBtn.textContent = "↗"; shBtn.setAttribute("aria-label", "Spread the word");
          shBtn.addEventListener("click", function(ev2){ ev2.stopPropagation(); go("promote"); });
          rail.appendChild(shBtn);
          s.appendChild(rail);
          var shade = document.createElement("div"); shade.className = "shade";
          var who = document.createElement("div"); who.className = "who";
          who.innerHTML = "<img src='data:image/jpeg;base64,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' alt='' /><div><b>@320Steppers</b><span>Traniece Porter · Warner Robins, GA</span></div>";
          shade.appendChild(who);
          var cap = document.createElement("p"); cap.className = "cap"; cap.textContent = item.cap;
          shade.appendChild(cap);
          if (item.link){
            var a = document.createElement("a"); a.className = "golink"; a.href = item.link; a.textContent = item.linkText || "Open";
            shade.appendChild(a);
          }
          s.appendChild(shade);
          return s;
        }
        function buildFeed(){
          if (!watchFeedEl || watchFeedEl.getAttribute("data-built")) return;
          watchFeedEl.setAttribute("data-built", "1");
          FEED.forEach(function(item){ watchFeedEl.appendChild(makeSlide(item)); });
          if ("IntersectionObserver" in window){
            feedObserver = new IntersectionObserver(function(entries){
              entries.forEach(function(en){
                var v = en.target.querySelector("video");
                if (!v) return;
                if (en.intersectionRatio >= 0.6){
                  var p = v.play(); if (p && p.catch) p.catch(function(){});
                  en.target.className = "slide";
                } else { v.pause(); }
              });
            }, { root: watchFeedEl, threshold: [0, 0.6, 1] });
            var slides = watchFeedEl.querySelectorAll(".slide");
            for (var i = 0; i < slides.length; i++) feedObserver.observe(slides[i]);
          }
        }
        function pauseFeed(){
          if (!watchFeedEl) return;
          var vs = watchFeedEl.querySelectorAll("video");
          for (var i = 0; i < vs.length; i++) vs[i].pause();
        }
        function renderWatchGate(){
          var gate = $("watch-gate"), main = $("watch-main");
          if (!gate || !main) return;
          gate.style.display = state.isMember ? "none" : "block";
          main.hidden = !state.isMember;
          if (state.isMember) buildFeed(); else pauseFeed();
        }
        var watchFile = $("watch-file");
        if (watchFile) watchFile.addEventListener("change", function(){
          var f = watchFile.files && watchFile.files[0];
          if (!f) return;
          var url = URL.createObjectURL(f);
          var cap = $("watch-cap").value.replace(/^\s+|\s+$/g, "") || (state.memberName ? state.memberName + "'s post for the Steppers." : "A new post for the Steppers.");
          var isVideo = f.type.indexOf("video") === 0;
          var slide = makeSlide({ type: isVideo ? "video" : "photo", src:url, kind:(isVideo ? "Video" : "Photo") + " · Just Posted", cap:cap, link:"community.html", linkText:"Open the Community & Studio" });
          watchFeedEl.insertBefore(slide, watchFeedEl.firstChild);
          if (feedObserver) feedObserver.observe(slide);
          watchFeedEl.scrollTop = 0;
          $("watch-cap").value = "";
          watchFile.value = "";
          toast("Posted — your " + (isVideo ? "video" : "photo") + " is at the top of the feed.");
        });

        renderBackOffice();
        renderPurse();
        showView();
      })();
    