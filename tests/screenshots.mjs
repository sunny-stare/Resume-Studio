import { once } from "node:events";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { create } from "../server.mjs";
import { launch } from "../src/pdf.mjs";
import { uid } from "../src/model.mjs";

// Always start from an empty directory. Documentation must never show a real profile.
const port = 26000 + Math.floor(Math.random() * 5000);
const server = create(join("tmp", uid()), port);
server.listen(port, "127.0.0.1");
await once(server, "listening");
const browser = await launch();
try {
  const page = await browser.newPage({
    viewport: { width: 1440, height: 1050 },
  });
  await page.goto("http://127.0.0.1:" + port);
  await page
    .locator(".foot")
    .getByText(/Text verified/)
    .waitFor();
  await page.locator(".paper h1").getByText("Alex Morgan").waitFor();
  await page.screenshot({ path: "docs/images/editor.png" });
  await page.getByRole("button", { name: "New application" }).click();
  await page
    .getByRole("textbox", { name: "Job description" })
    .fill(readFileSync("examples/job.txt", "utf8"));
  await page.getByRole("button", { name: "Create & analyze" }).click();
  await page.getByText("Requirement coverage").waitFor();
  await page
    .locator(".foot")
    .getByText(/Text verified/)
    .waitFor();
  await page.screenshot({ path: "docs/images/fit.png" });
} finally {
  await browser.close();
  server.close();
}
