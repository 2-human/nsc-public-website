// Cookie choice for nsc.agency and solutions.nsc.agency (both load this one file).
//
// The inline block in each page's <head> denies everything before Google Tag Manager
// loads, so if this file fails to load, no statistics or advertising cookies are set. This file shows the banner,
// stores the choice for both sites, and tells Tag Manager about it.
//
// Tag Manager: the Google Ads tag reads the choice by itself. After a decline it sets no cookies
// but still sends cookieless signals, which the privacy policy says. Google Analytics and
// HubSpot must not run at all without permission: give those tags "additional consent"
// (analytics_storage), firing "once per event" (with "once per page" the attempt blocked before the answer
// counts, and the tag does not run after it), and two triggers: All Pages, and the custom
// event "nsc_consent", which fires when somebody allows cookies on the page they are on.
(function () {
  var DAYS = 180, NAME = 'nsc_consent';
  var ON_NSC = /(^|\.)nsc\.agency$/.test(location.hostname);
  var POLICY = (ON_NSC ? 'https://nsc.agency' : '.') + '/cookie-policy.html';
  var root = null, opener = null;

  function read() {
    var m = document.cookie.match(/(?:^|; )nsc_consent=s([01])a([01])/);
    return m ? { stats: m[1] === '1', ads: m[2] === '1' } : null;
  }
  function domain(d) { return d ? '; domain=' + d : ''; }
  function write(c) {
    document.cookie = NAME + '=s' + (+c.stats) + 'a' + (+c.ads) + '; path=/; max-age=' + DAYS * 86400 +
      '; SameSite=Lax' + domain(ON_NSC && '.nsc.agency') + (location.protocol === 'https:' ? '; Secure' : '');
  }
  function clear(test) {
    document.cookie.split('; ').forEach(function (p) {
      var n = p.split('=')[0];
      if (!test.test(n)) return;
      ['', location.hostname, '.' + location.hostname, '.nsc.agency'].forEach(function (d) {
        document.cookie = n + '=; path=/; max-age=0' + domain(d);
      });
    });
  }

  function save(c) {
    var before = read() || { stats: false, ads: false };
    write(c);
    var s = c.stats ? 'granted' : 'denied', a = c.ads ? 'granted' : 'denied';
    window.gtag('consent', 'update', { analytics_storage: s, ad_storage: a, ad_user_data: a, ad_personalization: a });
    close();
    // Also on a first "no": earlier visits, before the banner existed, may have left cookies.
    if (!c.stats) clear(/^(__hs|hubspotutk$|_ga|nsc_lead$)/);
    if (!c.ads) clear(/^_gcl_/);
    if ((before.stats && !c.stats) || (before.ads && !c.ads)) {
      // A script that already runs cannot be unloaded, so start clean.
      location.reload();
      return;
    }
    // Only on a new yes to statistics: the page view must not be counted twice.
    if (c.stats && !before.stats) window.dataLayer.push({ event: 'nsc_consent' });
  }

  var CSS = ':host{all:initial}*{box-sizing:border-box;margin:0}' +
    '.box{position:fixed;left:16px;bottom:16px;z-index:2147483000;width:min(440px,calc(100vw - 32px));max-height:calc(100vh - 32px);overflow:auto;' +
    'background:#F4F1EA;color:#0B0B0C;border:1px solid #0B0B0C;padding:22px;font:400 15px/1.5 "DM Sans",system-ui,sans-serif}' +
    'h2{font:400 24px/1.15 "DM Serif Display",Georgia,serif;margin-bottom:8px;outline:none}a{color:inherit;text-underline-offset:3px}' +
    '.row{display:flex;flex-wrap:wrap;gap:8px;margin-top:16px}' +
    'button{flex:1 1 84px;min-height:44px;padding:0 6px;font:500 14px/1 "DM Sans",system-ui,sans-serif;color:#0B0B0C;background:transparent;border:1px solid #0B0B0C;border-radius:0;cursor:pointer}' +
    'button:hover{background:#0B0B0C;color:#F4F1EA}:focus-visible{outline:2px solid #0369a1;outline-offset:2px}' +
    'fieldset{border:0;padding:0;margin-top:14px}label{display:flex;gap:12px;padding:10px 0;border-top:1px solid rgba(0,0,0,.12);cursor:pointer}' +
    'input{flex:none;width:20px;height:20px;margin-top:2px;accent-color:#0B0B0C}b{font-weight:500;display:block}[hidden]{display:none}';

  function open(choosing) {
    close();
    var now = read() || { stats: false, ads: false };
    root = document.createElement('div');
    root.id = 'nsc-consent';
    var sh = root.attachShadow({ mode: 'open' });
    sh.innerHTML = '<style>' + CSS + '</style><section class="box" role="dialog" aria-labelledby="t" aria-describedby="d">' +
      '<h2 id="t" tabindex="-1">Cookies on this site</h2>' +
      '<p id="d">With your permission, I use cookies to see which pages people visit and which ads bring them here. The site works the same if you decline. <a href="' + POLICY + '">Cookie policy</a></p>' +
      '<fieldset' + (choosing ? '' : ' hidden') + ' aria-label="Choose cookies">' +
      '<label><input type="checkbox" id="s"' + (now.stats ? ' checked' : '') + '><span><b>Statistics</b>Google Analytics and HubSpot count visits. HubSpot can connect yours to a message or booking you send me.</span></label>' +
      '<label><input type="checkbox" id="a"' + (now.ads ? ' checked' : '') + '><span><b>Advertising</b>Google Ads measures which ads lead to a message or a call, and may use your visit to choose ads for you.</span></label></fieldset>' +
      '<div class="row"><button id="no">Decline</button><button id="pick">' + (choosing ? 'Save choice' : 'Choose') + '</button><button id="yes">Accept</button></div></section>';
    document.body.appendChild(root);
    var $ = function (i) { return sh.getElementById(i); };
    $('no').onclick = function () { save({ stats: false, ads: false }); };
    $('yes').onclick = function () { save({ stats: true, ads: true }); };
    $('pick').onclick = function () {
      var f = sh.querySelector('fieldset');
      if (f.hidden) { f.hidden = false; $('pick').textContent = 'Save choice'; $('s').focus(); return; }
      save({ stats: $('s').checked, ads: $('a').checked });
    };
    if (choosing) {
      $('t').focus();
      sh.addEventListener('keydown', function (e) { if (e.key === 'Escape') close(); });
    }
  }
  function close() {
    if (root) root.remove();
    root = null;
    if (opener) { opener.focus(); opener = null; }
  }

  document.addEventListener('click', function (e) {
    var t = e.target.closest && e.target.closest('[data-cookie-settings]');
    if (!t) return;
    e.preventDefault();
    open(true);
    opener = t;
  });
  function start() { if (!read()) open(false); }
  if (document.body) start(); else document.addEventListener('DOMContentLoaded', start);
})();
