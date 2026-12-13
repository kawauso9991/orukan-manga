// A small, local-only PDF container for the illustrated reading journal.
// All writing goes onto the visible page. Only the original, range-checked
// comic page number may appear in a URL. Never embed a form, file or script.
export const WIDTH = 620,
  HEIGHT = 877,
  SCALE = 2;
export function comicLink(n) {
  if (!Number.isInteger(n) || n < 1 || n > 107) throw RangeError();
  return "https://kawauso9991.github.io/orukan-manga/learn.html#p=" + n;
}
export function pdfFile(sheets) {
  if (!sheets.length || sheets.length > 19) throw RangeError();
  const parts = [],
    offsets = [0],
    encoder = new TextEncoder();
  let size = 0;
  const append = (s) => {
    const b = typeof s === "string" ? encoder.encode(s) : s;
    parts.push(b);
    size += b.byteLength ?? b.size;
  };
  const obj = (n, fn) => {
    offsets[n] = size;
    append(n + " 0 obj\n");
    fn();
    append("\nendobj\n");
  };
  const page = (i) => 3 + i * 3 + " 0 R";
  append("%PDF-1.4\n%âãÏÓ\n");
  obj(1, () => append("<< /Type /Catalog /Pages 2 0 R /Lang (ja-JP) >>"));
  obj(2, () =>
    append(
      `<< /Type /Pages /Kids [${sheets.map((_, i) => page(i)).join(" ")}] /Count ${sheets.length} >>`,
    ),
  );
  const width = 420,
    height = 594;
  const action = (n, box) => {
    const [x, y, w, h] = box;
    const rect = [
      (x * width) / WIDTH,
      height - ((y + h) * height) / HEIGHT,
      ((x + w) * width) / WIDTH,
      height - (y * height) / HEIGHT,
    ]
      .map((i) => i.toFixed(2))
      .join(" ");
    return `<< /Subtype /Link /Rect [${rect}] /Border [0 0 0] /A << /S /URI /URI (${comicLink(n)}) >> >>`;
  };
  for (const [i, { picture, links }] of sheets.entries()) {
    if (picture.type !== "image/jpeg" || picture.size < 100)
      throw Error("画像が書き出せませんでした。");
    const id = 3 + i * 3,
      instructions = `q\n${width} 0 0 ${height} 0 0 cm\n/Paint Do\nQ\n`;
    obj(id, () =>
      append(`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${width} ${height}]
/Resources << /XObject << /Paint ${id + 1} 0 R >> >> /Contents ${id + 2} 0 R
/Annots [${links.map(({ page, box }) => action(page, box)).join(" ")}] >>`),
    );
    obj(id + 1, () => {
      append(`<< /Type /XObject /Subtype /Image /Width ${WIDTH * SCALE} /Height ${HEIGHT * SCALE}
 /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${picture.size} >>\nstream\n`);
      append(picture);
      append("\nendstream");
    });
    obj(id + 2, () =>
      append(
        `<< /Length ${instructions.length} >>\nstream\n${instructions}endstream`,
      ),
    );
  }
  const start = size;
  append("xref\n0 " + offsets.length + "\n0000000000 65535 f \n");
  for (const x of offsets.slice(1))
    append(String(x).padStart(10, "0") + " 00000 n \n");
  append(
    `trailer\n<< /Size ${offsets.length} /Root 1 0 R >>\nstartxref\n${start}\n%%EOF\n`,
  );
  return new Blob(parts, { type: "application/pdf" });
}
