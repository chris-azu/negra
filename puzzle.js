/* ==========================================================================
   Rompecabezas de 6 piezas
   Arrastre con Pointer Events + alternativa de toque y teclado.
   ========================================================================== */

(function () {
  'use strict';

  var root = document.getElementById('puzzle');
  if (!root) return;

  var board = root.querySelector('[data-board]');
  var tray = root.querySelector('[data-tray]');
  var statusEl = root.querySelector('[data-puzzle-status]');

  var COUNT = 6;
  var COLS = 3;

  var slots = [];
  var selected = null;
  var drag = null;
  var placed = 0;
  var solved = false;
  var solvedTimer = null;
  var lastDropAt = 0;

  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

  /* ---------------------------------------------------------------- utils */

  function setStatus(text) {
    if (statusEl) statusEl.textContent = text;
  }

  function inside(x, y, rect, pad) {
    pad = pad || 0;
    return x >= rect.left - pad && x <= rect.right + pad &&
           y >= rect.top - pad && y <= rect.bottom + pad;
  }

  function pieceCenter(el) {
    var r = el.getBoundingClientRect();
    return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
  }

  function shuffle(list) {
    var a = list.slice();
    for (var i = a.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1));
      var t = a[i]; a[i] = a[j]; a[j] = t;
    }
    return a;
  }

  /* ---------------------------------------------------------------- build */

  function buildSlots() {
    slots = [];
    board.innerHTML = '';

    for (var i = 0; i < COUNT; i++) {
      var slot = document.createElement('div');
      slot.className = 'slot';
      slot.dataset.index = String(i);
      slot.dataset.col = String(i % COLS);
      slot.dataset.row = String(Math.floor(i / COLS));
      slot.tabIndex = 0;
      slot.setAttribute('role', 'button');
      slot.setAttribute('aria-label', 'Lugar ' + (i + 1) + ' de ' + COUNT);

      var num = document.createElement('span');
      num.className = 'slot__num';
      num.textContent = String(i + 1);
      slot.appendChild(num);

      board.appendChild(slot);
      slots.push(slot);
    }
  }

  function buildPieces() {
    tray.innerHTML = '';

    var order = shuffle([0, 1, 2, 3, 4, 5]);
    var identity = order.every(function (v, i) { return v === i; });
    if (identity) order = shuffle(order);

    order.forEach(function (index) {
      var piece = document.createElement('div');
      piece.className = 'piece';
      piece.dataset.index = String(index);
      piece.dataset.col = String(index % COLS);
      piece.dataset.row = String(Math.floor(index / COLS));
      piece.tabIndex = 0;
      piece.setAttribute('role', 'button');
      piece.setAttribute('aria-pressed', 'false');
      piece.setAttribute('aria-label', 'Pieza ' + (index + 1) + ' de ' + COUNT);
      tray.appendChild(piece);
    });
  }

  /* ------------------------------------------------------------- selection */

  function clearSelection() {
    if (!selected) return;
    selected.classList.remove('is-selected');
    selected.setAttribute('aria-pressed', 'false');
    selected = null;
  }

  function toggleSelect(piece) {
    if (selected === piece) {
      clearSelection();
      return;
    }
    clearSelection();
    selected = piece;
    piece.classList.add('is-selected');
    piece.setAttribute('aria-pressed', 'true');
    setStatus('Pieza ' + (Number(piece.dataset.index) + 1) + ' elegida. Ahora tocá su lugar.');
  }

  function focusFirstEmptySlot() {
    for (var i = 0; i < slots.length; i++) {
      if (!slots[i].classList.contains('is-filled')) {
        slots[i].focus({ preventScroll: true });
        return;
      }
    }
  }

  /* ------------------------------------------------------------- placement */

  function place(piece, slot) {
    if (!piece || !slot || piece.classList.contains('is-placed') || solved) return;

    var first = piece.getBoundingClientRect();

    piece.classList.remove('is-dragging', 'is-selected', 'is-shake');
    piece.style.transition = 'none';
    piece.style.transform = '';

    slot.appendChild(piece);
    piece.classList.add('is-placed');
    slot.classList.add('is-filled');
    piece.setAttribute('aria-pressed', 'false');
    piece.setAttribute('aria-disabled', 'true');
    piece.setAttribute('aria-label', 'Pieza ' + (Number(piece.dataset.index) + 1) + ' colocada');
    piece.tabIndex = -1;

    var last = piece.getBoundingClientRect();
    var dx = first.left - last.left;
    var dy = first.top - last.top;
    var sx = first.width / (last.width || 1);
    var sy = first.height / (last.height || 1);

    piece.style.transformOrigin = 'top left';
    piece.style.transform = 'translate(' + dx + 'px,' + dy + 'px) scale(' + sx + ',' + sy + ')';
    piece.getBoundingClientRect();

    window.requestAnimationFrame(function () {
      window.requestAnimationFrame(function () {
        piece.style.transition = 'transform .46s cubic-bezier(.22,.9,.24,1)';
        piece.style.transform = 'translate(0px,0px) scale(1,1)';
      });
    });

    window.setTimeout(function () {
      piece.style.transition = '';
      piece.style.transform = '';
      piece.style.transformOrigin = '';
    }, 540);

    if (selected === piece) selected = null;
    placed += 1;
    setStatus('Pieza ' + (Number(piece.dataset.index) + 1) + ' en su lugar.');
    checkSolved();
  }

  function returnPiece(piece) {
    piece.classList.remove('is-dragging');
    piece.style.transition = 'transform .5s cubic-bezier(.3,1.2,.4,1)';
    piece.style.transform = 'translate(0px,0px)';
    window.setTimeout(function () {
      piece.style.transition = '';
      piece.style.transform = '';
    }, 520);
  }

  function attemptPlace(piece, index) {
    if (!piece || !slots[index] || solved) return;
    if (piece.classList.contains('is-placed')) return;

    if (Number(piece.dataset.index) === index) {
      clearSelection();
      place(piece, slots[index]);
      return;
    }

    shake(slots[index]);
    shake(piece);
    setStatus('Ese no es su lugar. Probá de nuevo.');
  }

  function shake(el) {
    el.classList.remove('is-shake');
    void el.offsetWidth;
    el.classList.add('is-shake');
    window.setTimeout(function () { el.classList.remove('is-shake'); }, 480);
  }

  function slotAt(x, y) {
    for (var i = 0; i < slots.length; i++) {
      if (inside(x, y, slots[i].getBoundingClientRect(), 5)) return i;
    }
    return -1;
  }

  function resolveTarget(piece, x, y) {
    var own = Number(piece.dataset.index);
    var ownRect = slots[own].getBoundingClientRect();
    var pc = pieceCenter(piece);

    if (inside(x, y, ownRect, 16) || inside(pc.x, pc.y, ownRect, 16)) return own;

    var cx = ownRect.left + ownRect.width / 2;
    var cy = ownRect.top + ownRect.height / 2;
    var near = Math.hypot(pc.x - cx, pc.y - cy);
    if (near < ownRect.width * 0.6) return own;

    for (var i = 0; i < slots.length; i++) {
      if (i === own) continue;
      if (inside(x, y, slots[i].getBoundingClientRect(), 2)) return i;
    }
    return -1;
  }

  /* -------------------------------------------------------------- celebration */

  function celebrate() {
    var fx = document.getElementById('fx');
    if (!fx) return;

    var r = board.getBoundingClientRect();
    var cx = r.left + r.width / 2;
    var cy = r.top + r.height / 2;
    var total = reduceMotion.matches ? 6 : 26;
    var colors = ['#B5403C', '#D98C82', '#F1C6BC', '#E9B45C', '#FFF6EE'];

    for (var i = 0; i < total; i++) {
      var bit = document.createElement('span');
      bit.className = 'bit';

      var angle = Math.random() * Math.PI * 2;
      var dist = r.width * (0.35 + Math.random() * 0.9) + 40;

      bit.style.left = cx + 'px';
      bit.style.top = cy + 'px';
      bit.style.width = (5 + Math.random() * 4).toFixed(1) + 'px';
      bit.style.height = (8 + Math.random() * 6).toFixed(1) + 'px';
      bit.style.setProperty('--x', Math.cos(angle) * dist + 'px');
      bit.style.setProperty('--y', (Math.sin(angle) * dist - 30) + 'px');
      bit.style.setProperty('--r', Math.round(Math.random() * 360) + 'deg');
      bit.style.setProperty('--sc', (0.7 + Math.random() * 0.8).toFixed(2));
      bit.style.setProperty('--c', colors[i % colors.length]);
      bit.style.animationDelay = (Math.random() * 0.12).toFixed(3) + 's';
      if (Math.random() > 0.55) bit.style.borderRadius = '50%';

      fx.appendChild(bit);
      window.setTimeout(removeBit.bind(null, bit), 2300);
    }

    function removeBit(el) {
      if (el.parentNode) el.parentNode.removeChild(el);
    }
  }

  function checkSolved() {
    if (placed < COUNT || solved) return;
    solved = true;
    root.classList.add('is-done');
    setStatus('Listo. El rompecabezas está completo.');
    celebrate();

    window.clearTimeout(solvedTimer);
    solvedTimer = window.setTimeout(function () {
      document.dispatchEvent(new CustomEvent('puzzle:solved'));
    }, 1700);
  }

  /* ------------------------------------------------------------------- reset */

  function reset() {
    window.clearTimeout(solvedTimer);
    solved = false;
    placed = 0;
    selected = null;
    drag = null;
    root.classList.remove('is-done');
    tray.classList.remove('is-nudge');

    slots.forEach(function (slot) {
      slot.classList.remove('is-filled', 'is-hover', 'is-shake');
    });

    Array.prototype.forEach.call(root.querySelectorAll('.piece'), function (p) {
      if (p.parentNode) p.parentNode.removeChild(p);
    });
    tray.innerHTML = '';
    tray.style.minHeight = '';
    setStatus('');
  }

  function start() {
    reset();
    buildPieces();

    var h = tray.offsetHeight;
    if (h) tray.style.minHeight = h + 'px';

    setStatus('Rompecabezas listo. Arrastrá una pieza o tocala para elegirla.');
  }

  /* ------------------------------------------------------------------ events */

  function onPointerDown(e) {
    if (solved) return;

    var piece = e.target.closest ? e.target.closest('.piece') : null;
    if (!piece || !tray.contains(piece)) return;
    if (e.pointerType === 'mouse' && e.button !== 0) return;

    e.preventDefault();

    drag = {
      piece: piece,
      id: e.pointerId,
      startX: e.clientX,
      startY: e.clientY,
      moved: false
    };

    try { piece.setPointerCapture(e.pointerId); } catch (err) { /* noop */ }

    piece.classList.add('is-dragging');
  }

  function onPointerMove(e) {
    if (!drag || e.pointerId !== drag.id) return;

    var dx = e.clientX - drag.startX;
    var dy = e.clientY - drag.startY;

    if (!drag.moved && Math.hypot(dx, dy) > 6) {
      drag.moved = true;
      clearSelection();
    }
    if (!drag.moved) return;

    drag.piece.style.transform = 'translate(' + dx + 'px,' + dy + 'px)';

    var over = slotAt(e.clientX, e.clientY);
    slots.forEach(function (slot, i) {
      slot.classList.toggle('is-hover', i === over);
    });
  }

  function endHover() {
    slots.forEach(function (slot) { slot.classList.remove('is-hover'); });
  }

  function onPointerUp(e) {
    if (!drag || e.pointerId !== drag.id) return;

    var d = drag;
    drag = null;
    endHover();

    var piece = d.piece;

    if (!d.moved) {
      piece.classList.remove('is-dragging');
      piece.style.transform = '';
      toggleSelect(piece);
      return;
    }

    lastDropAt = Date.now();
    var target = resolveTarget(piece, e.clientX, e.clientY);

    if (target === Number(piece.dataset.index)) {
      place(piece, slots[target]);
    } else {
      if (target >= 0 && slots[target]) {
        shake(slots[target]);
        setStatus('Ese no es su lugar. Probá de nuevo.');
      }
      returnPiece(piece);
    }
  }

  function onPointerCancel() {
    if (!drag) return;
    var piece = drag.piece;
    drag = null;
    endHover();
    returnPiece(piece);
  }

  function onKeyDown(e) {
    if (solved) return;

    var piece = e.target.closest ? e.target.closest('.piece') : null;
    var slot = e.target.closest ? e.target.closest('.slot') : null;

    if (piece && tray.contains(piece)) {
      if (e.key === 'Enter' || e.key === ' ' || e.key === 'Spacebar') {
        e.preventDefault();
        toggleSelect(piece);
        if (selected === piece) focusFirstEmptySlot();
      } else if (e.key === 'Escape') {
        clearSelection();
      }
      return;
    }

    if (slot) {
      if (e.key === 'Enter' || e.key === ' ' || e.key === 'Spacebar') {
        e.preventDefault();
        if (selected) {
          attemptPlace(selected, Number(slot.dataset.index));
        } else {
          setStatus('Primero elegí una pieza de la bandeja.');
        }
      } else if (e.key === 'Escape') {
        clearSelection();
      }
    }
  }

  function onClick(e) {
    if (solved) return;
    if (Date.now() - lastDropAt < 420) return;
    if (e.target.closest && e.target.closest('.piece')) return;

    var slot = e.target.closest ? e.target.closest('.slot') : null;
    if (!slot) return;

    if (selected) {
      attemptPlace(selected, Number(slot.dataset.index));
    } else {
      tray.classList.remove('is-nudge');
      void tray.offsetWidth;
      tray.classList.add('is-nudge');
      window.setTimeout(function () { tray.classList.remove('is-nudge'); }, 700);
      setStatus('Primero elegí una pieza de la bandeja.');
    }
  }

  /* -------------------------------------------------------------------- init */

  buildSlots();

  root.addEventListener('pointerdown', onPointerDown);
  root.addEventListener('pointermove', onPointerMove);
  root.addEventListener('pointerup', onPointerUp);
  root.addEventListener('pointercancel', onPointerCancel);
  root.addEventListener('keydown', onKeyDown);
  root.addEventListener('click', onClick);

  window.Puzzle = {
    start: start,
    reset: reset
  };
})();
