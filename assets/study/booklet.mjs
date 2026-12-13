import { esc, icon } from "./icons.mjs?v=3";
import { first, last, kinds, prompts } from "./records.mjs";
import { label, notebookTitle } from "./file-pages.mjs";
import { cover, sheet } from "./book-art.mjs";
import { pdfFile } from "./press.mjs";

export function selection(store, version) {
  const pick = version === "first" ? first : last;
  return kinds.map((k) => pick(store.records, k)).filter(Boolean);
}
// The standalone, file: preview bundles its own nine source pages as data
// URIs. The published reader only decodes a local, same-origin page at a time.
let embedded;
async function pageImage(book, kind) {
  const p = prompts[kind].page;
  const img = new Image();
  if (location.protocol === "file:") {
    if (!embedded)
      embedded = new Promise((resolve, reject) => {
        const tag = document.createElement("script");
        tag.src = "assets/study/print-art.js";
        tag.onload = () => resolve(globalThis.orukanPrintArt);
        tag.onerror = () => {
          embedded = null;
          reject(Error("ローカル版の冊子用画像が見つかりません。"));
        };
        document.head.append(tag);
      });
    img.src = (await embedded)[p];
  } else {
    const url = new URL(book.pages[p - 1].src, location.href);
    if (url.origin !== location.origin)
      throw Error("この画像は冊子に使えません。");
    img.src = url.href;
  }
  try {
    await img.decode();
  } catch {
    throw Error(
      label(p) + " の画像が読み込めませんでした。再度お試しください。",
    );
  }
  return img;
}

export async function makeBook(
  book,
  store,
  version,
  includeNotes,
  notify,
  active,
) {
  const records = selection(store, version),
    pages = [];
  if (!records.length) throw Error("まだ記録がありません。");
  await document.fonts?.ready;
  for (let i = 0; i <= records.length; i++) {
    if (!active()) return;
    notify(i, records.length + 1);
    const r =
      i === 0
        ? records.find((r) => r.kind === "line") || records[0]
        : records[i - 1];
    const img = await pageImage(book, r.kind);
    if (!active()) return;
    pages.push(
      i === 0
        ? await cover(
            records,
            img,
            notebookTitle(store),
            version === "first" ? "最初の答え" : "最新の答え",
          )
        : await sheet(r, store.records, img, i, records.length, includeNotes),
    );
    img.removeAttribute("src");
  }
  if (active()) return { pages, pdf: pdfFile(pages) };
}

export function printMenu(book, store) {
  const newest = selection(store, "recent"),
    hasMemos = store.records.some((r) => r.text.trim());
  const html = `<div class="print-page">
    <div class="binder-name"><span>読書記録　／　PDF</span><h2>自分の一冊を作る</h2>
      <p>表紙と、記録のある場面を一枚ずつ。ページ番号を押すと漫画に戻れます。</p>
    </div>
    <div class="print-layout">
      <div class="print-settings">
       <fieldset id="press-options">
         <legend>どの回を収録する？</legend>
         <label><input type="radio" name="version" value="recent" checked>最新の答え</label>
         <label><input type="radio" name="version" value="first">最初の答え</label>
         <label class="include-memo"><input type="checkbox" id="memo-print" ${hasMemos ? "" : "disabled"}>ひと言メモも載せる</label>
       </fieldset>
       <p class="model-caption">自分の答えと、比較のために以前選んだ答えも入ります。付箋の内容や翻訳した英文は入りません。</p>
       <button class="file-main" id="compose">${icon("file")}PDFを作る（全${newest.length + 1}ページ）</button>
       <div id="press-progress" role="status" hidden></div>
       <a id="save-issue" class="file-main" hidden download="オルカンに勝てん-わたしの読書記録.pdf">${icon("download")}PDFを保存</a>
       <p class="file-guide">冊子は端末内で作ります。個人での読書用です。画像を含むため、初めて開く場面の読み込みに時間がかかることがあります。</p>
      </div>
      <div class="issue-preview">
        <div id="planned-contents"><strong>収録する場面</strong>
          ${newest.map((r) => `<div><b>${label(prompts[r.kind].page)}</b>${esc(prompts[r.kind].title)}</div>`).join("")}
        </div>
        <div id="proof-page" hidden>
          <div class="version-control">
            <button data-previous-sheet>${icon("left")}前</button>
            <span id="proof-indicator"></span>
            <button data-next-sheet>次${icon("right")}</button>
          </div>
          <img id="proof" alt="">
        </div>
      </div>
    </div></div>`;
  function wire(root, active, warn) {
    const $ = (k) => root.querySelector(k);
    const form = $("#press-options"),
      preview = $("#proof-page"),
      save = $("#save-issue"),
      status = $("#press-progress"),
      make = $("#compose");
    let urls = [],
      index = 0,
      savedURL = "";
    function clear() {
      urls.forEach((url) => URL.revokeObjectURL(url));
      urls = [];
      if (savedURL) URL.revokeObjectURL(savedURL);
      savedURL = "";
      $("#planned-contents").hidden = false;
      preview.hidden = save.hidden = status.hidden = true;
      make.hidden = false;
      save.removeAttribute("href");
      $("#proof").removeAttribute("src");
    }
    function show(n) {
      if (!urls[n]) return;
      index = n;
      $("#proof").src = urls[n];
      $("#proof").alt = n ? prompts[newest[n - 1].kind].title : "表紙";
      $("#proof-indicator").textContent = n + 1 + " / " + urls.length;
      $("[data-previous-sheet]").disabled = n === 0;
      $("[data-next-sheet]").disabled = n === urls.length - 1;
    }
    $("[data-previous-sheet]").onclick = () => show(index - 1);
    $("[data-next-sheet]").onclick = () => show(index + 1);
    form.onchange = clear;
    make.onclick = async () => {
      if (make.disabled) return;
      clear();
      warn("");
      make.disabled = true;
      form.disabled = true;
      const version = form.querySelector("input:checked").value;
      try {
        const result = await makeBook(
          book,
          store,
          version,
          $("#memo-print").checked,
          (i, n) => {
            status.hidden = false;
            status.textContent = "冊子を作っています　" + (i + 1) + " / " + n;
          },
          active,
        );
        if (!active() || !result) return;
        status.textContent = "できました。中身を確認して保存できます。";
        urls = result.pages.map((s) => URL.createObjectURL(s.picture));
        save.href = savedURL = URL.createObjectURL(result.pdf);
        $("#planned-contents").hidden = true;
        make.hidden = true;
        preview.hidden = save.hidden = false;
        show(0);
        save.focus({ preventScroll: true });
      } catch (e) {
        if (active()) {
          clear();
          warn(
            e.message?.match(/[\u3040-\u9fff]/)
              ? e.message
              : "冊子を作れませんでした。画像を読み込める状態でもう一度お試しください。",
          );
        }
      } finally {
        form.disabled = make.disabled = false;
      }
    };
    return clear;
  }
  return { html, wire };
}
