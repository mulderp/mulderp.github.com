(function () {
  'use strict';

  var pageLoadedAt = Date.now();

  function sendEvent(path, title) {
    if (!path) return;
    var attempts = 0;

    function dispatch() {
      if (window.goatcounter && typeof window.goatcounter.count === 'function') {
        window.goatcounter.count({
          path: path,
          title: title || path,
          event: true
        });
        return;
      }
      if (attempts < 15) {
        attempts += 1;
        setTimeout(dispatch, 200);
      }
    }

    dispatch();
  }

  function cleanSlug(str) {
    return (str || '')
      .toLowerCase()
      .replace(/^#?(planet-|tag-|orbit-)/, '')
      .replace(/[^a-z0-9/_-]+/g, '-')
      .replace(/^-+|-+$/g, '');
  }

  function trimText(el, maxLen) {
    var txt = (el && (el.textContent || el.getAttribute('title')) || '').replace(/\s+/g, ' ').trim();
    if (!txt) return '';
    return txt.length > maxLen ? txt.slice(0, maxLen) : txt;
  }

  // 1. Click tracking (orbits, tags, CTAs, outbound links)
  document.addEventListener('click', function (e) {
    var target = e.target;
    if (!target || !target.closest) return;

    // Filter chips & tag pills (buttons or links)
    var filterEl = target.closest('[data-tag-filter], [data-filter], .tag-pill');
    if (filterEl) {
      if (filterEl.getAttribute('data-filter') === 'all') {
        sendEvent('click/tag/all', 'Tag filter: all');
        return;
      }
      var tag = filterEl.getAttribute('data-tag-filter');
      if (!tag) {
        var tagHref = filterEl.getAttribute('href') || '';
        var hashIdx = tagHref.indexOf('#tag-');
        if (hashIdx !== -1) tag = tagHref.slice(hashIdx + 5);
      }
      tag = cleanSlug(tag);
      if (tag) {
        sendEvent('click/tag/' + tag, 'Tag: #' + tag);
        return;
      }
    }

    var link = target.closest('a[href]');
    if (!link) return;

    var rawHref = link.getAttribute('href') || '';
    var id = link.id || '';

    // Sidebar orbit links
    if (link.closest('.sidebar-orbits')) {
      var orbitHash = rawHref.indexOf('#') !== -1 ? rawHref.slice(rawHref.indexOf('#') + 1) : '';
      var orbitSlug = cleanSlug(orbitHash) || 'home';
      sendEvent('click/orbit/' + orbitSlug, 'Orbit: ' + (trimText(link, 60) || orbitSlug));
      return;
    }

    // Specific social / CTA links
    if (id === 'mail-to' || id === 'mail-to-mobile' || rawHref.indexOf('mailto:') === 0) {
      sendEvent('click/cta/email', 'CTA: Email');
      return;
    }
    if (id === 'rss' || rawHref === '/atom.xml') {
      sendEvent('click/cta/rss', 'CTA: RSS / Atom');
      return;
    }
    if (id === 'twitter') {
      sendEvent('click/cta/twitter', 'CTA: Twitter');
      return;
    }
    if (id === 'github' || (link.closest('#mobile') && rawHref.indexOf('github.com/mulderp') !== -1)) {
      sendEvent('click/cta/github', 'CTA: GitHub');
      return;
    }
    if (link.closest('.post-footer') && rawHref.indexOf('github.com/') !== -1 && rawHref.indexOf('/issues/new') !== -1) {
      sendEvent('click/cta/github-feedback', 'CTA: GitHub Feedback (' + window.location.pathname + ')');
      return;
    }

    // Outbound links
    if (/^https?:\/\//i.test(rawHref)) {
      try {
        var parsed = new URL(rawHref, window.location.href);
        if (parsed.hostname && parsed.hostname !== window.location.hostname) {
          var host = parsed.hostname.replace(/^www\./, '').toLowerCase();
          var label = trimText(link, 80) || parsed.href;
          sendEvent('click/outbound/' + host, 'Outbound: ' + label);
        }
      } catch (err) {
        // Ignore malformed URLs
      }
    }
  });

  // 2. Homepage planet drawer expansions ("All N posts")
  var drawers = document.querySelectorAll('details.planet-drawer');
  for (var i = 0; i < drawers.length; i++) {
    (function (drawer) {
      drawer.addEventListener('toggle', function () {
        if (!drawer.open) return;
        var card = drawer.closest('.planet-card');
        var slug = cleanSlug(card && card.id ? card.id : 'unknown');
        sendEvent('click/drawer/' + slug, 'Open drawer: ' + slug);
      });
    })(drawers[i]);
  }

  // 3. Article read-depth signal (75% of #article-body + at least 5s dwell)
  var isNotFound = !!document.getElementById('not-found-page');
  var articleBody = !isNotFound ? document.getElementById('article-body') : null;
  if (articleBody) {
    var readTracked = false;
    var minDwellMs = 5000;

    function checkReadDepth() {
      if (readTracked) return;
      if (Date.now() - pageLoadedAt < minDwellMs) return;

      var rect = articleBody.getBoundingClientRect();
      var bodyTop = rect.top + (window.scrollY || window.pageYOffset || 0);
      var bodyHeight = articleBody.offsetHeight || rect.height || 0;
      if (bodyHeight <= 0) return;

      var thresholdY = bodyTop + bodyHeight * 0.75;
      var viewportBottom = (window.scrollY || window.pageYOffset || 0) + (window.innerHeight || document.documentElement.clientHeight || 0);

      if (viewportBottom >= thresholdY) {
        readTracked = true;
        window.removeEventListener('scroll', checkReadDepth);
        var path = window.location.pathname || '/';
        if (path.charAt(0) !== '/') path = '/' + path;
        sendEvent('read/75' + path, 'Read 75%: ' + document.title);
      }
    }

    window.addEventListener('scroll', checkReadDepth, { passive: true });
    setTimeout(checkReadDepth, minDwellMs + 250);
  }

  // 4. 404 tracking (for broken external/internal links)
  if (document.getElementById('not-found-page')) {
    var missingPath = window.location.pathname || '/404';
    if (missingPath.charAt(0) !== '/') missingPath = '/' + missingPath;
    var ref = document.referrer ? ' (ref: ' + document.referrer + ')' : '';
    sendEvent('404' + missingPath, '404: ' + missingPath + ref);
  }
})();
