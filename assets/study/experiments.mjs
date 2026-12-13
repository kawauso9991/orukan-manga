// Classroom illustrations, not market observations. Each scene defines its own
// units and scenarios. Widget state is intentionally local to the open page.
const fmt = (n) => (+n.toFixed(2)).toLocaleString("ja-JP");
const sign = (n) => (n > 0 ? "＋" : "") + fmt(n);
const money = (n) => fmt(n) + "万円";
const pct = (n) => sign(n) + "％";
const cell = (label, value) =>
  "<div><small>" + label + "</small><strong>" + value + "</strong></div>";
const pair = (l, a, r, b) =>
  '<div class="stats">' + cell(l, a) + cell(r, b) + "</div>";
function bars(unit, ...rows) {
  const max = Math.max(1, ...rows.map(([, n]) => Math.abs(n)));
  return (
    '<div class="measures">' +
    rows
      .map(
        ([label, n], i) =>
          "<div><span>" +
          label +
          "</span><b>" +
          fmt(n) +
          unit +
          '</b><i><em style="width:' +
          (100 * Math.abs(n)) / max +
          "%;background:" +
          (n < 0 ? "#ad421f" : i ? "#98702d" : "#087467") +
          '"></em></i></div>',
      )
      .join("") +
    "</div>"
  );
}
function path(values, mark = -1, width = values.length) {
  const lo = Math.min(...values) - 3,
    hi = Math.max(...values) + 3;
  const points = values.map((v, i) => [
    16 + (278 * i) / (width - 1),
    103 - (85 * (v - lo)) / (hi - lo),
  ]);
  const poly = (coords, color) =>
    '<polyline points="' +
    coords.join(" ") +
    '" fill="none" stroke="' +
    color +
    '" stroke-linejoin="round" stroke-width="3"/>';
  return (
    '<svg viewBox="0 0 310 120" role="img" aria-label="推移　' +
    values.map(fmt).join("、") +
    '">' +
    [20, 60, 100]
      .map((y) => '<path d="M15 ' + y + 'h280" stroke="#e4e1db"/>')
      .join("") +
    poly(points, "#859397") +
    (mark >= 0 ? poly(points.slice(mark), "#087467") : "") +
    points
      .map(
        ([x, y], i) =>
          '<circle cx="' +
          x +
          '" cy="' +
          y +
          '" r="' +
          (i === mark ? 6 : 3) +
          '" fill="' +
          (i === mark ? "#af411d" : "#154458") +
          '"/>',
      )
      .join("") +
    "</svg>"
  );
}
const strip = (tokens) =>
  '<div class="flow">' +
  tokens.map((x) => "<span>" + x + "</span>").join("") +
  "</div>";
const note = (body) =>
  '<details class="reveal"><summary>ネタバレ　この実験でわかること</summary><p>' +
  body +
  "</p></details>";
const small = (cmd, label) =>
  '<button class="soft" data-play="' + cmd + '">' + label + "</button>";
const prices = [102, 98, 105, 95, 93, 98, 102, 100];

const sum = (a) => a.reduce((x, y) => x + y, 0);
const stages = [
  [
    3,
    "crownweek",
    "王様になれる日を探せ",
    "慧の残高は月〜金の順に100、108、94、112、99。好きな二日を選んで一番立派な成績表を作ろう。",
    "同じ週でも、水曜から木曜なら約19％増。月曜から金曜なら1％減。いちばん見栄えのいい区間を後から選べたこと自体が、結果をよく見せています。",
    "test",
  ],
  [
    4,
    "screens",
    "勝った画面しか出てこない",
    "友達5人から届いた今週の利益。下のボタンで、それぞれが送らなかった画面も開いてみよう。",
    "友達はそれぞれ、いちばん気分のいい一日を投稿しました。投稿には本当の金額しか書いていません。それでも一週間の収支とは別物です。",
    "behavior",
  ],
  [
    6,
    "globe",
    "世界の大きさを変える",
    "A・B・C社の時価総額は6、3、1。A社だけが成長したら、同じ株数を持つあなたの世界地図はどう塗り替わる？",
    "売買しなくても、値上がりした会社の持ち分は金額で見ると大きくなります。株数や発行数が変わらない三社だけの例です。",
    "weight",
    ["A社の時価総額", 1, 20, 6, ""],
    (a) =>
      bars(
        "％",
        ["A社", (100 * a) / (a + 4)],
        ["B社", 300 / (a + 4)],
        ["C社", 100 / (a + 4)],
      ),
  ],
  [
    8,
    "rulebook",
    "昨日のルールを今日に持ち込む",
    "過去の成績を見て、いちばん勝ったルールを一つ採用しよう。採用後に翌年の成績を開封。",
    "過去の勝者が次も勝つとは限りません。翌年の表も見て選び直したら、その表まで練習用になります。この二年は違いを見せるための架空の例です。",
    "test",
  ],
  [
    9,
    "dinner",
    "スマホが光る夕食",
    "食事中に相場の通知が5回。通知を見るか、目の前の話を聞くか。そのたびに一つだけ選べます。",
    "見た画面の数で相場は変わりません。見なかった会話を最後に並べると、明細に載らない時間の使い道が見えます。",
    "behavior",
  ],
  [
    10,
    "returning",
    "売るのは当たった。いつ戻る？",
    "100円で1株売った直後、相場が急落。毎日、待つか買い戻すか決めよう。一度だけ買い戻せます。",
    "底値がいつだったかは、最後まで見れば分かります。100円で売ったので、買い直せた値段が100円を超えると、持ち続けた場合より口数が減ります。端数も買える例です。",
    "market",
  ],
  [
    11,
    "travel",
    "旅費を救出せよ",
    "旅行代は10万円。手元の12万円から現金で分けた残りを株に。出発前に株が30％下がった。予約を守れる最低額を探そう。",
    "5万円を分けると残りは7万円。下落後は合計9.9万円で千円足りません。1万円刻みなら6万円で届きます。別の下落率なら境目も変わります。",
    "cash",
    ["先に分ける現金", 0, 12, 0, "万円"],
    (a) =>
      pair(
        "出発日",
        money(a + 0.7 * (12 - a)),
        "旅費との差",
        sign(a + 0.7 * (12 - a) - 10) + "万円",
      ) + bars("万円", ["予約代", 10], ["使える額", a + 0.7 * (12 - a)]),
  ],
  [
    13,
    "overlap",
    "箱を開けたら全部同じ会社？",
    "世界株の中にA社が10％。世界株を少しずつA社の個別株に入れ替え、中身を透かしてみよう。",
    "半分をA社にすると、世界株の中の5％と合わせて55％。持ち物の名前が二つでも、中身の重なりが集中を生みます。",
    "weight",
    ["直接持つA社", 0, 100, 50, "％"],
    (a) =>
      bars(
        "％",
        ["直接のA社", a],
        ["世界株の中のA社", 0.1 * (100 - a)],
        ["A社の合計", a + 0.1 * (100 - a)],
        ["それ以外", 0.9 * (100 - a)],
      ),
  ],
  [
    14,
    "startline",
    "開始日だけで勝者を入れ替える",
    "赤と青の最終価格は同じ。開始日を移して、赤が圧勝する広告と青が圧勝する広告を作ってみよう。",
    "終点を一切変えなくても、スタートの日に安かったほうが有利になります。どこから測ったかを広告の小さな文字まで読んでみてください。",
    "test",
    ["開始日", 1, 5, 1, "日目"],
    (a) => {
      const x = [100, 80, 120, 90, 110],
        y = [100, 120, 80, 110, 90];
      return (
        strip(
          x.map(
            (v, i) =>
              (a === i + 1 ? "▶ " : "") +
              (i + 1) +
              "日　赤" +
              v +
              "／青" +
              y[i],
          ),
        ) +
        pair(
          "赤 → 100",
          pct(10000 / x[a - 1] - 100),
          "青 → 100",
          pct(10000 / y[a - 1] - 100),
        )
      );
    },
  ],
  [
    16,
    "goldmix",
    "元手100万円で200万円分？",
    "株は100万円分のまま、金の値動きを追加。株が15％、金が10％下がる一日を通してみよう。",
    "金を足すために株を減らす場合と、株を減らさず上に積む場合は違います。ここでは元手に対してどれだけの値動きを引き受けるかだけを比較します。",
    "gold",
    ["追加する金", 0, 100, 50, "万円分", 10],
    (a) =>
      pair(
        "値動きを取る合計",
        money(100 + a),
        "元手100万円の残り",
        money(85 - 0.1 * a),
      ) + bars("万円", ["株の損", 15], ["金の損", 0.1 * a]),
  ],
  [
    17,
    "umbrella",
    "金の傘で雨をしのげる？",
    "半分ずつ持った株と金。株が20％下がった日、金が何％動けば全体が元に戻る？",
    "等分なら金の＋20％で株の−20％を相殺できます。金も下がる日や、少ししか上がらない日を同じ傘でしのげるとは限りません。",
    "gold",
    ["金の変化", -30, 30, 5, "％", 5],
    (a) => bars("％", ["株", -20], ["金", a], ["全体", (a - 20) / 2]),
  ],
  [
    19,
    "room",
    "部屋を広げるか、時間を買うか",
    "貯金120万円。月の生活費は20万円。家賃を変えたら、収入なしで何か月暮らせる？",
    "家賃が5万円増えると6か月分が4.8か月分に。部屋の広さと引き換えに何日分の余裕を使うのか、金額を時間に直した例です。",
    "cash",
    ["家賃の増減", -5, 10, 3, "万円"],
    (a) =>
      pair(
        "毎月の出費",
        money(20 + a),
        "暮らせる期間",
        fmt(120 / (20 + a)) + "か月",
      ) +
      strip(
        Array.from(
          { length: Math.floor(120 / (20 + a)) },
          (_, i) => i + 1 + "か月目",
        ),
      ),
  ],
  [
    21,
    "barphoto",
    "棒グラフを盛ってみる",
    "葵の資料ではAが5％、Bが6％。下の目盛りを切り取り、Bの棒がAの3倍以上に見えるようにしてみよう。",
    "縦軸の下端を4.5％にすると、見える長さは0.5対1.5で3倍です。実際の値はずっと5対6。切り取る前の目盛りと見比べてください。",
    "factor",
    ["縦軸の下端", 0, 4.9, 0, "％", 0.1],
    (a) =>
      '<div class="posters"><i style="height:' +
      (120 * (5 - a)) / (6 - a) +
      'px">5％</i><i style="height:120px">6％</i></div>' +
      pair(
        "軸の下端",
        fmt(a) + "％",
        "見た目の長さ",
        fmt((6 - a) / (5 - a)) + "倍",
      ),
  ],
  [
    22,
    "envelope",
    "2016年の机に未来の資料が一枚",
    "葵が決める日は2016年12月30日。三つの書類から、その日には読めない一枚を机から取り除こう。",
    "資料の対象が2016年でも、公表が2017年なら当時の判断には使えません。実在の資料の日付ではなく、仮の書類で試しています。",
    "test",
  ],
  [
    23,
    "surprise",
    "増益なのにがっかり？",
    "昨年の利益は80億円。今年の発表は100億円で固定。発表前の期待だけ変えて、同じ見出しの印象を逆転させよう。",
    "前年より20億円多くても、予想が120億円なら20億円の期待外れです。予想との差だけで株価が決まるという意味ではありません。",
    "market",
    ["発表前の予想", 60, 140, 90, "億円", 5],
    (a) =>
      bars("億円", ["前年", 80], ["予想", a], ["発表", 100]) +
      pair("前年との差", "＋20億円", "予想との差", sign(100 - a) + "億円"),
  ],
  [
    26,
    "fare",
    "乗り換え代を取り返せる？",
    "乗り換えると毎年千円安い。でも移る日に3,000円かかる。葵が何年持てば差し引きでプラス？",
    "3年で同点、4年目からプラス。毎年の差額が同じで残高も変わらない例です。期間が短ければ、安いほうへの乗り換えで出費が増えます。",
    "cost",
    ["持つ期間", 1, 10, 2, "年"],
    (a) =>
      bars("円", ["移る費用", 3000], ["浮いた費用", 1000 * a]) +
      pair(
        "差し引き",
        sign(1000 * a - 3000) + "円",
        "判定",
        a === 3 ? "同点" : a < 3 ? "まだ赤字" : "黒字",
      ),
  ],
  [
    29,
    "calendar",
    "年金のカレンダーに穴があく",
    "手元は20万円。1月から毎月10万円ずつ4回支払い、途中で30万円が一度だけ入る。入金月を動かそう。",
    "4月に入金されても、3月末にはいったん10万円不足します。最終収支が同じでも、途中の支払いに間に合うとは限りません。マイナスは必要な立て替え額です。",
    "alm",
    ["月初に入金", 1, 4, 4, "月"],
    (a) =>
      bars(
        "万円",
        ...[1, 2, 3, 4].map((i) => [
          i + "月末",
          20 - 10 * i + (i >= a ? 30 : 0),
        ]),
      ),
  ],
  [
    30,
    "equal",
    "二人の勝負にハンディをつける",
    "冬馬の案は見込み年8％で揺れ20％、相手は年5％で揺れ10％。冬馬の案と金利ゼロの現金を混ぜて、揺れを相手にそろえよう。",
    "半分を現金にすると揺れは同じ10％。そのとき見込みは4％です。この二案では、リスクをそろえると当初の順位が逆になります。",
    "sharpe",
    ["冬馬の案の割合", 0, 100, 100, "％", 10],
    (a) =>
      bars("％", ["冬馬・揺れ", a * 0.2], ["相手・揺れ", 10]) +
      pair("冬馬・見込み", fmt(a * 0.08) + "％", "相手・見込み", "5％"),
  ],
  [
    32,
    "borrow",
    "借りたお金だけ減らない",
    "元手100万円で合計200万円を運用。年末に借金100万円と利息3万円を返す。運用がプラスでも赤字になる境目を探そう。",
    "1％の運用益は2万円。利息3万円には届きません。ちょうど1.5％で元手に戻ります。借りた分にも利益や損が出ますが、返す額は同じです。",
    "leverage",
    ["年間の値動き", -25, 25, 1, "％", 0.5],
    (a) =>
      bars(
        "万円",
        ["運用後", 200 + 2 * a],
        ["返済額", 103],
        ["返済後", 97 + 2 * a],
      ) +
      pair(
        "運用の損益",
        sign(a * 2) + "万円",
        "元手との差",
        sign(a * 2 - 3) + "万円",
      ),
  ],
  [
    33,
    "scale",
    "大きいほど安い。どこまで？",
    "年100万円の固定費をみんなで負担。一人増えるたび、全員の売買費用が一人あたり年100円増える仮のファンド。いちばん安い人数を探そう。",
    "この設定での底は100人。人数が増えると固定費の割り勘は楽になりますが、仮定した売買費用が重くなります。実際のファンドに共通の最適人数はありません。",
    "cost",
    ["参加人数", 10, 300, 30, "人", 10],
    (a) =>
      bars("円", ["一人分の固定費", 1e6 / a], ["一人分の売買費", a * 100]) +
      pair(
        "一人分の合計",
        fmt(1e6 / a + a * 100) + "円",
        "100人なら",
        "20,000円",
      ),
  ],
  [
    34,
    "bet",
    "9年勝って、10年目に逆転？",
    "相手は10年間ずっと100。あなたは毎年1％ずつ9年勝った。最終年の成績を動かして勝負の行方を見よう。",
    "9年かけて約109.37になっても、最後に9％下がれば100を割ります。何勝したかだけでなく、最後にいくら残ったかを見る賭けです。",
    "active",
    ["最後の一年", -40, 10, -5, "％"],
    (a) => {
      const t = 100 * 1.01 ** 9 * (1 + a / 100);
      return (
        path([...Array.from({ length: 10 }, (_, i) => 100 * 1.01 ** i), t], 9) +
        pair("最終残高", fmt(t), "相手は100", t > 100 ? "勝ち" : "負け")
      );
    },
  ],
  [
    36,
    "forced",
    "回復を待つ席は残っている？",
    "持ち物が100→75→50→80→105と動く。返済のため全てを現金にする日を選ぼう。売った後の値動きも緑で見比べられます。",
    "相場は最終的に105まで戻っても、途中で現金にした人の残高は戻りません。いつまで待てるかという条件を変えた実験です。返済そのものは残高から引いていません。",
    "cash",
    ["売る日", 1, 5, 3, "日目"],
    (a) => {
      const v = [100, 75, 50, 80, 105];
      return (
        path(v, a - 1) +
        pair("現金化した額", money(v[a - 1]), "持ち続けたら", "105万円")
      );
    },
  ],
  [
    38,
    "ticket",
    "1年後の100円に値札をつける",
    "満期に100円だけ受け取れる券。ほかでもらえる金利が上がったら、今日その券に払う値段をどう変えれば同じ利回りになる？",
    "今日の価格に1年分の金利を乗せて100円になるよう逆算します。受取額が決まった券は、同じ条件で比べる金利が高いほど今の値段が低くなります。",
    "bond",
    ["比較する年利", 0, 10, 2, "％", 0.5],
    (a) =>
      pair("今日の値札", fmt(100 / (1 + a / 100)) + "円", "満期", "100円") +
      bars("円", ["今日", 100 / (1 + a / 100)], ["1年後", 100]),
  ],
  [
    40,
    "drift",
    "何もしてないのに配分がずれた",
    "冬馬の机に株60万円と現金40万円。株だけが動いた後、元の6対4へ戻すにはどちらからいくら移す？",
    "株が倍なら合計160万円。6割は96万円なので、120万円から24万円を現金に移します。売買しないことと、配分を一定にすることは違います。",
    "allocation",
    ["株の値動き", -50, 100, 100, "％", 10],
    (a) => {
      const v = 60 + 0.6 * a,
        d = 0.24 * a;
      return (
        bars("万円", ["株", v], ["現金", 40]) +
        pair(
          "株の割合",
          fmt((100 * v) / (v + 40)) + "％",
          a > 0 ? "株から現金へ" : a < 0 ? "現金から株へ" : "移動なし",
          money(Math.abs(d)),
        )
      );
    },
  ],
  [
    41,
    "exchange",
    "ドルの黒字を円に両替",
    "1ドル100円のときに1万円を100ドルへ。1年後は105ドル。両替所のレートだけ変えて、円での黒字と赤字を入れ替えよう。",
    "105ドルあっても、1ドル90円なら9,450円。円換算の損益がゼロになるのは約95.24円です。手数料や為替ヘッジなしの例です。",
    "hedge",
    ["1ドルの値段", 80, 120, 90, "円"],
    (a) =>
      strip(["10,000円", "100ドル", "105ドル", fmt(105 * a) + "円"]) +
      pair("ドルの損益", "＋5ドル", "円の損益", sign(105 * a - 10000) + "円"),
  ],
  [
    42,
    "cards",
    "勝率90％の封筒",
    "9通には＋1万円、1通だけに−12万円。封筒を開ける順番は自由。10通を開け終えたら、勝ち数と合計を比べよう。",
    "勝ちは九つ、負けは一つ。それでも合計は−3万円です。途中の連勝だけを切り取ると、どんな成績表に見えたでしょう。",
    "behavior",
  ],
  [
    45,
    "due",
    "待てるのはあと何日？",
    "手元に8万円。毎日1万円ずつ必要で、入金は10日目の朝。交渉で何日分を入金後に回せば間に合う？",
    "入金前に来るのは9日分。1日分だけでも先に延ばせれば橋がかかります。総額ではなく最初の不足日に注目してみてください。",
    "cash",
    ["後に回す日数", 0, 5, 0, "日"],
    (a) =>
      strip(
        Array.from(
          { length: 9 },
          (_, i) =>
            i + 1 + "日 " + (i >= 9 - a ? "延期" : i < 8 ? "済" : "不足"),
        ),
      ) + pair("入金前に必要", money(9 - a), "不足", money(Math.max(0, 1 - a))),
  ],
  [
    50,
    "rewind",
    "あの夜に巻き戻す",
    "明日の支払いは30万円。手元は株100万円だけ。今日のうちにいくら現金にする？　決めてから二通りの明日を開こう。",
    "売った翌日に相場が上がれば、もっと持っておけばよかったと思うかもしれません。まずはどちらの明日でも朝の支払いに間に合ったかを比べましょう。即時換金の仮定です。",
    "cash",
  ],
  [
    55,
    "double",
    "給料日と相場が同時に崩れたら",
    "予定した収入20万円と、換金できる株20万円。今月の支払いは30万円。困った出来事を重ねたり外したりしてみよう。",
    "片方だけなら、ぎりぎりで間に合っても、二つ重なれば不足することがあります。給料と資産を別々に試しただけでは気づきにくい場面です。",
    "diversify",
  ],
  [
    58,
    "bankday",
    "祝日を一日増やす",
    "月曜に売却成立。翌営業日から3営業日後に入金。木曜の夕方の支払いに、今週だけの祝日を足してみよう。",
    "受け取りが木曜から金曜へずれるだけで、同じ金額が間に合わなくなります。ここでは週末も休み。実際の営業日や必要日数は商品ごとに異なります。",
    "settle",
  ],
  [
    63,
    "minutes",
    "夕食を一年分取り戻す",
    "食事のたびに相場を開く時間を、毎日少しだけ減らしてみる。1年で映画何本分になる？",
    "5分でも年に約30時間。短い確認が何度も重なると、まとまった時間になります。映画は1本2時間、夕食は年365回としました。",
    "behavior",
    ["毎晩取り戻す時間", 0, 30, 5, "分"],
    (a) =>
      pair(
        "年間",
        fmt((a * 365) / 60) + "時間",
        "映画に換算",
        Math.floor((a * 365) / 120) + "本分",
      ) +
      strip(
        Array.from(
          { length: Math.min(12, Math.floor((a * 365) / 120)) },
          (_, i) => "上映" + (i + 1),
        ),
      ),
  ],
  [
    3,
    "king",
    "王冠を次のコマへ",
    "今週の1位を選んで王冠を渡そう。その人を追いかけて、翌週の成績表をめくってみて。",
    "5人とも毎週同じ条件でくじを引いて順位を決めています。必ず誰かが首位になるし、たまたま連覇することもあります。王冠だけでは実力の差を見分けられません。",
    "selection",
  ],
  [
    67,
    "boss",
    "社長が部屋に入ってきた",
    "9人がそれぞれ年収400万円の部屋へ、最後の一人を招こう。平均が上がると、真ん中の人も豊かになる？",
    "一人だけ年収が4,000万円だと平均は760万円。でも9人の給料はそのまま。中央の二人の平均を取った中央値も400万円です。",
    "median",
  ],
  [
    69,
    "lottery",
    "平均300万円のくじを引く",
    "1,000通の封筒。どの箱も平均は300万円。箱を選び、1通ずつ引いてみよう。毎回封筒を戻します。",
    "安定箱は全員300万円。波のある箱は900人が200万円、100人が1,200万円。両方とも平均は300万円ですが、波のある箱では9割が平均を下回ります。実験用に作った分布です。",
    "paths",
  ],
  [
    73,
    "votes",
    "一人一票か、一円一票か",
    "慧は1万円を倍にし、怜は99万円をそのまま持った。二人の平均をどう数える？　慧の元手を増やして比べてみよう。",
    "元手が1対99でも、二人の収益率を足して2で割れば50％。お金全体が何％増えたかを見るときは、誰がいくら持っていたかで重みが変わります。",
    "weight",
    ["合計100万円のうち慧の元手", 1, 99, 1, "万円"],
    (a) =>
      bars("％", ["一人一票の平均", 50], ["お金全体の伸び", a]) +
      pair("慧の最後", money(a * 2), "怜の最後", money(100 - a)),
  ],
  [
    75,
    "hill",
    "同じ坂のどこに立つ？",
    "元手100万円。値動きのある資産の量を動かして、＋20％の日と−20％の日を並べよう。100万円を超す分は無利息で借りる。",
    "中身が同じでも、150万円持つと利益も損も30万円。負債は値下がりに合わせて減りません。ここでは金利や途中の返済条件は省略しています。",
    "allocation",
    ["値動きのある資産", 0, 200, 100, "万円", 10],
    (a) =>
      bars(
        "万円",
        ["上昇後の純資産", 100 + 0.2 * a],
        ["下落後の純資産", 100 - 0.2 * a],
      ) +
      pair(
        "現金",
        money(Math.max(0, 100 - a)),
        "借金",
        money(Math.max(0, a - 100)),
      ),
  ],
  [
    78,
    "newsflash",
    "速報より速く押せる？",
    "発表前は100円。速報が出た瞬間にボタンを押そう。あなたが見た値段と、実際に買えた値段を比べます。",
    "この再現では、取引画面の価格が変わった後にあなたへ通知が届く順番にしています。どんなに速くても更新前の100円では買えません。現実のニュースすべてが即座に織り込まれるという証明ではありません。",
    "market",
  ],
  [
    83,
    "fees",
    "ちいさな穴から30年",
    "元手100万円、費用前に毎年5％ずつ増える二つの箱。一方だけ毎年末に残高の一部を費用として引く。10年ごとの違いは？",
    "取り出した費用そのものに加え、そのお金が翌年から増える分にも差がつきます。ここでは年ごとの伸びを一定にして違いだけを取り出しました。",
    "cost",
    ["毎年の費用率", 0, 2, 1, "％", 0.1],
    (a) =>
      bars(
        "万円",
        ...[10, 20, 30].map((n) => [
          n + "年後の差",
          100 * (1.05 ** n - (1.05 * (1 - a / 100)) ** n),
        ]),
      ) +
      pair(
        "30年・費用なし",
        money(100 * 1.05 ** 30),
        "費用あり",
        money(100 * (1.05 * (1 - a / 100)) ** 30),
      ),
  ],
  [
    84,
    "streak",
    "連続で当てるほど扉が減る",
    "最初に1,024人。毎回ちょうど半数だけが当たる未来の扉を、順番に開いてみよう。全問当たる人は何人残る？",
    "毎回半分ずつなので、10回で一人。現実の独立した五分五分の予想なら、これは平均の人数であり、必ず一人残るわけではありません。",
    "behavior",
  ],
  [
    86,
    "tail",
    "最後の5枚をめくれ",
    "損失額を小さい順に並べた100枚。95枚目の損はどちらの山も10万円。その先に隠れた5枚を見比べよう。",
    "小さい順の95番目を境目とする例です。同じ境目でも、奥の5枚の平均は12万円と30万円。境目だけでは、超えた後にどこまで損が膨らむか分かりません。",
    "var",
  ],
  [
    89,
    "crash",
    "暴落カードは何年目？",
    "元手1,000万円。毎年＋5％、一度だけ−30％。毎年末に50万円を使います。30枚のうち一枚を押して、暴落の年を移そう。",
    "30枚の中身が同じでも、先に大きく下がったところで使うと、後で増やせるお金が減ります。引き出しを止めると、かけ算の順番だけが変わるので最終残高は同じになります。",
    "drawdown",
  ],
];

export const sideLabs = stages.map(([p, k, title, lead, , topic]) => [
  k,
  p,
  title,
  lead,
  topic,
]);
const shuffle = (n) => {
  const a = Array.from({ length: n }, (_, i) => i);
  for (let i = n - 1; i > 0; i--) {
    let j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
};
export function retirement(fall, spend) {
  const values = [1000];
  let short = 0;
  for (let i = 1; i <= 30; i++) {
    const after = values.at(-1) * (i === fall ? 0.7 : 1.05) - spend;
    if (after < 0 && !short) short = i;
    values.push(Math.max(0, after));
  }
  return { values, short };
}
function game(key) {
  let picks = [],
    amount = 0,
    step = 0,
    mode = 0,
    done = false,
    extra = "",
    deck = shuffle(10),
    week = shuffle(5),
    next = shuffle(5);
  const list = (items, fn = (v, i) => small(i, v)) =>
    '<div class="play-grid">' + items.map(fn).join("") + "</div>";
  const flip = (items) =>
    list(items, (v, i) =>
      picks.includes(i)
        ? "<span>" + v + "</span>"
        : small(i, "第" + (i + 1) + "枚"),
    );
  function toggle(i) {
    picks = picks.includes(i) ? picks.filter((x) => x !== i) : [...picks, i];
  }
  return function play(cmd) {
    const i = Number(cmd),
      clicked = Number.isInteger(i);
    switch (key) {
      case "crownweek": {
        if (clicked) {
          if (picks.length === 2) picks = [];
          toggle(i);
          picks.sort((a, b) => a - b);
        }
        const v = prices.slice(0, 5),
          [a, b] = picks;
        return (
          path(v, a) +
          list(["月", "火", "水", "木", "金"], (day, j) =>
            small(j, (picks.includes(j) ? "✓ " : "") + day + " " + v[j]),
          ) +
          (b === undefined
            ? "<p>選んだ日 " + picks.length + " / 2</p>"
            : pair(
                "選んだ期間",
                pct(100 * (v[b] / v[a] - 1)),
                "週全体",
                "−1％",
              ))
        );
      }
      case "king": {
        if (clicked && !done) {
          if (week[i] === 0) {
            done = true;
            extra = "";
            mode = i;
          } else extra = "一番大きな数字を探してみてください。";
        }
        if (cmd === "turn") {
          week = next;
          next = shuffle(5);
          done = false;
          extra = "";
        }
        return (
          list(week, (v, j) => {
            const name = "ABCDE"[j] + "さん " + (8 - v * 3) + "％";
            return done
              ? "<span>" +
                  (j === mode ? "♛ " : "") +
                  name +
                  " → 翌週" +
                  (next[j] + 1) +
                  "位</span>"
              : small(j, name);
          }) +
          (done
            ? pair(
                "王冠の持ち主",
                "ABCDE"[mode] + "さん",
                "翌週",
                next[mode] + 1 + "位",
              ) + small("turn", "もう一週めくる")
            : extra)
        );
      }
      case "screens": {
        if (clicked) toggle(i);
        const v = [
          [8, -2, -3, 1, -6],
          [4, 2, -1, -1, 2],
          [11, -8, -5, 0, 1],
          [5, 4, 1, 0, -7],
          [7, -6, -4, 1, -1],
        ];
        return (
          list(v, (row, j) =>
            small(
              j,
              "ABCDE"[j] +
                "さん ＋" +
                row[0] +
                "万円" +
                (picks.includes(j) ? "　週計" + sign(sum(row)) + "万円" : ""),
            ),
          ) +
          bars(
            "万円",
            ...v.map((r, j) => [
              "ABCDE"[j] + (picks.includes(j) ? "・一週間" : "・投稿"),
              picks.includes(j) ? sum(r) : r[0],
            ]),
          )
        );
      }
      case "rulebook": {
        if (clicked) {
          mode = i;
          done = true;
        }
        return (
          list([18, 9, 2], (v, j) =>
            small(
              j,
              (done && mode === j ? "✓ " : "") + "ABC"[j] + "案　＋" + v + "％",
            ),
          ) +
          (done
            ? bars(
                "％",
                ...[-13, 5, 12].map((n, j) => ["翌年の" + "ABC"[j] + "案", n]),
              )
            : "")
        );
      }
      case "dinner": {
        const talk = [
            "来月ね",
            "みんなで",
            "海の近くに",
            "一泊しない？",
            "聞いてる？",
          ],
          stock = [101, 100, 103, 98, 101];
        if (clicked && picks.length < 5) picks.push(i);
        return (
          strip(picks.map((x, j) => (x ? "株価 " + stock[j] : talk[j]))) +
          (picks.length < 5
            ? "<p>新着通知　" +
              (picks.length + 1) +
              " / 5</p>" +
              small(0, "食卓の話を聞く") +
              small(1, "通知を見る")
            : pair("聞けた言葉", 5 - sum(picks) + " / 5", "最後の株価", "101") +
              "<p>家族の話「" +
              talk.join("") +
              "」</p>")
        );
      }
      case "returning": {
        const v =
          deck[0] % 2 ? [100, 85, 75, 91, 106, 112] : [100, 85, 89, 77, 68, 72];
        if (cmd === "wait" && !done) step = Math.min(4, step + 1);
        if (cmd === "buy") done = true;
        return (
          path(done ? v : v.slice(0, step + 2), step + 1, 6) +
          (done
            ? pair(
                "買い戻した後の最終額",
                fmt((100 / v[step + 1]) * v[5]) + "円",
                "持ったまま",
                v[5] + "円",
              ) +
              "<p>" +
              (step + 1) +
              "日目に" +
              v[step + 1] +
              "円で買い戻しました。</p>"
            : "<p>" +
              (step + 1) +
              "日目　" +
              v[step + 1] +
              "円</p>" +
              small("buy", "買い戻す") +
              (step < 4
                ? small("wait", "明日まで待つ")
                : "<p>最終日です。今の値段で買い戻して比べましょう。</p>"))
        );
      }
      case "envelope": {
        if (clicked) {
          mode = i;
          done = true;
        }
        return (
          list(["2015年の年報", "2016年度の集計", "2016年の中間報告"]) +
          (done
            ? "<p>" +
              (mode === 1
                ? "未来の資料を取り除けました。"
                : "その資料はもう読めました。") +
              "　公表日を確認しましょう。</p>" +
              strip([
                "年報　2016年3月",
                "年度集計　2017年2月",
                "中間報告　2016年9月",
              ])
            : "")
        );
      }
      case "cards": {
        if (clicked && !picks.includes(i)) picks.push(i);
        const v = deck.map((x) => (x === 0 ? -12 : 1));
        return (
          flip(v.map((x) => sign(x) + "万円")) +
          pair(
            "勝ち数",
            picks.filter((j) => v[j] > 0).length + "回",
            "損益",
            sign(sum(picks.map((j) => v[j]))) + "万円",
          )
        );
      }
      case "rewind": {
        if (clicked) {
          done = true;
          amount = [0, 20, 30, 100][i];
        }
        return (
          list(["売らない", "20万円", "30万円", "全部売る"]) +
          (done
            ? "<p>現金" +
              amount +
              "万円。翌朝の支払いは" +
              (amount >= 30
                ? "間に合います。"
                : "あと" + (30 - amount) + "万円不足です。") +
              "</p>支払う直前の総額" +
              bars(
                "万円",
                ["株が＋20％", amount + (100 - amount) * 1.2],
                ["株が−20％", amount + (100 - amount) * 0.8],
              )
            : "")
        );
      }
      case "double": {
        if (clicked) toggle(i);
        const salary = picks.includes(0) ? 10 : 20,
          stock = picks.includes(1) ? 10 : 20;
        return (
          list(["収入が半分", "株が半値"], (s, j) =>
            small(j, (picks.includes(j) ? "✓ " : "＋ ") + s),
          ) +
          bars(
            "万円",
            ["給料", salary],
            ["株", stock],
            ["合計", salary + stock],
          ) +
          pair(
            "支払い",
            "30万円",
            "支払後の過不足",
            sign(salary + stock - 30) + "万円",
          )
        );
      }
      case "bankday": {
        if (clicked) toggle(i);
        const days = [
          "火",
          "水",
          "木",
          "金",
          "土",
          "日",
          "翌週の月",
          "翌週の火",
          "翌週の水",
        ];
        let open = 0,
          due = 0;
        const cards = days.map((d, j) => {
          const closed = picks.includes(j) || j === 4 || j === 5;
          if (!closed && ++open === 3) due = j;
          return (
            d +
            "曜 " +
            (closed
              ? "休"
              : open === 3
                ? "入金"
                : open < 3
                  ? open + "日目"
                  : "")
          );
        });
        return (
          list(days.slice(0, 4), (d, j) =>
            small(j, d + "曜を" + (picks.includes(j) ? "戻す" : "休みに")),
          ) +
          strip(cards.slice(0, due + 1)) +
          pair(
            "入金",
            days[due] + "曜",
            "木曜の支払い",
            due <= 2 ? "間に合う" : "間に合わない",
          )
        );
      }
      case "boss": {
        if (clicked) {
          amount = [400, 1000, 4000, 10000][i];
          done = true;
        }
        return (
          list([
            "同僚 400万円",
            "部長 1,000万円",
            "社長 4,000万円",
            "会長 1億円",
          ]) +
          strip([...Array(9).fill("400"), ...(done ? [fmt(amount)] : [])]) +
          bars(
            "万円",
            ["平均", done ? (3600 + amount) / 10 : 400],
            ["中央値", 400],
          )
        );
      }
      case "lottery": {
        if (clicked) {
          mode = i;
          picks = [];
        }
        if (cmd === "pull" || cmd === "hundred")
          for (let j = 0; j < (cmd === "pull" ? 1 : 100); j++)
            picks.push(mode ? (Math.random() < 0.9 ? 200 : 1200) : 300);
        return (
          list(["安定箱", "波のある箱"], (s, j) =>
            small(j, (mode === j ? "✓ " : "") + s),
          ) +
          "<p>予想は平均より上？ 下？　箱を変えると記録はリセットされます。</p>" +
          small("pull", "封筒を引く") +
          small("hundred", "100通まとめて引く") +
          (picks.length
            ? strip(picks.slice(-5).map((x) => money(x))) +
              pair(
                "直近の封筒",
                money(picks.at(-1)),
                "平均未満",
                picks.filter((v) => v < 300).length + " / " + picks.length,
              ) +
              bars(
                "通",
                ...[200, 300, 1200].map((n) => [
                  money(n),
                  picks.filter((v) => v === n).length,
                ]),
              )
            : "")
        );
      }
      case "newsflash": {
        if (cmd === "start") {
          amount = performance.now();
          done = false;
        }
        if (cmd === "trade" && amount && !done) {
          step = Math.round(performance.now() - amount);
          done = true;
        }
        return !amount
          ? small("start", "速報を受け取る")
          : '<p class="wire">速報　新製品の受注が予想を上回る</p>' +
              (done
                ? strip([
                    "100円",
                    "価格更新 108円",
                    "通知が届く",
                    "あなたの注文",
                  ]) + pair("反応時間", step + "ミリ秒", "買えた値段", "108円")
                : small("trade", "今すぐ買う"));
      }
      case "streak": {
        if (cmd === "open") step = Math.min(10, step + 1);
        return (
          '<div class="doors" aria-hidden="true">' +
          Array.from(
            { length: 1024 },
            (_, j) =>
              "<i" + (j < 1024 / 2 ** step ? ' class="on"' : "") + "></i>",
          ).join("") +
          "</div>" +
          pair(
            "開いた扉",
            step + " / 10",
            "残った人",
            fmt(1024 / 2 ** step) + "人",
          ) +
          (step < 10 ? small("open", "次の扉を開ける") : "")
        );
      }
      case "tail": {
        if (clicked && !picks.includes(i)) picks.push(i);
        const v = [10, 11, 12, 13, 14],
          z = [10, 11, 12, 13, 104];
        return (
          "<p>95番目　AもBも10万円の損</p>" +
          list(v, (_, j) =>
            picks.includes(j)
              ? "<span>A " + v[j] + " ／ B " + z[j] + "万円</span>"
              : small(j, 96 + j + "枚目"),
          ) +
          (picks.length === 5
            ? pair(
                "奥の5枚・A平均",
                money(sum(v) / 5),
                "B平均",
                money(sum(z) / 5),
              )
            : "")
        );
      }
      case "crash": {
        if (clicked) step = i;
        if (cmd === "spend") mode = 1 - mode;
        const { values, short } = retirement(step + 1, mode ? 0 : 50);
        return (
          '<div class="years">' +
          Array.from({ length: 30 }, (_, j) =>
            small(j, j === step ? "−30％" : j + 1 + "年"),
          ).join("") +
          "</div>" +
          small("spend", mode ? "年50万円ずつ使う" : "引き出しを止める") +
          path(values, step + 1) +
          pair(
            "暴落は" + (step + 1) + "年目",
            mode ? "引出なし" : "年50万円",
            short ? "全額使えない年" : "30年後",
            short ? short + "年目" : money(values.at(-1)),
          )
        );
      }
    }
  };
}
export function mountScene(el, key) {
  const [page, , title, lead, why, , dial, calculate] = stages.find(
    (s) => s[1] === key,
  );
  el.innerHTML =
    '<div class="kicker">実験室　／　P.' +
    page +
    "</div><h2>" +
    title +
    "</h2><p>" +
    lead +
    '</p><div class="sandbox"></div><div class="lab-result" aria-live="polite"></div>' +
    small("reset", "最初から試す") +
    note(why) +
    '<p class="fine">仕組みを試すために作った例です。記載がない限り税・手数料は省略しています。</p>';
  const target = el.querySelector(".lab-result"),
    controls = el.querySelector(".sandbox");
  let play = game(key);
  function draw(cmd) {
    if (cmd === "reset") {
      play = game(key);
      el.querySelector(".reveal").open = false;
    }
    if (dial) {
      const [name, min, max, value, unit, step = 1] = dial;
      if (!controls.childElementCount)
        controls.innerHTML =
          '<label class="range">' +
          name +
          '<output></output><input type="range" min="' +
          min +
          '" max="' +
          max +
          '" step="' +
          step +
          '" value="' +
          value +
          '"></label>' +
          small("less", "−" + step + unit) +
          small("more", "＋" + step + unit);
      const input = controls.querySelector("input");
      if (cmd === "reset") input.value = value;
      if (cmd === "less") input.stepDown();
      if (cmd === "more") input.stepUp();
      controls.querySelector("output").textContent = input.value + unit;
      input.setAttribute("aria-valuetext", input.value + unit);
      controls.querySelector('[data-play="less"]').disabled =
        +input.value <= min;
      controls.querySelector('[data-play="more"]').disabled =
        +input.value >= max;
      target.innerHTML = calculate(+input.value);
    } else {
      target.innerHTML = play(cmd);
      if (key === "crash")
        target.querySelectorAll(".years button").forEach((b, i) => {
          b.classList.toggle("hit", b.textContent === "−30％");
          b.setAttribute(
            "aria-label",
            i + 1 + "年目" + (b.classList.contains("hit") ? " 暴落" : ""),
          );
        });
      if (cmd != null && cmd !== "reset")
        (
          target.querySelector('[data-play="' + cmd + '"]') ||
          target.querySelector("button") ||
          el.querySelector('[data-play="reset"]')
        ).focus({ preventScroll: true });
    }
  }
  el.oninput = () => draw();
  el.onclick = (e) => {
    const btn = e.target.closest("[data-play]");
    if (btn) draw(btn.dataset.play);
  };
  draw();
}
