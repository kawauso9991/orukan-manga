import { validateRecords, combineRecords } from "./records.mjs";
import { pages } from "./pages.mjs?v=5";
import { topics, byKey } from "./topics.mjs?v=5";
import { extra } from "./revisit.mjs";

export const quizzes = [
  ...extra,
  ...topics.map((t) => ({ id: t.key, key: t.key, page: t.page, ...t.quiz })),
];
export const colors = [
  "読み返す",
  "疑問",
  "理解した",
  "あとで調べる",
  "好きなセリフ",
  "自由メモ",
];
export const validPage = (n) =>
  Number.isInteger(n) && n > 0 && n <= pages.length;
export const validKey = (k) => typeof k === "string" && Object.hasOwn(byKey, k);
const localDay = (d) =>
  Math.floor(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 86400000);
export const dayIndex = (d = new Date()) => localDay(d) % quizzes.length;
// Stay within scenes the reader actually opened. No spoilers from unseen pages.
export function revisitPage(history, d = new Date()) {
  const candidates = [
    ...new Set([...history.seen, ...history.notes.map((n) => n.p)]),
  ]
    .filter((n) => validPage(n) && n > 1 && n !== history.p)
    .sort((a, b) => a - b);
  return candidates.length ? candidates[localDay(d) % candidates.length] : null;
}
export const clamp = (n, a, b) => Math.min(b, Math.max(a, n));
const checkPoint = (n) => typeof n === "number" && n >= 0 && n <= 100;
export function sameNote(a, b) {
  return (
    a === b ||
    (!!a &&
      !!b &&
      a.id === b.id &&
      a.p === b.p &&
      a.c === b.c &&
      a.key === b.key &&
      a.text === b.text &&
      a.x === b.x &&
      a.y === b.y)
  );
}
export function validateNotes(arr) {
  if (!Array.isArray(arr) || arr.length > 10000)
    throw Error("付箋の形式または件数を確認してください");
  return arr.map((m) => {
    if (
      !m ||
      !validPage(m.p) ||
      !Number.isInteger(m.c) ||
      !colors[m.c] ||
      typeof m.text !== "string" ||
      m.text.length > 2000 ||
      !(m.key === "" || validKey(m.key)) ||
      !(
        (m.x === null && m.y === null) ||
        (checkPoint(m.x) && checkPoint(m.y))
      ) ||
      typeof m.id !== "string" ||
      !/^[-a-zA-Z0-9]{1,72}$/.test(m.id)
    )
      throw Error("読み取れない付箋があります");
    const { id, p, c, text, key, x, y } = m;
    return { id, p, c, text, key, x, y };
  });
}
export const blank = () => ({
  v: 1,
  p: 1,
  notes: [],
  records: [],
  answers: {},
  seen: [],
  hints: true,
});
export function decode(s) {
  const obj = JSON.parse(s);
  if (
    obj?.v !== 1 ||
    !validPage(obj.p) ||
    !Array.isArray(obj.seen) ||
    !obj.seen.every(validPage) ||
    !obj.answers ||
    typeof obj.answers !== "object"
  )
    throw Error("この版で読み込めないデータです");
  const notes = validateNotes(obj.notes);
  if (new Set(notes.map((n) => n.id)).size !== notes.length)
    throw Error("付箋の識別子が重複しています");
  const answers = {};
  for (const q of quizzes)
    if ([0, 1].includes(obj.answers[q.id])) answers[q.id] = obj.answers[q.id];
  return {
    v: 1,
    p: obj.p,
    notes,
    records: validateRecords(obj.records),
    answers,
    seen: [...new Set(obj.seen)],
    hints: obj.hints !== false,
  };
}
export function merge(a, b) {
  const out = decode(JSON.stringify(a));
  out.seen = [...new Set([...a.seen, ...b.seen])];
  out.answers = { ...b.answers, ...a.answers };
  out.records = combineRecords([],validateRecords(b.records),out.records,uid);
  for (const n of validateNotes(b.notes)) {
    const conflict = out.notes.find((m) => m.id === n.id);
    if (!conflict) out.notes.push(n);
    else if (!out.notes.some((m) => sameNote({ ...m, id: n.id }, n)))
      out.notes.push({ ...n, id: uid() });
  }
  return decode(JSON.stringify(out));
}
export function uid() {
  return Array.from(crypto.getRandomValues(new Uint32Array(3)), (n) =>
    n.toString(36),
  ).join("-");
}
export function progress(answers, key) {
  const qs = quizzes.filter((q) => q.key === key),
    tried = qs.filter((q) => Object.hasOwn(answers, q.id));
  if (!tried.length) return "未回答";
  return tried.every((q) => answers[q.id] === q.correct)
    ? tried.length === qs.length
      ? "正解"
      : "途中"
    : "復習";
}
export function dailyPath(changes, mult = 1) {
  return changes.reduce(
    (out, r) => [...out, out.at(-1) * (1 + (r * mult) / 100)],
    [100],
  );
}
export function order(size) {
  if (!Number.isSafeInteger(size) || size < 0) throw RangeError("株数");
  const levels = [
    [100, 10],
    [102, 15],
    [105, 25],
    [110, 50],
  ];
  let cost = 0,
    left = size;
  const fills = levels.map(([price, max]) => {
    let qty = Math.min(left, max);
    left -= qty;
    cost += qty * price;
    return { qty, price, max };
  });
  const filled = size - left;
  return { fills, cost, filled, left, average: filled ? cost / filled : null };
}
export function repair(cash, invoice, loss) {
  const stock = ((100 - cash) * (100 - loss)) / 100,
    need = Math.max(0, invoice - cash);
  return {
    stock,
    need,
    remaining: cash + stock - invoice,
    short: Math.max(0, need - stock),
  };
}
export function drawdown(points) {
  let max = points[0],
    worst = 0;
  for (const value of points) {
    max = Math.max(value, max);
    worst = Math.max(worst, 1 - value / max);
  }
  return worst;
}
export function randomNormals(rand = Math.random) {
  return Array.from(
    { length: 1000 },
    () => Math.sqrt(-2 * Math.log(1 - rand())) * Math.cos(2 * Math.PI * rand()),
  );
}
export function outcomes(normals, sigma, T = 20, mu = 0.05) {
  const center = 100 * Math.exp((mu - sigma ** 2 / 2) * T);
  const values = normals
    .map((z) => center * Math.exp(sigma * Math.sqrt(T) * z))
    .sort((a, b) => a - b);
  const i = values.length / 2;
  return {
    values,
    mean: values.reduce((a, b) => a + b, 0) / values.length,
    median: (values[i - 1] + values[i]) / 2,
    center,
    expected: 100 * Math.exp(mu * T),
  };
}
export function mixedRisk(percent, rho) {
  const w = percent / 100;
  return (
    20 * Math.sqrt(Math.max(0, w * w + (1 - w) ** 2 + 2 * w * (1 - w) * rho))
  );
}
export function topicMatches(t, text) {
  return [t.title, t.summary, t.example, t.limit, t.key]
    .join(" ")
    .normalize("NFKC")
    .toLowerCase()
    .includes(text.normalize("NFKC").trim().toLowerCase());
}
