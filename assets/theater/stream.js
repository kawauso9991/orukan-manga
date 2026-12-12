// A single, self-hosted HLS rendition. Safari uses the native HLS player.
// Other browsers can append these same H.264/AAC fragments to MediaSource.
(() => {
  "use strict";
  const init = "media/init.mp4";
  const part = (i) => "media/s" + String(i).padStart(3, "0") + ".m4s";
  window.orukanStream = (video, data, onFailure, progress, whole = false) => {
    const events = new AbortController(),
      signal = events.signal;
    let pending = null,
      url = "",
      dead = false,
      object = null,
      started = false,
      mode = "native",
      source,
      buff,
      busy = false,
      ready = false;
    let requested = -1,
      request;
    const hook = (element, name, fn, options = {}) =>
      element.addEventListener(name, fn, { ...options, signal });
    const fail = (err) => {
      if (dead) return;
      const time = pending ?? video.currentTime;
      dead = true;
      events.abort();
      request?.abort();
      video.pause();
      onFailure(time, mode, err);
    };
    const canHls =
      video.canPlayType("application/vnd.apple.mpegurl") ||
      (/Apple/i.test(navigator.vendor) &&
        video.canPlayType("application/x-mpegURL"));
    const mse = window.MediaSource?.isTypeSupported(data.mime);
    const start = video.dataset.local;
    // Always defer video traffic until a deliberate click.
    if (start) mode = "file";
    else if (whole) mode = "blob";
    else if (canHls && (!mse || /Apple/i.test(navigator.vendor)))
      mode = "native";
    else if (mse) mode = "mse";
    else if (!canHls) mode = "unsupported";
    function use(src) {
      if (typeof src === "string") video.src = src;
      else {
        url = URL.createObjectURL(src);
        video.src = url;
      }
      video.preload = "auto";
    }
    function rangeContains(n) {
      const b = buff.buffered;
      for (let j = 0; j < b.length; j++)
        if (b.start(j) <= n + 0.025 && b.end(j) > n + 0.015) return true;
      return false;
    }
    const position = () => pending ?? video.currentTime;
    function indexAt(t) {
      let i = 0;
      while (i + 1 < data.parts.length && data.parts[i + 1] <= t) i++;
      return i;
    }
    function setTime() {
      if (pending !== null && video.readyState >= 1) {
        const t = pending;
        pending = null;
        if (Math.abs(video.currentTime - t) > 0.007) video.currentTime = t;
      }
    }
    function seek(t) {
      pending = Math.max(0, Math.min(t, data.duration - 0.1));
      if (!started) {
        started = true;
        open();
      }
      setTime();
      pump();
    }
    async function get(path, abort) {
      let last;
      for (let i = 0; i < 3; i++) {
        if (dead || abort.aborted) throw new Error("cancelled");
        const attempt = new AbortController(),
          stop = () => attempt.abort();
        abort.addEventListener("abort", stop, { once: true });
        const timer = setTimeout(stop, 16000);
        try {
          const r = await fetch(path, {
            signal: attempt.signal,
            cache: i ? "reload" : "default",
          });
          if (!r.ok) throw new Error("HTTP " + r.status);
          const bytes = await r.arrayBuffer();
          if (bytes.byteLength < 16) throw new Error("empty fragment");
          return bytes;
        } catch (e) {
          last = e;
        } finally {
          clearTimeout(timer);
          abort.removeEventListener("abort", stop);
        }
        if (i < 2 && !dead && !abort.aborted)
          await new Promise((resolve) => setTimeout(resolve, 290 * (i + 1)));
      }
      throw last;
    }
    function update(fn) {
      return new Promise((resolve, reject) => {
        const done = () => {
          buff.removeEventListener("updateend", done);
          buff.removeEventListener("error", bad);
          resolve();
        };
        const bad = () => {
          reject(new Error("append failed"));
          done();
        };
        buff.addEventListener("updateend", done);
        buff.addEventListener("error", bad);
        try {
          fn();
        } catch (e) {
          reject(e);
          done();
        }
      });
    }
    function next() {
      const t = position(),
        limit = Math.min(data.duration, t + (video.paused ? 1.5 : 18));
      const from = indexAt(Math.max(0, t - 0.07));
      for (let i = from; i < data.parts.length && data.parts[i] < limit; i++) {
        const a = data.parts[i],
          b = data.parts[i + 1] ?? data.duration;
        if (!rangeContains((a + b) / 2)) return i;
      }
      return -1;
    }
    async function pump() {
      if (mode !== "mse" || dead || !ready || buff.updating) return;
      if (busy) {
        if (
          request &&
          requested >= 0 &&
          Math.abs(requested - indexAt(position())) > 4
        )
          request.abort();
        return;
      }
      busy = true;
      try {
        while (!dead) {
          const i = next();
          if (i === -1) {
            // Do not signal end while seeking. Another click may still reopen
            // an ended MediaSource when the chosen section is not cached.
            if (
              source.readyState === "open" &&
              !video.seeking &&
              position() > data.duration - 6 &&
              rangeContains(data.duration - 0.25)
            )
              source.endOfStream();
            break;
          }
          requested = i;
          request = new AbortController();
          let bytes;
          try {
            bytes = await get(part(i), request.signal);
          } catch (e) {
            if (request.signal.aborted) continue;
            throw e;
          } finally {
            request = null;
            requested = -1;
          }
          if (dead) break;
          if (next() !== i) continue;
          const ranges = buff.buffered,
            t = position();
          if (ranges.length && source.readyState === "open") {
            // Bound the decoded buffer while retaining nearby replay.
            if (ranges.start(0) < t - 70)
              await update(() => buff.remove(0, data.parts[indexAt(t - 40)]));
            if (ranges.length && ranges.end(ranges.length - 1) > t + 88)
              await update(() =>
                buff.remove(data.parts[indexAt(t + 60)], data.duration + 1),
              );
          }
          if (dead) break;
          await update(() => buff.appendBuffer(bytes));
          setTime();
        }
      } catch (e) {
        fail(e);
      } finally {
        busy = false;
      }
    }
    async function realize() {
      try {
        buff = source.addSourceBuffer(data.mime);
        const bytes = await get(init, signal);
        if (dead) return;
        await update(() => buff.appendBuffer(bytes));
        if (dead) return;
        // The encoder has two frames of reorder delay and a leading AAC packet.
        source.duration = data.duration;
        buff.timestampOffset = -2 / 24;
        ready = true;
        setTime();
        pump();
      } catch (e) {
        fail(e);
      }
    }
    async function assemble() {
      // A compatibility path for browsers without native HLS / MSE.
      try {
        const files = [init, ...data.parts.map((_, i) => part(i))],
          pieces = [];
        for (let i = 0; i < files.length; i += 3) {
          progress(
            "読み込み中　" + Math.round((i * 100) / files.length) + "％",
          );
          pieces.push(
            ...(await Promise.all(
              files.slice(i, i + 3).map((path) => get(path, signal)),
            )),
          );
        }
        if (dead) return;
        object = new Blob(pieces, { type: "video/mp4" });
        use(object);
        progress("");
        if (wantsPlay)
          video.play().catch(() => progress("再生ボタンを押してください"));
      } catch (e) {
        fail(e);
      }
    }
    let wantsPlay = false;
    function open() {
      hook(video, "error", () => fail(video.error));
      hook(video, "loadedmetadata", () => {
        setTime();
        pump();
      });
      if (mode === "file") use(start);
      else if (mode === "native") use("media/film.m3u8");
      else if (mode === "mse") {
        source = new MediaSource();
        hook(source, "sourceopen", realize, { once: true });
        for (const event of [
          "timeupdate",
          "play",
          "seeking",
          "seeked",
          "waiting",
          "canplay",
        ])
          hook(video, event, pump);
        use(source);
      } else if (mode === "blob") assemble();
      else fail(new Error("unsupported"));
    }
    return {
      mode,
      go(t, play) {
        wantsPlay = play;
        if (!play) video.pause();
        seek(t);
        if (play && !dead && video.getAttribute("src"))
          video.play().catch((e) => {
            if (
              !dead &&
              e.name !== "AbortError" &&
              e.name !== "NotSupportedError"
            )
              progress("再生ボタンを押してください");
          });
      },
      dispose() {
        dead = true;
        events.abort();
        request?.abort();
        video.pause();
        video.removeAttribute("src");
        video.load();
        if (url) URL.revokeObjectURL(url);
        object = null;
      },
    };
  };
})();
