const node = (tag, text, cls) => {
  let e = document.createElement(tag);
  if (text !== undefined) e.textContent = text;
  if (cls) e.className = cls;
  return e;
};
function link(obj) {
  const a = node("a", obj.label);
  try {
    const u = new URL(obj.url);
    if (u.protocol === "https:") a.href = u.href;
  } catch {}
  return a;
}
function claim(el, c) {
  if (!c || typeof c.text !== "string") throw Error("Invalid claim");
  let text = c.text;
  let spans = Array.isArray(c.emphasis)
    ? c.emphasis.filter((x) => typeof x === "string" && x.length)
    : [];
  if (!spans.length) {
    el.textContent = text;
    return;
  }
  while (text) {
    let best = null,
      at = Infinity;
    for (const s of spans) {
      const i = text.indexOf(s);
      if (i >= 0 && i < at) {
        at = i;
        best = s;
      }
    }
    if (best === null) {
      el.append(document.createTextNode(text));
      break;
    }
    el.append(document.createTextNode(text.slice(0, at)), node("strong", best));
    text = text.slice(at + best.length);
  }
}
function list(items) {
  let u = node("ul");
  for (const c of items) {
    let li = node("li");
    claim(li, c);
    u.append(li);
  }
  return u;
}
function entries(items) {
  let out = node("div");
  for (const e of items) {
    let wrap = node("div", undefined, "entry"),
      head = node("div", undefined, "entry-head"),
      title = node("div", undefined, "entry-title");
    title.append(node("strong", e.title));
    if (e.organization)
      title.append(document.createTextNode(" | " + e.organization));
    for (const l of e.links || [])
      title.append(document.createTextNode(" | "), link(l));
    head.append(title);
    if (e.dates) head.append(node("span", e.dates, "entry-date"));
    wrap.append(head);
    if (e.subtitle) wrap.append(node("div", e.subtitle, "entry-subtitle"));
    if (e.bullets?.length) wrap.append(list(e.bullets));
    if (e.techStack?.length)
      wrap.append(node("p", "Tech Stack: " + e.techStack.join(", "), "tech"));
    out.append(wrap);
  }
  return out;
}
const icons = {
  email: "M2 4h16v12H2z M2 4l8 6 8-6",
  phone: "M5 2l3 4-2 3c1 3 3 5 6 6l3-2 4 3-2 3C8 19 1 12 1 4z",
  location:
    "M10 19S3 11 3 7a7 7 0 0 1 14 0c0 4-7 12-7 12z M10 7m-2 0a2 2 0 1 0 4 0a2 2 0 1 0-4 0",
  link: "M8 12l4-4 M7 14l-2 2a4 4 0 0 1-6-6l4-4a4 4 0 0 1 6 0 M11 6l2-2a4 4 0 0 1 6 6l-4 4a4 4 0 0 1-6 0",
};
function icon(type) {
  let svg = document.createElementNS("http://www.w3.org/2000/svg", "svg"),
    p = document.createElementNS(svg.namespaceURI, "path");
  svg.setAttribute("viewBox", "0 0 20 20");
  svg.setAttribute("aria-hidden", "true");
  p.setAttribute("d", icons[type]);
  svg.append(p);
  return svg;
}
export function render(paper, d, cover) {
  if (!d.identity?.name || !Array.isArray(d.sectionOrder))
    throw Error("Missing identity or sectionOrder");
  const fragment = document.createDocumentFragment();
  fragment.append(
    node("div", undefined, "shape-small"),
    node("div", undefined, "shape-ring"),
  );
  const h = node("header", undefined, "resume-head");
  h.append(
    node("h1", d.identity.name),
    node("div", d.identity.headline, "headline"),
  );
  let cs = node("div", undefined, "contacts");
  const contact = (type, txt) => {
    if (!txt) return;
    if (cs.children.length) cs.append(node("span", "|", "contact-sep"));
    const c = node("span", undefined, "contact");
    c.append(
      icon(type),
      typeof txt === "string" ? document.createTextNode(txt) : txt,
    );
    cs.append(c);
  };
  for (const k of ["email", "phone", "location"])
    contact(
      k,
      k === "email"
        ? Object.assign(node("a", d.identity.email), {
            href: "mailto:" + d.identity.email,
          })
        : d.identity[k],
    );
  for (const l of d.identity.links || []) contact("link", link(l));
  h.append(cs);
  fragment.append(h);
  let content = node("div", undefined, "resume-content");
  const labels = {
    summary: "SUMMARY",
    experience: "EXPERIENCE",
    education: "EDUCATION",
    skills: "SKILLS",
    projects: "PROJECTS",
    certifications: "CERTIFICATIONS",
    achievements: "AWARDS & ACHIEVEMENTS",
  };
  for (const k of d.sectionOrder) {
    if (!labels[k]) throw Error("Unknown section");
    const v = d[k];
    if (!v || (Array.isArray(v) && !v.length) || (k === "summary" && !v.text))
      continue;
    let s = node("section");
    s.append(node("h2", labels[k], "section-label"));
    if (k === "summary") {
      let p = node("p");
      claim(p, v);
      s.append(p);
    } else if (["experience", "projects", "education"].includes(k)) {
      s.append(entries(v));
    } else if (k === "skills") {
      let u = node("ul");
      for (const group of v) {
        let li = node("li");
        li.append(
          node("strong", group.label + ": "),
          document.createTextNode(group.items.join(", ")),
        );
        u.append(li);
      }
      s.append(u);
    } else s.append(list(v));
    content.append(s);
  }
  fragment.append(content);
  paper.className =
    "paper " + (d.theme === "ats-plain" ? "ats-plain" : "reference");
  paper.replaceChildren(fragment);
  if (cover) {
    paper.classList.add("letter");
    content.replaceChildren(
      ...[
        cover.date,
        cover.greeting,
        ...cover.paragraphs,
        "Sincerely,",
        d.identity.name,
      ].map((t) => node("p", t)),
    );
  }
  paper.dataset.ready = "true";
}
