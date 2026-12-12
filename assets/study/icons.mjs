const paths = {
  left: "M15 5l-7 7 7 7",
  right: "M9 5l7 7-7 7",
  menu: "M4 6h16M4 12h12M4 18h16",
  pin: "M6 4h12v17l-6-4-6 4z",
  zoom: "M17 10a7 7 0 1 1-14 0 7 7 0 0 1 14 0M15 15l6 6M10 7v6m-3-3h6",
  spark: "M10 3Q10 11 2 12Q10 13 10 21Q11 13 18 12Q11 11 10 3M19 2v6m-3-3h6",
  x: "M5 5l14 14M19 5L5 19",
  play: "M6 3l14 9-14 9z",
  pause: "M7 4v16M17 4v16",
  share: "M12 15V2m-5 5 5-5 5 5M5 10H3v11h18V10h-2",
  book: "M3 5q5-2 9 1 4-3 9-1v15q-5-2-9 1-4-3-9-1zM12 6v15",
  library: "M4 4v16M9 4v16M14 5l5-1 3 15-5 1z",
  lab: "M9 3h6M10 3v7l-6 9q-1 2 2 2h12q3 0 2-2l-6-9V3M7 15h10",
  repeat: "M3 10a9 9 0 1 1 2 8M3 4v6h6M12 7v5l4 2",
  check: "M4 13l5 5L20 6",
  arrow: "M4 12h16m-6-6 6 6-6 6",
  external: "M12 4h8v8M20 4L9 15M8 5H4v15h15v-4",
  edit: "M4 16L16 4l4 4L8 20H4zM13 7l4 4",
  search: "M17 10a7 7 0 1 1-14 0 7 7 0 0 1 14 0M15 15l6 6",
};
export function icon(k) {
  return (
    '<svg class="ic" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round"><path d="' +
    paths[k] +
    '"/></svg>'
  );
}
export function esc(s) {
  return String(s)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}
