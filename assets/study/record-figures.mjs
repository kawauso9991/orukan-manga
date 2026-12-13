import { esc, icon } from "./icons.mjs?v=3";
import { money, reserve, balances, choice } from "./records.mjs";
import { actualPanel, traceSVG } from "./trace.mjs";
import {
  crowd,
  reserveCaption,
  orderCaption,
  modelCaption,
  comparison,
} from "./reflections.mjs";

// Essay-like figures have a text equivalent. No inferred prices are attached
// to the comic's sketch. The examples in the theory section are independent.
export function folderIcon() {
  return `<svg class="folder-icon" width="63" height="52" viewBox="0 0 72 56" fill="none" aria-hidden="true">
   <path d="M5 46V8a3 3 0 0 1 3-3h19l6 7h30a3 3 0 0 1 3 3v31" fill="#b87e36" stroke="#935925"/>
   <path d="M13 10l43-7 6 37-44 7Z" fill="#fffef4" stroke="#c1a272"/>
   <path d="M10 6l45 5-4 35-44-5Z" fill="#fff" stroke="#cbaf7c"/>
   <path d="M6 47 2 18h58l6 32H10q-4 0-4-3" stroke="#ab6c34" fill="#e5ba71"/>
   <path d="M6 24h54" stroke="#bb8444" stroke-dasharray="3 2"/>
   <path fill="#fff8e5" d="M16 29h33l2 12H18Z"/>
   <path stroke="#74572f" stroke-width="1.5" d="M21 34h25M22 37h16"/>
   <circle cx="58" cy="42" r="10" fill="#a43926" stroke="#f8d598" stroke-width="2"/>
   <path stroke="#fff" stroke-width="1.6" d="M53 40h10m-9 3h8m-9 3h10"/>
  </svg>`;
}
export function crop(book, page, [top, bottom, center = 0.5], className = "") {
  const { width, height, src } = book.pages[page - 1],
    y = Math.floor(height * top),
    h = Math.floor(height * (bottom - top));
  return `<div class="story-strip ${className}" style="--fx:${Math.round(center * 100)}%"><svg role="img" aria-label="漫画の一場面　P.${page}" viewBox="36 ${y} ${width - 72} ${h}">
    <image width="${width}" height="${height}" href="${esc(src)}"/>
  </svg></div>`;
}
const row = (label, value, cl = "") =>
  `<div class="reply-line ${cl}"><span>${label}</span><strong>${esc(value)}</strong></div>`;
export function evidenceOf(entry, records) {
  const prev = comparison(entry, records);
  return `<div class="joined-evidence">
    ${prev ? row(prev.label, prev.value, "before") : ""}
    ${row(prev ? "今回の記録" : "あなたの記録", choice(entry))}
    ${entry.text ? `<p class="handwritten">${esc(entry.text)}</p>` : ""}
  </div>`;
}

export function amountDisplay(kind, value) {
  if (kind === "reserve")
    return `<div class="distribution">
     <div><strong>現金　${money(value)}</strong><strong>株　${money(100 - value)}</strong></div>
     <div class="parts"><i style="width:${value}%"></i></div>
   </div>`;
  if (kind === "order")
    return `<div class="sequence-draft">
    <b>上がる年が先</b><span>＋50％</span>${icon("arrow")}<span>−40％</span>
    <b>下がる年が先</b><span>−40％</span>${icon("arrow")}<span>＋50％</span>
  </div>`;
  if (kind === "crowd") return dots(value);
  return "";
}
function dots(amount, mark = null) {
  const y = 129 - 5 * Math.floor(amount / 40),
    x = (5 * amount) % 200;
  return `<svg class="dot-grid" viewBox="0 0 204 133" aria-hidden="true">
    <defs>
      <pattern id="unfilled" width="5" height="5" patternUnits="userSpaceOnUse"><circle cx="2.5" cy="2.5" r="1.67" fill="#c6cec7"/></pattern>
      <pattern id="filled" width="5" height="5" patternUnits="userSpaceOnUse"><circle cx="2.5" cy="2.5" r="1.77" fill="#007362"/></pattern>
    </defs>
    <g transform="translate(2 4)">
      <rect width="200" height="125" fill="url(#unfilled)"/>
      <path class="count-up" d="M0 125H200V${y - 4}H${x}v-5H0Z" fill="url(#filled)"/>
      ${mark === null ? "" : `<path d="M0 ${120 - Math.floor(mark / 40) * 5}h${(mark * 5) % 200}v5H200" stroke="#a13822" stroke-width="1.25" fill="none"/>`}
    </g>
  </svg>`;
}
const disclaimer = (text) => `<p class="model-caption">${esc(text)}</p>`;
export function caption(k) {
  return (
    { reserve: reserveCaption, crowd: modelCaption, order: orderCaption }[k] ||
    ""
  );
}
const stockBar = (positive, r, v) => {
  const cash = v / 1.4,
    amount = positive ? r.high : r.low;
  return `<div class="asset-scenario">
    <span>株が${positive ? "40％上昇" : "40％下落"}</span>
    <div><div class="parts"><i style="width:${cash}%"></i><i style="width:${(amount - v) / 1.4}%"></i></div>
      <small>現金 ${money(v)} ＋ 株 ${money(amount - v)}</small></div>
    <strong>${money(amount)}</strong>
  </div>`;
};
function twoYears(v) {
  const [a, b] = balances(v);
  return `<div class="year-table">
    <table>
      <caption>年末に${money(v)}ずつ引き出した後の残高</caption>
      <thead><tr><th>最初の年</th><th>年初</th><th>1年目末</th><th>2年目末</th></tr></thead>
      <tbody>${[a, b].map((path, i) => `<tr><th>${i ? "下がる" : "上がる"}</th>${path.map((val, j) => `<td>${j ? `<small>${i === j - 1 ? "＋50％" : "−40％"}</small>` : ""}${money(val)}</td>`).join("")}</tr>`).join("")}</tbody>
    </table>
    ${disclaimer(orderCaption)}
  </div>`;
}

export function figure(entry, records, book) {
  const { kind: k, value: v } = entry;
  if (k === "line") {
    const old = comparison(entry, records)?.other.value;
    return `<div class="traced">
      ${traceSVG(v, old)}
      <div class="graph-keys"><b>あなた</b><b>原画の値動き</b><b>慧の線</b>${old ? "<b>初回</b>" : ""}</div>
      ${actualPanel(book.pages[6].src, v)}
    </div>`;
  }
  if (k === "reserve") {
    const r = reserve(v);
    return `<div class="asset-bars"><b>修理代を払う前の合計</b>${stockBar(false, r, v)}${stockBar(true, r, v)}${disclaimer(reserveCaption)}</div>`;
  }
  if (k === "order") return twoYears(v);
  if (k === "crowd")
    return `<div class="dots-result">${dots(crowd().below, v)}
    <div class="graph-keys"><b>平均未満</b><b>あなたの予想</b></div>
    <small>点一つで一人。下の段の左から順に並んでいます。</small>${disclaimer(modelCaption)}</div>`;
  if (k === "phone")
    return `<div class="kept">
      <span class="posted">23:58</span><span class="red-seal">封</span>
      <small>宛先</small><b>この先を読んだ自分へ</b>
    </div>`;
  return "";
}
