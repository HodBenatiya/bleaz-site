/* BLEAZ landing pages: header + mobile menu (from article.js) and the lead-form relay (verbatim from main.js). */
/* Article pages: mobile menu + header state (the home page keeps its own main.js) */
(function(){
  var hdr=document.querySelector('.hdr'),btn=document.querySelector('.burger'),nav=document.getElementById('site-nav');
  if(!hdr)return;
  function hd(){hdr.classList.toggle('scrolled',scrollY>20);}hd();addEventListener('scroll',hd,{passive:true});
  if(!btn||!nav)return;
  function items(){return [btn].concat([].slice.call(nav.querySelectorAll('a')));}
  function setOpen(o){hdr.classList.toggle('open',o);btn.setAttribute('aria-expanded',o?'true':'false');btn.setAttribute('aria-label',o?'סגירת התפריט':'פתיחת התפריט');
    document.documentElement.classList.toggle('menu-open',o);
    if(o){var f=nav.querySelector('a');f&&f.focus({preventScroll:true});}}
  btn.addEventListener('click',function(){setOpen(!hdr.classList.contains('open'));});
  document.addEventListener('keydown',function(e){if(!hdr.classList.contains('open'))return;
    if(e.key==='Escape'){setOpen(false);btn.focus({preventScroll:true});return;}
    if(e.key==='Tab'){var it=items(),i=it.indexOf(document.activeElement);
      if(e.shiftKey&&i<=0){e.preventDefault();it[it.length-1].focus({preventScroll:true});}
      else if(!e.shiftKey&&i===it.length-1){e.preventDefault();it[0].focus({preventScroll:true});}}});
  document.addEventListener('click',function(e){if(hdr.classList.contains('open')&&!hdr.contains(e.target))setOpen(false);});
  var mq=matchMedia('(max-width:1100px)');mq.addEventListener&&mq.addEventListener('change',function(){if(!mq.matches)setOpen(false);});
})();

/* TOC: collapsed by default on small screens (open without JS) */
(function(){var d=document.querySelector('.art-toc details');if(d&&matchMedia('(max-width:1100px)').matches)d.removeAttribute('open');})();

(function(){
/* ---------- lead forms: free relay (FormSubmit.co AJAX) to the address set in tools/site.config ----------
     If the build tokens were not replaced (opening the raw source), forms fall back to a harmless preview message. */
  var FORM_URL='https://formsubmit.co/ajax/office@bleaz-jobs.co.il',CONTACT_PHONE='055-981-7733',CONTACT_PHONE_TEL='+972559817733';
  var LIVE_FORM=FORM_URL.indexOf('%%')!==0;
  document.querySelectorAll('form[data-lead]').forEach(function(f){
    var note=f.querySelector('.lead-note'),btn=f.querySelector('button[type=submit]'),busy=false;
    function say(t,ok,html){if(!note)return;note.className='lead-note '+(ok?'ok':'err');if(html)note.innerHTML=t;else note.textContent=t;}
    f.addEventListener('submit',function(e){e.preventDefault();if(busy)return;
      if(!LIVE_FORM){say('גרסת תצוגה: הטופס אינו מחובר, והפרטים לא נשלחו.',false);return;}
      var hp=f.querySelector('[name=_honey]');if(hp&&hp.value){return;}
      var data={},bad=null;
      [].slice.call(f.elements).forEach(function(el){if(!el.name||el.name==='_honey')return;
        if(el.type==='checkbox'){if(el.checked)data[el.name]=el.value||'כן';if(el.required&&!el.checked&&!bad)bad=el;return;}
        var v=(el.value||'').trim();if(el.tagName==='SELECT'&&v==='בחרו')v='';
        if(v)data[el.name]=v;if(el.required&&!v&&!bad)bad=el;});
      var ph=data['טלפון'];if(!bad&&ph&&ph.replace(/\D/g,'').length<7){bad=f.querySelector('[name="טלפון"]');}
      if(bad){say(bad.type==='checkbox'?'יש לאשר את מסירת הפרטים כדי להמשיך.':'נא למלא שם וטלפון תקינים.',false);try{bad.focus();}catch(x){}return;}
      data._subject='פנייה חדשה מאתר BLEAZ';data._template='table';data._captcha='false';data['עמוד']=location.pathname;
      busy=true;if(btn)btn.disabled=true;if(btn)btn.setAttribute('aria-busy','true');say('שולחים…',true);
      /* FormSubmit can take 15–45s to answer even when the lead was delivered, so: keep the user informed,
         time out only after 75s, and never leave the form stuck on "שולחים…". */
      var ctrl=('AbortController' in window)?new AbortController():null,settled=false,timedOut=false;
      var slowT=setTimeout(function(){if(!settled)say('שולחים… זה עשוי לקחת עד דקה, נא לא לסגור את הדף.',true);},7000);
      function finish(){settled=true;clearTimeout(slowT);clearTimeout(hardT);busy=false;if(btn){btn.disabled=false;btn.removeAttribute('aria-busy');}}
      function fail(){finish();say('השליחה לא הצליחה. ניתן לפנות אלינו ישירות בטלפון <a href="tel:'+CONTACT_PHONE_TEL+'" dir="ltr">'+CONTACT_PHONE+'</a>.',false,true);}
      var hardT=setTimeout(function(){if(settled)return;timedOut=true;if(ctrl){try{ctrl.abort();}catch(x){}}fail();},75000);
      var opts={method:'POST',headers:{'Content-Type':'application/json',Accept:'application/json'},body:JSON.stringify(data)};
      if(ctrl)opts.signal=ctrl.signal;
      var req;
      try{req=fetch(FORM_URL,opts);}catch(x){req=Promise.reject(x);}
      req.then(function(r){return r.text().then(function(t){var j=null;try{j=JSON.parse(t);}catch(x){}
          if(!settled&&j&&(j.success===true||j.success==='true')){finish();f.reset();say('תודה. הפרטים התקבלו ונחזור אליכם בהקדם.',true);}
          else if(!settled){fail();}});})
        .catch(function(){if(!settled&&!timedOut)fail();});
    });
  });
})();
