// Lucide 1.96.0 icons. See lucide-LICENSE.txt.
const icons = {
  branch: '<circle cx="18" cy="18" r="3"/><circle cx="6" cy="6" r="3"/><path d="M13 6h3a2 2 0 0 1 2 2v7"/><line x1="6" x2="6" y1="9" y2="21"/>',
  check: '<path d="M21 10.656V19a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h12.344"/><path d="m9 11 3 3L22 4"/>',
  shield: '<path d="M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z"/><path d="m9 12 2 2 4-4"/>',
  message: '<path d="M22 17a2 2 0 0 1-2 2H6.828a2 2 0 0 0-1.414.586l-2.202 2.202A.71.71 0 0 1 2 21.286V5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2z"/>',
  file: '<path d="M6 22a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h8a2.4 2.4 0 0 1 1.704.706l3.588 3.588A2.4 2.4 0 0 1 20 8v12a2 2 0 0 1-2 2z"/><path d="M14 2v5a1 1 0 0 0 1 1h5"/><path d="M10 9H8"/><path d="M16 13H8"/><path d="M16 17H8"/>',
  search: '<path d="m21 21-4.34-4.34"/><circle cx="11" cy="11" r="8"/>',
  mail: '<path d="m22 7-8.991 5.727a2 2 0 0 1-2.009 0L2 7"/><rect x="2" y="4" width="20" height="16" rx="2"/>',
  heart: '<path d="M2 9.5a5.5 5.5 0 0 1 9.591-3.676.56.56 0 0 0 .818 0A5.49 5.49 0 0 1 22 9.5c0 2.29-1.5 4-3 5.5l-5.492 5.313a2 2 0 0 1-3 .019L5 15c-1.5-1.5-3-3.2-3-5.5"/>',
  arrow: '<path d="M5 12h14"/><path d="m12 5 7 7-7 7"/>',
  globe: '<circle cx="12" cy="12" r="10"/><path d="M12 2a14.5 14.5 0 0 0 0 20 14.5 14.5 0 0 0 0-20"/><path d="M2 12h20"/>',
};
const steps = {
  contributing: {
    icons: ["message", "check", "branch"],
    sr: ["Predlog", "Provere", "Pull request"],
    en: ["Proposal", "Checks", "Pull request"],
  },
  security: {
    icons: ["shield", "search", "mail"],
    sr: ["Prijavi privatno", "Pregled", "Odgovor"],
    en: ["Report privately", "Review", "Reply"],
  },
};
const guideIcons = { contributing: "branch", security: "shield", support: "mail", "code-of-conduct": "heart" };
const subtitle = { sr: "Čitač dokumenata sa čipom", en: "Reader for chip documents" };

function icon(name, className = "") {
  return `<svg class="${className}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${icons[name]}</svg>`;
}
const kilim = '<div class="kilim" aria-hidden="true"></div>';
const title = '<div class="title">Mek</div>';

export function sectionDivider(theme) {
  return `<div class="art section-divider ${theme}">${kilim}</div>`;
}

export function banner(theme, locale, logo) {
  return `<main class="art banner ${theme}"><img src="${logo}" alt=""><div>${title}<div class="subtitle">${subtitle[locale]}</div>${kilim}</div></main>`;
}

export function guideline(theme, name, logo) {
  return `<main class="art guide ${theme}"><img src="${logo}" alt="">${kilim}${icon(guideIcons[name])}</main>`;
}

export function flow(theme, locale, name) {
  const group = steps[name];
  const content = group[locale].map((step, index) =>
    `<div class="flow-step">${icon(group.icons[index])}<span>${step}</span></div>`
  ).join(icon("arrow", "flow-arrow"));
  return `<main class="art flow ${theme}">${content}</main>`;
}

export function social(theme, name, locale, { logo, popover, launch }) {
  const art = {
    mek: { caption: subtitle[locale], url: "mekcitac.rs" },
    docs: { url: "mekcitac.rs/docs", icon: "file" },
    site: { url: "mekcitac.rs", icon: "globe" },
    org: { url: "github.com/mekcitac", icon: "branch" },
  }[name];
  const companion = popover
    ? `<img class="social-popover" src="${popover}" alt="">`
    : icon(art.icon, "social-symbol");
  const caption = art.caption ? `<div class="subtitle">${art.caption}</div>` : "";
  const url = launch || name === "org" ? `<div class="url">${art.url}</div>` : "";
  return `<main class="art social ${theme}">
    <div class="social-copy"><img class="social-mark" src="${logo}" alt="">${title}${caption}
    ${url}${kilim}</div>${companion}
  </main>`;
}

export function avatar(logo) {
  return `<main class="art avatar light"><img src="${logo}" alt=""></main>`;
}
