import { doc, getDoc } from "https://www.gstatic.com/firebasejs/11.10.0/firebase-firestore.js";
import { db, isFirebaseConfigured } from "./firebase-client.js";
import { defaultProfileLinks } from "./profile-links.js";

function createElement(tag, className, value) {
  const element = document.createElement(tag);
  if (className) {
    element.className = className;
  }
  if (value) {
    element.textContent = value;
  }
  return element;
}

function safeWebUrl(value) {
  try {
    const url = new URL(value);
    return url.protocol === "https:" || url.protocol === "http:" ? url.href : null;
  } catch {
    return null;
  }
}

function renderProfile(content) {
  const target = document.querySelector('[data-content-page="profile"]');
  if (!target || !content.profile) return;

  target.replaceChildren();
  const introduction = content.profile.introduction;
  const profileLinks = Array.isArray(content.profile.links)
    ? content.profile.links
    : defaultProfileLinks;
  const links = profileLinks
    .map((item) => ({
      label: item.label?.trim(),
      url: safeWebUrl(item.url),
    }))
    .filter((item) => item.label && item.url);

  if (introduction) {
    const paragraph = createElement("p");
    let remaining = introduction;
    while (remaining) {
      const match = links
        .map((link) => ({
          ...link,
          index: remaining.indexOf(link.label),
        }))
        .filter((link) => link.index >= 0)
        .sort((first, second) =>
          first.index - second.index || second.label.length - first.label.length,
        )[0];

      if (!match) {
        paragraph.append(document.createTextNode(remaining));
        break;
      }

      if (match.index > 0) {
        paragraph.append(
          document.createTextNode(remaining.slice(0, match.index)),
        );
      }
      const anchor = createElement("a", "", match.label);
      anchor.href = match.url;
      anchor.target = "_blank";
      anchor.rel = "noopener noreferrer";
      paragraph.append(anchor);
      remaining = remaining.slice(match.index + match.label.length);
    }
    target.append(paragraph);
  }

  const researchStatement = content.profile.researchStatement;
  if (researchStatement) {
    target.append(createElement("p", "", researchStatement));
  }
}

function renderRecentPublication(content) {
  const target = document.querySelector('[data-content-section="recent-publication"]');
  const publication = content.recentPublication;
  if (!target || !publication) return;

  const url = safeWebUrl(publication.url);
  if (!url) return;

  target.replaceChildren(
    createElement("h2", "", "Recent Publication:"),
    createElement("p", "", "(Click on the image)")
  );
  const link = createElement("a");
  link.href = url;
  link.target = "_blank";
  link.rel = "noopener noreferrer";
  const image = createElement("img", "publication-img");
  image.src = "images/Recent_Publications.png";
  image.alt = publication.alt || "Recent publication";
  link.append(image);
  target.append(link);
}

function renderResearch(content) {
  const target = document.querySelector('[data-content-page="research"]');
  if (target && Array.isArray(content.researchExperience)) {
    target.replaceChildren(createElement("h2", "section-title", "Research Experience"));
    const grid = createElement("div", "experience-grid");
    for (const item of content.researchExperience) {
      const card = createElement("article", "exp-card");
      card.append(createElement("h3", "", [item.period, item.role].filter(Boolean).join(" · ")));
      if (item.institution) {
        card.append(createElement("p", "", item.institution));
      }
      if (item.description) {
        card.append(createElement("p", "", item.description));
      }
      grid.append(card);
    }
    target.append(grid);
  }

  const linksTarget = document.querySelector('[data-content-section="research-links"]');
  if (linksTarget && Array.isArray(content.researchLinks)) {
    linksTarget.replaceChildren();
    const card = createElement("div", "exp-card");
    card.append(createElement("h2", "", "Research Profile"));
    const list = createElement("ul");
    for (const item of content.researchLinks) {
      const url = safeWebUrl(item.url);
      if (!item.label || !url) continue;
      const link = createElement("a", "", item.label);
      link.href = url;
      link.target = "_blank";
      link.rel = "noopener noreferrer";
      const entry = createElement("li");
      entry.append(link);
      list.append(entry);
    }
    card.append(list);
    linksTarget.append(card);
  }
}

function renderPublications(content) {
  const target = document.querySelector('[data-content-page="publications"]');
  if (!target || !Array.isArray(content.publications)) return;

  target.replaceChildren(createElement("h2", "section-title", "Publications"));
  const grid = createElement("div", "experience-grid");
  for (const item of content.publications) {
    const card = createElement("article", "exp-card");
    card.append(createElement("p", "", item.citation || ""));
    const url = safeWebUrl(item.url);
    if (url) {
      const link = createElement("a", "", "View publication");
      link.href = url;
      link.target = "_blank";
      link.rel = "noopener noreferrer";
      card.append(link);
    }
    grid.append(card);
  }
  target.append(grid);
}

function renderNews(content) {
  const target = document.querySelector('[data-content-page="news"]');
  if (!target || !Array.isArray(content.news)) return;

  target.replaceChildren(createElement("h2", "section-title", "Latest News & Highlights"));
  const grid = createElement("div", "experience-grid");
  for (const item of content.news) {
    const card = createElement("article", "exp-card");
    card.append(createElement("h3", "", item.title || ""));
    const description = createElement("p", "", item.description || "");
    description.style.whiteSpace = "pre-line";
    card.append(description);
    grid.append(card);
  }
  target.append(grid);
}

function renderTeaching(content) {
  const target = document.querySelector('[data-content-page="teaching"]');
  if (!target || !Array.isArray(content.courses)) return;

  target.replaceChildren(createElement("h2", "section-title", "Teaching"));
  const card = createElement("article", "exp-card");
  card.append(createElement("h3", "", "Courses Taught"));
  const list = createElement("ul");
  for (const course of content.courses) {
    if (course) {
      list.append(createElement("li", "", course));
    }
  }
  card.append(list);
  const grid = createElement("div", "experience-grid");
  grid.append(card);
  target.append(grid);
}

async function loadPublishedContent() {
  if (!isFirebaseConfigured) return;

  try {
    const snapshot = await getDoc(doc(db, "siteContent", "public"));
    if (!snapshot.exists()) return;

    const content = snapshot.data();
    renderProfile(content);
    renderRecentPublication(content);
    renderResearch(content);
    renderPublications(content);
    renderNews(content);
    renderTeaching(content);
  } catch (error) {
    console.error("Could not load published profile content from Firebase.", error);
  }
}

loadPublishedContent();
