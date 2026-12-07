# Getting the PDF right

A resume that fits in the editor should fit when you open the PDF. The preview and print job both call [the same renderer](../src/render.js) and load [the same stylesheet](../src/paper.css). Zoom changes the view inside the editor only.

## The page

The reference theme uses one A4 sheet, a centered serif heading, a contact strip, burgundy section rules and pale corner shapes. ATS plain removes the shapes and icons. Both keep selectable text and the same reading order.

| Setting | Value |
| --- | --- |
| Sheet | 210 × 297 mm |
| Top, side and bottom padding | 7.2 mm, 4.9 mm, 6 mm |
| Name and target role | 25 pt and 13 pt |
| Body | 9.8 pt, 1.2 line height |
| Section headings | 10.8 pt |
| Font preference | Times New Roman, then Liberation Serif, then system serif |

Empty sections disappear. Dates stay on one line while the title can wrap. A different local font may change where a line breaks.

## What the exporter checks

[The print service](../src/pdf.mjs) launches an installed Chromium browser, blocks page requests, waits for fonts and checks the layout. It prints at full scale with backgrounds enabled. PDF.js reads the resulting file and checks the page count, A4 dimensions, text order, text bounds and link targets. The service also checks for embedded font files.

A preview can be out of date when a check fails. Look for **Last good PDF** in the status bar. Approval belongs to the exact revision you reviewed. The export runs the checks again and records the PDF hash in a manifest.

## Fixing a blocked export

- **Overflow** — remove a less relevant bullet, shorten the summary or simplify a long link label. Try `hide achievements` and `undo` to compare.
- **Text mismatch** — inspect the extracted text near the reported character. Look for unsupported symbols or missing local fonts.
- **Link failure** — use a full HTTPS address with a readable label. A link check verifies the PDF annotation without visiting the website.
- **Browser launch failure** — install Chrome or select an installed Edge browser as described in the [README](../README.md).

Run `npm run test:pdf` to generate a dense layout fixture and a fictional demo. Compare `tmp/layout/fixture.png` with `tmp/layout/fixture.pdf` before changing spacing. There is no automatic two-page mode.
