import { getDocument, GlobalWorkerOptions } from "pdfjs-dist";
import worker from "pdfjs-dist/build/pdf.worker.min.mjs?url";
GlobalWorkerOptions.workerSrc = worker;
export async function extract(source: string) {
  const task = getDocument({
    data: Uint8Array.from(atob(source), (c) => c.charCodeAt(0)),
    useWasm: false,
    useSystemFonts: true,
    disableFontFace: true,
  });
  try {
    const doc = await task.promise;
    if (doc.numPages > 250) throw Error("Choose a PDF with at most 250 pages.");
    let result = "";
    for (let i = 1; i <= doc.numPages; i++) {
      const page = await doc.getPage(i);
      const content = await page.getTextContent();
      const text = content.items
        .map((item) =>
          "str" in item ? item.str + (item.hasEOL ? "\n" : " ") : "",
        )
        .join("")
        .trim();
      if (text) result += "## Page " + i + "\n\n" + text + "\n\n";
      page.cleanup();
      if (result.length > 1_000_000)
        throw Error("Text exceeds the one million character limit.");
    }
    if (!result) throw Error("No selectable text. Scanned pages require OCR.");
    return result.trim();
  } finally {
    await task.destroy();
  }
}
