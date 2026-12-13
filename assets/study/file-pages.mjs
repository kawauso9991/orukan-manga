import { esc, icon } from "./icons.mjs?v=3";
import {
  kinds,
  prompts,
  sectionFor,
  seriesFor,
  first,
  last,
  choice,
  MEMO,
} from "./records.mjs";
import {
  crop,
  folderIcon,
  amountDisplay,
  evidenceOf,
  figure,
  caption,
} from "./record-figures.mjs";
import { drawing } from "./trace.mjs";
import { reflection } from "./reflections.mjs";

export const label = (p) => "P." + String(p).padStart(2, "0");
export const stamp = (at) =>
  new Date(at).toLocaleString("ja-JP", {
    year: "numeric",
    month: "numeric",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
const alt = {
  50: "deadline",
  57: "reserve",
  64: "table",
  69: "crowd",
  88: "line",
  91: "order",
};
export const stageKey = (p) => sectionFor(p) || alt[p];
export const hasPage = (store, page) =>
  store.seen.includes(page) || store.p === page;
export const notebookTitle = (store) =>
  hasPage(store, 52) ? "三冊目のファイル" : "あなたの検証ファイル";

// The sheet's toolbar is reachable even when the side panel is folded.
const shortTitles = {
  phone: "電話に出る",
  line: "線を描く",
  night: "一行足す",
  evidence: "資料を選ぶ",
  deadline: "もう一度",
  reserve: "振り分ける",
  table: "食卓へ",
  crowd: "予想する",
  order: "入れ替える",
};
const filesAt = [1, 52, 61, 65, 92, 107];
export function quickChoice(store, page) {
  const k = stageKey(page);
  if (k) {
    const prior = last(store.records, k);
    if (!prior && !sectionFor(page)) return;
    return {
      page,
      key: k,
      prior,
      action: prior ? "見返す" : shortTitles[k],
      label: prior ? prompts[k].title + "の記録を読む" : prompts[k].cue,
    };
  }
  if (filesAt.includes(page))
    return {
      page,
      key: "book",
      action: "記録帳",
      label: "自分の検証ファイルを開く",
    };
}

export function fileEntry(store, p, global = false) {
  const link = quickChoice(store, p);
  if (!global && !link) return "";
  const all = global || link.key === "book",
    k = link?.key,
    previous = !all && link.prior,
    records = store.records;
  const late = all && [52, 92, 107].includes(p);
  const cover = p === 1 && !records.length && !global;
  const tag = all
    ? p === 52 && !global
      ? "机の上に、もう一冊"
      : notebookTitle(store)
    : previous
      ? "あなたの記録を読み返す"
      : "あなたの番です";
  const line = all
    ? cover
      ? "物語の中で、選んでみる"
      : p === 52 && !global
        ? "三冊目のファイルを開く"
        : records.length
          ? records.length + "件の記録を見る・冊子にする"
          : "最初の一枚を残す"
    : previous
      ? prompts[k].title
      : prompts[k].cue;
  return `<button class="file-link${late ? " late" : ""}" data-act="file" data-id="${all ? "book" : k}">
      ${all ? folderIcon() : icon(previous ? "repeat" : "pen")}<span><small>${tag}</small>${line}</span>${icon("right")}
    </button>`;
}

const photo = (book, k) => {
  const { page, strip } = prompts[k];
  return `<aside class="case-art"><div class="case-fixed">
    ${crop(book, page, strip)}
    <div class="page-gutter"><span>${label(page)}</span><i></i><span>オルカンに勝てん！</span></div>
  `;
};
function control(k) {
  const q = prompts[k];
  if (q.options)
    return `<fieldset class="case-options"><legend class="visually-hidden">${esc(q.cue)}</legend>
    ${q.options.map((option, i) => `<label><input type="radio" name="selection" value="${i}"><span>${esc(option)}</span></label>`).join("")}
  </fieldset>`;
  if (k === "line") return drawing();
  const [name, min, max, step, value, unit] = q.range;
  return `<div class="dial">
      <div id="case-live">${amountDisplay(k, value)}</div>
      <div class="range-label"><label for="case-dial">${name}</label> <output id="case-number" for="case-dial">${value}${unit}</output></div>
      <div class="range-set"><button type="button" data-adjust="-1" aria-label="${step}${unit}減らす">−</button>
      <input type="range" id="case-dial" min="${min}" max="${max}" value="${value}" step="${step}" aria-valuetext="${value}${unit}">
      <button type="button" data-adjust="1" aria-label="${step}${unit}増やす">＋</button></div>
      <p class="model-caption">${caption(k)}</p>
    </div>`;
}
export function promptPage(book, k, store) {
  const q = prompts[k],
    existing = seriesFor(store.records, k).length;
  const action =
    k === "deadline" && !first(store.records, "phone")
      ? "記録する"
      : q.action || "記録する";
  return `<div class="file-sheet writing" data-kind="${k}">
    ${photo(book, k)}
      <div class="filing-id">${label(q.page)}　／　${existing ? existing + 1 + "回目" : "最初の一枚"}</div>
      <h2>${esc(q.title)}</h2>
      <p class="letter-lead">${esc(q.lead)}</p>
    </div></aside>
    <div class="case-paper">
      <form id="filing-form">
        ${control(k)}
        <label for="case-memo" class="memo-label">${icon("pen")}ひと言メモ <small>任意</small></label>
        <textarea id="case-memo" maxlength="${MEMO}" rows="2" autocomplete="off" placeholder="${k === "line" ? "何を手がかりにした？" : "こう考えた理由を書き残す"}"></textarea>
        <div class="file-end"><small>${existing ? "前の記録も残ります。" : "このブラウザに保存します。"}</small>
          <button class="file-main" type="submit" ${q.range ? "" : "disabled"}>${action}${icon("right")}</button>
        </div>
      </form>
    </div>
  </div>`;
}

const related = {
  line: "test",
  reserve: "cash",
  order: "drawdown",
  crowd: "paths",
};
const reread = {
  phone: 44,
  night: 63,
  evidence: 27,
  deadline: 50,
  reserve: 57,
  table: 9,
};
export function entryPage(book, r, store, fresh) {
  const { kind: k } = r,
    { page, title } = prompts[k],
    records = store.records;
  const [headline, paragraph] = reflection(r, records);
  const versions = seriesFor(records, k);
  const idx = versions.findIndex((e) => e.id === r.id);
  const art = figure(r, records, book);
  const prev = versions[idx - 1],
    next = versions[idx + 1];
  const more = reread[k];
  const normal = store.p === page;
  return `<div class="file-sheet saved${fresh ? " newly-saved" : ""}" data-kind="${k}">
    ${photo(book, k)}
      <div class="filing-id">${label(page)}　／　${esc(title)}　${idx + 1}回目</div>
      <h2>${esc(headline)}</h2>
      <p class="reply-text">${esc(paragraph)}</p>
    </div></aside>
    <div class="case-paper">
      ${art}
      ${evidenceOf(r, records)}
      ${
        versions.length > 1
          ? `<div class="version-control">
        <button data-review="${prev?.id || ""}" ${prev ? "" : "disabled"}>${icon("left")}前の記録</button>
        <span>${idx + 1} / ${versions.length}</span>
        <button data-review="${next?.id || ""}" ${next ? "" : "disabled"}>次の記録${icon("right")}</button>
      </div>`
          : ""
      }
      <div class="file-actions">
        <button class="file-main" ${normal ? "data-finish" : `data-page="${page}"`}>${icon("book")}${normal ? "漫画に戻る" : label(page) + " を読む"}</button>
        <button class="file-light" data-new="${k}">${icon("repeat")}もう一度試す</button>
      </div>
      <div class="case-more">
        ${related[k] ? `<button data-lab="${related[k]}" data-lab-page="${page}">${icon("lab")}実験へ</button>` : ""}
        ${more && hasPage(store, more) ? `<button data-page="${more}">${icon("book")}${label(more)} と読み比べる</button>` : ""}
        <button data-archive>${icon("file")}記録を全部見る</button>
      </div>
      <div class="entry-date"><time datetime="${new Date(r.at).toISOString()}">${stamp(r.at)}</time>
        <button data-discard="${r.id}">この記録を削除</button></div>
    </div>
  </div>`;
}

function volume(book, store) {
  if (!hasPage(store, 52)) return "";
  const n = store.records.length;
  return `<div class="three-files">
    ${crop(book, 52, [0.276, 0.519])}
    <div class="third-folder">
      <div class="case-label"><b>検証記録</b><span>${n ? n + "件" : "未記入"}</span></div>
      <small>あなたの一冊</small>
    </div>
  </div>`;
}
// Keep the prompts and original art hidden until the page is read.
const hints = {
  night: "成績表にないもの",
  evidence: "時計を巻き戻す",
  deadline: "二度目の問い",
  reserve: "二つに分ける",
  table: "答えは食卓で",
  crowd: "真ん中はどこ？",
  order: "年末を二度迎える",
};
export function indexPage(book, store) {
  const { records } = store,
    n = records.length;
  const filled = kinds.filter((k) => first(records, k)).length;
  const firstChoice = first(records, "phone");
  return `<section class="archive-page">
    <div class="file-intro">
      <div class="binder-name"><span>オルカンに勝てん！　／　読書記録</span>
        <h2>${notebookTitle(store)}</h2>
        <p>${n ? "最初の答えを残したまま、何度でも試せます。" : "電話を取る。線を描く。漫画の中で選んだことが、あとで一冊の記録になります。"}</p>
      </div>
      ${volume(book, store) || folderIcon()}
    </div>
    <div class="case-commands">
      <strong>${filled} <small>/ 9 場面</small>　${n ? `${n}件の記録` : ""}</strong>
      ${n ? `<button class="file-main" data-print>${icon("download")}自分の一冊を作る</button>` : ""}
    </div>
    <div class="file-cards">
      ${kinds
        .map((k) => {
          const { title, page, cue, strip } = prompts[k],
            r = last(records, k);
          const available =
            hasPage(store, page) || r || page === 2 || page === 7;
          const rows = seriesFor(records, k),
            sealed =
              firstChoice &&
              k === "phone" &&
              !hasPage(store, 44) &&
              !first(records, "deadline");
          return `<article class="file-card${r ? " has-reply" : ""}">
          <button ${r ? `data-review="${r.id}"` : available ? `data-new="${k}"` : `data-page="${page}"`}>
            <span class="card-picture">${available ? crop(book, page, strip) : icon("book")}</span>
            <span><small>${label(page)}　${sealed ? "封入済み" : r ? rows.length + "件" : available ? "書き込む" : "漫画を開く"}</small>
            <strong>${available ? title : hints[k]}</strong>
            <span>${esc(sealed ? "封筒を開けて見返す" : r ? choice(r) : available ? cue : "このページから読む")}</span></span>${icon("right")}
          </button>
        </article>`;
        })
        .join("")}
    </div>
    <p class="file-guide">記録はこのブラウザに保存されます。「付箋」の書き出しで別の端末に移せます。共有リンクに、あなたの答えやメモは含まれません。</p>
  </section>`;
}
