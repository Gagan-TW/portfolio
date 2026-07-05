// Portfolio renderer — reads resume.json (JSON Resume schema) and renders every
// populated section. Empty/missing sections stay hidden. No framework, no build step.

function esc(s) {
  return String(s ?? "").replace(/[&<>"']/g, (c) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;",
  })[c]);
}

function show(sectionId) {
  const el = document.getElementById(sectionId);
  if (el) el.hidden = false;
}

function formatDate(value) {
  if (!value) return "";
  const [year, month] = value.split("-");
  if (!month) return year;
  const monthNames = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  const idx = parseInt(month, 10) - 1;
  return monthNames[idx] ? `${monthNames[idx]} ${year}` : year;
}

function dateRange(start, end) {
  const startLabel = formatDate(start);
  const endLabel = end ? formatDate(end) : "Present";
  if (!startLabel && !endLabel) return "";
  return `${startLabel} – ${endLabel}`;
}

function initTheme() {
  const toggle = document.getElementById("theme-toggle");
  if (!toggle) return;
  const stored = localStorage.getItem("theme");
  const prefersDark = window.matchMedia("(prefers-color-scheme: dark)").matches;
  const initial = stored || (prefersDark ? "dark" : "light");
  applyTheme(initial);

  toggle.addEventListener("click", () => {
    const current = document.documentElement.getAttribute("data-theme") || initial;
    const next = current === "dark" ? "light" : "dark";
    applyTheme(next);
    localStorage.setItem("theme", next);
  });
}

function applyTheme(theme) {
  document.documentElement.setAttribute("data-theme", theme);
  const toggle = document.getElementById("theme-toggle");
  if (toggle) {
    toggle.textContent = theme === "dark" ? "☀️" : "🌙";
    toggle.setAttribute("aria-label", theme === "dark" ? "Switch to light mode" : "Switch to dark mode");
  }
}

async function loadPortfolio() {
  initTheme();

  let data;
  try {
    const res = await fetch("resume.json");
    if (!res.ok) throw new Error(res.statusText);
    data = await res.json();
  } catch (e) {
    document.body.innerHTML =
      "<p style='padding:2rem'>Could not load <code>resume.json</code> — check that it exists and is valid JSON.</p>";
    return;
  }

  const b = data.basics || {};
  document.title = b.name ? `${b.name} — Portfolio` : "Portfolio";

  // Hero
  const linkedin = (b.profiles || []).find((p) => /linkedin/i.test(p.network || ""));
  const location = b.location
    ? [b.location.city, b.location.region, b.location.countryCode].filter(Boolean).join(", ")
    : "";

  document.getElementById("hero").innerHTML = `
    <button id="theme-toggle" type="button" aria-label="Toggle dark mode">🌙</button>
    ${b.image ? `<img src="${esc(b.image)}" alt="${esc(b.name)}" class="avatar" onerror="this.remove()" />` : ""}
    <h1>${esc(b.name)}</h1>
    ${b.label ? `<p class="label">${esc(b.label)}</p>` : ""}
    ${location ? `<p class="location">${esc(location)}</p>` : ""}
    <nav class="links" aria-label="Contact links">
      ${b.email ? `<a href="mailto:${esc(b.email)}">Email</a>` : ""}
      ${b.phone ? `<a href="tel:${esc(b.phone)}">Call</a>` : ""}
      ${linkedin ? `<a href="${esc(linkedin.url)}" target="_blank" rel="noopener">LinkedIn</a>` : ""}
    </nav>
  `;
  initTheme();

  // Summary
  if (b.summary) {
    document.getElementById("summary").textContent = b.summary;
    show("summary-section");
  }

  // Experience
  if ((data.work || []).length) {
    document.getElementById("work-list").innerHTML = data.work.map((w) => `
      <article class="entry">
        <h3>${esc(w.position)}${w.name ? " · " + esc(w.name) : ""}</h3>
        <p class="dates">${esc(dateRange(w.startDate, w.endDate))}${w.summary ? " · " + esc(w.summary) : ""}</p>
        ${(w.highlights || []).length ? `<ul>${w.highlights.map((h) => `<li>${esc(h)}</li>`).join("")}</ul>` : ""}
      </article>
    `).join("");
    show("experience-section");
  }

  // Education
  if ((data.education || []).length) {
    document.getElementById("edu-list").innerHTML = data.education.map((e) => `
      <article class="entry">
        <h3>${esc(e.studyType)}${e.area ? " · " + esc(e.area) : ""}</h3>
        <p class="dates">${esc(e.institution)}${e.endDate ? " · " + esc(dateRange(e.startDate, e.endDate)) : ""}</p>
      </article>
    `).join("");
    show("education-section");
  }

  // Skills
  if ((data.skills || []).length) {
    document.getElementById("skill-list").innerHTML = data.skills.map((s) => `
      <div class="skill-group">
        <strong>${esc(s.name)}</strong>
        ${(s.keywords || []).length ? `<ul class="chip-list">${s.keywords.map((k) => `<li class="chip">${esc(k)}</li>`).join("")}</ul>` : ""}
      </div>
    `).join("");
    show("skills-section");
  }

  // Certificates
  if ((data.certificates || []).length) {
    document.getElementById("cert-list").innerHTML = data.certificates.map((c) => `
      <div class="entry">
        <strong>${esc(c.name)}</strong>${c.issuer ? " — " + esc(c.issuer) : ""}${c.date ? ` (${esc(formatDate(c.date))})` : ""}
      </div>
    `).join("");
    show("certificates-section");
  }

  // Languages
  if ((data.languages || []).length) {
    document.getElementById("language-list").innerHTML = data.languages.map((l) => `
      <li>${esc(l.language)}${l.fluency ? ` — ${esc(l.fluency)}` : ""}</li>
    `).join("");
    show("languages-section");
  }

  // Projects
  if ((data.projects || []).length) {
    document.getElementById("project-list").innerHTML = data.projects.map((p) => `
      <article class="entry">
        <h3>${p.url ? `<a href="${esc(p.url)}" target="_blank" rel="noopener">${esc(p.name)}</a>` : esc(p.name)}</h3>
        ${p.description ? `<p>${esc(p.description)}</p>` : ""}
      </article>
    `).join("");
    show("projects-section");
  }

  // Contact
  if (b.email) {
    document.getElementById("contact-btn").href = `mailto:${esc(b.email)}`;
    show("contact-section");
  }

  // Footer
  document.getElementById("site-footer").textContent =
    `© ${new Date().getFullYear()} ${b.name || ""}`.trim();
}

loadPortfolio();
