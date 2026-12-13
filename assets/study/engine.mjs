import { assets, transferSize, cacheName } from "./engine-assets.mjs";
const scripts = new Map();
const abort = () => new DOMException("中止しました", "AbortError");
const check = (signal) => {
  if (signal?.aborted) throw abort();
};
function deadline(limit = 60000) {
  let id;
  const promise = new Promise((_, reject) => {
    id = setTimeout(
      () =>
        reject(
          Error(
            "処理に時間がかかっています。短い英文や別のページで再度お試しください。",
          ),
        ),
      limit,
    );
  });
  return { promise, clear: () => clearTimeout(id) };
}
function loadScript(key) {
  if (!scripts.has(key)) {
    const loading = new Promise((resolve, reject) => {
      const tag = document.createElement("script");
      const fail = () => {
        tag.remove();
        scripts.delete(key);
        reject(
          Error(
            "読み込みに失敗しました。通信状態を確認して、もう一度お試しください。",
          ),
        );
      };
      tag.onload = () => {
        const code = globalThis.orukanWorkers?.[key];
        if (!code) return fail();
        tag.remove();
        resolve(code);
      };
      tag.onerror = fail;
      tag.src = "assets/study/vendor/" + key + ".js?v=1";
      document.head.append(tag);
    });
    scripts.set(key, loading);
  }
  return scripts.get(key);
}

export async function localWorker(key, signal) {
  if (!["pdf-text", "bergamot"].includes(key)) throw TypeError("worker");
  if (typeof Worker === "undefined")
    throw Error(
      "この環境は端末内の処理に対応していません。最近のブラウザで開いてください。",
    );
  check(signal);
  const watch = deadline(30000);
  let code;
  try {
    code = await Promise.race([loadScript(key), watch.promise]);
  } finally {
    watch.clear();
  }
  check(signal);
  const url = URL.createObjectURL(
    new Blob([code], { type: "text/javascript" }),
  );
  let worker,
    request = 0,
    waiting,
    dead = false;
  try {
    worker = new Worker(url);
  } finally {
    URL.revokeObjectURL(url);
  }
  const problem = () =>
    Error(
      key === "pdf-text"
        ? "このPDFから文字を取り出せませんでした。選択できる英文は、コピーして下の欄に貼り付けられます。"
        : "この端末で翻訳を実行できませんでした。ブラウザを更新するか、ほかのタブを閉じてから再度お試しください。",
    );
  function stop(err) {
    if (dead) return;
    dead = true;
    signal?.removeEventListener("abort", cancel);
    worker.terminate();
    waiting?.reject(err || abort());
    waiting = null;
  }
  const cancel = () => stop();
  signal?.addEventListener("abort", cancel, { once: true });
  worker.onerror = (e) => {
    e.preventDefault();
    stop(problem());
  };
  worker.onmessageerror = () => stop(problem());
  worker.onmessage = ({ data: { id, result, error } }) => {
    if (!waiting || waiting.id !== id) return;
    if (error)
      waiting.reject(
        error.name === "PasswordException"
          ? Error(
              "パスワードが必要なPDFは対象外です。読める部分をコピーして下の欄に貼り付けてください。",
            )
          : problem(),
      );
    else waiting.resolve(result);
    waiting = null;
  };
  async function call(name, args, transfer = []) {
    check(signal);
    if (dead || waiting) throw problem();
    const timer = deadline();
    try {
      return await Promise.race([
        new Promise((resolve, reject) => {
          const id = ++request;
          waiting = { id, resolve, reject };
          worker.postMessage({ id, name, args }, transfer);
        }),
        timer.promise,
      ]);
    } catch (err) {
      stop(err);
      throw err;
    } finally {
      timer.clear();
    }
  }
  return {
    call,
    stop: cancel,
    get active() {
      return !dead;
    },
  };
}

export const checked = async (bytes, a) =>
  bytes.byteLength === a.size &&
  [...new Uint8Array(await crypto.subtle.digest("SHA-256", bytes))]
    .map((n) => n.toString(16).padStart(2, "0"))
    .join("") === a.hash;
export const openCache = async () => {
  try {
    return await globalThis.caches.open(cacheName);
  } catch {
    return null;
  }
};
export async function cachedFiles() {
  try {
    if (!(await globalThis.caches?.has(cacheName))) return false;
    const cache = await openCache();
    const urls = new Set((await cache.keys()).map((x) => x.url));
    return assets.every((a) => urls.has(a.url));
  } catch {
    return false;
  }
}

// Keep the network API closed over the manifest. Neither text nor the user's
// document, page or search term can become part of a request.
async function receive(a, signal, onBytes) {
  const controller = new AbortController();
  const cancel = () => controller.abort();
  let timer;
  function reset() {
    clearTimeout(timer);
    timer = setTimeout(cancel, 45000);
  }
  signal.addEventListener("abort", cancel, { once: true });
  reset();
  try {
    const response = await globalThis.fetch(a.url, {
      signal: controller.signal,
      credentials: "omit",
      referrerPolicy: "no-referrer",
      cache: "no-store",
      redirect: "error",
    });
    if (!response.ok) throw Error("download");
    if (!response.body?.getReader) return await response.arrayBuffer();
    const reader = response.body.getReader(),
      bytes = new Uint8Array(a.size);
    let used = 0;
    for (;;) {
      const { value, done } = await reader.read();
      if (done) break;
      if (used + value.byteLength > a.size) {
        cancel();
        throw Error("size");
      }
      bytes.set(value, used);
      used += value.byteLength;
      reset();
      onBytes(used);
    }
    if (used !== a.size) throw Error("size");
    return bytes.buffer;
  } catch {
    check(signal);
    throw Error(
      "翻訳データを取得できません。通信状態を確認して、もう一度お試しください。日本語要約はそのまま読めます。",
    );
  } finally {
    clearTimeout(timer);
    signal.removeEventListener("abort", cancel);
  }
}

export async function createTranslator(signal, onProgress) {
  if (
    !globalThis.crypto?.subtle ||
    typeof WebAssembly === "undefined" ||
    typeof DecompressionStream === "undefined"
  )
    throw Error(
      "このブラウザでは翻訳データを確認できません。最新版のブラウザで学習編の公開ページを開いてください。",
    );
  const cache = await openCache(),
    data = {};
  let done = 0,
    stored = !!cache;
  const update = (label, count = done) => {
    check(signal);
    onProgress({ label, count, total: transferSize });
  };
  for (const a of assets) {
    update("翻訳データを確認中");
    let bytes = null;
    try {
      bytes = await (await cache?.match(a.url))?.arrayBuffer();
    } catch {}
    check(signal);
    if (!bytes || !(await checked(bytes, a))) {
      check(signal);
      const report = (used) => update("翻訳データを取得中", done + used);
      report(0);
      bytes = await receive(a, signal, report);
      check(signal);
      if (!(await checked(bytes, a)))
        throw Error(
          "翻訳データの内容が一致しません。安全のため読み込みを止めました。時間をおいて再度お試しください。",
        );
      if (cache) {
        try {
          await cache.put(a.url, new Response(bytes));
        } catch {
          stored = false;
        }
      }
    }
    if (a.gzip) {
      check(signal);
      const stream = new Blob([bytes])
        .stream()
        .pipeThrough(new DecompressionStream("gzip"));
      bytes = await new Response(stream).arrayBuffer();
      if (!(await checked(bytes, a.gzip)))
        throw Error("翻訳データを展開できませんでした。");
    }
    data[a.key] = bytes;
    done += a.size;
  }
  update("端末で翻訳の準備中");
  const worker = await localWorker("bergamot", signal);
  const pair = { from: "en", to: "ja" };
  const { wasm, model, lex, srcvocab, trgvocab } = data;
  try {
    await worker.call("initialize", [{ binary: wasm }], [wasm]);
    await worker.call(
      "loadTranslationModel",
      [pair, { model, shortlist: lex, vocabs: [srcvocab, trgvocab] }],
      [model, lex, srcvocab, trgvocab],
    );
    return {
      stored,
      get active() {
        return worker.active;
      },
      stop: worker.stop,
      async translate(text) {
        const result = await worker.call("translate", [
          {
            models: [pair],
            texts: [{ text, html: false, qualityScores: false }],
          },
        ]);
        const ja = result?.[0]?.target?.text?.trim();
        if (!ja)
          throw Error(
            "この文の訳を作れませんでした。短く区切って試してください。",
          );
        return ja;
      },
    };
  } catch (e) {
    worker.stop();
    throw e;
  }
}

// A mismatch is a prompt to read the original. Japanese counters and changes
// of units are common, so never silently "correct" a translation.
function figures(line) {
  const text = line
    .normalize("NFKC")
    .toLowerCase()
    .replace(/−/g, "-")
    .replace(/(\d),(?=\d{3}(?!\d))/g, "$1")
    .replace(/basis points?\b|bps\b|ベーシスポイント/g, "bp")
    .replace(/percent(?:age)?\b|パーセント/g, "%")
    .replace(/trillions?\b/g, "兆")
    .replace(/billions?\b/g, "十億")
    .replace(/millions?\b/g, "百万")
    .replace(/thousands?\b/g, "千")
    .replace(/times\b/g, "倍");
  const values =
    text.match(
      /-?(?:\d+(?:\.\d+)?|\.\d+)(?:\s*(?:bp|%|兆|十億|百万|千|億|万|倍))?/g,
    ) || [];
  // Keep order: a fall from 10% to 5% is not a rise from 5% to 10%.
  return values
    .map((x) =>
      x.replace(/\s/g, "").replace(/^(-?)\./, (_, minus) => minus + "0."),
    )
    .join("|");
}
export const numberMismatch = (en, ja) => figures(en) !== figures(ja);

export const MAX_CHARS = 12000;
export const MAX_PDF = 25 * 1024 * 1024;
export function pdfText(raw) {
  return raw
    .normalize("NFKC")
    .replace(/\r\n?/g, "\n")
    .replace(/[\u0000-\u0008\u000b-\u001f\u007f\u00ad]/g, "")
    .replace(/([A-Za-z])-\s*\n[ \t]*([a-z])/g, "$1$2")
    .split(/\n\s*\n/)
    .map((s) => s.trim().replace(/\s+/g, " "))
    .filter(Boolean)
    .join("\n\n");
}

// Short segments make it possible to check a result against the exact English
// input and stop immediately. Keep decimals, names and abbreviations intact.
export function sentences(text, max = 360) {
  const parts = [];
  const segmenter =
    typeof Intl?.Segmenter === "function" &&
    new Intl.Segmenter("en", { granularity: "sentence" });
  for (const para of text.replaceAll("\r", "").split(/\n\s*\n/)) {
    const clean = para.replace(/\s+/g, " ").trim();
    if (!clean) continue;
    const strings = segmenter
      ? [...segmenter.segment(clean)].map((s) => s.segment)
      : [clean];
    let carry = "";
    for (const str of strings) {
      let line = (carry + str).trimStart();
      carry = "";
      if (
        /\b(?:e\.g|i\.e|U\.S|U\.K|No|Fig|vol|Dr|al)\.\s*$/i.test(line) &&
        line.length < max
      ) {
        carry = line;
        continue;
      }
      while (line.length > max) {
        let cut = line.lastIndexOf(" ", max);
        if (cut < 1)
          cut = max - (/[\uD800-\uDBFF]/.test(line[max - 1]) ? 1 : 0);
        parts.push(line.slice(0, cut));
        line = line.slice(cut).trimStart();
      }
      if (line.trim()) parts.push(line.trim());
    }
    if (carry.trim()) parts.push(carry.trim());
  }
  return parts;
}
