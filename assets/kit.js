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
(function(){try{var c=localStorage.getItem('denoriva-consent')||(document.cookie.match(/(?:^|; )denoriva_consent=(granted|denied)/)||[])[1];if(c){try{localStorage.setItem('denoriva-consent',c);}catch(e){}}if(c==='granted'){if(window.gtag)gtag('consent','update',{'analytics_storage':'granted'});return;}if(c==='denied')return;if(document.getElementById('consentAccept'))return;var b=document.createElement('div');b.setAttribute('role','dialog');b.setAttribute('aria-label','Cookie consent');b.style.cssText='position:fixed;left:12px;right:12px;bottom:12px;z-index:9999;display:flex;flex-wrap:nowrap;align-items:center;gap:8px;background:'+(document.documentElement.dataset.theme==='light'?'rgba(255,255,255,.94);color:#0F172A':'rgba(15,23,52,.92);color:#F1F5F9')+';padding:10px 14px;border:1px solid rgba(120,170,255,.22);border-radius:16px;font:14px/1.4 Inter,system-ui,sans-serif;backdrop-filter:blur(8px) saturate(1.3);-webkit-backdrop-filter:blur(8px) saturate(1.3);box-shadow:0 8px 30px rgba(0,0,0,.35)';b.innerHTML='<p style="margin:0;flex:1 1 auto;min-width:0">Denoriva uses analytics cookies to see which facts people read.</p><button id="consentAccept" style="min-height:40px;border:0;border-radius:999px;background:linear-gradient(90deg,#22D3EE,#8B5CF6);color:#031018;font-weight:600;padding:8px 16px;cursor:pointer">Accept</button><button id="consentDecline" style="min-height:44px;border:1px solid rgba(120,170,255,.22);border-radius:999px;background:transparent;color:inherit;padding:8px 16px;font-weight:600;cursor:pointer">Decline</button>';document.body.appendChild(b);document.body.style.paddingBottom='84px';document.getElementById('consentAccept').onclick=function(){try{localStorage.setItem('denoriva-consent','granted');}catch(e){}document.cookie='denoriva_consent=granted; Path=/; Max-Age=31536000; SameSite=Lax';if(window.gtag)gtag('consent','update',{'analytics_storage':'granted'});b.remove();document.body.style.paddingBottom='';[document.documentElement,document.body].forEach(function(e){e.style.setProperty('overflow-x','visible','important');e.style.setProperty('overflow-y','visible','important');e.style.setProperty('height','auto','important');});};document.getElementById('consentDecline').onclick=function(){try{localStorage.setItem('denoriva-consent','denied');}catch(e){}document.cookie='denoriva_consent=denied; Path=/; Max-Age=31536000; SameSite=Lax';b.remove();document.body.style.paddingBottom='';[document.documentElement,document.body].forEach(function(e){e.style.setProperty('overflow-x','visible','important');e.style.setProperty('overflow-y','visible','important');e.style.setProperty('height','auto','important');});};}catch(e){}})();

/* Visual accents: orb, saturn, globe, hover reveal, coverflow (lightweight canvas/CSS, reduced-motion safe) */
(function(){try{if(matchMedia('(prefers-reduced-motion: reduce)').matches)return;
var st=document.createElement('style');st.textContent='.accent-canvas{position:absolute;right:12px;top:12px;width:150px;height:150px;pointer-events:none;opacity:.9}.card img{transition:transform .45s ease}.card:hover img{transform:scale(1.06)}@media(max-width:640px){.accent-canvas{width:96px;height:96px}}';document.head.appendChild(st);
function canvas(host,draw){if(!host)return;if(getComputedStyle(host).position==='static')host.style.position='relative';var c=document.createElement('canvas');c.className='accent-canvas';c.width=c.height=300;c.setAttribute('aria-hidden','true');host.appendChild(c);var x=c.getContext('2d'),t=0;(function loop(){t+=.012;x.clearRect(0,0,300,300);draw(x,t);requestAnimationFrame(loop);})();}
}catch(e){}})();

/* Announcement bar / stats strip / injected breadcrumb removed 24 Dec 2026 audit: they pushed the menu bar down and differed per page. */
(function(){try{document.querySelectorAll('details').forEach(function(d){d.style.margin='8px 0';});}catch(e){}})();

/* Broken/missing images are hidden (24 Dec 2026 audit: no placeholder/default images) */
document.addEventListener('error',function(e){var t=e.target;if(!t||t.tagName!=='IMG')return;if(t.src.indexOf('logo-dark.png')>-1)return;if(t.closest('.logo')||t.classList.contains('plogo'))return;t.classList.add('dn-fallback');t.removeAttribute('srcset');t.style.display='none';},true);

/* Approved design 7 (29 Dec 2026): show-more caps (links stay in DOM),
   human dates, drawer follow links, video play cards. */
(function(){
var MONTHS=['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
function humanDates(){try{var w=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT);var n;while(n=w.nextNode()){var m=n.nodeValue.match(/(20\d\d)-(\d\d)-(\d\d)/);if(m&&!/script|style/i.test(n.parentNode.tagName))n.nodeValue=n.nodeValue.replace(m[0],parseInt(m[3],10)+' '+MONTHS[parseInt(m[2],10)-1]+' '+m[1]);}}catch(e){}}
function drawerFollow(){try{document.querySelectorAll('#mnav,nav.mainnav,.dn-drawer').forEach(function(d){d.querySelectorAll('button:not(.kdx):not(.dn-close)').forEach(function(b){b.remove();});if(d.querySelector('.dn-drawer-follow'))return;var src=document.querySelectorAll('footer .links a,.dn-foot .links a,#ff a,#fl a');if(!src.length){src=[['YouTube','https://www.youtube.com/@denoriva'],['Instagram','https://www.instagram.com/thedenoriva'],['TikTok','https://www.tiktok.com/@denoriva'],['Facebook','https://www.facebook.com/denoriva'],['Pinterest','https://www.pinterest.com/thedenoriva'],['WhatsApp','https://whatsapp.com/channel/denoriva']].map(function(x){var a=document.createElement('a');a.textContent=x[0];a.href=x[1];return a;});}var box=document.createElement('div');box.className='dn-drawer-follow';Array.prototype.slice.call(src,0,6).forEach(function(a){var c=a.cloneNode(true);c.removeAttribute('class');box.appendChild(c);});d.appendChild(box);});}catch(e){}}
function videoCards(){try{if(location.pathname.indexOf('/videos')!==0)return;document.querySelectorAll('main .card').forEach(function(card){var img=card.querySelector('img');var a=card.querySelector('a[href*="youtube"],a[href*="youtu.be"]');if(img&&a){var m=a.href.match(/(?:shorts\/|youtu\.be\/|v=)([A-Za-z0-9_-]{6,})/);if(m)img.src='https://i.ytimg.com/vi/'+m[1]+'/hqdefault.jpg';}card.querySelectorAll('a').forEach(function(x){if(/watch/i.test(x.textContent)){x.classList.add('btn');x.textContent='Watch';}});});}catch(e){}}
function showMore(){try{var p=location.pathname;if(p.indexOf('/sources')===0){var sc=[].slice.call(document.querySelectorAll('main .card'));if(sc.length>8){var sh=parseInt(document.body.dataset.dnSrc||'8',10);sc.forEach(function(c,i){c.classList.toggle('dn-hidden',i>=sh)});if(sh<sc.length&&!document.querySelector('.dn-src-more')){var sb=document.createElement('button');sb.className='btn dn-showmore dn-src-more';sb.textContent='Show more';sc[sh-1].parentNode.insertBefore(sb,sc[sh]);sb.onclick=function(){document.body.dataset.dnSrc=String(sh+8);sb.remove();showMore();};}}document.querySelectorAll('main ul,main ol').forEach(function(g){var kids=Array.prototype.slice.call(g.children);if(kids.length<=12)return;var shown=parseInt(g.dataset.dnShown||'12',10);kids.forEach(function(c,i){c.classList.toggle('dn-hidden',i>=shown)});var btn=g.nextElementSibling;if(!btn||!btn.classList.contains('dn-showmore')){btn=document.createElement('button');btn.type='button';btn.className='btn dn-showmore';btn.textContent='Show more';g.parentNode.insertBefore(btn,g.nextSibling);btn.addEventListener('click',function(){g.dataset.dnShown=String(parseInt(g.dataset.dnShown||'12',10)+12);showMore();});}btn.style.display=shown>=kids.length?'none':'';});return;}if(!(/^\/$/.test(p)||p.indexOf('/articles')===0||p.indexOf('/category')===0||p.indexOf('/videos')===0||p.indexOf('/archive')===0||p.indexOf('/sources')===0))return;
document.querySelectorAll('main .grid:not(#dn-articles),main .cards,main section').forEach(function(g){var kids=Array.prototype.filter.call(g.children,function(c){return c.classList&&(c.classList.contains('card')||c.tagName==='ARTICLE')});if(g.tagName==='SECTION'&&kids.length<9)return;var cap=p.indexOf('/articles')===0?10:(p.indexOf('/category')===0?10:8);if(kids.length<=cap)return;var shown=parseInt(g.dataset.dnShown||String(cap),10);kids.forEach(function(c,i){c.classList.toggle('dn-hidden',i>=shown)});var btn=g.nextElementSibling;if(!btn||!btn.classList.contains('dn-showmore')){btn=document.createElement('button');btn.type='button';btn.className='btn dn-showmore';btn.textContent='Show more';g.parentNode.insertBefore(btn,g.nextSibling);btn.addEventListener('click',function(){g.dataset.dnShown=String(parseInt(g.dataset.dnShown||String(cap),10)+cap);showMore();});}btn.style.display=shown>=kids.length?'none':'';});}catch(e){}}
function run(){humanDates();[900,2200,4000].forEach(function(t){setTimeout(function(){try{videoCards();showMore();}catch(e){}},t)});document.querySelectorAll(".dn-drawer-follow,#mnav .links,nav.mainnav .links,.dn-drawer .links,#mnav .follow,nav.mainnav .follow,.dn-drawer .follow").forEach(function(x){x.remove();});videoCards();showMore();}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',run);else run();
[600,1600,3200].forEach(function(t){setTimeout(run,t)});
})();

/* Round3: tool footer + slim cookie + videos cap */
(function(){function run2(){try{
 if(location.pathname.indexOf('/tools/')===0&&location.pathname!=='/tools/'&&!document.querySelector('footer')){var f=document.createElement('footer');f.className='dn-foot';f.innerHTML='<div><a href="/">Home</a> · <a href="/tools/">Tools</a> · <a href="/games/">Games</a> · <a href="/articles/">Articles</a> · <a href="/contact/">Contact</a></div><p>© 2026 Denoriva · contact@denoriva.tech</p><p class="dn-powered">Powered by DENORIVA</p>';document.body.appendChild(f);}
 document.querySelectorAll('[role="dialog"][aria-label="Cookie consent"]').forEach(function(b){b.style.cssText+=';display:flex;flex-wrap:wrap;gap:8px;align-items:center;padding:12px 16px;max-height:96px;overflow:hidden';var p=b.querySelector('p');if(p)p.style.cssText='margin:0;flex:1 1 180px;font-size:14px';});
 if(location.pathname.indexOf('/videos')===0){var cards=[].slice.call(document.querySelectorAll('main .card:not(.dn-faq)'));var shown=parseInt(document.body.dataset.dnVid||(innerWidth<=380?'6':'8'),10);cards.forEach(function(c,i){c.classList.toggle('dn-hidden',i>=shown)});if(cards.length>shown&&!document.querySelector('.dn-vid-more')){var btn=document.createElement('button');btn.className='btn dn-showmore dn-vid-more';btn.textContent='Show more';cards[shown-1].parentNode.insertBefore(btn,cards[shown]);btn.onclick=function(){document.body.dataset.dnVid=String(shown+8);btn.remove();run2();};}}
}catch(e){}}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',run2);else run2();[700,1800].forEach(function(t){setTimeout(run2,t)});})();
try{if(!document.querySelector('link[rel="icon"]')){var l=document.createElement('link');l.rel='icon';l.href='/assets/logo-crown.webp';document.head.appendChild(l)}document.querySelectorAll('button,a').forEach(function(e){if(!e.getAttribute('aria-label')&&!e.textContent.trim())e.setAttribute('aria-label','Open')})}catch(e){}

/* Round6 runtime normalization */
(function(){try{
document.querySelectorAll('link[rel~="icon"]').forEach(function(l){l.href='/assets/logo-crown.webp';l.type='image/webp';});
if(!document.querySelector('link[rel~="icon"]')){var f=document.createElement('link');f.rel='icon';f.type='image/webp';f.href='/assets/logo-crown.webp';document.head.appendChild(f);}
document.querySelectorAll('a,button').forEach(function(el){if(!el.textContent.trim()&&!el.getAttribute('aria-label'))el.setAttribute('aria-label',el.title||el.id||'Button');});
function compactFooter(){var ft=document.querySelector('footer,.dn-foot');if(!ft||ft.dataset.r8)return;var links=[['Home','/'],['Articles','/articles/'],['Games','/games/'],['Tools','/tools/'],['Shop','/shop/'],['Videos','/videos/'],['Archive','/archive/'],['Text Size','/text-size/'],['About','/about/'],['Contact','/contact/'],['Privacy','/privacy/'],['Terms','/terms/'],['Feedback','/feedback/'],['Team','/about/team/'],['Denoriva 30','/denoriva-30/']];ft.dataset.r8='1';ft.innerHTML='<a href="/" aria-label="Denoriva home"><img src="/assets/logo-crown.webp" alt="Denoriva logo" width="32" height="32" style="width:32px;height:32px;object-fit:contain"></a><div class="dn-foot-grid">'+links.map(function(x){return '<a href="'+x[1]+'">'+x[0]+'</a>';}).join('')+'</div><p style="margin:4px 0;font-size:.9rem">denoriva.tech &middot; contact@denoriva.tech</p><p class="dn-copy" style="margin:2px 0;font-size:.9rem">&copy; 2026 Denoriva. All rights reserved.</p>';}
function drawerCurrent(){document.querySelectorAll('#mnav a,.dn-drawer a,nav.mainnav a,#mnav button').forEach(function(a){var h=a.getAttribute('href');if(h&&h===location.pathname)a.setAttribute('aria-current','page');});document.querySelectorAll('a,button').forEach(function(el){if(!el.textContent.trim()&&!el.getAttribute('aria-label'))el.setAttribute('aria-label',el.title||'Button');});}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',function(){compactFooter();drawerCurrent();});else{compactFooter();drawerCurrent();}
[100,700,1800].forEach(function(t){setTimeout(function(){compactFooter();drawerCurrent();},t)});
}catch(e){}})();
/* Round9 labels + FAQ whole row */
(function(){try{document.querySelectorAll('a,button').forEach(function(el){if(!el.getAttribute('aria-label')&&!el.textContent.trim())el.setAttribute('aria-label',el.title||'Denoriva link');});}catch(e){}})();

;(function(){document.querySelectorAll('a[href*="wa.me/"]').forEach(function(a){if(/wa\.me\/\d/.test(a.href))a.remove()});document.querySelectorAll('a,button').forEach(function(e){if(!e.textContent.trim()&&!e.getAttribute('aria-label'))e.setAttribute('aria-label',e.title||'Denoriva link')});})();

/* round11 */
(function(){function r11(){try{
document.querySelectorAll('footer,.dn-foot').forEach(function(f,i){if(i>0)f.remove();});
document.querySelectorAll('a,button').forEach(function(el){if(!el.textContent.trim()&&!el.getAttribute('aria-label'))el.setAttribute('aria-label',el.title||el.href||'Button');});
if(location.pathname.indexOf('/videos')===0&&innerWidth<=480){var cards=[].slice.call(document.querySelectorAll('main .card:not(.dn-faq)'));var shown=parseInt(document.body.dataset.dnVid11||'6',10);cards.forEach(function(c,i){c.classList.toggle('dn-hidden',i>=shown)});var old=document.querySelector('.dn-vid11-more');if(old)old.remove();if(cards.length>shown){var b=document.createElement('button');b.className='btn dn-showmore dn-vid11-more';b.textContent='Show more';cards[shown-1].parentNode.insertBefore(b,cards[shown]);b.onclick=function(){document.body.dataset.dnVid11=String(shown+6);r11();};}}
}catch(e){}}document.addEventListener('DOMContentLoaded',r11);window.addEventListener('load',r11);setTimeout(r11,600);})();

/* round12 */
(function(){function r12(){try{
document.body.style.paddingBottom='';[document.documentElement,document.body].forEach(function(e){e.style.setProperty('overflow-x','visible','important');e.style.setProperty('overflow-y','visible','important');e.style.setProperty('height','auto','important');});
var main=document.querySelector('main'),foot=document.querySelector('footer,.dn-foot');
if(main&&foot){var n=main.nextElementSibling;while(n&&n!==foot){var nx=n.nextElementSibling;if(!/SCRIPT|STYLE|NAV/.test(n.tagName)&&!n.classList.contains('dn-scrim')&&!n.classList.contains('dn-drawer'))main.appendChild(n);n=nx;}}

document.querySelectorAll('a,button').forEach(function(el){if(!el.getAttribute('aria-label')&&!el.textContent.trim())el.setAttribute('aria-label',el.title||'Denoriva link');});
}catch(e){}}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',r12);else r12();
window.addEventListener('load',r12);setTimeout(r12,700);})();

/* round13 labels + human dates */
(function(){var M=['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
function fix(){try{
var w=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT);var n;while(n=w.nextNode()){if(/script|style/i.test(n.parentNode.tagName))continue;if(/20\d\d-\d\d-\d\d/.test(n.nodeValue))n.nodeValue=n.nodeValue.replace(/(20\d\d)-(\d\d)-(\d\d)/g,function(m,y,mo,d){return parseInt(d,10)+' '+M[parseInt(mo,10)-1]+' '+y;});}
document.querySelectorAll('a,button,input,select,textarea,summary,[role="button"]').forEach(function(e){
 if(e.getAttribute('aria-label')||e.getAttribute('aria-labelledby'))return;
 var t=(e.textContent||'').trim(); if(t)return;
 var lab=e.getAttribute('placeholder')||e.getAttribute('title')||e.getAttribute('name')||e.id||'';
 if(!lab&&e.tagName==='A'){var img=e.querySelector('img');lab=(img&&img.alt)||e.getAttribute('href')||'Link';}
 if(!lab)lab=e.tagName==='INPUT'?'Input':'Button';
 e.setAttribute('aria-label',lab.replace(/[-_/]/g,' ').trim()||'Button');});
}catch(e){}}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',fix);else fix();
[300,1000,2500,5000].forEach(function(t){setTimeout(fix,t)});
try{new MutationObserver(function(){clearTimeout(window.__dnR13);window.__dnR13=setTimeout(fix,250)}).observe(document.body,{childList:true,subtree:true});}catch(e){}
})();

/* round14 drawer labels + closed hidden state */
(function(){document.querySelectorAll('#mnav a,#mnav button,nav.mainnav a,.dn-drawer a,.dn-drawer button').forEach(function(el){var t=(el.textContent||'').trim();if(t&&!el.getAttribute('aria-label'))el.setAttribute('aria-label',t);});
function sync(){document.querySelectorAll('#mnav,nav.mainnav,.dn-drawer').forEach(function(n){var open=n.classList.contains('open')||n.style.transform==='none'||n.getAttribute('data-open')==='true';var mobile=window.matchMedia('(max-width:959px)').matches;if(mobile&&!open){n.setAttribute('aria-hidden','true');}else{n.removeAttribute('aria-hidden');}});}
sync();document.addEventListener('click',function(){setTimeout(sync,50);});if(window.MutationObserver){document.querySelectorAll('#mnav,nav.mainnav,.dn-drawer').forEach(function(n){new MutationObserver(sync).observe(n,{attributes:true,attributeFilter:['class','style']});});}})();
document.querySelectorAll('footer a,.foot a').forEach(function(a){if(/wa\.me|whatsapp/i.test(a.href)&&/\d{7,}/.test(a.textContent))a.textContent='WhatsApp';});

/* footer all live platforms logo+full name */
(function(){var L=[['YouTube','https://www.youtube.com/@denoriva','youtube.svg'],['TikTok','https://www.tiktok.com/@denoriva','tiktok.svg'],['Instagram','https://www.instagram.com/thedenoriva','instagram.svg'],['Facebook','https://www.facebook.com/profile.php?id=61596904143504','facebook.svg'],['Pinterest','https://www.pinterest.com/thedenoriva','pinterest.svg'],['Tumblr','https://www.tumblr.com/denoriva','tumblr.svg'],['Spotify','https://open.spotify.com/show/5OhVMDofXF4TQWLPyNq3Qa','spotify.svg'],['WordPress','https://denoriva.wordpress.com/','wordpress.svg'],['SoundCloud','https://soundcloud.com/denoriva','soundcloud.svg'],['Castbox','https://castbox.fm/channel/id7514851?country=us','castbox.svg'],['WhatsApp','https://whatsapp.com/channel/0029Vb9chYf7DAWsoUQe2n0S','whatsapp.svg'],['Pocket Casts','https://pca.st/g94azelj','pocketcasts.svg'],['Rumble','https://rumble.com/user/denoriva/','rumble.svg'],['Podchaser','https://www.podchaser.com/podcasts/denoriva-6698622','podchaser.webp'],['FlipHTML5','https://fliphtml5.com/home/denoriva','fliphtml5.svg'],['SlideServe','https://www.slideserve.com/uzair19','slideserve.svg']];
function add(){var f=document.querySelector('footer,.dn-foot');if(!f)return;var old=f.querySelector('.dn-foot-social');if(old&&old.querySelectorAll('a').length===16)return;if(old)old.remove();f.querySelectorAll('.links,#ff,#fl,.follow').forEach(function(x){x.remove();});var d=document.createElement('div');d.className='dn-foot-social';d.innerHTML=L.map(function(x){return '<a href="'+x[1]+'" target="_blank" rel="noopener" aria-label="Denoriva on '+x[0]+'"><img src="/assets/logos/'+x[2]+'" alt="" loading="lazy"><span>'+x[0]+'</span></a>'}).join('');var g=f.querySelector('.dn-foot-grid');if(g)g.after(d);else f.appendChild(d);}
document.addEventListener('DOMContentLoaded',add);window.addEventListener('load',add);[300,1000,2500].forEach(function(t){setTimeout(add,t)});})();
function dnFormState(){document.querySelectorAll('form').forEach(function(f){var req=f.querySelectorAll('input[required],textarea[required],select[required],input,textarea');var btn=f.querySelector('button[type=submit],button,.btn');if(!btn)return;function up(){var full=[].every.call(req,function(x){return x.value&&x.value.trim()});btn.style.opacity=full?'1':'.55';btn.style.filter=full?'none':'grayscale(.6)';btn.disabled=false;}req.forEach(function(x){x.addEventListener('input',up)});up();});}
dnFormState();setTimeout(dnFormState,1000);
/* round23 fixes */
(function(){
function contact(){var btn=[].find.call(document.querySelectorAll('button,a'),function(b){return /Send by email/i.test(b.textContent)});if(!btn)return;var fields=[].slice.call(document.querySelectorAll('main input,main textarea')).filter(function(x){return x.type!=='hidden'&&x.type!=='checkbox'});function up(){var full=fields.length&&fields.every(function(x){return x.value&&x.value.trim()});btn.style.background=full?'linear-gradient(90deg,#22D3EE,#8B5CF6)':'#6b6b6b';btn.style.color=full?'#031018':'#e5e7eb';btn.style.opacity=full?'1':'.75';btn.style.filter='none';}fields.forEach(function(x){['input','keyup','change'].forEach(function(e){x.addEventListener(e,up)})});up();setInterval(up,700);}
function caps(){var p=location.pathname;if(!(p.indexOf('/articles')===0||p.indexOf('/category')===0))return;var cards=[].slice.call(document.querySelectorAll('main .card,main article')).filter(function(c){return c.querySelector('a[href*="/articles/"]')});var btns=[].slice.call(document.querySelectorAll('.dn-showmore'));btns.slice(1).forEach(function(b){b.remove()});if(cards.length<=10){btns.forEach(function(b){b.remove()});cards.forEach(function(c){c.classList.remove('dn-hidden')});return;}var expanded=document.body.dataset.dnCap23==='1';cards.forEach(function(c,i){c.classList.toggle('dn-hidden',!expanded&&i>=10)});var btn=btns[0];if(btn){btn.style.display=expanded?'none':'';btn.onclick=function(){document.body.dataset.dnCap23='1';caps();};}}
function run(){contact();caps();}
document.addEventListener('DOMContentLoaded',run);[400,1200,2600,4500].forEach(function(t){setTimeout(run,t)});
})();
setInterval(function(){try{caps()}catch(e){}},700);
(function(){function hd(){document.querySelectorAll('main *').forEach(function(el){if(el.children.length===0&&/^\d{4}-\d{2}-\d{2}$/.test(el.textContent.trim())){var d=new Date(el.textContent.trim()+'T00:00:00Z');el.textContent=d.toLocaleDateString('en-GB',{day:'numeric',month:'long',year:'numeric',timeZone:'UTC'});}});}hd();setInterval(hd,3000);})();
document.addEventListener('click',function(e){var b=e.target.closest&&e.target.closest('.xai>button');if(!b)return;var d=b.parentElement.querySelector('div');if(d)d.style.display=b.parentElement.classList.contains('open')?'block':'none';});
setInterval(function(){document.querySelectorAll('.xai').forEach(function(x){var d=x.querySelector(':scope>div');if(d)d.style.display=x.classList.contains('open')?'block':'none';});},500);
/* Text size 5 levels */
(function(){var L=[['Small',90],['Normal',100],['Large',112],['Extra Large',125],['Huge',140]];
function cur(){var v=parseInt(localStorage.getItem('denoriva-text-size')||'100',10);return L.some(function(x){return x[1]===v})?v:100;}
function apply(v){document.documentElement.style.fontSize=v+'%';document.documentElement.dataset.textSize=v;try{localStorage.setItem('denoriva-text-size',v)}catch(e){}document.querySelectorAll('.dn-textsize select').forEach(function(s){s.value=v});}
function make(cls){var d=document.createElement('label');d.className='dn-textsize '+cls;d.innerHTML='<span aria-hidden="true">A</span><select aria-label="Text size">'+L.map(function(x){return '<option value="'+x[1]+'">'+x[0]+'</option>'}).join('')+'</select>';d.querySelector('select').addEventListener('change',function(e){apply(parseInt(e.target.value,10))});return d;}
function add(){var slot=document.querySelector('[data-text-size-slot]');if(slot&&!slot.querySelector('.dn-textsize'))slot.appendChild(make('dn-textsize-page'));
apply(cur());}
document.addEventListener('DOMContentLoaded',add);[300,1200].forEach(function(t){setTimeout(add,t)});apply(cur());})();

/* Static FAQ (h3+p) -> tap accordion, same .xai behaviour as article FAQ. */
document.querySelectorAll('.dn-faq:not(.dn-rq)').forEach(function(sec){
  sec.querySelectorAll(':scope > h3').forEach(function(h){
    var p=h.nextElementSibling; if(!p||p.tagName!=='P')return;
    var wrap=document.createElement('div'); wrap.className='xai';
    var btn=document.createElement('button'); btn.type='button'; btn.setAttribute('aria-expanded','false'); btn.textContent=h.textContent;
    var body=document.createElement('div'); body.className='xa'; body.hidden=true; body.appendChild(p.cloneNode(true));
    wrap.appendChild(btn); wrap.appendChild(body); h.replaceWith(wrap); p.remove();
  });
});
(function(){var v=localStorage.getItem('denoriva-text-size')||'100';document.documentElement.style.fontSize=v+'%';document.body.style.fontSize='';})();

/* ONE single menu for ALL pages (old + new). Source of truth: Admin Panel
   Menu Manager -> Worker /api/menu (KV panel.menuFooter.menuItems).
   Fallback below only if the API is unreachable. No per-page menus. */
(function(){
var FALLBACK=[['Home','/'],['Articles','/articles/'],['Denoriva 30','/denoriva-30/'],['Games','/games/'],['Tools','/tools/'],['Shop','/shop/'],['Videos','/videos/'],['Archive','/archive/'],['Text Size','/text-size/'],['About','/about/'],['Contact','/contact/']].map(function(x,i){return{label:x[0],url:x[1],order:i+1};});
var items=FALLBACK, sig='';
function drawers(){
  var list=[].slice.call(document.querySelectorAll('#mnav,nav.mainnav,.dn-drawer'));
  if(!list.length && document.body){
    var nav=document.createElement('nav'); nav.id='mnav'; nav.className='mnav dn-drawer'; nav.setAttribute('aria-label','Menu');
    document.body.appendChild(nav); list=[nav];
  }
  return list;
}
function build(){
  var key=items.map(function(x){return x.label+'|'+x.url;}).join(',');
  drawers().forEach(function(d){
    if(d.dataset.oneMenu===key) return;
    d.dataset.oneMenu=key;
    var close=d.querySelector('.kdx,.dn-close');
    d.innerHTML='';
    if(close) d.appendChild(close);
    items.forEach(function(x){
      var a=document.createElement('a'); a.href=x.url; a.textContent=x.label; a.setAttribute('aria-label',x.label);
      if(x.url===location.pathname) a.setAttribute('aria-current','page');
      d.appendChild(a);
    });
  });
}
function load(){
  fetch('/api/menu',{cache:'no-store'}).then(function(r){return r.json();}).then(function(j){
    if(j&&j.ok&&Array.isArray(j.items)&&j.items.length){
      items=j.items.filter(function(x){return x&&x.label&&/^\//.test(x.url||'');})
        .sort(function(a,b){return (a.order||99)-(b.order||99);});
      if(!items.length) items=FALLBACK;
    }
    build();
  }).catch(function(){ build(); });
}
build(); load();
document.addEventListener('DOMContentLoaded',function(){build();load();});
setInterval(build,1000);
})();
(function(){var t;document.addEventListener('input',function(e){if(e.target&&/search/i.test(e.target.id+' '+e.target.className+' '+(e.target.placeholder||''))){clearTimeout(t);var v=e.target.value;t=setTimeout(function(){if(typeof window.search==='function')window.search(v);},250);}},true);
document.querySelectorAll('img:not([loading])').forEach(function(i){i.loading='lazy';i.decoding='async';});})();
/* Perf: optimistic feedback + skeleton cleanup + CLS image hints */
document.addEventListener('submit',function(e){var f=e.target;if(f&&f.tagName==='FORM'){f.setAttribute('aria-busy','true');var b=f.querySelector('button[type="submit"],button:not([type])');if(b&&!b.dataset.orig){b.dataset.orig=b.textContent;b.textContent='Sending...';}setTimeout(function(){f.removeAttribute('aria-busy');if(b&&b.dataset.orig)b.textContent=b.dataset.orig;},8000);}},true);
document.querySelectorAll('img:not([loading])').forEach(function(i){i.loading='lazy';i.decoding='async';});
window.addEventListener('load',function(){document.querySelectorAll('.dn-skeleton').forEach(function(s){s.classList.remove('dn-skeleton');});});
(function(){document.querySelectorAll('header .tools,header .bar').forEach(function(b){if(b.querySelector('.dn-head-contact'))return;var a=document.createElement('a');a.className='dn-head-contact';a.href='/contact/';a.textContent='Contact';a.setAttribute('aria-label','Contact Denoriva');b.appendChild(a);});var n=document.querySelector('#nav');if(n&&!n.getAttribute('aria-label'))n.setAttribute('aria-label','Main menu');})();
/* PC round: dedupe Contact/Editor, TOC headings only, search ?q, WhatsApp contact, Aa label */
(function(){
 function fix(){
  var seen={};document.querySelectorAll('header a[href="/contact/"],header .dn-head-contact').forEach(function(a){if(seen.c)a.remove();seen.c=1;});
  var eh={};document.querySelectorAll('h2').forEach(function(h){var t=h.textContent.trim().toLowerCase();if(t.indexOf("editor")===0){if(eh[t])h.remove();eh[t]=1;}});
  document.querySelectorAll('.toc p,.dn-toc p').forEach(function(p){p.remove();});
  document.querySelectorAll('a[href="/text-size/"]').forEach(function(a){if(a.textContent.trim()==='Aa')a.textContent='Text Size';a.setAttribute('aria-label','Text Size');});
  if(location.pathname==='/contact/'&&!document.querySelector('a[href*="whatsapp.com/channel"]')){var m=document.querySelector('main');if(m){var p=document.createElement('p');p.innerHTML='<a class="btn" href="https://whatsapp.com/channel/0029Vb9chYf7DAWsoUQe2n0S">Follow on WhatsApp</a>';m.appendChild(p);}}
  var q=new URLSearchParams(location.search).get('q');
  if(q&&!window.__dnQ){window.__dnQ=1;var inp=document.querySelector('input[type="search"],#q,.xov input');if(inp){inp.value=q;inp.dispatchEvent(new Event('input',{bubbles:true}));}var ov=document.querySelector('.xov');if(ov)ov.hidden=false;}
 }
 fix();document.addEventListener('DOMContentLoaded',fix);setTimeout(fix,600);
})();
/* PC navigation round: dedupe + TOC headings + search close + contact WhatsApp, repeated for in-site navigation */
(function(){function fix(){
 document.querySelectorAll('.dn-head-contact').forEach(function(a){a.remove();});
 var seen={};document.querySelectorAll('h2').forEach(function(h){var t=h.textContent.trim().toLowerCase();if(t.indexOf('editor')===0){if(seen[t]){var s=h.closest('section');if(s)s.remove();else h.remove();}seen[t]=1;}});
 document.querySelectorAll('.toc p,.dn-toc p,.toc small,.dn-toc small').forEach(function(p){p.remove();});
 document.querySelectorAll('a[href="/text-size/"]').forEach(function(a){if(a.textContent.trim()==='Aa'||!a.textContent.trim())a.textContent='Text Size';a.setAttribute('aria-label','Text Size');});
 document.querySelectorAll('[data-xov-close]').forEach(function(b){if(!b.textContent.trim())b.textContent='Close';b.setAttribute('aria-label','Close search');});
 if(location.pathname==='/contact/'){var m=document.querySelector('main');if(m&&!m.querySelector('a[href*="whatsapp.com/channel"]')){var p=document.createElement('p');p.innerHTML='<a class="btn" href="https://whatsapp.com/channel/0029Vb9chYf7DAWsoUQe2n0S">Follow on WhatsApp</a>';m.appendChild(p);}}
}
fix();document.addEventListener('DOMContentLoaded',fix);setInterval(fix,1200);})();
/* PC headers2 dedupe + TOC heading text only */
(function(){function fix(){
 document.querySelectorAll('header a[href="/contact/"]').forEach(function(a){if(!a.closest('#mnav,nav.mainnav,.dn-drawer'))a.remove();});
 var seen={};document.querySelectorAll('h1,h2,h3').forEach(function(h){var t=h.textContent.trim().toLowerCase().replace(/\s+/g,' ');if(t.indexOf('editor')>-1){if(seen[t]){var s=h.closest('section');if(s&&s.querySelectorAll('h2').length<3)s.remove();else h.remove();}seen[t]=1;}});
 document.querySelectorAll('.toc a,.dn-toc a').forEach(function(a){var t=a.textContent.trim().replace(/\s+/g,' ');if(t.length>110){var cut=t.slice(0,110);var dot=cut.lastIndexOf('. ');a.textContent=(dot>40?cut.slice(0,dot):cut.trim())+'…';}});
 document.querySelectorAll('a[href="/text-size/"]').forEach(function(a){if(a.textContent.trim().length<3)a.textContent='Text Size';});
}
fix();document.addEventListener('DOMContentLoaded',fix);setInterval(fix,1500);})();
(function(){function fix(){document.querySelectorAll('header a[href="/contact/"]').forEach(function(a){if(!a.closest('#mnav,nav.mainnav,.dn-drawer'))a.remove();});var seen={};document.querySelectorAll('h1,h2').forEach(function(h){var t=h.textContent.trim().toLowerCase();if(t.indexOf("editor")>-1){if(seen[t])h.remove();seen[t]=1;}});document.querySelectorAll('a,button').forEach(function(el){if(el.textContent.trim()==='Aa'){el.textContent='Text Size';el.setAttribute('aria-label','Text Size');}});if(location.pathname.indexOf('/contact')===0&&!document.querySelector('main a[href*="whatsapp.com/channel"]')){var m=document.querySelector('main');if(m){var a=document.createElement('a');a.href='https://whatsapp.com/channel/denoriva';a.textContent='Follow on WhatsApp Channel';a.className='btn';m.appendChild(a);}}}fix();setInterval(fix,1200);})();
/* PC second-menu round: one menu element in header, duplicates removed, close works */
(function(){function fix(){
 document.querySelectorAll('.dn-nav,#nav').forEach(function(n){n.remove();});
 var menus=[].slice.call(document.querySelectorAll('#mnav,nav.mainnav,.dn-drawer'));
 menus.slice(1).forEach(function(m){m.remove();});
 var menu=menus[0],bar=document.querySelector('header .bar,header .dn-bar,.dn-head .dn-bar');
 if(menu&&bar&&menu.parentElement!==bar&&window.innerWidth>=960){var tools=bar.querySelector('.tools');if(tools)bar.insertBefore(menu,tools);else bar.appendChild(menu);}
 document.querySelectorAll('.kdx,.dn-close').forEach(function(b){if(b.dataset.dnClose)return;b.dataset.dnClose='1';b.addEventListener('click',function(){var d=b.closest('#mnav,nav.mainnav,.dn-drawer');if(d){d.classList.remove('open');d.setAttribute('aria-hidden','true');}document.querySelectorAll('.burger,.dn-burger').forEach(function(x){x.setAttribute('aria-expanded','false');});});});
 document.querySelectorAll('header a[href="/contact/"]').forEach(function(a){if(!a.closest('#mnav,nav.mainnav,.dn-drawer'))a.remove();});
 var seen={};document.querySelectorAll('h2').forEach(function(h){var t=h.textContent.trim().toLowerCase().replace(/\s+/g,' ');if(t.indexOf('editor')>-1){if(seen[t]){var s=h.closest('section');if(s)s.remove();else h.remove();}seen[t]=1;}});
 document.querySelectorAll('.toc a,.dn-toc a').forEach(function(a){var t=a.textContent.trim().replace(/\s+/g,' ');if(t.length>80){var cut=t.slice(0,80);var dot=cut.lastIndexOf('. ');a.textContent=(dot>30?cut.slice(0,dot):cut.trim())+'…';}});
 document.querySelectorAll('a,button,span').forEach(function(el){if(el.children.length===0&&el.textContent.trim()==='Aa'){el.textContent='Text Size';}});
 if(location.pathname.indexOf('/contact')===0){var m=document.querySelector('main');if(m){var links=[].slice.call(m.querySelectorAll('a[href*="whatsapp.com/channel"]'));links.slice(1).forEach(function(a){a.remove();});var wa=links[0];if(!wa){wa=document.createElement('a');wa.href='https://whatsapp.com/channel/0029Vb9chYf7DAWsoUQe2n0S';wa.textContent='Follow on WhatsApp Channel';wa.className='btn';}var form=m.querySelector('form');if(form&&wa.nextElementSibling!==form)form.before(wa);else if(!wa.parentElement)m.appendChild(wa);}}
 var q=new URLSearchParams(location.search).get('q');
 if(q&&location.pathname!=='/'&&!document.querySelector('.xov')){/* search lives on home overlay */ }
 document.querySelectorAll('.xov input,#q').forEach(function(inp){if(inp.dataset.dnFilter)return;inp.dataset.dnFilter='1';inp.addEventListener('input',function(){var v=inp.value.trim().toLowerCase();if(v.length<3)return;document.querySelectorAll('#res .card,#res article,.xov .card').forEach(function(c){c.style.display=c.textContent.toLowerCase().indexOf(v)>-1?'':'none';});});});
}
fix();document.addEventListener('DOMContentLoaded',fix);setInterval(fix,1200);})();
(function(){function fix(){var menus=document.querySelectorAll('#mnav,nav.mainnav,.dn-drawer');menus.forEach(function(m,i){if(i>0)m.remove();});document.querySelectorAll('.dn-nav,#nav').forEach(function(n){n.remove();});var heads={};document.querySelectorAll('h2').forEach(function(h){var t=h.textContent.trim();if(t&&heads[t]&&/Editor/.test(t)){var s=h.closest('section')||h;s.remove();}heads[t]=1;});}
fix();setInterval(fix,1500);})();
(function(){function fix(){
 document.querySelectorAll('.dn-nav,#nav').forEach(function(n){n.remove();});
 var menus=[].slice.call(document.querySelectorAll('#mnav,nav.mainnav,.dn-drawer'));menus.slice(1).forEach(function(m){m.remove();});
 var menu=menus[0],bar=document.querySelector('header .bar,header .dn-bar,.dn-head .dn-bar');
 if(menu&&bar&&menu.parentElement!==bar&&window.innerWidth>=960)bar.appendChild(menu);
 document.querySelectorAll('header a[href="/contact/"]').forEach(function(a){if(!a.closest('#mnav,nav.mainnav,.dn-drawer'))a.remove();});
 var seen={};document.querySelectorAll('h2').forEach(function(h){var t=h.textContent.trim().toLowerCase();if(t.indexOf('editor')>-1){if(seen[t]){var s=h.closest('section');if(s)s.remove();else h.remove();}seen[t]=1;}});
 document.querySelectorAll('.toc p,.dn-toc p,.toc small,.dn-toc small').forEach(function(p){p.remove();});
 document.querySelectorAll('a,button,span').forEach(function(el){if(el.children.length===0&&el.textContent.trim()==='Aa')el.textContent='Text Size';});
 if(location.pathname.indexOf('/contact')===0){var m=document.querySelector('main');if(m){var links=[].slice.call(m.querySelectorAll('a[href*="whatsapp.com/channel"]'));links.slice(1).forEach(function(a){a.remove();});if(!links[0]){var a=document.createElement('a');a.href='https://whatsapp.com/channel/0029Vb9chYf7DAWsoUQe2n0S';a.textContent='Follow on WhatsApp Channel';a.className='btn';var f=m.querySelector('form');if(f)f.before(a);else m.appendChild(a);}}}
}
fix();document.addEventListener('DOMContentLoaded',fix);setInterval(fix,1200);})();
(function(){function fix(){document.querySelectorAll('#tabs,.tabs').forEach(function(t){t.remove();});var m=document.querySelector('#mnav,nav.mainnav,.dn-drawer');if(m&&m.querySelectorAll('a').length<11&&!m.dataset.apiMenu){m.dataset.apiMenu='1';fetch('/api/menu').then(function(r){return r.json();}).then(function(d){var items=(d&&d.items)||[];if(items.length>=11){m.innerHTML='';items.forEach(function(x){var a=document.createElement('a');a.href=x.url||x.href;a.textContent=x.label||x.name;if(a.getAttribute('href')===location.pathname)a.setAttribute('aria-current','page');m.appendChild(a);});}}).catch(function(){});}}
fix();setInterval(fix,1500);})();
/* PC settled3 guard */
(function(){var fallback=[['Home','/'],['Articles','/articles/'],['Denoriva 30','/denoriva-30/'],['Games','/games/'],['Tools','/tools/'],['Shop','/shop/'],['Videos','/videos/'],['Archive','/archive/'],['Text Size','/text-size/'],['About','/about/'],['Contact','/contact/']];
function render(menu,items){var close=menu.querySelector('.kdx,.dn-close');menu.innerHTML='';if(close)menu.appendChild(close);items.forEach(function(x){var a=document.createElement('a');a.href=x[1]||x.url||x.href;a.textContent=x[0]||x.label||x.name;if(a.getAttribute('href')===location.pathname)a.setAttribute('aria-current','page');menu.appendChild(a);});}
function fix(){
 document.querySelectorAll('#tabs,.tabs,.kbar,.dn-nav,#nav').forEach(function(n){n.remove();});
 var menus=[].slice.call(document.querySelectorAll('#mnav,nav.mainnav,.dn-drawer'));menus.slice(1).forEach(function(m){m.remove();});
 var menu=menus[0],bar=document.querySelector('header .bar,header .dn-bar,.dn-head .dn-bar');
 if(menu&&bar&&menu.parentElement!==bar&&window.innerWidth>=960)bar.appendChild(menu);
 if(menu&&menu.querySelectorAll('a').length<11&&!menu.dataset.settledMenu){menu.dataset.settledMenu='1';fetch('/api/menu').then(function(r){if(!r.ok)throw 0;return r.json();}).then(function(d){var items=(d&&d.items)||[];render(menu,items.length>=11?items:fallback);}).catch(function(){render(menu,fallback);});}
 document.querySelectorAll('header a[href="/contact/"]').forEach(function(a){if(!a.closest('#mnav,nav.mainnav,.dn-drawer'))a.remove();});
 var seen={};document.querySelectorAll('h2').forEach(function(h){var t=h.textContent.trim().toLowerCase().replace(/\s+/g,' ');if(t.indexOf('editor')>-1){if(seen[t]){var s=h.closest('section');if(s)s.remove();else h.remove();}seen[t]=1;}});
 document.querySelectorAll('.toc p,.dn-toc p,.toc small,.dn-toc small').forEach(function(p){p.remove();});
 document.querySelectorAll('a,button,span').forEach(function(el){if(el.children.length===0&&(el.textContent.trim()==='Aa'||el.textContent.trim()==='A')){el.textContent='Text Size';el.setAttribute('aria-label','Text Size');}});
 if(location.pathname.indexOf('/archive')===0){var facts={};document.querySelectorAll('.dn-fact').forEach(function(el){var a=el.querySelector('a[href]');var k=(a?a.getAttribute('href'):'')+'|'+el.textContent.trim().slice(0,120);if(facts[k])el.remove();facts[k]=1;});}
 if(location.pathname.indexOf('/contact')===0){var m=document.querySelector('main');if(m){var links=[].slice.call(m.querySelectorAll('a[href*="whatsapp.com/channel"]'));links.slice(1).forEach(function(a){a.remove();});var wa=links[0];if(!wa){wa=document.createElement('a');wa.href='https://whatsapp.com/channel/0029Vb9chYf7DAWsoUQe2n0S';wa.textContent='Follow on WhatsApp Channel';wa.className='btn';}var form=m.querySelector('form');if(form&&wa.nextElementSibling!==form)form.before(wa);else if(!wa.parentElement)m.appendChild(wa);}}
 document.querySelectorAll('.xov input,#q,input[type="search"]').forEach(function(inp){if(inp.dataset.settledFilter)return;inp.dataset.settledFilter='1';inp.addEventListener('input',function(){var terms=inp.value.trim().toLowerCase().split(/\s+/).filter(Boolean);if(!terms.length)return;document.querySelectorAll('#res .card,#res article,.xov .card,.xov article').forEach(function(c){var t=c.textContent.toLowerCase();c.style.display=terms.every(function(x){return t.indexOf(x)>-1;})?'':'none';});});});
}
fix();document.addEventListener('DOMContentLoaded',fix);setInterval(fix,1500);})();
/* Round43 */
(function(){function fix(){try{
document.querySelectorAll('main h3').forEach(function(h){var t=h.textContent.trim();if(t.length>120&&!h.dataset.r43){h.dataset.r43='1';var cut=t.search(/[.!?]\s/);var head=cut>10&&cut<100?t.slice(0,cut+1):t.slice(0,70).replace(/\s+\S*$/,'');var rest=t.slice(head.length).trim();h.textContent=head;if(rest){var p=document.createElement('p');p.textContent=rest;h.after(p);}}});
document.querySelectorAll('.toc a').forEach(function(a){var t=a.textContent.trim();if(t.length>70)a.textContent=t.slice(0,67).replace(/\s+\S*$/,'')+'…';});
if(location.pathname==='/'){var seen={};document.querySelectorAll('main a[href^="/articles/"]').forEach(function(a){var card=a.closest('.card,article,li');if(!card)return;if(seen[a.href])card.style.display='none';else seen[a.href]=1;});}
if(location.pathname==='/contact/'){var w=document.querySelector('main a[href*="whatsapp.com/channel"]');var f=document.querySelector('main form');if(w&&f&&w.compareDocumentPosition(f)&4){f.before(w);w.style.display='inline-flex';w.style.margin='12px 0';}}
}catch(e){}}fix();setInterval(fix,1500);})();
/* PC settled4 guard: one menu only, duplicates, TOC, WhatsApp before form */
(function(){function fix(){try{
 document.querySelectorAll('#nav,#tabs,.tabs,.kbar,.dn-nav').forEach(function(n){n.remove();});
 var menus=[].slice.call(document.querySelectorAll('#mnav,nav.mainnav,.dn-drawer'));menus.slice(1).forEach(function(m){m.remove();});
 var menu=menus[0],bar=document.querySelector('header .bar,header .dn-bar,.dn-head .dn-bar');
 if(menu&&bar&&menu.parentElement!==bar&&window.innerWidth>=960)bar.appendChild(menu);
 document.querySelectorAll('header a[href="/contact/"]').forEach(function(a){if(!a.closest('#mnav,nav.mainnav,.dn-drawer'))a.remove();});
 document.querySelectorAll('.toc p,.dn-toc p,.toc small,.dn-toc small').forEach(function(p){p.remove();});
 document.querySelectorAll('.toc a,.dn-toc a').forEach(function(a){var t=a.textContent.trim().replace(/\s+/g,' ');if(t.length>70)a.textContent=t.slice(0,67).replace(/\s+\S*$/,'')+'…';});
 if(location.pathname==='/'){var seen={};document.querySelectorAll('main a[href^="/articles/"]').forEach(function(a){var card=a.closest('.card,article,li');if(!card)return;if(seen[a.href])card.style.display='none';else seen[a.href]=1;});}
 if(location.pathname.indexOf('/contact')===0){var m=document.querySelector('main');if(m){var links=[].slice.call(m.querySelectorAll('a[href*="whatsapp.com/channel"]'));links.slice(1).forEach(function(a){a.remove();});var wa=links[0],form=m.querySelector('form');if(!wa){wa=document.createElement('a');wa.href='https://whatsapp.com/channel/0029Vb9chYf7DAWsoUQe2n0S';wa.textContent='Follow on WhatsApp Channel';wa.className='btn';}if(form&&wa.nextElementSibling!==form)form.before(wa);else if(!wa.parentElement)m.appendChild(wa);}}
}catch(e){}}fix();document.addEventListener('DOMContentLoaded',fix);setInterval(fix,1500);})();
(function(){function fix(){document.querySelectorAll('.toc a,.dn-toc a').forEach(function(a){var t=(a.textContent||'').trim();if(t.length>70){var s=t.split(/[.!?]\s/)[0];a.textContent=(s.length>12?s:t.slice(0,67).trim())+'…';}else if(t&&/^[a-z]/.test(t)){a.textContent=t.charAt(0).toUpperCase()+t.slice(1);}});var seen={};document.querySelectorAll('main .card a[href^="/articles/"],main .card a[href^="/videos/"]').forEach(function(a){var h=a.getAttribute('href');if(!h||h==='#')return;var card=a.closest('.card,.tile');if(!card)return;if(seen[h]&&seen[h]!==card){card.style.display='none';}else seen[h]=card;});document.querySelectorAll('main section,main .sec').forEach(function(s){var h=s.querySelector('h2,h3');if(h&&/editor|picks/i.test(h.textContent)&&!s.querySelector('.card,article,li,a[href^="/articles/"]'))s.style.display='none';});}fix();setInterval(fix,1500);})();
/* PC About/Archive settled guard */
(function(){function fix(){try{
 document.querySelectorAll('#nav,#tabs,.tabs,.kbar,.dn-nav').forEach(function(n){n.remove();});
 var menus=[].slice.call(document.querySelectorAll('header #mnav,header nav.mainnav,header .dn-drawer,#mnav,nav.mainnav,.dn-drawer'));
 var uniq=[];menus.forEach(function(m){if(uniq.indexOf(m)<0)uniq.push(m);});uniq.slice(1).forEach(function(m){m.remove();});
 document.querySelectorAll('header a[href="/contact/"]').forEach(function(a){if(!a.closest('#mnav,nav.mainnav,.dn-drawer'))a.remove();});
 document.querySelectorAll('.toc p,.dn-toc p,.toc small,.dn-toc small').forEach(function(p){p.remove();});
 document.querySelectorAll('.toc a,.dn-toc a').forEach(function(a){var t=(a.textContent||'').trim().replace(/\s+/g,' ');if(t.length>999)t=t.split(/\s+/).slice(0,5).join(' ').replace(/[.,:;…]+$/,'');if(t)a.textContent=t.charAt(0).toUpperCase()+t.slice(1);});
 var seenH={};document.querySelectorAll('main h2').forEach(function(h){var t=h.textContent.trim().toLowerCase().replace(/\s+/g,' ');if(!t)return;if(seenH[t]){var s=h.closest('section');if(s&&s.querySelectorAll('h2').length===1)s.style.display='none';else h.style.display='none';}else seenH[t]=1;});
 var seenC={};document.querySelectorAll('main .card a[href^="/articles/"],main .card a[href^="/videos/"]').forEach(function(a){var h=a.getAttribute('href');if(!h||h==='#')return;var card=a.closest('.card,.tile');if(!card||card.closest('header,footer,nav,.toc'))return;if(seenC[h]&&seenC[h]!==card)card.style.display='none';else seenC[h]=card;});
 if(location.pathname.indexOf('/contact')===0){var m=document.querySelector('main');if(m){var links=[].slice.call(m.querySelectorAll('a[href*="whatsapp.com/channel"]'));links.slice(1).forEach(function(a){a.remove();});var wa=links[0],form=m.querySelector('form');if(!wa){wa=document.createElement('a');wa.href='https://whatsapp.com/channel/0029Vb9chYf7DAWsoUQe2n0S';wa.textContent='Follow on WhatsApp Channel';wa.className='btn';}if(form&&wa.nextElementSibling!==form)form.before(wa);else if(!wa.parentElement)m.appendChild(wa);}}
}catch(e){}}fix();document.addEventListener('DOMContentLoaded',fix);setInterval(fix,1500);})();
(function(){function fix(){document.querySelectorAll('.toc p,.toc small').forEach(function(e){e.remove()});document.querySelectorAll('main h2').forEach(function(h){if(/Editor|Picks/i.test(h.textContent)){var s=h.closest('section')||h.parentElement;if(s&&!s.querySelector('a[href*="/articles/"]'))s.style.display='none'}});if(location.pathname==='/contact/'){var bs=[].slice.call(document.querySelectorAll('a')).filter(function(a){return /WhatsApp/i.test(a.textContent)});bs.slice(1).forEach(function(b){b.remove()});var f=document.querySelector('form');if(bs[0]&&f&&bs[0].nextElementSibling!==f)f.parentNode.insertBefore(bs[0],f)}}fix();setInterval(fix,1500)})();
/* Round45 */
(function(){function fix(){try{
 if(location.pathname==='/'){document.querySelectorAll('main section.dn-dupe-hide').forEach(function(s){var h=s.querySelector(':scope > h2,:scope > h3');if(h&&/editor|picks|featured/i.test(h.textContent))s.style.display='none';});
 var seen={};document.querySelectorAll('main a[href^="/articles/"],main a[href^="/videos/"]').forEach(function(a){if(a.closest('header,footer,nav'))return;var card=a.closest('.card,article,li,.dn-card,.tile,.pick')||a.parentElement;if(!card)return;if(seen[a.href]&&seen[a.href]!==card)card.style.display='none';else seen[a.href]=card;});}
 document.querySelectorAll('main h3').forEach(function(h){var t=h.textContent.trim().replace(/\s+/g,' ');if(t.length>45&&!h.dataset.r45){h.dataset.r45='1';var head=t.split(/(?<=[.!?])\s/)[0];if(head.length>70){var m=head.match(/^(.{15,70}?)(?::|;| — | - |,)/);head=m?m[1]:head.split(/\s+/).slice(0,7).join(' ');}head=head.replace(/[.,:;]+$/,'');var rest=t.slice(head.length).trim().replace(/^[.,:;—-]\s*/,'');h.textContent=head.charAt(0).toUpperCase()+head.slice(1);if(rest.length>10){var p=document.createElement('p');p.textContent=rest.charAt(0).toUpperCase()+rest.slice(1);h.after(p);}}});
 document.querySelectorAll('.toc a,.dn-toc a').forEach(function(a){var id=(a.getAttribute('href')||'').slice(1);var h=id&&document.getElementById(id);if(h&&/^H[23]$/.test(h.tagName))a.textContent=h.textContent.trim();});
 if(location.pathname.indexOf('/contact')===0){var wa=document.querySelector('main a[href*="whatsapp.com/channel"]');var intro=document.querySelector('main h1');if(wa&&intro&&wa.previousElementSibling!==intro)intro.after(wa);}
}catch(e){}}fix();document.addEventListener('DOMContentLoaded',fix);setInterval(fix,1500);})();
setInterval(function(){document.querySelectorAll('main section').forEach(function(s){var h=s.querySelector('h2');if(h&&/editor|picks|featured/i.test(h.textContent)&&!s.querySelector('a[href*="/articles/"]'))s.style.display='';});var seen={};document.querySelectorAll('main a[href*="/articles/"]').forEach(function(a){var c=a.closest('.card,.tile');if(!c)return;if(seen[a.href])c.style.display='none';else seen[a.href]=1;});if(location.pathname==='/contact/'){var wa=[].slice.call(document.querySelectorAll('main a[href*="whatsapp"]'));wa.slice(1).forEach(function(x){x.remove();});var h1=document.querySelector('main h1');if(wa[0]&&h1&&wa[0].previousElementSibling!==h1)h1.after(wa[0]);}},1500);
/* PC hero/cards final guard */
(function(){function fix(){try{
 // Restore first occurrence cards hidden by earlier dedupe guards; hide only true later duplicates
 var seen={};document.querySelectorAll('main .card,main article,main .dn-card,main .tile').forEach(function(card){var a=card.querySelector('a[href^="/articles/"],a[href^="/videos/"]');if(!a)return;var h=a.getAttribute('href');if(seen[h]&&seen[h]!==card){card.style.display='none';}else{seen[h]=card;if(card.style.display==='none')card.style.display='';}});
 document.querySelectorAll('main section,main .sec').forEach(function(s){if(s.style.display==='none'&&s.querySelector('.card,article'))s.style.display='';});
 document.querySelectorAll('.toc p,.dn-toc p,.toc small,.dn-toc small').forEach(function(p){p.remove();});
 if(location.pathname.indexOf('/archive')===0){var facts=[].slice.call(document.querySelectorAll('.dn-fact')).filter(function(el){return !el.closest('#dn-today');});if(facts.length>1&&facts[0].parentElement){var parent=facts[0].parentElement;var sorted=facts.slice().sort(function(x,y){function d(el){var m=(el.getAttribute('data-text')||el.textContent).match(/(\d{1,2})\s+(january|february|march|april|may|june|july|august|september|october|november|december)\s+(\d{4})/i);return m?Date.parse(m[1]+' '+m[2]+' '+m[3]):0;}return d(y)-d(x);});sorted.forEach(function(el){parent.appendChild(el);});}}
 if(location.pathname.indexOf('/contact')===0){var m=document.querySelector('main');if(m){var links=[].slice.call(m.querySelectorAll('a[href*="whatsapp.com/channel"]'));links.slice(1).forEach(function(a){a.remove();});var wa=links[0];if(!wa){wa=document.createElement('a');wa.href='https://whatsapp.com/channel/0029Vb9chYf7DAWsoUQe2n0S';wa.textContent='Follow on WhatsApp Channel';wa.className='btn';}wa.style.display='inline-flex';var h1=m.querySelector('h1');if(h1&&wa.previousElementSibling!==h1)h1.after(wa);}}
}catch(e){}}fix();document.addEventListener('DOMContentLoaded',fix);setInterval(fix,1500);})();
/* Round46 */
(function(){function fix(){try{
 if(location.pathname==='/'){document.querySelectorAll('main section').forEach(function(s){var h=s.querySelector(':scope > h2,:scope > h3,h2');if(h&&/editor|picks|featured/i.test(h.textContent)&&!s.querySelector('a[href^="/articles/"],a[href^="/videos/"]'))s.style.display='none';});
 var seen={};document.querySelectorAll('main .card,main article,main .dn-card,main .tile,main li').forEach(function(card){var a=card.querySelector('a[href^="/articles/"],a[href^="/videos/"]');if(!a)return;var h=a.getAttribute('href');if(seen[h]&&seen[h]!==card)card.remove();else seen[h]=card;});
 document.querySelectorAll('header a[href="/contact/"]').forEach(function(a){if(!a.closest('#mnav,nav.mainnav,.dn-drawer,.mnav'))a.remove();});}
 document.querySelectorAll('main h3').forEach(function(h){var t=h.textContent.trim().replace(/\s+/g,' ');if(t.length>38&&!h.dataset.r46){h.dataset.r46='1';var head=null;var m=t.match(/^(.{12,40}?[a-z])\s+([A-Z][a-z]+\s.*)$/);if(m)head=m[1];else{var s=t.split(/(?<=[.!?])\s/)[0];if(s.length<=40)head=s;else{var c=s.match(/^(.{15,40}?)(?::|;| — | - |,)/);head=c?c[1]:s.split(/\s+/).slice(0,5).join(' ');}}head=head.replace(/[.,:;]+$/,'');var rest=t.slice(head.length).trim().replace(/^[.,:;—-]\s*/,'');h.textContent=head.charAt(0).toUpperCase()+head.slice(1);if(rest.length>10){var p=document.createElement('p');p.textContent=rest.charAt(0).toUpperCase()+rest.slice(1);h.after(p);}}});
 document.querySelectorAll('.toc a,.dn-toc a').forEach(function(a){var id=(a.getAttribute('href')||'').slice(1);var h=id&&document.getElementById(id);if(h&&/^H[23]$/.test(h.tagName))a.textContent=h.textContent.trim();});
 if(location.pathname.indexOf('/archive')===0){var today=document.querySelector('#dn-today');if(today&&/protein/i.test(today.textContent)){var chip=today.querySelector('.chip');if(chip){chip.textContent='Biology';chip.className='chip biology';}}}
}catch(e){}}fix();document.addEventListener('DOMContentLoaded',fix);setInterval(fix,1500);})();
/* PC hero articles final */
(function(){function fix(){try{
 document.querySelectorAll('.hero,main,main section').forEach(function(e){e.style.opacity='1';e.style.visibility='visible';});
 if(location.pathname==='/articles/'||location.pathname.indexOf('/category/')===0){var cards=document.querySelectorAll('main .card,main article,main .tile');cards.forEach(function(c,i){if(i<10){c.style.display='';c.hidden=false;c.style.opacity='1';c.style.visibility='visible';}});document.querySelectorAll('main h1,main h2,.filters,.filter,[data-filter]').forEach(function(e){e.style.display='';e.hidden=false;e.style.visibility='visible';e.style.opacity='1';});}
 document.querySelectorAll('main section').forEach(function(s){var h=s.querySelector('h2,h3');if(h&&/editor|picks|featured/i.test(h.textContent)&&!s.querySelector('a[href^="/articles/"],a[href^="/videos/"]'))s.style.display='none';});
 document.querySelectorAll('.toc p,.toc small,.dn-toc p,.dn-toc small').forEach(function(e){e.remove();});
 document.querySelectorAll('.toc a,.dn-toc a').forEach(function(a){var id=(a.getAttribute('href')||'').slice(1);var h=id&&document.getElementById(id);if(h&&/^H[23]$/.test(h.tagName))a.textContent=h.textContent.trim();});
 if(location.pathname.indexOf('/contact')===0){var btns=[].slice.call(document.querySelectorAll('main a')).filter(function(a){return /whatsapp/i.test(a.textContent+a.href);});btns.slice(1).forEach(function(a){a.remove();});var h1=document.querySelector('main h1');if(btns[0]&&h1&&btns[0].previousElementSibling!==h1)h1.after(btns[0]);}
}catch(e){}}fix();document.addEventListener('DOMContentLoaded',fix);setInterval(fix,1500);})();
/* PC hero2 final */
(function(){function fix(){try{
 document.querySelectorAll('.hero [class*="fact"],#dn-today,.today-fact').forEach(function(e){e.style.opacity='1';e.style.visibility='visible';if(!e.textContent.trim())e.style.display='none';});
 document.querySelectorAll('main section').forEach(function(s){var h=s.querySelector('h2,h3');if(h&&/editor|picks|featured/i.test(h.textContent)&&!s.querySelector('a[href^="/articles/"],a[href^="/videos/"]'))s.style.display='none';});
 var seen={};document.querySelectorAll('main .card,main .tile').forEach(function(c){var a=c.querySelector('a[href^="/articles/"],a[href^="/videos/"]');if(!a)return;var u=a.getAttribute('href');if(seen[u]&&c.closest('main')){/* keep first only on home */if(location.pathname==='/')c.style.display='none';}else seen[u]=1;});
 document.querySelectorAll('.toc p,.toc small,.dn-toc p,.dn-toc small').forEach(function(e){e.remove();});
 if(location.pathname.indexOf('/contact')===0){var btns=[].slice.call(document.querySelectorAll('main a')).filter(function(a){return /whatsapp/i.test(a.textContent+a.href);});btns.slice(1).forEach(function(a){a.remove();});var h1=document.querySelector('main h1');if(btns[0]&&h1){btns[0].style.display='inline-flex';if(btns[0].previousElementSibling!==h1)h1.after(btns[0]);}}
 if(location.pathname.indexOf('/privacy')===0||location.pathname.indexOf('/terms')===0){document.querySelectorAll('main,main *').forEach(function(e){e.style.opacity='1';e.style.visibility='visible';});}
}catch(e){}}fix();document.addEventListener('DOMContentLoaded',fix);setInterval(fix,1500);})();

/* Round47 final */
(function(){function fix(){try{
 if(location.pathname==='/'){var seen={};document.querySelectorAll('main .card').forEach(function(c){if(c.closest('.xov'))return;var h=c.querySelector('h3');if(!h)return;var t=h.textContent.trim().toLowerCase();if(seen[t])c.remove();else seen[t]=1;});}
 document.querySelectorAll('header a[href="/contact/"],.dn-head a[href="/contact/"]').forEach(function(a){if(!a.closest('#mnav,nav.mainnav,.dn-drawer'))a.remove();});
 document.querySelectorAll('main h3').forEach(function(h){var t=h.textContent.trim();var n=t.replace(/[,\s]+(and|a|an|the|of|to|with)$/i,'');if(n!==t&&n.length>8)h.textContent=n;});
 document.querySelectorAll('.toc a,.dn-toc a').forEach(function(a){var id=(a.getAttribute('href')||'').slice(1);var h=id&&document.getElementById(id);if(h&&/^H[23]$/.test(h.tagName))a.textContent=h.textContent.trim();});
}catch(e){}}fix();document.addEventListener('DOMContentLoaded',fix);setInterval(fix,1500);})();
(function(){function fix(){document.querySelectorAll('.toc p,.toc small').forEach(function(x){x.remove();});document.querySelectorAll('main section').forEach(function(s){var t=(s.querySelector('h2')||{}).textContent||'';if(/Editor|Picks|Featured/.test(t)&&!s.querySelector('a[href*="/articles/"],a[href*="youtube"]'))s.style.display='none';});if(location.pathname==='/contact/'){var bs=[].slice.call(document.querySelectorAll('a[href*="whatsapp"]'));bs.slice(1).forEach(function(x){x.remove();});var h=document.querySelector('main h1');if(bs[0]&&h&&bs[0].previousElementSibling!==h)h.after(bs[0]);}}fix();setInterval(fix,1500);})();
(function(){function fix(){document.querySelectorAll('main section').forEach(function(s){var h=s.querySelector('h2');if(h&&/Editor|Picks|Featured/i.test(h.textContent)&&!s.querySelector('a[href*="/articles/"],a[href*="/videos/"]'))s.style.display='none';});if(/\/contact\//.test(location.pathname)){var btns=[].slice.call(document.querySelectorAll('main a')).filter(function(a){return /whatsapp/i.test(a.href+a.textContent)});btns.slice(1).forEach(function(a){a.remove()});var h1=document.querySelector('main h1');if(h1&&btns[0]&&btns[0].previousElementSibling!==h1)h1.after(btns[0]);if(h1&&!btns[0]){var a=document.createElement('a');a.href='https://whatsapp.com/channel/denoriva';a.textContent='WhatsApp Channel';a.className='btn';h1.after(a);}}}fix();setInterval(fix,1500);})();
/* Round48 */
setInterval(function(){try{
 if(location.pathname==='/'){var seen={};document.querySelectorAll('main .card').forEach(function(c){var t=(c.querySelector('h2,h3')||{}).textContent;if(!t)return;t=t.trim().toLowerCase();if(seen[t])c.remove();else seen[t]=1;});}
 document.querySelectorAll('header a[href="/contact/"]').forEach(function(a){if(!a.closest('#mnav,.dn-drawer,nav.mainnav,.mnav'))a.remove();});
 document.querySelectorAll('main h3').forEach(function(h){var t=h.textContent.trim();if(t.length>45){var s=t.split(/(?<=[.!?])\s/)[0];if(s.length>70)s=s.split(/[:,\u2014-]/)[0];h.textContent=s.replace(/\s+(and|a|an|the|of|to|with)$/i,'');}});
}catch(e){}},1500);
/* PC privacy search hero duplicates headers archive media final ar */
(function(){function fix(){try{
 document.querySelectorAll('.hero,main,main section,main article').forEach(function(e){e.style.opacity='1';e.style.visibility='visible';});
 document.querySelectorAll('.hero [class*="fact"],#dn-today,.today-fact').forEach(function(e){e.style.opacity='1';e.style.visibility='visible';if(!e.textContent.trim())e.style.display='none';});
 if(location.pathname.indexOf('/privacy')===0||location.pathname.indexOf('/terms')===0){document.querySelectorAll('main,main *').forEach(function(e){e.style.opacity='1';e.style.visibility='visible';});}
 document.querySelectorAll('main section').forEach(function(s){var h=s.querySelector('h2,h3');if(h&&/editor|picks|featured/i.test(h.textContent)&&!s.querySelector('a[href^="/articles/"],a[href^="/videos/"]'))s.style.display='none';});
 if(location.pathname==='/'){var seen={};document.querySelectorAll('main .card,main article,main .tile').forEach(function(c){if(c.closest('.xov,header,footer,nav'))return;var a=c.querySelector('a[href^="/articles/"],a[href^="/videos/"]');if(!a)return;var u=a.getAttribute('href');if(seen[u]&&seen[u]!==c)c.style.display='none';else{seen[u]=c;if(c.style.display==='none')c.style.display='';}});}
 if(location.pathname.indexOf('/archive')===0){var facts=[].slice.call(document.querySelectorAll('.dn-fact')).filter(function(el){return !el.closest('#dn-today');});if(facts.length>1&&facts[0].parentElement){var parent=facts[0].parentElement;var seen={};facts=facts.filter(function(el){var t=el.textContent.trim().replace(/\s+/g,' ');if(seen[t]){el.remove();return false;}seen[t]=1;return true;});facts.slice().sort(function(x,y){function d(el){var m=(el.getAttribute('data-text')||el.textContent).match(/(\d{1,2})\s+(january|february|march|april|may|june|july|august|september|october|november|december)\s+(\d{4})/i);return m?Date.parse(m[1]+' '+m[2]+' '+m[3]):0;}return d(y)-d(x);}).forEach(function(el){parent.appendChild(el);});}}
 if(location.pathname.indexOf('/contact')===0){var btns=[].slice.call(document.querySelectorAll('main a')).filter(function(a){return /whatsapp/i.test(a.textContent+a.href);});btns.slice(1).forEach(function(a){a.remove();});var h1=document.querySelector('main h1');if(btns[0]&&h1){btns[0].style.display='inline-flex';if(btns[0].previousElementSibling!==h1)h1.after(btns[0]);}}
}catch(e){}}fix();document.addEventListener('DOMContentLoaded',fix);setInterval(fix,1500);})();

/* PC final as */
(function(){function fix(){try{
 document.querySelectorAll('.reveal,main,main section,main article,main .prose').forEach(function(e){e.classList.add('in');e.style.opacity='1';e.style.visibility='visible';e.style.transform='none';e.style.animation='none';});
 document.querySelectorAll('main section').forEach(function(s){var h=s.querySelector('h2,h3');if(h&&/editor|picks|featured|team|shop|videos/i.test(h.textContent)&&!s.querySelector('a[href]'))s.style.display='none';});
 var si=document.querySelector('#dn-art-search,input[type=search],input[placeholder*=Search i]');
 if(si&&!si.dataset.dnFilter){si.dataset.dnFilter='1';si.addEventListener('input',function(){var q=si.value.trim().toLowerCase();});}
 if(location.pathname.indexOf('/contact')===0){var b=[].slice.call(document.querySelectorAll('main a')).filter(function(a){return /whatsapp/i.test(a.textContent+a.href)});b.slice(1).forEach(function(a){a.remove()});var h1=document.querySelector('main h1');if(b[0]&&h1){b[0].style.display='inline-flex';if(b[0].previousElementSibling!==h1)h1.after(b[0]);}}
}catch(e){}}fix();document.addEventListener('DOMContentLoaded',fix);setInterval(fix,1500);})();

/* PC final at: privacy prose, hero fact, safe dedupe, WhatsApp */
(function(){function fix(){try{
 document.querySelectorAll('main article.prose,main .prose,main article').forEach(function(e){if(e.style.display==='none')e.style.display='';e.style.opacity='1';e.style.visibility='visible';});
 var tf=document.querySelector('#todayFact,.hero .fact');if(tf&&tf.textContent.trim()){tf.style.display='block';tf.style.opacity='1';tf.style.visibility='visible';}
 document.querySelectorAll('main section').forEach(function(s){var h=s.querySelector(':scope > h2,:scope > h3');if(h&&/editor|picks|featured/i.test(h.textContent)&&s.querySelector('a[href^="/articles/"],a[href^="/videos/"]')&&s.style.display==='none')s.style.display='';});
 if(location.pathname==='/'){var seen={};document.querySelectorAll('main .card,main .tile').forEach(function(c){if(c.closest('.xov,header,footer,nav'))return;var a=c.querySelector('a[href^="/articles/"],a[href^="/videos/"]');if(!a)return;var u=a.getAttribute('href');if(seen[u]&&seen[u]!==c)c.style.display='none';else{seen[u]=c;if(c.style.display==='none')c.style.display='';}});}
 if(location.pathname.indexOf('/contact')===0){var b=[].slice.call(document.querySelectorAll('main a')).filter(function(a){return /whatsapp/i.test(a.textContent+a.href)});b.slice(1).forEach(function(a){a.remove()});var h1=document.querySelector('main h1');if(b[0]&&h1){b[0].style.display='inline-flex';b[0].style.margin='12px 0';if(b[0].previousElementSibling!==h1)h1.after(b[0]);}}
}catch(e){}}fix();document.addEventListener('DOMContentLoaded',fix);setInterval(fix,1500);})();

/* Round49 au */
(function(){function fix(){try{
 if(location.pathname==='/'){var seen={};document.querySelectorAll('main .card,main .tile').forEach(function(c){if(c.closest('.xov,header,footer,nav'))return;var h=c.querySelector('h2,h3,h4');if(!h)return;var t=h.textContent.trim().toLowerCase().replace(/\s+/g,' ');if(t.length<8)return;if(seen[t]&&seen[t]!==c)c.style.display='none';else seen[t]=c;});}
 document.querySelectorAll('header a[href="/contact/"],header a[href="/contact"]').forEach(function(a){if(!a.closest('#mnav,.mnav,.dn-drawer,.mainnav,nav'))a.remove();});
 document.querySelectorAll('.toc a').forEach(function(a){var id=(a.getAttribute('href')||'').slice(1);var h=id&&document.getElementById(id);if(h&&a.textContent.trim()!==h.textContent.trim())a.textContent=h.textContent.trim();});
}catch(e){}}fix();document.addEventListener('DOMContentLoaded',fix);setInterval(fix,1500);})();

/* PC av */
(function(){function fix(){try{
 document.querySelectorAll('.reveal,main,main section,main article,.prose').forEach(function(e){if(e.style.display==='none'&&e.textContent.trim().length>20&&!/editor|picks|featured/i.test((e.querySelector('h2,h3')||{}).textContent||''))e.style.display='';e.style.opacity='1';e.style.visibility='visible';});
 var tf=document.querySelector('#todayFact,.hero .fact');if(tf&&tf.textContent.trim()){tf.style.display='block';tf.style.opacity='1';tf.style.visibility='visible';tf.style.color='#fff';}
 document.querySelectorAll('main section').forEach(function(s){var h=s.querySelector(':scope > h2,:scope > h3');if(h&&/editor|picks|featured/i.test(h.textContent)){var has=s.querySelector('a[href^="/articles/"],a[href^="/videos/"]');s.style.display=has?'':'none';}});
 if(location.pathname==='/'){var seen={};document.querySelectorAll('main .card,main .tile').forEach(function(c){if(c.closest('.xov,header,footer,nav'))return;var a=c.querySelector('a[href^="/articles/"],a[href^="/videos/"]');if(!a)return;var u=a.getAttribute('href');if(seen[u]&&seen[u]!==c)c.style.display='none';else{seen[u]=c;if(c.style.display==='none')c.style.display='';}});}
 var ai=document.querySelector('#dn-art-search,input[type="search"]');if(ai&&!ai.dataset.av){ai.dataset.av='1';ai.addEventListener('input',function(){var q=ai.value.trim().toLowerCase();});}
 if(location.pathname.indexOf('/contact')===0){var b=[].slice.call(document.querySelectorAll('main a')).filter(function(a){return /whatsapp/i.test(a.textContent+a.href)});b.slice(1).forEach(function(a){a.remove()});var h1=document.querySelector('main h1');if(b[0]&&h1){b[0].style.display='inline-flex';b[0].style.margin='12px 0';if(!/follow/i.test(b[0].textContent))b[0].textContent='Follow on WhatsApp Channel';if(b[0].previousElementSibling!==h1)h1.after(b[0]);}}
}catch(e){}}fix();document.addEventListener('DOMContentLoaded',fix);setInterval(fix,1500);})();

/* PC aw stable */
(function(){function fix(){try{
 var tf=document.querySelector('#todayFact');if(tf&&tf.textContent.trim()){tf.style.display='block';tf.style.opacity='1';tf.style.visibility='visible';tf.style.color='#fff';tf.querySelectorAll('*').forEach(function(e){e.style.opacity='1';e.style.visibility='visible';});}
 var picks=document.querySelector('#picks');if(picks){var has=!!picks.querySelector('a[href^="/articles/"]');['#picks-h','.picks-note','#picks'].forEach(function(sel){var e=document.querySelector(sel);if(e)e.style.display=has?'':'none';});}
 document.querySelectorAll('main section').forEach(function(sec){var h=sec.querySelector(':scope > h2,:scope > h3');if(h&&/featured/i.test(h.textContent)&&!sec.querySelector('a[href]'))sec.style.display='none';});
 if(location.pathname==='/articles/'){document.querySelectorAll('main .card:not(.dn-art-card)').forEach(function(c){c.style.display='';c.style.opacity='1';c.style.visibility='visible';});}
 if(location.pathname.indexOf('/archive')===0){document.querySelectorAll('main,main section,main article,.dn-fact').forEach(function(e){if(e.textContent.trim()){e.style.opacity='1';e.style.visibility='visible';}});}
 if(location.pathname.indexOf('/videos')===0){document.querySelectorAll('main .card,main .tile,main section').forEach(function(e){if(e.querySelector('a[href]')){e.style.opacity='1';e.style.visibility='visible';}});}
 if(location.pathname.indexOf('/contact')===0){var b=[].slice.call(document.querySelectorAll('main a')).filter(function(a){return /whatsapp/i.test(a.textContent+a.href)});b.slice(1).forEach(function(a){a.remove()});var h1=document.querySelector('main h1');if(b[0]){b[0].textContent='Follow on WhatsApp Channel';b[0].style.display='inline-flex';if(h1&&b[0].previousElementSibling!==h1)h1.after(b[0]);}}
}catch(e){}}fix();document.addEventListener('DOMContentLoaded',fix);setInterval(fix,1500);})();

/* PC ax final: remove wa.me anchors, hero fact stable, archive search, WhatsApp standalone */
(function(){function fix(){try{
 document.querySelectorAll('a[href*="wa.me"],a[href*="api.whatsapp.com/send"]').forEach(function(a){a.remove();});
 var tf=document.querySelector('#todayFact,.hero .fact');if(tf){tf.style.display='block';tf.style.opacity='1';tf.style.visibility='visible';tf.style.color='#fff';}
 var picks=document.querySelector('#picks');if(picks){var has=!!picks.querySelector('a[href^="/articles/"]');['#picks-h','.picks-note','#picks'].forEach(function(sel){var e=document.querySelector(sel);if(e)e.style.display=has?'':'none';});}
 if(location.pathname.indexOf('/archive')===0){
   var seen={};document.querySelectorAll('.dn-fact').forEach(function(el){if(el.closest('#dn-today'))return;var t=el.textContent.trim().replace(/\s+/g,' ');if(seen[t])el.remove();else seen[t]=1;el.style.opacity='1';el.style.visibility='visible';});
   var ai=document.querySelector('main input[type="search"],main input[placeholder*=Search i],#dn-archive-search');
   if(ai&&!ai.dataset.ax){ai.dataset.ax='1';ai.addEventListener('input',function(){var q=ai.value.trim().toLowerCase();document.querySelectorAll('.dn-fact').forEach(function(el){if(el.closest('#dn-today'))return;el.style.display=(!q||el.textContent.toLowerCase().indexOf(q)>-1)?'':'none';});});}
 }
 document.querySelectorAll('main img').forEach(function(img){if(img.complete&&img.naturalWidth===0&&img.src){img.style.visibility='hidden';}else if(img.style.visibility==='hidden'&&img.naturalWidth>0){img.style.visibility='visible';}});
 if(location.pathname.indexOf('/contact')===0){var b=[].slice.call(document.querySelectorAll('main a')).filter(function(a){return /whatsapp/i.test(a.textContent+a.href)});b.slice(1).forEach(function(a){a.remove()});var h1=document.querySelector('main h1');if(b[0]){b[0].textContent='Follow on WhatsApp Channel';b[0].classList.add('dn-wa-channel');b[0].style.display='inline-flex';if(h1&&b[0].previousElementSibling!==h1)h1.after(b[0]);}}
}catch(e){}}fix();document.addEventListener('DOMContentLoaded',fix);setInterval(fix,1200);})();

/* R50 ay */(function(){function f(){try{
if(location.pathname!=='/')return;var seen={},cards=document.querySelectorAll('main .card,main .tile');cards.forEach(function(c){var a=c.querySelector('a[href*="/articles/"],a[href*="/videos/"]');if(!a)return;var t=(c.querySelector('h2,h3')||{}).textContent||'';t=t.trim().toLowerCase();if(!t)return;if(seen[t])c.style.display='none';else seen[t]=1});
document.querySelectorAll('header a[href="/contact/"],header a[href$="/contact/"]').forEach(function(a){if(!a.closest('#mnav,.mnav,.dn-drawer,.mainnav'))a.remove()});
document.querySelectorAll('a[href*="wa.me"],a[href*="api.whatsapp.com/send"]').forEach(function(a){a.remove()});
}catch(e){}}f();setInterval(f,1500)})();

/* PC az: search dedupe/clip, articles filter/showmore, archive offset, header/media/label */
(function(){function f(){try{
 var ov=document.querySelector('.xov');if(ov&&!ov.hidden){var seen={};ov.querySelectorAll('a[href]').forEach(function(a){var u=a.getAttribute('href');if(seen[u]){var r=a.closest('li,div,article')||a;if(r!==ov)r.style.display='none';}else seen[u]=1;});}
 if(location.pathname==='/articles/'){var vis=[].slice.call(document.querySelectorAll('#dn-articles .dn-art-card')).filter(function(c){return c.style.display!=='none'&&!c.hidden});var more=document.querySelector('#dn-art-more,.dn-show-more,[id*=show-more]');if(more&&vis.length<=10)more.style.display='none';var cat=document.querySelector('#dn-art-cat');if(cat){[].slice.call(cat.options).forEach(function(o){if(o.value==='physics')o.remove();});}}
 if(location.pathname.indexOf('/archive')===0){document.querySelectorAll('main,main section,.dn-fact').forEach(function(e){if(e.textContent.trim()){e.style.opacity='1';e.style.visibility='visible';}});}
 document.querySelectorAll('a[href*="wa.me"],a[href*="api.whatsapp.com/send"]').forEach(function(a){a.remove()});
 if(location.pathname.indexOf('/contact')===0){var b=[].slice.call(document.querySelectorAll('main a')).filter(function(a){return /whatsapp/i.test(a.textContent+a.href)});b.slice(1).forEach(function(a){a.remove()});var h1=document.querySelector('main h1');if(b[0]){b[0].textContent='Follow on WhatsApp Channel';b[0].style.display='inline-flex';if(h1&&b[0].previousElementSibling!==h1)h1.after(b[0]);}}
}catch(e){}}f();document.addEventListener('DOMContentLoaded',f);setInterval(f,1500)})();

/* Phone drawer must live on body (header backdrop-filter breaks fixed) */
(function(){function fix(){if(window.innerWidth<960){var m=document.querySelector('#mnav,nav.mainnav,.dn-drawer');if(m&&m.parentElement!==document.body)document.body.appendChild(m);}}fix();document.addEventListener('DOMContentLoaded',fix);setInterval(fix,800);window.addEventListener('resize',fix);})();

/* Video2 bb: single logo/H1/headings/controls, no duplicate intro */
(function(){function f(){try{
 document.querySelectorAll('header .logo,header .dn-logo').forEach(function(l){var s=l.querySelectorAll('span');s.forEach(function(x,i){if(i>0)x.remove()});var im=l.querySelectorAll('img');im.forEach(function(x,i){if(i>0)x.remove()});});
 var seen={};document.querySelectorAll('main h1,main h2').forEach(function(h){var k=h.tagName+':'+h.textContent.trim().toLowerCase();if(seen[k])h.style.display='none';else seen[k]=1;});
 ['dn-art-search','dn-art-cat','dn-art-count','dn-art-more'].forEach(function(id){document.querySelectorAll('#'+id).forEach(function(e,i){if(i>0)e.remove()});});
 if(location.pathname.indexOf('/archive')===0){var ps=document.querySelectorAll('main>p');ps.forEach(function(p,i){if(i>0&&/today|archive|fact/i.test(p.textContent))p.style.display='none';});}
 if(location.pathname==='/'){var hs={};document.querySelectorAll('.hero h1,.hero p,.hero .fact').forEach(function(e){var k=e.textContent.trim().toLowerCase().slice(0,120);if(k&&hs[k])e.style.display='none';else if(k)hs[k]=1;});}
}catch(e){}}f();document.addEventListener('DOMContentLoaded',f);setInterval(f,1500)})();
