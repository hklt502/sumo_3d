// Sơ đồ nối dây 2D (SVG). Toạ độ theo viewBox 1000 × 620.

export const WIRE_TYPES = {
  p12: { color: '#ef2c48', label: 'Nguồn 11,1 V' },
  p5: { color: '#ff7a1a', label: 'Nguồn 5 V' },
  pwm: { color: '#e09a00', label: 'PWM tốc độ' },
  sig: { color: '#00a6c2', label: 'Tín hiệu' },
  mot: { color: '#7b61ff', label: 'Ra động cơ' },
};

// Khối: id, part, x, y, w, h, title, sub, pins: [tên, cạnh, vị trí, gnd?]
const BLOCKS = [
  { id: 'lm', part: 'lm2596', x: 40, y: 70, w: 150, h: 90, title: 'LM2596', sub: 'hạ áp → 5 V',
    pins: [['IN+', 'b', 40], ['GND', 'b', 110, true], ['OUT+', 'r', 45]] },
  { id: 'sw', part: 'switch', x: 40, y: 250, w: 150, h: 50, title: 'Công tắc', sub: '',
    pins: [['2', 't', 40, false, true], ['1', 'b', 40, false, true]] },
  { id: 'bat', short: 'Pin', part: 'battery', x: 40, y: 410, w: 150, h: 80, title: 'Pin LiPo 3S', sub: '11,1 V · XT60',
    pins: [['+', 't', 40], ['−', 'b', 110, true]] },
  { id: 'drv', part: 'l298n', x: 270, y: 210, w: 170, h: 230, title: 'L298N', sub: 'cầu H kép',
    pins: [['+12V', 'l', 30], ['GND', 'l', 60, true], ['5V', 'l', 90],
      ['ENA', 'r', 50], ['IN1', 'r', 80], ['IN2', 'r', 110], ['IN3', 'r', 140], ['IN4', 'r', 170], ['ENB', 'r', 200],
      ['OUT1', 'b', 20], ['OUT2', 'b', 55], ['OUT3', 'b', 115], ['OUT4', 'b', 150]] },
  { id: 'mL', part: 'motor', x: 255, y: 500, w: 100, h: 62, title: 'ĐC trái', sub: 'GA25-370',
    pins: [['+', 't', 35], ['−', 't', 70]] },
  { id: 'mR', part: 'motor', x: 365, y: 500, w: 100, h: 62, title: 'ĐC phải', sub: 'GA25-370',
    pins: [['+', 't', 20], ['−', 't', 55]] },
  { id: 'nano', short: 'Nano', part: 'nano', x: 540, y: 130, w: 150, h: 340, title: 'Arduino Nano', sub: 'ATmega328P',
    pins: [['5V', 'l', 45], ['GND', 'l', 85, true],
      ['D5~', 'l', 130], ['D7', 'l', 160], ['D8', 'l', 190], ['D11', 'l', 220], ['D12', 'l', 250], ['D6~', 'l', 280],
      ['D2', 'r', 60], ['D3', 'r', 90], ['D4', 'r', 160], ['D9', 'r', 190], ['A0', 'r', 260], ['A1', 'r', 320], ['D10', 'b', 75]] },
  { id: 'hcL', short: 'HC-SR04 trái', part: 'hcsr04', x: 760, y: 165, w: 160, h: 80, title: 'HC-SR04', sub: 'trái',
    pins: [['TRIG', 'l', 25], ['ECHO', 'l', 55], ['VCC', 'r', 20], ['GND', 'r', 55, true]] },
  { id: 'hcR', short: 'HC-SR04 phải', part: 'hcsr04', x: 760, y: 265, w: 160, h: 80, title: 'HC-SR04', sub: 'phải',
    pins: [['TRIG', 'l', 25], ['ECHO', 'l', 55], ['VCC', 'r', 20], ['GND', 'r', 55, true]] },
  { id: 'tcL', short: 'TCRT trái', part: 'tcrt', x: 760, y: 365, w: 160, h: 50, title: 'TCRT5000', sub: 'trái',
    pins: [['DO', 'l', 25], ['VCC', 'r', 14], ['GND', 'r', 34, true]] },
  { id: 'tcR', short: 'TCRT phải', part: 'tcrt', x: 760, y: 430, w: 160, h: 50, title: 'TCRT5000', sub: 'phải',
    pins: [['DO', 'l', 20], ['VCC', 'r', 14], ['GND', 'r', 34, true]] },
  { id: 'btn', short: 'Nút START', part: 'button', x: 760, y: 515, w: 160, h: 55, title: 'Nút START', sub: 'nhấn nhả',
    pins: [['SIG', 'l', 27], ['GND', 'r', 27, true]] },
  // Lọc nhiễu nút (RC): tụ 100 nF từ D10 xuống GND, trở 100 Ω nối tiếp tới nút
  { id: 'c1', part: 'button', sym: 'cap', x: 630, y: 550, w: 20, h: 22, title: 'Tụ 100 nF', label: '100 nF',
    pins: [['1', 't', 10, false, true], ['2', 'b', 10, true, true]] },
  { id: 'r1', part: 'button', sym: 'res', x: 668, y: 532, w: 58, h: 20, title: 'Trở 100 Ω', label: '100 Ω',
    pins: [['1', 'l', 10, false, true], ['2', 'r', 10, false, true]] },
];

const B = Object.fromEntries(BLOCKS.map((b) => [b.id, b]));

function pinPos(ref) {
  const [bid, name] = ref.split('.');
  const b = B[bid];
  const p = b.pins.find((q) => q[0] === name);
  if (!p) throw new Error('Không có chân ' + ref);
  const [, side, at] = p;
  if (side === 'l') return [b.x, b.y + at];
  if (side === 'r') return [b.x + b.w, b.y + at];
  if (side === 't') return [b.x + at, b.y];
  return [b.x + at, b.y + b.h];
}

const pretty = (ref) => {
  const [bid, name] = ref.split('.');
  if (B[bid].sym) return B[bid].title;
  return `${B[bid].short || B[bid].title} ${name}`;
};

// Dây: from, to, kiểu, ghi chú, điểm gấp (tuỳ chọn), linh kiện liên quan (tuỳ chọn)
const WIRES = [
  { from: 'bat.+', to: 'sw.1', t: 'p12', note: 'Pin + qua công tắc' },
  { from: 'sw.2', to: 'lm.IN+', t: 'p12', note: 'Cấp 11,1 V cho hạ áp' },
  { from: 'sw.2', to: 'drv.+12V', t: 'p12', note: 'Cấp nguồn động cơ', via: [[80, 205], [250, 205], [250, 240]], dot: [80, 205] },
  { from: 'lm.OUT+', to: 'nano.5V', t: 'p5', note: '5 V nuôi Nano (không dùng Vin)', via: [[215, 115], [215, 40], [510, 40], [510, 175]], dot: [510, 40],
    parts: ['lm2596', 'nano'] },
  { from: 'lm.OUT+', to: 'hcL.VCC', t: 'p5', note: '5 V cho cảm biến', via: [[215, 115], [215, 40], [960, 40], [960, 185]], dot: [960, 185] },
  { from: 'lm.OUT+', to: 'hcR.VCC', t: 'p5', note: '5 V cho cảm biến', via: [[215, 115], [215, 40], [960, 40], [960, 285]], dot: [960, 285] },
  { from: 'lm.OUT+', to: 'tcL.VCC', t: 'p5', note: '5 V cho cảm biến', via: [[215, 115], [215, 40], [960, 40], [960, 379]], dot: [960, 379] },
  { from: 'lm.OUT+', to: 'tcR.VCC', t: 'p5', note: '5 V cho cảm biến', via: [[215, 115], [215, 40], [960, 40], [960, 444]] },

  { from: 'nano.D5~', to: 'drv.ENA', t: 'pwm', note: 'PWM tốc độ động cơ trái' },
  { from: 'nano.D7', to: 'drv.IN1', t: 'sig', note: 'Chiều quay trái (A)' },
  { from: 'nano.D8', to: 'drv.IN2', t: 'sig', note: 'Chiều quay trái (B)' },
  { from: 'nano.D11', to: 'drv.IN3', t: 'sig', note: 'Chiều quay phải (A)' },
  { from: 'nano.D12', to: 'drv.IN4', t: 'sig', note: 'Chiều quay phải (B)' },
  { from: 'nano.D6~', to: 'drv.ENB', t: 'pwm', note: 'PWM tốc độ động cơ phải' },

  { from: 'drv.OUT1', to: 'mL.+', t: 'mot', note: 'Ra động cơ trái' },
  { from: 'drv.OUT2', to: 'mL.−', t: 'mot', note: 'Ra động cơ trái' },
  { from: 'drv.OUT3', to: 'mR.+', t: 'mot', note: 'Ra động cơ phải' },
  { from: 'drv.OUT4', to: 'mR.−', t: 'mot', note: 'Ra động cơ phải' },

  { from: 'nano.D2', to: 'hcL.TRIG', t: 'sig', note: 'Phát xung đo (trái)' },
  { from: 'nano.D3', to: 'hcL.ECHO', t: 'sig', note: 'Nhận xung phản hồi (trái)' },
  { from: 'nano.D4', to: 'hcR.TRIG', t: 'sig', note: 'Phát xung đo (phải)' },
  { from: 'nano.D9', to: 'hcR.ECHO', t: 'sig', note: 'Nhận xung phản hồi (phải)' },
  { from: 'nano.A0', to: 'tcL.DO', t: 'sig', note: 'Báo vạch trắng góc trái' },
  { from: 'nano.A1', to: 'tcR.DO', t: 'sig', note: 'Báo vạch trắng góc phải' },
  { from: 'nano.D10', to: 'r1.1', t: 'sig', note: 'INPUT_PULLUP · nhả nút → đếm 5 s', via: [[615, 542]], dot: [640, 542] },
  { from: 'c1.1', to: 'r1.1', t: 'sig', note: 'Tụ 100 nF–1 µF nối D10 ↔ GND: nuốt xung rung khi nhấn/nhả', via: [[640, 542]] },
  { from: 'r1.2', to: 'btn.SIG', t: 'sig', note: 'Trở 100 Ω: hạn dòng xả tụ qua tiếp điểm nút' },
];

for (const w of WIRES) {
  w.parts = w.parts || [...new Set([B[w.from.split('.')[0]].part, B[w.to.split('.')[0]].part])];
}

// Danh sách chân nối của một linh kiện (cho tab Datasheet)
export function connectionsFor(partId) {
  const out = WIRES.filter((w) => w.parts.includes(partId)).map((w) => ({
    color: WIRE_TYPES[w.t].color,
    text: `${pretty(w.from)} → ${pretty(w.to)}`,
    note: w.note,
  }));
  const gnd = BLOCKS.filter((b) => b.part === partId && b.pins.some((p) => p[3]));
  if (gnd.length) out.push({ color: '#8a8478', text: 'GND → GND chung', note: 'nối về Pin −' });
  return out;
}

const NS = 'http://www.w3.org/2000/svg';
function el(tag, attrs = {}, parent) {
  const e = document.createElementNS(NS, tag);
  for (const k in attrs) e.setAttribute(k, attrs[k]);
  if (parent) parent.appendChild(e);
  return e;
}

export function renderWiring(container, { colors = {}, onPick } = {}) {
  const wrap = document.createElement('div');
  wrap.className = "wiring-wrap gridbg";
  container.appendChild(wrap);
  const svg = el('svg', { viewBox: '0 0 1000 620', role: 'img', 'aria-label': 'Sơ đồ nối dây robot sumo' }, wrap);
  const tip = document.createElement('div');
  tip.className = 'wtip';
  wrap.appendChild(tip);

  const gWires = el('g', {}, svg);
  const gBlocks = el('g', {}, svg);
  const wireEls = [];
  const blockEls = [];

  // Dây
  for (const w of WIRES) {
    const a = pinPos(w.from), b = pinPos(w.to);
    const pts = [a, ...(w.via || []), b];
    const d = 'M' + pts.map((p) => p.join(',')).join(' L');
    const g = el('g', { class: 'wire-g' }, gWires);
    const path = el('path', { d, class: 'wire', stroke: WIRE_TYPES[w.t].color }, g);
    if (w.dot) el('circle', { cx: w.dot[0], cy: w.dot[1], r: 4, fill: WIRE_TYPES[w.t].color, class: 'junction' }, g);
    const hit = el('path', { d, class: 'wire-hit' }, g);
    const show = (e) => {
      path.classList.add('hot');
      tip.innerHTML = `<b>${pretty(w.from)} → ${pretty(w.to)}</b><br>${w.note}`;
      tip.style.borderColor = WIRE_TYPES[w.t].color;
      move(e);
      tip.style.opacity = 1;
    };
    const move = (e) => {
      const r = wrap.getBoundingClientRect();
      tip.style.left = e.clientX - r.left + wrap.scrollLeft + 'px';
      tip.style.top = e.clientY - r.top + 'px';
    };
    hit.addEventListener('pointerenter', show);
    hit.addEventListener('pointermove', move);
    hit.addEventListener('pointerleave', () => { path.classList.remove('hot'); tip.style.opacity = 0; });
    wireEls.push({ w, g });
  }

  // Khối linh kiện
  for (const b of BLOCKS) {
    const g = el('g', { class: 'blk', 'data-part': b.part, tabindex: 0 }, gBlocks);
    if (b.sym) { drawSymbol(g, b); continue; }
    el('rect', { class: 'body', x: b.x, y: b.y, width: b.w, height: b.h, rx: 10 }, g);
    el('rect', { x: b.x + 10, y: b.y - 2, width: 34, height: 4, rx: 2, fill: colors[b.part] || '#00e5ff' }, g);
    const hasT = b.pins.some((p) => p[1] === 't');
    const hasB = b.pins.some((p) => p[1] === 'b');
    let ty = b.y + b.h / 2 + (b.sub ? -2 : 5);
    if (b.id === 'nano') ty = b.y + 24;
    else if (hasT && !hasB) ty = b.y + b.h / 2 + 8;
    const title = el('text', { x: b.x + b.w / 2, y: ty, 'text-anchor': 'middle', class: 'name' }, g);
    title.textContent = b.title;
    if (b.sub) {
      const s = el('text', { x: b.x + b.w / 2, y: ty + 15, 'text-anchor': 'middle', class: 'sub' }, g);
      s.textContent = b.sub;
    }
    for (const [name, side, at, gnd, hideLabel] of b.pins) {
      const [px, py] = pinPos(`${b.id}.${name}`);
      if (gnd) drawGround(g, px, py, side);
      el('circle', { class: 'pin', cx: px, cy: py, r: 3.5 }, g);
      if (hideLabel) continue;
      const lab = { l: [px + 9, py + 4, 'start'], r: [px - 9, py + 4, 'end'], t: [px, py + 16, 'middle'], b: [px, py - 8, 'middle'] }[side];
      const t = el('text', { x: lab[0], y: lab[1], 'text-anchor': lab[2], class: 'pin' }, g);
      t.textContent = name;
      if (gnd) t.setAttribute('fill', '#9aa8bf');
    }
    if (b.id === 'drv') {
      const t = el('text', { x: b.x - 8, y: b.y + 94, 'text-anchor': 'end', fill: '#ef2c48', style: 'font:600 10px var(--mono)' }, g);
      t.textContent = 'tháo jumper';
    }
    g.addEventListener('click', () => onPick && onPick(b.part));
    g.addEventListener('keydown', (e) => { if (e.key === 'Enter') onPick && onPick(b.part); });
    blockEls.push({ b, g });
  }

  // Ký hiệu trở (răng cưa) / tụ (2 bản cực)
  function drawSymbol(g, b) {
    const title = el('title', {}, g);
    title.textContent = b.title;
    el('rect', { x: b.x - 6, y: b.y - 6, width: b.w + 12, height: b.h + 12, rx: 6, class: 'sym-hit' }, g);
    if (b.sym === 'res') {
      const y = b.y + 10, x0 = b.x, x1 = b.x + b.w;
      let d = `M${x0},${y} h8`;
      for (let i = 0; i < 6; i++) d += ` l3.5,${i % 2 ? 7 : -7} l3.5,${i % 2 ? -7 : 7}`;
      d += ` L${x1},${y}`;
      el('path', { d, class: 'sym' }, g);
      const t = el('text', { x: b.x + b.w / 2, y: b.y - 6, 'text-anchor': 'middle', class: 'sym-label' }, g);
      t.textContent = 'R ' + b.label;
    } else {
      const x = b.x + 10, yA = b.y, yB = b.y + b.h, ym = b.y + b.h / 2;
      el('path', { d: `M${x},${yA} V${ym - 3} M${x - 9},${ym - 3} h18 M${x - 9},${ym + 3} h18 M${x},${ym + 3} V${yB}`, class: 'sym' }, g);
      const t = el('text', { x: x + 14, y: ym + 4, 'text-anchor': 'start', class: 'sym-label' }, g);
      t.textContent = 'C ' + b.label;
    }
    for (const [name, side, , gnd] of b.pins) {
      const [px, py] = pinPos(`${b.id}.${name}`);
      if (gnd) drawGround(g, px, py, side);
    }
    g.addEventListener('click', () => onPick && onPick(b.part));
    g.addEventListener('keydown', (e) => { if (e.key === 'Enter') onPick && onPick(b.part); });
    blockEls.push({ b, g });
  }

  function drawGround(g, x, y, side) {
    // dây ngắn ra ngoài rồi ký hiệu đất
    const out = { l: [-14, 0], r: [14, 0], t: [0, -14], b: [0, 14] }[side];
    const x2 = x + out[0], y2 = y + out[1];
    const y3 = side === 'b' ? y2 : y2 + 10;
    el('path', { class: 'gnd', d: `M${x},${y} L${x2},${y2} L${x2},${y3}` }, g);
    el('path', { class: 'gnd', d: `M${x2 - 7},${y3} h14 M${x2 - 4.5},${y3 + 3.5} h9 M${x2 - 2},${y3 + 7} h4` }, g);
  }

  return {
    focus(partId) {
      svg.classList.toggle('focusing', !!partId);
      for (const { w, g } of wireEls) g.classList.toggle('dim', !!partId && !w.parts.includes(partId));
      const linked = new Set([partId]);
      if (partId) for (const { w } of wireEls) if (w.parts.includes(partId)) w.parts.forEach((p) => linked.add(p));
      for (const { b, g } of blockEls) {
        g.classList.toggle('on', b.part === partId);
        g.classList.toggle('dim', !!partId && !linked.has(b.part));
      }
    },
  };
}

export function legendHTML() {
  return (
    Object.values(WIRE_TYPES).map((t) => `<span><i style="background:${t.color}"></i>${t.label}</span>`).join('') +
    `<span><svg width="14" height="12" viewBox="0 0 14 12"><path d="M0 3h14M2.5 6.5h9M5 10h4" stroke="#8a8478" stroke-width="2"/></svg>GND chung</span>`
  );
}
