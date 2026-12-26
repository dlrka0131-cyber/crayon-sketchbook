/* 크레용 스케치북 — 미션 11개 */
(function () {
  'use strict';
  const { W, H, ICONS } = Paint;
  const $ = id => document.getElementById(id);
  const KEY = 'crayonSketch.done';

  const P = Paint.create({ stage: $('stage') });
  $('saveBtn').innerHTML = ICONS.save + '저장하기';
  Paint.buildUI(P, { tools: $('tools'), sizes: $('sizes'), palette: $('palette'), swatch: $('swatch'), swatchName: $('swatchName'), save: $('saveBtn') });

  let log = [];
  P.on((t, d) => { if (/^(stroke|shape|fill|text|undo|redo|clear|save)$/.test(t)) log.push(Object.assign({ t }, d)); });

  // ---------- 도우미 ----------
  const RED = '#e8392f', YELLOW = '#f9cf2c', BLUE = '#2f5fd0';
  const rgb = h => { const n = parseInt(h.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; };
  function px(img, x, y) {
    x = Math.round(x); y = Math.round(y);
    if (x < 0 || y < 0 || x >= W || y >= H) return [255, 255, 255];
    const i = (y * W + x) * 4, d = img.data; return [d[i], d[i + 1], d[i + 2]];
  }
  const isInk = c => c[0] + c[1] + c[2] < 690;
  const near = hex => { const [r, g, b] = rgb(hex); return c => Math.abs(c[0] - r) + Math.abs(c[1] - g) + Math.abs(c[2] - b) < 130; };
  const greenish = c => c[1] > c[0] + 25 && c[1] > c[2];
  function coverage(img, pts, pred, rad = 11) {
    let hit = 0;
    for (const p of pts) {
      let ok = false;
      for (let dy = -rad; dy <= rad && !ok; dy += 3)
        for (let dx = -rad; dx <= rad && !ok; dx += 3)
          if (dx * dx + dy * dy <= rad * rad && pred(px(img, p.x + dx, p.y + dy))) ok = true;
      if (ok) hit++;
    }
    return hit / pts.length;
  }
  function inkCount(img, step = 4) {
    let n = 0;
    for (let y = 0; y < H; y += step) for (let x = 0; x < W; x += step) if (isInk(px(img, x, y))) n++;
    return n;
  }
  const seg = (a, b, n = 24) => Array.from({ length: n + 1 }, (_, i) => ({ x: a.x + (b.x - a.x) * i / n, y: a.y + (b.y - a.y) * i / n }));
  const arcPts = (cx, cy, r, a0, a1, n = 50) => Array.from({ length: n + 1 }, (_, i) => { const a = a0 + (a1 - a0) * i / n; return { x: cx + r * Math.cos(a), y: cy + r * Math.sin(a) }; });
  const rectPts = (x1, y1, x2, y2) => [...seg({ x: x1, y: y1 }, { x: x2, y: y1 }), ...seg({ x: x2, y: y1 }, { x: x2, y: y2 }), ...seg({ x: x2, y: y2 }, { x: x1, y: y2 }), ...seg({ x: x1, y: y2 }, { x: x1, y: y1 })];
  const count = (t, f) => log.filter(e => e.t === t && (!f || f(e))).length;

  // 안내선 그리기
  const g = P.gctx;
  function dotted(pts, color = 'rgba(120,150,185,.8)', width = 5) {
    g.save(); g.setLineDash([2, 13]); g.lineCap = 'round'; g.lineWidth = width; g.strokeStyle = color;
    g.beginPath(); pts.forEach((p, i) => i ? g.lineTo(p.x, p.y) : g.moveTo(p.x, p.y)); g.stroke(); g.restore();
  }
  function label(text, x, y, color = '#7a5c45', size = 22, align = 'center') {
    g.save(); g.font = `800 ${size}px Pretendard, sans-serif`; g.fillStyle = color; g.textAlign = align; g.textBaseline = 'middle'; g.fillText(text, x, y); g.restore();
  }
  function dot(x, y, color, r = 11) { g.save(); g.fillStyle = color; g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill(); g.restore(); }
  function star(x, y, r, color) {
    g.save(); g.fillStyle = color; g.beginPath();
    for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? r * .45 : r; g.lineTo(x + rr * Math.cos(a), y + rr * Math.sin(a)); }
    g.closePath(); g.fill(); g.restore();
  }

  const tool = k => ({ type: 'tool', k });
  const color = (hex, name) => ({ type: 'color', hex, name });
  const size = (k, name) => ({ type: 'size', k, name });

  // ---------- 미션 ----------
  const STAGES = ['', '마우스로 그리기', '고치기', '도형과 색칠', '완성하기'];

  const wave = Array.from({ length: 61 }, (_, i) => { const x = 170 + i * 11; return { x, y: 330 + 110 * Math.sin((x - 170) / 660 * Math.PI * 2) }; });
  const rainbow = [[RED, '빨강', 330], [YELLOW, '노랑', 260], [BLUE, '파랑', 190]].map(([c, n, r]) => ({ c, n, r, pts: arcPts(500, 560, r, Math.PI + .12, Math.PI * 2 - .12) }));
  const TRI = [{ x: 500, y: 110 }, { x: 230, y: 500 }, { x: 770, y: 500 }];
  const SCRIBBLES = [[120, 90], [740, 80], [110, 440], [760, 430], [270, 520]];
  let scribbleMasks = [];

  function scribblePath(c, ox, oy) {
    c.beginPath(); c.moveTo(ox, oy + 40);
    for (let i = 0; i < 9; i++) c.lineTo(ox + 14 + i * 15, oy + (i % 2 ? 6 : 82) - (i % 3) * 6);
    c.moveTo(ox + 10, oy + 20);
    for (let i = 0; i < 6; i++) c.lineTo(ox + 20 + i * 22, oy + (i % 2 ? 70 : 14));
  }
  function drawScribbles(c) { c.lineCap = 'round'; c.lineJoin = 'round'; c.lineWidth = 7; c.strokeStyle = '#555'; SCRIBBLES.forEach(([x, y]) => { scribblePath(c, x, y); c.stroke(); }); }
  function makeScribbleMasks() {
    scribbleMasks = SCRIBBLES.map(([x, y]) => {
      const cv = document.createElement('canvas'); cv.width = W; cv.height = H; const c = cv.getContext('2d');
      c.lineCap = 'round'; c.lineJoin = 'round'; c.lineWidth = 7; c.strokeStyle = '#000'; scribblePath(c, x, y); c.stroke();
      const d = c.getImageData(0, 0, W, H).data, pts = [];
      for (let yy = y - 10; yy < y + 100; yy += 3) for (let xx = x - 10; xx < x + 170; xx += 3) if (d[(yy * W + xx) * 4 + 3] > 160) pts.push({ x: xx, y: yy });
      return pts;
    });
  }
  function drawFlower(c) {
    c.lineCap = 'round';
    c.strokeStyle = '#3e9a4a'; c.lineWidth = 12; c.beginPath(); c.moveTo(500, 360); c.lineTo(500, 590); c.stroke();
    c.fillStyle = '#5bb35d';
    [[455, 500, -.6], [545, 470, .6]].forEach(([x, y, r]) => { c.beginPath(); c.ellipse(x, y, 44, 18, r, 0, Math.PI * 2); c.fill(); });
    c.fillStyle = '#f27fb0';
    for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3; c.beginPath(); c.arc(500 + 62 * Math.cos(a), 300 + 62 * Math.sin(a), 44, 0, Math.PI * 2); c.fill(); }
    c.fillStyle = '#f9cf2c'; c.beginPath(); c.arc(500, 300, 42, 0, Math.PI * 2); c.fill();
  }
  function drawApple(c) {
    c.lineCap = 'round'; c.lineJoin = 'round'; c.strokeStyle = '#3a2a20'; c.lineWidth = 7;
    c.beginPath(); c.moveTo(500, 225);
    c.bezierCurveTo(420, 175, 290, 205, 300, 345); c.bezierCurveTo(305, 475, 410, 565, 500, 525);
    c.bezierCurveTo(590, 565, 695, 475, 700, 345); c.bezierCurveTo(710, 205, 580, 175, 500, 225);
    c.closePath(); c.stroke();
    c.lineWidth = 9; c.beginPath(); c.moveTo(500, 222); c.quadraticCurveTo(498, 170, 522, 128); c.stroke();
    c.lineWidth = 6; c.beginPath(); c.ellipse(610, 140, 58, 26, -.45, 0, Math.PI * 2); c.stroke();
  }

  const MISSIONS = [
    { s: 1, title: '연필로 점선을 따라 그려요', use: [tool('pencil')],
      steps: ['도구에서 <b>연필</b>을 눌러요.', '<b>출발</b>에서 마우스 왼쪽 단추를 누른 채로 움직여요.', '<b>도착</b> 별까지 쭉 따라가요.'],
      tip: '단추에서 손을 떼면 선이 끊겨요. 끊겨도 괜찮으니 이어서 그리면 돼요.',
      setup() { dotted(wave); dot(wave[0].x, wave[0].y, '#5daa3b', 13); label('출발', wave[0].x, wave[0].y - 34, '#3f8326'); const e = wave[wave.length - 1]; star(e.x, e.y, 22, '#f4b400'); label('도착', e.x, e.y + 40, '#b07a00'); },
      check(img) {
        if (!count('stroke', e => e.tool === 'pencil')) return '연필을 고르고, 도화지 위에서 마우스 왼쪽 단추를 누른 채로 움직여 보세요.';
        const c = coverage(img, wave, isInk);
        return c >= .8 ? true : `점선의 ${Math.round(c * 100)}%를 따라 그렸어요. 출발부터 도착까지 끝까지 이어 그려 보세요.`;
      } },
    { s: 1, title: '세 가지 색으로 무지개를 그려요', use: [tool('pencil'), color(RED, '빨강'), color(YELLOW, '노랑'), color(BLUE, '파랑')],
      steps: ['왼쪽 크레용 상자에서 <b>빨강</b>을 골라 바깥 줄을 따라 그려요.', '<b>노랑</b>으로 바꿔서 가운데 줄을 그려요.', '<b>파랑</b>으로 바꿔서 안쪽 줄을 그려요.'],
      tip: '크레용을 누르면 옆으로 쏙 나와요. 그게 지금 고른 색이에요.',
      setup() { rainbow.forEach(r => { dotted(r.pts, r.c === YELLOW ? 'rgba(220,170,0,.75)' : r.c + 'aa'); const p = r.pts[0]; dot(p.x - 4, p.y + 44, r.c, 12); label(r.n, p.x - 4, p.y + 74, '#7a5c45', 18); }); },
      check(img) {
        const miss = rainbow.filter(r => coverage(img, r.pts, near(r.c), 12) < .6);
        if (!miss.length) return true;
        const m = miss[0];
        return `${m.n} 줄이 아직 덜 그려졌어요. 크레용 상자에서 ${m.n}을 고르고 ${m.n} 점선을 따라 그려요.`;
      } },
    { s: 1, title: '얇은 선과 두꺼운 선을 그어요', use: [tool('pencil'), size('thin', '얇게'), size('thick', '두껍게')],
      steps: ['<b>선 굵기</b>에서 <b>얇게</b>를 눌러 위 줄을 따라 그어요.', '<b>두껍게</b>로 바꿔서 아래 줄을 따라 그어요.'],
      tip: '굵기를 바꾸면 도화지 위의 동그란 연필 끝 크기도 바뀌어요.',
      setup() { dotted(seg({ x: 220, y: 220 }, { x: 820, y: 220 })); dotted(seg({ x: 220, y: 450 }, { x: 820, y: 450 })); label('얇게', 140, 220); label('두껍게', 140, 450); },
      check() {
        const fits = (e, y) => { const on = e.points.filter(p => Math.abs(p.y - y) < 38 && p.x > 190 && p.x < 850); if (on.length < e.points.length * .6 || on.length < 3) return false; const xs = on.map(p => p.x); return Math.max(...xs) - Math.min(...xs) >= 380; };
        const strokes = log.filter(e => e.t === 'stroke' && e.tool === 'pencil');
        const thin = strokes.some(e => e.size === 'thin' && fits(e, 220));
        const thick = strokes.some(e => e.size === 'thick' && fits(e, 450));
        if (thin && thick) return true;
        if (!thin) return '위 줄은 선 굵기를 "얇게"로 바꾼 다음 왼쪽 끝에서 오른쪽 끝까지 그어요.';
        return '아래 줄은 선 굵기를 "두껍게"로 바꾼 다음 왼쪽 끝에서 오른쪽 끝까지 그어요.';
      } },
    { s: 2, title: '지우개로 낙서를 지워요', use: [tool('eraser')],
      steps: ['도구에서 <b>지우개</b>를 눌러요.', '회색 낙서 위를 마우스로 문질러요.', '낙서 다섯 개를 모두 지워요. <b>꽃은 그대로!</b>'],
      tip: '지우개를 두껍게 하면 넓게, 얇게 하면 꼼꼼하게 지울 수 있어요.',
      base(c) { drawFlower(c); drawScribbles(c); },
      setup() { if (!scribbleMasks.length) makeScribbleMasks(); },
      check(img) {
        const left = scribbleMasks.filter(m => m.filter(p => isInk(px(img, p.x, p.y))).length / m.length > .07).length;
        if (!left) return true;
        if (!count('stroke', e => e.tool === 'eraser')) return '먼저 도구에서 지우개를 눌러요. 그다음 낙서 위를 문질러요.';
        return `낙서가 아직 ${left}개 남아 있어요. 남은 회색 줄을 꼼꼼히 문질러요.`;
      } },
    { s: 2, title: '선 3개를 긋고 되돌리기로 없애요', use: [tool('pencil'), tool('undo')],
      steps: ['연필로 아무 선이나 <b>3개</b> 그어요.', '<b>되돌리기</b>를 한 번 누를 때마다 선이 하나씩 사라져요.', '도화지가 다시 깨끗해질 때까지 눌러요.'],
      tip: '키보드에서 Ctrl 키를 누른 채 Z를 눌러도 되돌리기가 돼요. 실수했을 때 정말 편해요!',
      setup() { label('선 3개를 그은 다음, 되돌리기로 하나씩 없애 봐요', 500, 320, 'rgba(122,92,69,.55)', 24); },
      check(img) {
        const s = count('stroke'), u = count('undo');
        if (s < 3) return `선을 ${3 - s}개 더 그어 보세요. 모두 3개를 그어야 해요.`;
        if (u < 3) return `되돌리기를 ${u ? '더 ' : ''}눌러서 선을 하나씩 없애 보세요.`;
        if (inkCount(img) > 25) return '아직 선이 남아 있어요. 되돌리기를 더 눌러서 도화지를 깨끗하게 만들어요.';
        return true;
      } },
    { s: 3, title: '직선으로 점 세 개를 이어 세모를 만들어요', use: [tool('line')],
      steps: ['도구에서 <b>직선</b>을 눌러요.', '1번 점 위에서 누른 채로 2번 점까지 끌고 가서 손을 떼요.', '2번→3번, 3번→1번도 이어서 세모를 완성해요.'],
      tip: '연필과 달리 직선은 손을 떼는 순간 반듯한 선이 생겨요.',
      setup() { TRI.forEach((p, i) => { dot(p.x, p.y, '#e8392f', 12); label(String(i + 1), p.x + (i === 0 ? 0 : i === 1 ? -30 : 30), p.y + (i === 0 ? -32 : 30), '#c43b2e', 24); }); },
      check(img) {
        if (!count('shape', e => e.kind === 'line')) return '먼저 도구에서 직선을 눌러요. 연필로 그리면 직선이 아니에요!';
        const edges = [[0, 1], [1, 2], [2, 0]].filter(([a, b]) => coverage(img, seg(TRI[a], TRI[b], 20).slice(2, -2), isInk, 12) < .85);
        return edges.length ? `아직 ${edges.length}개의 선을 더 이어야 해요. 점 위에서 눌러서 다른 점까지 끌고 가요.` : true;
      } },
    { s: 3, title: '네모로 선물 상자를 그려요', use: [tool('rect')],
      steps: ['도구에서 <b>네모</b>를 눌러요.', '점선의 <b>왼쪽 위 모서리</b>에서 마우스를 눌러요.', '누른 채로 <b>오른쪽 아래 모서리</b>까지 끌고 가서 손을 떼요.'],
      tip: 'Shift 키를 누른 채로 그리면 반듯한 정사각형이 돼요.',
      setup() { dotted(rectPts(300, 180, 700, 470)); dot(300, 180, '#5daa3b', 10); dot(700, 470, '#e8392f', 10); label('여기서 눌러요', 300, 148, '#3f8326', 18); label('여기서 떼요', 700, 502, '#c43b2e', 18); },
      check(img) {
        const rs = log.filter(e => e.t === 'shape' && e.kind === 'rect');
        if (!rs.length) return '먼저 도구에서 네모를 눌러요.';
        const good = rs.some(e => { const x1 = Math.min(e.x1, e.x2), x2 = Math.max(e.x1, e.x2), y1 = Math.min(e.y1, e.y2), y2 = Math.max(e.y1, e.y2); return Math.abs(x1 - 300) < 45 && Math.abs(x2 - 700) < 45 && Math.abs(y1 - 180) < 45 && Math.abs(y2 - 470) < 45; });
        if (!good) return '네모 크기가 점선과 달라요. 초록 점에서 눌러서 빨간 점까지 끌고 가요.';
        return coverage(img, rectPts(300, 180, 700, 470), isInk, 46) > .8 ? true : '네모가 지워졌어요. 한 번 더 그려 볼까요?';
      } },
    { s: 3, title: '빨간 동그라미로 해님을 그려요', use: [tool('ellipse'), color(RED, '빨강')],
      steps: ['도구에서 <b>동그라미</b>를 눌러요.', '크레용 상자에서 <b>빨강</b>을 골라요.', '점선 네모의 한쪽 모서리에서 반대쪽 모서리까지 끌어요.'],
      tip: '동그라미는 보이지 않는 네모 안에 꼭 맞게 그려져요. Shift 키를 누르면 동글동글한 원이 돼요.',
      setup() { dotted(arcPts(500, 320, 180, 0, Math.PI * 2, 90), 'rgba(232,57,47,.5)'); g.save(); g.setLineDash([6, 8]); g.lineWidth = 2; g.strokeStyle = 'rgba(120,150,185,.6)'; g.strokeRect(320, 140, 360, 360); g.restore(); dot(320, 140, '#5daa3b', 9); dot(680, 500, '#e8392f', 9); },
      check(img) {
        const es = log.filter(e => e.t === 'shape' && e.kind === 'ellipse');
        if (!es.length) return '먼저 도구에서 동그라미를 눌러요.';
        const fit = e => { const cx = (e.x1 + e.x2) / 2, cy = (e.y1 + e.y2) / 2, w = Math.abs(e.x2 - e.x1), h = Math.abs(e.y2 - e.y1); return Math.abs(cx - 500) < 45 && Math.abs(cy - 320) < 45 && Math.abs(w - 360) < 80 && Math.abs(h - 360) < 80; };
        const ok = es.filter(fit);
        if (!ok.length) return '동그라미 크기가 점선과 달라요. 초록 점에서 눌러서 빨간 점까지 끌어요.';
        if (!ok.some(e => e.color === RED)) return '동그라미 색이 빨강이 아니에요. 빨간 크레용을 먼저 고른 다음 다시 그려요.';
        return coverage(img, arcPts(500, 320, 180, 0, Math.PI * 2, 60), near(RED), 40) > .75 ? true : '빨간 동그라미가 지워졌어요. 한 번 더 그려 볼까요?';
      } },
    { s: 3, title: '채우기로 사과를 색칠해요', use: [tool('fill'), color(RED, '빨강'), color('#2f9e4f', '초록')],
      steps: ['도구에서 <b>채우기</b>(물감 통)를 눌러요.', '<b>빨강</b>을 고르고 사과 안쪽을 한 번 눌러요.', '<b>초록</b>을 고르고 잎 안쪽을 한 번 눌러요.'],
      tip: '채우기는 선으로 막힌 곳 안을 한 번에 칠해요. 선이 뚫려 있으면 밖까지 칠해지니 조심!',
      base(c) { drawApple(c); },
      check(img) {
        if (!count('fill')) return '먼저 도구에서 채우기를 눌러요. 그다음 사과 안쪽을 한 번 눌러요.';
        const apple = near(RED)(px(img, 500, 380)) && near(RED)(px(img, 380, 330));
        const leaf = greenish(px(img, 615, 140));
        if (!apple) return '사과가 아직 빨갛지 않아요. 빨강을 고르고 사과 안쪽을 눌러요.';
        if (!leaf) return '잎이 아직 초록색이 아니에요. 초록을 고르고 잎 안쪽을 눌러요.';
        if (near(RED)(px(img, 150, 560))) return '사과 바깥까지 빨갛게 칠해졌어요. 되돌리기를 누르고 사과 안쪽을 다시 눌러요.';
        return true;
      } },
    { s: 4, title: '글자 도구로 내 이름을 써요', use: [tool('text')],
      steps: ['도구에서 <b>글자</b>를 눌러요.', '점선 이름표 안을 한 번 눌러요.', '키보드로 이름을 쓰고 <b>Enter</b>를 눌러요.'],
      tip: '글자 크기는 선 굵기로 바꿀 수 있어요. 두껍게를 고르면 큰 글씨가 돼요.',
      setup() { g.save(); g.setLineDash([8, 10]); g.lineWidth = 4; g.strokeStyle = 'rgba(120,150,185,.8)'; g.beginPath(); g.roundRect(230, 250, 540, 150, 24); g.stroke(); g.restore(); label('이름표', 500, 220, '#7a5c45', 26); },
      check() {
        const t = log.filter(e => e.t === 'text');
        return t.length ? true : '글자 도구를 고르고 이름표 안을 눌러요. 이름을 쓰고 Enter를 꼭 눌러야 도화지에 들어가요.';
      } },
    { s: 4, title: '그림을 그리고 저장해요', use: [{ type: 'save' }],
      steps: ['배운 도구로 마음껏 그림을 그려요.', '왼쪽 아래의 <b>저장하기</b>를 눌러요.', '내 그림이 컴퓨터에 파일로 저장돼요.'],
      tip: '진짜 그림판에서도 Ctrl 키를 누른 채 S를 누르면 저장할 수 있어요.',
      setup() { label('무엇이든 좋아요! 그리고 나서 저장하기', 500, 320, 'rgba(122,92,69,.45)', 24); },
      check(img) {
        if (inkCount(img) < 300) return '그림을 조금 더 그려 볼까요? 도화지를 예쁘게 채워 봐요.';
        if (!count('save')) return '왼쪽 아래에 있는 저장하기를 눌러요.';
        return true;
      } },
  ];

  // ---------- 진행 ----------
  let done = [];
  try { done = JSON.parse(localStorage.getItem(KEY) || '[]'); } catch (e) { done = []; }
  const saveDone = () => { try { localStorage.setItem(KEY, JSON.stringify(done)); } catch (e) { } };
  const q = parseInt(new URLSearchParams(location.search).get('m'), 10);
  let cur = q >= 1 && q <= MISSIONS.length ? q - 1 : Math.max(0, MISSIONS.findIndex((m, i) => !done.includes(i + 1)));
  let drewSomething = false;
  P.on(t => { if (/^(stroke|shape|fill|text)$/.test(t)) drewSomething = true; });

  const show = id => { $(id).hidden = false; };
  const hide = id => { $(id).hidden = true; };

  function renderStamps() {
    let html = '', prev = 1;
    MISSIONS.forEach((m, i) => {
      if (m.s !== prev) { html += '<li class="gap" aria-hidden="true"></li>'; prev = m.s; }
      const cls = ['dot', done.includes(i + 1) ? 'done' : '', i === cur ? 'now' : ''].join(' ');
      html += `<li><button class="${cls}" type="button" data-i="${i}" title="미션 ${i + 1}. ${m.title}">${i + 1}</button></li>`;
    });
    $('stampList').innerHTML = html;
  }
  $('stampList').addEventListener('click', e => { const b = e.target.closest('button'); if (b) start(+b.dataset.i); });

  function chip(u) {
    if (u.type === 'tool') { const t = Paint.TOOLS.find(x => x[0] === u.k); const name = t ? t[1] : '되돌리기'; return `<button type="button" data-tool="${u.k}">${ICONS[u.k]}${name}</button>`; }
    if (u.type === 'color') return `<button type="button" data-color="${u.hex}"><i class="chip-color" style="background:${u.hex}"></i>${u.name}</button>`;
    if (u.type === 'size') return `<button type="button" data-size="${u.k}">${u.name}</button>`;
    return `<button type="button" data-save="1">${ICONS.save}저장하기</button>`;
  }
  $('pUse').addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.tool === 'undo') { hide('missionPop'); return; }
    if (b.dataset.tool) P.setTool(b.dataset.tool);
    if (b.dataset.color) P.setColor(b.dataset.color);
    if (b.dataset.size) P.setSize(b.dataset.size);
    if (b.dataset.save) { hide('missionPop'); return; }
    b.animate([{ transform: 'scale(1.12)' }, { transform: 'scale(1)' }], { duration: 220 });
  });

  function hint(m) {
    document.querySelectorAll('.tool.hint').forEach(b => b.classList.remove('hint'));
    const first = m.use.find(u => u.type === 'tool');
    if (!first) return;
    const sel = first.k === 'undo' ? '[data-act="undo"]' : `[data-tool="${first.k}"]`;
    const btn = $('tools').querySelector(sel);
    if (btn && P.state.tool !== first.k) btn.classList.add('hint');
  }
  P.on(t => { if (t === 'tool' || t === 'undo') hint(MISSIONS[cur]); });

  function openMission(again) {
    $('pStart').textContent = again ? '계속 그리기' : '시작하기!';
    $('pReset').hidden = !again;
    renderStamps();
    show('missionPop');
    setTimeout(() => $('pStart').focus(), 50);
  }

  function start(i) {
    cur = i; const m = MISSIONS[i];
    log = []; drewSomething = false;
    P.reset(m.base || null);
    if (m.setup) m.setup();
    $('mTag').textContent = $('pTag').textContent = `미션 ${i + 1}`;
    $('mTitle').textContent = $('pTitle').textContent = m.title;
    $('pStage').textContent = `${m.s}단계 · ${STAGES[m.s]}`;
    $('pUse').innerHTML = m.use.map(chip).join('');
    $('pSteps').innerHTML = m.steps.map(s => `<li>${s}</li>`).join('');
    $('pTip').textContent = m.tip;
    history.replaceState(null, '', `?m=${i + 1}`);
    hide('oops'); hide('cheer');
    hint(m);
    openMission(false);
  }

  $('mOpen').addEventListener('click', () => openMission(drewSomething || log.length > 0));
  $('pStart').addEventListener('click', () => hide('missionPop'));
  $('pReset').addEventListener('click', () => start(cur));
  $('oopsOk').addEventListener('click', () => hide('oops'));
  $('oopsHelp').addEventListener('click', () => { hide('oops'); openMission(true); });
  document.addEventListener('keydown', e => {
    if (e.key !== 'Escape') return;
    ['missionPop', 'oops'].forEach(hide);
  });

  $('checkBtn').addEventListener('click', () => {
    const r = MISSIONS[cur].check(P.image());
    if (r === true) return success();
    $('oopsText').textContent = r;
    show('oops');
    setTimeout(() => $('oopsOk').focus(), 50);
  });

  function success() {
    if (!done.includes(cur + 1)) { done.push(cur + 1); saveDone(); }
    const last = cur === MISSIONS.length - 1;
    const all = done.length >= MISSIONS.length;
    $('cheerTitle').textContent = all && last ? '미션 11개 모두 성공!' : `미션 ${cur + 1} 성공!`;
    $('cheerText').textContent = all && last ? '이제 그림판 도구를 다 쓸 줄 알아요. 자유롭게 그리기에서 멋진 그림을 그려 봐요!' : `'${MISSIONS[cur].title}' 미션을 해냈어요. 도장 쾅!`;
    const next = last ? MISSIONS.findIndex((m, i) => !done.includes(i + 1)) : cur + 1;
    $('cheerRow').innerHTML = (next >= 0
      ? `<button class="btn" type="button" data-go="${next}">${last ? '못 한 미션 하러 가기' : '다음 미션'}</button>`
      : '<a class="btn warm" href="free.html">자유롭게 그리기</a>')
      + '<button class="btn plain" type="button" data-stay="1">내 그림 더 보기</button>';
    show('cheer');
  }
  $('cheerRow').addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    hide('cheer');
    if (b.dataset.go) start(+b.dataset.go);
  });

  start(cur);
})();
