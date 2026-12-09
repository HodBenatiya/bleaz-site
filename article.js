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
