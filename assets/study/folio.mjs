import { library } from "./library.mjs";
import { guides } from "./guides.mjs?v=5";
import { briefs } from "./briefs.mjs";
import { icon, esc } from "./icons.mjs?v=3";
import {
  background,
  resourceURL,
  sceneLinks,
  sourceButton,
  sourceLabel,
  sourceTag,
  sourceType,
  validSource,
} from "./sources.mjs";
import { translateForm } from "./translate.mjs?v=6";

const code = (i) => String(i).padStart(2, "0");
const outbound = (url, text, cls = "") =>
  `<a class="${cls}" href="${esc(url)}" target="_blank" rel="noopener noreferrer">${esc(text)}${icon("external")}</a>`;
const linkLabel = (r) =>
  (["Excel", "CSV"].includes(sourceType(r)) ? "表を開く" : "原文を開く") +
  "　" +
  sourceLabel(r);

export function refCards(list) {
  return list
    .map(
      (r) => `<article class="source-item">
    <a class="ref" href="${esc(r.url)}" target="_blank" rel="noopener noreferrer">
     <span><small>${sourceTag(r)} ${code(r.id)}　／　${sourceLabel(r)}</small>${esc(r.title)}</span>${icon("external")}
    </a>
    <p>${esc(guides[r.id])}</p>
    <button class="open-brief" data-act="ref" data-id="${r.id}" aria-label="${sourceButton(r.id)}　${esc(r.title)}">${icon(r.lang === "英語" ? "translate" : "book")}${sourceButton(r.id)}${icon("right")}</button>
  </article>`,
    )
    .join("");
}

function digest(id, compare = false) {
  const { question, kind, answer, limit } = briefs[id],
    r = library[id];
  const extra = background[id];
  return `<article class="digest">
    <div class="source-name">${esc(r.title)}</div>
    <${compare ? "h3" : "h2"}>${esc(question)}</${compare ? "h3" : "h2"}>
    <p>${esc(answer)}</p>
    <div class="distinction"><strong>ここに注意</strong><p>${esc(limit)}</p></div>
    <small class="source-kind">資料の種類　／　${esc(kind)}</small>
    <div class="outbound">
      ${outbound(r.url, linkLabel(r))}
      ${extra ? outbound(extra[1], extra[0]) : ""}
    </div>
    ${compare ? `<button data-related="${id}" class="go-source">この資料を読む ${icon("right")}</button>` : ""}
  </article>`;
}

function aside(id) {
  const { words, other } = briefs[id];
  const { terms, scenes } = sceneLinks(id);
  return `<aside class="folio-rail">
    <h3>${icon("translate")} 英語で探すときは</h3>
    <dl>${words.map(([en, ja]) => `<div><dt lang="en">${esc(en)}</dt><dd>${esc(ja)}</dd></div>`).join("")}</dl>
    <h3>${icon("book")} 漫画で読み返す</h3>
    <div class="scene-refs">${scenes.map((s) => `<button data-scene="${s.page}"><b>P.${s.page}</b>${esc(s.title)}</button>`).join("")}</div>
    <div class="term-refs">${terms.map((t) => `<button data-topic="${t.key}">${esc(t.title)}</button>`).join("")}</div>
    <button data-switch="pair" class="also">${icon("library")} <span><small>もう一つの資料と読み比べる</small>${esc(briefs[other].question)}</span>${icon("right")}</button>
  </aside>`;
}

export function folio({ getPage, onChange, act }) {
  const dialog = document.createElement("dialog");
  dialog.id = "folio";
  dialog.setAttribute("aria-labelledby", "folio-heading");
  document.getElementById("shell").append(dialog);
  const $ = (sel) => dialog.querySelector(sel);
  let id = 0,
    section,
    translation,
    trail = [];
  function change(view, focus = true) {
    if (!["digest", "pair", "english"].includes(view)) return;
    section = view;
    dialog.dataset.section = view;
    dialog
      .querySelectorAll("[data-view]")
      .forEach((el) => (el.hidden = el.dataset.view !== view));
    dialog
      .querySelectorAll("nav button")
      .forEach((el) =>
        el.setAttribute("aria-pressed", String(el.dataset.switch === view)),
      );
    const pane = $(".folio-scroll");
    pane.scrollTop = 0;
    if (focus) pane.focus({ preventScroll: true });
  }
  function present(n, view = "digest") {
    if (!validSource(n)) return;
    translation?.destroy();
    id = n;
    const other = briefs[id].other;
    dialog.innerHTML = `<div class="folio-top">
     ${trail.length ? `<button data-previous aria-label="前の資料">${icon("left")}</button>` : icon("library")}
     <h2 id="folio-heading">図書室　<span>資料 ${code(id)} / 90</span></h2>
     <button data-link title="この資料のリンクをコピー" aria-label="資料のリンクをコピー">${icon("share")}<span>リンク</span></button>
     <button data-exit aria-label="資料を閉じる">${icon("x")}</button>
    </div>
    <div class="source-copy" role="status" hidden></div>
    <nav aria-label="資料の読み方">
      <button data-switch="digest">${icon("book")}日本語要約</button>
      <button data-switch="english">${icon("translate")}英文を翻訳</button>
      <button data-switch="pair">${icon("library")}読み比べ</button>
    </nav>
    <div class="folio-scroll" tabindex="-1">
      <div data-view="digest" class="folio-grid">${digest(id)}${aside(id)}</div>
      <div data-view="english" hidden></div>
      <div data-view="pair" hidden>
        <div class="compare-grid">
          <section><button class="go-source" data-switch="digest">${icon("left")} 資料 ${code(id)}</button>${digest(id)}</section>
          <section><button class="go-source" data-related="${other}">資料 ${code(other)} ${icon("right")}</button>${digest(other, true)}</section>
        </div>
      </div>
      <small class="source-notice">外部の資料は別のタブで開きます。ファイルのダウンロードや会員登録が必要な場合があります。要約は漫画を読むための解説で、原文の全文訳ではありません。</small>
    </div>`;
    translation = translateForm(
      $('[data-view="english"]'),
      library[id],
      outbound(library[id].url, linkLabel(library[id])),
    );
    if (!dialog.open) dialog.showModal();
    change(view);
    onChange();
  }
  function done() {
    if (!id) return;
    id = 0;
    trail = [];
    translation?.destroy();
    translation = null;
    dialog.replaceChildren();
    onChange();
  }
  function canLeave() {
    return (
      !translation?.hasWork ||
      window.confirm(
        "この資料を離れると、英文やPDF、訳文は消えます。移動してもよろしいですか？",
      )
    );
  }
  function close() {
    if (!canLeave()) return false;
    dialog.close();
    done();
    return true;
  }
  dialog.addEventListener("cancel", (event) => {
    if (!canLeave()) event.preventDefault();
  });
  dialog.addEventListener("close", () => {
    if (!dialog.open) done();
  });
  dialog.addEventListener("click", async (event) => {
    const b = event.target.closest("button");
    if (!b) return;
    const d = b.dataset;
    if ("exit" in d) return close();
    if (d.switch) return change(d.switch);
    if (d.related) {
      if (!canLeave()) return;
      trail.push({ id, section });
      if (trail.length > 16) trail.shift();
      return present(Number(d.related));
    }
    if ("previous" in d) {
      if (!canLeave()) return;
      const last = trail.pop();
      if (last) present(last.id, last.section);
      return;
    }
    if (d.topic || d.scene) {
      if (!close()) return;
      return act(d.topic ? "term" : "go", d.topic || d.scene);
    }
    if ("link" in d) {
      const out = $(".source-copy");
      const url =
        "https://kawauso9991.github.io/orukan-manga/" +
        resourceURL(getPage(), id);
      out.hidden = false;
      try {
        await navigator.clipboard.writeText(url);
        out.textContent = "資料へのリンクをコピーしました。";
        setTimeout(() => (out.hidden = true), 2600);
      } catch {
        out.innerHTML = `<label>このリンクをコピーできます <input type="url" readonly value="${esc(url)}"></label>`;
        out.querySelector("input").select();
      }
    }
  });
  return {
    open: present,
    close,
    get current() {
      return id;
    },
  };
}
