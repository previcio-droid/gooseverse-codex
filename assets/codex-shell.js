/*
 * Moon Cabin Collective · Gooseverse Field Codex shell
 *
 * Loads whichever Codex build sits at codex/current.html into this page,
 * so a new build only needs to be uploaded over that one file.
 * Works with any build: it copies the build's styles and markup in and
 * re-runs its scripts, then layers on reading mode, night mode and a
 * few accessibility touches.
 */
(function () {
  'use strict';

  var BUILD_URL = 'codex/current.html';
  var PREFIX = 'mcc-codex:';
  var mount = document.getElementById('codex-mount');
  var html = document.documentElement;

  /* ---------- Safe local storage ---------- */
  var local = {
    get: function (k) { try { return localStorage.getItem(PREFIX + k); } catch (e) { return null; } },
    set: function (k, v) { try { localStorage.setItem(PREFIX + k, v); return true; } catch (e) { return false; } },
    del: function (k) { try { localStorage.removeItem(PREFIX + k); } catch (e) { /* ignore */ } }
  };

  /*
   * Codex builds were made as Claude artifacts and save through
   * window.storage. On the public site that API doesn't exist, so edits
   * silently vanished. This stand-in keeps them in the visitor's own
   * browser instead. It is only added when the real one is missing.
   */
  if (!window.storage) {
    window.storage = {
      get: function (key) {
        var v = local.get('data:' + key);
        return v === null ? Promise.reject(new Error('not found')) : Promise.resolve({ key: key, value: v });
      },
      set: function (key, value) {
        return local.set('data:' + key, value)
          ? Promise.resolve({ key: key, value: value })
          : Promise.reject(new Error('storage unavailable'));
      },
      delete: function (key) { local.del('data:' + key); return Promise.resolve({ key: key, deleted: true }); },
      list: function () { return Promise.resolve({ keys: [] }); }
    };
    window.__mccStorageShim = true;
  }

  /* ---------- Night cabin / day mode ---------- */
  var themeBtn = document.getElementById('mcc-theme-toggle');
  function applyTheme(t) {
    html.setAttribute('data-theme', t);
    themeBtn.setAttribute('aria-pressed', String(t === 'night'));
    themeBtn.textContent = t === 'night' ? 'Daylight' : 'Night cabin';
  }
  applyTheme(html.getAttribute('data-theme') === 'night' ? 'night' : 'day');
  themeBtn.addEventListener('click', function () {
    var next = html.getAttribute('data-theme') === 'night' ? 'day' : 'night';
    local.set('theme', next);
    applyTheme(next);
  });

  /* ---------- Reading mode / edit mode ---------- */
  var editBtn = document.getElementById('mcc-edit-toggle');
  var editNote = document.getElementById('mcc-edit-note');
  var params = new URLSearchParams(location.search);
  var editing = params.has('edit') || local.get('edit') === '1';

  function applyEdit() {
    html.classList.toggle('mcc-reading', !editing);
    editBtn.setAttribute('aria-pressed', String(editing));
    editBtn.textContent = editing ? 'Done editing' : 'Edit mode';
    editNote.hidden = !editing || !window.__mccStorageShim;
    enhance();
  }
  editBtn.addEventListener('click', function () {
    editing = !editing;
    local.set('edit', editing ? '1' : '0');
    applyEdit();
  });
  document.getElementById('mcc-reset-local').addEventListener('click', function () {
    if (!confirm('Clear the edits saved in this browser and go back to the published codex?')) return;
    try {
      Object.keys(localStorage)
        .filter(function (k) { return k.indexOf(PREFIX + 'data:') === 0; })
        .forEach(function (k) { localStorage.removeItem(k); });
    } catch (e) { /* ignore */ }
    location.reload();
  });

  /* ---------- Accessibility and reading touches, re-applied after every render ---------- */
  var lastShown = null;
  function enhance() {
    var root = mount.querySelector('#gooseverse-root') || mount;

    root.querySelectorAll('[contenteditable]').forEach(function (el) {
      if (!el.hasAttribute('data-mcc-ce')) el.setAttribute('data-mcc-ce', el.getAttribute('contenteditable'));
      el.setAttribute('contenteditable', editing ? el.getAttribute('data-mcc-ce') : 'false');
    });

    var search = root.querySelector('.gv-search');
    if (search) {
      search.setAttribute('type', 'search');
      search.setAttribute('aria-label', 'Search the codex');
      search.setAttribute('autocomplete', 'off');
    }

    var filters = root.querySelectorAll('.gv-tag-filter');
    if (filters.length) {
      var row = filters[0].parentElement;
      row.setAttribute('role', 'search');
      filters.forEach(function (b) {
        b.setAttribute('type', 'button');
        b.setAttribute('aria-pressed', String(b.classList.contains('active')));
      });
    }

    root.querySelectorAll('.gv-chevron').forEach(function (c) { c.setAttribute('aria-hidden', 'true'); });
    root.querySelectorAll('.gv-texture').forEach(function (t) { t.setAttribute('aria-hidden', 'true'); });

    root.querySelectorAll('.gv-modal-overlay').forEach(function (o) {
      var m = o.querySelector('.gv-modal');
      if (!m) return;
      m.setAttribute('role', 'dialog');
      m.setAttribute('aria-modal', 'true');
      var h = m.querySelector('h3');
      if (h) { h.id = h.id || (o.id + '-title'); m.setAttribute('aria-labelledby', h.id); }
    });

    root.querySelectorAll('.gv-field').forEach(function (f, i) {
      var label = f.querySelector('label');
      var input = f.querySelector('input, textarea, select');
      if (label && input) {
        if (!input.id) input.id = 'mcc-field-' + i;
        label.setAttribute('for', input.id);
      }
    });

    /* Tell readers the result count after searching or filtering. */
    var live = document.getElementById('mcc-live');
    if (live) {
      var shown = root.querySelectorAll('.gv-card').length;
      if (shown !== lastShown && lastShown !== null) {
        live.textContent = shown ? shown + ' entries shown' : 'No entries match';
      }
      lastShown = shown;
    }
  }

  /* Escape closes an open dialog. */
  document.addEventListener('keydown', function (e) {
    if (e.key !== 'Escape') return;
    var open = mount.querySelector('.gv-modal-overlay.show');
    if (open) open.classList.remove('show');
  });

  /* ---------- Back to top ---------- */
  var topBtn = document.getElementById('mcc-top');
  window.addEventListener('scroll', function () {
    topBtn.hidden = window.scrollY < 900;
  }, { passive: true });
  topBtn.addEventListener('click', function () {
    var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    window.scrollTo({ top: 0, behavior: reduce ? 'auto' : 'smooth' });
  });

  /* ---------- Load the build ---------- */
  function showError() {
    mount.innerHTML =
      '<div class="mcc-loading" role="alert">The codex didn’t load this time. ' +
      'Try a refresh, or open the <a href="' + BUILD_URL + '">raw build</a>.</div>';
  }

  function installBuild(text) {
    var tpl = document.createElement('template');
    tpl.innerHTML = text;
    var frag = tpl.content;

    /* Pull scripts aside; markup and styles go in as they are. */
    var scripts = Array.prototype.slice.call(frag.querySelectorAll('script'));
    scripts.forEach(function (s) { s.parentNode.removeChild(s); });

    mount.innerHTML = '';
    var live = document.createElement('p');
    live.id = 'mcc-live';
    live.className = 'mcc-sr';
    live.setAttribute('aria-live', 'polite');
    mount.appendChild(live);
    mount.appendChild(frag);

    var observer = new MutationObserver(function () {
      observer.disconnect();
      enhance();
      observer.observe(mount, { childList: true, subtree: true });
    });
    observer.observe(mount, { childList: true, subtree: true });

    scripts.forEach(function (old) {
      var s = document.createElement('script');
      Array.prototype.forEach.call(old.attributes, function (a) { s.setAttribute(a.name, a.value); });
      s.textContent = old.textContent;
      document.body.appendChild(s);
    });

    applyEdit();
  }

  /* A preview copy can carry the build inline instead of fetching it. */
  var inline = document.getElementById('mcc-inline-build');
  if (inline) {
    installBuild(JSON.parse(inline.textContent));
    return;
  }

  fetch(BUILD_URL, { cache: 'no-cache' })
    .then(function (r) { if (!r.ok) throw new Error(r.status); return r.text(); })
    .then(installBuild)
    .catch(showError);
})();
