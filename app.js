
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
        var ADMIN_PASS = "NinaCenterAdmin1";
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
          var url = "https://meet.jit.si/NinaCenterCall" + dialCode + "#config.disableDeepLinking=true" + (video ? "" : "&config.startWithVideoMuted=true");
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
          { id:"watch-video", name:"Watch a Nina Center video", desc:"Watch one team performance or story video all the way through, right in the app.", mins:"About 5 min", credits:50, cash:0, band:"Quick" },
          { id:"comment", name:"Comment with encouragement", desc:"Leave a real, kind comment on a Nina Center post — the girls read these.", mins:"About 5 min", credits:50, cash:0, band:"Quick" },
          { id:"rate-apps", name:"Rate the family apps", desc:"Download one family app and leave an honest star rating and review.", mins:"About 5 min", credits:50, cash:0, band:"Quick" },
          { id:"post-program", name:"Post the program", desc:"Share a Nina Center program post to your own page or story.", mins:"About 5 min", credits:50, cash:0, band:"Quick" },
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
            li.innerHTML = "<span class='rid'></span> — <strong>Certificate of Appreciation</strong><br />For sponsoring <span class='cchild'></span> into a Nina Center scholarship program · Issued to <span class='cby'></span> · Recorded in Traniece&rsquo;s back office";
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
          if (!childName) childName = "a child of the Nina Center";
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
          $("letter-body").textContent = "Thank you for giving $" + state.donateAmt + " toward " + cause.toLowerCase() + " for the children of the Nina Center — a real payment, sent SoFi to SoFi. Because of your donation, this will happen — and your record " + rid + " will show it when it does.";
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
          { name:"Stop the Violence — Fallen Soldiers Track", from:"Nina Center", cat:"320", ages:"Children & families, from anywhere",
            value:"A Nina Center scholarship track",
            desc:"Traniece's anti-gun-violence track: learn the 320 story, earn certification, stand up locally, and carry the message — with memorial plaques presented to families who have lost someone. Training and service build your scholarship file.",
            req:["Guardian sign-off for children","Complete the story & stance training","Take part in local observances and events"] },
          { name:"Everybody Wins — Autism Awareness Track", from:"Nina Center", cat:"320", ages:"Children with autism & their families",
            value:"A Nina Center scholarship track",
            desc:"The inclusion track built on Prom 2022: awareness training for families and young mentors, autism-aware events where every participant receives an award, and trained buddies for every child. The guardian is a full participant here, not just a signature.",
            req:["Guardian-led throughout","Complete awareness training","Take part in Everybody Wins events"] },
          { name:"Nina Center — Channel Track", from:"Nina Center · Dominion Network", cat:"320", ages:"Girls 4–18 & their families",
            value:"A Nina Center scholarship track",
            desc:"Join the team through the program: training, homework expectations, fitness, and performance readiness on Traniece's ladder — and appear on her Dominion channel as you earn your place. Your training record and channel standing build your scholarship file.",
            req:["Guardian sign-off and consent","Climb the training ladder","Earn your place on the channel"] }
        ];
        var scholSel = $("f-schol");
        scholarships.forEach(function(s){
          var o = document.createElement("option"); o.value = s.name; o.textContent = s.name + " — " + s.from;
          scholSel.appendChild(o);
        });
        ["Nina Center — Stop the Violence: Fallen Soldiers Track","Nina Center — Everybody Wins: Autism Awareness Track","Nina Center — Channel Track"].forEach(function(n){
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
          { name:"Traniece Porter", meta:"Head of Nina Center · Warner Robins", type:"Update", img:"assets/team.jpg",
            text:"Family, this is your app now. Post your wins here, lift each other up here — and when your content is ready, launch it to my channel on Dominion so the world sees what Warner Robins built. Mentoring first. Dance second. Always.",
            likes:32, comments:[{ who:"Coach Princess", text:"Let's go, ladies! 💜" }, { who:"A Proud Guardian", text:"My daughter has grown so much here. Thank you, Traniece." }] },
          { name:"Traniece Porter", meta:"Fallen Soldiers Track", type:"Event", img:"assets/shirt.jpg",
            text:"Stop the Violence. Every name on the Fallen Soldiers shirt was somebody's whole world. Our girls carry this message into every room they enter — that's the work, and it counts toward your scholarship file.",
            likes:47, comments:[{ who:"Team Mom", text:"Bron's name will never be forgotten. 320 forever." }] },
          { name:"Nina Center", meta:"Everybody Wins Track", type:"Event", img:"assets/prom.jpg",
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
          var p = { name:name, meta:"Nina Center Member · Just now", type:state.postType, text:text, likes:0, comments:[] };
          feedEl.insertBefore(buildPost(p, true), feedEl.firstChild);
          $("post-text").value = "";
          earnCredits(50, "community post");
          toast("Posted to the 320 Community. Launch it to Dominion when you're ready.");
        });

        /* ---------- Connect: members + texting ---------- */
        var members = [
          { name:"Traniece Porter", role:"Head of Nina Center · Founder", img:"assets/traniece.jpg", seed:"Welcome to Nina Center, family. I'm Traniece — mentoring first, dance second. Tell me what you and your girls need." },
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
          { name:"Nina Center", desc:"You are here — Traniece Porter's scholarship tracks, community, and channel launching pad.", here:true },
          { name:"Dominion Network", desc:"The family's broadcast network — TV and radio in 134 countries. Where 320 content launches, and where the big scholarships live." },
          { name:"HIIYAH", desc:"The family's communications app. Nina Center texting, voice, video, and live run on HIIYAH's WebRTC-over-Jitsi protocols." },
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
          toast("Membership open — you are a Silver member. Welcome to Nina Center.");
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
          toast("Free application submitted — welcome to Nina Center.");
        });
        if($("dl-summary"))$("dl-summary").addEventListener("click", function(){
          var a = state.lastApplication; if (!a) return;
          var text = "NINA CENTER — SCHOLARSHIP APPLICATION SUMMARY\n" +
            "==============================================\n" +
            "Participant: " + a.name + " (age " + a.age + ")\n" +
            "Contact: " + a.contact + "\n" +
            "Scholarship / track: " + a.scholarship + "\n" +
            "Guardian: " + a.guardian + "\n" +
            "Guardian sign-off (typed signature): " + a.sign + "\n\n" +
            "Statement of purpose:\n" + a.statement + "\n\n" +
            "Joining is free. Scholarships are earned and judged on merit.\n" +
            "Nina Center · Headed by Traniece Porter · Warner Robins, Georgia\n" +
            "An Omni-Present Solutions family app\n";
          var blob = new Blob([text], { type:"text/plain" });
          var url = URL.createObjectURL(blob);
          var link = document.createElement("a");
          link.href = url; link.download = "nina-center-application.txt";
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
          { title:"Nina Center — Team Introduction", kind:"TV", img:"assets/team.jpg", note:"The team's welcome piece for the channel — who Nina Center is and what the name means." },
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
            if (last) return "Here's a draft for your approval — nothing sends until you say so: \"Thank you for standing with the Nina Center. Your $" + last.amt + " donation toward " + last.cause.toLowerCase() + " is on the record (" + last.rid + "), and the children will sign your letter of appreciation themselves. — Traniece\" Want it warmer, shorter, or with a practice update added?";
            return "Here's a draft for your approval — nothing sends until you say so: \"Family, thank you for standing with the Nina Center. Mentoring first, dance second — and because of you, our girls keep stepping. — Traniece\" Tell me who it's for and I'll shape it to them.";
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
            return "Alonde's program, Traniece: your daughter feeds the homeless through Nina Center — hamburgers and hot dogs served fresh at her feeding days, and warm blankets for neighbors to take along. Her spotlight is live on her own page in the app, her full Q&A sheet is on the Questions page, her program sponsor levels ($25 / $50 / $100 / $250+) are on her page, a copy-ready donate message is on the Promote page, and her two free community feedings — Wed Dec 9, 6–8 PM at The Department Venues in Warner Robins, and Fri Dec 11, 6–8 PM at The Community Center in Pineview — lead the Events board with free enrollment. Donations for her program are recorded on the Donate page, SoFi to SoFi.";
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
          if (/homeless|feed(ing)? the|blanket/.test(q)) return { say: "Alonde's program feeds the homeless — hamburgers, hot dogs, and warm blankets, through Nina Center. Donations are recorded on the Donate page. Tap below and I'll take you there.", links: [DONATE_LINK, navTo("See Her Spotlight", "alonde")] };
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
          if (/download|install|home screen|get the app/.test(q)) return { say: "Get the App has the Android and iPhone steps for putting Nina Center on your home screen. Tap below and I'll take you.", links: [navTo("Take Me to Get the App", "download", null, true)] };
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
            return { t: "Alonde Hylton is Coach Shaky's daughter — and she leads a program of her own through Nina Center: feeding the homeless. At her feeding days she serves hamburgers and hot dogs to neighbors in need and gives out warm blankets to take along. The program runs on donations, recorded on the Donate page. Tap a button below and I'll take you straight to her spotlight, the Donate page, her feedings, or Sponsor & Donate.", links: [DONATE_LINK, navTo("Her Spotlight", "alonde"), navTo("Her Free Feedings", "events"), navTo("Sponsor & Donate", "give")] };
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
            return { t: "Nina Center is Traniece Porter's mentoring dance team in Warner Robins, Georgia — mentoring first, dance second. She founded it for her brother Bron: 320 is his date, March 20. Her motto for the girls: prepare for the unexpected. Her full story is on its own page — tap below and I'll take you.", links: [navTo("Take Me to Her Story", "story", null, true)] };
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
        pubSay("her", "Welcome to Nina Center — I'm the Goddess, and my job here is getting you where you're going. Tell me what you came for — donating to Alonde's homeless program, joining free, scholarships, activities, sponsoring a child — and I'll answer with a button that takes you straight there. Or tap a destination up top and skip the typing.", [DONATE_LINK, navTo("Join Free", "membership"), navTo("🎓 Scholarships", "scholarships"), navTo("Activities & Credits", "activities")]);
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
            strong.textContent = "You rated Nina Center " + myRating + " of 5 stars.";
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
            blurb:"A free community feeding with Alonde Hylton and the Nina Center — free hamburgers and hot dogs for everyone, and warm blankets for neighbors in need. Come eat, come serve, come be part of her program.",
            detail:"Wednesday, December 9, 2026 · 6–8 PM · The Department Venues, 830 N. Houston, Warner Robins, GA 31093 · Free for everyone",
            types:[{ label:"Free Community Feeding — Save My Place", price:0 }] },
          { slug:"rally-pineview", name:"Alonde's Community Feeding — Pineview", img:"assets/alonde.jpg",
            alt:"Alonde Hylton feeding the community — free hamburgers and hot dogs, and warm blankets for neighbors in need",
            blurb:"The second free community feeding in Alonde's program — free hamburgers and hot dogs for everyone, and warm blankets for neighbors in need, served by Alonde and the Nina Center.",
            detail:"Friday, December 11, 2026 · 6–8 PM · The Community Center, Pineview, GA · Free for everyone",
            types:[{ label:"Free Community Feeding — Save My Place", price:0 }] },
          { slug:"ball", name:"Sisterhood Christmas Ball", img:"assets/ball.jpg",
            alt:"Sisterhood Christmas Ball flyer — December 19th, CEO Traneice Porter, hosted by Klassy Ladez",
            blurb:"Her December celebration for girls and women of all ages — sisters, mothers, aunts, and grandmothers from all the surrounding counties, dressed their best and honored together. Hosted by Klassy Ladez.",
            detail:"A fixture of her season — the next date is announced on her channel and in the Community.",
            types:[{ label:"General Admission", price:25 }, { label:"VIP Sister Table Seat", price:50 }] },
          { slug:"father-daughter", name:"Father Daughter Dance", img:"assets/father-daughter.jpg",
            alt:"Father Daughter Dance flyer — Nina Center presents, June 5th, best-dressed dad and daughter awards per age group",
            blurb:"Dads and daughters, dressed their best — with best-dressed awards for dad-and-daughter pairs in every age group. Hosted by Klassy Ladez.",
            detail:"A fixture of her season — the next date is announced on her channel and in the Community.",
            types:[{ label:"Dad & Daughter Pair", price:30 }, { label:"Each Additional Daughter", price:10 }] },
          { slug:"prom", name:"Everybody Wins Prom — Autism Awareness", img:"assets/prom.jpg",
            alt:"Prom 2022 flyer for Autism Awareness Month — Everybody Wins, all participants receive awards",
            blurb:"The prom where everybody wins: children with autism are the honored guests, and every single participant receives an award — nobody goes home a loser. Honored guests attend free with their guardian.",
            detail:"Held for Autism Awareness Month — the next date is announced on her channel and in the Community.",
            types:[{ label:"Honored Guest — Child with Autism (with Guardian)", price:0 }, { label:"Family & Supporter Ticket", price:15 }] },
          { slug:"car-show", name:"Nina Center Car Show", img:"assets/carshow.jpg",
            alt:"Car Show flyer — July 24, CEO Traneice Porter, Boss Ryders and Boss Ryders Elite, Changin Lanez, and Dem Jeep Girls checking in",
            blurb:"Her car show with the local clubs — Boss Ryders and Boss Ryders Elite, Changin' Lanez, and Dem Jeep Girls checking in. Show your car, or come see the best of the county.",
            detail:"A fixture of her season — the next date is announced on her channel and in the Community.",
            types:[{ label:"Spectator", price:10 }, { label:"Show Car Entry", price:25 }] },
          { slug:"workshops", name:"Dance Workshops", img:"assets/workshop.jpg",
            alt:"Dance Workshop flyer — hosted by Nina Center, CEO Traniece Porter, July 23–25, with professional choreographers Mike Damont and Fendii",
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
          var rid = "NINA-VENDOR-" + ("000" + state.vendorSeq).slice(-4);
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
          state.postedEvents.push({ name:name, when:when, where:$("pe-where").value.replace(/^\s+|\s+$/g, ""), about:$("pe-about").value.replace(/^\s+|\s+$/g, "") || "A new Nina Center event — posted by Coach Shaky.", img:$("pe-photo").value });
          msg.textContent = "Posted — “" + name + "” is live on the Events board now, open for enrollment and vendor sign-up.";
          msg.className = "form-msg ok";
          postEventForm.reset();
          renderPostedEvents();
          fillVendorEvents(null);
          toast("Event posted — it's live on the Events board.");
        });

        /* ---------- Watch: members' TikTok-style feed ---------- */
        var FEED = [
          { type:"video", src:"assets/intro.mp4", poster:"assets/team.jpg", fit:"contain", kind:"Video · The Intro", cap:"The Nina Center intro — who we are, what we stand for, and the door we open: scholarships. Welcome to 320. 💜", link:"membership.html", linkText:"Join Free — Become a Member" },
          { type:"video", src:"assets/clip-team.mp4", poster:"assets/team.jpg", kind:"Moment · The Team", cap:"The team in black and gold. Mentoring first, dance second — in every room we walk into.", link:"story.html", linkText:"Read Her Story" },
          { type:"photo", src:"assets/alonde.jpg", kind:"★ Alonde · Feeding the Homeless", cap:"Alonde — Coach Shaky's daughter — feeds the homeless through Nina Center: hamburgers and hot dogs served with love, and a warm blanket to take along. This is her program, and it runs on donations.", link:"donate.html", linkText:"♥ Donate to Alonde" },
          { type:"photo", src:"assets/traniece.jpg", kind:"Photo · Coach Shaky", cap:"“I will never change to fit in — I will be exactly who I am, and the right people will always be by my side.” — Traniece Porter, founder.", link:"story.html", linkText:"Her Story" },
          { type:"video", src:"assets/clip-talladega.mp4", poster:"assets/talladega.jpg", kind:"Moment · Talladega", cap:"October 2, 2022 — a mentoring team from Warner Robins on the main stage at Talladega Superspeedway, ahead of the YellaWood 500.", link:"events.html", linkText:"See Her Events" },
          { type:"photo", src:"assets/prom.jpg", kind:"Photo · Everybody Wins", cap:"Prom 2022, Autism Awareness Month: the honored guests, and every single participant received an award. Nobody goes home a loser.", link:"enroll-prom.html", linkText:"Enroll Free — Everybody Wins Prom" },
          { type:"video", src:"assets/clip-prom.mp4", poster:"assets/prom.jpg", kind:"Moment · Everybody Wins", cap:"Everybody Wins is a promise, not a theme: children with autism honored, celebrated, and awarded — every one of them.", link:"scholarships.html", linkText:"See the Scholarships" },
          { type:"photo", src:"assets/father-daughter.jpg", kind:"Photo · Father Daughter Dance", cap:"Dads and daughters, dressed their best — best-dressed awards in every age group. Hosted by Klassy Ladez.", link:"enroll-father-daughter.html", linkText:"Enroll Free — Father Daughter Dance" },
          { type:"video", src:"assets/clip-ball.mp4", poster:"assets/ball.jpg", kind:"Moment · The Ball", cap:"The Sisterhood Christmas Ball — sisters, mothers, aunts, and grandmothers from all the surrounding counties, honored together.", link:"enroll-ball.html", linkText:"Enroll Free — Christmas Ball" },
          { type:"photo", src:"assets/carshow.jpg", kind:"Photo · The Car Show", cap:"Boss Ryders, Changin' Lanez, and Dem Jeep Girls in the building. Her events pull the whole car community in.", link:"vendor-car-show.html", linkText:"Vend at the Car Show" },
          { type:"video", src:"assets/clip-shirt.mp4", poster:"assets/shirt.jpg", kind:"Moment · Stop the Violence", cap:"The orange shirt. Ten names on the back of the Fallen Soldiers shirt — including her brother Bron. Say their names.", link:"scholarships.html", linkText:"The Fallen Soldiers Track" },
          { type:"photo", src:"assets/plaque.jpg", kind:"Photo · For the Families", cap:"The Nina Center present engraved memorial plaques to families who have lost someone. This one is for Lakeetha Monique Love.", link:"give.html", linkText:"Sponsor & Donate" },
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
          who.innerHTML = "<img src='data:image/jpeg;base64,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CkHSlpMcUAIOtOpoGDTqACiiigApOO9LRQAUEZoooATFGOaWigBCcUA0HrS0AFJmlpCKAFoFIKOc0ALSYooPSgAxS0mDQM0ALSYoFLQAYzSYpaQnFAC0UgNHOaAFooxSEUALRRTT+lAC96WkA5paACikNLzQAUhpaQ9KAAc0pJpozTqAG80ozS9qKACkPtQDzS0ANOaOaXvS0AIPeloooADRSUHigBaSkzTqACikpaAGsaM5oPWnUAIKWikzzQAE4pCc0uBRgUAKvSg0UUAFN706kxQAtGMUgpaACiik4FACHNGSaWigApaO1AOaAE70hzS5ozzQA2nClooAKKKTPNAC0lFLQAlGaWkoAM0uabyKXigBe1FFFACHPailpO9AC0UlFAC0hpaKACg0gozk0AIM0p6UooNACZpaQ0A0ALSEkUtFACA8UDr0paSgAoNGeaOtABzQelGaCcUAA6UtIDS0AFFJRnNAC0lGaM0ALSEmlzSEmgBM06kzzxSg0AFNb7tO7UjDigApaKKACiikAxQAcUtGKKACiiigAooooAKSlpDzQAtJmj6UEUAGRS0mKXFABRSc+tHagBaKSlNACEijIpCOaXbQAZpaTGKWgApO9LSY5oAWiiigApKPaloAKTijvRjmgAopaKAEoxR3oxQAUtFFABRRSd6ADvS0UlAC0UmOaKADvS00CloAWkpaKAEyKO9BWjAoAKWk70tABRSUtADe9KKKKAA0A+tLSEUALSYoAxS0AJgUH2o70tABSClpPpQAuKMelJz3ooAMUAUtFACUtIKWgA70mOaWigBMUClooAKKTvS0AFFFJ1oAWikpaACiiigAoopKAFooooAKQ57UtFADcU6iigANFFJQAtFIKWgBCTRzmlooAKKSigBaTvRzQKAFGe9FFIaAClopKACjmlpKAFooooAKQdaWkzzQAc0tNJoyaAHUlLRQAneg+1A60UALRRRQAlHejvRQAd6WkpaACiiigBuOaXnNLRQAUUlFAC0neikzQAc5p1J35paACkNLRQAgFLRSd6AFopKD7UALRim80oNAARRzS0UAN5pR70UUALRRRQAUnUUtFACDpS0UUAFFFFABRRSA0AFLSd+aWgAooooAKKKKACiiigBKWiigApOtLRQAUUUUAFFGKKAEJozS0mKAAc0tJS0AFFFFABSZoyKQ4xQAuaWminUAITRSkUUAFFITRQAtFJ3paACiiigApM0tJjmgBMijIpcUtABRRRQAmeaO9GaQ9aAHUUUUAFFFFABRSZpaACikoHSgBaSlooAKKKKACkJwaDRxQAUtJ3xS0AFFFIaAClpBS0AFFFJmgBaSlBooATPFGaWk4oAM0vWkGMUUALRRRQAUUUUAJS0hGaKAFooooAKTHNLSUAGKWkzRQAtIc0tFACHiloooAKKQHNLQAUUUUAIeKAc0GgUALRmkzziloAKSlpO9ABS0hpaACiiigApMUtFADSOaMU6kNAABilpueKUZoAWg0UUAJigDFLSUALTc8806igBBS0UUAFIRmlooAaRTqTHeg0ALRRRQA3FLiijPrQAtJmijFAC0UUmaAA+tLSYzRigBaTpS0lAC03PNLxS0AJS0UUAFJS0UANINLRS0AFJS0UAJQDmilAoAKKQmgUAJinDmikoAWmtS0hoAUD1oozxQKAFooooAKQ57UtFACDpQOlLRQAUUUUAFJS0hHrQAUA0tFABRRRQAUUUYzQB//9k=' alt='' /><div><b>Nina Center</b><span>Traniece Porter · Warner Robins, GA</span></div>";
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
          var cap = $("watch-cap").value.replace(/^\s+|\s+$/g, "") || (state.memberName ? state.memberName + "'s post for Nina Center." : "A new post for Nina Center.");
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
    