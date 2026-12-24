// The contact in HubSpot, for the two ways somebody gets in touch.
//
// A message: contact-form.js calls nscToHubSpot({ email, message }) after the message is saved.
// A booking: HubSpot's calendar has already created the contact, but without the identifiers below,
// so this file adds them.
//
// Both also say which offer it was about, as events.js worked it out from the address. That needs no cookie. A page about
// no particular offer sends none, so an earlier one stays. The values are the options of "Offer" in HubSpot: add a new one there first.
//
// The identifiers go along only if the visitor allowed that kind of cookie (consent.js).
// HubSpot reads an ad click out of the page address, so the address is sent without its query.
// "Ad measurement allowed" is the proof of permission for Google Ads reports: HubSpot may learn of a click by other means.
(function () {
  var FORM = 'https://api.hsforms.com/submissions/v3/integration/submit/19497614/6b343bc1-e765-471d-9e79-9af10e551e42';
  function cookie(name) { return (document.cookie.match(new RegExp('(?:^|; )' + name + '=([^;]*)')) || [])[1] || ''; }

  function identifiers() {
    var allowed = cookie('nsc_consent').match(/^s([01])a([01])/) || [], found = {};
    if (allowed[1] === '1') {
      found.analytics = cookie('_ga').split('.').slice(-2).join('.');
      found.visitor = cookie('hubspotutk');
    }
    if (allowed[2] === '1') {
      found.click = new URLSearchParams(location.search).get('gclid') || cookie('_gcl_aw').split('.').slice(2).join('.');
    }
    return found;
  }

  function about() { return window.nscOffer !== 'general' && window.nscOffer; }

  // The message or booking is already safe, so a failure here is only logged.
  function send(values) {
    var found = identifiers();
    var context = { pageUri: location.origin + location.pathname, pageName: document.title };
    if (found.visitor) context.hutk = found.visitor;
    if (found.click) context.pageUri += '?gclid=' + encodeURIComponent(found.click);
    var fields = Object.entries(Object.assign({}, values, { offer: about(), analytics_id: found.analytics, ad_measurement_allowed: found.click && 'Granted' }))
      .filter(function (f) { return f[1]; })
      .map(function (f) { return { objectTypeId: '0-1', name: f[0], value: f[1] }; });
    fetch(FORM, {
      method: 'POST', keepalive: true, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ fields: fields, context: context })
    }).then(function (r) { if (!r.ok) throw new Error('HTTP ' + r.status); })
      .catch(function (err) { console.error('[hubspot-contact] HubSpot did not accept it:', err); });
  }
  window.nscToHubSpot = send;

  var booked = false;
  window.addEventListener('message', function (e) {
    if (booked || !/^https:\/\/meetings[\w-]*\.hubspot\.com$/.test(e.origin)) return;
    if (!e.data || e.data.meetingBookSucceeded !== true) return;
    booked = true;
    var found = identifiers(), email;
    // HubSpot does not document this message. If its shape changes, the booking simply stays without these details.
    try { email = e.data.meetingsPayload.bookingResponse.postResponse.contact.email; } catch (_) { return; }
    if (email && (found.analytics || found.click || about())) send({ email: email });
  });
})();
