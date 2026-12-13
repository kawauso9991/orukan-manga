import { randomNormals, outcomes } from "./model.mjs?v=5";
import {
  money,
  reserve,
  balances,
  tendency,
  choice,
  first,
  CENTRE,
} from "./records.mjs";

// Freeze this draw so reopening a record, also on a different device, gives
// the very same 1,000 outcomes. The independent lab draws another sample.
let draw;
export function crowd() {
  if (draw) return draw;
  let seed = 0x6b656931;
  const u = () =>
    (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 2 ** 32;
  const values = outcomes(randomNormals(u), 0.2);
  const below = values.values.filter((v) => v < values.mean).length;
  draw = { below, mean: values.mean, median: values.median };
  return draw;
}
export const modelCaption =
  "試算例　元手100万円、20年間。年率のドリフト5％、ボラティリティ20％の幾何ブラウン運動を仮定。税・費用を除き、同じ乱数で再現します。";
export const reserveCaption =
  "漫画のP.53とP.57をもとにした仮定の例。現金は増減なし。税・費用、売却から入金までの日数は省略。";
export const orderCaption =
  "説明用の例。1年目と2年目の年末に、同じ金額を1回ずつ引き出します。税や手数料は含めません。";
export const connection = { deadline: "phone", table: "night" };
export function reflection(entry, records) {
  const { kind: k, value: v } = entry,
    earlier = comparison(entry, records)?.other;
  switch (k) {
    case "phone":
      return [
        "受話器の向こうは、まだ見えない。",
        "選んだひと言を封筒に入れました。もう一度この電話を取るとき、同じことを聞くでしょうか。",
      ];
    case "line": {
      const dir = tendency(v),
        bottom = Math.max(...v);
      return [
        dir === "下がる"
          ? "青い線も、出発点より下で終わった。"
          : dir === "上がる"
            ? "赤い線は上へ。青い線は下へ。"
            : "青い線は、もう少し下にあった。",
        (bottom > Math.max(CENTRE, v.at(-1)) + 12
          ? "あなたの線には、最後の手前にもう一段深い谷があります。そこでも同じ判断ができたでしょうか。"
          : "慧の赤い線は、先生が紙を置いたあたりから青い線と離れていきます。途中で気が変わりそうな場所はありますか？") +
          (earlier && earlier.id !== entry.id
            ? "　最初に描いた線の終点は「" +
              tendency(earlier.value) +
              "」でした。"
            : "　次に描くときは、もう続きを知っています。最初の一枚はここに残しておきます。"),
      ];
    }
    case "night":
      return [
        "成績表には載らなかった一行。",
        [
          "いつも通り眠れた日と、相場のせいで目が冴えた日。どちらも同じ「一週間」の中にあります。",
          "相場が動かなくても、つい画面を開いてしまう。食卓の場面で、慧の指先に目を向けてみてください。",
          "夕飯の間、慧が家族の話に耳を傾けていたのは何分くらいでしょう。もう一度、食卓の場面を見返してみてください。",
          "調べものに費やした時間は同じでも、もし負けていたら、慧はどう感じたでしょう。",
        ][v],
      ];
    case "evidence":
      return [
        [
          "日付は二つある。",
          "その十年は、まだ来ていない。",
          "当時いくらで買えたか。",
          "消えた商品はどこへ？",
        ][v],
        [
          "指数が公表された日と、計算の出発点にした日は違うことがあります。葵の資料にも、その手がかりがページの下にあります。",
          "その後の数字は、あとで仮説を確かめるためにとっておきます。2016年の時点で判断に使えたのは、どの列まででしょう。",
          "実際に手の届く商品とその費用が分かれば、指数の線をどこまでたどれたか、当時の条件で検討できます。",
          "現在の一覧に残っている商品だけで比べると、途中で姿を消した商品の成績が抜けます。2016年当時の一覧と並べると、どの商品が消えていますか？",
        ][v],
      ];
    case "deadline": {
      const before = earlier;
      return [
        !before
          ? "この電話には、続きがあった。"
          : before.value === v
            ? "問いは同じ。聞こえ方はどう？"
            : "最初のひと言が変わった。",
        "お客様の支払日は来月。相場がいつ戻るかは、誰にも約束できません。二人が思い描いている「待つ時間」は、同じ長さだったでしょうか。",
      ];
    }
    case "reserve": {
      const r = reserve(v);
      return [
        v >= 30
          ? "修理代は封筒の中に。"
          : "来月までに、あと" + money(r.sell) + "。",
        (v >= 30
          ? "現金から修理代を払うと、手元に残る現金は" + money(v - 30) + "。"
          : "この例で足りない分を株で賄うなら、" +
            money(r.sell) +
            "分の売却が必要です。") +
          (v === 100
            ? " この例では全額が現金なので、株価が動いても手元の金額は変わりません。"
            : " 株が40％上がった場合と下がった場合では、支払い前の合計に" +
              money(r.high - r.low) +
              "の差がつきます。"),
      ];
    }
    case "table":
      return [
        "同じ食卓で、今度は何を見ている？",
        (earlier
          ? "あの晩、慧の成績表に書き足した一行を見返してみてください。"
          : "P.9で食卓を照らしていたスマホの光。") +
          "今週の勝ち負けだけを追っていたら、慧と家族のどんな変化を見落としていたでしょう。",
      ];
    case "crowd": {
      const result = crowd();
      return [
        "平均を下回ったのは" + result.below + "人。",
        "この1,000人の平均は" +
          money(result.mean) +
          "、真ん中の二人の平均（中央値）は" +
          money(result.median) +
          "。大きく増えた少数の結果が、全体の平均を押し上げています。乱数を変えると人数も動きます。",
      ];
    }
    case "order": {
      const [a, b] = balances(v);
      return [
        v
          ? "順番だけで、" + money(a[2] - b[2]) + "の差。"
          : "引き出さなければ、どちらも90万円。",
        v
          ? "先に下がったほうは、引き出した直後に" +
            money(b[1]) +
            "しか残りません。翌年に50％上がっても、増える元手は小さくなっています。"
          : "100万円の1.5倍を0.6倍しても、0.6倍を1.5倍しても同じです。今度は途中でお金を引き出す場合も比べてみましょう。",
      ];
    }
  }
}
export function comparison(r, records) {
  const related = connection[r.kind],
    other = related ? first(records, related) : first(records, r.kind);
  if (!other || other.id === r.id || other.at > r.at) return null;
  if (
    other.at === r.at &&
    records.findIndex((x) => x.id === r.id) <
      records.findIndex((x) => x.id === other.id)
  )
    return null;
  return {
    other,
    label: related
      ? related === "phone"
        ? "序章でのひと言"
        : "あの日の成績表"
      : "初めての記録",
    value: choice(other),
  };
}
