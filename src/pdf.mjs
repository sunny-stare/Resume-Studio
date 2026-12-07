import { chromium } from "playwright-core";
import { getDocument } from "pdfjs-dist/legacy/build/pdf.mjs";
import { readFileSync } from "node:fs";
import { hash, check } from "./model.mjs";
const asset = (f) => readFileSync(new URL(f, import.meta.url), "utf8");
const script = asset("render.js").replace(
  "export function render",
  "window.draw=function render",
);
const css = asset("paper.css");
export const template = hash([script, css]);
export async function launch() {
  return chromium.launch({
    channel: process.env.STUDIO_BROWSER || "chrome",
    args: ["--disable-background-networking", "--disable-sync"],
  });
}
const normalize = (t) => t.normalize("NFKC").replace(/[\s•·\u00ad]/gu, "");
export async function inspect(pdf, expected, links) {
  const doc = await getDocument({
    data: new Uint8Array(pdf),
    isEvalSupported: false,
    useSystemFonts: false,
  }).promise;
  try {
    check(doc.numPages === 1, "Unexpected PDF page count");
    const page = await doc.getPage(1),
      [, , w, h] = page.view;
    check(
      Math.abs(w - 595.276) < 1 && Math.abs(h - 841.89) < 1,
      "Paper is not A4",
    );
    const items = (await page.getTextContent()).items.filter((i) => i.str);
    const text = items.map((i) => i.str).join(" ");
    const a = normalize(expected),
      b = normalize(text);
    if (!a || a !== b) {
      let i = 0;
      while (i < a.length && a[i] === b[i]) i++;
      throw Error("PDF text order or glyph mismatch near character " + i);
    }
    const targets = (await page.getAnnotations()).map(
      (a) => a.url || a.unsafeUrl,
    );
    check(
      links.every((l) => targets.includes(l)),
      "Missing PDF hyperlink",
    );
    check(
      items
        .filter((i) => i.str.trim())
        .every(
          (i) =>
            i.transform[4] >= 0 &&
            i.transform[5] >= 0 &&
            i.transform[4] + i.width <= w + 1 &&
            i.transform[5] <= h,
        ),
      "PDF text outside page",
    );
    const raw = pdf.toString("latin1");
    const fonts = raw.match(/\/Type\s*\/FontDescriptor\b/g)?.length;
    check(
      fonts && fonts === (raw.match(/\/FontFile[23]?\s/g) || []).length,
      "Missing embedded fonts",
    );
    return {
      pages: 1,
      width: w,
      height: h,
      text,
      extraction: true,
      links,
      embedded: true,
      pdfHash: hash(pdf),
      template,
    };
  } finally {
    await doc.destroy();
  }
}
export async function print(browser, d, cover) {
  const p = await browser.newPage({
    viewport: { width: 794, height: 1124 },
    deviceScaleFactor: 1,
  });
  try {
    await p.route("**/*", (r) => r.abort());
    await p.emulateMedia({ media: "print" });
    await p.setContent(
      '<!doctype html><meta charset="utf-8"><style>' +
        css +
        "</style><article></article>",
    );
    await p.addScriptTag({ content: script });
    const result = await p.evaluate(
      async ([d, c]) => {
        const el = document.querySelector("article");
        window.draw(el, d, c);
        await document.fonts.ready;
        const bounds = el.getBoundingClientRect();
        const bad = [
          ...el.querySelectorAll(
            "h1,.headline,.contact,.entry-title,.entry-date,p,li,h2,.entry-subtitle",
          ),
        ].some((e) => {
          const b = e.getBoundingClientRect();
          return (
            b.bottom > bounds.bottom - 18 ||
            b.right > bounds.right - 15 ||
            b.left < bounds.left + 15 ||
            (e.scrollWidth > e.clientWidth + 2 && e.clientWidth > 0)
          );
        });
        const collision = [...el.querySelectorAll(".entry-date")].some(
          (e) =>
            e.previousElementSibling.getBoundingClientRect().right >
            e.getBoundingClientRect().left,
        );
        return {
          ok: el.dataset.ready && !bad && !collision,
          expected: el.innerText,
          links: [...el.querySelectorAll("a")].map((a) => a.href),
          margin: el.querySelector("h1").getBoundingClientRect().left,
          summaryTop: el.querySelector("h2")?.getBoundingClientRect().top,
        };
      },
      [d, cover],
    );
    check(
      result.ok,
      "Page overflow or collision. Shorten the draft before export.",
    );
    const pdf = await p.pdf({
      format: "A4",
      preferCSSPageSize: true,
      printBackground: true,
      scale: 1,
      displayHeaderFooter: false,
      tagged: true,
    });
    const checks = await inspect(pdf, result.expected, result.links);
    const png = await p.locator("article").screenshot();
    return {
      pdf,
      png,
      checks: {
        ...checks,
        margin: result.margin,
        summaryTop: result.summaryTop,
        layout: true,
      },
    };
  } finally {
    await p.close();
  }
}
