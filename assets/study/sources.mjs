import { library } from "./library.mjs";
import { briefs } from "./briefs.mjs";
import { guides } from "./guides.mjs?v=5";
import { topics } from "./topics.mjs?v=5";
import { pages } from "./pages.mjs?v=5";

// Some PDFs and data files have an accompanying abstract or a more accessible landing page.
export const background = {
  2: ["大学の論文紹介", "https://scholars.duke.edu/publication/774084"],
  6: [
    "出版社の要旨",
    "https://www.sciencedirect.com/science/article/pii/S0304405X13000044",
  ],
  7: [
    "出版社の要旨",
    "https://academic.oup.com/rfs/article-abstract/14/3/583/1576798",
  ],
  14: [
    "著者の研究紹介",
    "https://wpcarey.asu.edu/department-finance/faculty-research/do-stocks-outperform-treasury-bills",
  ],
  22: [
    "出版社の要旨",
    "https://www.sciencedirect.com/science/article/abs/pii/0304405X77900095",
  ],
  52: [
    "運用会社の商品ページ",
    "https://www.daiwa-am.co.jp/funds/detail/3346/detail_top.html",
  ],
  55: [
    "公式資料のPDF",
    "https://www.nobelprize.org/uploads/2018/06/press-24.pdf",
  ],
  57: [
    "財務省の制度解説",
    "https://www.mof.go.jp/jgbs/individual/kojinmuke/main/qa/answer_qa.html",
  ],
  66: [
    "出版社の要旨",
    "https://www.sciencedirect.com/science/article/abs/pii/S138641811300030X",
  ],
  73: [
    "運用会社の商品ページ",
    "https://www.daiwa-am.co.jp/funds/detail/3346/detail_top.html",
  ],
};

export const validSource = (id) =>
  Number.isInteger(id) && id > 0 && id < library.length && !!briefs[id];
export const sourceType = (r) =>
  /\.pdf(?:$|\?|#)/i.test(r.url) || r.id === 52
    ? "PDF"
    : /\.xlsx(?:$|\?)/i.test(r.url)
      ? "Excel"
      : /\.csv(?:$|\?)/i.test(r.url) || [73, 74].includes(r.id)
        ? "CSV"
        : "";
export const sourceLabel = (r) =>
  [r.lang, sourceType(r)].filter(Boolean).join(" ");
export const sourceButton = (id) =>
  library[id].lang === "英語" ? "日本語要約・翻訳" : "要約を読む";
export const sourceTag = (r) =>
  r.id > 85 ? "追加資料" : r.id > 77 ? "小話・参考" : "本編の出典";
export const normalizeText = (s) =>
  String(s)
    .normalize("NFKC")
    .toLowerCase()
    .replace(/[\s‐‑–－-]+/gu, "");
export function sceneLinks(id) {
  const terms = topics.filter((t) => t.refs.includes(id));
  const numbers = [
    ...new Set([...library[id].pages, ...terms.map((t) => t.page)]),
  ];
  return { terms, scenes: numbers.map((n) => pages[n - 1]) };
}
const sourceText = library.map((r) => {
  if (!r) return "";
  const { kind, question, answer, limit, words } = briefs[r.id];
  return normalizeText(
    [
      r.title,
      sourceLabel(r),
      r.url,
      guides[r.id],
      kind,
      question,
      answer,
      limit,
      ...words.flat(),
      ...sceneLinks(r.id).terms.map((t) => t.title),
    ].join("　"),
  );
});
export const sourceLanguages = Object.freeze({
  all: "すべて",
  en: "英語",
  ja: "日本語",
});
export function findSources(query, language = "all") {
  const q = normalizeText(query.trim());
  return library
    .slice(1)
    .filter(
      (r) =>
        (language === "all" || r.lang === sourceLanguages[language]) &&
        sourceText[r.id].includes(q),
    )
    .sort((a, b) => b.lang.localeCompare(a.lang, "ja"));
}
export function resourceURL(page, id) {
  if (!validSource(id) || !Number.isInteger(page) || !pages[page - 1])
    throw new RangeError("資料番号・ページ");
  return "learn.html#p=" + page + "&ref=" + id;
}
