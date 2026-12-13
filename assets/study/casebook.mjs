import { esc, icon } from "./icons.mjs?v=3";
import { uid } from "./model.mjs?v=5";
import {
  prompts,
  validValue,
  validateRecords,
  last,
  LIMIT,
} from "./records.mjs";
import {
  promptPage,
  entryPage,
  indexPage,
  stageKey,
  notebookTitle,
} from "./file-pages.mjs";
import { attachPen } from "./trace.mjs";
import { amountDisplay } from "./record-figures.mjs";

export function casebook({
  book,
  get,
  save,
  onChange,
  refresh,
  act,
  failed,
  drafts,
  backup,
}) {
  const dialog = document.createElement("dialog");
  dialog.id = "file-room";
  dialog.setAttribute("aria-labelledby", "file-name");
  document.getElementById("shell").append(dialog);
  const $ = (selector) => dialog.querySelector(selector);
  let active = "",
    writing = false,
    dirty = false,
    working = false,
    rev = 0,
    source = null,
    dispose = null;
  function inform(msg) {
    const note = $(".file-status");
    if (!note) return;
    note.textContent = msg;
    note.hidden = !msg;
  }
  function status() {
    if (!active || !$(".pending-entries")) return;
    const panel = $(".pending-entries");
    const ids = drafts();
    panel.hidden = !failed() && !ids.length;
    if (!panel.hidden)
      panel.innerHTML =
        (ids.length
          ? "未保存の検証記録が" + ids.length + "件あります。"
          : "保存に失敗しました。") +
        "閉じる前に書き出してください。<button data-backup>読書データを書き出す</button>";
  }
  function render(body, key, mode) {
    dispose?.();
    dispose = null;
    rev++;
    writing = mode === "writing";
    dirty = false;
    active = key;
    dialog.dataset.mode = mode;
    dialog.innerHTML = `<div class="file-head">
      <div id="file-name">${icon("file")}${esc(notebookTitle(get()))}</div>
      ${mode !== "index" ? `<button data-archive>${icon("library")}一覧</button>` : ""}
      <button data-finish aria-label="ファイルを閉じる">${icon("x")}</button>
    </div>
    <div class="pending-entries" hidden role="alert"></div>
    <div class="file-status" hidden role="alert"></div>
    <div class="file-scroll" tabindex="-1">${body}</div>`;
    if (!dialog.open) dialog.showModal();
    const scroller = $(".file-scroll");
    scroller.scrollTop = 0;
    scroller.focus({ preventScroll: true });
    status();
    onChange();
  }
  function list() {
    render(indexPage(book, get()), "book", "index");
  }
  function read(r, fresh = false) {
    if (!r) return list();
    render(entryPage(book, r, get(), fresh), r.kind, "entry");
  }
  function form(k) {
    if (!Object.hasOwn(prompts, k)) return list();
    render(promptPage(book, k, get()), k, "writing");
    const q = prompts[k];
    let value = q.range?.[4] ?? null;
    const form = $("#filing-form"),
      submit = form.querySelector('[type="submit"]');
    function update(v) {
      dirty = true;
      value = v;
      submit.disabled = !validValue(k, v) || working;
    }
    $("#case-memo").oninput = () => {
      dirty = true;
    };
    if (q.options)
      form.onchange = (e) => {
        if (e.target.name === "selection") update(Number(e.target.value));
      };
    if (k === "line") attachPen($(".plot-wrap"), update);
    if (q.range) {
      const input = $("#case-dial");
      function measure() {
        const n = input.valueAsNumber;
        const amount = n.toLocaleString("ja-JP") + q.range[5];
        update(n);
        $("#case-number").textContent = amount;
        input.setAttribute("aria-valuetext", amount);
        $("#case-live").innerHTML = amountDisplay(k, n);
        $('[data-adjust="-1"]').disabled = n === q.range[1];
        $('[data-adjust="1"]').disabled = n === q.range[2];
      }
      input.oninput = measure;
      for (const button of form.querySelectorAll("[data-adjust]"))
        button.onclick = () => {
          input.stepUp(Number(button.dataset.adjust));
          measure();
        };
    }
    form.onsubmit = async (e) => {
      e.preventDefault();
      if (working || !validValue(k, value)) return;
      if (get().records.length >= LIMIT)
        return inform(
          "記録が2,000件に達しました。書き出した後、不要な記録を整理してください。",
        );
      const [r] = validateRecords([
        {
          id: uid(),
          kind: k,
          at: Date.now(),
          value,
          text: $("#case-memo").value.trim(),
        },
      ]);
      working = true;
      submit.disabled = true;
      form.inert = true;
      try {
        get().records.push(r);
        await save();
        dirty = false;
        read(r, true);
        refresh();
      } finally {
        working = false;
        form.inert = false;
        submit.disabled = false;
      }
    };
  }
  const canLeave = () =>
    !working &&
    (!writing ||
      !dirty ||
      window.confirm(
        "まだ記録していません。書きかけの内容を破棄してもよろしいですか？",
      ));
  function done() {
    if (!active) return;
    dispose?.();
    dispose = null;
    active = "";
    dirty = writing = false;
    rev++;
    dialog.replaceChildren();
    onChange();
    if (source?.isConnected) source.focus({ preventScroll: true });
    source = null;
  }
  function close() {
    if (!canLeave()) return false;
    dialog.close();
    done();
    return true;
  }
  function open(key) {
    if (active && !canLeave()) return;
    source = document.activeElement;
    if (!Object.hasOwn(prompts, key)) return list();
    const r = last(get().records, key);
    if (r) read(r);
    else form(key);
  }
  async function printing() {
    const token = rev;
    const btn = $("[data-print]");
    btn.disabled = true;
    try {
      const { printMenu } = await import("./booklet.mjs");
      if (rev !== token) return;
      const state = get();
      const controls = printMenu(book, state);
      render(controls.html, "book", "print");
      const page = rev;
      dispose = controls.wire(dialog, () => rev === page, inform);
    } catch {
      inform(
        "冊子の準備ができませんでした。通信を確認してもう一度お試しください。",
      );
    } finally {
      btn.disabled = false;
    }
  }
  dialog.oncancel = (e) => {
    if (!canLeave()) e.preventDefault();
  };
  dialog.onclose = () => {
    if (!dialog.open) done();
  };
  dialog.onclick = async (e) => {
    const b = e.target.closest("button");
    if (!b || working) return;
    const d = b.dataset,
      store = get();
    if ("backup" in d) return backup();
    if ("finish" in d) return close();
    if ("archive" in d) return canLeave() && list();
    if ("review" in d)
      return read(store.records.find((r) => r.id === d.review));
    if (d.new) return form(d.new);
    if (d.page) {
      if (!close()) return;
      return act("go", d.page);
    }
    if (d.lab) {
      if (!close()) return;
      if (store.p !== Number(d.labPage)) act("go", d.labPage);
      return act("lab", d.lab);
    }
    if ("print" in d) return printing();
    if (d.discard) {
      const r = store.records.find((r) => r.id === d.discard);
      if (!r) return list();
      if (
        !window.confirm(
          "この一枚を削除しますか？　同じ場面のほかの記録は残ります。",
        )
      )
        return;
      working = true;
      try {
        store.records = store.records.filter((x) => x.id !== r.id);
        const saved = await save();
        list();
        refresh();
        if (!saved)
          inform(
            "削除結果を保存できませんでした。端末の空き容量をご確認ください。",
          );
      } finally {
        working = false;
      }
    }
  };
  return {
    open,
    close,
    status,
    get current() {
      return active ? (active === stageKey(get().p) ? "1" : "book") : "";
    },
  };
}
