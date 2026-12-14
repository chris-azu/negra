/* ==========================================================================
   para vos — recorrido de la experiencia
   Una etapa visible a la vez, con revelado progresivo del texto.
   ========================================================================== */

(function () {
  'use strict';

  var ORDER = ['intro', 'msg1', 'msg2', 'puzzleIntro', 'puzzle', 'reveal', 'final', 'closing'];

  var MOOD = {
    intro: 'soft',
    msg1: 'soft',
    msg2: 'warm',
    puzzleIntro: 'warm',
    puzzle: 'warm',
    reveal: 'deep',
    final: 'soft',
    closing: 'soft'
  };

  var byName = {};
  var stages = Array.prototype.slice.call(document.querySelectorAll('.stage'));
  stages.forEach(function (stage) { byName[stage.dataset.stage] = stage; });

  var washLayers = Array.prototype.slice.call(document.querySelectorAll('[data-wash]'));
  var current = null;
  var locked = false;

  /* --------------------------------------------------------------- helpers */

  function clean(text) {
    return text.replace(/\s+/g, ' ').trim();
  }

  function setMood(mood) {
    document.body.dataset.mood = mood;
    washLayers.forEach(function (layer) {
      layer.classList.toggle('is-on', layer.dataset.wash === mood);
    });
  }

  function setProgress(name) {
    var index = ORDER.indexOf(name);
    var total = ORDER.length - 1;
    var value = total > 0 ? Math.max(0, index) / total : 0;
    document.documentElement.style.setProperty('--progress', value.toFixed(3));
  }

  function focusInside(stage) {
    var target = stage.querySelector('[data-autofocus]') || stage.querySelector('.btn');
    if (!target) return;
    try {
      target.focus({ preventScroll: true });
    } catch (err) {
      target.focus();
    }
  }

  /* ------------------------------------------------------- texto progresivo */

  function renderProse(el) {
    var text = el.dataset.full || '';
    var words = text.split(' ');
    el.textContent = '';

    words.forEach(function (word, i) {
      var span = document.createElement('span');
      span.className = 'w';
      span.style.setProperty('--i', String(i));
      span.textContent = word;
      el.appendChild(span);
      if (i < words.length - 1) el.appendChild(document.createTextNode(' '));
    });

    return words.length;
  }

  function renderChars(el) {
    var text = el.dataset.full || '';
    var base = parseInt(el.dataset.base || '0', 10);
    var stagger = parseInt(el.dataset.stagger || '60', 10);

    el.textContent = '';

    var sr = document.createElement('span');
    sr.className = 'sr-only';
    sr.textContent = text;
    el.appendChild(sr);

    var visual = document.createElement('span');
    visual.className = 'line__visual';
    visual.setAttribute('aria-hidden', 'true');

    Array.prototype.forEach.call(text, function (ch, i) {
      if (ch === ' ') {
        visual.appendChild(document.createTextNode(' '));
        return;
      }
      var span = document.createElement('span');
      span.className = 'ch';
      span.style.setProperty('--d', (base + i * stagger) + 'ms');
      span.textContent = ch;
      visual.appendChild(span);
    });

    el.appendChild(visual);
  }

  /* ------------------------------------------------------------- preparación */

  function prepare(name) {
    var stage = byName[name];
    if (!stage) return;

    var prose = stage.querySelector('[data-prose]');
    if (prose) {
      var count = renderProse(prose);
      var delay = 0.4 + count * 0.055 + 0.55;
      stage.style.setProperty('--acts-delay', delay.toFixed(2) + 's');
    }

    if (name === 'reveal') {
      Array.prototype.forEach.call(stage.querySelectorAll('[data-chars]'), renderChars);
    }

    if (name === 'puzzle' && window.Puzzle) {
      window.Puzzle.start();
    }
  }

  /* ------------------------------------------------------------- navegación */

  function goTo(name, force) {
    var to = byName[name];
    if (!to || name === current) return;
    if (locked && !force) return;

    var from = current ? byName[current] : null;

    locked = true;
    window.setTimeout(function () { locked = false; }, 520);

    if (from) {
      if (from.contains(document.activeElement)) {
        try { document.activeElement.blur(); } catch (err) { /* noop */ }
      }
      from.classList.add('is-leaving');
      from.setAttribute('aria-hidden', 'true');
      from.inert = true;

      window.setTimeout(function () {
        from.classList.remove('is-active', 'is-leaving');
      }, 640);
    }

    prepare(name);

    current = name;
    to.scrollTop = 0;
    to.classList.add('is-active');
    to.removeAttribute('aria-hidden');
    to.inert = false;

    setMood(MOOD[name] || 'soft');
    setProgress(name);

    window.setTimeout(function () {
      if (current !== name) return;
      focusInside(to);
    }, 620);
  }

  function restart() {
    locked = false;
    if (window.Puzzle) window.Puzzle.reset();

    stages.forEach(function (stage) {
      stage.classList.remove('is-active', 'is-leaving');
      stage.setAttribute('aria-hidden', 'true');
      stage.inert = true;
      stage.scrollTop = 0;
    });

    // fuerza un recálculo para que las animaciones de entrada vuelvan a correr
    void document.body.offsetWidth;

    current = null;
    goTo('intro', true);
  }

  /* ----------------------------------------------------------------- eventos */

  document.addEventListener('click', function (e) {
    var trigger = e.target.closest ? e.target.closest('[data-next]') : null;
    if (!trigger) return;

    var next = trigger.dataset.next;
    if (next === 'restart') {
      restart();
    } else {
      goTo(next);
    }
  });

  document.addEventListener('puzzle:solved', function () {
    goTo('reveal');
  });

  /* -------------------------------------------------------------------- init */

  function init() {
    Array.prototype.forEach.call(document.querySelectorAll('[data-prose], [data-chars]'), function (el) {
      el.dataset.full = clean(el.textContent);
    });

    stages.forEach(function (stage) {
      var active = stage.classList.contains('is-active');
      stage.inert = !active;
      if (!active) stage.setAttribute('aria-hidden', 'true');
    });

    current = byName.intro ? 'intro' : null;
    setMood('soft');
    setProgress('intro');

    window.setTimeout(function () {
      if (current === 'intro') focusInside(byName.intro);
    }, 900);
  }

  init();
})();
