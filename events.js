// Website events for nsc.agency and services.nsc.agency (both load this one file).
//
// It only announces events to Tag Manager's data layer. Whether Google Analytics receives them
// is decided by the cookie choice (consent.js) and by the tags in Tag Manager.
// Names, allowed values and the labels used in the pages: content/web/TRACKING.md. Add a new
// value there before using it. Never put personal data in an event: no names, addresses, phone
// numbers or message text.
//
// Pages describe their parts with labels, and this file turns them into events:
//   data-track-zone="body"  data-track-section="testimonials"  data-track-component="carousel:client_quotes"
//   data-track-element="link:read_more"  data-track-position="3"  data-track-action="toggle" (open or close)
// A part whose result is only known to its own code calls nscTrack('change', element, { ... }).
(function () {
  // What each address is: the kind of page, and the offer it is about.
  var PAGES = [
    [/^\/(index(\.html)?)?$/, 'home', 'general'],
    [/^\/quick-start(\.html)?$/, 'offer', 'quick_fix'],
    [/^\/way-of-work(\.html)?$/, 'framework', 'way_of_work'],
    [/^\/communications-compass(\.html)?$/, 'framework', 'compass'],
    [/^\/book-a-call(\.html)?$/, 'booking', ''],            // the link that led here says which offer
    [/^\/(privacy-policy|cookie-policy|terms-of-use)(\.html)?$/, 'legal', 'general'],
    [/^\/hubspot(\/|\/index\.html)?$/, 'offer', 'general'],
    [/^\/hubspot\/debt-defense(\/|$)/, 'proposal', 'hubspot_debt_defense']
  ];
  var BOOKING = /\/book-a-call(\.html)?$/;
  // Every event carries all of these. Tag Manager remembers the last value of each one, so a detail
  // that does not apply must be cleared, or it would be reported again with the next event.
  var DETAILS = ['page_type', 'page_zone', 'section_name', 'component_type', 'component_name', 'parent_component',
    'element_type', 'element_name', 'element_position', 'element_value', 'interaction_method', 'offer_name', 'lead_method'];
  var ACTIONS = ['view', 'click', 'open', 'close', 'change', 'start', 'progress', 'complete', 'submit', 'error'];

  function clean(s) { return String(s).toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_+|_+$/g, '').slice(0, 100) || undefined; }
  var page = PAGES.find(function (p) { return p[0].test(location.pathname); }) || [0, undefined, 'general'];
  var offer = page[2];
  if (!offer) {
    var asked = new URLSearchParams(location.search).get('offer');
    offer = PAGES.some(function (p) { return p[2] && p[2] === asked; }) ? asked : 'general';
  }
  window.nscOffer = offer;   // hubspot-contact.js puts it on the contact

  function send(name, details) {
    var event = { event: name };
    DETAILS.forEach(function (d) { event[d] = undefined; });
    Object.assign(event, { page_type: page[1], offer_name: offer }, details);
    window.dataLayer = window.dataLayer || [];
    window.dataLayer.push(event);
  }

  // Where a part sits: its zone, section, component, and the component around that one.
  function split(label) { var i = label.indexOf(':'); return [clean(label.slice(0, i)), clean(label.slice(i + 1))]; }
  function where(el) {
    var d = {};
    var zone = el.closest('[data-track-zone]'), section = el.closest('[data-track-section], section[id]');
    d.page_zone = zone ? zone.getAttribute('data-track-zone') :
      el.closest('dialog, [role="dialog"]') ? 'overlay' :
      el.closest('.hero, .intro') ? 'hero' :
      el.closest('footer, .hub-foot') ? 'footer' :
      el.closest('.site-nav, .app-bar') ? 'header' :
      el.closest('aside, .app-nav') ? 'aside' : 'body';
    if (d.page_zone === 'hero') d.section_name = 'hero';
    else if (section) d.section_name = clean(section.getAttribute('data-track-section') || section.id);
    else if (last && d.page_zone === 'body') d.section_name = last;
    var part = el.closest('[data-track-component]');
    if (part) {
      var c = split(part.getAttribute('data-track-component')), outer = part.parentElement && part.parentElement.closest('[data-track-component]');
      d.component_type = c[0]; d.component_name = c[1];
      if (outer) d.parent_component = split(outer.getAttribute('data-track-component')).join(':');
    }
    var item = el.closest('[data-track-element]');
    if (item) {
      var n = split(item.getAttribute('data-track-element'));
      d.element_type = n[0]; d.element_name = n[1];
      if (item.hasAttribute('data-track-position')) d.element_position = Number(item.getAttribute('data-track-position'));
    }
    return d;
  }
  // A click made with the keyboard reports no pointer clicks.
  function method(e) { return !e ? undefined : /^key/.test(e.type) || (e.type === 'click' && e.detail === 0) ? 'keyboard' : 'click'; }
  function track(action, el, details) {
    if (ACTIONS.indexOf(action) < 0) return;
    send('ui_' + action, Object.assign(where(el), { interaction_method: method(window.event) }, details));
  }
  window.nscTrack = track;

  // Somebody becomes a lead once. The cookie that remembers it is a statistics cookie, so it is
  // set only with that permission, and consent.js deletes it when the permission is withdrawn.
  function lead(el, how) {
    if (/(^|; )nsc_lead=1/.test(document.cookie)) return;
    send('generate_lead', Object.assign(where(el), { lead_method: how }));
    if (!/(^|; )nsc_consent=s1/.test(document.cookie)) return;
    document.cookie = 'nsc_lead=1; path=/; max-age=15552000; SameSite=Lax' +
      (/(^|\.)nsc\.agency$/.test(location.hostname) ? '; domain=.nsc.agency' : '') + (location.protocol === 'https:' ? '; Secure' : '');
  }
  // A message was saved (contact-form.js announces it only after the write succeeds) ...
  document.addEventListener('contact-form-submitted', function (e) {
    lead(e.target.closest ? e.target : document.body, 'contact_form');
  });
  // ... or HubSpot confirmed a booking. Its message also carries the visitor's details: they are not read.
  var booked = false;
  window.addEventListener('message', function (e) {
    if (booked || !/^https:\/\/meetings[\w-]*\.hubspot\.com$/.test(e.origin)) return;
    if (!e.data || e.data.meetingBookSucceeded !== true) return;
    booked = true;
    var calendar = document.querySelector('.meetings-iframe-container') || document.body;
    lead(calendar, 'call_booking');
    send('schedule_call', where(calendar));
  });

  // Main buttons are recognized by where they lead, so every new one is counted without a label.
  function goal(url) {
    if (BOOKING.test(url.pathname)) return 'book_call';
    if (url.hash === '#start' || url.hash === '#connect') return 'send_message';
    if (/^\/hubspot\/debt-defense\/?$/.test(url.pathname) && !url.hash) return 'open_proposal';
    return null;
  }
  document.addEventListener('click', function (e) {
    if (!e.target.closest) return;
    var toggle = e.target.closest('[data-track-action="toggle"]');
    if (toggle) return track(toggle.getAttribute('aria-expanded') === 'true' ? 'close' : 'open', toggle);
    var a = e.target.closest('a[href]');
    if (a && /^https?:$/.test(a.protocol)) {
      var url = new URL(a.href), name = goal(url), here = url.host === location.host && url.pathname === location.pathname;
      if (name === 'book_call' && offer !== 'general') { url.searchParams.set('offer', offer); a.href = url.href; }
      if (here && name !== 'send_message') return;   // leads nowhere new; a proposal's sections are announced below
      if (name) return track('click', a, { element_type: 'cta', element_name: name });
      if (!a.hasAttribute('data-track-element') && a.closest('[data-track-component^="menu:"]')) {
        return track('click', a, { element_type: 'link', element_name: clean(url.pathname.replace(/\.html$/, '')) || 'home' });
      }
    }
    var el = e.target.closest('[data-track-element]');
    if (el && !el.closest('[data-track-action="custom"]')) track('click', el);
  }, true);

  // Proposals show their sections by changing the part of the address after "#/".
  var last;
  function section() {
    var s = location.hash.indexOf('#/') === 0 ? clean(location.hash.slice(2).split('?')[0]) : undefined;
    if (!s && page[1] === 'proposal') s = 'proposal';   // its opening page
    if (!s || s === last) return;
    last = s;
    send('ui_view', { page_zone: 'body', section_name: s, component_type: 'section' });
  }
  window.addEventListener('hashchange', section);
  section();
})();
