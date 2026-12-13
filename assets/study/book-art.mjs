import { WIDTH as W, HEIGHT as H, SCALE } from "./press.mjs";
import { choice, prompts, money, reserve, balances } from "./records.mjs";
import { reflection, comparison, crowd } from "./reflections.mjs";
import { points, blue } from "./trace.mjs";
import { label, stamp } from "./file-pages.mjs";

const bg = "#fffdf7",
  ink = "#152d3d",
  green = "#00665c",
  tan = "#bd8432",
  rust = "#9d3923",
  muted = "#4e6167",
  line = "#d5d6c8",
  gold = "#f7c675";
const serif =
  '"Yu Mincho",YuMincho,"Hiragino Mincho ProN","Noto Serif CJK JP",serif';
const body = '"Yu Gothic UI","Hiragino Sans",Meiryo,sans-serif';
const l = 42,
  r = W - 42,
  w = r - l;
const number = (n) => String(n).padStart(2, "0");
const questions = {
  ...Object.fromEntries(Object.entries(prompts).map(([k,q])=>[k,[q.cue,"最初と違う答えを選ぶなら、どんなとき？"]])),
  phone: ["お客様に最初に何を聞く？", "もう一つ、質問できるとしたら？"],
  line: ["青い線の続きをどう描いた？", "先を知らなくても、同じ線を描ける？"],
  night: [
    "慧の成績表に一行足すとしたら？",
    "自分なら、どんな一週間を過ごしたい？",
  ],
  evidence: [
    "2016年の机に取り寄せる資料は？",
    "その資料が初めて公表されたのはいつ？",
  ],
  deadline: [
    "来月の支払いを知った今、最初に何を聞く？",
    "序章に戻ると、誰の言葉が気になる？",
  ],
  reserve: ["100万円を現金と株にどう分ける？", "もし入金が間に合っていたら？"],
  table: ["慧と一緒に何を決める？", "今夜、ゆっくり話したいことは？"],
  crowd: ["20年後、平均を下回るのは何人？", "平均と中央値を、どう使い分ける？"],
  order: ["年末にいくらずつ引き出す？", "引き出さずに比べると、どうなる？"],
};
const units =
  typeof Intl?.Segmenter === "function" ? new Intl.Segmenter("ja") : null;
export function pageChoice(kind) {
  const {
    strip: [a, b],
    page,
  } = prompts[kind];
  return { a, b, page };
}
function frame() {
  const canvas = document.createElement("canvas");
  canvas.width = W * SCALE;
  canvas.height = H * SCALE;
  const c = canvas.getContext("2d", { alpha: false });
  c.scale(SCALE, SCALE);
  c.textBaseline = "middle";
  c.lineJoin = "round";
  c.lineCap = "round";
  const box = (x, y, width, height, color) => {
    c.fillStyle = color;
    c.fillRect(x, y, width, height);
  };
  const pen = (p, color, stroke = 1) => {
    c.beginPath();
    c.strokeStyle = color;
    c.lineWidth = stroke;
    p.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
    c.stroke();
  };
  const rule = (y, color = line, x = l, len = w) =>
    pen(
      [
        [x, y],
        [x + len, y],
      ],
      color,
      0.8,
    );
  const font = (size, weight = 500, face = body) =>
    (c.font = weight + " " + size + "px " + face);
  function text(
    s,
    x,
    y,
    size,
    color = ink,
    weight = 500,
    align = "left",
    face = body,
    max = W,
  ) {
    font(size, weight, face);
    c.fillStyle = color;
    c.textAlign = align;
    c.fillText(s, x, y, max);
  }
  const wrap = (s, size, max, weight = 500, face = body) => {
    font(size, weight, face);
    const rows = [];
    let x = "";
    const graphemes = units
      ? [...units.segment(s)].map((u) => u.segment)
      : Array.from(s);
    // Avoid breaking years, decimals and their counters (e.g. 1,000人).
    const tokens = [];
    for (const ch of graphemes) {
      if (
        /^[0-9,]+(?:\.[0-9]*)?万?$/.test(tokens.at(-1)) &&
        /^[0-9.,万人円％年]$/.test(ch) &&
        tokens.at(-1).length < 12
      )
        tokens[tokens.length - 1] += ch;
      else tokens.push(ch);
    }
    for (const ch of tokens) {
      if (x && c.measureText(x + ch).width > max) {
        let carry = "";
        if (/[「（【『]$/u.test(x)) {
          carry = x.slice(-1);
          x = x.slice(0, -1);
        }
        if (/[、。！？」』】）、％]/u.test(ch)) {
          x += ch;
          continue;
        }
        rows.push(x.trimEnd());
        x = carry;
      }
      x += ch;
    }
    if (x) rows.push(x.trimEnd());
    return rows;
  };
  const art = (img, k, y, height, margin = l) => {
    const { a, b } = pageChoice(k);
    const sw = img.naturalWidth - 72,
      sh = img.naturalHeight * (b - a);
    const width = Math.min(W - 2 * margin, (height * sw) / sh);
    const h = (width * sh) / sw,
      x = (W - width) / 2;
    c.drawImage(img, 36, img.naturalHeight * a, sw, sh, x, y, width, h);
    c.lineWidth = 0.8;
    c.strokeStyle = "#12191e";
    c.strokeRect(x, y, width, h);
    return y + h;
  };
  const links = [];
  const link = (page, box) => links.push({ page, box });
  async function finish() {
    try {
      const picture = await new Promise((yes, no) =>
        canvas.toBlob((b) => (b ? yes(b) : no(Error())), "image/jpeg", 0.942),
      );
      return { picture, links };
    } finally {
      canvas.width = canvas.height = 1;
    }
  }
  return { c, box, pen, rule, text, wrap, art, link, finish };
}

export function cover(records, image, title, edition) {
  const { c, box, pen, rule, text, art, link, finish } = frame();
  const feature = records.find((r) => r.kind === "line") || records[0];
  box(0, 0, W, H, ink);
  box(0, 0, 13, H, "#101e28");
  box(18, 0, 1, H, "#617075");
  box(29, 0, 4, H, "#e3b265");
  text("オルカンに勝てん！", 56, 50, 20, gold, 700, "left", serif);
  text("読 書 記 録", r, 50, 15, gold, 700, "right");
  rule(76, "#8e8b73", 56, r - 56);
  text(title, 54, 136, 47, bg, 800, "left", serif, w - 17);
  text("最初に、何を考えたか。", 57, 191, 21, "#fff4d6", 600, "left", serif);
  const n = records.length;
  text(edition + "　／　" + n + "場面", r, 191, 15, "#fed482", 600, "right");
  const end = art(image, feature.kind, 229, 230, 55);
  const shift = Math.min(48, (459 - end) / 2);
  const entry = records.find((r) => r.kind === "line");
  if (entry) {
    const pos = ([x, y]) => [
      56 + ((x - 40) * (r - 56)) / 1120,
      end + 9 + 0.8 * (y - 16),
    ];
    pen(blue.map(pos), "#97b9db", 1.8);
    pen(points(entry.value).map(pos), gold, 2.6);
    text(
      "青　漫画の線　　　金　私が描いた線",
      r,
      end + 117,
      14,
      "#faf3de",
      500,
      "right",
    );
  } else {
    const q = prompts[feature.kind];
    text("記録より　／　" + label(q.page), 54, end + 37 + shift, 15, gold, 650);
    text(
      choice(feature),
      54,
      end + 75 + shift,
      23,
      bg,
      750,
      "left",
      serif,
      w - 20,
    );
  }
  const top = n>10 ? 563 : 584;
  rule(top - 20, "#a09e87", 56, r - 56);
  text("収 録 し た 場 面", 56, top + 7, 15, gold, 600);
  text("ページ番号から漫画へ", r, top + 7, 13, "#c4d3d5", 500, "right");
  const split = Math.ceil(n / 2);
  for (let i = 0; i < n; i++) {
    const q = prompts[records[i].kind],
      x = i < split ? 56 : 323,
      y = top + 41 + (i % split) * (n>10?24:36);
    text(label(q.page), x, y, 16, gold, 700);
    text(q.title, x + 52, y, 17, bg, 550, "left", body, 198);
    link(q.page, [x, y - 15, 248, n>10?23:32]);
  }
  rule(H - 59, "#a09e87", 56, r - 56);
  text("漫画　kawauso", 56, H - 32, 15, bg, 650);
  text("学びながら読む　／　個人用", r, H - 32, 14, "#e2ded0", 500, "right");
  return finish();
}

function mini(f, r, img, y) {
  const { box, text, pen, c } = f;
  const v = r.value;
  if (r.kind === "line") {
    const height = (w * 111) / 1124;
    c.drawImage(img, 38, 912, 1124, 111, l, y, w, height);
    pen(
      points(v).map(([x, py]) => [
        l + ((x - 38) * w) / 1124,
        y + ((py - 17) * w) / 1124,
      ]),
      green,
      2.7,
    );
    text(
      "緑　自分が描いた線　　青　漫画の線　　赤　慧の線",
      l,
      y + height + 17,
      14,
      green,
      650,
    );
  } else if (r.kind === "reserve") {
    const z = reserve(v);
    for (const [i, total] of [z.low, z.high].entries()) {
      const yy = y + 19 + i * 35;
      text(i ? "株が40％上昇" : "株が40％下落", l, yy, 16, ink, 650);
      const start = l + 130,
        bw = w - 225;
      box(start, yy - 9, bw, 18, "#e9e6dd");
      box(start, yy - 9, (bw * v) / 140, 18, tan);
      box(
        start + (bw * v) / 140,
        yy - 9,
        (bw * (total - v)) / 140,
        18,
        "#3c7098",
      );
      text(money(total), W - l, yy, 17, ink, 700, "right");
    }
    text(
      "支払い前の合計　黄は現金、青は株。修理代30万円と仮定。",
      l,
      y + 80,
      14,
      muted,
    );
  } else if (r.kind === "crowd") {
    const { below } = crowd();
    const d = 3.45;
    for (let i = 0; i < 1000; i++)
      box(
        l + (i % 50) * d,
        y + (19 - Math.floor(i / 50)) * d,
        2.45,
        2.45,
        i < below ? green : "#b9c9c6",
      );
    text(
      "緑の点は平均未満の" + below + "人。",
      l + 196,
      y + 17,
      17,
      green,
      700,
    );
    text("元手100万円、20年、年率のドリフト5％、", l + 196, y + 42, 14, muted);
    text(
      "ボラティリティ20％の幾何ブラウン運動の例。",
      l + 196,
      y + 62,
      14,
      muted,
    );
  } else if (r.kind === "order") {
    const [a, b] = balances(v);
    for (const [i, path] of [a, b].entries()) {
      const yy = y + 17 + i * 34;
      box(l, yy - 14, w, 30, i ? "#f3eddf" : "#e2efea");
      text(i ? "−40％ → ＋50％" : "＋50％ → −40％", l + 12, yy, 16, ink, 650);
      text(
        "100万円　→　" + money(path[1]) + "　→　" + money(path[2]),
        l + w - 12,
        yy,
        17,
        green,
        700,
        "right",
      );
    }
    text(
      "年末に" + money(v) + "ずつ引き出した後の残高。税・費用は省略。",
      l,
      y + 84,
      14,
      muted,
    );
  }
}

export function sheet(record, records, img, index, total, includeNotes) {
  const f = frame();
  const { box, rule, text, wrap, art, link, finish } = f;
  const k = record.kind,
    { title, page } = prompts[k];
  const [headline, reply] = reflection(record, records);
  const before = comparison(record, records);
  const notes = includeNotes ? record.text.replace(/\s+/gu, " ").trim() : "";
  const miniHeight = { line: 87, reserve: 94, crowd: 78, order: 99 }[k] || 0;
  box(0, 0, W, H, bg);
  box(0, 0, 9, H, green);
  text("オルカンに勝てん！　／　私の検証記録", l, 31, 14, muted, 650);
  text("漫画 " + label(page) + " へ ↗", r, 31, 16, green, 700, "right");
  link(page, [r - 150, 10, 150, 43]);
  rule(53);
  text(title, l, 89, 31, ink, 800, "left", serif, 330);
  text(stamp(record.at), r, 91, 14, muted, 500, "right", body, 188);

  const noteLines = notes ? wrap(notes, 18, w - 22, 550, serif) : [];
  const answer = choice(record);
  const answerLines = wrap(answer, 22, w - 55, 750);
  const paragraph = wrap(reply, 20, w - 10, 500);
  const stripe = 47 + 29 * answerLines.length + (before ? 35 : 0);
  const memoHeight = notes ? 50 + 26 * noteLines.length : 0;
  const reserved =
    206 + stripe + miniHeight + 30 * paragraph.length + memoHeight;
  const pictureHeight = Math.min(254, H - reserved - 65);
  if (pictureHeight < 50) {
    // Extreme font metrics (for example very wide emoji) must not clip text.
    throw Error(
      "メモが用紙に収まりません。メモを外してもう一度お試しください。",
    );
  }
  let y = art(img, k, 118, pictureHeight) + 19;
  if (before) {
    text(
      before.label + "　" + before.value,
      l,
      y + 10,
      16,
      muted,
      600,
      "left",
      body,
      w,
    );
    y += 35;
  }
  box(l, y, w, 42 + answerLines.length * 29, "#e6f1ea");
  box(l, y, 4, 42 + answerLines.length * 29, green);
  text(questions[k][0], l + 16, y + 18, 16, green, 700, "left", body, w - 30);
  y += 48;
  for (const part of answerLines) {
    text(part, l + 16, y, 22, ink, 750);
    y += 29;
  }
  y += 14;
  if (miniHeight) {
    mini(f, record, img, y);
    y += miniHeight + 8;
  }
  text(headline, l, y + 16, 24, rust, 750, "left", serif, w);
  y += 56;
  for (const part of paragraph) {
    text(part, l, y, 20);
    y += 30;
  }
  if (notes) {
    text("ひと言メモ", l, y + 9, 14, green, 700);
    y += 39;
    for (const part of noteLines) {
      text(part, l, y, 18, ink, 550, "left", serif, w);
      rule(y + 13, "#cdd4cb");
      y += 26;
    }
  }
  if (y > H - 38) throw Error("メモを外してもう一度お試しください。");
  if (y < H - 121) {
    rule(H - 125, "#d0b483");
    text("再読", l, H - 100, 15, rust, 700);
    text(
      questions[k][1],
      l + 53,
      H - 100,
      17,
      muted,
      550,
      "left",
      serif,
      w - 53,
    );
  }
  rule(H - 52);
  text("学びながら読む　／　試算は学習用の例です。", l, H - 28, 13, muted);
  text(
    number(index) + "   /   " + number(total),
    r,
    H - 28,
    16,
    green,
    700,
    "right",
  );
  return finish();
}
