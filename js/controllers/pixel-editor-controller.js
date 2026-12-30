// CONTROLLER: the small pixel editor in the "Try it" section, a nod to PixelForge AI.
// Plain canvas, no libraries. Works with mouse, touch and keyboard
// (arrow keys move, Space or Enter draws).
(function pixelEditorController() {
  const canvas = document.getElementById('pixel-canvas');
  if (!canvas) return;

  const SIZE = 16;
  const CELL = canvas.width / SIZE;
  const COLORS = [
    ['Teal', '#1db596'], ['Deep teal', '#0e7f74'], ['Mint', '#8debc4'], ['Night', '#17323a'],
    ['White', '#ffffff'], ['Black', '#111114'], ['Blue', '#0a84ff'], ['Purple', '#8e5cf7'],
    ['Pink', '#ff5c93'], ['Red', '#e5383b'], ['Orange', '#ff9f0a'], ['Yellow', '#ffd60a'],
  ];
  const SLIME_KEY = { g: '#1db596', d: '#0e7f74', l: '#8debc4', k: '#17323a', w: '#ffffff', b: '#111114' };
  const SLIME = [
    '................',
    '................',
    '.....kkkkkk.....',
    '...kkllllggkk...',
    '..kllllgggggdk..',
    '..kllggggggggk..',
    '.kllgggggggggdk.',
    '.klgggggggggggk.',
    '.kggwbggggwbggk.',
    '.kggbbggggbbgdk.',
    '.kgggggkkgggddk.',
    '.kgggggggggdddk.',
    '.kdggggggggdddk.',
    '..kddddddddddk..',
    '...kkkkkkkkkk...',
    '................',
  ].join('').split('').map((key) => SLIME_KEY[key] || null);

  const context = canvas.getContext('2d');
  const previews = document.querySelectorAll('[data-pixel-preview]');
  const palette = document.getElementById('pixel-palette');
  const status = document.getElementById('pixel-status');
  const toolButtons = document.querySelectorAll('[data-pixel-tool]');
  const mirrorButton = document.getElementById('pixel-mirror');
  const undoButton = document.getElementById('pixel-undo');

  let pixels = new Array(SIZE * SIZE).fill(null);
  let history = [];
  let color = COLORS[0][1];
  let tool = 'draw';
  let mirror = false;
  let cursor = null; // shown only while the keyboard is in use
  let last = null;
  let intro = null;

  function render() {
    context.clearRect(0, 0, canvas.width, canvas.height);
    pixels.forEach((value, i) => {
      if (!value) return;
      context.fillStyle = value;
      context.fillRect((i % SIZE) * CELL, Math.floor(i / SIZE) * CELL, CELL, CELL);
    });
    context.fillStyle = 'rgba(0, 0, 0, .1)';
    for (let line = 1; line < SIZE; line += 1) {
      context.fillRect(line * CELL, 0, 1, canvas.height);
      context.fillRect(0, line * CELL, canvas.width, 1);
    }
    if (cursor) {
      context.lineWidth = 4;
      context.strokeStyle = '#0a84ff';
      context.strokeRect(cursor.x * CELL + 2, cursor.y * CELL + 2, CELL - 4, CELL - 4);
    }
    previews.forEach((preview) => {
      const small = preview.getContext('2d');
      small.clearRect(0, 0, SIZE, SIZE);
      pixels.forEach((value, i) => {
        if (!value) return;
        small.fillStyle = value;
        small.fillRect(i % SIZE, Math.floor(i / SIZE), 1, 1);
      });
    });
    undoButton.disabled = history.length === 0;
  }

  function remember() {
    history.push(pixels.slice());
    if (history.length > 60) history.shift();
  }

  function finishIntro() {
    if (!intro) return;
    cancelAnimationFrame(intro);
    intro = null;
    pixels = SLIME.slice();
  }

  function setPixel(x, y) {
    if (x < 0 || y < 0 || x >= SIZE || y >= SIZE) return;
    const value = tool === 'erase' ? null : color;
    pixels[y * SIZE + x] = value;
    if (mirror) pixels[y * SIZE + (SIZE - 1 - x)] = value;
  }

  function fillFrom(x, y) {
    const target = pixels[y * SIZE + x];
    if (target === color) return;
    const queue = [[x, y]];
    while (queue.length) {
      const [cx, cy] = queue.pop();
      const inside = cx >= 0 && cy >= 0 && cx < SIZE && cy < SIZE;
      if (inside && pixels[cy * SIZE + cx] === target) {
        pixels[cy * SIZE + cx] = color;
        queue.push([cx + 1, cy], [cx - 1, cy], [cx, cy + 1], [cx, cy - 1]);
      }
    }
  }

  // Joins the last point to this one, so quick strokes leave no gaps.
  function strokeTo(point) {
    const from = last || point;
    const steps = Math.max(Math.abs(point.x - from.x), Math.abs(point.y - from.y), 1);
    for (let i = 0; i <= steps; i += 1) {
      setPixel(
        Math.round(from.x + ((point.x - from.x) * i) / steps),
        Math.round(from.y + ((point.y - from.y) * i) / steps),
      );
    }
    last = point;
  }

  function pointFrom(event) {
    const box = canvas.getBoundingClientRect();
    return {
      x: Math.floor(((event.clientX - box.left) / box.width) * SIZE),
      y: Math.floor(((event.clientY - box.top) / box.height) * SIZE),
    };
  }

  function apply(point) {
    finishIntro();
    remember();
    if (tool === 'fill') fillFrom(point.x, point.y);
    else strokeTo(point);
    render();
  }

  canvas.addEventListener('pointerdown', (event) => {
    if (event.button !== 0) return;
    canvas.setPointerCapture(event.pointerId);
    cursor = null;
    last = null;
    const point = pointFrom(event);
    point.x = Math.min(SIZE - 1, Math.max(0, point.x));
    point.y = Math.min(SIZE - 1, Math.max(0, point.y));
    apply(point);
  });
  canvas.addEventListener('pointermove', (event) => {
    if (!last || tool === 'fill') return;
    strokeTo(pointFrom(event));
    render();
  });
  ['pointerup', 'pointercancel'].forEach((type) => canvas.addEventListener(type, () => { last = null; }));

  const MOVES = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };
  canvas.addEventListener('keydown', (event) => {
    if (MOVES[event.key]) {
      event.preventDefault();
      const [dx, dy] = MOVES[event.key];
      cursor = cursor || { x: 7, y: 7 };
      cursor = { x: (cursor.x + dx + SIZE) % SIZE, y: (cursor.y + dy + SIZE) % SIZE };
      status.textContent = `Column ${cursor.x + 1}, row ${cursor.y + 1}`;
      render();
    } else if (event.key === ' ' || event.key === 'Enter') {
      event.preventDefault();
      cursor = cursor || { x: 7, y: 7 };
      last = null;
      apply(cursor);
      last = null;
    } else if (event.key.toLowerCase() === 'z' && (event.ctrlKey || event.metaKey)) {
      event.preventDefault();
      undoButton.click();
    }
  });
  canvas.addEventListener('blur', () => { cursor = null; render(); });

  function selectTool(name) {
    tool = name;
    toolButtons.forEach((button) => button.setAttribute('aria-pressed', String(button.dataset.pixelTool === name)));
  }
  toolButtons.forEach((button) => button.addEventListener('click', () => selectTool(button.dataset.pixelTool)));

  COLORS.forEach(([name, value], i) => {
    const swatch = document.createElement('button');
    swatch.type = 'button';
    swatch.style.setProperty('--swatch', value);
    swatch.setAttribute('aria-label', name);
    swatch.setAttribute('aria-pressed', String(i === 0));
    swatch.addEventListener('click', () => {
      color = value;
      if (tool === 'erase') selectTool('draw');
      palette.querySelectorAll('button').forEach((item) => item.setAttribute('aria-pressed', String(item === swatch)));
    });
    palette.appendChild(swatch);
  });

  mirrorButton.addEventListener('click', () => {
    mirror = !mirror;
    mirrorButton.setAttribute('aria-pressed', String(mirror));
  });
  undoButton.addEventListener('click', () => {
    if (!history.length) return;
    pixels = history.pop();
    render();
  });
  document.getElementById('pixel-clear').addEventListener('click', () => {
    finishIntro();
    remember();
    pixels = new Array(SIZE * SIZE).fill(null);
    render();
  });
  document.getElementById('pixel-save').addEventListener('click', () => {
    const output = document.createElement('canvas');
    output.width = 512;
    output.height = 512;
    const target = output.getContext('2d');
    pixels.forEach((value, i) => {
      if (!value) return;
      target.fillStyle = value;
      target.fillRect((i % SIZE) * 32, Math.floor(i / SIZE) * 32, 32, 32);
    });
    const link = document.createElement('a');
    link.href = output.toDataURL('image/png');
    link.download = 'pixel-art.png';
    link.click();
  });

  // The slime paints itself in, a few pixels at a time, when the editor first comes into view.
  function playIntro() {
    const order = SLIME.map((value, i) => i).filter((i) => SLIME[i]).sort(() => Math.random() - 0.5);
    const tick = () => {
      order.splice(0, 3).forEach((i) => { pixels[i] = SLIME[i]; });
      intro = order.length ? requestAnimationFrame(tick) : null;
      render();
    };
    intro = requestAnimationFrame(tick);
  }

  const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (still || !('IntersectionObserver' in window)) {
    pixels = SLIME.slice();
  } else {
    const observer = new IntersectionObserver((entries) => {
      if (!entries.some((entry) => entry.isIntersecting)) return;
      observer.disconnect();
      if (!history.length) playIntro();
    }, { threshold: 0.4 });
    observer.observe(canvas);
  }
  render();
}());
