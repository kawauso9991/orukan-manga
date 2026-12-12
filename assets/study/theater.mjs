import { script, speakerLabel } from "./voices.mjs";
import { pages } from "./pages.mjs";
import { narration } from "./narration.mjs";
import { clamp } from "./model.mjs";

// The coordinates are percentages of the artwork. Repeated cues hold a shot.
const opening = {
  2: [
    [50.5, 4.9, 46.4, 27.9],
    [3.1, 4.9, 46.5, 27.9],
    [3.1, 33.6, 93.8, 32.3],
    [3.1, 66.6, 93.8, 28.7],
    [3.1, 66.6, 93.8, 28.7],
  ],
  3: [
    [50.3, 5, 46.7, 29.3],
    [3, 5, 94, 29.3],
    [3, 35, 94, 29],
    [3, 64.5, 94, 31],
  ],
  4: [
    [3, 2, 94, 40],
    [3, 42.5, 46, 28],
    [3, 71, 94, 26],
    [3, 71, 94, 26],
  ],
  5: [
    [3, 2, 94, 35],
    [3, 38, 94, 31],
    [50.5, 70, 46.5, 27],
    [3, 70, 46, 27],
  ],
  6: [
    [3, 2, 94, 31],
    [62.5, 2, 34.5, 31],
    [3, 2, 59.5, 31],
    [3, 34, 94, 33],
    [3, 68, 94, 29],
  ],
  7: [
    [3, 1.6, 94, 25],
    [3, 27, 94, 26.6],
    [3, 60.5, 94, 35.2],
    [3, 61, 94, 34],
  ],
};
// Strip boundaries follow the white gutters in the v19 page files.
// For each page the digits select one strip for each line of audio.
const bands = {
  8: [[2, 38.5, 64.2, 94], "01122"],
  9: [[2, 97], "0"],
  10: [[1.1, 18.9, 38.1, 57.9, 74.7, 94.3], "00112233344"],
  11: [[2, 31.3, 61.2, 87.9], "0012"],
  12: [[4.4, 33.5, 60.6, 94.5], "01"],
  13: [[4.4, 39.9, 65.1, 94.6], "0112"],
  14: [[4.4, 49.5, 80.2, 93], "01112"],
  15: [[4.2, 24.2, 46.5, 76, 91], "00112223"],
  16: [[4.3, 31.3, 65.8, 92.7], "011122"],
  17: [[3.7, 73.1, 92.6], "0011"],
  18: [[4.3, 22.4, 47.7, 66.5, 93.6], "0011122333"],
  19: [[4.3, 37.9, 61.4, 83.7, 93.5], "000111223"],
  20: [[4.6, 43.9, 66.9, 92.8], "0012"],
  21: [[4.3, 55.1, 92.7], "0111"],
  22: [[4.3, 29.6, 60.2, 92.7], "0012"],
  23: [[2.2, 42.3, 70.5, 96.4], "012"],
  24: [[4.3, 31.3, 53.7, 92.7], "011122"],
  25: [[4.3, 24.2, 47.5, 68.6, 92.1], "00223333"],
  26: [[3.8, 25.3, 47.6, 73.5, 92.2], "001123"],
  27: [[3.8, 21.8, 44.2, 92.5], "001112"],
  28: [[3.8, 21.2, 42.4, 62.9, 92.8], "001122333"],
  29: [[4.4, 35.4, 60.7, 94.5], "001122"],
  32: [[1.6, 48.8, 76.1, 92.8], "012"],
  33: [[0.4, 37.9, 68.9, 94.2], "01122"],
  34: [[1.1, 65.5, 94.5], "01"],
  35: [[1.4, 67.9, 97.3], "01"],
  36: [[1.9, 29.7, 63.9, 97.3], "012"],
  37: [[1.9, 42.3, 70.6, 95.3], "0012"],
  38: [[0.5, 29.4, 58.8, 95.7], "000111122"],
  39: [[1.9, 34.7, 55.7, 97.1], "000122"],
  40: [[1.9, 56.9, 96.6], "00001111"],
  41: [[0.4, 34.4, 62.6, 95.6], "000111122"],
  42: [[4.4, 37.7, 69.7, 97.3], "0112"],
  43: [[1.4, 33.9, 66.5, 95.9], "02"],
  44: [[1.9, 39.6, 76.3, 97.4], "012"],
  46: [[1.5, 30.9, 60.7, 97.3], "1"],
  47: [[1.9, 34.9, 67.9, 97.4], "00112"],
  48: [[1.9, 36.4, 65.1, 97.5], "12"],
  49: [[1.9, 42.4, 70.8, 95.8], "00111"],
  50: [[2, 19.3, 36.5, 53.6, 71, 97.3], "0011223344"],
  51: [[1.9, 33.1, 64.3, 97.3], "001122"],
  52: [[1.9, 27.1, 52.4, 97.3], "001122"],
  53: [[4.4, 45.9, 94.2], "000111"],
  54: [[1.9, 25.3, 48.8, 72.3, 95.8], "0011223"],
  55: [[1.9, 17.6, 33.4, 58.7, 73.9, 89.7], "001223344"],
  56: [[1.9, 24.1, 58.3, 89], "0012"],
  57: [[1.9, 14.6, 38.1, 64, 91.1], "0011233"],
  58: [[0.4, 45.3, 96], "00111"],
  59: [[1.9, 17.5, 39.9, 59.2, 75.1, 97.4], "0234"],
  60: [[4.4, 35.2, 57.7, 94.1], "012"],
  61: [[1.9, 37.9, 67.2, 97.4], "001122"],
  62: [[1.9, 46.7, 72.8, 97.4], "0012"],
  63: [[1.9, 46.9, 97.5], "001"],
  64: [[1.9, 57.4, 95.7], "0011"],
  65: [[1.9, 31.2, 58.1, 97.3], "012"],
  66: [[4.6, 35.5, 62.3, 89.8], "012"],
  67: [[4.6, 19.6, 44.5, 91.3], "012"],
  68: [[4.6, 32.6, 60.6, 91.3], "012"],
  69: [[4.6, 39.1, 71.5, 90.1], "012"],
  70: [[6.1, 29.7, 42.5, 89.6], "012"],
  71: [[6.1, 22.3, 47.7, 89.6], "012"],
  72: [[6.1, 34.2, 61.3, 93.3], "012"],
  73: [[6.1, 32.9, 59.5, 89.4], "012"],
  74: [[6.1, 43.3, 64.2, 88.9], "012"],
  75: [[6.1, 28.9, 63.8, 93.6], "012"],
  76: [[6.1, 20, 65.2, 91.4], "012"],
  77: [[6.1, 19.7, 60.5, 95.8], "012"],
  78: [[6.1, 31.7, 65.6, 95.8], "012"],
  79: [[6.1, 39.9, 59.8, 88.1], "012"],
  80: [[6.1, 24.2, 66.7, 95.8], "012"],
  81: [[6.1, 27, 72.7, 88.8], "012"],
  82: [[6.1, 24.6, 55.6, 95.8], "012"],
  83: [[6.1, 25.7, 62.3, 88.2], "012"],
  84: [[6.1, 28.5, 53.9, 95.8], "012"],
  85: [[6.1, 32, 60.3, 89.3], "012"],
  86: [[6.1, 30.6, 57.5, 95.8], "012"],
  87: [[6.1, 35.6, 62, 89.4], "012"],
  88: [[6.1, 29.7, 67.9, 92.7], "012"],
  89: [[6.1, 29, 54.6, 87.8], "012"],
  90: [[6.1, 34.9, 63.6, 95.8], "012"],
  91: [[6.1, 34.9, 65.1, 95.8], "012"],
  92: [[6.1, 65.5, 93.2], "011"],
  106: [[4, 29, 46, 64], "012"],
};
// Where the speaker changes across a gutter, follow the panel from right to left.
// Optional third and fourth entries include adjacent context for short captions.
const R = [50, 47],
  L = [3, 47];
const focus = {
  8: { 1: R, 2: L },
  10: {
    2: [64.2, 32.8],
    3: [3, 61.2],
    6: [64.2, 32.8],
    7: [3, 61.2],
    8: [3, 61.2],
  },
  11: { 3: R },
  12: { 1: [3, 59.7] },
  13: { 1: R, 2: L },
  14: { 1: R, 2: L, 3: L, 4: [3, 94, 49.5, 93] },
  15: { 4: [42.6, 54.4] },
  16: { 1: R, 2: L, 3: L },
  17: { 0: [3, 94, 3.7, 23], 1: [3, 94, 23, 73.1], 2: R, 3: L },
  18: {
    2: [63.6, 33.4],
    3: [3, 60.6],
    4: [3, 60.6],
    5: [59.1, 37.9],
    6: [3, 56.1],
  },
  19: {
    0: [68.2, 28.8],
    1: [3, 65.2],
    2: [3, 65.2],
    3: [45.4, 51.6],
    4: [45.4, 51.6],
    5: [3, 42.4],
    8: [3, 94, 61.4, 93.5],
  },
  20: { 3: L },
  21: { 1: R, 2: L, 3: L },
  22: { 0: R, 1: L },
  23: { 1: L },
  24: { 1: R, 2: R, 3: L, 4: [3, 94, 53.7, 80.7] },
  25: { 1: [3, 94, 4.3, 47.5], 2: R, 3: L, 4: R, 5: R, 6: L, 7: L },
  26: { 2: R, 3: L },
  27: { 2: R, 3: [3, 47, 21.8, 32.9], 4: [3, 47, 32.9, 44.2] },
  28: { 4: R, 5: L, 6: [60.3, 36.7], 7: [60.3, 36.7], 8: [3, 57.3] },
  29: { 2: R, 3: L },
  33: { 1: R, 2: L },
  34: { 1: L },
  36: { 0: [3, 94, 1.9, 63.9], 1: [3, 94, 1.9, 29.7] },
  37: { 2: L },
  38: { 0: R, 1: R, 2: L, 7: L, 8: L },
  39: { 0: R, 1: L, 2: L },
  40: { 0: [3, 94, 1.9, 35.8], 1: [3, 94, 1.9, 35.8], 4: R, 5: R, 6: L, 7: L },
  41: { 0: R, 1: L, 2: L, 3: R, 4: R, 5: L, 6: L },
  43: { 0: R },
  44: { 0: R },
  46: { 0: [3, 94, 1.5, 60.7] },
  47: { 0: R, 1: L },
  48: { 0: [3, 94, 1.9, 65.1] },
  49: { 4: [3, 94, 42.4, 95.8] },
  53: { 3: R, 4: L, 5: L },
  57: { 0: [3, 94, 1.9, 38.1], 1: [3, 94, 1.9, 38.1] },
  58: { 0: R, 1: L, 2: R, 3: L, 4: L },
  59: { 1: [3, 94, 17.5, 59.2] },
  84: { 1: [3, 94, 28.5, 82.2] },
  60: { 2: L },
  64: { 2: R, 3: L },
  69: { 1: [3, 94, 4.6, 56.5] },
  70: { 1: [3, 94, 6.1, 42.5] },
  75: { 1: [3, 94, 6.1, 51.8] },
  76: { 0: [3, 94, 6.1, 48.1] },
  77: { 0: [3, 94, 6.1, 60.5] },
};
export function shot(p, i) {
  if (opening[p]) return opening[p][i];
  if (bands[p]) {
    const [ys, map] = bands[p],
      n = +map[i],
      [left = 3, width = 94, start = ys[n], end = ys[n + 1]] =
        focus[p]?.[i] || [];
    return [left, start, width, end - start];
  }
  return [0, 0, 100, 100];
}
export function lines(p) {
  return script[p] || narration[p];
}
const voiceMap = {
  慧: ["Ichiro", 1.14],
  悠: ["Ichiro", 1.02],
  冬馬: ["Ichiro", 0.89],
  部下: ["Ichiro", 1.08],
  顧客: ["Ichiro", 0.92],
  同僚: ["Ichiro", 1.08],
  怜: ["Sayaka", 0.96],
  怜の母: ["Haruka", 0.91],
  美奈: ["Ayumi", 1.02],
  葵: ["Haruka", 1.13],
  家族: ["Ayumi", 1.1],
  家族の子ども: ["Ayumi", 1.2],
  職員: ["Haruka", 1.02],
};
export function spoken(t) {
  for (const [a, b] of Object.entries({
    "S&P500": "エスアンドピーごひゃく",
    "FANG＋": "ファングプラス",
    ACWI: "エーシーダブリューアイ",
    VaR: "バリューアットリスク",
    CAPM: "キャップエム",
    ALM: "エーエルエム",
    FX: "エフエックス",
    ETF: "イーティーエフ",
    高瀬慧: "たかせけい",
    慧: "けい",
    氷室怜: "ひむろれい",
    小野美奈: "おのみな",
    桐谷冬馬: "きりたにとうま",
    藤井悠: "ふじいゆう",
    怜: "れい",
    悠: "ゆう",
    葵: "あおい",
    美奈: "みな",
    冬馬: "とうま",
    AI: "エーアイ",
    金が守: "きんが守",
    金を重ね: "きんを重ね",
    "〇・": "ゼロてん",
    "二十一・五": "にじゅういってんご",
    "一・五": "いってんご",
    "九十四・二": "きゅうじゅうよんてんに",
    "百六・八九三": "ひゃくろくてんはちきゅうさん",
    "六・八九三": "ろくてんはちきゅうさん",
    二〇二〇年: "にせんにじゅうねん",
    約定: "やくじょう",
    受渡日: "うけわたしび",
    手元資金: "てもとしきん",
    投信: "とうしん",
    "株100％に金100％": "株ひゃくパーセントに、きんひゃくパーセント",
    "えっ、金も": "えっ、きんも",
    金は下落: "きんは下落",
    金に替える: "きんに替える",
    "σ²": "シグマの二乗",
    exp: "イーの指数",
    "×": "かける",
    "÷": "わる",
    "→": "から",
    "−": "ひく",
    "＝": "イコール",
  }))
    t = t.replaceAll(a, b);
  return t
    .replace(
      /(ください|ません|ます|でした|です|ました|ですね|ましたね|ですよね)(?=[一-龯ァ-ン])/gu,
      "$1。",
    )
    .replace(/^(ええ|はい|うん|でも|ただし)(?=[一-龯ァ-ンぁ-ゖ])/u, "$1、")
    .replaceAll("氷室さん", "ひむろさん")
    .replaceAll("株と金", "株ときん")
    .replaceAll("金イーティーエフ", "きんイーティーエフ");
}
const resumeKey = "orukan-cinema-v1";
export function readPosition(raw) {
  try {
    const item = JSON.parse(raw);
    if (
      item?.v === 1 &&
      Number.isInteger(item.p) &&
      item.p >= 1 &&
      item.p <= 107 &&
      Number.isInteger(item.i) &&
      item.i >= 0 &&
      item.i < lines(item.p).length
    )
      return { p: item.p, i: item.i };
  } catch {}
  return null;
}
export function installTheater(dialog, { book, onPage, icon }) {
  const $ = (id) => dialog.querySelector("#" + id);
  const synth = window.speechSynthesis;
  let p = 1,
    i = 0,
    timer,
    generation = 0,
    playing = false,
    speaking = false,
    ctx,
    tones = [],
    ended = false;
  const local = () =>
    synth
      ?.getVoices()
      .filter((v) => v.localService && /^ja(-|_|$)/i.test(v.lang)) || [];
  const skin = $("cinema"),
    frame = $("shot"),
    art = $("shot-art"),
    play = $("play");
  const resume = $("resume-cue");
  function offerResume() {
    resume.hidden = true;
    try {
      const saved = readPosition(localStorage.getItem(resumeKey));
      if (!saved || (p === saved.p && i === saved.i)) return;
      resume.textContent = "続き P." + saved.p;
      resume.title = "前回の続きから　" + (saved.i + 1) + "つ目のセリフ";
      resume.hidden = false;
      resume.onclick = () => {
        p = saved.p;
        i = saved.i;
        ended = false;
        resume.hidden = true;
        render();
        play.focus();
      };
    } catch {}
  }
  function remember() {
    resume.hidden = true;
    try {
      localStorage.setItem(resumeKey, JSON.stringify({ v: 1, p, i }));
    } catch {}
  }
  function sync() {
    play.innerHTML =
      icon(playing ? "pause" : "play") +
      (playing ? "一時停止" : ended ? "最初から" : "再生");
    skin.classList.toggle("still", !playing);
    $("cc-mode").textContent =
      p < 65 ? "物語・音声用に一部再構成" : "理論・資料の要点ガイド";
    $("voice-status").textContent = !$("voice").checked
      ? "字幕のみ"
      : local().length
        ? "端末の日本語音声 " + local().length + "種"
        : "日本語の端末音声が使えないため字幕で進みます";
  }
  function clear() {
    ++generation;
    clearTimeout(timer);
    if (speaking) {
      speaking = false;
      synth?.cancel();
    }
    for (let osc of tones)
      try {
        osc.stop();
      } catch {}
    tones = [];
  }
  function pause() {
    playing = false;
    clear();
    for (const anim of frame.getAnimations()) anim.pause();
    sync();
  }
  function ding(freq, dur, delay, vol) {
    if (!ctx) return;
    const o = ctx.createOscillator(),
      g = ctx.createGain(),
      t = ctx.currentTime + delay;
    o.frequency.value = freq;
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(vol, t + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g).connect(ctx.destination);
    o.start(t);
    o.stop(t + dur + 0.01);
    tones.push(o);
  }
  function fx() {
    if (!$("sound").checked) return;
    if (p === 2 && i === 0)
      for (let d of [0, 0.14, 0.28, 0.42, 0.56]) {
        ding(760, 0.12, d, 0.035);
        ding(970, 0.13, d, 0.025);
      }
    if (p === 2 && i === 3) for (let d of [0, 1, 2]) ding(1050, 0.045, d, 0.06);
    if ([3, 12, 20, 29, 42, 53, 60, 65].includes(p) && !i) {
      ding(392, 0.65, 0, 0.04);
      ding(587, 0.74, 0.2, 0.035);
    }
  }
  function layout() {
    const [x, y, w, h] = $("framing").checked ? shot(p, i) : [0, 0, 100, 100];
    const ratio =
      (w * book.pages[p - 1].width) / (h * book.pages[p - 1].height);
    const ww = Math.min(
      $("screen").clientWidth,
      $("screen").clientHeight * ratio,
    );
    frame.style.width = ww + "px";
    frame.style.height = ww / ratio + "px";
    Object.assign(art.style, {
      width: 10000 / w + "%",
      left: (-x * 100) / w + "%",
      top: (-y * 100) / h + "%",
      height: 10000 / h + "%",
    });
  }
  const observer = new ResizeObserver(() => {
    if (dialog.open) layout();
  });
  observer.observe($("screen"));
  function setMedia() {
    const rows = lines(p),
      [speaker, t] = rows[i];
    $("cin-page").textContent = "P." + p + "　" + pages[p - 1].title;
    $("speaker").textContent = speakerLabel(p, speaker);
    $("subtitles").classList.toggle("unlabelled", !$("speaker").textContent);
    $("caption").textContent = t;
    $("caption").scrollTop = 0;
    $("subtitles").scrollTop = 0;
    $("cin-progress").value = p;
    $("cin-progress").setAttribute("aria-valuetext", p + "ページ");
    $("back-line").disabled = p === 1 && !i;
    $("next-line").disabled = p === 107 && i === rows.length - 1;
    $("cc-index").textContent = i + 1 + " / " + rows.length;
    const path = book.pages[p - 1].src;
    if (art.getAttribute("src") !== path) {
      art.src = path;
      $("screen").style.setProperty(
        "--scene",
        "url(" + JSON.stringify(art.src) + ")",
      );
      art.alt = p + "ページ";
    }
    // The host can change pages while closed, even if this artwork is cached.
    onPage(p);
    layout();
    sync();
    frame.getAnimations().forEach((a) => a.cancel());
    if (
      playing &&
      $("framing").checked &&
      !matchMedia("(prefers-reduced-motion: reduce)").matches
    )
      frame.animate(
        [
          { opacity: 0.78, transform: "scale(.97)" },
          { opacity: 1, offset: 0.15 },
          { opacity: 1, transform: "scale(1)" },
        ],
        { duration: Math.max(2000, t.length * 155), easing: "ease-out" },
      );
  }
  async function render() {
    if (!dialog.open) return;
    clear();
    const token = generation;
    setMedia();
    if (!playing) return;
    if (!$("audio-only").checked)
      try {
        await art.decode();
      } catch {
        if (token !== generation) return;
        pause();
        $("voice-status").textContent =
          "画像を読み込めません。再生で再試行できます。";
        art.removeAttribute("src");
        return;
      }
    if (token !== generation || !playing || !dialog.open) return;
    remember();
    const [speaker, t] = lines(p)[i],
      rate = +$("rate").value;
    const wait = (ms) => {
      clearTimeout(timer);
      timer = setTimeout(() => {
        if (token === generation && dialog.open) step(1, true);
      }, ms);
    };
    fx();
    const start = () => {
      if (token !== generation || !dialog.open) return;
      const silent = () => wait(Math.max(2300, t.length * 180) / rate + 600);
      const voices = local();
      if (
        !$("voice").checked ||
        !voices.length ||
        !window.SpeechSynthesisUtterance
      ) {
        silent();
        return;
      }
      const [name, pitch] = voiceMap[speaker] || ["Ayumi", 0.98];
      const u = new SpeechSynthesisUtterance(spoken(t));
      u.lang = "ja-JP";
      u.rate = rate;
      u.pitch = pitch;
      u.voice = voices.find((v) => v.name.includes(name)) || voices[0];
      speaking = true;
      u.onend = () => {
        if (token === generation) {
          speaking = false;
          wait((p === 2 ? 1050 : 480) / rate);
        }
      };
      u.onerror = () => {
        if (token === generation) {
          speaking = false;
          $("voice-status").textContent =
            "音声を再生できません。字幕で進みます";
          silent();
        }
      };
      wait(9000 + (t.length * 500) / rate);
      try {
        synth.speak(u);
      } catch {
        u.onerror();
      }
    };
    if (p === 2 && !i && $("sound").checked) timer = setTimeout(start, 760);
    else start();
  }
  function step(delta, auto = false) {
    if (!auto) ended = false;
    i += delta;
    if (i < 0) {
      if (p > 1) {
        --p;
        i = lines(p).length - 1;
      } else i = 0;
    }
    if (i >= lines(p).length) {
      if (p === 107 || (auto && !$("continuous").checked)) {
        i--;
        ended = p === 107;
        if (ended)
          try {
            const last = readPosition(localStorage.getItem(resumeKey));
            if (last?.p === p && last.i === i)
              localStorage.removeItem(resumeKey);
          } catch {}
        pause();
        return;
      }
      p++;
      i = 0;
    }
    render();
  }
  function toggle() {
    if (playing) {
      pause();
      return;
    }
    if (ended) {
      p = 1;
      i = 0;
      ended = false;
    }
    if (window.AudioContext)
      try {
        ctx ??= new AudioContext();
        ctx.resume().catch(() => {});
      } catch {}
    playing = true;
    render();
  }
  play.onclick = toggle;
  $("back-line").onclick = () => step(-1);
  $("next-line").onclick = () => step(1);
  $("cin-progress").oninput = (e) => {
    p = +e.target.value;
    i = 0;
    ended = false;
    render();
  };
  $("exit-cinema").onclick = () => {
    pause();
    dialog.close();
  };
  dialog.addEventListener("cancel", pause);
  for (const id of ["voice", "rate", "sound", "framing", "audio-only"])
    $(id).onchange = () => {
      skin.classList.toggle("listening", $("audio-only").checked);
      render();
    };
  dialog.addEventListener("close", () => {
    // The event can arrive after the next navigation or even a new session.
    if (dialog.open) return;
    if (playing) pause();
    ctx?.close().catch(() => {});
    ctx = null;
  });
  document.addEventListener("visibilitychange", () => {
    if (document.hidden && playing && !$("audio-only").checked) pause();
  });
  window.addEventListener("pagehide", pause);
  synth?.addEventListener?.("voiceschanged", sync);
  dialog.onkeydown = (e) => {
    if (e.target.matches("input,select,button")) return;
    if (e.key === " ") {
      e.preventDefault();
      toggle();
    }
  };
  return (n, audio = false, index = 0) => {
    p = clamp(n, 1, 107);
    i = clamp(index, 0, lines(p).length - 1);
    ended = false;
    playing = false;
    $("audio-only").checked = audio;
    skin.classList.toggle("listening", audio);
    dialog.showModal();
    offerResume();
    render();
    play.focus();
  };
}
