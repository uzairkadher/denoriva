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
  if(!card.classList.contains('in'))card.classList.add('in');
  try{card.scrollIntoView({block:'nearest',behavior:RM?'auto':'smooth'});}catch(err){}
});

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
document.addEventListener('error',function(e){var t=e.target;if(!t||t.tagName!=='IMG')return;if(t.src.indexOf('logo-denoriva-white.webp')>-1)return;if(t.closest('.logo')||t.classList.contains('plogo'))return;t.classList.add('dn-fallback');t.removeAttribute('srcset');if(t.style.display!=='none')t.style.display='none';},true);

/* Approved design 7 (29 Dec 2026): show-more caps (links stay in DOM),
   human dates, drawer follow links, video play cards. */
(function(){
var MONTHS=['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
function humanDates(){try{var w=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT);var n;while(n=w.nextNode()){var m=n.nodeValue.match(/(20\d\d)-(\d\d)-(\d\d)/);if(m&&!/script|style/i.test(n.parentNode.tagName))n.nodeValue=n.nodeValue.replace(m[0],parseInt(m[3],10)+' '+MONTHS[parseInt(m[2],10)-1]+' '+m[1]);}}catch(e){}}
function videoCards(){try{if(location.pathname.indexOf('/videos')!==0)return;document.querySelectorAll('main .card').forEach(function(card){var img=card.querySelector('img');var a=card.querySelector('a[href*="youtube"],a[href*="youtu.be"]');if(img&&a){var cur=img.getAttribute('src')||'';var real=img.getAttribute('data-dn-thumb')||'';if(real&&cur!==real){img.src=real;}else if(!card.closest('#dn-shorts')&&(!cur||/placeholder|og-image|article-share/.test(cur))){var m=a.href.match(/(?:shorts\/|youtu\.be\/|v=)([A-Za-z0-9_-]{6,})/);if(m){img.onerror=function(){if(img.style.display!=='none')img.style.display='none';};img.onload=function(){if(img.naturalWidth<=120&&img.naturalHeight<=90)if(img.style.display!=='none')img.style.display='none';};img.src='https://i.ytimg.com/vi/'+m[1]+'/hqdefault.jpg';}}}card.querySelectorAll('a').forEach(function(x){if(/watch/i.test(x.textContent)){x.classList.add('btn');x.textContent='Watch';}});});}catch(e){}}
function showMore(){try{var p=location.pathname;if(p.indexOf('/sources')===0){var sc=[].slice.call(document.querySelectorAll('main .card'));if(sc.length>8){var sh=parseInt(document.body.dataset.dnSrc||'8',10);sc.forEach(function(c,i){c.classList.toggle('dn-hidden',i>=sh)});if(sh<sc.length&&!document.querySelector('.dn-src-more')){var sb=document.createElement('button');sb.className='btn dn-showmore dn-src-more';sb.textContent='Show more';sc[sh-1].parentNode.insertBefore(sb,sc[sh]);sb.onclick=function(){document.body.dataset.dnSrc=String(sh+8);sb.remove();showMore();};}}document.querySelectorAll('main ul,main ol').forEach(function(g){var kids=Array.prototype.slice.call(g.children);if(kids.length<=12)return;var shown=parseInt(g.dataset.dnShown||'12',10);kids.forEach(function(c,i){c.classList.toggle('dn-hidden',i>=shown)});var btn=g.nextElementSibling;if(!btn||!btn.classList.contains('dn-showmore')){btn=document.createElement('button');btn.type='button';btn.className='btn dn-showmore';btn.textContent='Show more';g.parentNode.insertBefore(btn,g.nextSibling);btn.addEventListener('click',function(){g.dataset.dnShown=String(parseInt(g.dataset.dnShown||'12',10)+12);showMore();});}btn.style.display=shown>=kids.length?'none':'';});return;}if(!(/^\/$/.test(p)||p.indexOf('/articles')===0||p.indexOf('/category')===0||p.indexOf('/archive')===0||p.indexOf('/sources')===0))return;
document.querySelectorAll('main .grid:not(#dn-articles),main .cards,main section').forEach(function(g){var kids=Array.prototype.filter.call(g.children,function(c){return c.classList&&(c.classList.contains('card')||c.tagName==='ARTICLE')});if(g.tagName==='SECTION'&&kids.length<9)return;var cap=p.indexOf('/articles')===0?10:(p.indexOf('/category')===0?10:8);if(kids.length<=cap)return;var shown=parseInt(g.dataset.dnShown||String(cap),10);kids.forEach(function(c,i){c.classList.toggle('dn-hidden',i>=shown)});var btn=g.nextElementSibling;if(!btn||!btn.classList.contains('dn-showmore')){btn=document.createElement('button');btn.type='button';btn.className='btn dn-showmore';btn.textContent='Show more';g.parentNode.insertBefore(btn,g.nextSibling);btn.addEventListener('click',function(){g.dataset.dnShown=String(parseInt(g.dataset.dnShown||String(cap),10)+cap);showMore();});}btn.style.display=shown>=kids.length?'none':'';});}catch(e){}}
function run(){humanDates();[900,2200,4000].forEach(function(t){setTimeout(function(){try{videoCards();showMore();}catch(e){}},t)});document.querySelectorAll("#dnMenu-follow,#dnMenu .links,#dnMenu .links,#dnMenu .links,#dnMenu .follow,#dnMenu .follow,#dnMenu .follow").forEach(function(x){x.remove();});videoCards();showMore();}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',run);else run();
[600,1600,3200].forEach(function(t){setTimeout(run,t)});
})();

/* Round3: tool footer + slim cookie + videos cap */
(function(){function run2(){try{
 if(location.pathname.indexOf('/tools/')===0&&location.pathname!=='/tools/'&&!document.querySelector('footer')){var f=document.createElement('footer');f.className='dn-foot';f.innerHTML='<div><a href="/">Home</a> · <a href="/tools/">Tools</a> · <a href="/games/">Games</a> · <a href="/articles/">Articles</a> · <a href="/contact/">Contact</a></div><p>'+dnAutoYear('© {year} Denoriva')+' · contact@denoriva.tech</p><p class="dn-powered">Powered by DENORIVA</p>';document.body.appendChild(f);}
 document.querySelectorAll('[role="dialog"][aria-label="Cookie consent"]').forEach(function(b){b.style.cssText+=';display:flex;flex-wrap:wrap;gap:8px;align-items:center;padding:12px 16px;max-height:96px;overflow:hidden';var p=b.querySelector('p');if(p)p.style.cssText='margin:0;flex:1 1 180px;font-size:14px';});
 if(false){var cards=[].slice.call(document.querySelectorAll('main .card:not(.dn-faq)'));var shown=parseInt(document.body.dataset.dnVid||(innerWidth<=380?'6':'8'),10);cards.forEach(function(c,i){c.classList.toggle('dn-hidden',i>=shown)});if(cards.length>shown&&!document.querySelector('.dn-vid-more')){var btn=document.createElement('button');btn.className='btn dn-showmore dn-vid-more';btn.textContent='Show more';cards[shown-1].parentNode.insertBefore(btn,cards[shown]);btn.onclick=function(){document.body.dataset.dnVid=String(shown+8);btn.remove();run2();};}}
}catch(e){}}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',run2);else run2();[700,1800].forEach(function(t){setTimeout(run2,t)});})();
try{if(!document.querySelector('link[rel="icon"]')){var l=document.createElement('link');l.rel='icon';l.href=(document.documentElement.dataset.theme==='light'||document.documentElement.dataset.theme==='day')?'/assets/logo-denoriva-crown-black.webp':'/assets/logo-denoriva-crown-white.webp';document.head.appendChild(l)}document.querySelectorAll('button,a').forEach(function(e){if(!e.getAttribute('aria-label')&&!e.textContent.trim())e.setAttribute('aria-label','Open')})}catch(e){}

/* Round6 runtime normalization */
(function(){try{
document.querySelectorAll('link[rel~="icon"]').forEach(function(l){l.href=(document.documentElement.dataset.theme==='light'||document.documentElement.dataset.theme==='day')?'/assets/logo-denoriva-crown-black.webp':'/assets/logo-denoriva-crown-white.webp';l.type='image/webp';});
if(!document.querySelector('link[rel~="icon"]')){var f=document.createElement('link');f.rel='icon';f.type='image/webp';f.href=(document.documentElement.dataset.theme==='light'||document.documentElement.dataset.theme==='day')?'/assets/logo-denoriva-crown-black.webp':'/assets/logo-denoriva-crown-white.webp';document.head.appendChild(f);}
document.querySelectorAll('a,button').forEach(function(el){if(!el.textContent.trim()&&!el.getAttribute('aria-label'))el.setAttribute('aria-label',el.title||el.id||'Button');});
function drawerCurrent(){document.querySelectorAll('#dnMenu a,#dnMenu a,#dnMenu a,#dnMenu button').forEach(function(a){var h=a.getAttribute('href');if(h&&h===location.pathname)a.setAttribute('aria-current','page');});document.querySelectorAll('a,button').forEach(function(el){if(!el.textContent.trim()&&!el.getAttribute('aria-label'))el.setAttribute('aria-label',el.title||'Button');});}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',function(){drawerCurrent();});else{drawerCurrent();}
[100,700,1800].forEach(function(t){setTimeout(function(){drawerCurrent();},t)});
}catch(e){}})();
/* Round9 labels + FAQ whole row */
(function(){try{document.querySelectorAll('a,button').forEach(function(el){if(!el.getAttribute('aria-label')&&!el.textContent.trim())el.setAttribute('aria-label',el.title||'Denoriva link');});}catch(e){}})();

;(function(){document.querySelectorAll('a[href*="wa.me/"]').forEach(function(a){if(/wa\.me\/\d/.test(a.href))a.remove()});document.querySelectorAll('a,button').forEach(function(e){if(!e.textContent.trim()&&!e.getAttribute('aria-label'))e.setAttribute('aria-label',e.title||'Denoriva link')});})();

/* round11 */
(function(){function r11(){try{
document.querySelectorAll('footer,.dn-foot').forEach(function(f,i){if(i>0)f.remove();});
document.querySelectorAll('a,button').forEach(function(el){if(!el.textContent.trim()&&!el.getAttribute('aria-label'))el.setAttribute('aria-label',el.title||el.href||'Button');});
if(false){var cards=[].slice.call(document.querySelectorAll('main .card:not(.dn-faq)'));var shown=parseInt(document.body.dataset.dnVid11||'6',10);cards.forEach(function(c,i){c.classList.toggle('dn-hidden',i>=shown)});var old=document.querySelector('.dn-vid11-more');if(old)old.remove();if(cards.length>shown){var b=document.createElement('button');b.className='btn dn-showmore dn-vid11-more';b.textContent='Show more';cards[shown-1].parentNode.insertBefore(b,cards[shown]);b.onclick=function(){document.body.dataset.dnVid11=String(shown+6);r11();};}}
}catch(e){}}document.addEventListener('DOMContentLoaded',r11);window.addEventListener('load',r11);setTimeout(r11,600);})();

/* round12 */
(function(){function r12(){try{
document.body.style.paddingBottom='';[document.documentElement,document.body].forEach(function(e){e.style.setProperty('overflow-x','visible','important');e.style.setProperty('overflow-y','visible','important');e.style.setProperty('height','auto','important');});
var main=document.querySelector('main'),foot=document.querySelector('footer,.dn-foot');
if(main&&foot){var n=main.nextElementSibling;while(n&&n!==foot){var nx=n.nextElementSibling;if(!/SCRIPT|STYLE|NAV/.test(n.tagName)&&true)main.appendChild(n);n=nx;}}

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
(function(){document.querySelectorAll('#dnMenu a,#dnMenu button,#dnMenu a,#dnMenu a,#dnMenu button').forEach(function(el){var t=(el.textContent||'').trim();if(t&&!el.getAttribute('aria-label'))el.setAttribute('aria-label',t);});
function sync(){document.querySelectorAll('#dnMenu').forEach(function(n){var open=n.classList.contains('open')||n.style.transform==='none'||n.getAttribute('data-open')==='true';var mobile=window.matchMedia('(max-width:959px)').matches;if(mobile&&!open){n.setAttribute('aria-hidden','true');}else{n.removeAttribute('aria-hidden');}});}
sync();document.addEventListener('click',function(){setTimeout(sync,50);});if(window.MutationObserver){document.querySelectorAll('#dnMenu').forEach(function(n){new MutationObserver(sync).observe(n,{attributes:true,attributeFilter:['class','style']});});}})();
document.querySelectorAll('footer a,.foot a').forEach(function(a){if(/wa\.me|whatsapp/i.test(a.href)&&/\d{7,}/.test(a.textContent))a.textContent='WhatsApp';});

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

(function(){var t;document.addEventListener('input',function(e){if(e.target&&/search/i.test(e.target.id+' '+e.target.className+' '+(e.target.placeholder||''))){clearTimeout(t);var v=e.target.value;t=setTimeout(function(){if(typeof window.search==='function')window.search(v);},250);}},true);
document.querySelectorAll('img:not([loading])').forEach(function(i){i.loading='lazy';i.decoding='async';});})();
/* Perf: optimistic feedback + skeleton cleanup + CLS image hints */
document.addEventListener('submit',function(e){var f=e.target;if(f&&f.tagName==='FORM'){f.setAttribute('aria-busy','true');var b=f.querySelector('button[type="submit"],button:not([type])');if(b&&!b.dataset.orig){b.dataset.orig=b.textContent;b.textContent='Sending...';}setTimeout(function(){f.removeAttribute('aria-busy');if(b&&b.dataset.orig)b.textContent=b.dataset.orig;},8000);}},true);
document.querySelectorAll('img:not([loading])').forEach(function(i){i.loading='lazy';i.decoding='async';});
window.addEventListener('load',function(){document.querySelectorAll('.dn-skeleton').forEach(function(s){s.classList.remove('dn-skeleton');});});
/* PC round: dedupe Contact/Editor, TOC headings only, search ?q, WhatsApp contact, Aa label */
(function(){
 function fix(){
  var seen={};document.querySelectorAll('header a[href="/__dn_none__/"],header .dn-head-contact').forEach(function(a){if(seen.c)a.remove();seen.c=1;});
  var eh={};document.querySelectorAll('h2').forEach(function(h){var t=h.textContent.trim().toLowerCase();if(t.indexOf("editor")===0){if(eh[t])h.remove();eh[t]=1;}});
  document.querySelectorAll('.toc p,.dn-toc p').forEach(function(p){p.remove();});
  document.querySelectorAll('a[href="/text-size/"]').forEach(function(a){if(a.textContent.trim()==='Aa')a.textContent='Text Size';a.setAttribute('aria-label','Text Size');});
  if(location.pathname==='/contact/'&&!document.querySelector('a[href*="whatsapp.com/channel"]')){var m=document.querySelector('main');if(m){var p=document.createElement('p');p.innerHTML='<a class="btn" href="https://whatsapp.com/channel/0029Vb9chYf7DAWsoUQe2n0S">Follow on WhatsApp</a>';m.appendChild(p);}}
  var q=new URLSearchParams(location.search).get('q');
  if(q&&!window.__dnQ){window.__dnQ=1;var inp=document.querySelector('input[type="search"],#q');if(inp){inp.value=q;inp.dispatchEvent(new Event('input',{bubbles:true}));}}
 }
 fix();document.addEventListener('DOMContentLoaded',fix);setTimeout(fix,600);
})();
/* PC navigation round: dedupe + TOC headings + search close + contact WhatsApp, repeated for in-site navigation */
(function(){function fix(){
 document.querySelectorAll('.dn-head-contact').forEach(function(a){a.remove();});
 var seen={};document.querySelectorAll('h2').forEach(function(h){var t=h.textContent.trim().toLowerCase();if(t.indexOf('editor')===0){if(seen[t]){var s=h.closest('section');if(s)s.remove();else h.remove();}seen[t]=1;}});
 document.querySelectorAll('.toc p,.dn-toc p,.toc small,.dn-toc small').forEach(function(p){p.remove();});
 document.querySelectorAll('a[href="/text-size/"]').forEach(function(a){if(a.textContent.trim()==='Aa'||!a.textContent.trim())a.textContent='Text Size';a.setAttribute('aria-label','Text Size');});
 
 if(location.pathname==='/contact/'){var m=document.querySelector('main');if(m&&!m.querySelector('a[href*="whatsapp.com/channel"]')){var p=document.createElement('p');p.innerHTML='<a class="btn" href="https://whatsapp.com/channel/0029Vb9chYf7DAWsoUQe2n0S">Follow on WhatsApp</a>';m.appendChild(p);}}
}
fix();document.addEventListener('DOMContentLoaded',fix);setInterval(fix,1200);})();
/* PC headers2 dedupe + TOC heading text only */
(function(){function fix(){
 document.querySelectorAll('header a[href="/__dn_none__/"]').forEach(function(a){if(!a.closest('#dnMenu'))a.remove();});
 var seen={};document.querySelectorAll('h1,h2,h3').forEach(function(h){var t=h.textContent.trim().toLowerCase().replace(/\s+/g,' ');if(t.indexOf('editor')>-1){if(seen[t]){var s=h.closest('section');if(s&&s.querySelectorAll('h2').length<3)s.remove();else h.remove();}seen[t]=1;}});
 document.querySelectorAll('.toc a,.dn-toc a').forEach(function(a){var t=a.textContent.trim().replace(/\s+/g,' ');if(t.length>110){var cut=t.slice(0,110);var dot=cut.lastIndexOf('. ');a.textContent=(dot>40?cut.slice(0,dot):cut.trim())+'…';}});
 document.querySelectorAll('a[href="/text-size/"]').forEach(function(a){if(a.textContent.trim().length<3)a.textContent='Text Size';});
}
fix();document.addEventListener('DOMContentLoaded',fix);setInterval(fix,1500);})();
(function(){function fix(){document.querySelectorAll('header a[href="/__dn_none__/"]').forEach(function(a){if(!a.closest('#dnMenu'))a.remove();});var seen={};document.querySelectorAll('h1,h2').forEach(function(h){var t=h.textContent.trim().toLowerCase();if(t.indexOf("editor")>-1){if(seen[t])h.remove();seen[t]=1;}});document.querySelectorAll('a,button').forEach(function(el){if(el.textContent.trim()==='Aa'){el.textContent='Text Size';el.setAttribute('aria-label','Text Size');}});if(location.pathname.indexOf('/contact')===0&&!document.querySelector('main a[href*="whatsapp.com/channel"]')){var m=document.querySelector('main');if(m){var a=document.createElement('a');a.href='https://whatsapp.com/channel/denoriva';a.textContent='Follow on WhatsApp Channel';a.className='btn';m.appendChild(a);}}}fix();setInterval(fix,1200);})();
/* PC second-menu round: one menu element in header, duplicates removed, close works */
(function(){function fix(){
 document.querySelectorAll('#nav').forEach(function(n){n.remove();});
 var menus=[].slice.call(document.querySelectorAll('#dnMenu'));
 menus.slice(1).forEach(function(m){m.remove();});
 var menu=menus[0],bar=document.querySelector('header .bar,header .dn-bar,.dn-head .dn-bar');
 if(menu&&bar&&menu.parentElement!==bar&&window.innerWidth>=960){var tools=bar.querySelector('.tools');if(tools)bar.insertBefore(menu,tools);else bar.appendChild(menu);}
 document.querySelectorAll('.kdx,.dn-close').forEach(function(b){if(b.dataset.dnClose)return;b.dataset.dnClose='1';b.addEventListener('click',function(){var d=b.closest('#dnMenu');if(d){d.classList.remove('open');d.setAttribute('aria-hidden','true');}document.querySelectorAll('.burger,.dn-burger').forEach(function(x){x.setAttribute('aria-expanded','false');});});});
 document.querySelectorAll('header a[href="/__dn_none__/"]').forEach(function(a){if(!a.closest('#dnMenu'))a.remove();});
 var seen={};document.querySelectorAll('h2').forEach(function(h){var t=h.textContent.trim().toLowerCase().replace(/\s+/g,' ');if(t.indexOf('editor')>-1){if(seen[t]){var s=h.closest('section');if(s)s.remove();else h.remove();}seen[t]=1;}});
 document.querySelectorAll('.toc a,.dn-toc a').forEach(function(a){var t=a.textContent.trim().replace(/\s+/g,' ');if(t.length>80){var cut=t.slice(0,80);var dot=cut.lastIndexOf('. ');a.textContent=(dot>30?cut.slice(0,dot):cut.trim())+'…';}});
 document.querySelectorAll('a,button,span').forEach(function(el){if(el.children.length===0&&el.textContent.trim()==='Aa'){el.textContent='Text Size';}});
 if(location.pathname.indexOf('/contact')===0){var m=document.querySelector('main');if(m){var links=[].slice.call(m.querySelectorAll('a[href*="whatsapp.com/channel"]'));links.slice(1).forEach(function(a){a.remove();});var wa=links[0];if(!wa){wa=document.createElement('a');wa.href='https://whatsapp.com/channel/0029Vb9chYf7DAWsoUQe2n0S';wa.textContent='Follow on WhatsApp Channel';wa.className='btn';}var form=m.querySelector('form');if(form&&wa.nextElementSibling!==form)form.before(wa);else if(!wa.parentElement)m.appendChild(wa);}}
 var q=new URLSearchParams(location.search).get('q');
 if(q&&location.pathname!=='/'&&!document.querySelector('.dn-search1')){/* search lives on home overlay */ }
 document.querySelectorAll('#q').forEach(function(inp){if(inp.dataset.dnFilter)return;inp.dataset.dnFilter='1';inp.addEventListener('input',function(){var v=inp.value.trim().toLowerCase();if(v.length<3)return;document.querySelectorAll('#res .card,#res article').forEach(function(c){c.style.display=c.textContent.toLowerCase().indexOf(v)>-1?'':'none';});});});
}
fix();document.addEventListener('DOMContentLoaded',fix);setInterval(fix,1200);})();
(function(){function fix(){var menus=document.querySelectorAll('#dnMenu');menus.forEach(function(m,i){if(i>0)m.remove();});document.querySelectorAll('#nav').forEach(function(n){n.remove();});var heads={};document.querySelectorAll('h2').forEach(function(h){var t=h.textContent.trim();if(t&&heads[t]&&/Editor/.test(t)){var s=h.closest('section')||h;s.remove();}heads[t]=1;});}
fix();setInterval(fix,1500);})();
(function(){function fix(){
 document.querySelectorAll('#nav').forEach(function(n){n.remove();});
 var menus=[].slice.call(document.querySelectorAll('#dnMenu'));menus.slice(1).forEach(function(m){m.remove();});
 var menu=menus[0],bar=document.querySelector('header .bar,header .dn-bar,.dn-head .dn-bar');
 if(menu&&bar&&menu.parentElement!==bar&&window.innerWidth>=960)bar.appendChild(menu);
 document.querySelectorAll('header a[href="/__dn_none__/"]').forEach(function(a){if(!a.closest('#dnMenu'))a.remove();});
 var seen={};document.querySelectorAll('h2').forEach(function(h){var t=h.textContent.trim().toLowerCase();if(t.indexOf('editor')>-1){if(seen[t]){var s=h.closest('section');if(s)s.remove();else h.remove();}seen[t]=1;}});
 document.querySelectorAll('.toc p,.dn-toc p,.toc small,.dn-toc small').forEach(function(p){p.remove();});
 document.querySelectorAll('a,button,span').forEach(function(el){if(el.children.length===0&&el.textContent.trim()==='Aa')el.textContent='Text Size';});
 if(location.pathname.indexOf('/contact')===0){var m=document.querySelector('main');if(m){var links=[].slice.call(m.querySelectorAll('a[href*="whatsapp.com/channel"]'));links.slice(1).forEach(function(a){a.remove();});if(!links[0]){var a=document.createElement('a');a.href='https://whatsapp.com/channel/0029Vb9chYf7DAWsoUQe2n0S';a.textContent='Follow on WhatsApp Channel';a.className='btn';var f=m.querySelector('form');if(f)f.before(a);else m.appendChild(a);}}}
}
fix();document.addEventListener('DOMContentLoaded',fix);setInterval(fix,1200);})();
(function(){function fix(){document.querySelectorAll('#tabs,.tabs').forEach(function(t){t.remove();});var m=document.querySelector('#dnMenu');if(m&&m.querySelectorAll('a').length<10&&!m.dataset.apiMenu){m.dataset.apiMenu='1';fetch('/api/menu').then(function(r){return r.json();}).then(function(d){var items=(d&&d.items)||[];if(items.length>=10){m.innerHTML='';items.forEach(function(x){var a=document.createElement('a');a.href=x.url||x.href;a.textContent=x.label||x.name;if(a.getAttribute('href')===location.pathname)a.setAttribute('aria-current','page');m.appendChild(a);});}}).catch(function(){});}}
fix();setInterval(fix,1500);})();
/* PC settled3 guard */
(function(){var fallback=[['Home','/'],['Articles','/articles/'],['Denoriva 30','/denoriva-30/'],['Games','/games/'],['Tools','/tools/'],['Videos','/videos/'],['Archive','/archive/'],['Text Size','/text-size/'],['About','/about/'],['Contact','/contact/']];
function render(menu,items){var close=menu.querySelector('.kdx,.dn-close');menu.innerHTML='';if(close)menu.appendChild(close);items.forEach(function(x){var a=document.createElement('a');a.href=x[1]||x.url||x.href;a.textContent=x[0]||x.label||x.name;if(a.getAttribute('href')===location.pathname)a.setAttribute('aria-current','page');menu.appendChild(a);});}
function fix(){
 document.querySelectorAll('#tabs,.tabs,.kbar,#nav').forEach(function(n){n.remove();});
 var menus=[].slice.call(document.querySelectorAll('#dnMenu'));menus.slice(1).forEach(function(m){m.remove();});
 var menu=menus[0],bar=document.querySelector('header .bar,header .dn-bar,.dn-head .dn-bar');
 if(menu&&bar&&menu.parentElement!==bar&&window.innerWidth>=960)bar.appendChild(menu);
 if(menu&&menu.querySelectorAll('a').length<10&&!menu.dataset.settledMenu){menu.dataset.settledMenu='1';fetch('/api/menu').then(function(r){if(!r.ok)throw 0;return r.json();}).then(function(d){var items=(d&&d.items)||[];render(menu,items.length>=10?items:fallback);}).catch(function(){render(menu,fallback);});}
 document.querySelectorAll('header a[href="/__dn_none__/"]').forEach(function(a){if(!a.closest('#dnMenu'))a.remove();});
 var seen={};document.querySelectorAll('h2').forEach(function(h){var t=h.textContent.trim().toLowerCase().replace(/\s+/g,' ');if(t.indexOf('editor')>-1){if(seen[t]){var s=h.closest('section');if(s)s.remove();else h.remove();}seen[t]=1;}});
 document.querySelectorAll('.toc p,.dn-toc p,.toc small,.dn-toc small').forEach(function(p){p.remove();});
 document.querySelectorAll('a,button,span').forEach(function(el){if(el.children.length===0&&(el.textContent.trim()==='Aa'||el.textContent.trim()==='A')){el.textContent='Text Size';el.setAttribute('aria-label','Text Size');}});
 if(location.pathname.indexOf('/archive')===0){var facts={};document.querySelectorAll('.dn-fact').forEach(function(el){var a=el.querySelector('a[href]');var k=(a?a.getAttribute('href'):'')+'|'+el.textContent.trim().slice(0,120);if(facts[k])el.remove();facts[k]=1;});}
 if(location.pathname.indexOf('/contact')===0){var m=document.querySelector('main');if(m){var links=[].slice.call(m.querySelectorAll('a[href*="whatsapp.com/channel"]'));links.slice(1).forEach(function(a){a.remove();});var wa=links[0];if(!wa){wa=document.createElement('a');wa.href='https://whatsapp.com/channel/0029Vb9chYf7DAWsoUQe2n0S';wa.textContent='Follow on WhatsApp Channel';wa.className='btn';}var form=m.querySelector('form');if(form&&wa.nextElementSibling!==form)form.before(wa);else if(!wa.parentElement)m.appendChild(wa);}}
 document.querySelectorAll('input[type="search"]').forEach(function(inp){if(inp.dataset.settledFilter)return;inp.dataset.settledFilter='1';inp.addEventListener('input',function(){var terms=inp.value.trim().toLowerCase().split(/\s+/).filter(Boolean);if(!terms.length)return;document.querySelectorAll('#res .card,#res article').forEach(function(c){var t=c.textContent.toLowerCase();c.style.display=terms.every(function(x){return t.indexOf(x)>-1;})?'':'none';});});});
}
fix();document.addEventListener('DOMContentLoaded',fix);setInterval(fix,1500);})();
/* Round43 */
(function(){function fix(){try{
document.querySelectorAll('.toc a').forEach(function(a){var t=a.textContent.trim();if(t.length>70)a.textContent=t.slice(0,67).replace(/\s+\S*$/,'')+'…';});
if(location.pathname==='/'){var seen={};document.querySelectorAll('main a[href^="/articles/"]').forEach(function(a){var card=a.closest('.card,article,li');if(!card)return;if(seen[a.href]&&seen[a.href]!==card)if(card.style.display!=='none')card.style.display='none';else seen[a.href]=card;});}
if(location.pathname==='/contact/'){var w=document.querySelector('main a[href*="whatsapp.com/channel"]');var f=document.querySelector('main form');if(w&&f&&w.compareDocumentPosition(f)&4){f.before(w);if(w.style.display!=='inline-flex')w.style.display='inline-flex';w.style.margin='12px 0';}}
}catch(e){}}fix();setInterval(fix,1500);})();
/* PC settled4 guard: one menu only, duplicates, TOC, WhatsApp before form */
(function(){function fix(){try{
 document.querySelectorAll('#nav,#tabs,.tabs,.kbar').forEach(function(n){n.remove();});
 var menus=[].slice.call(document.querySelectorAll('#dnMenu'));menus.slice(1).forEach(function(m){m.remove();});
 var menu=menus[0],bar=document.querySelector('header .bar,header .dn-bar,.dn-head .dn-bar');
 if(menu&&bar&&menu.parentElement!==bar&&window.innerWidth>=960)bar.appendChild(menu);
 document.querySelectorAll('header a[href="/__dn_none__/"]').forEach(function(a){if(!a.closest('#dnMenu'))a.remove();});
 document.querySelectorAll('.toc p,.dn-toc p,.toc small,.dn-toc small').forEach(function(p){p.remove();});
 document.querySelectorAll('.toc a,.dn-toc a').forEach(function(a){var t=a.textContent.trim().replace(/\s+/g,' ');if(t.length>70)a.textContent=t.slice(0,67).replace(/\s+\S*$/,'')+'…';});
 if(location.pathname==='/'){var seen={};document.querySelectorAll('main a[href^="/articles/"]').forEach(function(a){var card=a.closest('.card,article,li');if(!card)return;if(seen[a.href]&&seen[a.href]!==card)if(card.style.display!=='none')card.style.display='none';else seen[a.href]=card;});}
 if(location.pathname.indexOf('/contact')===0){var m=document.querySelector('main');if(m){var links=[].slice.call(m.querySelectorAll('a[href*="whatsapp.com/channel"]'));links.slice(1).forEach(function(a){a.remove();});var wa=links[0],form=m.querySelector('form');if(!wa){wa=document.createElement('a');wa.href='https://whatsapp.com/channel/0029Vb9chYf7DAWsoUQe2n0S';wa.textContent='Follow on WhatsApp Channel';wa.className='btn';}if(form&&wa.nextElementSibling!==form)form.before(wa);else if(!wa.parentElement)m.appendChild(wa);}}
}catch(e){}}fix();document.addEventListener('DOMContentLoaded',fix);setInterval(fix,1500);})();
(function(){function fix(){document.querySelectorAll('.toc a,.dn-toc a').forEach(function(a){var t=(a.textContent||'').trim();if(t.length>70){var s=t.split(/[.!?]\s/)[0];a.textContent=(s.length>12?s:t.slice(0,67).trim())+'…';}else if(t&&/^[a-z]/.test(t)){a.textContent=t.charAt(0).toUpperCase()+t.slice(1);}});var seen={};document.querySelectorAll('main .card a[href^="/articles/"],main .card a[href^="/videos/"]').forEach(function(a){var h=a.getAttribute('href');if(!h||h==='#')return;var card=a.closest('.card,.tile');if(!card)return;if(seen[h]&&seen[h]!==card){if(card.style.display!=='none')card.style.display='none';}else seen[h]=card;});document.querySelectorAll('main section,main .sec').forEach(function(s){var h=s.querySelector('h2,h3');if(h&&/editor|picks/i.test(h.textContent)&&!s.querySelector('.card,article,li,a[href^="/articles/"]'))if(s.style.display!=='none')s.style.display='none';});}fix();setInterval(fix,1500);})();
/* PC About/Archive settled guard */
(function(){function fix(){try{
 document.querySelectorAll('#nav,#tabs,.tabs,.kbar').forEach(function(n){n.remove();});
 var menus=[].slice.call(document.querySelectorAll('header #dnMenu,header #dnMenu,header #dnMenu,#dnMenu'));
 var uniq=[];menus.forEach(function(m){if(uniq.indexOf(m)<0)uniq.push(m);});uniq.slice(1).forEach(function(m){m.remove();});
 document.querySelectorAll('header a[href="/__dn_none__/"]').forEach(function(a){if(!a.closest('#dnMenu'))a.remove();});
 document.querySelectorAll('.toc p,.dn-toc p,.toc small,.dn-toc small').forEach(function(p){p.remove();});
 document.querySelectorAll('.toc a,.dn-toc a').forEach(function(a){var t=(a.textContent||'').trim().replace(/\s+/g,' ');if(t.length>999)t=t.split(/\s+/).slice(0,5).join(' ').replace(/[.,:;…]+$/,'');if(t)a.textContent=t.charAt(0).toUpperCase()+t.slice(1);});
 var seenH={};document.querySelectorAll('main h2').forEach(function(h){var t=h.textContent.trim().toLowerCase().replace(/\s+/g,' ');if(!t)return;if(seenH[t]){var s=h.closest('section');if(s&&s.querySelectorAll('h2').length===1)if(s.style.display!=='none')s.style.display='none';else if(h.style.display!=='none')h.style.display='none';}else seenH[t]=1;});
 var seenC={};document.querySelectorAll('main .card a[href^="/articles/"],main .card a[href^="/videos/"]').forEach(function(a){var h=a.getAttribute('href');if(!h||h==='#')return;var card=a.closest('.card,.tile');if(!card||card.closest('header,footer,nav,.toc'))return;if(seenC[h]&&seenC[h]!==card)if(card.style.display!=='none')card.style.display='none';else seenC[h]=card;});
 if(location.pathname.indexOf('/contact')===0){var m=document.querySelector('main');if(m){var links=[].slice.call(m.querySelectorAll('a[href*="whatsapp.com/channel"]'));links.slice(1).forEach(function(a){a.remove();});var wa=links[0],form=m.querySelector('form');if(!wa){wa=document.createElement('a');wa.href='https://whatsapp.com/channel/0029Vb9chYf7DAWsoUQe2n0S';wa.textContent='Follow on WhatsApp Channel';wa.className='btn';}if(form&&wa.nextElementSibling!==form)form.before(wa);else if(!wa.parentElement)m.appendChild(wa);}}
}catch(e){}}fix();document.addEventListener('DOMContentLoaded',fix);setInterval(fix,1500);})();
(function(){function fix(){document.querySelectorAll('.toc p,.toc small').forEach(function(e){e.remove()});document.querySelectorAll('main h2').forEach(function(h){if(/Editor|Picks/i.test(h.textContent)){var s=h.closest('section')||h.parentElement;if(s&&!s.querySelector('a[href*="/articles/"]'))if(s.style.display!=='none')s.style.display='none'}});if(location.pathname==='/contact/'){var bs=[].slice.call(document.querySelectorAll('main a')).filter(function(a){return /WhatsApp/i.test(a.textContent)});bs.slice(1).forEach(function(b){b.remove()});var f=document.querySelector('form');if(bs[0]&&f&&bs[0].nextElementSibling!==f)f.parentNode.insertBefore(bs[0],f)}}fix();setInterval(fix,1500)})();
/* Round45 */
(function(){function fix(){try{
 if(location.pathname==='/'){document.querySelectorAll('main section.dn-dupe-hide').forEach(function(s){var h=s.querySelector(':scope > h2,:scope > h3');if(h&&/editor|picks|featured/i.test(h.textContent))if(s.style.display!=='none')s.style.display='none';});
 var seen={};document.querySelectorAll('main a[href^="/articles/"],main a[href^="/videos/"]').forEach(function(a){if(a.closest('header,footer,nav'))return;var card=a.closest('.card,article,li,.dn-card,.tile,.pick')||a.parentElement;if(!card)return;if(seen[a.href]&&seen[a.href]!==card)if(card.style.display!=='none')card.style.display='none';else seen[a.href]=card;});}
 document.querySelectorAll('.toc a,.dn-toc a').forEach(function(a){var id=(a.getAttribute('href')||'').slice(1);var h=id&&document.getElementById(id);if(h&&/^H[23]$/.test(h.tagName))a.textContent=h.textContent.trim();});
 if(location.pathname.indexOf('/contact')===0){var wa=document.querySelector('main a[href*="whatsapp.com/channel"]');var intro=document.querySelector('main h1');if(wa&&intro&&wa.previousElementSibling!==intro)intro.after(wa);}
}catch(e){}}fix();document.addEventListener('DOMContentLoaded',fix);setInterval(fix,1500);})();
setInterval(function(){document.querySelectorAll('main section').forEach(function(s){var h=s.querySelector('h2');if(h&&/editor|picks|featured/i.test(h.textContent)&&!s.querySelector('a[href*="/articles/"]'))if(s.style.display!=='')s.style.display='';});var seen={};document.querySelectorAll('main a[href*="/articles/"]').forEach(function(a){var c=a.closest('.card,.tile');if(!c)return;if(seen[a.href]&&seen[a.href]!==c)if(c.style.display!=='none')c.style.display='none';else seen[a.href]=c;});if(location.pathname==='/contact/'){var wa=[].slice.call(document.querySelectorAll('main a[href*="whatsapp"]'));wa.slice(1).forEach(function(x){x.remove();});var h1=document.querySelector('main h1');if(wa[0]&&h1&&wa[0].previousElementSibling!==h1)h1.after(wa[0]);}},1500);
/* PC hero/cards final guard */
(function(){function fix(){try{
 // Restore first occurrence cards hidden by earlier dedupe guards; hide only true later duplicates
 var seen={};document.querySelectorAll('main .card,main article,main .dn-card,main .tile').forEach(function(card){var a=card.querySelector('a[href^="/articles/"],a[href^="/videos/"]');if(!a)return;var h=a.getAttribute('href');if(seen[h]&&seen[h]!==card){if(card.style.display!=='none')card.style.display='none';}else{seen[h]=card;if(card.style.display==='none')if(card.style.display!=='')card.style.display='';}});
 document.querySelectorAll('main section,main .sec').forEach(function(s){if(s.style.display==='none'&&s.querySelector('.card,article'))if(s.style.display!=='')s.style.display='';});
 document.querySelectorAll('.toc p,.dn-toc p,.toc small,.dn-toc small').forEach(function(p){p.remove();});
 if(location.pathname.indexOf('/archive')===0){var facts=[].slice.call(document.querySelectorAll('.dn-fact')).filter(function(el){return !el.closest('#dn-today');});if(facts.length>1&&facts[0].parentElement){var parent=facts[0].parentElement;var sorted=facts.slice().sort(function(x,y){function d(el){var m=(el.getAttribute('data-text')||el.textContent).match(/(\d{1,2})\s+(january|february|march|april|may|june|july|august|september|october|november|december)\s+(\d{4})/i);return m?Date.parse(m[1]+' '+m[2]+' '+m[3]):0;}return d(y)-d(x);});sorted.forEach(function(el){parent.appendChild(el);});}}
 if(location.pathname.indexOf('/contact')===0){var m=document.querySelector('main');if(m){var links=[].slice.call(m.querySelectorAll('a[href*="whatsapp.com/channel"]'));links.slice(1).forEach(function(a){a.remove();});var wa=links[0];if(!wa){wa=document.createElement('a');wa.href='https://whatsapp.com/channel/0029Vb9chYf7DAWsoUQe2n0S';wa.textContent='Follow on WhatsApp Channel';wa.className='btn';}if(wa.style.display!=='inline-flex')wa.style.display='inline-flex';var h1=m.querySelector('h1');if(h1&&wa.previousElementSibling!==h1)h1.after(wa);}}
}catch(e){}}fix();document.addEventListener('DOMContentLoaded',fix);setInterval(fix,1500);})();
/* Round46 */
(function(){function fix(){try{
 if(location.pathname==='/'){document.querySelectorAll('main section').forEach(function(s){var h=s.querySelector(':scope > h2,:scope > h3,h2');if(h&&/editor|picks|featured/i.test(h.textContent)&&!s.querySelector('a[href^="/articles/"],a[href^="/videos/"]'))if(s.style.display!=='none')s.style.display='none';});
 var seen={};document.querySelectorAll('main .card,main article,main .dn-card,main .tile,main li').forEach(function(card){var a=card.querySelector('a[href^="/articles/"],a[href^="/videos/"]');if(!a)return;var h=a.getAttribute('href');if(seen[h]&&seen[h]!==card)card.remove();else seen[h]=card;});
 document.querySelectorAll('header a[href="/__dn_none__/"]').forEach(function(a){if(!a.closest('#dnMenu'))a.remove();});}
 document.querySelectorAll('.toc a,.dn-toc a').forEach(function(a){var id=(a.getAttribute('href')||'').slice(1);var h=id&&document.getElementById(id);if(h&&/^H[23]$/.test(h.tagName))a.textContent=h.textContent.trim();});
 if(location.pathname.indexOf('/archive')===0){var today=document.querySelector('#dn-today');if(today&&/protein/i.test(today.textContent)){var chip=today.querySelector('.chip');if(chip){chip.textContent='Biology';chip.className='chip biology';}}}
}catch(e){}}fix();document.addEventListener('DOMContentLoaded',fix);setInterval(fix,1500);})();
/* PC hero articles final */
(function(){function fix(){try{
 document.querySelectorAll('.hero,main,main section').forEach(function(e){if(e.style.opacity!=='1')e.style.opacity='1';if(e.style.visibility!=='visible')e.style.visibility='visible';});
 if(location.pathname==='/articles/'||location.pathname.indexOf('/category/')===0){var cards=document.querySelectorAll('main .card,main article,main .tile');cards.forEach(function(c,i){if(i<10){if(c.style.display!=='')c.style.display='';c.hidden=false;if(c.style.opacity!=='1')c.style.opacity='1';if(c.style.visibility!=='visible')c.style.visibility='visible';}});document.querySelectorAll('main h1,main h2,.filters,.filter,[data-filter]').forEach(function(e){if(e.style.display!=='')e.style.display='';e.hidden=false;if(e.style.visibility!=='visible')e.style.visibility='visible';if(e.style.opacity!=='1')e.style.opacity='1';});}
 document.querySelectorAll('main section').forEach(function(s){var h=s.querySelector('h2,h3');if(h&&/editor|picks|featured/i.test(h.textContent)&&!s.querySelector('a[href^="/articles/"],a[href^="/videos/"]'))if(s.style.display!=='none')s.style.display='none';});
 document.querySelectorAll('.toc p,.toc small,.dn-toc p,.dn-toc small').forEach(function(e){e.remove();});
 document.querySelectorAll('.toc a,.dn-toc a').forEach(function(a){var id=(a.getAttribute('href')||'').slice(1);var h=id&&document.getElementById(id);if(h&&/^H[23]$/.test(h.tagName))a.textContent=h.textContent.trim();});
 if(location.pathname.indexOf('/contact')===0){var btns=[].slice.call(document.querySelectorAll('main a')).filter(function(a){return /whatsapp/i.test(a.textContent+a.href);});btns.slice(1).forEach(function(a){a.remove();});var h1=document.querySelector('main h1');if(btns[0]&&h1&&btns[0].previousElementSibling!==h1)h1.after(btns[0]);}
}catch(e){}}fix();document.addEventListener('DOMContentLoaded',fix);setInterval(fix,1500);})();
/* PC hero2 final */
(function(){function fix(){try{
 document.querySelectorAll('.hero [class*="fact"],#dn-today,.today-fact').forEach(function(e){if(e.style.opacity!=='1')e.style.opacity='1';if(e.style.visibility!=='visible')e.style.visibility='visible';if(!e.textContent.trim())if(e.style.display!=='none')e.style.display='none';});
 document.querySelectorAll('main section').forEach(function(s){var h=s.querySelector('h2,h3');if(h&&/editor|picks|featured/i.test(h.textContent)&&!s.querySelector('a[href^="/articles/"],a[href^="/videos/"]'))if(s.style.display!=='none')s.style.display='none';});
 var seen={};document.querySelectorAll('main .card,main .tile').forEach(function(c){var a=c.querySelector('a[href^="/articles/"],a[href^="/videos/"]');if(!a)return;var u=a.getAttribute('href');if(seen[u]&&c.closest('main')){/* keep first only on home */if(location.pathname==='/')if(c.style.display!=='none')c.style.display='none';}else seen[u]=1;});
 document.querySelectorAll('.toc p,.toc small,.dn-toc p,.dn-toc small').forEach(function(e){e.remove();});
 if(location.pathname.indexOf('/contact')===0){var btns=[].slice.call(document.querySelectorAll('main a')).filter(function(a){return /whatsapp/i.test(a.textContent+a.href);});btns.slice(1).forEach(function(a){a.remove();});var h1=document.querySelector('main h1');if(btns[0]&&h1){btns[0].style.display='inline-flex';if(btns[0].previousElementSibling!==h1)h1.after(btns[0]);}}
 if(location.pathname.indexOf('/privacy')===0||location.pathname.indexOf('/terms')===0){document.querySelectorAll('main,main *').forEach(function(e){if(e.style.opacity!=='1')e.style.opacity='1';if(e.style.visibility!=='visible')e.style.visibility='visible';});}
}catch(e){}}fix();document.addEventListener('DOMContentLoaded',fix);setInterval(fix,1500);})();

/* Round47 final */
(function(){function fix(){try{
 if(location.pathname==='/'){var seen={};document.querySelectorAll('main .card').forEach(function(c){if(false)return;var h=c.querySelector('h3');if(!h)return;var t=h.textContent.trim().toLowerCase();if(seen[t])c.remove();else seen[t]=1;});}
 document.querySelectorAll('header a[href="/__dn_none__/"],.dn-head a[href="/__dn_none__/"]').forEach(function(a){if(!a.closest('#dnMenu'))a.remove();});
 document.querySelectorAll('main h3').forEach(function(h){var t=h.textContent.trim();var n=t.replace(/[,\s]+(and|a|an|the|of|to|with)$/i,'');if(n!==t&&n.length>8)h.textContent=n;});
 document.querySelectorAll('.toc a,.dn-toc a').forEach(function(a){var id=(a.getAttribute('href')||'').slice(1);var h=id&&document.getElementById(id);if(h&&/^H[23]$/.test(h.tagName))a.textContent=h.textContent.trim();});
}catch(e){}}fix();document.addEventListener('DOMContentLoaded',fix);setInterval(fix,1500);})();
(function(){function fix(){document.querySelectorAll('.toc p,.toc small').forEach(function(x){x.remove();});document.querySelectorAll('main section').forEach(function(s){var t=(s.querySelector('h2')||{}).textContent||'';if(/Editor|Picks|Featured/.test(t)&&!s.querySelector('a[href*="/articles/"],a[href*="youtube"]'))if(s.style.display!=='none')s.style.display='none';});if(location.pathname==='/contact/'){var bs=[].slice.call(document.querySelectorAll('main a[href*="whatsapp"]'));bs.slice(1).forEach(function(x){x.remove();});var h=document.querySelector('main h1');if(bs[0]&&h&&bs[0].previousElementSibling!==h)h.after(bs[0]);}}fix();setInterval(fix,1500);})();
(function(){function fix(){document.querySelectorAll('main section').forEach(function(s){var h=s.querySelector('h2');if(h&&/Editor|Picks|Featured/i.test(h.textContent)&&!s.querySelector('a[href*="/articles/"],a[href*="/videos/"]'))if(s.style.display!=='none')s.style.display='none';});if(/\/contact\//.test(location.pathname)){var btns=[].slice.call(document.querySelectorAll('main a')).filter(function(a){return /whatsapp/i.test(a.href+a.textContent)});btns.slice(1).forEach(function(a){a.remove()});var h1=document.querySelector('main h1');if(h1&&btns[0]&&btns[0].previousElementSibling!==h1)h1.after(btns[0]);if(h1&&!btns[0]){var a=document.createElement('a');a.href='https://whatsapp.com/channel/denoriva';a.textContent='WhatsApp Channel';a.className='btn';h1.after(a);}}}fix();setInterval(fix,1500);})();
/* Round48 */
setInterval(function(){try{
 if(location.pathname==='/'){var seen={};document.querySelectorAll('main .card').forEach(function(c){var t=(c.querySelector('h2,h3')||{}).textContent;if(!t)return;t=t.trim().toLowerCase();if(seen[t])c.remove();else seen[t]=1;});}
 document.querySelectorAll('header a[href="/__dn_none__/"]').forEach(function(a){if(!a.closest('#dnMenu,#dnMenu,#dnMenu'))a.remove();});
}catch(e){}},1500);
/* PC privacy search hero duplicates headers archive media final ar */
(function(){function fix(){try{
 document.querySelectorAll('.hero,main,main section,main article').forEach(function(e){if(e.style.opacity!=='1')e.style.opacity='1';if(e.style.visibility!=='visible')e.style.visibility='visible';});
 document.querySelectorAll('.hero [class*="fact"],#dn-today,.today-fact').forEach(function(e){if(e.style.opacity!=='1')e.style.opacity='1';if(e.style.visibility!=='visible')e.style.visibility='visible';if(!e.textContent.trim())if(e.style.display!=='none')e.style.display='none';});
 if(location.pathname.indexOf('/privacy')===0||location.pathname.indexOf('/terms')===0){document.querySelectorAll('main,main *').forEach(function(e){if(e.style.opacity!=='1')e.style.opacity='1';if(e.style.visibility!=='visible')e.style.visibility='visible';});}
 document.querySelectorAll('main section').forEach(function(s){var h=s.querySelector('h2,h3');if(h&&/editor|picks|featured/i.test(h.textContent)&&!s.querySelector('a[href^="/articles/"],a[href^="/videos/"]'))if(s.style.display!=='none')s.style.display='none';});
 if(location.pathname==='/'){var seen={};document.querySelectorAll('main .card,main article,main .tile').forEach(function(c){if(c.closest('header,footer,nav'))return;var a=c.querySelector('a[href^="/articles/"],a[href^="/videos/"]');if(!a)return;var u=a.getAttribute('href');if(seen[u]&&seen[u]!==c)if(c.style.display!=='none')c.style.display='none';else{seen[u]=c;if(c.style.display==='none')if(c.style.display!=='')c.style.display='';}});}
 if(location.pathname.indexOf('/archive')===0){var facts=[].slice.call(document.querySelectorAll('.dn-fact')).filter(function(el){return !el.closest('#dn-today');});if(facts.length>1&&facts[0].parentElement){var parent=facts[0].parentElement;var seen={};facts=facts.filter(function(el){var t=el.textContent.trim().replace(/\s+/g,' ');if(seen[t]){el.remove();return false;}seen[t]=1;return true;});facts.slice().sort(function(x,y){function d(el){var m=(el.getAttribute('data-text')||el.textContent).match(/(\d{1,2})\s+(january|february|march|april|may|june|july|august|september|october|november|december)\s+(\d{4})/i);return m?Date.parse(m[1]+' '+m[2]+' '+m[3]):0;}return d(y)-d(x);}).forEach(function(el){parent.appendChild(el);});}}
 if(location.pathname.indexOf('/contact')===0){var btns=[].slice.call(document.querySelectorAll('main a')).filter(function(a){return /whatsapp/i.test(a.textContent+a.href);});btns.slice(1).forEach(function(a){a.remove();});var h1=document.querySelector('main h1');if(btns[0]&&h1){btns[0].style.display='inline-flex';if(btns[0].previousElementSibling!==h1)h1.after(btns[0]);}}
}catch(e){}}fix();document.addEventListener('DOMContentLoaded',fix);setInterval(fix,1500);})();

/* PC final as */
(function(){function fix(){try{
 document.querySelectorAll('.reveal,main,main section,main article,main .prose').forEach(function(e){if(!e.classList.contains('in'))e.classList.add('in');if(e.style.opacity!=='1')e.style.opacity='1';if(e.style.visibility!=='visible')e.style.visibility='visible';if(e.style.transform!=='none')e.style.transform='none';if(e.style.animation.indexOf('none')<0)e.style.animation='none';});
 document.querySelectorAll('main section').forEach(function(s){var h=s.querySelector('h2,h3');if(h&&/editor|picks|featured|team|shop|videos/i.test(h.textContent)&&!s.querySelector('a[href]'))if(s.style.display!=='none')s.style.display='none';});
 var si=document.querySelector('#dn-art-search,input[type=search],input[placeholder*=Search i]');
 if(si&&!si.dataset.dnFilter){si.dataset.dnFilter='1';si.addEventListener('input',function(){var q=si.value.trim().toLowerCase();});}
 if(location.pathname.indexOf('/contact')===0){var b=[].slice.call(document.querySelectorAll('main a')).filter(function(a){return /whatsapp/i.test(a.textContent+a.href)});b.slice(1).forEach(function(a){a.remove()});var h1=document.querySelector('main h1');if(b[0]&&h1){b[0].style.display='inline-flex';if(b[0].previousElementSibling!==h1)h1.after(b[0]);}}
}catch(e){}}fix();document.addEventListener('DOMContentLoaded',fix);setInterval(fix,1500);})();

/* PC final at: privacy prose, hero fact, safe dedupe, WhatsApp */
(function(){function fix(){try{
 document.querySelectorAll('main article.prose,main .prose').forEach(function(e){if(e.style.display==='none')if(e.style.display!=='')e.style.display='';if(e.style.opacity!=='1')e.style.opacity='1';if(e.style.visibility!=='visible')e.style.visibility='visible';});
 var tf=document.querySelector('#todayFact,.hero .fact');if(tf&&tf.textContent.trim()){if(tf.style.display!=='block')tf.style.display='block';if(tf.style.opacity!=='1')tf.style.opacity='1';if(tf.style.visibility!=='visible')tf.style.visibility='visible';}
 document.querySelectorAll('main section').forEach(function(s){var h=s.querySelector(':scope > h2,:scope > h3');if(h&&/editor|picks|featured/i.test(h.textContent)&&s.querySelector('a[href^="/articles/"],a[href^="/videos/"]')&&s.style.display==='none')if(s.style.display!=='')s.style.display='';});
 if(location.pathname==='/'){var seen={};document.querySelectorAll('main .card,main .tile').forEach(function(c){if(c.closest('header,footer,nav'))return;var a=c.querySelector('a[href^="/articles/"],a[href^="/videos/"]');if(!a)return;var u=a.getAttribute('href');if(seen[u]&&seen[u]!==c)if(c.style.display!=='none')c.style.display='none';else{seen[u]=c;if(c.style.display==='none')if(c.style.display!=='')c.style.display='';}});}
 if(location.pathname.indexOf('/contact')===0){var b=[].slice.call(document.querySelectorAll('main a')).filter(function(a){return /whatsapp/i.test(a.textContent+a.href)});b.slice(1).forEach(function(a){a.remove()});var h1=document.querySelector('main h1');if(b[0]&&h1){b[0].style.display='inline-flex';b[0].style.margin='12px 0';if(b[0].previousElementSibling!==h1)h1.after(b[0]);}}
}catch(e){}}fix();document.addEventListener('DOMContentLoaded',fix);setInterval(fix,1500);})();

/* Round49 au */
(function(){function fix(){try{
 if(location.pathname==='/'){var seen={};document.querySelectorAll('main .card,main .tile').forEach(function(c){if(c.closest('header,footer,nav'))return;var h=c.querySelector('h2,h3,h4');if(!h)return;var t=h.textContent.trim().toLowerCase().replace(/\s+/g,' ');if(t.length<8)return;if(seen[t]&&seen[t]!==c)if(c.style.display!=='none')c.style.display='none';else seen[t]=c;});}
 document.querySelectorAll('header a[href="/__dn_none__/"],header a[href="/__dn_none__"]').forEach(function(a){if(!a.closest('#dnMenu,#dnMenu,nav'))a.remove();});
 document.querySelectorAll('.toc a').forEach(function(a){var id=(a.getAttribute('href')||'').slice(1);var h=id&&document.getElementById(id);if(h&&a.textContent.trim()!==h.textContent.trim())a.textContent=h.textContent.trim();});
}catch(e){}}fix();document.addEventListener('DOMContentLoaded',fix);setInterval(fix,1500);})();

/* PC av */
(function(){function fix(){try{
 document.querySelectorAll('.reveal,main,main section,.prose').forEach(function(e){if(e.style.display==='none'&&e.textContent.trim().length>20&&!/editor|picks|featured/i.test((e.querySelector('h2,h3')||{}).textContent||''))if(e.style.display!=='')e.style.display='';if(e.style.opacity!=='1')e.style.opacity='1';if(e.style.visibility!=='visible')e.style.visibility='visible';});
 var tf=document.querySelector('#todayFact,.hero .fact');if(tf&&tf.textContent.trim()){if(tf.style.display!=='block')tf.style.display='block';if(tf.style.opacity!=='1')tf.style.opacity='1';if(tf.style.visibility!=='visible')tf.style.visibility='visible';tf.style.color='#fff';}
 document.querySelectorAll('main section').forEach(function(s){var h=s.querySelector(':scope > h2,:scope > h3');if(h&&/editor|picks|featured/i.test(h.textContent)){var has=s.querySelector('a[href^="/articles/"],a[href^="/videos/"]');s.style.display=has?'':'none';}});
 if(location.pathname==='/'){var seen={};document.querySelectorAll('main .card,main .tile').forEach(function(c){if(c.closest('header,footer,nav'))return;var a=c.querySelector('a[href^="/articles/"],a[href^="/videos/"]');if(!a)return;var u=a.getAttribute('href');if(seen[u]&&seen[u]!==c)if(c.style.display!=='none')c.style.display='none';else{seen[u]=c;if(c.style.display==='none')if(c.style.display!=='')c.style.display='';}});}
 var ai=document.querySelector('#dn-art-search,input[type="search"]');if(ai&&!ai.dataset.av){ai.dataset.av='1';ai.addEventListener('input',function(){var q=ai.value.trim().toLowerCase();});}
 if(location.pathname.indexOf('/contact')===0){var b=[].slice.call(document.querySelectorAll('main a')).filter(function(a){return /whatsapp/i.test(a.textContent+a.href)});b.slice(1).forEach(function(a){a.remove()});var h1=document.querySelector('main h1');if(b[0]&&h1){b[0].style.display='inline-flex';b[0].style.margin='12px 0';if(!/follow/i.test(b[0].textContent))b[0].textContent='Follow on WhatsApp Channel';if(b[0].previousElementSibling!==h1)h1.after(b[0]);}}
}catch(e){}}fix();document.addEventListener('DOMContentLoaded',fix);setInterval(fix,1500);})();

/* PC aw stable */
(function(){function fix(){try{
 var tf=document.querySelector('#todayFact');if(tf&&tf.textContent.trim()){if(tf.style.display!=='block')tf.style.display='block';if(tf.style.opacity!=='1')tf.style.opacity='1';if(tf.style.visibility!=='visible')tf.style.visibility='visible';tf.style.color='#fff';tf.querySelectorAll('*').forEach(function(e){if(e.style.opacity!=='1')e.style.opacity='1';if(e.style.visibility!=='visible')e.style.visibility='visible';});}
 var picks=document.querySelector('#picks');if(picks){var has=!!picks.querySelector('a[href^="/articles/"]');if(has)['#picks-h','.picks-note','#picks'].forEach(function(sel){var e=document.querySelector(sel);if(e&&e.style.display==='none')if(e.style.display!=='')e.style.display='';});}
 document.querySelectorAll('main section').forEach(function(sec){var h=sec.querySelector(':scope > h2,:scope > h3');if(h&&/featured/i.test(h.textContent)&&!sec.querySelector('a[href]'))if(sec.style.display!=='none')sec.style.display='none';});
 if(location.pathname==='/articles/'){document.querySelectorAll('main .card:not(#dn-articles .card)').forEach(function(c){if(c.style.opacity!=='1')c.style.opacity='1';if(c.style.visibility!=='visible')c.style.visibility='visible';});}
 if(location.pathname.indexOf('/archive')===0){document.querySelectorAll('main,main section,main article,.dn-fact').forEach(function(e){if(e.textContent.trim()){if(e.style.opacity!=='1')e.style.opacity='1';if(e.style.visibility!=='visible')e.style.visibility='visible';}});}
 if(location.pathname.indexOf('/videos')===0){document.querySelectorAll('main .card,main .tile,main section').forEach(function(e){if(e.querySelector('a[href]')){if(e.style.opacity!=='1')e.style.opacity='1';if(e.style.visibility!=='visible')e.style.visibility='visible';}});}
 if(location.pathname.indexOf('/contact')===0){var b=[].slice.call(document.querySelectorAll('main a')).filter(function(a){return /whatsapp/i.test(a.textContent+a.href)});b.slice(1).forEach(function(a){a.remove()});var h1=document.querySelector('main h1');if(b[0]){b[0].textContent='Follow on WhatsApp Channel';b[0].style.display='inline-flex';if(h1&&b[0].previousElementSibling!==h1)h1.after(b[0]);}}
}catch(e){}}fix();document.addEventListener('DOMContentLoaded',fix);setInterval(fix,1500);})();

/* PC ax final: remove wa.me anchors, hero fact stable, archive search, WhatsApp standalone */
(function(){function fix(){try{
 document.querySelectorAll('a[href*="wa.me"],a[href*="api.whatsapp.com/send"]').forEach(function(a){a.remove();});
 var tf=document.querySelector('#todayFact,.hero .fact');if(tf){if(tf.style.display!=='block')tf.style.display='block';if(tf.style.opacity!=='1')tf.style.opacity='1';if(tf.style.visibility!=='visible')tf.style.visibility='visible';tf.style.color='#fff';}
 var picks=document.querySelector('#picks');if(picks){var has=!!picks.querySelector('a[href^="/articles/"]');if(has)['#picks-h','.picks-note','#picks'].forEach(function(sel){var e=document.querySelector(sel);if(e&&e.style.display==='none')if(e.style.display!=='')e.style.display='';});}
 if(location.pathname.indexOf('/archive')===0){
   var seen={};document.querySelectorAll('.dn-fact').forEach(function(el){if(el.closest('#dn-today'))return;var t=el.textContent.trim().replace(/\s+/g,' ');if(seen[t])el.remove();else seen[t]=1;if(el.style.opacity!=='1')el.style.opacity='1';if(el.style.visibility!=='visible')el.style.visibility='visible';});
   var ai=document.querySelector('main input[type="search"],main input[placeholder*=Search i],#dn-archive-search');
   if(ai&&!ai.dataset.ax){ai.dataset.ax='1';ai.addEventListener('input',function(){var q=ai.value.trim().toLowerCase();document.querySelectorAll('.dn-fact').forEach(function(el){if(el.closest('#dn-today'))return;el.style.display=(!q||el.textContent.toLowerCase().indexOf(q)>-1)?'':'none';});});}
 }
 document.querySelectorAll('main img').forEach(function(img){if(img.complete&&img.naturalWidth===0&&img.src){img.style.visibility='hidden';}else if(img.style.visibility==='hidden'&&img.naturalWidth>0){if(img.style.visibility!=='visible')img.style.visibility='visible';}});
 if(location.pathname.indexOf('/contact')===0){var b=[].slice.call(document.querySelectorAll('main a')).filter(function(a){return /whatsapp/i.test(a.textContent+a.href)});b.slice(1).forEach(function(a){a.remove()});var h1=document.querySelector('main h1');if(b[0]){b[0].textContent='Follow on WhatsApp Channel';b[0].classList.add('dn-wa-channel');b[0].style.display='inline-flex';if(h1&&b[0].previousElementSibling!==h1)h1.after(b[0]);}}
}catch(e){}}fix();document.addEventListener('DOMContentLoaded',fix);setInterval(fix,1200);})();

/* R50 ay */(function(){function f(){try{
if(location.pathname!=='/')return;var seen={},cards=document.querySelectorAll('main .card,main .tile');cards.forEach(function(c){var a=c.querySelector('a[href*="/articles/"],a[href*="/videos/"]');if(!a)return;var t=(c.querySelector('h2,h3')||{}).textContent||'';t=t.trim().toLowerCase();if(!t)return;if(seen[t])if(c.style.display!=='none')c.style.display='none';else seen[t]=1});
document.querySelectorAll('header a[href="/__dn_none__/"],header a[href$="/__dn_none__/"]').forEach(function(a){if(!a.closest('#dnMenu,#dnMenu'))a.remove()});
document.querySelectorAll('a[href*="wa.me"],a[href*="api.whatsapp.com/send"]').forEach(function(a){a.remove()});
}catch(e){}}f();setInterval(f,1500)})();

/* PC az: search dedupe/clip, articles filter/showmore, archive offset, header/media/label */
(function(){function f(){try{
 var ov=document.querySelector('.dn-search1');if(ov&&!ov.hidden){var seen={};ov.querySelectorAll('a[href]').forEach(function(a){var u=a.getAttribute('href');if(seen[u]){var r=a.closest('li,div,article')||a;if(r!==ov)if(r.style.display!=='none')r.style.display='none';}else seen[u]=1;});}
 if(location.pathname==='/articles/'){var vis=[].slice.call(document.querySelectorAll('#dn-articles .dn-art-card')).filter(function(c){return c.style.display!=='none'&&!c.hidden});var more=document.querySelector('#dn-art-more,.dn-show-more,[id*=show-more]');if(more&&vis.length<=10)if(more.style.display!=='none')more.style.display='none';}
 if(location.pathname.indexOf('/archive')===0){document.querySelectorAll('main,main section,.dn-fact').forEach(function(e){if(e.textContent.trim()){if(e.style.opacity!=='1')e.style.opacity='1';if(e.style.visibility!=='visible')e.style.visibility='visible';}});}
 document.querySelectorAll('a[href*="wa.me"],a[href*="api.whatsapp.com/send"]').forEach(function(a){a.remove()});
 if(location.pathname.indexOf('/contact')===0){var b=[].slice.call(document.querySelectorAll('main a')).filter(function(a){return /whatsapp/i.test(a.textContent+a.href)});b.slice(1).forEach(function(a){a.remove()});var h1=document.querySelector('main h1');if(b[0]){b[0].textContent='Follow on WhatsApp Channel';b[0].style.display='inline-flex';if(h1&&b[0].previousElementSibling!==h1)h1.after(b[0]);}}
}catch(e){}}f();document.addEventListener('DOMContentLoaded',f);setInterval(f,1500)})();


/* Video2 bb: single logo/H1/headings/controls, no duplicate intro */
(function(){function f(){try{
 document.querySelectorAll('header .logo,header .dn-logo').forEach(function(l){var s=l.querySelectorAll('span');s.forEach(function(x,i){if(i>0)x.remove()});var im=l.querySelectorAll('img:not(.dn-logo-day):not(.dn-logo-night)');im.forEach(function(x,i){if(i>0)x.remove()});});
 var seen={};document.querySelectorAll('main h1,main h2').forEach(function(h){var k=h.tagName+':'+h.textContent.trim().toLowerCase();if(seen[k])if(h.style.display!=='none')h.style.display='none';else seen[k]=1;});
 ['dn-art-search','dn-art-cat','dn-art-count','dn-art-more'].forEach(function(id){document.querySelectorAll('#'+id).forEach(function(e,i){if(i>0)e.remove()});});
 if(location.pathname.indexOf('/archive')===0){var ps=document.querySelectorAll('main>p');ps.forEach(function(p,i){if(i>0&&/today|archive|fact/i.test(p.textContent))if(p.style.display!=='none')p.style.display='none';});}
 if(location.pathname==='/'){var hs={};document.querySelectorAll('.hero h1,.hero p,.hero .fact').forEach(function(e){var k=e.textContent.trim().toLowerCase().slice(0,120);if(k&&hs[k])if(e.style.display!=='none')e.style.display='none';else if(k)hs[k]=1;});}
}catch(e){}}f();document.addEventListener('DOMContentLoaded',f);setInterval(f,1500)})();

/* ===== DN SINGLE COMPONENTS (31 Dec 2026, Uzair order) =====
   ONE controller for the ONE header/menu/search/theme on every page.
   Markup: single-components.py. Menu items: Admin Menu Manager
   (/api/menu); static HTML list is first-paint fallback only. */
(function(){
'use strict';
var menu=document.getElementById('dnMenu');
var burger=document.querySelector('[data-dn-burger]');
try{var saved=localStorage.getItem('dn-theme');if(saved==='light'||saved==='dark')document.documentElement.dataset.theme=saved;}catch(e){}
document.addEventListener('click',function(e){
  if(e.target.closest&&e.target.closest('[data-dn-theme]')){
    var next=document.documentElement.dataset.theme==='light'?'dark':'light';
    document.documentElement.dataset.theme=next;
    try{localStorage.setItem('dn-theme',next);}catch(err){}
  }
});
var scrim=document.createElement('div');scrim.className='dn-scrim1';scrim.setAttribute('aria-hidden','true');
if(document.body)document.body.appendChild(scrim);
function menuItems(){return menu?[].slice.call(menu.querySelectorAll('a[href],button:not([disabled])')).filter(function(el){return el.offsetParent!==null||el===document.activeElement;}):[];}
function setMenu(open,focusBack){
  if(!menu)return;
  var wasOpen=menu.classList.contains('open');
  if(menu.style.display!=='')menu.style.display='';
  menu.classList.toggle('open',open);
  if(window.innerWidth<960){if(open)menu.removeAttribute('aria-hidden');else menu.setAttribute('aria-hidden','true');}else menu.removeAttribute('aria-hidden');
  scrim.classList.toggle('open',open);
  document.documentElement.classList.toggle('dn-menu-open',open);
  if(burger){burger.setAttribute('aria-expanded',open?'true':'false');burger.setAttribute('aria-label',open?'Close menu':'Open menu');}
  /* Keyboard: opening the drawer moves focus inside it; closing returns
     focus to the burger so Tab order never falls behind the scrim. */
  if(open&&!wasOpen&&window.innerWidth<960){setTimeout(function(){if(!menu.classList.contains('open'))return;var it=menuItems();var cur=menu.querySelector('a[aria-current="page"]');var first=cur||it[0];if(first)first.focus();},60);}
  if(!open&&wasOpen&&focusBack!==false&&burger&&menu.contains(document.activeElement))burger.focus();
}
function ensureClose(){if(!menu||menu.querySelector('.dn-menu-close'))return;var b=document.createElement('button');b.type='button';b.className='dn-menu-close';b.setAttribute('aria-label','Close menu');b.textContent='\u00d7';b.addEventListener('click',function(){setMenu(false);});var hd=document.createElement('div');hd.className='dn-menu-head';hd.textContent='Menu';menu.insertBefore(hd,menu.firstChild);menu.insertBefore(b,menu.firstChild);}
ensureClose();
if(burger)burger.addEventListener('click',function(e){e.stopPropagation();setMenu(!menu.classList.contains('open'));});
scrim.addEventListener('click',function(){setMenu(false);});
if(menu)menu.addEventListener('click',function(e){if(e.target.closest('a'))setMenu(false);});
/* Keyboard navigation (1 Jan 2027): Tab trap in open drawer/search,
   Esc closes and returns focus, arrows + Home/End move in menu/search,
   Enter in search opens the first result. No visual/design change. */
document.addEventListener('keydown',function(e){
  var searchOpen=overlay&&!overlay.hidden;
  var menuOpen=menu&&menu.classList.contains('open')&&window.innerWidth<960;
  if(e.key==='Escape'){
    if(searchOpen){e.preventDefault();closeSearch();}
    else if(menuOpen){e.preventDefault();setMenu(false);if(burger)burger.focus();}
    return;
  }
  if(e.key==='Tab'&&(searchOpen||menuOpen)){
    var box=searchOpen?overlay:menu;
    var f=[].slice.call(box.querySelectorAll('a[href],button:not([disabled]),input:not([disabled]),select,textarea,[tabindex]:not([tabindex="-1"])')).filter(function(el){return el.offsetParent!==null;});
    if(!f.length)return;
    var first=f[0],last=f[f.length-1];
    if(e.shiftKey&&(document.activeElement===first||!box.contains(document.activeElement))){e.preventDefault();last.focus();}
    else if(!e.shiftKey&&(document.activeElement===last||!box.contains(document.activeElement))){e.preventDefault();first.focus();}
    return;
  }
  /* ArrowUp/ArrowDown ALWAYS scroll the page, nothing else (Uzair,
     1 Jan 2027: easier to read articles). No menu/search/select arrow
     navigation: focus on a nav link, button, category select or the
     articles filter input must never swallow the keys. Only multi-line
     text editing keeps native arrows. */
  if(e.key!=='ArrowDown'&&e.key!=='ArrowUp')return;
  var ae=document.activeElement;
  if(ae&&(ae.tagName==='TEXTAREA'||ae.isContentEditable))return;
  e.preventDefault();
  window.scrollBy(0,e.key==='ArrowDown'?140:-140);
});
window.addEventListener('resize',function(){if(window.innerWidth>=960)setMenu(false);});
if(menu){
  fetch('/api/menu',{cache:'no-store'}).then(function(r){return r.json();}).then(function(j){
    if(!j||!j.ok||!Array.isArray(j.items)||!j.items.length)return;
    var items=j.items.filter(function(x){return x&&x.label&&/^\//.test(x.url||'')&&x.url!=='/shop/';})
      .sort(function(a,b){return (a.order||99)-(b.order||99);});
    if(!items.length)return;
    var cur=[].slice.call(menu.querySelectorAll('a')).map(function(a){return a.textContent.trim()+'|'+a.getAttribute('href');}).join(';');
    var nxt=items.map(function(x){return x.label+'|'+x.url;}).join(';');
    if(cur===nxt){ensureClose();return;}
    if(menu.classList.contains('open'))return;
    menu.innerHTML='';
    items.forEach(function(x){
      var a=document.createElement('a');a.href=x.url;a.textContent=x.label;
      if(x.url===location.pathname)a.setAttribute('aria-current','page');
      menu.appendChild(a);
    });
    ensureClose();
  }).catch(function(){});
}
var overlay=null,input=null,results=null,cache=null,searchOpener=null;
function buildSearch(){
  document.querySelectorAll('.dn-search1').forEach(function(x){x.remove();});
  overlay=document.createElement('div');overlay.className='dn-search1';overlay.hidden=true;
  overlay.setAttribute('role','dialog');overlay.setAttribute('aria-modal','true');overlay.setAttribute('aria-label','Search Denoriva');
  overlay.innerHTML='<div class="dn-search-box"><div class="dn-search-row">'
    +'<input type="search" placeholder="Search facts, articles and videos" aria-label="Search facts, articles and videos">'
    +'<button type="button" class="dn-search-close" aria-label="Close search">Close</button></div>'
    +'<div class="dn-search-res" aria-live="polite"></div></div>';
  document.body.appendChild(overlay);
  input=overlay.querySelector('input');results=overlay.querySelector('.dn-search-res');
  overlay.querySelector('.dn-search-close').addEventListener('click',closeSearch);
  overlay.addEventListener('click',function(e){if(e.target===overlay)closeSearch();});
  var t;input.addEventListener('input',function(){clearTimeout(t);t=setTimeout(function(){runSearch(input.value);},200);});
  input.addEventListener('keydown',function(e){if(e.key==='Enter'){var a=results.querySelector('a[href]');if(a){e.preventDefault();location.href=a.href;}}});
}
function esc(s){return String(s||'').replace(/[&<>"]/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c];});}
function runSearch(q){
  q=(q||'').trim().toLowerCase();
  var render=function(items){
    var terms=q.split(/\s+/).filter(Boolean);var seen={};var hits=items.filter(function(x){if(seen[x.url])return false;seen[x.url]=1;return !terms.length||terms.every(function(t){return x.text.indexOf(t)>-1;});});if(!hits.length&&terms.length>1){seen={};hits=items.filter(function(x){if(seen[x.url])return false;seen[x.url]=1;return terms.some(function(t){return x.text.indexOf(t)>-1;});});}hits=hits.slice(0,20);
    results.innerHTML=hits.length?hits.map(function(x){
      return '<a href="'+esc(x.url)+'"><span class="dn-search-title">'+esc(x.title)+'</span><small class="dn-search-kind">'+esc(x.kind)+'</small></a>';
    }).join(''):'<p>No matches. Try another word.</p>';
  };
  if(cache){render(cache);return;}
  results.innerHTML='<p>Loading…</p>';
  fetch('/api/content').then(function(r){return r.json();}).then(function(d){
    cache=[];
    (d.articles||[]).forEach(function(a){var sl=a&&((a.seo&&a.seo.slug)||a.slug);if(a&&a.title&&sl)cache.push({title:a.title,url:'/articles/'+sl+'/',kind:'Article',text:(a.title+' '+(a.category||'')+' '+(a.excerpt||a.summary||'')).toLowerCase()});});
    (d.factsArchive||[]).forEach(function(f){if(f&&f.title)cache.push({title:f.title,url:f.slug?'/articles/'+f.slug+'/':'/archive/',kind:'Fact',text:(f.title+' '+(f.category||'')+' '+(f.text||'')).toLowerCase()});});if(d.todayFact&&d.todayFact.title)cache.push({title:d.todayFact.title,url:d.todayFact.slug?'/articles/'+d.todayFact.slug+'/':'/',kind:'Fact',text:(d.todayFact.title+' '+(d.todayFact.category||'')+' '+(d.todayFact.text||'')).toLowerCase()});
    var vids=Array.isArray(d.videos)?d.videos:[].concat((d.videos&&d.videos.shorts)||[],(d.videos&&d.videos.long)||[],d.shorts||[]);
    vids.forEach(function(v){var u=v&&(v.url||v.link||(v.id?'https://www.youtube.com/watch?v='+v.id:''));if(v&&v.title&&u)cache.push({title:v.title,url:u,kind:'Video',text:(v.title+' '+(v.category||'')).toLowerCase()});});
    [['Articles','/articles/','Page'],['Videos','/videos/','Page'],['Games','/games/','Page'],['Gridombo','/games/gridombo/','Game'],['VOTRA.io','/games/votra/','Game'],['Tic Tac Toe','/games/tic-tac-toe/','Game'],['Tools','/tools/','Page'],['Archive','/archive/','Page'],['Denoriva 30','/denoriva-30/','Page'],['About Denoriva','/about/','Page'],['Contact','/contact/','Page'],['Sources','/sources/','Page'],['Text Size','/text-size/','Page']].forEach(function(p){cache.push({title:p[0],url:p[1],kind:p[2],text:p[0].toLowerCase()});});
    fetch('/api/site-manager').then(function(r){return r.json();}).then(function(s){var ss=(s&&s.searchSettings)||{};if(ss.placeholder&&input)input.placeholder=ss.placeholder;(ss.pinned||[]).forEach(function(p){if(p&&p.label&&p.url)cache.unshift({title:p.label,url:p.url,kind:'Pinned',text:p.label.toLowerCase()});});render(cache);}).catch(function(){render(cache);});
  }).catch(function(){results.innerHTML='<p>Search is unavailable right now.</p>';});
}
function openSearch(opener){
  if(opener)searchOpener=opener;
  if(!overlay)buildSearch();
  overlay.hidden=false;input.value='';runSearch('');input.focus();
}
function closeSearch(){
  if(overlay&&!overlay.hidden){overlay.hidden=true;if(searchOpener&&document.contains(searchOpener))searchOpener.focus();}
}
document.addEventListener('click',function(e){
  var t=e.target.closest&&e.target.closest('[data-dn-search]');
  if(t){e.preventDefault();openSearch(t);}
});
var qp=new URLSearchParams(location.search).get('q');
if(qp!==null&&location.pathname!=='/'){openSearch();if(input){input.value=qp;runSearch(qp);}}
})();

/* bh: no placeholder media ever */
(function(){function f(){document.querySelectorAll('img[src*="logo-placeholder"]').forEach(function(i){i.remove();});}f();document.addEventListener('DOMContentLoaded',f);})();
/* bj archive December render + search facts + broken media */
(function(){
 function esc(s){return String(s||'').replace(/[&<>"']/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c];});}
 function human(d){var m=/^(\d{4})-(\d{2})-(\d{2})/.exec(d||'');if(!m)return d||'';var mo=['January','February','March','April','May','June','July','August','September','October','November','December'][+m[2]-1];return (+m[3])+' '+mo+' '+m[1];}
 if(location.pathname.indexOf('/archive')===0){
  fetch('/api/content').then(function(r){return r.json();}).then(function(d){
   var grid=document.querySelector('#dn-today')&&document.querySelector('main .grid');
   var seenF={},todaySlug=d.todayFact&&d.todayFact.slug;var facts=(d.factsArchive||[]).filter(function(f){var k=(f.slug||f.title||'').toLowerCase();if(!k||seenF[k]||k===todaySlug)return false;seenF[k]=1;return true;}).sort(function(a,b){return String(b.date).localeCompare(String(a.date));});
   if(grid&&facts.length){
    grid.innerHTML=facts.map(function(f){
     var url=f.slug?'/articles/'+f.slug+'/':'/archive/';
     var cat={'earth-science':'Earth Science',physics:'Physics',astronomy:'Astronomy',biology:'Biology',technology:'Technology',history:'History',brain:'Brain'}[f.category]||String(f.category||'Science');
     return '<article class="card dn-fact" data-text="'+esc((human(f.date)+' '+cat+' '+f.title+' '+f.text).toLowerCase())+'"><div class="body"><p class="meta"><strong>'+esc(human(f.date))+'</strong> &middot; '+esc(cat)+'</p><h3>'+esc(f.title)+'</h3><p>'+esc(f.text)+'</p><p><a href="'+esc(url)+'">Read / watch &rarr;</a></p></div></article>';
    }).join('');
   }
   var today=document.querySelector('#dn-today');
   if(today&&d.todayFact){
    var f=d.todayFact,cat={'earth-science':'Earth Science',physics:'Physics',astronomy:'Astronomy',biology:'Biology',technology:'Technology',history:'History',brain:'Brain'}[f.category]||String(f.category||'Science');
    today.innerHTML='<article class="card"><div class="body"><span class="chip">'+esc(cat)+'</span><p class="meta"><strong>'+esc(human(f.date))+'</strong></p><h3>'+esc(f.title)+'</h3><p>'+esc(f.text)+'</p>'+(f.slug?'<p><a href="/articles/'+esc(f.slug)+'/">Read / watch &rarr;</a></p>':'')+'</div></article>';
   }
  }).catch(function(){});
 }
 function broken(){document.querySelectorAll('main img').forEach(function(i){if(!i.getAttribute('src')){i.remove();return;}i.addEventListener('error',function(){i.remove();},{once:true});});}
 broken();document.addEventListener('DOMContentLoaded',broken);
})();

/* bk Round52 guards */
(function(){function fix(){
 var sel=document.getElementById('dn-art-cat');
 if(sel&&!sel.querySelector('option[value="physics"]')){var o=document.createElement('option');o.value='physics';o.textContent='Physics';var b=sel.querySelector('option[value="biology"]');if(b&&b.nextSibling)sel.insertBefore(o,b.nextSibling);else sel.appendChild(o);}
 var soc=document.querySelector('#dnFoot .dn-foot-social');
 if(soc){var was=[].slice.call(soc.querySelectorAll('a[href*="whatsapp.com/channel"]'));was.slice(1).forEach(function(x){x.remove();});var wa=was[0];if(!wa){wa=document.createElement('a');wa.href='https://whatsapp.com/channel/0029Vb9chYf7DAWsoUQe2n0S';wa.setAttribute('aria-label','Denoriva on WhatsApp');wa.innerHTML='<img src="/assets/logos/whatsapp.svg" alt="" loading="eager" width="20" height="20"><span>WhatsApp</span>';var pc=soc.querySelector('a[href*="pca.st"]');if(pc)soc.insertBefore(wa,pc);else soc.appendChild(wa);}var pc2=soc.querySelector('a[href*="pca.st"]');if(pc2&&wa.nextElementSibling!==pc2)soc.insertBefore(wa,pc2);var wi=wa.querySelector('img');if(wi){wi.loading='eager';wi.width=20;wi.height=20;}}
}
fix();setInterval(fix,2000);})();

/* bl archive filter */
(function(){var inp=document.getElementById('dn-archive-search');if(!inp)return;inp.addEventListener('input',function(){var q=inp.value.trim().toLowerCase();document.querySelectorAll('.dn-fact').forEach(function(c){var t=(c.getAttribute('data-text')||c.textContent||'').toLowerCase();c.style.display=(!q||t.indexOf(q)>-1)?'':'none';});});})();

/* bm: theme persistence, crown eager, delegated filters, dedupe, empty sections */
(function(){
 function theme(){try{var t=localStorage.getItem('dn-theme');if(t==='light'||t==='dark')document.documentElement.dataset.theme=t;}catch(e){}}
 theme();document.addEventListener('DOMContentLoaded',theme);window.addEventListener('storage',theme);
 function crown(){document.querySelectorAll('#dnHead .dn-logo img,#dnFoot .dn-foot-logo img').forEach(function(i){i.width=42;i.height=42;i.loading='eager';try{i.fetchPriority='high';}catch(e){}});}
 crown();document.addEventListener('DOMContentLoaded',crown);
 document.addEventListener('input',function(e){
  if(e.target.id==='dn-archive-search'){var q=e.target.value.trim().toLowerCase();document.querySelectorAll('.dn-fact').forEach(function(c){var t=(c.getAttribute('data-text')||c.textContent||'').toLowerCase();c.style.display=(!q||q.split(/\s+/).every(function(w){return t.indexOf(w)>-1;}))?'':'none';});}
 });
 function dedupe(){if(location.pathname!=='/')return;var seen={};document.querySelectorAll('main .card,main .tile').forEach(function(c){var a=c.querySelector('a[href*="/articles/"],a[href*="/videos/"]');if(!a)return;var k=a.getAttribute('href');if(seen[k])if(c.style.display!=='none')c.style.display='none';else seen[k]=1;});}
 function empty(){document.querySelectorAll('main section').forEach(function(s){var links=s.querySelectorAll('a[href]').length;if(links>0){if(s.style.opacity!=='1')s.style.opacity='1';if(s.style.visibility!=='visible')s.style.visibility='visible';}});}
 function iso(){if(location.pathname.indexOf('/archive')!==0)return;var mo=['January','February','March','April','May','June','July','August','September','October','November','December'];document.querySelectorAll('main .meta,main time').forEach(function(el){el.textContent=el.textContent.replace(/(\d{4})-(\d{2})-(\d{2})/g,function(m,y,mm,d){return (+d)+' '+mo[+mm-1]+' '+y;});});}
 function run(){dedupe();empty();iso();}
 run();document.addEventListener('DOMContentLoaded',run);setTimeout(run,1200);
})();

/* bn PC first-load singleton final */
(function(){
 function once(sel){document.querySelectorAll(sel).forEach(function(e,i){if(i>0)e.remove();});}
 function run(){
  once('#dnHead');once('#dnFoot');once('#dnMenu');once('.dn-search1');once('.dn-scrim1');
  document.querySelectorAll('.orb').forEach(function(e){e.remove();});
  try{var t=localStorage.getItem('dn-theme');if(t==='light'||t==='dark')document.documentElement.dataset.theme=t;}catch(e){}
  document.querySelectorAll('#dnHead .dn-logo img,#dnFoot .dn-foot-logo img').forEach(function(i){i.width=42;i.height=42;i.loading='eager';try{i.fetchPriority='high';}catch(e){}});
  if(location.pathname==='/'){var seen={};document.querySelectorAll('main .card,main .tile').forEach(function(c){var a=c.querySelector('a[href*="/articles/"],a[href*="/videos/"]');if(!a)return;var k=(a.getAttribute('href')||'').replace(/\/$/,'');if(seen[k])if(c.style.display!=='none')c.style.display='none';else{seen[k]=1;if(c.style.display==='none')if(c.style.display!=='')c.style.display='';}});}
 }
 run();document.addEventListener('DOMContentLoaded',run);setTimeout(run,800);setInterval(run,2500);
})();

/* bo old crown gone, theme sync, media */
(function(){function run(){document.querySelectorAll('img[src*="logo-crown.webp"],img[src*="logo-placeholder"]').forEach(function(i){i.src='/assets/logo-denoriva-crown-white.webp';});try{var t=localStorage.getItem('dn-theme');if((t==='light'||t==='dark')&&document.documentElement.dataset.theme!==t)document.documentElement.dataset.theme=t;}catch(e){}}run();document.addEventListener('DOMContentLoaded',run);})();

/* bp PC articles/archive/search/theme/media */
(function(){function run(){
 document.querySelectorAll('#dnMenu a').forEach(function(a){if(a.getAttribute('href')===location.pathname)a.setAttribute('aria-current','page');else a.removeAttribute('aria-current');});
 document.querySelectorAll('main h1,main h2,main h3').forEach(function(h){h.style.wordBreak='normal';h.style.overflowWrap='break-word';});
 document.querySelectorAll('main img').forEach(function(i){if(!i.getAttribute('src'))return;i.style.maxWidth='100%';});
}run();document.addEventListener('DOMContentLoaded',run);setTimeout(run,1000);})();

/* R53 */
(function(){function r53(){try{
if(location.pathname==='/'){var seen={};document.querySelectorAll('main .card,main article').forEach(function(c){var a=c.querySelector('a[href*="/articles/"],a[href*="/videos/"]');if(!a)return;var k=a.getAttribute('href');if(seen[k])if(c.style.display!=='none')c.style.display='none';else{seen[k]=1;if(c.style.display==='none')if(c.style.display!=='')c.style.display='';}});}
}catch(e){}}r53();addEventListener('load',r53);setInterval(r53,2000);})();

/* br old orb/crown logos -> one crown mark */
(function(){function run(){document.querySelectorAll('img[src*="logo-crown.webp"],img[src*="logo-placeholder"],img[src*="logo-dark.png"],img[src*="logo-icon.png"],img[src*="logo-main.png"]').forEach(function(i){i.src='/assets/logo-denoriva-crown-white.webp';});}run();document.addEventListener('DOMContentLoaded',run);setTimeout(run,600);setInterval(run,2500);})();
/* LOGO LOCK (Uzair 31 Dec 2026): crown DENORIVA only - BLACK day/light, WHITE night/dark. Never another Denoriva logo. */
(function(){var OLD=/logo-(crown|original|placeholder|dark|light|icon|main|footer|horizontal|secondary|transparent)/;
function day(){var t=document.documentElement.dataset.theme;return t==='light'||t==='day';}
function run(){var FULL=day()?'/assets/logo-denoriva-black.webp':'/assets/logo-denoriva-white.webp',CROWN=day()?'/assets/logo-denoriva-crown-black.webp':'/assets/logo-denoriva-crown-white.webp';
document.querySelectorAll('img').forEach(function(i){if(i.classList.contains('dn-logo-day')||i.classList.contains('dn-logo-night'))return;var src=i.getAttribute('src')||'';
if(src.indexOf('logo-denoriva-white.webp')>-1||src.indexOf('logo-denoriva-black.webp')>-1){if(src!==FULL)i.src=FULL;}
else if(src.indexOf('logo-denoriva-crown-white.webp')>-1||src.indexOf('logo-denoriva-crown-black.webp')>-1){if(src!==CROWN)i.src=CROWN;}
else if(OLD.test(src))i.src=CROWN;});
document.querySelectorAll('link[rel~="icon"],link[rel="apple-touch-icon"]').forEach(function(l){if(l.getAttribute('href')!==CROWN)l.href=CROWN;});}
run();document.addEventListener('DOMContentLoaded',run);
try{new MutationObserver(run).observe(document.documentElement,{attributes:true,attributeFilter:['data-theme']});}catch(e){}
setInterval(run,3000);})();

/* bz breadcrumb Home pill duplicate removed (Uzair 31 Dec): menu is the one navigation.
   Visible breadcrumb navs deleted at source; guard stops any returning. Schema kept. */
(function(){function f(){document.querySelectorAll('nav.crumb,nav.crumbs').forEach(function(n){n.remove();});}f();document.addEventListener('DOMContentLoaded',f);setInterval(f,2500);})();

/* cc menu smooth scroll + one active (Uzair 31 Dec): body lock while drawer open, exactly one aria-current */
(function(){function run(){var m=document.getElementById('dnMenu');if(!m)return;var open=m.classList.contains('open')&&window.innerWidth<960;document.documentElement.classList.toggle('dn-menu-open',open);if(document.body)document.body.classList.toggle('dn-menu-open',open);[document.documentElement,document.body].forEach(function(e){if(e)e.style.setProperty('overflow-y',open?'hidden':'visible','important');});var done=false;m.querySelectorAll('a').forEach(function(a){if(!done&&a.getAttribute('href')===location.pathname){a.setAttribute('aria-current','page');done=true;}else a.removeAttribute('aria-current');});}
run();document.addEventListener('click',function(){setTimeout(run,30);},true);window.addEventListener('resize',run);setInterval(run,800);var mm=document.getElementById('dnMenu');if(mm&&window.MutationObserver)new MutationObserver(run).observe(mm,{attributes:true,attributeFilter:['class']});})();


/* cg Videos: ONE small Show more below each even grid (Uzair 31 Dec). Never a grid item, never giant, never two. */
(function(){if(location.pathname.indexOf('/videos')!==0)return;
function setup(id){var g=document.getElementById(id);if(!g)return;var cards=[].slice.call(g.querySelectorAll(':scope > .card'));if(!cards.length)return;
var cap=innerWidth<=480?6:8; if(!g.dataset.dnVidShown)g.dataset.dnVidShown=String(cap);
var shown=Math.min(parseInt(g.dataset.dnVidShown,10)||cap,cards.length);
cards.forEach(function(c,i){c.classList.toggle('dn-hidden',i>=shown);});
var btn=g.nextElementSibling;
if(!btn||!btn.classList.contains('dn-vid-one-more')){document.querySelectorAll('.dn-vid-more,.dn-vid11-more').forEach(function(x){x.remove();});
btn=document.createElement('button');btn.type='button';btn.className='btn dn-showmore dn-vid-one-more';btn.textContent='Show more';
g.parentNode.insertBefore(btn,g.nextSibling);
btn.addEventListener('click',function(){g.dataset.dnVidShown=String((parseInt(g.dataset.dnVidShown,10)||cap)+cap);setup(id);});}
btn.style.display=shown>=cards.length?'none':'flex';}
function run(){document.querySelectorAll('.dn-vid-more,.dn-vid11-more').forEach(function(x){x.remove();});setup('dn-shorts');setup('dn-long');}
run();document.addEventListener('DOMContentLoaded',run);window.addEventListener('load',run);[500,1500,3000].forEach(function(t){setTimeout(run,t)});})();


/* ch video thumbs (Uzair 31 Dec): never overwrite real custom thumbnail with YouTube placeholder. Newest videos return 120x90 grey dots from i.ytimg.com; stored /api/img thumbs are real (1080x1920 Shorts, 1280x720 long). */
(function(){if(location.pathname.indexOf('/videos')!==0)return;function fix(){document.querySelectorAll('main .card img').forEach(function(img){var real=img.getAttribute('data-dn-thumb')||'';var cur=img.getAttribute('src')||'';if(real&&cur!==real){if(img.style.display!=='')img.style.display='';img.src=real;return;}if(/i\.ytimg\.com/.test(cur)&&img.complete&&img.naturalWidth<=120&&img.naturalHeight<=90)if(img.style.display!=='none')img.style.display='none';});}fix();document.addEventListener('DOMContentLoaded',fix);window.addEventListener('load',fix);[400,1200,2500,4500].forEach(function(t){setTimeout(fix,t)});})();

/* DN SITE MANAGER footer text (design locked, text only) */
/* Footer copyright range automatic (Uzair 1 Jan 2027): always
   2026-current year, including admin text; {year} means current year. */
function dnAutoYear(t){var y=new Date().getFullYear(),r=y>2026?'2026–'+y:'2026';return String(t||'').replace(/©\s*(?:\d{4}|\{year\})(?:\s*[–—-]\s*(?:\d{4}|\{year\}))?/gi,'© '+r).replace(/\{year\}/gi,String(y));}
(function(){var c=document.querySelector('.dn-copy');if(c)c.textContent=dnAutoYear(c.textContent);})();
(function(){fetch('/api/site-manager').then(function(r){return r.json()}).then(function(d){var f=d.footer||{};var q=function(sel){return document.querySelector(sel)};
if(f.tagline&&q('.dn-foot-tag'))q('.dn-foot-tag').textContent=f.tagline;
var heads=document.querySelectorAll('.dn-foot-head');if(heads[0]&&f.exploreHeading)heads[0].textContent=f.exploreHeading;if(heads[1]&&f.platformsHeading)heads[1].textContent=f.platformsHeading;
var aud=d.audience||(d.faqAboutContact||{}).audience;if(aud)document.querySelectorAll('[data-audience]').forEach(function(e){e.textContent=aud});
if(f.copyright&&q('.dn-copy'))q('.dn-copy').textContent=dnAutoYear(f.copyright);}).catch(function(){});})();
/* Admin fields: hero/headings/buttons + page title/meta (text only, design locked) */
(function(){fetch('/api/site-manager').then(function(r){return r.json()}).then(function(d){var hb=d.homepage||{};document.querySelectorAll('[data-sm]').forEach(function(e){var v=hb[e.getAttribute('data-sm')];if(v)e.textContent=v;});
var path=location.pathname;if(path.length>1&&!path.endsWith('/'))path+='/';(d.seoPages||[]).forEach(function(r){if(!r||!r.path)return;var rp=r.path;if(rp.length>1&&!rp.endsWith('/'))rp+='/';if(rp!==path)return;if(r.title)document.title=r.title;if(r.description){['description','og:description','twitter:description'].forEach(function(n){var m=document.querySelector('meta[name="'+n+'"],meta[property="'+n+'"]');if(m)m.setAttribute('content',r.description);});}});}).catch(function(){});})();

/* Admin controls: announcement, visibility, search placeholder (text only, design locked) */
(function(){try{fetch('/api/site-manager').then(function(r){return r.json()}).then(function(j){
var a=j.announcements||{}; if(a.visible&&a.text&&!document.getElementById('dnAnnounce')){var d=document.createElement('div');d.id='dnAnnounce';d.className='dn-card';d.style.cssText='margin:12px auto;max-width:1100px;padding:12px 16px;text-align:center;font-weight:700';if(a.url){var l=document.createElement('a');l.href=a.url;l.textContent=a.text;d.appendChild(l);}else d.textContent=a.text;var m=document.querySelector('main');if(m)m.insertBefore(d,m.firstChild);}
var hidden=(j.visibilityOrder&&j.visibilityOrder.hiddenSections)||[];hidden.forEach(function(id){var el=document.getElementById(id)||document.querySelector('[data-section="'+id+'"]');if(el)if(el.style.display!=='none')el.style.display='none';});
var ph=j.searchSettings&&j.searchSettings.placeholder;if(ph)document.querySelectorAll('input[type="search"],.dn-search-input').forEach(function(i){i.placeholder=ph;});
}).catch(function(){});}catch(e){}})();
