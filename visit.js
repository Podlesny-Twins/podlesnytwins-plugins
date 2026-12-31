(() => {
  'use strict';
  if (location.origin !== 'https://plugins.podlesnytwins.com' ||
      document.documentElement.style.visibility === 'hidden') return;
  const gate = location.pathname.startsWith('/guard/');
  const query = new URLSearchParams(location.search);
  if (gate && query.has('stats')) return;

  const idle = 30 * 60 * 1000;
  const storageKey = 'pt_visit_v1';
  const endpoint = 'https://podlesny-plugins-metrics.uho-za-uho.workers.dev/event';
  let state;

  function entry() {
    let host = '';
    let campaign = query.get('utm_source');
    try {
      if (gate && query.has('next')) {
        const original = new URL(query.get('next'), location.origin);
        if (original.origin === location.origin) campaign = original.searchParams.get('utm_source');
        host = sessionStorage.getItem('pt_entry') || '';
        sessionStorage.removeItem('pt_entry');
      }
      if (!host && document.referrer) {
        const ref = new URL(document.referrer);
        if (ref.origin !== location.origin && /^https?:$/.test(ref.protocol)) host = ref.hostname;
      }
    } catch {}
    const safe = value => value && /^[a-z0-9][a-z0-9._-]{0,79}$/i.test(value) && !/^[0-9.]+$/.test(value);
    return safe(campaign) ? campaign : safe(host) ? host.replace(/^www\./, '') : null;
  }

  function send(type, source = null) {
    try {
      const now = Date.now();
      try { state = JSON.parse(localStorage.getItem(storageKey)) || state; } catch {}
      if (!state || now - state.time >= idle || now < state.time) {
        state = {
          visitor: state?.visitor || crypto.randomUUID(),
          session: crypto.randomUUID(),
          source
        };
      }
      state.time = now;
      try { localStorage.setItem(storageKey, JSON.stringify(state)); } catch {}
      const { visitor, session } = state;
      fetch(endpoint, {
        method: 'POST',
        body: JSON.stringify({type, visitor, session, source: state.source}),
        credentials: 'omit', referrerPolicy: 'no-referrer', keepalive: true
      }).catch(() => {});
    } catch {} // Метрики не должны мешать входу или скачиванию.
  }

  const type = gate ? 'visit' : 'catalog';
  send(type, entry());
  addEventListener('pageshow', e => { if (e.persisted) send(type); });
  if (!gate) {
    const download = event => {
      if (event.isTrusted && event.button <= 1 && event.target.closest('a.download')) send('click');
    };
    document.addEventListener('click', download, true);
    document.addEventListener('auxclick', download, true);
  }
})();
