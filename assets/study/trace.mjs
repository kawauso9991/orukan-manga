import { STEPS, CENTRE, tendency } from "./records.mjs";
import { esc, icon } from "./icons.mjs?v=3";

// The narrow, unlabelled panel on page 7 is 1,124 pixels wide. Coordinates
// are traced from the illustration, never interpreted as market prices.
export const blue = [
  [93, 129],
  [121, 118],
  [143, 126],
  [166, 121],
  [203, 105],
  [215, 111],
  [258, 94],
  [296, 111],
  [368, 80],
  [408, 94],
  [473, 67],
  [515, 80],
  [582, 55],
  [600, CENTRE],
  [641, 82],
  [669, 78],
  [692, 94],
  [705, 97],
  [718, 105],
  [745, 97],
  [759, 101],
  [788, 92],
  [833, 114],
  [873, 102],
  [892, 108],
  [915, 100],
  [941, 108],
  [978, 89],
  [1003, 97],
  [1023, 89],
  [1048, 102],
  [1062, 99],
  [1092, 108],
  [1113, 96],
  [1139, 103],
  [1160, 94],
];
export const points = (values) =>
  values.map((n, i) => [600 + (i * 560) / STEPS, n]);
const presets = {
  up: [66, 50, 54, 37, 20],
  flat: [66, 74, 58, 71, 66],
  down: [66, 93, 79, 106, 110],
};
export function template(name) {
  const samples = presets[name];
  return Array.from({ length: STEPS + 1 }, (_, i) => {
    const a = i / (STEPS / 4),
      n = Math.min(3, Math.floor(a));
    return Math.round(samples[n] + (samples[n + 1] - samples[n]) * (a - n));
  });
}
export function drawTo(array, from, to, y) {
  if (
    !Number.isFinite(y) ||
    ![from, to].every((v) => Number.isInteger(v) && v >= 0 && v <= STEPS)
  )
    return;
  y = Math.max(19, Math.min(125, Math.round(y)));
  const start = array[from];
  if (from === to) array[to] = y;
  else
    for (let i = Math.min(from, to); i <= Math.max(from, to); i++) {
      array[i] = Math.round(start + ((y - start) * (i - from)) / (to - from));
    }
  array[0] = CENTRE;
}
const chartY = (y) => Number(((y - 17) * 2.3).toFixed(2));
const plot = (pts) =>
  pts.map(([x, y]) => [(x - 40) * 0.625, chartY(y)].join(",")).join(" ");
export function traceSVG(value = null, previous = null) {
  const reveal = !!value;
  return `<svg class="trace-board" viewBox="0 0 700 256" preserveAspectRatio="none" role="img" aria-label="${reveal ? "原画の青い線は途中で下がり、最後も出発点の下。緑の線はあなたの予想。" : "左の青い折れ線の続きは、右の白い紙で隠れています。"}">
    <g stroke="#c9d3d0" stroke-opacity=".7" stroke-width="1">
      ${Array.from({ length: 13 }, (_, i) => `<path d="M0 ${i * 20 + 8}h700"/>`).join("")}
      ${Array.from({ length: 27 }, (_, i) => `<path d="M${i * 25 + 25} 0v256"/>`).join("")}
    </g>
    <path d="M0 112.7h700" stroke="#89755d" stroke-width="1.6" stroke-dasharray="8 6"/>
    <path d="M350 0v256" stroke="#9c9583" stroke-width="2" stroke-dasharray="4 4"/>
    <g fill="none" stroke="#315d9e" stroke-width="4.4" stroke-linejoin="round">
      <polyline points="${plot(blue.filter(([x]) => x <= 600))}"/>
      ${
        reveal
          ? `<polyline class="ink-in" points="${plot(blue.filter(([x]) => x >= 600))}"/>
        <path d="M45 256L350 112.7L699 18" stroke="#bf5242" stroke-width="3.3" stroke-dasharray="9 7"/>
        <path d="M681 10l17 8-12 14" stroke="#bf5242" stroke-width="3.5"/>`
          : ""
      }
      ${previous ? `<polyline stroke="#956615" stroke-width="3.5" stroke-dasharray="6 6" points="${plot(points(previous))}"/>` : ""}
      <polyline class="your-line" stroke="#007664" points="${value ? plot(points(value)) : ""}" stroke-width="5.5" stroke-linecap="round"/>
    </g>
    <circle cx="350" cy="112.7" r="8" fill="#fff" stroke="#007664" stroke-width="5"/>
    ${reveal ? "" : '<circle class="tip" r="7" cx="350" cy="112.7" fill="#007664"/>'}
  </svg>`;
}
export function actualPanel(src, array) {
  return `<figure class="original-panel"><svg viewBox="38 912 1124 111" role="img" aria-label="漫画7ページに、あなたの予想を重ねたもの">
    <image x="0" y="0" width="1200" height="1698" href="${esc(src)}"/>
    <polyline fill="none" stroke="#007664" stroke-width="5" stroke-linejoin="round" points="${points(
      array,
    )
      .map(([x, y]) => [x, 895 + y].join(","))
      .join(" ")}"/>
  </svg><figcaption>原画 P.7　<span>緑色があなたの線</span></figcaption></figure>`;
}

export function drawing() {
  return `<div class="plot-wrap">
    <div class="trace-title"><b>ここまでの線</b><span>指かマウスで続きを描く ${icon("pen")}</span></div>
    <div class="trace-pad">${traceSVG()}
      <div class="blank-page"><span>ここに描く</span></div>
    </div>
    <div class="trace-controls"><span>線の見本</span>
      <button type="button" data-shape="up">上がる</button><button type="button" data-shape="flat">横ばい</button><button type="button" data-shape="down">下がる</button>
      <button type="button" data-shape="clear" title="線を消す">${icon("repeat")}消す</button>
    </div>
    <output class="line-status" aria-live="polite">見本を選んでから、指で描き直しても大丈夫です。</output>
  </div>`;
}

export function attachPen(pad, update) {
  const target = pad.querySelector(".blank-page"),
    stroke = pad.querySelector(".your-line"),
    message = pad.querySelector(".line-status"),
    tip = pad.querySelector(".tip");
  let values,
    active = null,
    initial = null,
    at = 0,
    count = 0;
  const paint = (n) => {
    pad.classList.toggle("has-line", !!values);
    stroke.setAttribute(
      "points",
      values ? plot(points(values.slice(0, count + 1))) : "",
    );
    tip.setAttribute("cx", 350 + (n * 350) / STEPS);
    tip.setAttribute("cy", chartY(values?.[n] ?? CENTRE));
  };
  function finish() {
    active = null;
    if (values && !count) values = null;
    if (values) {
      values.fill(values[count], count + 1);
      count = STEPS;
    }
    paint(values ? STEPS : 0);
    message.textContent = values
      ? "最後の位置は「" + tendency(values) + "」。何度でも描き直せます。"
      : "見本を選ぶか、白い紙に線を描いてください。";
    update(values ? [...values] : null);
  }
  function sample(e, start = false) {
    const r = target.getBoundingClientRect();
    const idx = Math.min(
      STEPS,
      Math.max(0, Math.round((STEPS * (e.clientX - r.left)) / r.width)),
    );
    const y = Math.round(17 + ((e.clientY - r.top) / r.height) * 111);
    if (start && (!values || idx <= 2)) {
      count = 0;
      at = 0;
      values = Array(STEPS + 1).fill(CENTRE);
    } else if (start) at = idx;
    drawTo(values, at, idx, y);
    at = idx;
    count = Math.max(idx, count);
    paint(idx);
  }
  target.onpointerdown = (e) => {
    if (!e.isPrimary || e.button !== 0 || active !== null) return;
    active = e.pointerId;
    initial = values?.slice() ?? null;
    target.setPointerCapture(active);
    sample(e, true);
  };
  target.onpointermove = (e) => {
    if (active === e.pointerId) sample(e);
  };
  target.onpointerup = (e) => {
    if (active === e.pointerId) {
      sample(e);
      finish();
    }
  };
  target.onlostpointercapture = target.onpointercancel = (e) => {
    if (active !== e.pointerId) return;
    values = initial;
    count = values ? STEPS : 0;
    finish();
  };
  for (const b of pad.querySelectorAll("[data-shape]"))
    b.onclick = () => {
      const k = b.dataset.shape;
      values = k === "clear" ? null : template(k);
      count = values ? STEPS : 0;
      finish();
    };
}
