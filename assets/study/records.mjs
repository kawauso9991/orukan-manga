// A filing is an immutable snapshot. Editing means filing a new response, so
// even an inconvenient first attempt is still there when the book calls back.
export const LIMIT = 2000;
export const MEMO = 180;
export const STEPS = 32;
export const CENTRE = 66;
const questions = [
  "いつまでにお金が必要ですか？",
  "いくら必要ですか？",
  "どれくらい下がりましたか？",
  "回復を待つことはできますか？",
];
export const prompts = {
  phone: {
    page: 2,
    title: "23時58分の電話",
    cue: "電話の相手に、まず何を聞く？",
    lead: "「えっ、今売るんですか！？」と部下が振り返る。あなたがこの電話を取ったら、最初に何を確かめる？",
    options: questions,
    strip: [0.05, 0.328, 0.84],
    action: "封をする",
  },
  line: {
    page: 7,
    title: "白い紙の向こう",
    cue: "チャートの続きを描く",
    lead: "先生が隠した右半分。青い線は、この先どこへ行く？",
    strip: [0.272, 0.53, 0.24],
    action: "紙をめくる",
  },
  night: {
    page: 9,
    title: "勝った日の晩ごはん",
    cue: "慧の成績表に一行足す",
    lead: "今週の運用成績はプラス。もう一つ、毎週記録するなら何にする？",
    options: [
      "ぐっすり眠れた晩の数",
      "スマホを見た回数",
      "一緒に食事を楽しめた時間",
      "調べものに使った時間",
    ],
    strip: [0.33, 0.712, 0.54],
  },
  evidence: {
    page: 22,
    title: "2016年の机",
    cue: "その時点で読めた資料は？",
    lead: "葵の机でカレンダーを2016年に戻す。一本だけ資料を取り寄せるなら、どれを選ぶ？",
    options: [
      "2016年末までに公表された指数の作り方",
      "その後の十年間も含めた成績表",
      "2016年から実際に買えた商品の費用",
      "いま残っている人気商品の一覧",
    ],
    strip: [0.301, 0.597, 0.38],
  },
  deadline: {
    page: 44,
    title: "来月の支払い",
    cue: "もう一度、あの電話を取る",
    lead: "「来月、事業でどうしても使うお金なんです」。事情を知った今なら、電話で最初に何を確かめる？",
    options: questions,
    strip: [0.399, 0.76, 0.2],
    action: "序章の封を開ける",
  },
  reserve: {
    page: 53,
    title: "美奈の封筒",
    cue: "仕事のためにいくら残す？",
    lead: "故障する前に戻って、100万円を現金と株に分ける。入金は再来月。来月の修理代を仮に30万円とすると？",
    range: ["現金で残す額", 0, 100, 5, 50, "万円"],
    strip: [0.05, 0.454, 0.61],
    action: "二つの相場を見比べる",
  },
  table: {
    page: 63,
    title: "ご飯が冷める前に",
    cue: "あの晩の自分に伝える",
    lead: "もう一度、食卓で「聞いてる？」と声がした。今夜、慧と一緒に決めるなら？",
    options: [
      "食事中はスマホをしまう",
      "旅行代は先に分けておく",
      "相場を見る時間を決める",
      "まず、さっきの話をもう一度聞く",
    ],
    strip: [0.023, 0.465, 0.61],
  },
  crowd: {
    page: 68,
    title: "1,000人の慧",
    cue: "平均より下に何人いる？",
    lead: "1,000通りの未来で、20年後に持っているお金を比べる。1,000人の平均を下回るのは、何人くらいだと思う？",
    range: ["平均に届かない人数", 0, 1000, 10, 500, "人"],
    strip: [0.191, 0.322, 0.51],
    action: "1,000人を並べる",
  },
  order: {
    page: 89,
    title: "下がるのは何年目？",
    cue: "二年分の順番を入れ替える",
    lead: "元手は100万円。50％上がる年と40％下がる年が一年ずつ。毎年末に同じ金額を引き出すと、どちらの年が先かで差がつく？",
    range: ["年末に引き出す額", 0, 30, 1, 10, "万円"],
    strip: [0.294, 0.541, 0.4],
    action: "二年間を見届ける",
  },
};
export const kinds = Object.keys(prompts);
export const sectionFor = (p) => kinds.find((k) => prompts[k].page === p);
export const first = (records, k) => records.find((r) => r.kind === k);
export const last = (records, k) => records.findLast((r) => r.kind === k);
export const seriesFor = (records, k) => records.filter((r) => r.kind === k);

export const money = (n) =>
  Number(n.toFixed(1)).toLocaleString("ja-JP") + "万円";
export function reserve(cash) {
  const shares = 100 - cash;
  return {
    shares,
    low: cash + shares * 0.6,
    high: cash + shares * 1.4,
    sell: Math.max(0, 30 - cash),
  };
}
export function balances(take) {
  const pair = (a, b) => [
    100,
    100 * a - take,
    Math.round(((100 * a - take) * b - take) * 100) / 100,
  ];
  return [pair(1.5, 0.6), pair(0.6, 1.5)];
}
export function tendency(points) {
  const y = points[STEPS];
  return y < CENTRE - 6 ? "上がる" : y > CENTRE + 6 ? "下がる" : "ほぼ同じ";
}
export function choice({ kind, value }) {
  const q = prompts[kind];
  if (q.options) return q.options[value];
  if (kind === "line")
    return tendency(value) === "ほぼ同じ"
      ? "最後は出発点とほぼ同じ"
      : "最後は出発点より" + (tendency(value) === "上がる" ? "上" : "下");
  if (kind === "reserve")
    return "現金 " + money(value) + "　株 " + money(100 - value);
  if (kind === "order") return "毎年末に " + money(value);
  return "平均に届かないのは " + value.toLocaleString("ja-JP") + "人";
}
export const validValue = (k, v) => {
  if (!Object.hasOwn(prompts, k)) return false;
  if (k === "line")
    return (
      Array.isArray(v) &&
      v.length === STEPS + 1 &&
      v[0] === CENTRE &&
      v.every((n) => Number.isInteger(n) && n >= 19 && n <= 125)
    );
  if (!Number.isInteger(v)) return false;
  if (prompts[k].options) return v >= 0 && v < prompts[k].options.length;
  const [, min, max, step] = prompts[k].range;
  return v >= min && v <= max && (v - min) % step === 0;
};
export function validateRecords(records = []) {
  if (!Array.isArray(records) || records.length > LIMIT)
    throw Error("検証記録の形式と件数を確認してください。");
  const ids = new Set();
  return records.map((r) => {
    if (
      !r ||
      typeof r.id !== "string" ||
      !/^[-a-zA-Z0-9]{1,72}$/.test(r.id) ||
      ids.has(r.id) ||
      typeof r.kind !== "string" ||
      !validValue(r.kind, r.value) ||
      typeof r.text !== "string" ||
      r.text.length > MEMO ||
      !Number.isSafeInteger(r.at) ||
      r.at < 0 ||
      r.at > 253402300799999
    )
      throw Error("読み取れない検証記録があります。");
    ids.add(r.id);
    return {
      id: r.id,
      kind: r.kind,
      at: r.at,
      value: Array.isArray(r.value) ? [...r.value] : r.value,
      text: r.text,
    };
  });
}
export const sameEntry = (a, b) =>
  a === b ||
  !!(
    a &&
    b &&
    a.kind === b.kind &&
    a.at === b.at &&
    a.text === b.text &&
    String(a.value) === String(b.value)
  );
const fingerprint = (r) => JSON.stringify([r.at, r.kind, r.value, r.text]);
// Three-way merge: a hidden or stale tab cannot resurrect someone else's
// deletion, or replace an entry with the same ID on an unrelated device.
export function combineRecords(base = [], local = [], remote = [], uid) {
  const before = new Map(base.map((r) => [r.id, r]));
  const now = new Map(local.map((r) => [r.id, r]));
  const merged = new Map(
    remote
      .filter((r) => now.has(r.id) || !sameEntry(before.get(r.id), r))
      .map((r) => [r.id, r]),
  );
  const signatures = new Set([...merged.values()].map(fingerprint));
  for (const r of local) {
    if (sameEntry(before.get(r.id), r) || signatures.has(fingerprint(r)))
      continue;
    const id = merged.has(r.id) ? uid() : r.id;
    merged.set(id, { ...r, id });
    signatures.add(fingerprint(r));
  }
  return validateRecords([...merged.values()].sort((a, b) => a.at - b.at));
}
