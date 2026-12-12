import {
  dailyPath,
  order,
  repair,
  drawdown,
  randomNormals,
  outcomes,
  mixedRisk,
} from "./model.mjs";

export const labs = [
  [
    "test",
    7,
    "右半分を隠す",
    "見えている線だけを手掛かりに、次の終値を一回予想しよう。",
  ],
  [
    "selection",
    7,
    "予知能力ゼロで10連勝",
    "10,240人に手紙を出そう。毎回、半分には上がると、残りには下がると書く。",
  ],
  [
    "leverage",
    15,
    "日次3倍で往復したら？",
    "スタートはどちらも100。二日間の値動きと毎日の倍率を動かしてみよう。",
  ],
  [
    "impact",
    43,
    "その値段で何株買える？",
    "一番安い売り注文は100円で10株まで。その先には別の値札がある。",
  ],
  [
    "cash",
    53,
    "修理代、間に合う？",
    "100万円を株と現金に分けた直後、株が下落。入金は再来月。修理代は来月だ。",
  ],
  [
    "diversify",
    66,
    "二つの揺れを重ねる",
    "AとBの値動きの大きさはともに20％。混ぜる割合と、一緒に動く度合いを変えてみよう。",
  ],
  [
    "paths",
    68,
    "1,000人の未来を描く",
    "100万円を20年間。年率の成長率を5％に固定して、揺れの大きさだけを変える。",
  ],
  [
    "sharpe",
    70,
    "坂道を比べてみる",
    "基準金利は年1％。点を動かして、同じリスクでどれだけ上に進むかを比べよう。",
  ],
  [
    "drawdown",
    88,
    "年末には見えない谷",
    "年初は100、年末は90。途中の安値を変えると、戻るまでに必要な上昇率は？",
  ],
];
export const forPage = (p) =>
  labs.filter(
    ([k, n]) =>
      n === p ||
      (
        {
          test: [3, 5, 22],
          selection: [52],
          leverage: [8, 99],
          cash: [11, 44, 50, 56, 57, 58, 59],
          diversify: [13, 17, 55],
          impact: [33, 82],
          paths: [25, 67, 69, 87],
          sharpe: [30, 71, 72, 75],
          drawdown: [35, 54, 86, 89],
        }[k] || []
      ).includes(p),
  );
const fmt = (x, n = 1) =>
  x.toLocaleString("ja-JP", { maximumFractionDigits: n });
const stat = (l, v) =>
  "<div><small>" + l + "</small><strong>" + v + "</strong></div>";
const stats = (a, b) =>
  '<div class="stats">' + stat(...a) + stat(...b) + "</div>";
const button = (id, text) =>
  '<button class="soft" data-try="' + id + '">' + text + "</button>";
const line = (points, color = "#087467", width = 3) =>
  '<polyline fill="none" stroke="' +
  color +
  '" stroke-linejoin="round" stroke-width="' +
  width +
  '" points="' +
  points.map((p) => p.join(",")).join(" ") +
  '"/>';
function plot(content, desc) {
  return (
    '<svg viewBox="0 0 320 143" role="img" aria-label="' +
    desc +
    '">' +
    [25, 65, 105]
      .map((y) =>
        line(
          [
            [14, y],
            [306, y],
          ],
          "#dedccc",
          1,
        ),
      )
      .join("") +
    content +
    "</svg>"
  );
}
const label = (x, y, s) =>
  '<text x="' +
  x +
  '" y="' +
  y +
  '" font-size="11" fill="currentColor" text-anchor="middle">' +
  s +
  "</text>";
const axis = (names) =>
  names.map((s, i) => label(30 + i * 130, 139, s)).join("");
const controls = {
  leverage: [
    ["日次倍率", 1, 3, 3, "倍"],
    ["1日目", -20, 20, 10, "%"],
    ["2日目", -20, 20, -10, "%"],
  ],
  impact: [["買う株数", 1, 100, 20, "株"]],
  cash: [
    ["現金に残す額", 0, 100, 20, "万円"],
    ["修理代（仮定）", 10, 100, 30, "万円"],
    ["株の下落率", 0, 80, 20, "%"],
  ],
  diversify: [
    ["Aの割合", 0, 100, 50, "%"],
    ["相関係数", -1, 1, 0, "", 0.1],
  ],
  paths: [["年率の変動率", 0, 40, 30, "%"]],
  sharpe: [
    ["期待収益率", 1, 12, 6, "%"],
    ["標準偏差", 1, 45, 21.5, "%", 0.5],
  ],
  drawdown: [["途中の安値", 10, 90, 60, ""]],
};
export function runLab(el, key) {
  const [, p, name, intro] = labs.find((l) => l[0] === key);
  const sliders = controls[key] || [];
  let round = 0,
    normals,
    prices,
    pick,
    score = 0,
    count = 0;
  function chart() {
    prices = [100];
    for (let i = 0; i < 16; i++)
      prices.push(prices.at(-1) * (1 + (Math.random() > 0.5 ? 0.04 : -0.04)));
    pick = null;
  }
  chart();
  el.innerHTML =
    '<div class="kicker">実験室　／　P.' +
    p +
    "</div><h2>" +
    name +
    "</h2><p>" +
    intro +
    "</p>" +
    sliders
      .map(
        ([l, min, max, v, u, step = 1]) =>
          '<label class="range">' +
          l +
          "<output>" +
          v +
          u +
          '</output><input type="range" min="' +
          min +
          '" max="' +
          max +
          '" step="' +
          step +
          '" value="' +
          v +
          '"></label>',
      )
      .join("") +
    '<div class="lab-result" aria-live="polite"></div><p class="fine">仕組みを試すための仮例です。税金・費用を除き、将来の成績を示すものではありません。</p>';
  const target = el.querySelector(".lab-result");
  function draw() {
    const [a, b, c] = [...el.querySelectorAll("input")].map((e, i) => {
      e.previousElementSibling.textContent = e.value + sliders[i][4];
      return +e.value;
    });
    let h = "";
    if (key === "test") {
      const shown = prices.slice(0, pick ? 17 : 9),
        lo = Math.min(...shown) - 2,
        hi = Math.max(...shown) + 2;
      const pts = shown.map((v, i) => [
        16 + i * 18,
        119 - (105 * (v - lo)) / (hi - lo),
      ]);
      h = plot(
        line(pts.slice(0, 9)) +
          (pick
            ? line(pts.slice(8), "#c04427")
            : '<rect x="162" y="5" width="145" height="118" rx="6" fill="#e4dfce"/>' +
              label(235, 66, "？")) +
          axis(["開始", "いま", "終値"]),
        "架空のランダムな価格の推移",
      );
      if (!pick)
        h +=
          "<p>今は" +
          fmt(prices[8], 2) +
          "。8回先の値は今より…</p>" +
          button("up", "上がる") +
          button("down", "下がる");
      else
        h +=
          stats(
            [
              "予想 " + (pick === "up" ? "上がる" : "下がる"),
              prices[16] > prices[8] === (pick === "up") ? "的中" : "はずれ",
            ],
            ["終値", fmt(prices[16], 2)],
          ) +
          "<p>" +
          count +
          "回中" +
          score +
          "回的中。各回の上下を等確率で作った架空の線。答えを見たあとなら、理由をいくつ思い付く？</p>" +
          button("again", "新しい線で試す");
    } else if (key === "selection") {
      const left = 10240 / 2 ** round;
      h =
        stats(
          ["連続的中", round + "回"],
          ["手紙が届き続けた人", fmt(left) + "人"],
        ) +
        '<div class="stair">' +
        Array.from(
          { length: round + 1 },
          (_, i) => '<div style="width:' + 100 / 2 ** i + '%"></div>',
        ).join("") +
        "</div>";
      h +=
        round < 10
          ? "<p>次の手紙はそれぞれ" +
            fmt(left / 2) +
            "人ずつ。外れた相手にはもう送らない。</p>" +
            button("send", "次の手紙を送る") +
            button("end", "10回目まで進む")
          : "<p>10人の受信箱には、当たりの手紙だけが10通。見えなかったのは、途中で手紙が来なくなった10,230人だ。</p>" +
            button("zero", "最初から試す");
      h +=
        '<p class="fine">毎回、上昇・下落のどちらかが起きる仮定。Bailey の手紙の例をもとに構成。</p>';
    } else if (key === "leverage") {
      const base = dailyPath([b, c]),
        mult = dailyPath([b, c], a);
      const points = (ns) =>
        ns.map((v, i) => [30 + i * 130, 122 - (v - 16) * 0.43]);
      h =
        plot(
          line(points(base)) +
            line(points(mult), "#c04427") +
            axis(["開始", "1日目", "2日目"]),
          "緑が指数、朱が日次倍率をかけた値",
        ) +
        stats(
          ["緑・指数", fmt(base[2], 2)],
          ["朱・日次" + a + "倍", fmt(mult[2], 2)],
        ) +
        "<p>100 → " +
        fmt(mult[1], 2) +
        " → " +
        fmt(mult[2], 2) +
        "。二日間の指数変化率を単純に" +
        a +
        "倍すると残高は" +
        fmt(100 + (base[2] - 100) * a, 2) +
        "。</p>";
    } else if (key === "impact") {
      const o = order(a);
      h =
        stats(
          ["平均の買値", fmt(o.average, 2) + "円"],
          ["100円との差額合計", fmt(o.cost - a * 100) + "円"],
        ) +
        o.fills
          .map(
            (f) =>
              '<p class="fill">' +
              f.price +
              '円 <meter min="0" max="' +
              f.max +
              '" value="' +
              f.qty +
              '"></meter>' +
              f.qty +
              " / " +
              f.max +
              " 株</p>",
          )
          .join("") +
        "<p>注文が変わらないとした架空の板。安い順に買って合計" +
        fmt(o.cost) +
        "円。</p>";
    } else if (key === "cash") {
      const { stock, need, remaining, short } = repair(a, b, c);
      h =
        stats(
          ["株の下落後", fmt(stock + a, 2) + "万円"],
          ["現金で足りない額", fmt(need) + "万円"],
        ) +
        '<div class="mix"><i style="width:' +
        a +
        '%"></i><b style="width:' +
        stock +
        '%"></b></div><small>緑は現金 ' +
        a +
        "万円、金色は株 " +
        fmt(stock, 2) +
        "万円</small><p>" +
        (short > 0
          ? "株をすべて換金しても" + fmt(short, 2) + "万円足りない。"
          : (need ? "不足分を期日までに換金できれば" : "現金だけで足りる。") +
            "支払い後の合計は" +
            fmt(remaining, 2) +
            "万円。") +
        " 入金は支払日の後。換金に必要な日数にも注意。</p>";
    } else if (key === "diversify") {
      const curve = Array.from({ length: 101 }, (_, i) => [
        30 + 2.6 * i,
        119 - 4.6 * mixedRisk(i, b),
      ]);
      h =
        plot(
          line(curve) +
            '<circle cx="' +
            curve[a][0] +
            '" cy="' +
            curve[a][1] +
            '" r="6" fill="#c04427"/>' +
            axis(["Bのみ", "半分ずつ", "Aのみ"]),
          "横軸がAの割合、縦軸が合計の標準偏差。上ほど大きい",
        ) +
        stats(
          ["Bの割合", 100 - a + "%"],
          ["全体の標準偏差", fmt(mixedRisk(a, b), 2) + "%"],
        ) +
        "<p>上ほど振れ幅が大きい。相関を＋1に動かすと、何を混ぜても横一線になる。</p>";
    } else if (key === "paths") {
      normals ??= randomNormals();
      const r = outcomes(normals, a / 100),
        bins = Array(36).fill(0);
      for (const v of r.values)
        bins[Math.max(0, Math.min(35, Math.floor(6 * (Math.log10(v) + 1))))]++;
      const peak = Math.max(...bins);
      h =
        plot(
          bins
            .map(
              (v, i) =>
                '<rect x="' +
                (16 + 8 * i) +
                '" y="' +
                (119 - (110 * v) / peak) +
                '" width="7" height="' +
                (110 * v) / peak +
                '" fill="#187465"><title>' +
                v +
                "人</title></rect>",
            )
            .join("") +
            label(16, 138, "0.1") +
            label(64, 138, "1") +
            label(112, 138, "10") +
            label(160, 138, "100") +
            label(208, 138, "千") +
            label(270, 138, "10,000"),
          "対数目盛で区切った最終残高の人数分布。両端には範囲外も含む",
        ) +
        stats(
          ["千人の平均", fmt(r.mean) + "万円"],
          ["千人の中央値", fmt(r.median) + "万円"],
        ) +
        button("random", "別の1,000人で試す") +
        "<p>理論上の平均は" +
        fmt(r.expected) +
        "万円、中央値は" +
        fmt(r.center) +
        "万円。元本100万円を下回ったのは" +
        r.values.filter((v) => v < 100).length +
        "人。スライダーでは同じ乱数を使う。</p><small>幾何ブラウン運動で最終額を試算。横は金額（万円、対数目盛、範囲外は両端）、縦は人数。成長率と変動率は一定。</small>";
    } else if (key === "sharpe") {
      h =
        plot(
          line(
            [
              [30, 115],
              [290, 115],
              [290, 115],
            ],
            "#acb5ab",
            1,
          ) +
            line(
              [
                [30, 115],
                [30 + 21.5 * 5.75, 70],
              ],
              "#087467",
              4,
            ) +
            line(
              [
                [30, 115],
                [30 + b * 5.75, 115 - (a - 1) * 9],
              ],
              "#c04427",
              2,
            ) +
            axis(["0%", "振れ幅", "45%"]),
          "横が標準偏差、縦が期待収益率。緑は本編例、朱は選んだ条件",
        ) +
        stats(["緑・本編例", "0.23"], ["朱・選んだ条件", fmt((a - 1) / b, 3)]) +
        "<p>（" +
        a +
        " − 1）÷ " +
        b +
        "。急な線ほど、振れ幅あたりの上乗せ収益が大きい。</p>";
    } else if (key === "drawdown") {
      h =
        plot(
          line([
            [30, 16],
            [160, 126 - 1.1 * a],
            [290, 27],
          ]) + axis(["100", a, "90"]),
          "年初・安値・年末の残高",
        ) +
        stats(
          ["最大の下落幅", fmt(100 * drawdown([100, a, 90])) + "%"],
          ["安値から100に戻るには", "＋" + fmt((100 / a - 1) * 100) + "%"],
        ) +
        "<p>年末はどれも10％減。途中で現金が必要だったら？</p>";
    }
    target.innerHTML = h;
  }
  el.oninput = draw;
  el.onclick = (e) => {
    const id = e.target.closest("[data-try]")?.dataset.try;
    if (!id) return;
    if (["up", "down"].includes(id)) {
      pick = id;
      count++;
      if (prices[16] > prices[8] === (pick === "up")) score++;
    }
    if (id === "again") chart();
    if (id === "random") normals = randomNormals();
    if (id === "send") round++;
    if (id === "end") round = 10;
    if (id === "zero") round = 0;
    draw();
    target.querySelector("button")?.focus({ preventScroll: true });
  };
  draw();
}
