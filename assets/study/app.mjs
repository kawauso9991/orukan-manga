import { pages } from "./pages.mjs?v=5";
import { script, speakerLabel } from "./voices.mjs";
import { topics, byKey } from "./topics.mjs?v=5";
import { folio, refCards as refs } from "./folio.mjs?v=6";
import { findSources, sourceLanguages, validSource } from "./sources.mjs";
import { library } from "./library.mjs";
import { pairs, routes } from "./revisit.mjs";
import {
  blank,
  decode,
  merge,
  validPage,
  validKey,
  sameNote,
  colors,
  uid,
  progress,
  quizzes, reviewQuestions,
  dayIndex,
  revisitPage,
  topicMatches,
} from "./model.mjs?v=10";
import { labs, forPage, runLab } from "./labs.mjs?v=10";
import { scene } from "./scenes.mjs?v=5";
import { icon, esc } from "./icons.mjs?v=3";
import { reader } from "./reader.mjs?v=7";
import { mountTails } from "../balloon-joins.mjs?v=1";
import { casebook } from "./casebook.mjs";
import { fileEntry, stageKey, quickChoice } from "./file-pages.mjs";
let viewer, atlas, fileRoom;

const $ = (id) => document.getElementById(id);
const panel = $("panel"),
  modal = $("modal"),
  art = $("page"),
  paper = $("paper");
import { journal } from "./journal.mjs?v=5";
const tabs = {
  page: ["book", "解説"],
  library: ["library", "図書室"],
  lab: ["lab", "実験"],
  notes: ["pin", "付箋"],
  again: ["repeat", "再読"],
  quiz: ["check", "復習"],
};
const button = (cmd, key, label, cl = "link") =>
  '<button class="' +
  cl +
  '" data-act="' +
  cmd +
  '" data-id="' +
  esc(key) +
  '">' +
  label +
  "</button>";
const go = (p, label = "P." + p, cl = "chip") => button("go", p, label, cl);
const topic = (key, cl = "chip") => button("term", key, byKey[key].title, cl);
const header = (caption, title) =>
  '<div class="kicker">' + caption + "</div><h2>" + title + "</h2>";
const action = (cmd, key, txt, ico = "arrow") =>
  button(cmd, key, txt + icon(ico), "primary");
const issues = new Set();
let book,
  store = blank(),
  p = 1,
  tab = "page",
  term = "",
  lab = "",
  query = "",
  libType = "terms",
  sourceLang = "all",
  filter = -1,
  rev = "all",
  qIndex = dayIndex(),
  answered = false,
  route = null,
  placing = false,
  timer,
  returnPage = null,
  editing = false;
const current = () => pages[p - 1];
const series = () => (route == null ? null : routes[route][1]);
const narrowView = matchMedia("(max-width: 850px)");
const isNarrow = () => narrowView.matches;
const openDialog = (title, html) => {
  $("modal-title").textContent = title;
  $("modal-body").innerHTML = html;
  if (!modal.open) modal.showModal();
  $("modal-body").scrollTop = 0;
};
function notify(text, ms = 3200) {
  clearTimeout(timer);
  $("toast").textContent = text;
  $("toast").hidden = false;
  timer = setTimeout(() => ($("toast").hidden = true), ms);
}
function warn(message) {
  issues.add(message);
  notify(message, 5500);
}
let log;
function save() {
  return log.save().then((ok) => {
    if (ok) issues.clear();
    fileRoom?.status();
    return ok;
  });
}
function drawTabs() {
  $("tabs").innerHTML = Object.entries(tabs)
    .map(
      ([key, [ico, t]]) =>
        '<button data-act="tab" data-id="' +
        key +
        '" aria-pressed="' +
        (tab === key) +
        '">' +
        icon(ico) +
        t +
        (key === "notes" && store.notes.length
          ? "<sup>" + store.notes.length + "</sup>"
          : "") +
        "</button>",
    )
    .join("");
}
function syncHash() {
  let params = new URLSearchParams({ p: String(p) });
  if (tab === "page" && term) params.set("term", term);
  if (
    tab !== "page" &&
    ["again", "lab", "library", "quiz", "notes"].includes(tab)
  )
    params.set("view", tab);
  if (tab === "library" && libType !== "terms") params.set("shelf", libType);
  if (tab === "library" && libType === "refs" && sourceLang !== "all") params.set("lang", sourceLang);
  if (atlas?.current) params.set("ref", atlas.current);
  if (fileRoom?.current) params.set("file",fileRoom.current);
  if (tab === "lab" && lab) params.set("lab", lab);
  if (tab === "quiz") { params.set("q", quizzes[qIndex].id); if (rev!=="all") params.set("set",rev); }
  if (route !== null) params.set("route", route);
  try {
    history.replaceState(null, "", "#" + params);
  } catch {}
}
function fromHash() {
  const args = new URLSearchParams(location.hash.slice(1));
  const ref = Number(args.get("ref"));
  if (fileRoom.current && !fileRoom.close()) return syncHash();
  if (atlas.current && !atlas.close()) return syncHash();
  const hasFile = ["1","book"].includes(args.get("file"));
  const n = Number(args.get("p")),
    v = args.get("view"),
    t = args.get("term"),
    l = args.get("lab"),
    r = Number(args.get("route"));
  const quiz = quizzes.findIndex((x) => x.id === args.get("q"));
  answered = false;
  rev = quizzes[quiz]?.comic ? "comic" : "all";
  qIndex = quiz < 0 ? dayIndex() : quiz;
  p = validPage(n) ? n : v === "quiz" ? quizzes[qIndex].page : store.p;
  route =
    args.has("route") && Number.isInteger(r) && routes[r]?.[1].includes(p)
      ? r
      : null;
  tab = Object.hasOwn(tabs, v) ? v : "page";
  if (tab === "library") {
    sourceLang = Object.hasOwn(sourceLanguages,args.get("lang")) ? args.get("lang") : "all";
    libType = ["pages", "refs"].includes(args.get("shelf")) ? args.get("shelf") : "terms";
    query = "";
  }
  term = tab === "page" && validKey(t) ? t : "";
  lab = labs.some((a) => a[0] === l) ? l : "";
  visit();
  if (term && isNarrow()) $("companion").scrollIntoView({ block: "start" });
  if (tab !== "page") {
    if (isNarrow()) $("companion").scrollIntoView({ block: "start" });
    const pair = Number(args.get("pair"));
    if (
      tab === "again" &&
      args.has("pair") &&
      Number.isInteger(pair) &&
      pairs[pair]?.[0] === p
    )
      if (!validSource(ref) && !hasFile) showPair(pair);
  }
  if (validSource(ref)) atlas.open(ref);
  else if (hasFile) fileRoom.open(args.get("file")==="book"?"book":stageKey(p));
}
function visit() {
  store.p = p;
  if (!store.seen.includes(p)) store.seen.push(p);
  const saved = save();
  updatePaper();
  draw();
  return saved;
}
function jump(n, preserve = false) {
  if (!validPage(n)) return;
  if (modal.open) modal.close();
  if (!preserve && n !== p && (!returnPage || route !== null))
    returnPage = { p, route, tab, term, lab, panelTop: panel.scrollTop, row: viewer.snapshot(), paperTop: $("stage").scrollTop };
  if (!preserve) route = null;
  if (placing) updatePlacement(false);
  p = n;
  tab = "page";
  term = "";
  lab = "";
  placing = false;
  const saved = visit();
  if (isNarrow()) window.scrollTo(0, 0);
  return saved;
}
function preferences() {
  const shell = $("shell");
  const controls = [...document.querySelectorAll("button[data-type]")];
  function apply(value) {
    shell.dataset.type = ["small", "normal", "large"].includes(value) ? value : "normal";
    for (const b of controls)
      b.setAttribute("aria-pressed", b.dataset.type === shell.dataset.type);
  }
  let value;
  try { value = localStorage.getItem("orukan-study-type"); } catch {}
  apply(value);
  for (const b of controls) b.onclick = () => {
    apply(b.dataset.type);
    try { localStorage.setItem("orukan-study-type", shell.dataset.type); } catch {}
  };
}
function paperSpot(key) {
  return [...paper.querySelectorAll(".hot")].find(b => b.dataset.id === key);
}
function revealSpot(key) {
  const stage = $("stage");
  const spot = paperSpot(key);
  if (isNarrow()) {
    if (!spot) return window.scrollTo(0, 0);
    const r = spot.getBoundingClientRect();
    const y = r.top + scrollY;
    window.scrollTo(0, y + Math.min(r.height, innerHeight / 2) < innerHeight - 30 ? 0 : y - Math.max(35, (innerHeight - r.height) / 2));
  } else if (spot) {
    if (viewer.focusAt((parseFloat(spot.style.top)+parseFloat(spot.style.height)/2)/100)) return;
    const r = spot.getBoundingClientRect(), box = stage.getBoundingClientRect();
    if (r.top < box.top + 16 || r.bottom > box.bottom - 14)
      stage.scrollTop += r.top - box.top + (r.height - box.height) / 2;
  }
}
function updatePaper() {
  const page = current(),
    data = book.pages[p - 1];
  if (art.dataset.n !== String(p)) {
    art.dataset.n = String(p);
    $("image-error").hidden = true;
    mountTails(art,p);
    if (p !== 1) art.src = data.src;
    art.alt = "P." + p + " " + page.title;
  }
  document.title = page.title + "｜オルカンに勝てん！ P." + p;
  $("ordinary").href = "read.html#p=" + p;
  $("chapter").textContent = series()
    ? routes[route][0] + " " + (series().indexOf(p) + 1) + "/" + series().length
    : book.chapters.filter((c) => c.page <= p).at(-1).title;
  $("num").value = p;
  $("slider").value = p;
  $("slider").style.setProperty("--pct", ((p - 1) / 106) * 100 + "%");
  $("hints").setAttribute("aria-pressed", store.hints);
  $("pin").classList.toggle("active", placing);
  paper.classList.toggle("placing", placing);
  $("areas").innerHTML = areasFor(p);
  viewer.paint();
  if (term && !isNarrow()) revealSpot(term);
}
function areasFor(number) {
  const page = pages[number-1];
  const marks = store.notes.filter((m) => m.p === number);
  return placing
    ? ""
    : (store.hints
        ? page.areas
            .map(
              ({ key, box: [x, y, w, h] }, i) =>
                '<button data-act="term" data-id="' +
                key +
                '" class="hot ' +
                (number === p && term === key ? "lit" : "") +
                '" aria-label="' +
                esc((i + 1) + "　" + scene(page.page, key)[0]) +
                '" title="' +
                esc(scene(page.page, key)[0]) +
                '" style="left:' +
                x +
                "%;top:" +
                y +
                "%;width:" +
                w +
                "%;height:" +
                h +
                '%"><span>' +
                (i + 1) +
                "</span></button>",
            )
            .join("")
        : "") +
      (store.hints ? marks : [])
        .map(
          (m, i) =>
            '<button class="marker c' +
            m.c +
            '" aria-label="付箋 ' +
            (i + 1) +
            " " +
            colors[m.c] +
            '" title="' +
            esc(m.text || colors[m.c]) +
            '" data-act="edit" data-id="' +
            m.id +
            '" style="left:' +
            (m.x ?? 97) +
            "%;top:" +
            (m.y ?? 8 + 7 * (i % 13)) +
            '%">' +
            (i + 1) +
            "</button>",
        )
        .join("");
}
function direct() {
  const ids = library.slice(1).filter((r) => r.pages.includes(p));
  const targets = [
    ...new Set(
      book.links
        .filter((l) => l.page === p && l.type === "internal")
        .map((l) => l.target),
    ),
  ];
  if (!ids.length && !targets.length) return "";
  return (
    '<details class="ruled"><summary>このページの出典・参照　' +
    (ids.length + targets.length) +
    "</summary>" +
    targets.map((n) => go(n)).join("") +
    refs(ids) +
    "</details>"
  );
}
function labLink([key, page, title], i) {
  return button(
    "lab",
    key,
    "<span>" +
      icon("lab") +
      "</span><span><small>実験 " +
      String((i ?? labs.findIndex((l) => l[0] === key)) + 1).padStart(2, "0") +
      "　 ·　P." +
      page +
      "</small>" +
      title +
      "</span>" +
      icon("right"),
    "experiment",
  );
}
function showPage() {
  const info = current(),
    items = forPage(p);
  let html = series()
    ? '<div class="banner">' +
      routes[route][0] +
      button("stop-route", "", "通常の順番へ") +
      "</div>"
    : "";
  if (returnPage)
    html += button(
      "back-page",
      returnPage.p,
      icon("left") +
        "元の P." +
        returnPage.p +
        (returnPage.route !== null ? " のコース" : "") +
        " へ",
      "back",
    );
  html +=
    header(
      "P. " + String(p).padStart(3, "0") + "　／　読みどころ",
      info.title,
    ) +
    '<p class="intro">' +
    info.guide +
    "</p>" + fileEntry(store,p);
  if (series() && series().at(-1) === p)
    html += action("tab", "again", "別のコースを読む");
  html +=
    '<h3>この場面を深掘り</h3><div class="prompts">' +
    info.areas.map(({ key }, i) =>
      button("term", key,
        (store.hints ? "<b>" + (i + 1) + "</b>" : "") +
        "<span>" + esc(scene(p, key)[0]) + "</span>" + icon("right"), "prompt")
    ).join("") +
    "</div>";
  if (p <= 3 && store.hints)
    html += '<p class="fine">漫画の中の番号を押しても開けます。</p>';
  if (items.length)
    html +=
      '<div class="stack">' + items.map((l) => labLink(l)).join("") + "</div>";
  html += direct();
  const match = pairs.find((r) => r[1] === p);
  if (match)
    html += button(
      "pair",
      pairs.indexOf(match),
      icon("repeat") + " あの場面をもう一度",
      "night",
    );
  if (p >= 64 && [64, 92, 107].includes(p))
    html += action("tab", "again", "二周目の読み方を選ぶ");
  if (p === 107)
    html +=
      "<h3>制作の舞台裏</h3><p>作者は投資の理論と実証研究を読みやすく伝えるため、初めての漫画に挑戦。吹き出しと文字の読みやすさに苦戦し、複数の生成AIと何度も作り直した経緯を、あとがきに記しています。</p>" +
      button("zoom-page", "", icon("zoom") + " 著者のあとがきを拡大", "soft");
  if (p === 107)
    html +=
      '<p class="fine">作者のあとがき・制作参加者・利用条件はこのページの原文をご覧ください。</p>';
  html +=
    '<div class="foot-actions">' +
    button("new", "", icon("pin") + " ここに付箋") +
    button("page-quiz", p, "一問解く " + icon("arrow")) +
    "</div>";
  if (p === 1) html += button("all-refs", "", icon("library") + " 90件の日本語要約と英文翻訳 " + icon("right"), "row");
  if (p === 1 || p === 2 || p === 7)
    html +=
      '<p class="fine">掲載内容は学習用で、特定商品の売買を勧めるものではありません。</p>';
  return html;
}
function placeReturn() {
  const bar = $("art-return"), guide = $("companion");
  let width = innerWidth, small = isNarrow(), progress = null;
  // Keep tab order in visual order without rebuilding the open panel.
  const place = () => {
    const focus = document.activeElement;
    if (isNarrow()) panel.after(bar);
    else panel.before(bar);
    if (bar.contains(focus)) focus.focus({ preventScroll: true });
  };
  place();
  // A tall screen may show the first few lines of the panel below the comic.
  // Don't put a return button over them while the reader is still on the art.
  new IntersectionObserver(([entry]) => {
    bar.classList.toggle("on-paper", entry.isIntersecting);
  }).observe($("stage"));

  // Rotating a phone changes the height of the entire page above the notes.
  // Keep the reader in the notes, even when the scroll container changes.
  const range = () => small
    ? guide.clientHeight - innerHeight
    : panel.scrollHeight - panel.clientHeight;
  const remember = () => {
    if (width !== innerWidth || !bar.firstElementChild) return;
    const y = small ? -guide.getBoundingClientRect().top : panel.scrollTop;
    progress = y < -2 ? null : Math.max(0, Math.min(1, y / Math.max(1, range())));
  };
  window.addEventListener("scroll", remember, { passive: true });
  panel.addEventListener("scroll", remember, { passive: true });
  const restorePosition = () => {
    if (width === innerWidth) return;
    const reading = small ? progress !== null :
      guide.contains(document.activeElement) ||
      (document.activeElement === document.body && progress !== null && guide.clientHeight > 0);
    const changed = small !== isNarrow();
    width = innerWidth;
    small = isNarrow();
    if (changed) place();
    if (!reading || !bar.firstElementChild || (!small && !changed)) return;
    const y = (progress || 0) * Math.max(0, range());
    if (small) window.scrollBy(0, guide.getBoundingClientRect().top + y);
    else panel.scrollTop = y;
  };
  window.addEventListener("resize", () => requestAnimationFrame(restorePosition));
}
function drawReturn() {
  const bar = $("art-return");
  // Closing the companion preserves its contents. Returning to a specific
  // marker is a separate action, also used by the phone's single button.
  let html = button("view-art", p, icon("left") + "漫画に戻る", "mobile-return");
  if (tab === "page" && term) {
    const number = current().areas.findIndex(a => a.key === term);
    const label = store.hints && number >= 0
      ? "P." + p + " の " + (number + 1) + " 番に戻る"
      : "漫画 P." + p + " に戻る";
    html += button("art", term, icon("left") + label,
      store.hints && number >= 0 ? "back" : "back unmarked");
  }
  bar.innerHTML = html;
}
function showTerm() {
  const t = byKey[term], entry = scene(p, term);
  const near = pages.filter(r => r.page !== p && scene(r.page, term));
  const related = [
    ...new Set(near.flatMap(r => r.keys).filter(k => k !== term)),
  ].slice(0, 4);
  const labObj = labs.find(l => l[1] === p && (l[4] || l[0]) === term) || labs.find(l => l[0] === term);
  const definition =
    '<p class="intro">' + t.summary + '</p>' +
    '<div class="example"><h3>例で考える</h3>' + t.example + '</div>' +
    '<h3>どこまで言える？</h3><p>' + t.limit + '</p>';
  const more = current().areas.filter(a => a.key !== term);
  const resources = t.refs.map(i => library[i]);
  const others = near.map(r =>
    button("go", r.page, "<span><small>P." + r.page + "</small>" +
      esc(scene(r.page, term)[0]) + "</span>" + icon("right"), "row")
  ).join("");
  return (
    (entry
      ? header("P." + p + "　／　" + current().title, esc(entry[0])) +
        '<p class="intro editorial">' + esc(entry[1]) + '</p>' +
        (entry[2] ? '<div class="clue">' + esc(entry[2]) + '</div>' : "") +
        '<details class="gloss"><summary>用語ノート　' + t.title +
        '</summary>' + definition + '</details>'
      : header("用語ノート　／　資料 " + t.refs.length + " 件", t.title) + definition) +
    '<div class="foot-actions">' +
    button("later", term, icon("pin") + " あとで勉強する") +
    button("question", term, "一問解く " + icon("arrow")) +
    "</div>" +
    (labObj ? labLink(labObj) : "") +
    (entry && more.length ? '<div class="other-note">' +
      more.map(({key}) => button("term", key, esc(scene(p,key)[0]) + icon("right"))).join("") + '</div>' : "") +
    '<h3>もっと読む　' + resources.length + "件</h3>" +
    refs(resources) +
    "<small>資料名を押すと原文が別のタブで開きます。一部は会員登録が必要です。</small>" +
    (others ? '<details class="ruled"><summary>ほかの場面を読み比べる　' +
      near.length + '件</summary>' + others + '</details>' : "") +
    "<h3>関連する言葉</h3>" +
    related.map(k => topic(k)).join("") +
    '<a class="ref" href="study/' +
    (term === "index" ? "all-country" : term) +
    '.html">「' + t.title + '」の解説を単独で開く' + icon("external") + "</a>"
  );
}
function results() {
  const norm = (s) => s.normalize("NFKC").toLowerCase();
  const q = norm(query.trim());
  if (libType === "terms")
    return topics
      .filter(
        (t) =>
          topicMatches(t, query) ||
          t.refs.some((i) => norm(library[i].title).includes(q)),
      )
      .map((t) =>
        button(
          "term",
          t.key,
          "<span>" +
            t.title +
            "<small>P." +
            t.page +
            "　／　資料 " +
            t.refs.length +
            "件</small></span>" +
            icon("right"),
          "row",
        ),
      )
      .join("");
  if (libType === "pages") {
    const clean = (s) => norm(s).replace(/[\s、。！？「」『』…,.!?]/gu, "");
    const phrase = clean(query);
    return pages
      .map((r) => {
        const matches = phrase
          ? (script[r.page] || []).flatMap(([role, words], i) => {
              const name = speakerLabel(r.page, role);
              return clean(role + " " + words).includes(phrase)
                ? [{ name, words, i }]
                : [];
            })
          : [];
        if (
          !matches.length &&
          !norm(
            [
              r.title,
              r.guide,
              r.page,
              ...r.keys.flatMap((k) => [byKey[k].title, ...(scene(r.page, k) || [])]),
            ].join(" "),
          ).includes(q)
        )
          return "";
        if (matches.length)
          return matches
            .map(
              ({ name, words, i }) =>
                '<div class="quote-result">' +
                go(
                  r.page,
                  "<span>P." +
                    r.page +
                    "　" +
                    r.title +
                    "<small>セリフ" +
                    (name ? "・" + esc(name) : "") +
                    "　" +
                    esc(words) +
                    "</small></span>",
                  "row",
                ) +
                "</div>",
            )
            .join("");
        const sub = r.guide;
        return go(
          r.page,
          "<span>P." +
            r.page +
            "　" +
            r.title +
            (q ? "<small>" + esc(sub) + "</small>" : "") +
            "</span>",
          "row",
        );
      })
      .join("");
  }
  return refs(findSources(query, sourceLang));
}
function languages() {
  return '<div class="source-languages" role="group" aria-label="原文の言語">' +
    Object.entries(sourceLanguages).map(([key, label]) =>
      '<button data-act="language" data-id="' + key + '" aria-pressed="' + (key === sourceLang) + '">' +
      label + ' ' + findSources("", key).length + '</button>'
    ).join("") + "</div>";
}
function libraryView() {
  return (
    header("資料を探す", "図書室") +
    (libType === "terms" && !query ? button("lib", "refs",
      icon("translate") + " 日本語要約・英文翻訳 " + icon("right"), "source-entry") : "") +
    '<label class="search">' +
    icon("search") +
    '<input id="search" type="search" placeholder="用語・資料名・場面を検索" aria-label="図書室を検索" value="' +
    esc(query) +
    '"></label>' +
    '<div class="chips">' +
    [
      ["terms", "用語 25"],
      ["refs", "資料 90"],
      ["pages", "場面 107"],
    ]
      .map(([k, t]) =>
        button("lib", k, t, "chip " + (libType === k ? "selected" : "")),
      )
      .join("") +
    "</div>" +
    (libType === "pages"
      ? '<p class="fine">本編のセリフや場面の解説から探せます。セリフは検索用に一部表現を整えています。</p>'
      : libType === "refs" ? languages() + '<p class="fine">要約はすべて日本語です。英文を貼り付けたり、手元のPDFを選んだりして翻訳できます。</p>' : "") +
    '<div id="results">' +
    (results() || "<p>該当なし。別の言葉や分類を試してください。</p>") +
    "</div>"
  );
}
let shelf=0;
const sections=[["すべて",1,107],["物語 前半",1,28],["物語 後半",29,64],["理論編",65,107]];
function labView() {
  if (!lab) {
    const [,start,end]=sections[shelf];
    const chosen=labs.filter(l=>l[1]>=start&&l[1]<=end);
    return header("漫画で試す", labs.length+"の実験") +
      '<p>自分で試したあとに「ネタバレ」を開くと、結果の理由が読めます。</p>' +
      '<div class="chips">'+sections.map(([label],i)=>button("lab-section",i,label,"chip"+(i===shelf?" selected":""))).join("")+'</div>'+
      chosen.map(item=>labLink(item)).join("");
  }
  const item=labs.find(l=>l[0]===lab), concept=item[4]||lab;
  const following=labs[labs.indexOf(item)+1];
  return button("tab","lab",icon("left")+" 実験一覧","back")+
    '<div id="experiment"></div>'+
    go(item[1],"漫画 P."+item[1]+" を読む")+
    (following ? '<h3>次の実験</h3>'+labLink(following) : "")+
    (p===item[1]&&stageKey(p)?fileEntry(store,p):"")+
    '<h3>解説と原典</h3>'+topic(concept)+
    button("question",concept,"一問解く","chip");
}
function showAgain() {
  const pick = revisitPage(store);
  return (
    header("別の視点で", "二周目の読書") +
    fileEntry(store,p,true) +
    (pick
      ? go(
          pick,
          "<span><small>開いたページから、今日の一場面</small>P." +
            pick +
            "　" +
            pages[pick - 1].title +
            "</span>" +
            icon("arrow"),
          "row daily",
        )
      : "") +
    "<p>二つの場面を読み比べます。後のページを開くまで、振り返りの言葉は伏せてあります。</p>" +
    pairs
      .map(([a, b, title], i) =>
        button(
          "pair",
          i,
          '<span class="twin"><img src="' +
            book.pages[a - 1].src +
            '" alt=""><b>＋</b><span>?</span></span><span><small>P.' +
            a +
            "　→　P." +
            b +
            "</small>" +
            title +
            "</span>" +
            icon("right"),
          "row pair",
        ),
      )
      .join("") +
    '<h3>人物やテーマを追う</h3><p class="fine">ページ送りが選んだコースの順番に変わります。</p>' +
    routes
      .map(([name, seq], i) =>
        button(
          "route",
          i,
          name + "<small>" + seq.length + "ページ</small>",
          "row",
        ),
      )
      .join("") +
    go(107, "作者のあとがきと制作の舞台裏　→", "row")
  );
}
function showPair(i, reveal = false) {
  const [a, b, title, before, after] = pairs[i];
  openDialog(
    title,
    '<p class="intro">' +
      before +
      '</p><div class="pair-art">' +
      [a, b]
        .map((n, j) =>
          j && !reveal
            ? button(
                "reveal",
                i,
                "P." + n + "<br>後の場面と解説を表示<br>（ネタバレ）",
                "secret",
              )
            : go(
                n,
                '<img src="' +
                  book.pages[n - 1].src +
                  '" alt="P.' +
                  n +
                  'を開く">P.' +
                  n,
                "art-link",
              ),
        )
        .join("") +
      "</div>" +
      (reveal
        ? '<p class="example">' + after + "</p>"
        : '<p class="fine">後の場面には物語の展開が含まれます。</p>'),
  );
}
function noteView() {
  const list = store.notes.filter((m) => filter === -1 || m.c === filter);
  return (
    header("自分だけの読書ノート", "付箋　" + store.notes.length + "枚") +
    action("new", "", "P." + p + " に付箋を貼る", "pin") +
    (store.records.length ? fileEntry(store,p,true) : "") +
    '<p class="fine">このブラウザに保存します。共有リンクにメモは入りません。機種変更やブラウザのデータ消去の前に書き出してください。</p>' +
    (log.deferred().length ? '<p class="alert">前の画面から引き継げなかった記録があります。今の記録と別に書き出せます。件数を減らすと、次回の保存時に再度統合を試みます。</p>' +
     log.deferred().map((r,i)=>button("rescue",i,(r.data?"退避した記録":"未解析の退避データ")+" "+(i+1)+" を書き出す","soft")).join("") : "") +
    [...issues].map((t) => '<p class="alert">' + t + "</p>").join("") +
    (issues.size
      ? button("export", "", "今の記録を書き出す", "soft") +
        (log.blocked()
          ? ""
          : button("retry-save", "", "統合して保存を再試行", "soft"))
      : "") +
    '<div class="chips">' +
    ["すべて", ...colors]
      .map((c, i) =>
        button(
          "filter",
          i - 1,
          c,
          "chip " + (filter === i - 1 ? "selected" : ""),
        ),
      )
      .join("") +
    "</div>" +
    (list
      .map(
        (n) =>
          '<div class="note c' +
          n.c +
          '"><strong>P.' +
          n.p +
          "　" +
          colors[n.c] +
          "</strong><p>" +
          esc(n.text || scene(n.p, n.key)?.[0] || pages[n.p - 1].title) +
          "</p>" +
          (n.key ? topic(n.key) : "") +
          go(n.p, "開く") +
          button("edit", n.id, "編集", "chip") +
          "</div>",
      )
      .join("") || "<p>ここにはまだ付箋がありません。</p>") +
    (store.notes.length
      ? button("revision", "pins", "付箋から出題", "soft")
      : "") +
    '<h3>読書データを移す</h3><p class="fine">メモ・付箋・読書位置・復習の記録と検証ファイルをJSONで保存します。読み込み時は今の記録に追加します。ファイルの共有にはご注意ください。</p>' +
    button("export", "", "書き出す", "soft") +
    button("import", "", "読み込む", "soft") +
    '<input type="file" id="import-file" accept=".json,application/json" hidden>'
  );
}
function backup(data=store,title="orukan") {
  const a = document.createElement("a");
  const url = URL.createObjectURL(
    new Blob([JSON.stringify(data, null, 2)], { type: "application/json" }),
  );
  a.href = url;
  a.download = title+"-" + new Date().toISOString().slice(0, 10) + ".json";
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 60000);
}
async function restore(file) {
  if (!file) return;
  try {
    if (file.size > 32 * 1024 * 1024) throw Error();
    const data = decode(await file.text());
    openDialog(
      "読書データの読み込み",
      "<p>付箋 " +
        data.notes.length +
        " 枚、検証ファイル " + data.records.length + " 件と復習記録を追加します。重複分は省き、同じ問題は今の回答を残します。</p>" +
        (data.p !== p
          ? '<p><label><input type="checkbox" id="import-position" checked> 保存していた P.' +
            data.p +
            " から再開する</label></p>"
          : "") +
        '<button class="primary" id="accept-import">今の記録に追加する</button>',
    );
    $("accept-import").onclick = () => {
      try {
        store = merge(store, data);
        filter = -1;
        modal.close();
        let saved;
        if ($("import-position")?.checked) {
          route = null;
          returnPage = null;
          saved = jump(data.p, true);
        } else {
          updatePaper();
          draw();
          saved = save();
        }
        saved.then((ok) => {
          if (ok) notify("読書データを追加しました");
        });
      } catch {
        notify("追加できません。付箋は1万枚、検証記録は2,000件までです。");
      }
    };
  } catch {
    notify(
      "読み込めません。このサイトで書き出したJSONを選んでください。",
      5000,
    );
  }
}
function editNote(existing, pt = {}, key = "") {
  const n = existing || {
    p,
    id: uid(),
    text: "",
    c: key ? 3 : 0,
    key,
    x: pt.x ?? null,
    y: pt.y ?? null,
  };
  editing = true;
  const keys = [...new Set([n.key, ...pages[n.p - 1].keys].filter(Boolean))];
  openDialog(
    "P." + n.p + " の付箋",
    '<form id="note-form"><div class="swatches">' +
      colors
        .map(
          (c, i) =>
            '<label class="c' +
            i +
            '"><input name="color" type="radio" value="' +
            i +
            '" ' +
            (i === n.c ? "checked" : "") +
            "><i></i>" +
            c +
            "</label>",
        )
        .join("") +
      '</div><label class="field">調べたい言葉<select id="note-key"><option value="">ページ全体</option>' +
      keys
        .map(
          (k) =>
            '<option value="' +
            k +
            '" ' +
            (n.key === k ? "selected" : "") +
            ">" +
            byKey[k].title +
            "</option>",
        )
        .join("") +
      "</select></label>" +
      '<label class="field">メモ（任意）<textarea maxlength="2000" rows="4" id="memo" placeholder="気になったことを、ひとこと。">' +
      esc(n.text) +
      "</textarea></label>" +
      '<div class="foot-actions"><button type="submit" class="primary">' +
      (existing ? "変更を保存" : "付箋を貼る") +
      "</button>" +
      (existing ? '<button type="button" id="delete-note">削除</button>' : "") +
      "</div></form>",
  );
  const original = existing;
  $("note-form").onsubmit = (e) => {
    e.preventDefault();
    if (
      existing &&
      !sameNote(
        store.notes.find((m) => m.id === n.id),
        original,
      )
    ) {
      notify("別のタブで変更されました。一度開き直してください。");
      return;
    }
    if (!existing && store.notes.length >= 10000) {
      notify("付箋が1万枚に達しました。");
      return;
    }
    store.hints = true;
    store.notes = [
      {
        ...n,
        c: Number(new FormData(e.target).get("color")),
        key: $("note-key").value,
        text: $("memo").value.trim(),
      },
      ...store.notes.filter((m) => m.id !== n.id),
    ];
    save().then((ok) => {
      if (ok) notify("付箋を保存しました");
    });
    modal.close();
    filter = -1;
    updatePaper();
    draw();
  };
  if (existing)
    $("delete-note").onclick = (e) => {
      if (e.currentTarget.dataset.sure !== "1") {
        e.currentTarget.dataset.sure = "1";
        e.currentTarget.textContent = "この付箋を削除する";
        return;
      }
      if (
        !sameNote(
          store.notes.find((m) => m.id === n.id),
          original,
        )
      ) {
        notify("別タブで変更されています");
        return;
      }
      store.notes = store.notes.filter((m) => m.id !== n.id);
      save();
      modal.close();
      updatePaper();
      draw();
    };
}
function updatePlacement(on) {
  placing = on;
  updatePaper();
  $("pin").innerHTML = icon(on ? "x" : "pin") + '<span class="pin-name">' + (on ? "中止" : "付箋") + "</span>";
  $("pin").setAttribute("aria-label",on ? "中止" : "付箋");
  if (on) {
    notify("印を付けたいコマを押してください。", 6000);
    if (isNarrow()) window.scrollTo(0, 0);
  } else $("toast").hidden = true;
}
function chooseNote() {
  openDialog(
    "付箋を貼る場所",
    action("new", "", "このページに貼る", "pin") +
      button("place", "", icon("edit") + " コマを選んで貼る", "soft") +
      '<p class="fine">同じページに複数の付箋を残せます。</p>' +
      button("tab", "notes", "すべての付箋を見る", "link"),
  );
}
function pool() {
  const ks = store.notes.flatMap((m) =>
    m.key ? [m.key] : pages[m.p - 1].keys,
  );
  if (rev==="comic") return quizzes.filter(q=>q.comic);
  return reviewQuestions.filter((q) =>
    rev === "pins"
      ? ks.includes(q.key)
      : rev === "wrong"
        ? Object.hasOwn(store.answers, q.id) &&
          store.answers[q.id] !== q.correct
        : true,
  );
}
function quizView() {
  const q = quizzes[qIndex],
    collection=q.comic ? quizzes.filter(t=>t.comic) : reviewQuestions,
    correct=collection.filter(t=>store.answers[t.id]===t.correct).length;
  const right = q.correct === store.answers[q.id];
  const empty = !pool().length && !answered;
  return (
    header(
      q.comic ? "漫画の一問" : qIndex === dayIndex() ? "今日の一問" : "復習ノート",
      correct + " / " + collection.length + " 問正解",
    ) +
    '<div class="chips">' +
    [
      ["all", "復習29問"],
      ["comic","漫画の順に遊ぶ"],
      ["pins", "付箋から"],
      ["wrong", "間違えた問題"],
    ]
      .map(([k, t]) =>
        button("revision", k, t, "chip " + (rev === k ? "selected" : "")),
      )
      .join("") +
    "</div>" +
    (empty
      ? "<p>" +
        (rev === "pins"
          ? "読んでいるページに付箋を貼ると、関連する問題が出ます。"
          : "間違えた問題はありません。") +
        "</p>"
      : '<div class="question"><small>P.' +
        q.page +
        "　" +
        (q.comic ? pages[q.page-1].title : byKey[q.key].title) +
        "</small><h3>" +
        q.question +
        "</h3>" +
        q.choices
          .map((c, j) =>
            answered
              ? '<p class="choice ' +
                (j === q.correct
                  ? "correct"
                  : store.answers[q.id] === j
                    ? "wrong"
                    : "") +
                '">' +
                (j === q.correct
                  ? "正解　"
                  : store.answers[q.id] === j
                    ? "回答　"
                    : "") +
                c +
                "</p>"
              : button(
                  "answer",
                  j,
                  String.fromCharCode(65 + j) + "　" + c,
                  "choice",
                ),
          )
          .join("") +
        (answered
          ? '<div role="status"><b>' +
            (right ? "正解！" : "ここをもう一度") +
            "</b><p>" +
            q.why +
            "</p></div>" +
            action("more", "", rev === "comic" && q.page === 107 ? "最初の問題へ" : "次の問題") +
            go(q.page, "漫画へ") +
            topic(q.key)
          : "") +
        "</div>") +
    '<h3>理解度マップ</h3><p class="fine">復習29問の最後の回答を記録します。漫画の一問は別集計です。テーマを押すと間違えた問題、次に未回答の問題が開きます。</p>' +
    topics
      .map((t) => {
        const state = progress(store.answers, t.key);
        const group = reviewQuestions.filter(q=>q.key===t.key);
        const solved = group.filter(q=>store.answers[q.id]===q.correct).length;
        const wrong = group.filter(q=>Object.hasOwn(store.answers,q.id) && store.answers[q.id]!==q.correct);
        const next = wrong[0] || group.find(q=>!Object.hasOwn(store.answers,q.id));
        const label = !next ? "全"+solved+"問正解" : state==="未回答" ? "未回答　全"+group.length+"問" :
          solved+"問正解／全"+group.length+"問"+(wrong.length ? "　要復習 "+wrong.length+"問" : "");
        return button(
          "question",
          next?.id || t.key,
          t.title + "<small>" + label + "</small>",
          "map " + (solved && !wrong.length ? "ok" : state === "復習" ? "retry" : ""),
        );
      })
      .join("")
  );
}
function refreshFiles() {
  viewer?.refreshOffers();
  if (!["page","notes","again"].includes(tab) || term || editing) return;
  const top=panel.scrollTop;
  draw();
  panel.scrollTop=top;
}
function draw(focus = false) {
  drawTabs();
  drawReturn();
  syncHash();
  panel.innerHTML =
    tab === "page"
      ? term
        ? showTerm()
        : showPage()
      : tab === "library"
        ? libraryView()
        : tab === "lab"
          ? labView()
          : tab === "notes"
            ? noteView()
            : tab === "again"
              ? showAgain()
              : quizView();
  panel.scrollTop = 0;
  if (tab === "lab" && lab) runLab($("experiment"), lab);
  if ($("search"))
    $("search").oninput = (e) => {
      query = e.target.value;
      $("results").innerHTML =
        results() || "<p>該当なし。別の言葉や分類を試してください。</p>";
    };
  if ($("import-file"))
    $("import-file").onchange = (e) => {
      const file = e.target.files[0];
      e.target.value = "";
      restore(file);
    };
  if (focus) {
    viewer.openPanel();
    panel.focus({ preventScroll: true });
    if (isNarrow()) $("companion").scrollIntoView({ block: "start" });
  }
}
function changeTab(v) {
  tab = v;
  term = "";
  lab = "";
  answered = false;
  rev = "all";
  qIndex = dayIndex();
  query = "";
  libType = "terms";
  sourceLang = "all";
  filter = -1;
  updatePaper();
  draw(true);
}
function toc() {
  openDialog(
    "目次",
    '<p style="margin:0 0 12px;font-size:0.9em">原作　kawauso　／　学習版 制作　<strong>Astra6.3</strong></p><div class="chapters">' +
      book.chapters
        .map((c) =>
          go(
            c.page,
            "<span>" + c.title + "</span><small>P." + c.page + "</small>",
            "row",
          ),
        )
        .join("") +
      "</div>",
  );
}
function zoom() {
  mountTails($("zoom-img"),p);
  $("zoom-img").src = p === 1 ? art.src : book.pages[p - 1].zoom;
  $("zoom-img").alt = art.alt;
  $("magnify").showModal();
  $("zoom-inner").scrollTo(0, 0);
}
async function share() {
  const shareURL = new URL(
    "learn.html",
    "https://kawauso9991.github.io/orukan-manga/",
  );
  shareURL.hash = tab === "notes" ? "p=" + p : location.hash;
  const url = shareURL.href;
  const desc = "『オルカンに勝てん！』P." + p + " " + current().title;
  openDialog(
    "このページを共有",
    "<p>" +
      desc +
      '</p><input class="url" readonly id="copy-url" value="' +
      esc(url) +
      '"><p class="fine">' +
      '付箋や回答は含まれません。</p><button class="primary" id="copy">リンクをコピー</button>' +
      (navigator.share
        ? '<button id="native" class="soft">共有先を選ぶ</button>'
        : ""),
  );
  $("copy").onclick = async () => {
    try {
      await navigator.clipboard.writeText(url);
      notify("リンクをコピーしました");
      modal.close();
    } catch {
      $("copy-url").select();
      notify("選択したリンクをコピーしてください。");
    }
  };
  if ($("native"))
    $("native").onclick = async () => {
      try {
        await navigator.share({ title: desc, text: desc, url });
      } catch (e) {
        if (e.name !== "AbortError")
          notify("コピーしたリンクから共有してください。");
      }
    };
}
function act(cmd, key) {
  const n = Number(key);
  if (modal.open && !["reveal", "pair"].includes(cmd)) modal.close();
  if (placing) updatePlacement(false);
  switch (cmd) {
    case "zoom-page":
      zoom();
      break;
    case "go":
      jump(n);
      break;
    case "back-page":
      if (returnPage) {
        ({ p, route, tab, term, lab } = returnPage);
        const { panelTop, paperTop, row } = returnPage;
        returnPage = null;
        visit();
        viewer.restore(row);
        panel.scrollTop = panelTop;
        $("stage").scrollTop = paperTop;
        if (isNarrow()) window.scrollTo(0, 0);
      }
      break;
    case "tab":
      changeTab(key);
      break;
    case "view-art":
      if (!isNarrow()) {
        viewer.closePanel();
        break;
      }
      window.scrollTo(0, 0);
      $("zoom").focus({ preventScroll: true });
      break;
    case "art": {
      changeTab("page");
      revealSpot(key);
      (paperSpot(key) || $("zoom")).focus({ preventScroll: true });
      break;
    }
    case "term":
      tab = "page";
      term = key;
      updatePaper();
      draw(true);
      break;
    case "lab-section":
      shelf = n; draw(true); break;
    case "lab":
      lab = key;
      term = "";
      tab = "lab";
      {const item=labs.find(l=>l[0]===key); if(item && p!==item[1]) {p=item[1];route=null;visit();break;}}
      updatePaper();
      draw(true);
      break;
    case "all-refs":
      tab = "library";
      term = lab = query = "";
      libType = "refs";
      sourceLang = "all";
      draw(true);
      break;
    case "file":
      fileRoom.open(key);
      break;
    case "ref":
      atlas.open(n);
      break;
    case "language":
      if (Object.hasOwn(sourceLanguages,key)) {
        sourceLang = key;
        draw();
        panel.querySelector('[data-act="language"][data-id="'+key+'"]')?.focus({preventScroll:true});
      }
      break;
    case "lib":
      libType = key;
      draw(true);
      break;
    case "pair":
      showPair(n);
      break;
    case "reveal":
      showPair(n, true);
      break;
    case "route":
      route = n;
      returnPage = null;
      jump(series()[0], true);
      break;
    case "stop-route":
      route = null;
      returnPage = null;
      jump(p, true);
      break;
    case "new":
      editNote();
      break;
    case "place":
      updatePlacement(true);
      break;
    case "later":
      editNote(null, {}, key);
      break;
    case "filter":
      filter = n;
      draw(true);
      break;
    case "edit":
      editNote(store.notes.find((m) => m.id === key));
      break;
    case "rescue": {
      const pending=log.deferred()[n];
      if(pending)backup(pending.data||{raw:pending.raw},"orukan-rescue-"+(n+1));
      break;
    }
    case "retry-save":
      save().then((ok) => {
        draw();
        if (ok) notify("統合して保存しました");
      });
      break;
    case "export":
      backup();
      break;
    case "import":
      $("import-file").click();
      break;
    case "page-quiz": {
      const choices = quizzes.filter((q) => q.page === p).sort((a,b)=>Number(!!b.comic)-Number(!!a.comic));
      if (choices.length < 2)
        act("question", choices[0]?.id || current().keys[0]);
      else
        openDialog(
          "P." + p + " の問題",
          choices
            .map((q) => button("question", q.id, (q.comic ? "この場面　" : "") + q.question, "row"))
            .join(""),
        );
      break;
    }
    case "question": {
      const j = quizzes.findIndex((q) => q.id === key);
      if (j < 0) {
        notify("問題を選び直してください。");
        break;
      }
      tab = "quiz";
      rev = quizzes[j].comic ? "comic" : "all";
      term = "";
      answered = false;
      qIndex = j;
      if (rev === "comic" && p !== quizzes[j].page) { route=null; p=quizzes[j].page; visit(); break; }
      updatePaper();
      draw(true);
      break;
    }
    case "answer":
      store.answers[quizzes[qIndex].id] = n;
      answered = true;
      save();
      draw(true);
      break;
    case "revision":
      tab = "quiz";
      term = "";
      rev = key;
      answered = false;
      qIndex =
        key === "all" ? dayIndex() : key === "comic" ? quizzes.findIndex(q=>q.comic && q.page===p) : Math.max(0, quizzes.indexOf(pool()[0]));
      draw(true);
      break;
    case "more": {
      const seq = pool().map((q) => quizzes.indexOf(q));
      qIndex = seq.find((j) => j > qIndex) ?? seq[0] ?? dayIndex();
      if (rev === "comic") { route=null; p=quizzes[qIndex].page; visit(); break; }
      answered = false;
      draw(true);
      break;
    }
  }
}
function wire() {
  document
    .querySelectorAll("[data-icon]")
    .forEach((el) => (el.outerHTML = icon(el.dataset.icon)));
  document.addEventListener("click", (e) => {
    const btn = e.target.closest("[data-act]");
    if (btn) act(btn.dataset.act, btn.dataset.id);
  });
  modal.onclose = () => (editing = false);
  $("close").onclick = () => modal.close();
  $("unzoom").onclick = () => $("magnify").close();
  preferences();
  placeReturn();
  atlas = folio({getPage: () => p, onChange: syncHash, act});
  fileRoom = casebook({book,get:()=>store,save,onChange:syncHash,act,refresh:refreshFiles,
    backup:()=>backup(),drafts:log.drafts,failed:()=>issues.size>0||log.blocked()||log.unsaved()});
  viewer = reader({
    book, jump, narrow: isNarrow, notify, help: openDialog, mateHTML: areasFor,
    offer(page,peer) {
      const items = [page, peer].filter(Boolean).map(n => quickChoice(store, n)).filter(Boolean);
      if (items.length === 2 && items[0].key === items[1].key) items.pop();
      items.sort((a, b) => a.page - b.page);
      [$("try-page"), $("try-peer")].forEach((b, i) => {
        const q = items[i];
        b.hidden = !q;
        if (!q) return;
        b.classList.toggle("paired", items.length === 2);
        const number = items.length === 2 ? "<small>P." + q.page + "</small>" : "";
        b.innerHTML = icon(q.key === "book" ? "file" : q.prior ? "repeat" : "pen") +
          "<span>" + number + esc(q.action) + "</span>";
        b.title = "P." + q.page + "　" + q.label;
        b.setAttribute("aria-label", b.title);
        b.onclick = () => {
          if (p !== q.page) jump(q.page, true);
          act("file", q.key);
        };
      });
    },
    get: () => ({ p, path: series(), placing }),
    pick(n, cmd, id) {
      jump(n, true);
      if (cmd) act(cmd, id);
      else viewer.openPanel();
    },
  });
  $("zoom").onclick = zoom;
  $("toc").onclick = toc;
  $("share").onclick = share;
  $("pin").onclick = () => (placing ? updatePlacement(false) : chooseNote());
  $("slider").oninput = (e) => jump(+e.target.value);
  $("num").onchange = (e) => {
    if (validPage(+e.target.value)) jump(+e.target.value);
    else {
      e.target.value = p;
      notify("1〜107のページ番号を入れてください。");
    }
  };
  $("num").onkeydown = (e) => {
    if (e.key === "Enter") e.target.blur();
  };
  $("hints").onclick = () => {
    store.hints = !store.hints;
    save();
    updatePaper();
    draw();
    notify(
      store.hints
        ? "キーワードと付箋の印を表示します"
        : "キーワードと付箋の印を隠しました",
    );
  };
  paper.onclick = (e) => {
    if (placing) {
      const r = paper.getBoundingClientRect();
      updatePlacement(false);
      editNote(null, {
        x: Math.max(0, Math.min(100, ((e.clientX - r.left) * 100) / r.width)),
        y: Math.max(0, Math.min(100, ((e.clientY - r.top) * 100) / r.height)),
      });
    } else if (!e.target.closest("button")) zoom();
  };
  document.addEventListener("keydown", (e) => {
    if (
      document.querySelector("dialog[open]") ||
      e.target.matches("input,select,textarea") ||
      e.ctrlKey ||
      e.altKey ||
      e.metaKey
    )
      return;
    if (e.key === "Escape" && placing) { updatePlacement(false); return; }
    viewer.key(e);
  });
  art.onerror = () => {
    if (p === 1 && art.dataset.coverFallback !== "print") {
      art.dataset.coverFallback = art.getAttribute("src")?.includes("cover-square") ? "portrait" : "print";
      viewer.fit();
      return;
    }
    const src = book.pages[p-1].src;
    if (art.getAttribute("src") !== src) art.src = src;
    else $("image-error").hidden = false;
  };
  $("retry").onclick = () => {
    $("image-error").hidden = true;
    if (p===1) {
      delete art.dataset.coverFallback;
      viewer.fit();
    } else art.src = book.pages[p - 1].src;
  };
  $("zoom-img").onerror = () => {
    if ($("zoom-img").getAttribute("src") !== art.getAttribute("src"))
      $("zoom-img").src = art.src;
  };
  window.addEventListener("hashchange", fromHash);
}
async function init() {
  log = journal({
    get: () => store,
    set: (value) => (store = value),
    warn,
    repaint: () => {
      if (!book) return;
      updatePaper();
      drawTabs();
      drawReturn();
      refreshFiles();
    },
  });
  const resp = await fetch("data/book.json?v=v19-study-links1");
  if (!resp.ok) throw Error("book");
  book = await resp.json();
  if (book.pages.length !== pages.length) throw Error("版が一致しません");
  wire();
  fromHash();
}
init().catch((err) => {
  console.error(err);
  panel.innerHTML =
    '<p>書籍データを開けませんでした。<a href="learn.html">再読み込み</a> ／ <a href="read.html">通常版へ</a></p>';
});
