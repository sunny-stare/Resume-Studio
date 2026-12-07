import { launch, print } from "../src/pdf.mjs";
import { assemble } from "../src/model.mjs";
import { demoProfile } from "../src/bootstrap.mjs";
import { put } from "../src/store.mjs";
import assert from "node:assert/strict";
const b = await launch();
try {
  const d = assemble(demoProfile(), "demo", "Data Analyst");
  const out = await print(b, d);
  put("tmp/demo/DRAFT.pdf", out.pdf);
  put("tmp/demo/preview.png", out.png);
  console.log(
    out.checks.width,
    out.checks.height,
    out.checks.margin,
    out.checks.summaryTop,
  );
  d.identity.name = "Zoë García – Test";
  d.identity.links = [{ label: "Portfolio", url: "https://example.org/" }];
  d.theme = "ats-plain";
  d.experience[0].title = "Technical ".repeat(20);
  d.achievements = [];
  assert.equal((await print(b, d)).checks.links.length, 2);
  d.summary.text = "long ".repeat(5000);
  await assert.rejects(print(b, d), /overflow/);
} finally {
  await b.close();
}
