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
Object.assign(prompts,{
  "crown": {
    "page": 3,
    "title": "一週間の王様",
    "cue": "勝利の報告に何を添える？",
    "lead": "友達に今週の勝ちを報告する。画像を一枚しか添えられないなら？",
    "short": "王冠を選ぶ",
    "options": [
      "一番勝った日の画面",
      "同じ週の比較表",
      "一週間に使った時間"
    ],
    "replies": [
      "勢いは伝わります。……で、ほかの四日は私が聞くまで秘密ですか？",
      "勝負の条件がそろいました。来週負けても同じ表を出せるなら、もっと信用します。",
      "そこまで書く人は少ないですね。時間に見合ったかは、あなたが決めていいんです。"
    ],
    "traits": [
      3,
      0,
      2
    ],
    "strip": [
      0.05,
      0.335,
      0.78
    ]
  },
  "speed": {
    "page": 15,
    "title": "倍率のスイッチ",
    "cue": "倍率を上げる前に見るのは？",
    "lead": "悠の隣で倍率を選ぶ。最初にどの画面を開く？",
    "short": "倍率を選ぶ",
    "options": [
      "大きく下がった二日間",
      "一番よく伸びた一日",
      "上下を繰り返した一か月"
    ],
    "replies": [
      "悪い日の金額まで見たんですね。その晩、普通に眠れそうですか？",
      "見事な坂ですね。帰り道にも同じ倍率がかかりますけど、そちらは見ました？",
      "落ち着いて見えた月にも、途中の上げ下げが残ります。倍率を変えて比べてみましょう。"
    ],
    "traits": [
      1,
      3,
      0
    ],
    "strip": [
      0.05,
      0.335,
      0.78
    ]
  },
  "switching": {
    "page": 26,
    "title": "乗り換えの朝",
    "cue": "新商品を見て何を比べる？",
    "lead": "葵の前に、同じ指数を追う新商品が登場。最初に開くのは？",
    "short": "比べる",
    "options": [
      "直近の人気ランキング",
      "乗り換え費用と毎年の差",
      "今の積立設定と手続き"
    ],
    "replies": [
      "注目を集めた理由は探れますね。でも投票数で、あなたの費用は安くなりませんよ。",
      "何年で元が取れるかを計算できますね。何年持つつもりかも隣に書いておきましょう。",
      "手間を数えましたか。変更する途中で積立が止まらないか、日付も見ておきたいですね。"
    ],
    "traits": [
      3,
      0,
      2
    ],
    "strip": [
      0.05,
      0.335,
      0.78
    ]
  },
  "size": {
    "page": 33,
    "title": "大きな財布",
    "cue": "預かる額が増えたら？",
    "lead": "運用するお金が一気に倍に。冬馬の机で、先に何を確認する？",
    "short": "机を調べる",
    "options": [
      "同じ値段で買える量",
      "すぐ返せる金額",
      "今までの利益を倍にした表"
    ],
    "replies": [
      "売ってくれる相手にも都合があります。大きな財布に合う売り場か、確かめたいですね。",
      "出ていくお金から考えましたね。みんなが同時に返してほしいと言った日も想像してみて。",
      "掛け算は合っています。ところで、倍の量を同じ値段で売ってくれる方は見つかりました？"
    ],
    "traits": [
      0,
      1,
      3
    ],
    "strip": [
      0.05,
      0.335,
      0.78
    ]
  },
  "desk": {
    "page": 43,
    "title": "最後の十株",
    "cue": "あと十株をどうする？",
    "lead": "100円の売りは残り10株。その次は102円。あと20株欲しい。どこを優先する？",
    "short": "注文を選ぶ",
    "options": [
      "今すぐ20株そろえる",
      "100円までの10株で止める",
      "次の売り注文を待つ"
    ],
    "replies": [
      "時間を優先しましたね。平均は101円。急いだ分の20円にどれだけの価値があったか、後で見直せます。",
      "値段の上限は守れました。残り10株を買えないまま上がっても納得できるか、ですね。",
      "待つのも選択です。待った時間と、後で実際に買えた値段を記録しておきましょう。"
    ],
    "traits": [
      2,
      1,
      0
    ],
    "strip": [
      0.05,
      0.335,
      0.78
    ]
  },
  "bank": {
    "page": 58,
    "title": "支払い前夜",
    "cue": "どの残高を確かめる？",
    "lead": "明日の朝、美奈の口座から修理代が引き落とされる。今夜、最初に見るのは？",
    "short": "残高を見る",
    "options": [
      "引き落とし口座の残高",
      "家計全体の資産額",
      "明日の株価予想"
    ],
    "replies": [
      "口座まで確かめたのがいいですね。同じ朝に別の引き落としもないか、もう一度だけ。",
      "全体を見れば余力は分かります。でも明日の朝、機械が見に来るのは一つの口座だけです。",
      "明日の相場が開く前に引き落としが来たら？　その予想、少し遅刻ですね。"
    ],
    "traits": [
      1,
      0,
      3
    ],
    "strip": [
      0.05,
      0.335,
      0.78
    ]
  },
  "pairing": {
    "page": 66,
    "title": "もう一つの箱",
    "cue": "二つ目の箱をどう選ぶ？",
    "lead": "すでに一つ持っている。もう一つ選ぶ前に、何を見たい？",
    "short": "箱を開く",
    "options": [
      "最近一番伸びたもの",
      "二つが同時に下がった日",
      "中身の重なりと動きの関係"
    ],
    "replies": [
      "勢いのある箱ですね。ふたを開けたら一箱目と中身が同じ、なんてこともありますよ。",
      "困る日を先に見ましたね。その日に全体でいくら減ったかまで見てみましょう。",
      "名前より中身ですね。過去に別々に動いた二つも、今後ずっと同じ関係とは限りません。"
    ],
    "traits": [
      3,
      1,
      0
    ],
    "strip": [
      0.05,
      0.335,
      0.78
    ]
  },
  "slope": {
    "page": 70,
    "title": "二本の坂道",
    "cue": "坂を選ぶ基準は？",
    "lead": "Aは年10％で振れ幅20％、Bは年6％で振れ幅8％という仮定。基準金利は1％。気になるのは？",
    "short": "坂を選ぶ",
    "options": [
      "Aの10％という高さ",
      "Bの振れ幅の小ささ",
      "金利を超える分と振れ幅の比"
    ],
    "replies": [
      "届きたい高さは大切です。ただ、毎年10％ずつ進める階段ではありませんよ。",
      "揺れを抑えたいんですね。8％は最大の損失額を示す数字ではない点にも注意です。",
      "Aは0.45、Bは0.625。傾きではBですね。どこまで登るかは暮らしの都合も聞いてからです。"
    ],
    "traits": [
      3,
      1,
      0
    ],
    "strip": [
      0.05,
      0.335,
      0.78
    ]
  },
  "living": {
    "page": 91,
    "title": "最後の配分",
    "cue": "最後に何を優先する？",
    "lead": "先生の話を聞き終えた。自分の配分を決めるノートの一行目に何を書く？",
    "short": "一行書く",
    "options": [
      "次の一年に必要な支払い",
      "大切にしたい暮らし",
      "友達に勝つための目標額"
    ],
    "replies": [
      "日付が入ると、残りの金額が見えてきます。予定が変わったらこの一行から直せますね。",
      "数字の前に目的が来ましたね。では、それを守るにはいつ、いくら要るでしょう。",
      "友達の成績が上がるたびにゴールを動かすんですか？　……ずいぶん忙しい大会ですね。"
    ],
    "traits": [
      1,
      2,
      3
    ],
    "strip": [
      0.05,
      0.335,
      0.78
    ]
  }
});
export const kinds = Object.keys(prompts).sort((a,b)=>prompts[a].page-prompts[b].page);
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
