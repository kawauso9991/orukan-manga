(() => {
  "use strict";
  const data = window.orukanScenes;
  if (!data || !window.orukanStream) return;
  const $ = (id) => document.getElementById(id),
    video = $("film"),
    root = document.body.dataset.root;
  const prefix = "orukan-theater:opening:v1:";
  function stored(key) {
    try {
      return JSON.parse(localStorage.getItem(prefix + key) || "null");
    } catch {
      return null;
    }
  }
  const valid = (t) => Number.isFinite(t) && t >= 0 && t < data.duration;
  const position = stored("position");
  const readMarks = () => {
    const v = stored("marks");
    return Array.isArray(v)
      ? [...new Set(v.filter(valid))].sort((a, b) => a - b)
      : [];
  };
  let resume =
    valid(position?.time) && position.time >= 4 && position.time < data.credits
      ? position.time
      : 0;
  let hold = position?.hold === true && resume === data.puzzle;
  let marks = readMarks(),
    captions = stored("captions") === true;
  const label = (t) =>
    Math.floor(t / 60) + ":" + String(Math.floor(t % 60)).padStart(2, "0");
  const pageAt = (t) =>
    data.pages.reduce((n, [s], i) => (s <= t + 0.002 ? i + 1 : n), 1);
  const sceneStart = (p) => data.pages[p - 1][0] + (p === 1 ? 0 : 0.13);
  const number = (p) => "P." + String(p).padStart(2, "0");
  const puzzleLink = () => location.hash === "#p=7&pause=1";
  const hashPage = () => {
    if (puzzleLink()) return 7;
    const m = /^#p=([1-9]\d*)$/.exec(location.hash);
    return m && +m[1] <= data.pages.length ? Number(m[1]) : 0;
  };
  let selected = hashPage() ? sceneStart(hashPage()) : resume,
    cur = 0,
    active = false,
    broken = false,
    engine = null,
    failedAt = 0,
    lastSave = -1;
  if (hashPage()) hold = puzzleLink();
  if (hold) selected = data.puzzle;
  let shelfTimer,
    noticeTimer,
    loadTimer,
    disabled = false,
    lastFocus = null,
    backToPlay = false;
  // A time update never overwrites a bookmark made in another tab.
  function remember(key, value, explicit = false) {
    try {
      localStorage.setItem(prefix + key, JSON.stringify(value));
      disabled = false;
    } catch {
      disabled = true;
    }
    if (disabled && explicit)
      notice(
        "このブラウザーでは保存できません。今のページを開いている間は使えます。",
      );
  }
  function savePosition() {
    remember("position", { time: hold ? data.puzzle : resume, hold });
  }
  function notice(msg) {
    clearTimeout(noticeTimer);
    $("notice").textContent = msg;
    $("notice").hidden = false;
    noticeTimer = setTimeout(() => ($("notice").hidden = true), 4500);
  }
  function progress(str) {
    clearTimeout(loadTimer);
    $("progress").textContent = str;
    $("progress").hidden = !str || broken || !active;
  }
  function waiting() {
    clearTimeout(loadTimer);
    loadTimer = setTimeout(() => {
      if (!broken && video.readyState < 3 && engine?.mode !== "blob")
        progress("読み込み中…");
    }, 620);
  }
  function saveTime() {
    if (
      !active ||
      broken ||
      video.readyState < 1 ||
      video.seeking ||
      !valid(video.currentTime)
    )
      return;
    resume = video.currentTime < data.credits ? video.currentTime : 0;
    savePosition();
  }
  function focusMovie() {
    const box = $("stage").getBoundingClientRect();
    const bottom = hold
      ? $("challenge").getBoundingClientRect().bottom
      : box.bottom;
    if (box.top < 0 || bottom > innerHeight - 4)
      $("stage").scrollIntoView({ block: "start" });
    if (video.controls) video.focus({ preventScroll: true });
  }
  function labelNow(t, force = false) {
    const p = pageAt(t);
    if (p !== cur || force) {
      cur = p;
      $("address").hidden = true;
      const scene = data.pages[p - 1][1];
      $("page").textContent = number(p);
      $("scene-title").textContent = scene;
      const list = $("scene-list");
      for (let i = 0; i < list.children.length; i++) {
        const btn = list.children[i].firstElementChild;
        if (i === p - 1) {
          btn.setAttribute("aria-current", "true");
          const r = btn.getBoundingClientRect(),
            z = list.getBoundingClientRect();
          if (
            list.scrollHeight > list.clientHeight + 2 &&
            !shelfTimer &&
            (r.top < z.top || r.bottom > z.bottom)
          )
            list.scrollTop += r.top - z.top - 0.3 * z.height;
        } else btn.removeAttribute("aria-current");
      }
    }
    const here = near(t) !== undefined;
    $("mark").setAttribute("aria-pressed", String(here));
    $("mark").title = here ? "このしおりを外す" : "ここにしおりを挟む";
  }
  const clock = () =>
    active && !broken && video.readyState >= 1
      ? Math.min(video.currentTime, data.duration - 0.05)
      : selected;
  function failure(t, mode, error) {
    failedAt = valid(t) ? t : clock();
    selected = failedAt;
    broken = true;
    progress("");
    $("challenge").hidden = true;
    const portable = mode === "blob" && video.src.startsWith("blob:");
    $("recovery").hidden = false;
    $("whole").hidden = ["file", "blob"].includes(mode);
    $("save-video").hidden = !portable;
    if (portable) $("save-video").href = video.src;
    $("other-reader").hidden = !(
      portable ||
      mode === "file" ||
      mode === "unsupported"
    );
    $("other-reader").href = root + "read.html#p=" + pageAt(failedAt);
    $("failure").textContent = portable
      ? "このブラウザーでは動画を再生できません。保存して動画プレーヤーで開けます。"
      : mode === "file"
        ? "動画を読み込めません。映像ファイルが同じフォルダーにあるかご確認ください。"
        : mode === "unsupported"
          ? "このブラウザーでは分割再生が使えません。"
          : mode === "blob"
            ? "映像を開けません。接続とブラウザーの動画対応をご確認ください。"
            : "動画を読み込めません。通信を確認して、同じ位置から再試行できます。";
    $("retry").hidden = mode === "unsupported" || portable;
    if (portable) $("save-video").focus({ preventScroll: true });
    else if (mode !== "unsupported") $("retry").focus({ preventScroll: true });
    else $("whole").focus({ preventScroll: true });
  }
  function open(t = 0, play = true, whole = false) {
    if (!valid(t)) t = 0;
    hold = !play;
    if (hold) {
      t = data.puzzle;
      savePosition();
    }
    const puzzle = hold;
    video.inert = false;
    video.controls = !puzzle;
    $("curtain").hidden = true;
    $("ending").hidden = true;
    $("recovery").hidden = true;
    $("challenge").hidden = !puzzle;
    if (broken) {
      engine?.dispose();
      engine = null;
      $("save-video").removeAttribute("href");
    }
    active = true;
    broken = false;
    selected = t;
    progress("");
    labelNow(t, true);
    if (!engine)
      engine = window.orukanStream(video, data, failure, progress, whole);
    engine.go(t, play);
    if (!broken) {
      waiting();
      focusMovie();
    }
    if (puzzle && !broken) $("reveal").focus({ preventScroll: true });
  }
  function sceneButtons() {
    const list = $("scene-list");
    data.pages.forEach(([start, title], i) => {
      const li = document.createElement("li"),
        button = document.createElement("button");
      const part = i === 1 ? "序章" : i === 2 ? "第1章" : number(i + 1);
      const thumb = document.createElement("span");
      thumb.className = "thumb";
      thumb.setAttribute("aria-hidden", "true");
      thumb.style.setProperty(
        "--position",
        (i * 100) / (data.pages.length - 1) + "%",
      );
      const copy = document.createElement("span");
      copy.className = "scene-copy";
      const tag = document.createElement("span");
      tag.className = "time";
      const time = document.createElement("time");
      time.textContent = label(Math.round(start));
      tag.append(time, part);
      copy.append(tag, title);
      button.append(thumb, copy);
      button.addEventListener("click", () => {
        clearTimeout(shelfTimer);
        shelfTimer = null;
        open(sceneStart(i + 1));
      });
      li.append(button);
      list.append(li);
    });
    for (const evt of ["wheel", "touchstart"])
      list.addEventListener(
        evt,
        () => {
          clearTimeout(shelfTimer);
          shelfTimer = setTimeout(() => (shelfTimer = null), 5500);
        },
        { passive: true },
      );
  }
  function poster() {
    $("curtain").hidden = false;
    video.controls = false;
    video.inert = true;
    const from = hashPage();
    if (selected > 0.01) {
      $("eyebrow").textContent = hold
        ? "紙をかぶせた場面から"
        : from
          ? number(from) + " から再生"
          : "続きから再生　" + label(selected);
      $("play-title").textContent = data.pages[pageAt(selected) - 1][1];
      $("play-action").textContent = hold ? "一時停止して考える" : "再生する";
      $("beginning").hidden = false;
    }
  }
  // Native text tracks also work when the video is in fullscreen.
  let track;
  function setCC() {
    $("cc").setAttribute("aria-pressed", String(captions));
    if (track) track.mode = captions ? "showing" : "disabled";
  }
  function installCaptions() {
    try {
      const Cue = window.VTTCue || window.TextTrackCue;
      track = video.addTextTrack("captions", "日本語", "ja");
      track.mode = "hidden";
      for (const [start, end, , , line] of data.lines)
        track.addCue(new Cue(start, end, line));
      for (const [start, end, line] of [
        [117.89, 119.35, "〔紙を滑らせる音〕"],
        [161.55, 164.04, "〔食器の音〕"],
        [245.36, 247.92, "〔母から着信〕"],
      ])
        track.addCue(new Cue(start, end, line));
      setCC();
      video.textTracks.addEventListener("change", () => {
        if (active && track.mode !== "hidden") {
          captions = track.mode === "showing";
          $("cc").setAttribute("aria-pressed", String(captions));
          remember("captions", captions);
        }
      });
    } catch {
      $("cc").hidden = true;
    }
  }
  function near(t) {
    return marks.find((m) => Math.abs(t - m) < 1.4);
  }
  function drawMarks() {
    $("marks").hidden = !marks.length;
    $("marked").replaceChildren();
    for (const t of marks) {
      const pair = document.createElement("span"),
        jump = document.createElement("button"),
        drop = document.createElement("button"),
        stamp = document.createElement("time");
      const target = number(pageAt(t)) + " " + label(t);
      stamp.textContent = label(t);
      jump.append(number(pageAt(t)), stamp);
      jump.title = data.pages[pageAt(t) - 1][1];
      jump.setAttribute("aria-label", target + " のしおりから再生");
      jump.onclick = () => open(t);
      drop.textContent = "×";
      drop.setAttribute("aria-label", target + " のしおりを外す");
      drop.onclick = () => {
        toggleMark(t);
        $("mark").focus({ preventScroll: true });
      };
      pair.append(jump, drop);
      $("marked").append(pair);
    }
  }
  function toggleMark(t) {
    if (!disabled) marks = readMarks();
    const old = near(t);
    if (old !== undefined) marks = marks.filter((x) => x !== old);
    else {
      marks.push(t);
      marks.sort((a, b) => a - b);
    }
    drawMarks();
    labelNow(clock());
    remember("marks", marks, true);
  }
  function dialog(id) {
    const box = $(id);
    lastFocus = document.activeElement;
    backToPlay = active && !video.paused && !video.ended;
    video.pause();
    box.showModal();
    box.querySelector(".scroll").scrollTop = 0;
  }
  for (const box of document.querySelectorAll("dialog")) {
    for (const btn of box.querySelectorAll("[data-close]"))
      btn.onclick = () => box.close();
    box.addEventListener("click", (e) => {
      const b = box.getBoundingClientRect();
      if (
        e.target === box &&
        (e.clientX < b.left ||
          e.clientX > b.right ||
          e.clientY < b.top ||
          e.clientY > b.bottom)
      )
        box.close();
    });
    box.addEventListener("close", () => {
      if (lastFocus) lastFocus.focus({ preventScroll: true });
      if (backToPlay && !broken) video.play().catch(() => {});
      lastFocus = null;
      backToPlay = false;
    });
  }
  function norm(s) {
    return s
      .normalize("NFKC")
      .toLowerCase()
      .replace(/[\s、「」。！？…・,.!?]/g, "");
  }
  function listLines() {
    const list = $("lines");
    list.replaceChildren();
    const terms = $("word").value.trim().split(/\s+/).map(norm);
    for (const [start, end, p, name, text] of data.lines) {
      const hay = norm(name + " " + text + " " + data.pages[p - 1][1]);
      if (!terms.every((q) => hay.includes(q))) continue;
      const li = document.createElement("li"),
        btn = document.createElement("button"),
        tag = document.createElement("span");
      tag.className = "line-tag";
      tag.textContent =
        label(start) + "　" + number(p) + (p === 2 ? "" : "　" + name);
      btn.append(tag, text);
      li.append(btn);
      list.append(li);
      btn.onclick = () => {
        backToPlay = false;
        lastFocus = null;
        $("script").close();
        open(Math.max(data.pages[p - 1][0] + 0.1, start - 0.25));
      };
    }
    const count = list.childElementCount;
    $("found").textContent = count + "件";
    if (!count) {
      const li = document.createElement("li");
      li.className = "empty";
      li.textContent =
        "該当するセリフがありません。短い言葉で探してみてください。";
      list.append(li);
    }
    list.scrollTop = 0;
  }
  $("play").onclick = () => open(selected, !hold);
  $("beginning").onclick = $("again").onclick = () => open(0);
  $("repeat").onclick = () => open(sceneStart(cur));
  $("retry").onclick = () => open(failedAt, !hold);
  $("whole").onclick = () => open(failedAt, !hold, true);
  $("cc").onclick = () => {
    captions = !captions;
    setCC();
    remember("captions", captions, true);
  };
  $("mark").onclick = () => toggleMark(clock());
  $("copy-link").onclick = async () => {
    // Public scene number only. No local file paths, marks or typed searches.
    const link =
      "https://kawauso9991.github.io/orukan-manga/assets/theater/#p=" +
      cur +
      (hold && cur === 7 ? "&pause=1" : "");
    const input = $("address");
    try {
      await navigator.clipboard.writeText(link);
      input.hidden = true;
      notice(number(cur) + " のリンクをコピーしました。");
    } catch {
      input.value = link;
      input.hidden = false;
      input.focus();
      input.select();
      notice("選択中のリンクをコピーしてください。");
    }
  };
  $("find").onclick = () => {
    listLines();
    dialog("script");
    $("word").focus();
  };
  $("word").oninput = listLines;
  $("print").onclick = () => {
    const p = cur;
    $("art-name").textContent = "原画　" + number(p);
    $("plate").src =
      root + "pages/normal/p" + String(p).padStart(3, "0") + ".webp";
    $("plate").alt =
      "オルカンに勝てん！ " + p + "ページ　" + data.pages[p - 1][1];
    $("reader").href = root + "read.html#p=" + p;
    dialog("art");
  };
  $("puzzle").onclick = () => open(data.puzzle, false);
  $("reveal").onclick = () => open(data.puzzle);
  video.addEventListener("play", () => {
    $("ending").hidden = true;
    $("challenge").hidden = true;
    video.controls = true;
  });
  video.addEventListener("timeupdate", () => {
    if (!active || video.seeking || broken || video.readyState < 1) return;
    labelNow(video.currentTime);
    const s = Math.floor(video.currentTime);
    if (s !== lastSave) {
      lastSave = s;
      saveTime();
    }
  });
  video.addEventListener("seeked", () => {
    progress("");
    labelNow(video.currentTime);
    saveTime();
  });
  video.addEventListener("pause", saveTime);
  video.addEventListener("waiting", waiting);
  for (const event of ["loadeddata", "playing", "canplay"])
    video.addEventListener(event, () => progress(""));
  video.addEventListener("ended", () => {
    resume = 0;
    hold = false;
    savePosition();
    video.controls = false;
    $("ending").hidden = false;
    progress("");
    $("again").focus({ preventScroll: true });
  });
  window.addEventListener("storage", (e) => {
    if (e.key === prefix + "marks" || e.key === null) {
      marks = readMarks();
      drawMarks();
      labelNow(clock());
    }
    if (e.key === prefix + "captions" || e.key === null) {
      captions = stored("captions") === true;
      setCC();
    }
  });
  window.addEventListener("pagehide", () => {
    if (!video.paused) saveTime();
  });
  window.addEventListener("hashchange", () => {
    const p = hashPage();
    if (p) open(sceneStart(p), !puzzleLink());
  });
  document.addEventListener("visibilitychange", () => {
    if (document.hidden && !video.paused) saveTime();
  });
  sceneButtons();
  installCaptions();
  poster();
  drawMarks();
  labelNow(selected, true);
})();
