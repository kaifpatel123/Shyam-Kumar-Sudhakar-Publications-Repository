import {
  onAuthStateChanged,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signOut,
} from "https://www.gstatic.com/firebasejs/11.10.0/firebase-auth.js";
import {
  doc,
  getDoc,
  setDoc,
} from "https://www.gstatic.com/firebasejs/11.10.0/firebase-firestore.js";
import {
  adminEmailAddresses,
  auth,
  db,
  isFirebaseConfigured,
} from "./firebase-client.js";
import { defaultProfileLinks } from "./profile-links.js";

const statusMessage = document.querySelector("#status-message");
const loginPanel = document.querySelector("#login-panel");
const signInForm = document.querySelector("#sign-in-form");
const resetPasscodeButton = document.querySelector("#reset-passcode-button");
const dashboard = document.querySelector("#dashboard");
const contentForm = document.querySelector("#content-form");
const contentDocument = () => doc(db, "siteContent", "public");
const definitions = {
  "research-experience-list": {
    title: "Experience",
    fields: [
      { name: "period", label: "Period" },
      { name: "role", label: "Role" },
      { name: "institution", label: "Institution" },
      { name: "description", label: "Description", multiline: true },
    ],
  },
  "research-links-list": {
    title: "Research profile link",
    fields: [
      { name: "label", label: "Link label" },
      { name: "url", label: "URL", type: "url" },
    ],
  },
  "profile-links-list": {
    title: "Profile link",
    fields: [
      { name: "label", label: "Phrase to link" },
      { name: "url", label: "URL", type: "url" },
    ],
  },
  "publications-list": {
    title: "Publication",
    fields: [
      { name: "citation", label: "Citation", multiline: true },
      { name: "url", label: "Publication URL (optional)", type: "url" },
    ],
  },
  "news-list": {
    title: "News item",
    fields: [
      { name: "title", label: "Title" },
      { name: "description", label: "Description", multiline: true },
    ],
  },
  "courses-list": {
    title: "Course",
    fields: [{ name: "course", label: "Course and term" }],
  },
};

function setStatus(message, state) {
  statusMessage.textContent = message;
  statusMessage.dataset.state = state || "info";
}

function createField(field, value) {
  const wrapper = document.createElement("div");
  const label = document.createElement("label");
  const id = `entry-${field.name}-${crypto.randomUUID()}`;
  label.htmlFor = id;
  label.textContent = field.label;

  const control = field.multiline
    ? document.createElement("textarea")
    : document.createElement("input");
  control.id = id;
  control.dataset.field = field.name;
  control.value = value || "";
  if (!field.multiline) {
    control.type = field.type || "text";
  }

  wrapper.append(label, control);
  return wrapper;
}

function addEntry(container, definition, entry, index) {
  const card = document.createElement("article");
  card.className = "entry-card";

  const header = document.createElement("div");
  header.className = "entry-card-header";
  const heading = document.createElement("h4");
  heading.textContent = `${definition.title} ${index + 1}`;
  const remove = document.createElement("button");
  remove.className = "remove-entry secondary-button";
  remove.type = "button";
  remove.textContent = "Remove";
  remove.setAttribute(
    "aria-label",
    `Remove ${definition.title.toLowerCase()} ${index + 1}`,
  );
  remove.addEventListener("click", () => {
    card.remove();
    container
      .querySelectorAll(".entry-card-header h4")
      .forEach((item, itemIndex) => {
        item.textContent = `${definition.title} ${itemIndex + 1}`;
      });
  });
  header.append(heading, remove);
  card.append(header);

  for (const field of definition.fields) {
    card.append(createField(field, entry[field.name]));
  }
  container.append(card);
}

function renderList(containerId, entries, definition) {
  const container = document.getElementById(containerId);
  container.replaceChildren();
  entries.forEach((entry, index) =>
    addEntry(container, definition, entry, index),
  );
}

function readList(containerId) {
  return [...document.querySelectorAll(`#${containerId} .entry-card`)]
    .map((card) =>
      Object.fromEntries(
        [...card.querySelectorAll("[data-field]")].map((field) => [
          field.dataset.field,
          field.value.trim(),
        ]),
      ),
    )
    .filter((entry) => Object.values(entry).some((value) => value));
}

function renderContent(content) {
  document.querySelector("#profile-introduction").value =
    content.profile?.introduction || "";
  document.querySelector("#profile-research-statement").value =
    content.profile?.researchStatement || "";
  document.querySelector("#featured-publication-url").value =
    content.recentPublication?.url || "";
  renderList(
    "profile-links-list",
    Array.isArray(content.profile?.links)
      ? content.profile.links
      : defaultProfileLinks,
    definitions["profile-links-list"],
  );

  renderList(
    "research-experience-list",
    content.researchExperience || [],
    definitions["research-experience-list"],
  );
  renderList(
    "research-links-list",
    content.researchLinks || [],
    definitions["research-links-list"],
  );
  renderList(
    "publications-list",
    content.publications || [],
    definitions["publications-list"],
  );
  renderList("news-list", content.news || [], definitions["news-list"]);
  renderList(
    "courses-list",
    (content.courses || []).map((course) => ({ course })),
    definitions["courses-list"],
  );
}

async function loadDefaultContent() {
  const response = await fetch("content.json");
  if (!response.ok) {
    throw new Error(`Could not load the starter content (${response.status}).`);
  }
  return response.json();
}

async function loadContent() {
  let content;
  try {
    const snapshot = await getDoc(contentDocument());
    content = snapshot.exists() ? snapshot.data() : await loadDefaultContent();
  } catch (error) {
    console.error(
      "Could not read the public content document from Firestore.",
      error,
    );
    content = await loadDefaultContent();
    setStatus(
      `Could not read Firestore (${error.message}). The starter content is loaded, but saving requires Firestore to be enabled and configured.`,
      "error",
    );
  }

  renderContent(content);
  if (!statusMessage.textContent || statusMessage.dataset.state !== "error") {
    setStatus("Content loaded. Save and publish when you are ready.");
  }
}

function validateUrl(value, label) {
  if (!value) return;
  let url;
  try {
    url = new URL(value);
  } catch {
    throw new Error(`${label} must be a complete URL.`);
  }
  if (url.protocol !== "https:" && url.protocol !== "http:") {
    throw new Error(`${label} must start with https:// or http://.`);
  }
}

function readContent() {
  const recentPublicationUrl = document
    .querySelector("#featured-publication-url")
    .value.trim();
  validateUrl(recentPublicationUrl, "Featured publication URL");

  const researchLinks = readList("research-links-list");
  const publications = readList("publications-list");
  for (const item of researchLinks)
    validateUrl(item.url, "Research profile link");
  for (const item of publications) validateUrl(item.url, "Publication URL");

  return {
    profile: {
      introduction: document
        .querySelector("#profile-introduction")
        .value.trim(),
      researchStatement: document
        .querySelector("#profile-research-statement")
        .value.trim(),
      links: readList("profile-links-list"),
    },
    researchExperience: readList("research-experience-list"),
    researchLinks,
    publications,
    recentPublication: {
      url: recentPublicationUrl,
      image: "images/Recent_Publications.png",
      alt: "Recent publication",
    },
    news: readList("news-list"),
    courses: readList("courses-list").map((entry) => entry.course),
  };
}

for (const tab of document.querySelectorAll("[data-tab]")) {
  tab.addEventListener("click", () => {
    for (const button of document.querySelectorAll("[data-tab]")) {
      const selected = button === tab;
      button.setAttribute("aria-selected", String(selected));
      document.querySelector(
        `[data-editor-panel="${button.dataset.tab}"]`,
      ).hidden = !selected;
    }
  });
}

for (const button of document.querySelectorAll("[data-add-entry]")) {
  button.addEventListener("click", () => {
    const containerId = button.dataset.addEntry;
    const container = document.getElementById(containerId);
    const definition = definitions[containerId];
    addEntry(container, definition, {}, container.children.length);
  });
}

signInForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  const email = document
    .querySelector("#sign-in-email")
    .value.trim()
    .toLowerCase();
  const password = document.querySelector("#sign-in-password").value;
  if (!adminEmailAddresses.includes(email)) {
    setStatus("Sign-in is restricted to authorized administrator emails.", "error");
    return;
  }

  try {
    await signInWithEmailAndPassword(auth, email, password);
    document.querySelector("#sign-in-password").value = "";
  } catch (error) {
    console.error("Could not sign in to Firebase.", error);
    setStatus(
      error.code === "auth/too-many-requests"
        ? "Too many sign-in attempts. Wait for the temporary block to clear before trying again, or use Forgot passcode to reset it."
        : `Could not sign in: ${error.message}`,
      "error",
    );
  }
});

resetPasscodeButton.addEventListener("click", async () => {
  const email = document
    .querySelector("#sign-in-email")
    .value.trim()
    .toLowerCase();
  if (!adminEmailAddresses.includes(email)) {
    setStatus("Sign-in is restricted to authorized administrator emails.", "error");
    return;
  }

  try {
    await sendPasswordResetEmail(auth, email);
    setStatus(
      `If an administrator account exists for ${email}, password reset instructions have been sent.`,
      "success",
    );
  } catch (error) {
    console.error("Could not send Firebase password reset instructions.", error);
    setStatus(
      error.code === "auth/too-many-requests"
        ? "Too many requests. Wait before requesting another reset email."
        : `Could not send password reset instructions: ${error.message}`,
      "error",
    );
  }
});

contentForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  const saveButton = contentForm.querySelector('button[type="submit"]');
  saveButton.disabled = true;
  setStatus("Saving changes...");

  try {
    const content = readContent();
    await setDoc(contentDocument(), content);
    setStatus(
      "Changes saved and published. Refresh the public pages to see them.",
      "success",
    );
  } catch (error) {
    console.error("Could not save the profile content to Firestore.", error);
    setStatus(`Could not save changes: ${error.message}`, "error");
  } finally {
    saveButton.disabled = false;
  }
});

document
  .querySelector("#sign-out-button")
  .addEventListener("click", async () => {
    try {
      await signOut(auth);
    } catch (error) {
      console.error("Could not sign out of Firebase.", error);
      setStatus(`Could not sign out: ${error.message}`, "error");
    }
  });

if (!isFirebaseConfigured) {
  signInForm.hidden = true;
  setStatus(
    "Firebase is not configured yet. Follow the setup steps in README.md to enable the dashboard.",
    "error",
  );
} else {
  if (window.location.search) {
    window.history.replaceState({}, document.title, window.location.pathname);
  }

  onAuthStateChanged(auth, async (user) => {
    if (!user) {
      loginPanel.hidden = false;
      dashboard.hidden = true;
      return;
    }

    if (
      !adminEmailAddresses.includes(user.email?.toLowerCase()) ||
      !user.emailVerified
    ) {
      dashboard.hidden = true;
      setStatus(
        "Access is restricted to verified administrator accounts.",
        "error",
      );
      try {
        await signOut(auth);
      } catch (error) {
        console.error("Could not sign out the unauthorized account.", error);
      }
      return;
    }

    loginPanel.hidden = true;
    dashboard.hidden = false;
    document.querySelector("#signed-in-account").textContent =
      `Signed in as ${user.email}`;
    try {
      await loadContent();
    } catch (error) {
      console.error("Could not load dashboard content.", error);
      setStatus(`Could not load content: ${error.message}`, "error");
    }
  });
}
