(function () {
  var store = {
    get: function (k) { try { return localStorage.getItem(k); } catch (e) { return null; } },
    set: function (k, v) { try { localStorage.setItem(k, v); } catch (e) {} }
  };

  // --- Google Consent Mode v2 : tout est refusé par défaut -------------------
  window.dataLayer = window.dataLayer || [];
  function gtag() { dataLayer.push(arguments); }
  window.gtag = gtag;
  gtag('consent', 'default', {
    ad_storage: 'denied', ad_user_data: 'denied', ad_personalization: 'denied', analytics_storage: 'denied'
  });

  var tagsLoaded = false;
  function loadTags() {
    var ids = [window.SITE.ga, window.SITE.ads].filter(Boolean);
    if (tagsLoaded || !ids.length) return;
    tagsLoaded = true;
    var s = document.createElement('script');
    s.async = true;
    s.src = 'https://www.googletagmanager.com/gtag/js?id=' + encodeURIComponent(ids[0]);
    document.head.appendChild(s);
    gtag('js', new Date());
    ids.forEach(function (id) { gtag('config', id); });
  }
  function applyConsent(choice) {
    var v = choice === 'granted' ? 'granted' : 'denied';
    gtag('consent', 'update', { ad_storage: v, ad_user_data: v, ad_personalization: v, analytics_storage: v });
    if (v === 'granted') loadTags();
  }

  function el(html) { var d = document.createElement('div'); d.innerHTML = html; return d.firstElementChild; }

  function showConsent() {
    if (document.querySelector('.consent')) return;
    var box = el('<div class="consent" role="dialog" aria-label="Cookies">' +
      '<strong>Cookies</strong><p>Avec votre accord, nous utilisons des cookies de mesure d’audience et de publicité (Google). ' +
      'Vous pouvez refuser sans conséquence sur votre navigation. <a href="/cookies.html">En savoir plus</a></p>' +
      '<div class="actions"><button class="btn secondary" data-c="denied">Tout refuser</button>' +
      '<button class="btn secondary" data-c="granted">Tout accepter</button></div></div>');
    box.addEventListener('click', function (e) {
      var c = e.target.getAttribute('data-c');
      if (!c) return;
      store.set('consent', c);
      applyConsent(c);
      box.remove();
    });
    document.body.appendChild(box);
  }

  function showAgeGate(done) {
    var o = el('<div class="overlay" role="dialog" aria-modal="true" aria-labelledby="age-t"><div class="modal">' +
      '<h2 id="age-t">Avez-vous 18 ans ou plus ?</h2>' +
      '<p>Ce site traite des paris sportifs. Les jeux d’argent sont interdits aux mineurs.</p>' +
      '<div class="actions"><button class="btn" data-a="yes">J’ai 18 ans ou plus</button>' +
      '<button class="btn secondary" data-a="no">J’ai moins de 18 ans</button></div></div></div>');
    o.addEventListener('click', function (e) {
      var a = e.target.getAttribute('data-a');
      if (a === 'yes') { store.set('age_ok', '1'); o.remove(); done(); }
      if (a === 'no') {
        o.querySelector('.modal').innerHTML = '<h2>Accès réservé aux majeurs</h2>' +
          '<p>Ce site ne vous est pas destiné. Les jeux d’argent sont interdits aux moins de 18 ans.</p>';
      }
    });
    document.body.appendChild(o);
    o.querySelector('button').focus();
  }

  // --- Contrôle de localisation : liens opérateurs actifs uniquement en France ----
  // Par défaut les boutons sont désactivés ; ils ne deviennent des liens que si
  // /api/geo (pays déduit de l'adresse IP par l'hébergeur) confirme la France.
  function geoCheck() {
    var local = /^(localhost|127\.0\.0\.1)$/.test(location.hostname);
    var override = local && /[?&]geo=FR\b/.test(location.search); // aperçu local uniquement
    var p = override ? Promise.resolve({ allowed: true }) :
      fetch('/api/geo', { cache: 'no-store' }).then(function (r) { return r.ok ? r.json() : { allowed: false }; });
    p.catch(function () { return { allowed: false }; }).then(function (g) {
      document.querySelectorAll('.geo-cta').forEach(function (s) {
        var note = s.parentNode.querySelector('.geo-note');
        if (g && g.allowed === true) {
          var a = document.createElement('a');
          a.className = 'btn';
          a.href = s.getAttribute('data-href');
          a.target = '_blank';
          a.rel = s.getAttribute('data-rel');
          a.textContent = s.textContent;
          s.parentNode.replaceChild(a, s);
          if (note) note.remove();
        } else if (note) {
          note.textContent = 'Les services de cet opérateur sont réservés aux personnes situées en France. Lien désactivé depuis votre localisation.';
        }
      });
    });
  }

  document.addEventListener('DOMContentLoaded', function () {
    geoCheck();
    var toggle = document.querySelector('.nav-toggle'), nav = document.getElementById('nav');
    toggle.addEventListener('click', function () {
      toggle.setAttribute('aria-expanded', String(nav.classList.toggle('open')));
    });
    document.querySelectorAll('[data-cookie-settings]').forEach(function (a) {
      a.addEventListener('click', function (e) { e.preventDefault(); showConsent(); });
    });

    var consent = store.get('consent');
    function afterAge() { if (consent) applyConsent(consent); else showConsent(); }
    if (store.get('age_ok')) afterAge(); else showAgeGate(afterAge);
  });
})();
