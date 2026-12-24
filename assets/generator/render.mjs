import { spawnSync } from "node:child_process";
import { existsSync } from "node:fs";
import { mkdir, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright-core";
import sharp from "sharp";
import * as art from "./artwork.mjs";
import { getRelease, renderReadmes } from "./release.mjs";
import { frameSigningCaptures } from "./signing-frame.mjs";

const generator = dirname(fileURLToPath(import.meta.url));
const profileRepo = resolve(generator, "../..");
const locales = [["sr", "sr-Latn", ""], ["en", "en", "-en"]];
const themes = ["light", "dark"];
const signingCaptures = locales.flatMap(([, locale, suffix]) => themes.map((theme) => ({
  capture: `03-one_${locale}_${theme}.png`,
  theme,
  desktop: `feature-signing${suffix}-${theme}.png`,
  mobile: `feature-signing${suffix}-mobile-${theme}.png`,
})));
const captureStates = {
  "hero-popover": "04_id_front",
  "feature-documents": "13_rfzo_back",
  "feature-privacy": "05_id_back",
};

function parseArgs(argv) {
  const keys = {
    "--app": "app",
    "--out-app": "outApp",
    "--out-org": "outOrg",
    "--preview-app": "previewApp",
    "--popover-dir": "popoverDir",
    "--signing-dir": "signingDir",
    "--palette": "palette",
  };
  const options = { outOrg: profileRepo, palette: join(generator, "palette-tricolor.css") };
  for (let index = 0; index < argv.length; index++) {
    const arg = argv[index];
    if (arg === "--docs-only") {
      options.docsOnly = true;
      continue;
    }
    const value = argv[++index];
    if (!keys[arg] || !value || value.startsWith("--")) {
      throw new Error(`Invalid or incomplete argument: ${arg}`);
    }
    options[keys[arg]] = resolve(value);
  }
  if (options.app || options.outApp) {
    options.app ??= resolve(options.outApp, "../..");
    options.outApp ??= join(options.app, ".github/assets");
  }
  options.previewApp ??= options.app;
  return options;
}

function run(command, args, cwd, environment = process.env) {
  const child = spawnSync(command, args, { cwd, env: environment, stdio: "inherit" });
  if (child.error) throw child.error;
  if (child.status !== 0) throw new Error(`${command} exited with ${child.status ?? child.signal}`);
}

function captureNative(options, temp) {
  const { previewApp } = options;
  let { popoverDir } = options;
  if (previewApp && !popoverDir) {
    if (!existsSync(join(previewApp, "build/MekCore.xcframework/Info.plist"))) {
      run("make", ["xcframework"], previewApp);
    }
    run("make", ["build-swift-app-tests"], previewApp);
    const renderer = join(previewApp, "build/swift-app-tests");
    popoverDir = join(temp, "popover");
    run(renderer, ["--render-popover", popoverDir], previewApp);
  }
  return popoverDir;
}

async function writeTargets(buffer, ...paths) {
  for (const path of paths.filter(Boolean)) {
    await mkdir(dirname(path), { recursive: true });
    await writeFile(path, buffer);
  }
}

async function pngFrom(path) {
  const contents = await readFile(path);
  const { format } = await sharp(contents).metadata();
  if (format !== "png") throw new Error(`Expected native PNG: ${path}`);
  return contents;
}

async function captureArt(page, template, content, scale = "device") {
  await page.setContent(template.replace("{{artwork}}", () => content));
  await page.evaluate(async () => {
    await document.fonts.ready;
    await Promise.all([...document.images].map((image) => image.decode()));
  });
  const capture = await page.locator(".art").screenshot({ omitBackground: true, scale });
  return sharp(capture).png({ compressionLevel: 9, adaptiveFiltering: true }).toBuffer();
}

const asUrl = (bytes, mime) => `data:${mime};base64,${bytes.toString("base64")}`;

async function publishNative(options, popoverDir) {
  const app = (filename) => options.outApp ? join(options.outApp, filename) : null;
  const profile = (filename) => join(options.outOrg, "profile/assets", filename);
  const cached = (filename) => join(profileRepo, "profile/assets", filename);
  const heroes = new Map();
  for (const [lang, locale, suffix] of locales) {
    for (const theme of themes) {
      for (const [asset, state] of Object.entries(captureStates)) {
        const filename = `${asset}${suffix}-${theme}.png`;
        const source = popoverDir
          ? join(popoverDir, theme, `${locale}_${state}.png`)
          : cached(filename);
        const image = await pngFrom(source);
        const { isOpaque } = await sharp(image).stats();
        if (isOpaque) throw new Error(`Render a transparent Mek popover: ${source}`);
        await writeTargets(image, profile(filename), app(filename));
        if (asset === "hero-popover") heroes.set(`${lang}-${theme}`, image);
      }
    }
  }
  return heroes;
}

async function publishSigning(options) {
  if (!options.docsOnly && !options.signingDir) {
    throw new Error("Signing at launch needs native captures from --signing-dir");
  }
  for (const { capture, theme, desktop, mobile } of signingCaptures) {
    const outputs = [desktop, mobile].map((name) => [
      join(options.outOrg, "profile/assets", name),
      options.outApp ? join(options.outApp, name) : null,
    ]);
    if (options.docsOnly) {
      for (const path of outputs.flat().filter(Boolean)) {
        if (!existsSync(path)) throw new Error(`Missing ${path}. Run the full generator with --signing-dir first.`);
      }
      continue;
    }
    const images = await frameSigningCaptures(await pngFrom(join(options.signingDir, capture)), theme);
    for (const [index, paths] of outputs.entries()) {
      await writeTargets(images[index], ...paths);
    }
  }
}

async function publishBrand(options, heroes, release) {
  const org = (filename) => join(options.outOrg, filename);
  const app = (filename) => options.outApp ? join(options.outApp, filename) : null;
  const logoFile = options.app ? join(options.app, "apple/IconMaster/mek-app-icon.svg") : join(generator, "mek-app-icon.svg");
  const [html, palette, font, logoBytes] = await Promise.all([
    readFile(join(generator, "template.html"), "utf8"),
    readFile(options.palette, "utf8"),
    readFile(join(generator, "fonts/Manrope-Variable.woff2")),
    readFile(logoFile),
  ]);
  const logo = asUrl(logoBytes, "image/svg+xml");
  if (options.app && options.outOrg === profileRepo) {
    await writeFile(join(generator, "mek-app-icon.svg"), logoBytes);
  }
  const template = html.replace("{{font}}", asUrl(font, "font/woff2")).replace("{{palette}}", () => palette);
  const browser = await chromium.launch({ headless: true, executablePath: process.env.CHROMIUM_PATH });
  try {
    const page = await browser.newPage({ viewport: { width: 1320, height: 700 }, deviceScaleFactor: 2 });
    const draw = (content, scale) => captureArt(page, template, content, scale);
    const avatar = await draw(art.avatar(logo), "css");
    await writeTargets(avatar, org("assets/org-avatar.png"), app("org-avatar.png"));
    for (const theme of themes) {
      const divider = `section-divider-${theme}.png`;
      await writeTargets(await draw(art.sectionDivider(theme)), org(`profile/assets/${divider}`), app(divider));
      for (const [locale, , suffix] of locales) {
        const banner = `banner${suffix}-${theme}.png`;
        await writeTargets(await draw(art.banner(theme, locale, logo)), org(`profile/assets/${banner}`), app(banner));
        for (const guide of ["contributing", "security"]) {
          const filename = `${guide}-flow${suffix}-${theme}.png`;
          await writeTargets(await draw(art.flow(theme, locale, guide)), org(`assets/guidelines/${filename}`), app(filename));
        }
        const popover = asUrl(heroes.get(`${locale}-${theme}`), "image/png");
        const social = await draw(art.social(theme, "mek", locale, { logo, popover, launch: release.launch }), "css");
        const tail = suffix || theme === "dark" ? `${suffix}-${theme}` : "";
        const filename = `social-preview${tail}.png`;
        await writeTargets(social, org(`assets/${filename}`), org(`assets/social/mek${tail}.png`), app(filename));
      }
      for (const name of ["contributing", "security", "support", "code-of-conduct"]) {
        const filename = `${name}-banner-${theme}.png`;
        const appPath = name === "contributing" || name === "security" ? app(filename) : null;
        await writeTargets(await draw(art.guideline(theme, name, logo)), org(`assets/guidelines/${filename}`), appPath);
      }
      for (const [name, base] of [["org", ".github"], ["docs", "docs"], ["site", "mekcitac.rs"]]) {
        const filename = theme === "light" ? `${base}.png` : `${base}-dark.png`;
        const image = await draw(art.social(theme, name, "sr", { logo, launch: release.launch }), "css");
        await writeTargets(image, org(`assets/social/${filename}`));
      }
    }
  } finally {
    await browser.close();
  }
}

async function main() {
  const options = parseArgs(process.argv.slice(2));
  const release = getRelease();
  if (release.signing) await publishSigning(options);
  if (!options.docsOnly) {
    const temp = await mkdtemp(join(tmpdir(), "mek-github-"));
    try {
      const popoverDir = captureNative(options, temp);
      await publishBrand(options, await publishNative(options, popoverDir), release);
    } finally {
      await rm(temp, { recursive: true, force: true });
    }
  }
  await renderReadmes(options, generator, release);
  if (!release.signing) {
    for (const { desktop, mobile } of signingCaptures) {
      await rm(join(options.outOrg, "profile/assets", desktop), { force: true });
      await rm(join(options.outOrg, "profile/assets", mobile), { force: true });
    }
  }
  process.stdout.write(`Rendered GitHub presence (${release.launch ? "launch" : "now"})\n`);
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
