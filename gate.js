
(function(){
  "use strict";
  var ACCT="steppers320_account", SESSION="steppers320_signedin";
  function acct(){ try{ return JSON.parse(localStorage.getItem(ACCT)||"null"); }catch(e){ return null; } }
  function signedIn(){ return !!localStorage.getItem(SESSION); }
  function lock(){ document.documentElement.classList.add("gate-locked"); }
  function unlock(){ document.documentElement.classList.remove("gate-locked"); }
  if (signedIn()) unlock();
  var upForm=document.getElementById("gate-signup-form");
  var inForm=document.getElementById("gate-signin-form");
  var upMsg=document.getElementById("gate-signup-msg");
  var inMsg=document.getElementById("gate-signin-msg");
  function showSignIn(){ if(upForm)upForm.hidden=true; if(inForm)inForm.hidden=false; }
  function showSignUp(){ if(inForm)inForm.hidden=true; if(upForm)upForm.hidden=false; }
  var toIn=document.getElementById("gate-to-signin");
  var toUp=document.getElementById("gate-to-signup");
  if(toIn) toIn.addEventListener("click", showSignIn);
  if(toUp) toUp.addEventListener("click", showSignUp);
  if (acct()) showSignIn(); else showSignUp();
  if(upForm) upForm.addEventListener("submit", function(e){
    e.preventDefault();
    var name=document.getElementById("gate-name").value.trim();
    var email=document.getElementById("gate-email").value.trim();
    var pass=document.getElementById("gate-pass").value;
    var plan=document.getElementById("gate-plan").value;
    if(!name||!email||!pass){ upMsg.textContent="Please fill in your name, email, and password."; upMsg.className="gate-msg err"; return; }
    localStorage.setItem(ACCT, JSON.stringify({name:name,email:email,password:pass,plan:plan}));
    localStorage.setItem(SESSION, email);
    upMsg.textContent="Welcome, "+name+" — your free account is open."; upMsg.className="gate-msg ok";
    unlock();
  });
  if(inForm) inForm.addEventListener("submit", function(e){
    e.preventDefault();
    var a=acct();
    var email=document.getElementById("gate-in-email").value.trim();
    var pass=document.getElementById("gate-in-pass").value;
    if(!a){ inMsg.textContent="No account found on this device yet — sign up first, free."; inMsg.className="gate-msg err"; showSignUp(); return; }
    if(email!==a.email||pass!==a.password){ inMsg.textContent="That email and password do not match the account on this device."; inMsg.className="gate-msg err"; return; }
    localStorage.setItem(SESSION, email);
    inMsg.textContent="Welcome back, "+a.name+"."; inMsg.className="gate-msg ok";
    unlock();
  });
  var outs=document.querySelectorAll(".gate-signout");
  for(var i=0;i<outs.length;i++) outs[i].addEventListener("click", function(e){
    e.preventDefault();
    localStorage.removeItem(SESSION);
    window.location.href="index.html";
  });
})();
