/* DENORIVA share buttons: native share, copy link, WhatsApp, X, Facebook, Telegram, Email. */
(function () {
  try {
    if (document.querySelector('.dn-share')) return;
    var canon = document.querySelector('link[rel="canonical"]');
    var url = (canon && canon.href) || location.href.split('#')[0];
    var title = (document.title || 'DENORIVA').replace(/\s*[|—-]\s*Denoriva.*$/i, '').trim() || 'DENORIVA';
    var text = title + ' — DENORIVA';
    var enc = encodeURIComponent;
    var style = document.createElement('style');
    style.textContent =
      '.dn-share{max-width:760px;margin:26px auto;padding:0 16px;box-sizing:border-box;width:100%;font:16px/1.6 Inter,system-ui,sans-serif}' +
      '.dn-share h2{font-family:\'Bricolage Grotesque\',Inter,sans-serif;font-size:1.6rem;font-weight:700;letter-spacing:-.02em;margin:34px 0 14px}' +
      '.dn-share .row{display:grid;grid-template-columns:repeat(2,1fr);gap:10px}' +
      '@media(min-width:700px){.dn-share .row{grid-template-columns:repeat(4,1fr)}}' +
      '.dn-share a,.dn-share button{display:flex;align-items:center;justify-content:center;gap:8px;width:100%;height:48px;min-height:48px;padding:8px 14px;box-sizing:border-box;white-space:nowrap;border-radius:999px;border:1px solid rgba(120,170,255,.22);background:rgba(15,23,52,.62);backdrop-filter:blur(8px) saturate(1.3);-webkit-backdrop-filter:blur(8px) saturate(1.3);color:inherit;text-decoration:none;font:600 .9rem Inter,system-ui,sans-serif;cursor:pointer}' +
      'html[data-theme="light"] .dn-share a,html[data-theme="light"] .dn-share button{background:rgba(255,255,255,.72);border-color:#E2E8F0}' +
      '.dn-share a:hover,.dn-share button:hover{border-color:rgba(34,211,238,.7)}' +
      '.dn-share svg{width:18px;height:18px;flex:none;fill:currentColor}' +
      '.dn-share .msg{font-size:.8rem;opacity:.8}';
    document.head.appendChild(style);

    var ICONS = {
      share: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M18 16.1c-.8 0-1.5.3-2 .8L8.9 12.7a3.3 3.3 0 0 0 0-1.4l7-4.1a3 3 0 1 0-.9-1.7l-7 4.1a3 3 0 1 0 0 4.8l7.1 4.2a2.9 2.9 0 1 0 2.9-2.5z"/></svg>',
      copy: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M16 1H4a2 2 0 0 0-2 2v14h2V3h12V1zm3 4H8a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h11a2 2 0 0 0 2-2V7a2 2 0 0 0-2-2zm0 16H8V7h11v14z"/></svg>',
      whatsapp: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2zm5.2 14.2c-.2.6-1.3 1.2-1.8 1.2-.5.1-1 .2-3.4-.7-2.9-1.2-4.7-4.1-4.9-4.3-.1-.2-1.1-1.5-1.1-2.9s.7-2 1-2.3c.2-.3.5-.3.7-.3h.5c.2 0 .4 0 .6.5l.9 2.1c.1.2.1.4 0 .6l-.4.6-.4.5c-.1.1-.3.3-.1.6.2.3.8 1.4 1.8 2.2 1.2 1.1 2.3 1.5 2.6 1.6.3.1.5.1.7-.1l1-1.2c.2-.3.4-.2.7-.1l2.1 1c.3.2.5.3.6.4 0 .1 0 .7-.2 1.3z"/></svg>',
      x: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M18.9 2H22l-6.8 7.8L23.3 22h-6.3l-4.9-6.4L6.5 22H3.4l7.3-8.3L1 2h6.5l4.4 5.9L18.9 2zm-1.1 18h1.7L7.6 3.9H5.7L17.8 20z"/></svg>',
      facebook: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M22 12a10 10 0 1 0-11.6 9.9v-7H7.9V12h2.5V9.8c0-2.5 1.5-3.9 3.8-3.9 1.1 0 2.2.2 2.2.2v2.5h-1.3c-1.2 0-1.6.8-1.6 1.6V12h2.8l-.4 2.9h-2.4v7A10 10 0 0 0 22 12z"/></svg>',
      telegram: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M21.9 4.6 19 19.3c-.2 1-.8 1.2-1.6.8l-4.5-3.3-2.2 2.1c-.2.2-.4.4-.9.4l.3-4.6 8.4-7.6c.4-.3-.1-.5-.6-.2L7.6 13.5 3.1 12.1c-1-.3-1-1 .2-1.4l17.6-6.8c.8-.3 1.5.2 1 1.7z"/></svg>',
      email: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M2 5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5zm10 7.3L3.2 6h17.6L12 12.3z"/></svg>'
    };
    var box = document.createElement('section');
    box.className = 'dn-share';
    box.setAttribute('aria-label', 'Share this page');
    var links = [
      ['WhatsApp', 'https://wa.me/?text=' + enc(text + ' ' + url)],
      ['X', 'https://twitter.com/intent/tweet?text=' + enc(text) + '&url=' + enc(url)],
      ['Facebook', 'https://www.facebook.com/sharer/sharer.php?u=' + enc(url)],
      ['Telegram', 'https://t.me/share/url?url=' + enc(url) + '&text=' + enc(text)],
      ['Email', 'mailto:?subject=' + enc(text) + '&body=' + enc(text + '\n' + url)]
    ];
    var html = '<h2>Share this page</h2><div class="row">';
    if (navigator.share) html += '<button type="button" data-dn-native>' + ICONS.share + 'Share</button>';
    html += '<button type="button" data-dn-copy>' + ICONS.copy + 'Copy link</button>';
    links.forEach(function (l) {
      var ext = l[0] === 'Email' ? '' : ' target="_blank" rel="noopener"';
      html += '<a href="' + l[1] + '"' + ext + ' data-dn-method="' + l[0].toLowerCase() + '">' + (ICONS[l[0].toLowerCase()] || '') + l[0] + '</a>';
    });
    html += '<span class="msg" role="status"></span></div>';
    box.innerHTML = html;
    var old = document.querySelector('.share');
    if (old && old.parentNode) { old.parentNode.replaceChild(box, old); }
    else {
      var footer = document.querySelector('footer');
      if (footer && footer.parentNode) footer.parentNode.insertBefore(box, footer);
      else document.body.appendChild(box);
    }
    function track(method) {
      if (typeof gtag === 'function') gtag('event', 'share', { method: method, content_type: 'page', item_id: location.pathname });
    }
    var msg = box.querySelector('.msg');
    var nativeBtn = box.querySelector('[data-dn-native]');
    if (nativeBtn) nativeBtn.addEventListener('click', function () {
      navigator.share({ title: text, text: text, url: url }).then(function () { track('native'); }).catch(function () {});
    });
    var copyBtn = box.querySelector('[data-dn-copy]');
    copyBtn.addEventListener('click', function () {
      function done() { msg.textContent = 'Link copied'; track('copy_link'); setTimeout(function () { msg.textContent = ''; }, 2500); }
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(url).then(done, function () { msg.textContent = url; });
      } else {
        var t = document.createElement('textarea'); t.value = url; document.body.appendChild(t);
        t.select(); try { document.execCommand('copy'); done(); } catch (e) { msg.textContent = url; }
        document.body.removeChild(t);
      }
    });
    box.querySelectorAll('a[data-dn-method]').forEach(function (a) {
      a.addEventListener('click', function () { track(a.getAttribute('data-dn-method')); });
    });
  } catch (e) {}
})();
