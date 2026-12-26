/* 크레용 스케치북 — 그림판 엔진 (미션·자유 그리기 공통) */
(function () {
  'use strict';

  const W = 1000, H = 640;
  const SIZES = {
    pencil: { thin: 3, mid: 8, thick: 18 },
    eraser: { thin: 14, mid: 28, thick: 52 },
    shape: { thin: 3, mid: 7, thick: 14 },
    text: { thin: 26, mid: 40, thick: 62 },
  };
  const COLORS = [
    ['빨강', '#e8392f'], ['주황', '#f5862b'], ['노랑', '#f9cf2c'], ['연두', '#9ccc3c'],
    ['초록', '#2f9e4f'], ['하늘', '#46b3e6'], ['파랑', '#2f5fd0'], ['보라', '#8b4fc7'],
    ['분홍', '#f27fb0'], ['갈색', '#8a5a33'], ['검정', '#2b2b2b'], ['하양', '#ffffff'],
  ];
  const SIZE_NAMES = { thin: '얇게', mid: '보통', thick: '두껍게' };

  const S = 'stroke="#4b3424" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" fill="none"';
  const ICONS = {
    pencil: `<svg viewBox="0 0 24 24"><path d="M4.5 19.5l1.1-4.4L16.2 4.5a2 2 0 0 1 2.8 0l.5.5a2 2 0 0 1 0 2.8L8.9 18.4z" fill="#f9cf2c" ${S.replace('fill="none"', '')}/><path d="M4.5 19.5l1.1-4.4 3.3 3.3z" fill="#f6dcb4" ${S.replace('fill="none"', '')}/><path d="M14.6 6.1l3.3 3.3" ${S}/><path d="M4.5 19.5l.5-1.9 1.4 1.4z" fill="#4b3424"/></svg>`,
    eraser: `<svg viewBox="0 0 24 24"><path d="M3.6 14.6l7.2-7.2 6.4 6.4-5.4 5.4H8.6z" fill="#f7a8b8" ${S.replace('fill="none"', '')}/><path d="M10.8 7.4l3-3a1.5 1.5 0 0 1 2.1 0l4.3 4.3a1.5 1.5 0 0 1 0 2.1l-3 3z" fill="#86bde8" ${S.replace('fill="none"', '')}/><path d="M12.5 20h8" ${S}/></svg>`,
    line: `<svg viewBox="0 0 24 24"><path d="M5.5 18.5l13-13" ${S} stroke-width="2.4"/><circle cx="5.5" cy="18.5" r="1.9" fill="#e8392f"/><circle cx="18.5" cy="5.5" r="1.9" fill="#2f5fd0"/></svg>`,
    rect: `<svg viewBox="0 0 24 24"><rect x="4" y="6" width="16" height="12" rx="1.6" ${S} stroke-width="2.2"/></svg>`,
    ellipse: `<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="7.6" ${S} stroke-width="2.2"/></svg>`,
    fill: `<svg viewBox="0 0 24 24"><path d="M4.6 11.2l6.1-6.1 7.1 7.1-5.6 5.6a1.6 1.6 0 0 1-2.2 0l-5.4-5.4a.9.9 0 0 1 0-1.2z" fill="#bfe3da" ${S.replace('fill="none"', '')}/><path d="M4.8 11.4h12.8" ${S}/><path d="M19.6 14.2s-1.9 2.4-1.9 3.6a1.9 1.9 0 0 0 3.8 0c0-1.2-1.9-3.6-1.9-3.6z" fill="#46b3e6" ${S.replace('fill="none"', '')} stroke-width="1.4"/></svg>`,
    text: `<svg viewBox="0 0 24 24"><path d="M5.5 6h13M12 6v13M9.2 19h5.6" ${S} stroke-width="2.4"/></svg>`,
    undo: `<svg viewBox="0 0 24 24"><path d="M9 6.5L4.8 10.7 9 14.9" ${S} stroke-width="2.2"/><path d="M5 10.7h9.2a4.8 4.8 0 0 1 0 9.6H12" ${S} stroke-width="2.2"/></svg>`,
    redo: `<svg viewBox="0 0 24 24"><path d="M15 6.5l4.2 4.2-4.2 4.2" ${S} stroke-width="2.2"/><path d="M19 10.7H9.8a4.8 4.8 0 0 0 0 9.6H12" ${S} stroke-width="2.2"/></svg>`,
    clear: `<svg viewBox="0 0 24 24"><path d="M5 7h14M9.5 7V5h5v2M7 7l1 13h8l1-13" ${S} stroke-width="2"/><path d="M10.3 11v5.5M13.7 11v5.5" ${S}/></svg>`,
    save: `<svg viewBox="0 0 24 24"><path d="M12 4v11M7.5 10.5L12 15l4.5-4.5" ${S} stroke-width="2.3"/><path d="M5 19.5h14" ${S} stroke-width="2.3"/></svg>`,
  };
  const TOOLS = [
    ['pencil', '연필'], ['eraser', '지우개'], ['line', '직선'], ['rect', '네모'],
    ['ellipse', '동그라미'], ['fill', '채우기'], ['text', '글자'],
  ];
  const ACTIONS = [['undo', '되돌리기'], ['redo', '다시 하기'], ['clear', '모두 지우기']];
  // 제미나이로 그린 만화풍 아이콘으로 바꾸기
  ['pencil', 'eraser', 'line', 'rect', 'ellipse', 'fill', 'text', 'undo', 'redo', 'clear', 'save', 'home']
    .forEach(k => { ICONS[k] = `<img class="ico" src="img/tools/${k}.png" alt="" draggable="false">`; });

  function hexToRgb(h) { const n = parseInt(h.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; }

  function crayonSVG(c) {
    const edge = c === '#ffffff' ? 'stroke="#cdbfae" stroke-width="1.5"' : '';
    return `<svg viewBox="0 0 40 120" aria-hidden="true">
      <path d="M11.5 24 L17 6 Q20 1 23 6 L28.5 24 Z" fill="${c}" ${edge}/>
      <rect x="8" y="22" width="24" height="96" rx="4" fill="${c}" ${edge}/>
      <rect x="8" y="40" width="24" height="64" fill="rgba(255,255,255,.38)"/>
      <path d="M8 46h24M8 98h24" stroke="rgba(60,35,20,.22)" stroke-width="2"/>
      <path d="M14 27v86" stroke="rgba(255,255,255,.5)" stroke-width="3" stroke-linecap="round"/>
    </svg>`;
  }

  function create(opts) {
    const stage = opts.stage;
    stage.innerHTML = '<canvas class="c-draw"></canvas><canvas class="c-guide"></canvas><canvas class="c-preview"></canvas>';
    const [draw, guide, preview] = stage.querySelectorAll('canvas');
    [draw, guide, preview].forEach(c => { c.width = W; c.height = H; });
    const ctx = draw.getContext('2d', { willReadFrequently: true });
    const gctx = guide.getContext('2d');
    const pctx = preview.getContext('2d');

    const st = { tool: 'pencil', color: COLORS[0][1], colorName: COLORS[0][0], size: 'mid' };
    const listeners = [];
    let history = [], hIdx = -1;
    let baseline = null;
    let drawing = null;
    let textBox = null;
    let hover = null;

    function emit(type, detail) { listeners.forEach(fn => fn(type, detail || {})); }

    function snapshot() {
      history = history.slice(0, hIdx + 1);
      history.push(ctx.getImageData(0, 0, W, H));
      if (history.length > 24) history.shift();
      hIdx = history.length - 1;
      emit('history', { canUndo: hIdx > 0, canRedo: false });
    }

    function reset(base) {
      baseline = base || null;
      ctx.globalCompositeOperation = 'source-over';
      ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, W, H);
      if (baseline) { ctx.save(); baseline(ctx); ctx.restore(); }
      history = []; hIdx = -1; snapshot();
      gctx.clearRect(0, 0, W, H);
      pctx.clearRect(0, 0, W, H);
      cancelText();
    }

    function toCanvas(e) {
      const r = draw.getBoundingClientRect();
      return { x: (e.clientX - r.left) * W / r.width, y: (e.clientY - r.top) * H / r.height };
    }

    function strokeStyle(c, tool) {
      c.lineCap = 'round'; c.lineJoin = 'round';
      if (tool === 'eraser') { c.strokeStyle = '#fff'; c.lineWidth = SIZES.eraser[st.size]; }
      else if (tool === 'pencil') { c.strokeStyle = st.color; c.lineWidth = SIZES.pencil[st.size]; }
      else { c.strokeStyle = st.color; c.lineWidth = SIZES.shape[st.size]; }
    }

    function shapePath(c, kind, a, b, square) {
      let x2 = b.x, y2 = b.y;
      if (square && kind !== 'line') {
        const d = Math.max(Math.abs(x2 - a.x), Math.abs(y2 - a.y));
        x2 = a.x + Math.sign(x2 - a.x || 1) * d; y2 = a.y + Math.sign(y2 - a.y || 1) * d;
      }
      c.beginPath();
      if (kind === 'line') { c.moveTo(a.x, a.y); c.lineTo(x2, y2); }
      else if (kind === 'rect') { c.rect(Math.min(a.x, x2), Math.min(a.y, y2), Math.abs(x2 - a.x), Math.abs(y2 - a.y)); }
      else { c.ellipse((a.x + x2) / 2, (a.y + y2) / 2, Math.abs(x2 - a.x) / 2, Math.abs(y2 - a.y) / 2, 0, 0, Math.PI * 2); }
      c.stroke();
      return { x2, y2 };
    }

    function drawCursor() {
      pctx.clearRect(0, 0, W, H);
      if (!hover || drawing) return;
      if (st.tool === 'pencil' || st.tool === 'eraser') {
        const r = (st.tool === 'eraser' ? SIZES.eraser[st.size] : SIZES.pencil[st.size]) / 2;
        pctx.beginPath(); pctx.arc(hover.x, hover.y, Math.max(r, 2), 0, Math.PI * 2);
        if (st.tool === 'eraser') { pctx.fillStyle = 'rgba(255,255,255,.75)'; pctx.fill(); pctx.strokeStyle = '#8a6a50'; pctx.lineWidth = 1.5; pctx.stroke(); }
        else { pctx.fillStyle = st.color; pctx.fill(); if (st.color === '#ffffff') { pctx.strokeStyle = '#bbb'; pctx.lineWidth = 1; pctx.stroke(); } }
      }
    }

    // ---------- 채우기 ----------
    function floodFill(x0, y0, hex) {
      x0 = Math.floor(x0); y0 = Math.floor(y0);
      if (x0 < 0 || y0 < 0 || x0 >= W || y0 >= H) return false;
      const img = ctx.getImageData(0, 0, W, H), d = img.data;
      const [r, g, b] = hexToRgb(hex);
      const i0 = (y0 * W + x0) * 4;
      const sr = d[i0], sg = d[i0 + 1], sb = d[i0 + 2];
      if (Math.abs(sr - r) + Math.abs(sg - g) + Math.abs(sb - b) < 12) return false;
      const TOL = 110;
      const seen = new Uint8Array(W * H);
      const match = p => { const i = p * 4; return Math.abs(d[i] - sr) + Math.abs(d[i + 1] - sg) + Math.abs(d[i + 2] - sb) <= TOL; };
      const paint = p => { const i = p * 4; d[i] = r; d[i + 1] = g; d[i + 2] = b; d[i + 3] = 255; };
      const filled = [];
      const stack = [x0, y0];
      while (stack.length) {
        const cy = stack.pop(); let cx = stack.pop();
        let p = cy * W + cx;
        if (seen[p] || !match(p)) continue;
        while (cx > 0 && !seen[p - 1] && match(p - 1)) { cx--; p--; }
        let up = false, down = false;
        while (cx < W && !seen[p] && match(p)) {
          seen[p] = 1; filled.push(p);
          if (cy > 0) { const q = p - W; if (!seen[q] && match(q)) { if (!up) { stack.push(cx, cy - 1); up = true; } } else up = false; }
          if (cy < H - 1) { const q = p + W; if (!seen[q] && match(q)) { if (!down) { stack.push(cx, cy + 1); down = true; } } else down = false; }
          cx++; p++;
        }
      }
      // 가장자리 반투명 테두리까지 한 칸 더 칠하기 (하얀 띠 방지)
      const edge = [];
      for (const p of filled) {
        const x = p % W;
        for (const q of [p - 1, p + 1, p - W, p + W]) {
          if (q < 0 || q >= W * H || seen[q]) continue;
          if ((q === p - 1 && x === 0) || (q === p + 1 && x === W - 1)) continue;
          const i = q * 4, lum = d[i] + d[i + 1] + d[i + 2];
          if (lum > 330) { seen[q] = 2; edge.push(q); }
        }
      }
      filled.forEach(paint); edge.forEach(paint);
      ctx.putImageData(img, 0, 0);
      return filled.length;
    }

    // ---------- 글자 ----------
    function cancelText() { if (textBox) { textBox.remove(); textBox = null; } }
    function commitText() {
      if (!textBox) return;
      const t = textBox.value.trim();
      const { x, y, px, color } = textBox._info;
      cancelText();
      if (!t) return;
      ctx.fillStyle = color; ctx.textBaseline = 'top';
      ctx.font = `800 ${px}px Pretendard, 'Malgun Gothic', sans-serif`;
      ctx.fillText(t, x, y);
      snapshot();
      emit('text', { text: t, x, y, color });
    }
    function openText(pt) {
      commitText();
      const r = draw.getBoundingClientRect();
      const k = r.width / W;
      const px = SIZES.text[st.size];
      const inp = document.createElement('input');
      inp.className = 'text-input'; inp.type = 'text'; inp.maxLength = 30;
      inp.placeholder = '글자를 쓰고 Enter';
      inp.style.left = (pt.x * k) + 'px'; inp.style.top = (pt.y * k) + 'px';
      inp.style.fontSize = (px * k) + 'px'; inp.style.color = st.color === '#ffffff' ? '#999' : st.color;
      inp._info = { x: pt.x, y: pt.y, px, color: st.color };
      inp.addEventListener('keydown', e => {
        if (e.key === 'Enter') { e.preventDefault(); commitText(); }
        if (e.key === 'Escape') { cancelText(); }
        e.stopPropagation();
      });
      stage.appendChild(inp); textBox = inp;
      setTimeout(() => inp.focus(), 0);
    }

    // ---------- 마우스 ----------
    stage.addEventListener('pointerdown', e => {
      if (e.button !== 0 || e.target.classList.contains('text-input')) return;
      const pt = toCanvas(e);
      if (st.tool === 'text') { e.preventDefault(); if (textBox) { commitText(); return; } openText(pt); return; }
      commitText();
      if (st.tool === 'fill') {
        const n = floodFill(pt.x, pt.y, st.color);
        if (n) { snapshot(); emit('fill', { x: pt.x, y: pt.y, color: st.color, colorName: st.colorName }); }
        return;
      }
      try { stage.setPointerCapture(e.pointerId); } catch (err) { /* 무시 */ }
      drawing = { tool: st.tool, start: pt, last: pt, points: [pt], len: 0 };
      if (st.tool === 'pencil' || st.tool === 'eraser') {
        strokeStyle(ctx, st.tool);
        ctx.beginPath(); ctx.moveTo(pt.x, pt.y); ctx.lineTo(pt.x + 0.01, pt.y); ctx.stroke();
      }
      pctx.clearRect(0, 0, W, H);
    });
    stage.addEventListener('pointermove', e => {
      const pt = toCanvas(e);
      hover = pt;
      if (!drawing) { drawCursor(); return; }
      if (drawing.tool === 'pencil' || drawing.tool === 'eraser') {
        strokeStyle(ctx, drawing.tool);
        ctx.beginPath(); ctx.moveTo(drawing.last.x, drawing.last.y); ctx.lineTo(pt.x, pt.y); ctx.stroke();
        drawing.len += Math.hypot(pt.x - drawing.last.x, pt.y - drawing.last.y);
        drawing.last = pt; drawing.points.push(pt);
        if (drawing.tool === 'eraser') {
          pctx.clearRect(0, 0, W, H);
          pctx.beginPath(); pctx.arc(pt.x, pt.y, SIZES.eraser[st.size] / 2, 0, Math.PI * 2);
          pctx.strokeStyle = '#8a6a50'; pctx.lineWidth = 1.5; pctx.stroke();
        }
      } else {
        drawing.last = pt;
        pctx.clearRect(0, 0, W, H);
        strokeStyle(pctx, drawing.tool);
        shapePath(pctx, drawing.tool, drawing.start, pt, e.shiftKey);
      }
    });
    const finish = e => {
      if (!drawing) return;
      const d = drawing; drawing = null;
      const pt = e && e.clientX != null ? toCanvas(e) : d.last;
      pctx.clearRect(0, 0, W, H);
      if (d.tool === 'pencil' || d.tool === 'eraser') {
        snapshot();
        emit('stroke', { tool: d.tool, color: st.color, colorName: st.colorName, size: st.size, points: d.points, len: d.len });
      } else {
        if (Math.hypot(pt.x - d.start.x, pt.y - d.start.y) < 6) { drawCursor(); return; }
        strokeStyle(ctx, d.tool);
        const end = shapePath(ctx, d.tool, d.start, pt, e && e.shiftKey);
        snapshot();
        emit('shape', { kind: d.tool, x1: d.start.x, y1: d.start.y, x2: end.x2, y2: end.y2, color: st.color, colorName: st.colorName, size: st.size });
      }
      drawCursor();
    };
    stage.addEventListener('pointerup', finish);
    stage.addEventListener('pointercancel', finish);
    stage.addEventListener('pointerleave', () => { hover = null; if (!drawing) pctx.clearRect(0, 0, W, H); });

    // ---------- 동작 ----------
    function undo() {
      commitText();
      if (hIdx <= 0) return false;
      hIdx--; ctx.putImageData(history[hIdx], 0, 0);
      emit('undo', {}); emit('history', { canUndo: hIdx > 0, canRedo: hIdx < history.length - 1 });
      return true;
    }
    function redo() {
      if (hIdx >= history.length - 1) return false;
      hIdx++; ctx.putImageData(history[hIdx], 0, 0);
      emit('redo', {}); emit('history', { canUndo: hIdx > 0, canRedo: hIdx < history.length - 1 });
      return true;
    }
    function clearAll() {
      commitText();
      ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, W, H);
      if (baseline) { ctx.save(); baseline(ctx); ctx.restore(); }
      snapshot(); emit('clear', {});
    }
    function save(name) {
      commitText();
      const a = document.createElement('a');
      a.download = (name || '내 그림') + '.png';
      a.href = draw.toDataURL('image/png');
      document.body.appendChild(a); a.click(); a.remove();
      emit('save', {});
    }

    function setTool(t) { commitText(); st.tool = t; stage.dataset.tool = t; emit('tool', { tool: t }); drawCursor(); }
    function setColor(hex) { st.color = hex; st.colorName = (COLORS.find(c => c[1] === hex) || ['', ''])[0]; emit('color', { color: hex, name: st.colorName }); }
    function setSize(s) { st.size = s; emit('size', { size: s }); drawCursor(); }

    document.addEventListener('keydown', e => {
      if (e.target && /INPUT|TEXTAREA/.test(e.target.tagName)) return;
      const k = e.key.toLowerCase();
      if ((e.ctrlKey || e.metaKey) && k === 'z') { e.preventDefault(); e.shiftKey ? redo() : undo(); }
      else if ((e.ctrlKey || e.metaKey) && k === 'y') { e.preventDefault(); redo(); }
      else if ((e.ctrlKey || e.metaKey) && k === 's') { e.preventDefault(); save(); }
    });

    // 크기 맞추기: 남는 자리 안에서 1000:640 비율 유지
    function fit() {
      const box = stage.parentElement.getBoundingClientRect();
      const pad = 0;
      const w = Math.min(box.width - pad, (box.height - pad) * W / H);
      stage.style.width = Math.floor(w) + 'px';
      stage.style.height = Math.floor(w * H / W) + 'px';
    }
    window.addEventListener('resize', fit);
    fit();

    reset();
    stage.dataset.tool = st.tool;

    return {
      W, H, ctx, gctx, draw, guide, state: st,
      on: fn => listeners.push(fn),
      reset, undo, redo, clearAll, save, setTool, setColor, setSize, fit,
      pixel(x, y) { const d = ctx.getImageData(Math.round(x), Math.round(y), 1, 1).data; return [d[0], d[1], d[2]]; },
      image() { return ctx.getImageData(0, 0, W, H); },
    };
  }

  // ---------- 도구 상자·크레용 만들기 ----------
  function buildUI(p, el) {
    if (el.tools) {
      el.tools.innerHTML = TOOLS.map(([k, n]) => `<button type="button" class="tool" data-tool="${k}" title="${n}">${ICONS[k]}<span>${n}</span></button>`).join('')
        + ACTIONS.map(([k, n]) => `<button type="button" class="tool act" data-act="${k}" title="${n}">${ICONS[k]}<span>${n}</span></button>`).join('');
      el.tools.addEventListener('click', e => {
        const b = e.target.closest('button'); if (!b) return;
        if (b.dataset.tool) p.setTool(b.dataset.tool);
        if (b.dataset.act === 'undo') p.undo();
        if (b.dataset.act === 'redo') p.redo();
        if (b.dataset.act === 'clear') p.clearAll();
      });
    }
    if (el.sizes) {
      el.sizes.innerHTML = ['thin', 'mid', 'thick'].map(s => `<button type="button" class="size" data-size="${s}"><i style="--d:${({ thin: 5, mid: 11, thick: 19 })[s]}px"></i><span>${SIZE_NAMES[s]}</span></button>`).join('');
      el.sizes.addEventListener('click', e => { const b = e.target.closest('button'); if (b) p.setSize(b.dataset.size); });
    }
    if (el.palette) {
      el.palette.innerHTML = COLORS.map(([n, c], i) => `<button type="button" class="crayon" data-color="${c}" title="${n}" aria-label="${n}"><img src="img/crayons/${i}.png" alt="" draggable="false"></button>`).join('');
      el.palette.addEventListener('click', e => { const b = e.target.closest('button'); if (b) p.setColor(b.dataset.color); });
    }
    if (el.save) el.save.addEventListener('click', () => p.save());
    const sync = () => {
      const s = p.state;
      if (el.tools) el.tools.querySelectorAll('[data-tool]').forEach(b => b.classList.toggle('on', b.dataset.tool === s.tool));
      if (el.sizes) el.sizes.querySelectorAll('[data-size]').forEach(b => b.classList.toggle('on', b.dataset.size === s.size));
      if (el.palette) el.palette.querySelectorAll('[data-color]').forEach(b => b.classList.toggle('on', b.dataset.color === s.color));
      if (el.swatch) { el.swatch.style.background = s.color; }
      if (el.swatchName) el.swatchName.textContent = s.colorName;
    };
    p.on((t, d) => {
      if (t === 'tool' || t === 'size' || t === 'color') sync();
      if (t === 'history' && el.tools) {
        const u = el.tools.querySelector('[data-act="undo"]'), r = el.tools.querySelector('[data-act="redo"]');
        u.disabled = !d.canUndo; r.disabled = !d.canRedo;
      }
    });
    sync();
    const u = el.tools && el.tools.querySelector('[data-act="undo"]'); if (u) u.disabled = true;
    const r = el.tools && el.tools.querySelector('[data-act="redo"]'); if (r) r.disabled = true;
  }

  window.Paint = { create, buildUI, ICONS, TOOLS, COLORS, SIZES, SIZE_NAMES, W, H };
})();
