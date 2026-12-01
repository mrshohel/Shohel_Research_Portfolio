(() => {
  const canvas = document.getElementById('helix');
  const button = canvas.closest('button');
  const logo = document.querySelector('.dna-switch');
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const pairs = ['AT', 'GC', 'TA', 'CG', 'AT', 'CG', 'GC', 'TA', 'AT', 'GC', 'CG', 'TA', 'GC', 'AT', 'CG', 'TA', 'AT', 'GC'];
  const tilt = -Math.PI / 7;
  const cos = Math.cos(tilt);
  const sin = Math.sin(tilt);
  let angle = 0.55;
  let frame = 0;
  let last = 0;
  let remainingTurn = 0;
  let onscreen = false;
  let drag = null;
  let wasDragged = false;

  function point(t, strand) {
    const phase = t * Math.PI * 4.6 + angle + strand * Math.PI;
    const depth = Math.sin(phase);
    const scale = 1 + depth * 0.16;
    const x = (t - 0.5) * 568 * scale;
    const y = Math.cos(phase) * 79 * scale;
    return { x: 400 + x * cos - y * sin, y: 255 + x * sin + y * cos, depth };
  }

  function draw() {
    ctx.clearRect(0, 0, 800, 510);
    const elements = [];
    function line(from, to, paint, width) {
      ctx.strokeStyle = paint;
      ctx.lineWidth = width;
      ctx.beginPath();
      ctx.moveTo(from.x, from.y);
      ctx.lineTo(to.x, to.y);
      ctx.stroke();
    }
    ctx.lineCap = 'round';

    // Draw from back to front so strand crossings remain readable as the helix turns.
    for (const strand of [0, 1]) {
      let from = point(0, strand);
      for (let i = 1; i <= 144; i++) {
        const to = point(i / 144, strand);
        elements.push({ from, to, strand, depth: (from.depth + to.depth) / 2 });
        from = to;
      }
    }
    pairs.forEach((pair, i) => {
      const t = (i + 0.5) / pairs.length;
      const from = point(t, 0);
      const to = point(t, 1);
      elements.push({ from, to, pair, depth: 0 });
    });
    elements.sort((a, b) => a.depth - b.depth);

    for (const { from, to, strand, pair, depth } of elements) {
      if (pair) {
        line(from, to, '#5b918c', 2.6);
        const width = Math.hypot(from.x - to.x, from.y - to.y);
        if (width < 37) continue;
        const x = (from.x + to.x) / 2;
        const y = (from.y + to.y) / 2;
        const labelWidth = 34;
        ctx.fillStyle = '#14353e';
        ctx.beginPath();
        ctx.roundRect(x - labelWidth / 2, y - 9, labelWidth, 18, 7);
        ctx.fill();
        ctx.fillStyle = pair.includes('A') ? '#ffe4aa' : '#a9e5d3';
        ctx.font = '600 12px system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(pair[0] + '–' + pair[1], x, y);
      } else {
        const lit = (depth + 1) / 2;
        const hue = strand === 0 ? 164 : 41;
        line(from, to, `hsl(${hue} ${32 + lit * 36}% ${27 + lit * 52}%)`, 4 + lit * 5);
      }
    }
  }

  function tick(now) {
    frame = 0;
    if (!onscreen || document.hidden || motion.matches || drag) return;
    if (!last) last = now;
    const elapsed = now - last;
    if (elapsed >= 32) {
      last = now;
      const dt = Math.min(elapsed, 60);
      const turn = Math.min(remainingTurn, dt * 0.004);
      remainingTurn -= turn;
      angle += dt * Math.PI * 2 / 36000 + turn;
      draw();
    }
    frame = requestAnimationFrame(tick);
  }

  function sync() {
    cancelAnimationFrame(frame);
    frame = 0;
    last = 0;
    if (onscreen && !document.hidden && !motion.matches && !drag) {
      frame = requestAnimationFrame(tick);
    }
  }

  function turn() {
    if (motion.matches || !onscreen) {
      angle += Math.PI / 3;
      draw();
    } else {
      remainingTurn = Math.PI / 3;
    }
  }

  button.addEventListener('pointerdown', event => {
    if (event.button !== 0) return;
    wasDragged = false;
    if (event.pointerType === 'touch') return;
    drag = { id: event.pointerId, x: event.clientX, startingAngle: angle };
    button.setPointerCapture(event.pointerId);
    sync();
  });
  button.addEventListener('pointermove', event => {
    if (event.pointerId !== drag?.id) return;
    const distance = event.clientX - drag.x;
    if (Math.abs(distance) > 3) wasDragged = true;
    if (wasDragged) {
      angle = drag.startingAngle + distance * 0.018;
      draw();
    }
  });
  button.addEventListener('lostpointercapture', () => {
    drag = null;
    sync();
  });
  button.addEventListener('click', event => {
    if (!wasDragged || event.detail === 0) turn();
    wasDragged = false;
  });
  logo?.addEventListener('click', () => {
    turn();
    if (!motion.matches) logo.animate(
      [{ transform: 'rotateY(0)' }, { transform: 'rotateY(360deg)' }],
      { duration: 850, easing: 'ease-in-out' }
    );
  });

  draw();
  new IntersectionObserver(([entry]) => {
    onscreen = entry.isIntersecting;
    sync();
  }).observe(canvas);
  motion.addEventListener('change', sync);
  document.addEventListener('visibilitychange', sync);
})();
