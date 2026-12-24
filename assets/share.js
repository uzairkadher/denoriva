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
      '.dn-share{max-width:760px;margin:26px auto;padding:16px 18px;box-sizing:border-box;width:calc(100% - 32px);font:15px/1.5 system-ui,sans-serif}' +
      '.dn-share h2{font-size:1rem;margin:0 0 10px}' +
      '.dn-share .row{display:grid;grid-template-columns:repeat(auto-fit,minmax(104px,1fr));gap:10px}' +
      '.dn-share a,.dn-share button{display:inline-flex;align-items:center;justify-content:center;text-align:center;min-height:44px;padding:9px 10px;white-space:nowrap;border-radius:999px;border:1px solid rgba(128,128,128,.5);background:transparent;color:inherit;text-decoration:none;font:600 14px system-ui,sans-serif;cursor:pointer}' +
      '.dn-share a:hover,.dn-share button:hover{border-color:#22D3EE}' +
      '.dn-share .msg{font-size:13px;opacity:.8;margin-left:4px}';
    document.head.appendChild(style);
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
    if (navigator.share) html += '<button type="button" data-dn-native>Share…</button>';
    html += '<button type="button" data-dn-copy>Copy link</button>';
    links.forEach(function (l) {
      var ext = l[0] === 'Email' ? '' : ' target="_blank" rel="noopener"';
      html += '<a href="' + l[1] + '"' + ext + ' data-dn-method="' + l[0].toLowerCase() + '">' + l[0] + '</a>';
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
