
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
          who.innerHTML = "<img src='data:image/jpeg;base64,/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAAYEBQYFBAYGBQYHBwYIChAKCgkJChQODwwQFxQYGBcUFhYaHSUfGhsjHBYWICwgIyYnKSopGR8tMC0oMCUoKSj/2wBDAQcHBwoIChMKChMoGhYaKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCgoKCj/wAARCAKAAoADASIAAhEBAxEB/8QAHwAAAQUBAQEBAQEAAAAAAAAAAAECAwQFBgcICQoL/8QAtRAAAgEDAwIEAwUFBAQAAAF9AQIDAAQRBRIhMUEGE1FhByJxFDKBkaEII0KxwRVS0fAkM2JyggkKFhcYGRolJicoKSo0NTY3ODk6Q0RFRkdISUpTVFVWV1hZWmNkZWZnaGlqc3R1dnd4eXqDhIWGh4iJipKTlJWWl5iZmqKjpKWmp6ipqrKztLW2t7i5usLDxMXGx8jJytLT1NXW19jZ2uHi4+Tl5ufo6erx8vP09fb3+Pn6/8QAHwEAAwEBAQEBAQEBAQAAAAAAAAECAwQFBgcICQoL/8QAtREAAgECBAQDBAcFBAQAAQJ3AAECAxEEBSExBhJBUQdhcRMiMoEIFEKRobHBCSMzUvAVYnLRChYkNOEl8RcYGRomJygpKjU2Nzg5OkNERUZHSElKU1RVVldYWVpjZGVmZ2hpanN0dXZ3eHl6goOEhYaHiImKkpOUlZaXmJmaoqOkpaanqKmqsrO0tba3uLm6wsPExcbHyMnK0tPU1dbX2Nna4uPk5ebn6Onq8vP09fb3+Pn6/9oADAMBAAIRAxEAPwD6pooooAKKKKADFFFFABRRRQAYooooAKKKKACiiigAooooAQgUbR6ClooATaKUADtRRQAUUUUABGaTaPQUtFACbRRilooAMCkwKWigBNo9KMClooAMCgACiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKADFJgUtFACECjaKWigBNo9KMClooATaKNopaKAE2j0pcCiigAooooAMUhUY6UtFACbR6UoAFFFABRRRQAUUUUAFFFFABRiiigAooooAKMUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRSMdqknsM1zEXjXTpdXXT0Yidm28mk2luXCnKd+VXsdRRRRTICiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAKKKKACiiigAooooAq6rcJa6fPLIcKqHJ/CvkltTe3+IEd3vJRbjPXtmvqHx4f+KT1LnB8o4r46kcnUN3Rt/WvMzGo4ctj7jg3BxxHtuZdLH23p90t5aRTIRh1B47VZrjfhbdm58ORBzlgB/Kuyr0YS5opnxlek6VSVN9GFFFFUZBRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQB5z8a9Sa08LvFC2JWYcZ6ivluWQtKXPBz2r179oDXUu9YhtraRtqIVcD1zXj3UV89mNXmqWXQ/YODMF7DA+0ktZH058FLzzdIjUdCteonpXkvwCiLaEZM5CcV2XjzxPD4d0ppWdfNJwFNezRmlRUn2PzbNKEp5jUpU1duTOoBBGRRXB/DTxknij7UigAw88V3lbQkprmR5tehOhUdKorNBRRRVGQUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABRRRQAUUUUAFFFFABWV4n1WPSNHuLqRgCi/Lnua1SQASTgCvB/jR4rN1MdMsSzkcFV5yRWVeqqUHJno5XgJ47ERpR+focfquir4onivbS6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' alt='' /><div><b>Nina Center</b><span>Traniece Porter · Warner Robins, GA</span></div>";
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
    