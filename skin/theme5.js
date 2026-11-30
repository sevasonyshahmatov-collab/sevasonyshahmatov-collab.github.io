/* v5: persistent theme selection without theme query strings. */
(function () {
  'use strict';
  if (window.__jv5ThemeUrls) return;
  window.__jv5ThemeUrls = true;

  function stripV5Theme(u) {
    var keep = u.searchParams.getAll('theme').filter(function (v) { return v !== 'bw' && v !== 'alt'; });
    if (keep.length === u.searchParams.getAll('theme').length) return false;
    u.searchParams.delete('theme');
    keep.forEach(function (v) { u.searchParams.append('theme', v); });
    return true;
  }
  function cleanCurrent() {
    var u = new URL(location.href);
    stripV5Theme(u);
    u.pathname = u.pathname.replace(/\/index\.html$/, '/');
    return u.pathname + u.search + u.hash;
  }
  function normalize(a) {
    if (!a || !a.getAttribute) return;
    var raw = a.getAttribute('href');
    if (!raw || raw.charAt(0) === '#' || /^(mailto:|tel:|javascript:)/i.test(raw)) return;
    try {
      var u = new URL(raw, location.href);
      if (u.origin !== location.origin) return;
      if (/\/index\.html$/.test(u.pathname)) {
        u.pathname = u.pathname.replace(/index\.html$/, '');
        a.setAttribute('href', u.pathname + u.search + u.hash);
      }
      if (!u.searchParams.has('theme')) return;
      var theme = u.searchParams.get('theme');
      if (theme !== 'bw' && theme !== 'alt') return;
      var keys = Array.from(u.searchParams.keys());
      var themeControl = (raw.charAt(0) === '?' || a.hasAttribute('data-v5-theme')) &&
        (theme === 'bw' || theme === 'alt') && keys.every(function (k) { return k === 'theme' || k === 'hero'; });
      if (themeControl) {
        a.dataset.v5Theme = theme;
        var hero = u.searchParams.get('hero');
        if (hero && /^[abc]$/.test(hero)) a.dataset.v5Hero = hero;
        a.setAttribute('href', cleanCurrent());
      } else {
        stripV5Theme(u);
        a.setAttribute('href', u.pathname + u.search + u.hash);
      }
    } catch (e) {}
  }
  function normalizeAll(root) {
    if (root && root.matches && root.matches('a[href]')) normalize(root);
    if (root && root.querySelectorAll) root.querySelectorAll('a[href]').forEach(normalize);
  }

  // The head bootstrap has already stored ?theme=bw|alt in sessionStorage.
  try {
    var current = cleanCurrent();
    if (current !== location.pathname + location.search + location.hash)
      history.replaceState(history.state, '', current);
  } catch (e) {}

  document.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('a[data-v5-theme]');
    if (!a) return;
    e.preventDefault(); e.stopImmediatePropagation();
    var theme = a.dataset.v5Theme;
    try {
      sessionStorage.setItem('v5t', theme);
      if (a.dataset.v5Hero) localStorage.setItem('jv5hero', a.dataset.v5Hero);
    } catch (err) {}
    try {
      var u = new URL(location.href);
      stripV5Theme(u); u.searchParams.delete('hero');
      history.replaceState(history.state, '', u.pathname + u.search + u.hash);
    } catch (err) {}
    location.reload();
  }, true);

  normalizeAll(document);
  if (window.MutationObserver) {
    new MutationObserver(function (records) {
      records.forEach(function (r) {
        if (r.type === 'attributes') normalize(r.target);
        else r.addedNodes.forEach(function (n) { if (n.nodeType === 1) normalizeAll(n); });
      });
    }).observe(document.documentElement, { subtree: true, childList: true, attributes: true, attributeFilter: ['href'] });
  }
})();
