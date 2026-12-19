// Presentation is new; the local snapshots preserve the published content and links.
const SITE = "https://andrewliao11.github.io/";
const root = document.documentElement;
const themeButton = document.getElementById("theme");
const themeLabel = document.getElementById("theme-label");
let savedTheme = null;
try { savedTheme = localStorage.getItem("andrew-prototype-theme"); } catch (_) {}
const initialTheme = savedTheme || (matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light");
function setTheme(mode) {
  root.dataset.theme = mode;
  themeLabel.textContent = mode === "dark" ? "Light mode" : "Dark mode";
  themeButton.setAttribute("aria-label", "Switch to " + (mode === "dark" ? "light" : "dark") + " mode");
  themeButton.setAttribute("aria-pressed", String(mode === "dark"));
}
setTheme(initialTheme);
themeButton.addEventListener("click", () => {
  const mode = root.dataset.theme === "dark" ? "light" : "dark";
  setTheme(mode);
  try { localStorage.setItem("andrew-prototype-theme", mode); } catch (_) {}
});
function element(tag, className, content) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (content != null) node.textContent = content;
  return node;
}
function cleanText(node) {
  return (node?.textContent || "").replace(/\s+/g, " ").replace(/\s+([,.;])/g, "$1").trim();
}
function safeURL(raw) {
  try {
    const url = new URL(raw, SITE);
    return ["http:", "https:", "mailto:"].includes(url.protocol) ? url.href : null;
  } catch (_) { return null; }
}
async function snapshot(path) {
  const response = await fetch(path);
  if (!response.ok) throw new Error("Snapshot unavailable");
  return new DOMParser().parseFromString(await response.text(), "text/html");
}
function publicationCard(item) {
  const title = cleanText(item.querySelector(".title"));
  const card = element("article", "pub-card");
  const body = element("div", "pub-body");
  const badge = cleanText(item.querySelector("abbr.badge"));
  if (badge) body.append(element("div", "pub-meta", badge));
  body.append(element("h3", "", title));
  const authors = cleanText(item.querySelector(".author"));
  const venue = Array.from(item.querySelectorAll(".periodical")).map(cleanText).find(Boolean);
  if (authors) {
    const authorLine = element("p", "pub-author");
    authors.split("Yuan-Hong Liao").forEach((part, index) => {
      if (index) authorLine.append(element("u", "", "Yuan-Hong Liao"));
      authorLine.append(document.createTextNode(part));
    });
    body.append(authorLine);
  }
  if (venue) body.append(element("p", "pub-venue", venue));
  const links = element("div", "pub-links");
  item.querySelectorAll(".links a[href]").forEach(source => {
    const href = safeURL(source.getAttribute("href"));
    const label = cleanText(source);
    if (href && label) {
      const link = element("a", "", label + " ↗");
      link.href = href;
      links.append(link);
    }
  });
  const bib = item.querySelector(".bibtex code");
  let citation;
  if (bib && bib.textContent.trim()) {
    const toggle = element("button", "citation-toggle", "BibTeX");
    toggle.type = "button";
    toggle.setAttribute("aria-expanded", "false");
    citation = element("pre", "citation-text", bib.textContent.trim());
    citation.hidden = true;
    toggle.addEventListener("click", () => {
      citation.hidden = !citation.hidden;
      toggle.setAttribute("aria-expanded", String(!citation.hidden));
    });
    links.append(toggle);
  }
  body.append(links);
  if (citation) body.append(citation);
  card.append(body);
  return card;
}
async function loadPublications() {
  try {
    const doc = await snapshot("source-publications.html");
    const items = Array.from(doc.querySelectorAll(".publications li")).filter(item => item.querySelector(".title"));
    if (!items.length) throw new Error("No publications found");
    const groups = new Map();
    const addCard = (year, card) => {
      if (!groups.has(year)) groups.set(year, []);
      groups.get(year).push(card);
    };
    addCard("2026", document.getElementById("vidi3"));
    items.forEach(item => {
      const venue = Array.from(item.querySelectorAll(".periodical")).map(cleanText).join(" ");
      const years = venue.match(/(?:19|20)[0-9]{2}/g);
      addCard(years ? years[years.length - 1] : "Other", publicationCard(item));
    });
    const sections = [...groups.entries()].sort(([a], [b]) => (Number(b) || 0) - (Number(a) || 0)).map(([year, cards]) => {
      const section = element("section", "pub-year");
      const label = year;
      section.append(element("h3", "pub-year-heading", label));
      const list = element("div", "pub-year-list");
      list.append(...cards);
      section.append(list);
      return section;
    });
    document.getElementById("featured").replaceChildren(...sections);
    document.getElementById("archive-list").replaceChildren();
  } catch (error) {
    document.getElementById("featured").replaceChildren();
    document.getElementById("pub-error").hidden = false;
    console.error(error);
  }
}
function copyInline(source, destination) {
  source.childNodes.forEach(node => {
    if (node.nodeType === Node.TEXT_NODE) destination.append(document.createTextNode(node.textContent));
    else if (node.nodeType === Node.ELEMENT_NODE) {
      if (node.tagName === "SCRIPT" || node.tagName === "STYLE") return;
      if (node.tagName === "IMG") { destination.append(document.createTextNode(node.getAttribute("alt") || "")); return; }
      if (node.tagName === "BR") { destination.append(document.createElement("br")); return; }
      if (node.tagName === "A") {
        const href = safeURL(node.getAttribute("href"));
        if (href) {
          const link = element("a");
          link.href = href;
          copyInline(node, link);
          destination.append(link);
          return;
        }
      }
      copyInline(node, destination);
    }
  });
}
async function loadNews() {
  try {
    const doc = await snapshot("source-home.html");
    const rows = Array.from(doc.querySelectorAll(".news tr")).filter(row => row.querySelector("th") && row.querySelector("td"));
    if (!rows.length) throw new Error("No news found");
    const output = rows.slice(0, 5).map(row => {
      const entry = element("article", "news-row");
      entry.append(element("div", "news-date", cleanText(row.querySelector("th"))));
      const copy = element("div", "news-copy");
      copyInline(row.querySelector("td"), copy); copy.childNodes.forEach(n => { if (n.nodeType === Node.TEXT_NODE) n.textContent = n.textContent.replaceAll(":star:", ""); });
      entry.append(copy);
      return entry;
    });
    document.getElementById("news-list").replaceChildren(document.getElementById("vidi3-news"), ...output);
  } catch (error) {
    document.getElementById("news-list").replaceChildren();
    document.getElementById("news-error").hidden = false;
    console.error(error);
  }
}
if (document.getElementById("featured")) loadPublications();
if (document.getElementById("news-list")) loadNews();



const vidiCitationToggle = document.querySelector("#vidi3 .citation-toggle");
if (vidiCitationToggle) {
  const citation = document.getElementById("vidi3-citation");
  vidiCitationToggle.addEventListener("click", () => {
    citation.hidden = !citation.hidden;
    vidiCitationToggle.setAttribute("aria-expanded", String(!citation.hidden));
  });
}
