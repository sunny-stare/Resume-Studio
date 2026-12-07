import { launch, print } from "../src/pdf.mjs";
import { put } from "../src/store.mjs";
import assert from "node:assert/strict";
const bullets = (n) =>
  Array.from({ length: n }, (_, i) => ({
    text:
      "Example " +
      (i + 1) +
      " demonstrates the layout of a compact, searchable line with selective emphasis.",
    emphasis: ["compact", "selective emphasis"],
  }));
const entry = (title, n) => ({
  title,
  organization: "Example Organization",
  dates: "2024 – 2025",
  bullets: bullets(n),
});
const fixture = {
  identity: {
    name: "Jordan Example",
    headline: "Software Developer",
    email: "jordan@example.org",
    phone: "+1 202 555 0100",
    location: "Seattle",
    links: ["Portfolio", "Profile", "Code"].map((label) => ({
      label,
      url: "https://example.org/" + label,
    })),
  },
  theme: "reference",
  sectionOrder: [
    "summary",
    "experience",
    "education",
    "skills",
    "projects",
    "certifications",
    "achievements",
  ],
  summary: {
    text: "This neutral fixture demonstrates the spacing of an introductory paragraph across two lines of a printed document. It tests typography, alignment, and the placement of the first section heading.",
  },
  experience: [entry("Developer", 3), entry("Student developer", 3)],
  education: [entry("Bachelor of Science", 1)],
  skills: ["Programming", "Frameworks", "Data", "Tools"].map((label) => ({
    label,
    items: ["Example A", "Example B", "Example C"],
  })),
  projects: [3, 2, 1].map((n, i) => ({
    ...entry("Example project " + (i + 1), n),
    organization: "",
    techStack: ["Example tools", "Example platform"],
  })),
  certifications: bullets(3),
  achievements: bullets(5),
};
const browser = await launch();
try {
  const { checks, png, pdf } = await print(browser, fixture);
  assert.ok(Math.abs((checks.margin * 25.4) / 96 - 4.85) < 1);
  assert.ok(Math.abs((checks.summaryTop * 25.4) / 96 - 33.7) < 1);
  assert.equal(checks.links.length, 4);
  put("tmp/layout/fixture.png", png);
  put("tmp/layout/fixture.pdf", pdf);
  fixture.identity.name = "A very long example name ".repeat(3);
  fixture.achievements = [];
  fixture.certifications = [];
  assert.ok((await print(browser, fixture)).checks.extraction);
} finally {
  await browser.close();
}
