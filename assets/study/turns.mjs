import { gutters } from "./cuts.mjs";
import { visiblePages, stepPage, createWheelIntent, keyDirection } from "../presentation.mjs?v=quality-2";
import { swipeDirection } from "../reader-responsive.mjs";

export function sections(p) {
  const edges = [0, ...gutters[p-1], 1];
  return edges.slice(1).map((bottom,i) => ({top:edges[i], bottom, size:bottom-edges[i]}));
}
export function rowAt(p, ratio) {
  const rows = sections(p);
  const at = rows.findIndex(r => ratio < r.bottom);
  return at < 0 ? rows.length - 1 : at;
}
export function spreadPages(p, mode, last = gutters.length) {
  return visiblePages(p, mode, last);
}
export function advance(p, step, mode, path, last = gutters.length) {
  // A thematic route is an explicit sequence of individual pages.
  if (path) return path[path.indexOf(p)+step];
  const n = stepPage(p, step, mode, last);
  return n === p ? undefined : n;
}
export function pageBox({width, height, vw, mode, count, section, ratio=1698/1200}) {
  const part = mode === "rows" ? section.size : 1;
  const gap = count === 2 ? 6 : 0;
  const fit = height / (ratio * part);
  const ideal = mode === "read" ? Math.max(fit, Math.min(900, Math.max(680, vw * .55))) : fit;
  const w = Math.max(1, Math.min((width - gap) / count, ideal));
  return {width:w, height:w*ratio, cut:w*ratio*part, gap};
}
export { keyDirection };

export function bindTurns({stage, state, next, turn, step, narrow, locked}) {
  const wheel = createWheelIntent({threshold:52,quiet:185});
  stage.addEventListener("wheel", e => {
    if (narrow() || locked() || e.ctrlKey || e.altKey || e.metaKey || e.shiftKey ||
      Math.abs(e.deltaX) >= Math.abs(e.deltaY)) return;
    const d = Math.sign(e.deltaY);
    const scroll = state().mode === "read" &&
      (d > 0 ? stage.scrollTop + stage.clientHeight < stage.scrollHeight - 2 : stage.scrollTop > 1);
    const change = wheel.consume({deltaY:e.deltaY, deltaMode:e.deltaMode, time:e.timeStamp,
      pageHeight:stage.clientHeight, eligible:!scroll});
    if (scroll) return;
    e.preventDefault();
    if (change) step(change);
  }, {passive:false});

  // Listen above speech buttons too. Never capture a tap, a vertical drag or a pinch.
  const hint = document.getElementById("turn-guide");
  const ids = new Set();
  let start, until = 0;
  const suppress = () => { until = performance.now()+550; };
  const stop = () => { start = null; hint.hidden = true; };
  const can = () => !locked() && !(window.visualViewport?.scale > 1.01);
  const reset = () => { ids.clear(); stop(); };
  const observe = {capture:true, passive:true};
  document.addEventListener("pointerdown", e => {
    if (e.button !== 0) return;
    ids.add(e.pointerId);
    if (ids.size > 1 || e.isPrimary === false) { suppress(); stop(); return; }
    until = 0;
    if (!can() || !stage.contains(e.target) || e.target.closest("#image-error")) return;
    const {p,mode,row} = state();
    start = {x:e.clientX, y:e.clientY, id:e.pointerId, p, mode, row};
  },observe);
  function delta(e) {
    if (!start || start.id !== e.pointerId) return 0;
    const dx = e.clientX - start.x, dy = e.clientY - start.y;
    const {p,mode,row} = state();
    if (Math.max(Math.abs(dx),Math.abs(dy)) > 12) start.moved = true;
    if (!can() || p !== start.p || mode !== start.mode || row !== start.row ||
        (Math.abs(dy)>12 && Math.abs(dy)>Math.abs(dx))) start.cancelled = true;
    return start.cancelled ? 0 : swipeDirection({dx,dy});
  }
  document.addEventListener("pointermove", e => {
    if (!start || e.pointerId !== start.id) return;
    const d = delta(e);
    if (start.moved) suppress();
    hint.hidden = !d;
    if (!d) return;
    const n = next(d);
    hint.textContent = n ? (d>0 ? "次へ　" : "前へ　")+"P."+n : (d>0 ? "ここまで" : "最初のページ");
    hint.dataset.side = d > 0 ? "left" : "right";
  },observe);
  stage.addEventListener("touchmove", e => {
    if (start?.moved && !start.cancelled && e.touches.length === 1 && e.cancelable) {
      const t=e.touches[0];
      if (Math.abs(t.clientX-start.x)>1.5*Math.abs(t.clientY-start.y)) e.preventDefault();
    }
  },{passive:false});
  document.addEventListener("pointerup", e => {
    ids.delete(e.pointerId);
    if (!start || start.id !== e.pointerId) return;
    const d=delta(e);
    if (start.moved || start.cancelled) { suppress(); if (e.cancelable) e.preventDefault(); }
    stop();
    if (d && next(d)) turn(d);
  },{capture:true,passive:false});
  document.addEventListener("pointercancel", e => {
    ids.delete(e.pointerId);
    if (start) { suppress(); stop(); }
  },observe);
  stage.addEventListener("click", e => {
    if (e.detail && performance.now() < until) {
      e.preventDefault();
      e.stopImmediatePropagation();
    }
  },true);
  window.addEventListener("blur",reset);
  window.addEventListener("pagehide",reset);
  document.addEventListener("visibilitychange",reset);
}
