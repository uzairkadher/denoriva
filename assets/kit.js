/* Denoriva UI kit JS — extracted/adapted from Uzair's Motion UI Kit. No new dependencies.
   Every feature is guarded by element existence; nothing here throws on pages that lack
   the markup. Progress bar + reveal prefer native CSS scroll-driven animations
   (animation-timeline) — the JS below is only the fallback for browsers without them. */
(function(){
'use strict';
var RM=matchMedia('(prefers-reduced-motion:reduce)').matches;
function $(s,c){return (c||document).querySelector(s);}
function $$(s,c){return Array.prototype.slice.call((c||document).querySelectorAll(s));}
function supportsTimeline(v){try{return !!(window.CSS&&CSS.supports&&CSS.supports('animation-timeline: '+v));}catch(e){return false;}}
var nativeProg=supportsTimeline('scroll()');
var nativeReveal=supportsTimeline('view()');

/* --- Reading progress bar: inject #dn-prog (CSS scroll() timeline drives it natively;
   JS fallback only when unsupported). Header shrink (.stuck at scrollY > 30) is always JS. --- */
var prog=document.getElementById('dn-prog');
if(!prog){prog=document.createElement('div');prog.id='dn-prog';prog.setAttribute('aria-hidden','true');document.body.insertBefore(prog,document.body.firstChild);}
var header=document.querySelector('header');
var tk=0;
function onScroll(){
  var y=window.scrollY||0;
  if(header)header.classList.toggle('stuck',y>30);
  if(!nativeProg){
    var max=document.documentElement.scrollHeight-window.innerHeight;
    var p=max>0?Math.min(1,Math.max(0,y/max)):0;
    prog.style.transform='scaleX('+p+')';
  }
}
function onScrollRaf(){if(!tk){tk=1;requestAnimationFrame(function(){onScroll();tk=0;});}}
window.addEventListener('scroll',onScrollRaf,{passive:true});
window.addEventListener('resize',onScroll);
onScroll();

/* --- Reveal fallback: only when native view() is unsupported and motion is allowed.
   MutationObserver covers cards rendered later by the page's own JS. --- */
if(!nativeReveal&&!RM){
  var io=new IntersectionObserver(function(es){es.forEach(function(e){if(e.isIntersecting){e.target.classList.add('in');io.unobserve(e.target);}});},{threshold:.15});
  var observeReveals=function(){$$('.reveal:not(.in)').forEach(function(el){io.observe(el);});};
  observeReveals();
  if(window.MutationObserver){
    var mo=new MutationObserver(function(){observeReveals();});
    mo.observe(document.body,{childList:true,subtree:true});
  }
}

/* --- Tabs sliding bar (.ktabs): bar follows the [aria-pressed="true"] button.
   Call window.__dnPlaceBars() after the tabs become visible (e.g. when the search
   overlay opens — offsets are 0 while hidden). --- */
function placeBar(tabs){
  var bar=tabs.querySelector('.kbar');if(!bar)return;
  var b=tabs.querySelector('[aria-pressed="true"]')||tabs.querySelector('button');
  if(!b)return;
  bar.style.left=b.offsetLeft+'px';bar.style.width=b.offsetWidth+'px';
}
function placeBars(){$$('.ktabs').forEach(placeBar);}
window.__dnPlaceBars=placeBars;
$$('.ktabs').forEach(function(tabs){
  tabs.addEventListener('click',function(){setTimeout(function(){placeBar(tabs);},0);});
  window.addEventListener('resize',function(){placeBar(tabs);});
  window.addEventListener('load',function(){placeBar(tabs);});
  placeBar(tabs);
});

/* --- Drawer menu: scrim + close button, synced to the EXISTING burger/nav toggle.
   The site's own JS still owns .open on #mnav / nav.mainnav; this only mirrors it onto
   html.kmenu (which shows .kscrim) and injects the close button. --- */
var nav=document.getElementById('mnav')||document.getElementById('mainnav');
var burger=document.querySelector('.burger');
if(nav&&burger){
  /* Relocate the nav to <body> on mobile only. The nav lives inside <header>,
     whose backdrop-filter makes the header the containing block for fixed
     descendants: the drawer then sizes to the 60px header (not the viewport),
     its buttons clip, and it paints under the body-level scrim (the header's
     stacking context sits below it). As a body child, position:fixed is
     viewport-relative and the drawer (z-index 80) sits above the scrim (70).
     Restored into the header on desktop, where the nav is an inline flex row. */
  var navParent=nav.parentElement, navNext=nav.nextSibling;
  var placeNav=function(){
    var mobile=window.matchMedia('(max-width:959px)').matches;
    if(mobile){ if(nav.parentElement!==document.body) document.body.appendChild(nav); }
    else if(nav.parentElement===document.body){
      if(navNext&&navNext.parentElement===navParent) navParent.insertBefore(nav,navNext);
      else navParent.appendChild(nav);
    }
  };
  placeNav();
  if(window.matchMedia){
    var navMq=window.matchMedia('(max-width:959px)');
    if(navMq.addEventListener) navMq.addEventListener('change',placeNav);
    else if(navMq.addListener) navMq.addListener(placeNav);
  }
  var scrim=document.createElement('div');
  scrim.className='kscrim';scrim.setAttribute('aria-hidden','true');
  document.body.appendChild(scrim);
  var ensureClose=function(){
    if(nav.querySelector('.kdx'))return;
    var b=document.createElement('button');
    b.type='button';b.className='kdx';b.setAttribute('aria-label','Close menu');b.textContent='\u2715';
    b.addEventListener('click',function(){burger.click();});
    nav.insertBefore(b,nav.firstChild);
  };
  var syncDrawer=function(){
    var open=nav.classList.contains('open');
    /* Scroll lock (M9): html.kmenu shows the scrim AND locks the background page
       (kit.css §16). Gated to mobile: on desktop the nav is an inline row, so an
       .open class there must never lock scrolling or show a scrim. */
    var mobile=window.matchMedia('(max-width:959px)').matches;
    document.documentElement.classList.toggle('kmenu',open&&mobile);
    if(open)ensureClose();
  };
  if(window.MutationObserver){
    var nmo=new MutationObserver(syncDrawer);
    nmo.observe(nav,{attributes:true,attributeFilter:['class']});
  }
  syncDrawer();
  scrim.addEventListener('click',function(){burger.click();});
  /* Re-sync on viewport change: an open drawer carried across the 959px break
     must release the scroll lock (and scrim) on desktop, and re-apply on mobile. */
  if(window.matchMedia){
    var lockMq=window.matchMedia('(max-width:959px)');
    if(lockMq.addEventListener) lockMq.addEventListener('change',syncDrawer);
    else if(lockMq.addListener) lockMq.addListener(syncDrawer);
  }
}

/* --- Skip link + keyboard focus reveals (M3/C3). The skip link is the first
   focusable element on every static page and targets <main id="main" tabindex="-1">.
   Clicking it moves focus to main (the anchor itself handles the scroll). Tabbing
   onto a link inside a .reveal card reveals the card and scrolls it into view —
   but only for keyboard focus (:focus-visible), so mouse users keep the existing
   scroll-linked reveal behaviour untouched. --- */
var skipLink=document.querySelector('.skip-link');
var mainEl=document.getElementById('main');
if(skipLink&&mainEl){
  skipLink.addEventListener('click',function(){mainEl.focus({preventScroll:true});});
}
document.addEventListener('focusin',function(e){
  var t=e.target;
  if(!t||!t.closest||!t.matches||!t.matches(':focus-visible'))return;
  var card=t.closest('.reveal');
  if(!card)return;
  card.classList.add('in');
  try{card.scrollIntoView({block:'nearest',behavior:RM?'auto':'smooth'});}catch(err){}
});

/* --- Search overlay (.xov): open via [data-xov-open], close via [data-xov-close] or
   Escape. On open, runs the page's own search('') if it exists and focuses the input. --- */
var xov=document.querySelector('.xov');
if(xov){
  /* Relocate the overlay to <body>: inside <main> (position:relative;z-index:1)
     its z-index:1000 is trapped below the header (z-index:20), so the close
     button sits under the burger and tapping it opens the drawer instead. */
  if(xov.parentElement!==document.body) document.body.appendChild(xov);
  var xovInput=xov.querySelector('input');
  var openXov=function(){
    xov.hidden=false;
    document.documentElement.classList.add('xov-open');
    if(typeof window.search==='function'){try{window.search('');}catch(e){}}
    if(xovInput)xovInput.focus();
    placeBars();
  };
  var closeXov=function(){
    xov.hidden=true;
    document.documentElement.classList.remove('xov-open');
    var opener=document.querySelector('[data-xov-open]');
    if(opener)opener.focus();
  };
  document.addEventListener('click',function(e){
    if(e.target.closest&&e.target.closest('[data-xov-open]')){e.preventDefault();openXov();}
    else if(e.target.closest&&e.target.closest('[data-xov-close]')){closeXov();}
  });
  document.addEventListener('keydown',function(e){
    if(e.key==='Escape'&&!xov.hidden){closeXov();}
  });
  window.__dnXov={open:openXov,close:closeXov};
}

/* --- Accordion (.xai): delegated toggle; works for Worker FAQ/sources and the
   static Sources page alike. --- */
document.addEventListener('click',function(e){
  var b=e.target&&e.target.closest?e.target.closest('.xai>button'):null;
  if(!b)return;
  var open=b.parentElement.classList.toggle('open');
  b.setAttribute('aria-expanded',open?'true':'false');
});

/* --- Toast (.ktoast) + copy-link feedback: the page's own copy handler still does the
   copying; this only shows the "Link copied" toast. --- */
var ktoast=null,ktimer=0;
function dnToast(msg){
  if(!ktoast){ktoast=document.createElement('div');ktoast.className='ktoast';ktoast.setAttribute('role','status');document.body.appendChild(ktoast);}
  ktoast.textContent=msg;ktoast.classList.add('show');
  clearTimeout(ktimer);
  ktimer=setTimeout(function(){ktoast.classList.remove('show');},2000);
}
window.__dnToast=dnToast;
document.addEventListener('click',function(e){
  var b=e.target&&e.target.closest?e.target.closest('[data-copy-link]'):null;
  if(!b)return;
  setTimeout(function(){dnToast('Link copied');},50);
});
})();

/* Consent banner: analytics granted only on accept */
(function(){try{var c=localStorage.getItem('denoriva-consent');if(c==='granted'&&window.gtag){gtag('consent','update',{'analytics_storage':'granted'});return;}if(c==='denied')return;var b=document.createElement('div');b.setAttribute('role','dialog');b.setAttribute('aria-label','Cookie consent');b.style.cssText='position:fixed;left:12px;right:12px;bottom:12px;z-index:9999;background:#111827;color:#f9fafb;padding:14px 16px;border-radius:12px;font:14px/1.5 system-ui,sans-serif;box-shadow:0 8px 30px rgba(0,0,0,.35)';b.innerHTML='<p style="margin:0 0 10px">Denoriva uses analytics cookies to see which facts people read. Accept to help us improve.</p><button id="consentAccept" style="min-height:44px;padding:10px 18px;margin-right:8px;border:0;border-radius:8px;background:#f59e0b;color:#111;font-weight:600;cursor:pointer">Accept</button><button id="consentDecline" style="min-height:44px;padding:10px 18px;border:1px solid #4b5563;border-radius:8px;background:transparent;color:#f9fafb;cursor:pointer">Decline</button>';document.body.appendChild(b);document.getElementById('consentAccept').onclick=function(){localStorage.setItem('denoriva-consent','granted');if(window.gtag)gtag('consent','update',{'analytics_storage':'granted'});b.remove();};document.getElementById('consentDecline').onclick=function(){localStorage.setItem('denoriva-consent','denied');b.remove();};}catch(e){}})();

/* Visual accents: orb, saturn, globe, hover reveal, coverflow (lightweight canvas/CSS, reduced-motion safe) */
(function(){try{if(matchMedia('(prefers-reduced-motion: reduce)').matches)return;
var st=document.createElement('style');st.textContent='.accent-canvas{position:absolute;right:12px;top:12px;width:150px;height:150px;pointer-events:none;opacity:.9}.card img{transition:transform .45s ease}.card:hover img{transform:scale(1.06)}@media(max-width:640px){.accent-canvas{width:96px;height:96px}}';document.head.appendChild(st);
function canvas(host,draw){if(!host)return;if(getComputedStyle(host).position==='static')host.style.position='relative';var c=document.createElement('canvas');c.className='accent-canvas';c.width=c.height=300;c.setAttribute('aria-hidden','true');host.appendChild(c);var x=c.getContext('2d'),t=0;(function loop(){t+=.012;x.clearRect(0,0,300,300);draw(x,t);requestAnimationFrame(loop);})();}
canvas(document.querySelector('.hero'),function(x,t){for(var i=0;i<70;i++){var a=i/70*6.283+t,r=62+18*Math.sin(t*2+i);x.fillStyle='hsla('+(190+i)+',90%,70%,.8)';x.beginPath();x.arc(150+Math.cos(a)*r,150+Math.sin(a)*r*.82,2.4,0,7);x.fill();}var g=x.createRadialGradient(130,120,8,150,150,72);g.addColorStop(0,'rgba(165,243,252,.95)');g.addColorStop(.55,'rgba(34,211,238,.45)');g.addColorStop(1,'rgba(34,211,238,0)');x.fillStyle=g;x.beginPath();x.arc(150,150,72,0,7);x.fill();});
var badge=document.querySelector('.badge');var cat=badge?badge.textContent.toLowerCase():'';
if(location.pathname.indexOf('/articles/')===0&&cat.indexOf('space')>-1)canvas(document.querySelector('article,main'),function(x,t){x.fillStyle='#fbbf24';x.beginPath();x.arc(150,150,42,0,7);x.fill();x.strokeStyle='rgba(251,191,36,.75)';x.lineWidth=5;for(var i=0;i<3;i++){x.beginPath();x.ellipse(150,150,92+i*16,26+i*6,-.35+t*.05,0,7);x.stroke();}});
if(location.pathname.indexOf('/articles/')===0&&(cat.indexOf('earth')>-1||cat.indexOf('planet')>-1))canvas(document.querySelector('article,main'),function(x,t){x.strokeStyle='rgba(52,211,153,.8)';x.lineWidth=2;x.beginPath();x.arc(150,150,78,0,7);x.stroke();for(var i=-2;i<3;i++){x.beginPath();x.ellipse(150,150,Math.abs(Math.cos(t+i*.5))*78,78,0,0,7);x.stroke();x.beginPath();x.ellipse(150,150,78,Math.abs(i)*28+8,0,0,7);x.stroke();}});
if(location.pathname.indexOf('/lists/')===0){var cards=document.querySelectorAll('.card');cards.forEach(function(el,i){el.style.transform='perspective(900px) rotateY('+((i%3)-1)*4+'deg)';});}
}catch(e){}})();

/* Watermelon patterns lightweight: announcement, stats, FAQ accordion, breadcrumb */
(function(){try{
var bar=document.createElement('div');bar.style.cssText='background:#0ea5e9;color:#082f49;text-align:center;padding:8px 12px;font:600 14px system-ui';bar.innerHTML='New science fact daily — <a href="/lists/best-of-2026/" style="color:#082f49;text-decoration:underline">Best of 2026</a>';document.body.prepend(bar);
if(location.pathname==='/'){fetch('/api/content').then(function(r){return r.json()}).then(function(c){var s=document.createElement('section');s.style.cssText='display:flex;gap:18px;flex-wrap:wrap;justify-content:center;padding:18px;font:700 15px system-ui';s.innerHTML='<span>'+(c.articles||[]).length+' articles</span><span>'+(c.videos||[]).length+' videos</span><span>1 fact daily</span>';var h=document.querySelector('.hero');if(h)h.after(s);}).catch(function(){});}
document.querySelectorAll('details').forEach(function(d){d.style.margin='8px 0';});
if(location.pathname.indexOf('/articles/')===0&&!document.querySelector('nav[aria-label="Breadcrumb"]')){var b=document.createElement('nav');b.setAttribute('aria-label','Breadcrumb');b.style.cssText='padding:12px 16px;font:14px system-ui';b.innerHTML='<a href="/">Home</a> / <a href="/articles/">Articles</a>';document.body.prepend(b);}
}catch(e){}})();

/* Logo placeholder: broken/missing card or hero images fall back to denoriva logo */
document.addEventListener('error',function(e){var t=e.target;if(!t||t.tagName!=='IMG')return;if(t.src.indexOf('logo-placeholder')>-1)return;if(t.closest('.logo')||t.classList.contains('plogo'))return;t.classList.add('dn-fallback');t.removeAttribute('srcset');t.src='/assets/logo-placeholder.webp';},true);
