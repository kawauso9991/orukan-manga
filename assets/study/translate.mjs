import { briefs } from "./briefs.mjs";
import { esc, icon } from "./icons.mjs?v=3";
import {
  localWorker,
  createTranslator,
  cachedFiles,
  MAX_CHARS,
  MAX_PDF,
  pdfText,
  sentences,
  numberMismatch,
} from "./engine.mjs";

// The local en-ja model sometimes turns an indefinite article into a
// numeral. Never edit the translation or touch the source displayed to a
// reader. A second, case-only pass is limited to two well-defined contexts.
// "A share", "A year", currencies and other legitimate counts stay intact.
export async function translateLine(text, worker, signal) {
  if (!/[a-zA-Z]/.test(text)) return { ja: text };
  const ja = await worker.translate(text);
  const original = { ja };
  if (
    signal.aborted ||
    !ja.startsWith("1") ||
    !numberMismatch(text, ja) ||
    numberMismatch(text, ja.slice(1))
  )
    return original;
  const noun =
    /^A (?:portfolio|benchmark|fund|mutual fund|stock index|market index)\b/.test(
      text,
    ) && /^1[ァ-ヶー]/.test(ja);
  // Fees are especially sensitive to negation and qualifiers. Accept only
  // a simple, affirmative percentage charge with the same meaning in all
  // three readings. No exception, currency or time condition can be elided.
  const annual =
    /^An annual (?:fee|charge) of \d+(?:\.\d+)?(?:%| percent) (?:is charged|applies)\.?$/.test(
      text,
    ) &&
    /^1年(?:会費|間?の?手数料)(?:は|の)?\d+(?:\.\d+)?%が(?:課金され|課され|かかり)ます。?$/.test(
      ja.normalize("NFKC"),
    );
  if (!noun && !annual) return original;
  // Only use a complete second output with the original numerical signature.
  // A failed optional pass must not lose a successful first translation.
  let alternative;
  try {
    alternative = await worker.translate("a" + text.slice(1));
  } catch (err) {
    if (signal.aborted) throw err;
    return worker.active ? original : { ...original, stopped: true };
  }
  if (!alternative || numberMismatch(text, alternative)) return original;
  const equivalent = noun
    ? ja === "1" + alternative
    : /^毎年\d+(?:\.\d+)?%の(?:手数料|費用|料金)が(?:課され|かかり|請求され)ます。?$/.test(
        alternative.normalize("NFKC"),
      );
  return equivalent ? { ja: alternative, first: ja } : original;
}

function firstReading(first) {
  const details = document.createElement("details");
  details.className = "alternate-reading";
  const summary = document.createElement("summary");
  summary.textContent = "最初の訳も見る";
  const note = document.createElement("p");
  note.textContent =
    "文頭の「A」や「An」が数字の「1」になった可能性があります。上の文は、最初の一文字を小文字にして訳し直したものです。";
  const initial = document.createElement("p");
  initial.textContent = first;
  details.append(summary, note, initial);
  return details;
}

// The form and its workers are scoped to this dialog. No source text, filename,
// or result is written to history, storage, analytics or the network.
export function translateForm(root, source, link) {
  root.innerHTML = `<div class="translation">
    <div class="source-name">${esc(source.title)}</div>
    <div class="translation-head"><h3>気になる一節を日本語で</h3><div>${link}</div></div>
    <p class="trans-detail">${source.lang === "英語" ? "原文を開き、読みたい英文を下の欄に貼り付けてください。" : "この資料の原文は日本語です。別の資料で気になった英文も、ここで訳せます。"} 保存したPDFなら、1ページずつ英文を取り出せます。</p>
    <div class="local-pdf">
      <input type="file" id="document-input" accept="application/pdf,.pdf" hidden>
      <div class="pdf-bar">
        <button id="pick-pdf" class="soft">${icon("file")}PDFを選ぶ</button>
        <span id="pdf-name">文字を選択できるPDF（25 MBまで）</span>
        <button id="forget-pdf" hidden>閉じる ${icon("x")}</button>
      </div>
      <div id="pdf-browse" hidden>
        <button id="pdf-less" aria-label="PDFの前のページ">${icon("left")}</button>
        <label>ページ <input id="pdf-number" type="number" min="1" inputmode="numeric"></label>
        <span id="pdf-size"></span>
        <button id="pdf-more" aria-label="PDFの次のページ">${icon("right")}</button>
      </div>
      <p id="pdf-status" role="status"></p>
    </div>
    <div class="trans-label"><label for="original-text"><b>英文</b>　<span id="text-count"></span></label><button class="remove-source" disabled>入力を消す</button></div>
    <textarea id="original-text" lang="en" translate="no" rows="4" spellcheck="false" autocomplete="off" autocorrect="off" autocapitalize="off" placeholder="ここに英文を貼り付けてください"></textarea>
    <div class="trans-controls">
      <button class="primary" id="run-local" disabled>${icon("translate")}日本語に訳す</button>
      <button class="soft" id="stop-local" hidden>中止</button>
      <small id="model-size">初回・再取得時は最大約42 MBの通信が必要です。</small>
    </div>
    <progress id="trans-progress" aria-label="翻訳の進み具合" hidden></progress>
    <p id="trans-status" role="status"></p>
    <div class="trans-privacy">英文・PDFは端末内で処理し、保存も送信もしません。翻訳用データのみMozillaの公開ストレージとjsDelivrから取得し、可能な場合はブラウザに保存します。<a class="plain" href="assets/study/vendor/SOURCES.txt" rel="noreferrer" target="_blank">使用技術</a></div>
    <div id="translation-output" hidden>
      <h3>機械翻訳</h3>
      <p class="trans-detail">数字や否定、専門用語を誤訳することがあります。原文と見比べてください。</p>
      <dl id="translated-lines"></dl>
      <p id="word-help"></p>
    </div>
  </div>`;
  const $ = (q) => root.querySelector(q);
  const input = $("#original-text"),
    run = $("#run-local"),
    stop = $("#stop-local"),
    status = $("#trans-status"),
    output = $("#translation-output"),
    entries = $("#translated-lines"),
    count = $("#text-count"),
    clear = $(".remove-source"),
    meter = $("#trans-progress"),
    file = $("#document-input"),
    pdfMessage = $("#pdf-status"),
    browse = $("#pdf-browse"),
    number = $("#pdf-number"),
    next = $("#pdf-more"),
    prev = $("#pdf-less"),
    pick = $("#pick-pdf"),
    forget = $("#forget-pdf"),
    size = $("#model-size");
  const kb = (n) => n.toLocaleString("ja-JP");
  let pdf,
    numPages = 0,
    page = 0,
    fromPage = "",
    pdfJob,
    reading = false;
  let worker,
    job,
    busy = false,
    disposed = false;
  const note = (el, msg, bad = false) => {
    el.textContent = msg;
    el.classList.toggle("problem", bad);
  };
  const cached = "端末に翻訳データがあります。再取得時は最大約42 MBです。";
  cachedFiles().then((ok) => {
    if (!disposed && ok && !busy && !worker) size.textContent = cached;
  });
  const en = /[A-Za-z]{2}/;
  function enabled() {
    const n = input.value.length;
    count.textContent = kb(n) + " / " + kb(MAX_CHARS) + " 字";
    count.classList.toggle("problem", n > MAX_CHARS);
    input.readOnly = busy || reading;
    run.disabled = busy || reading || n > MAX_CHARS || !en.test(input.value);
    run.hidden = busy;
    stop.hidden = !busy;
    meter.hidden = !busy;
    clear.disabled = busy || reading || !n;
    pick.disabled = busy || reading;
    forget.disabled = busy;
    prev.disabled = busy || reading || page <= 1;
    next.disabled = busy || reading || page >= numPages;
    number.disabled = busy || reading;
  }
  function changed() {
    entries.replaceChildren();
    output.hidden = true;
    enabled();
    const long = input.value.length > MAX_CHARS;
    const none = input.value.trim() && !en.test(input.value);
    note(
      status,
      long
        ? "一度に訳せるのは12,000字までです。英文を短く分けてください。"
        : none
          ? "英語から日本語に翻訳できます。英文を入力してください。"
          : "",
      long || !!none,
    );
  }
  input.oninput = () => {
    changed();
    if (fromPage && input.value !== fromPage)
      note(pdfMessage, "取り出した英文を編集中です。");
  };
  clear.onclick = () => {
    input.value = "";
    fromPage = "";
    note(pdfMessage, "");
    changed();
    input.focus();
  };
  const keep = () =>
    !input.value.trim() ||
    input.value === fromPage ||
    window.confirm("入力した英文と訳を、選んだPDFのページに置き換えますか？");
  function dropPDF() {
    pdfJob?.abort();
    pdf?.stop();
    pdf = null;
    numPages = page = 0;
    reading = false;
    fromPage = "";
    browse.hidden = true;
    forget.hidden = true;
    $("#pdf-name").textContent = "文字を選択できるPDF（25 MBまで）";
    note(pdfMessage, "");
    enabled();
  }
  forget.onclick = dropPDF;
  pick.onclick = () => file.click();
  async function showPage(n, approved = false) {
    if (!pdf || busy || reading) return;
    if (
      !Number.isInteger(n) ||
      n < 1 ||
      n > numPages ||
      (!approved && !keep())
    ) {
      number.value = page;
      return;
    }
    const selected = pdf;
    reading = true;
    enabled();
    note(pdfMessage, "英文を取り出しています…");
    try {
      const raw = await selected.call("page", [n]);
      if (disposed || pdf !== selected) return;
      page = n;
      number.value = page;
      input.value = fromPage = pdfText(raw);
      changed();
      if (!en.test(input.value))
        note(
          pdfMessage,
          "このページから英文を取り出せませんでした。画像だけのPDFや、文字が画像になった箇所には対応していません。",
          true,
        );
      else
        note(
          pdfMessage,
          "段組みや脚注で順番が変わる場合があります。訳す前に下の英文を編集できます。",
        );
    } catch (e) {
      if (disposed || pdf !== selected) return;
      dropPDF();
      note(pdfMessage, e.message, true);
      return;
    } finally {
      if (!disposed && pdf === selected) {
        reading = false;
        enabled();
      }
    }
  }
  prev.onclick = () => showPage(page - 1);
  next.onclick = () => showPage(page + 1);
  number.onchange = () => showPage(number.valueAsNumber);
  number.onkeydown = (e) => {
    if (e.key === "Enter") {
      e.preventDefault();
      number.blur();
    }
  };
  file.onchange = async () => {
    const f = file.files[0];
    file.value = "";
    if (!f || disposed || busy || reading) return;
    if (!f.size || f.size > MAX_PDF)
      return note(
        pdfMessage,
        "25 MB以下のPDFを選んでください。大きい場合は英文をコピーして下の欄に貼り付けられます。",
        true,
      );
    if (!keep()) return;
    dropPDF();
    pdfJob = new AbortController();
    const { signal } = pdfJob;
    reading = true;
    forget.hidden = false;
    $("#pdf-name").textContent = f.name;
    note(pdfMessage, "この端末でPDFを開いています…");
    enabled();
    try {
      const first = await f.slice(0, 1024).text();
      if (!first.includes("%PDF-"))
        throw Error("PDF形式のファイルを選んでください。");
      const parser = await localWorker("pdf-text", signal);
      if (signal.aborted) return parser.stop();
      pdf = parser;
      const buffer = await f.arrayBuffer();
      if (signal.aborted) return;
      const total = await pdf.call("open", [buffer], [buffer]);
      if (signal.aborted) return;
      if (!Number.isInteger(total) || total <= 0)
        throw Error("ページがありません。");
      numPages = total;
      number.max = total;
      $("#pdf-size").textContent = "/ " + numPages;
      reading = false;
      browse.hidden = false;
      await showPage(1, true);
    } catch (err) {
      if (signal.aborted) return;
      dropPDF();
      note(pdfMessage, err.message, true);
    }
  };

  function progress(label, n, max) {
    if (disposed) return;
    meter.max = max;
    meter.value = n;
    note(status, label);
  }
  stop.onclick = () => {
    job?.abort();
    worker?.stop();
    worker = null;
    busy = false;
    enabled();
    note(
      status,
      entries.childElementCount
        ? "翻訳を中止しました。訳し終えた部分は下で読めます。"
        : "翻訳を中止しました。",
    );
  };
  run.onclick = async () => {
    if (busy || disposed || run.disabled) return;
    const chunks = sentences(input.value);
    if (!chunks.length) return;
    if (chunks.length > 300)
      return note(
        status,
        "文が多いため、300文以内で分けてお試しください。",
        true,
      );
    if (!worker?.active) job = new AbortController();
    const { signal } = job;
    busy = true;
    entries.replaceChildren();
    output.hidden = true;
    enabled();
    progress("翻訳の準備中", 0, 1);
    try {
      if (!worker?.active) {
        const fresh = await createTranslator(
          signal,
          ({ label, count: loaded, total }) => {
            progress(
              label + "　" + Math.floor((loaded * 100) / total) + "％",
              loaded,
              total,
            );
          },
        );
        if (signal.aborted) return fresh.stop();
        worker = fresh;
      }
      size.textContent = worker.stored
        ? cached
        : "次回も最大約42 MBの通信が必要です。";
      $("#word-help").textContent =
        "この資料の用語　" +
        briefs[source.id].words.map((w) => w.join(" ＝ ")).join("　／　");
      for (const [i, text] of chunks.entries()) {
        progress(
          "端末内で翻訳中　" + (i + 1) + " / " + chunks.length,
          i,
          chunks.length,
        );
        const { ja, first, stopped } = await translateLine(
          text,
          worker,
          signal,
        );
        if (signal.aborted) return;
        const dt = document.createElement("dt"),
          dd = document.createElement("dd");
        dt.lang = "en";
        dt.translate = false;
        dt.textContent = text;
        dd.textContent = ja;
        if (first) dd.append(firstReading(first));
        if (numberMismatch(text, ja)) {
          const caution = document.createElement("small");
          caution.className = "figure-check";
          caution.textContent =
            "数字の表記や順序が原文と異なります。単位や桁も見比べてください。";
          dd.append(caution);
        }
        entries.append(dt, dd);
        output.hidden = false;
        if (stopped) {
          worker = null;
          note(
            status,
            "再翻訳の途中で処理が止まりました。この文は最初の訳を表示しています。" +
              (i + 1 < chunks.length
                ? "残りは、英文を短く区切ってもう一度お試しください。"
                : ""),
            true,
          );
          return;
        }
      }
      const flagged = entries.querySelectorAll(".figure-check").length;
      note(
        status,
        flagged
          ? "翻訳しました。数字の確認が必要な箇所が" + flagged + "件あります。"
          : "翻訳しました。",
      );
      const jump = document.createElement("button");
      jump.className = "link";
      jump.textContent = "訳を見る ↓";
      jump.onclick = () => output.scrollIntoView({ block: "start" });
      status.append(jump);
    } catch (e) {
      if (!signal.aborted) {
        note(status, e.message, true);
        worker?.stop();
        worker = null;
      }
    } finally {
      if (!signal.aborted) {
        busy = false;
        enabled();
      }
    }
  };
  changed();
  return {
    get hasWork() {
      return busy || reading || !!input.value.trim() || !!pdf;
    },
    destroy() {
      disposed = true;
      job?.abort();
      pdfJob?.abort();
      pdf?.stop();
      worker?.stop();
      input.value = "";
      entries.replaceChildren();
    },
  };
}
