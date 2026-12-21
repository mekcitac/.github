import { existsSync } from "node:fs";
import { createServer } from "node:http";
import { mkdir, readdir, readFile, stat, writeFile } from "node:fs/promises";
import { homedir } from "node:os";
import { dirname, extname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const GENERATOR_DIR = dirname(fileURLToPath(import.meta.url));
const DEFAULT_PALETTE = join(GENERATOR_DIR, "palette-tricolor.css");
const TEMPLATE_PATH = join(GENERATOR_DIR, "template.html");
const PNG_COMPRESSION_THRESHOLD_BYTES = 300 * 1024;

const MIME_TYPES = {
  ".css": "text/css; charset=utf-8",
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".png": "image/png",
  ".svg": "image/svg+xml",
  ".txt": "text/plain; charset=utf-8",
  ".woff2": "font/woff2",
};

/** Parses CLI flags for palette selection, server mode, and output directories. */
function parseArgs(argv) {
  const options = {
    palette: DEFAULT_PALETTE,
    serve: false,
    port: 0,
    outOrg: resolve(GENERATOR_DIR, "..", ".."),
    outApp: null,
  };

  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === "--palette" && argv[i + 1]) {
      options.palette = resolve(argv[i + 1]);
      i += 1;
    } else if (arg === "--serve") {
      options.serve = true;
    } else if (arg === "--port" && argv[i + 1]) {
      options.port = Number(argv[i + 1]);
      i += 1;
    } else if (arg === "--out-org" && argv[i + 1]) {
      options.outOrg = resolve(argv[i + 1]);
      i += 1;
    } else if (arg === "--out-app" && argv[i + 1]) {
      options.outApp = resolve(argv[i + 1]);
      i += 1;
    }
  }

  return options;
}

/** Builds a self-contained HTML response injecting the selected palette CSS. */
async function buildHtml(palettePath) {
  const [template, paletteCss] = await Promise.all([
    readFile(TEMPLATE_PATH, "utf8"),
    readFile(palettePath, "utf8"),
  ]);
  return template.replace("/* PALETTE_CSS */", paletteCss);
}

/** Serves the template, palette CSS, and local font assets over 127.0.0.1. */
async function startServer(palettePath, port) {
  const server = createServer(async (req, res) => {
    try {
      const reqUrl = new URL(req.url ?? "/", "http://127.0.0.1");
      if (reqUrl.pathname === "/" || reqUrl.pathname === "/index.html") {
        const html = await buildHtml(palettePath);
        res.writeHead(200, { "content-type": "text/html; charset=utf-8" });
        res.end(html);
        return;
      }

      if (reqUrl.pathname === "/palette.css") {
        const css = await readFile(palettePath, "utf8");
        res.writeHead(200, { "content-type": "text/css; charset=utf-8" });
        res.end(css);
        return;
      }

      const relPath = decodeURIComponent(reqUrl.pathname).replace(/^\/+/, "");
      const filePath = resolve(GENERATOR_DIR, relPath);
      if (!filePath.startsWith(GENERATOR_DIR + "/")) {
        res.writeHead(403);
        res.end("Forbidden");
        return;
      }

      const info = await stat(filePath);
      if (!info.isFile()) {
        res.writeHead(404);
        res.end("Not found");
        return;
      }

      const content = await readFile(filePath);
      const mime = MIME_TYPES[extname(filePath)] ?? "application/octet-stream";
      res.writeHead(200, { "content-type": mime });
      res.end(content);
    } catch (error) {
      res.writeHead(404);
      res.end(String(error));
    }
  });

  await new Promise((resolveListen) => {
    server.listen(port, "127.0.0.1", resolveListen);
  });
  const address = server.address();
  return { server, url: `http://127.0.0.1:${address.port}/` };
}

/** Resolves a local Chromium executable from env, Playwright default, or cache. */
async function resolveChromiumExecutable(chromium) {
  if (process.env.CHROMIUM_PATH && existsSync(process.env.CHROMIUM_PATH)) {
    return process.env.CHROMIUM_PATH;
  }

  const defaultPath = chromium.executablePath();
  if (defaultPath && existsSync(defaultPath)) {
    return defaultPath;
  }

  const cacheRoots = [
    join(homedir(), "Library/Caches/ms-playwright"),
    join(homedir(), ".cache/ms-playwright"),
  ];
  const relCandidates = [
    "chrome-mac-arm64/Google Chrome for Testing.app/Contents/MacOS/Google Chrome for Testing",
    "chrome-mac/Chromium.app/Contents/MacOS/Chromium",
    "chrome-linux/chrome",
  ];

  for (const root of cacheRoots) {
    if (!existsSync(root)) {
      continue;
    }
    const entries = (await readdir(root)).filter((name) => name.startsWith("chromium-")).sort().reverse();
    for (const entry of entries) {
      for (const rel of relCandidates) {
        const candidate = join(root, entry, rel);
        if (existsSync(candidate)) {
          return candidate;
        }
      }
    }
  }

  return undefined;
}

/** Compresses large PNGs while preserving the alpha channel on rounded artboards. */
async function optimizePng(rawBuffer, sharp) {
  if (rawBuffer.length <= PNG_COMPRESSION_THRESHOLD_BYTES) {
    return rawBuffer;
  }
  const image = sharp(rawBuffer);
  const { hasAlpha } = await image.metadata();
  if (hasAlpha) {
    return image.png({ adaptiveFiltering: true, compressionLevel: 9 }).toBuffer();
  }
  return image
    .png({
      palette: true,
      quality: 92,
      colours: 256,
      dither: 0.85,
      effort: 10,
      compressionLevel: 9,
    })
    .toBuffer();
}

/** Builds the artboard target matrix for org and optional app output directories. */
function buildSpecs(options) {
  const org = (rel) => join(options.outOrg, rel);
  const app = (name) => (options.outApp ? join(options.outApp, name) : null);

  return [
    { id: "banner-light", scale: 2, targets: [org("profile/assets/banner-light.png"), app("banner-light.png")] },
    { id: "banner-dark", scale: 2, targets: [org("profile/assets/banner-dark.png"), app("banner-dark.png")] },
    { id: "banner-en-light", scale: 2, targets: [app("banner-en-light.png")] },
    { id: "banner-en-dark", scale: 2, targets: [app("banner-en-dark.png")] },
    { id: "social-preview", scale: 1, targets: [org("assets/social-preview.png"), app("social-preview.png")] },
    { id: "org-avatar", scale: 1, targets: [org("assets/org-avatar.png"), app("org-avatar.png")] },
    { id: "hero-popover-light", scale: 2, targets: [app("hero-popover-light.png")] },
    { id: "hero-popover-dark", scale: 2, targets: [app("hero-popover-dark.png")] },
    { id: "feature-portals-light", scale: 2, targets: [org("profile/assets/feature-portals-light.png"), app("feature-portals-light.png")] },
    { id: "feature-portals-dark", scale: 2, targets: [org("profile/assets/feature-portals-dark.png"), app("feature-portals-dark.png")] },
    { id: "feature-documents-light", scale: 2, targets: [org("profile/assets/feature-documents-light.png"), app("feature-documents-light.png")] },
    { id: "feature-documents-dark", scale: 2, targets: [org("profile/assets/feature-documents-dark.png"), app("feature-documents-dark.png")] },
    { id: "feature-signing-light", scale: 2, targets: [org("profile/assets/feature-signing-light.png"), app("feature-signing-light.png")] },
    { id: "feature-signing-dark", scale: 2, targets: [org("profile/assets/feature-signing-dark.png"), app("feature-signing-dark.png")] },
    { id: "feature-privacy-light", scale: 2, targets: [org("profile/assets/feature-privacy-light.png"), app("feature-privacy-light.png")] },
    { id: "feature-privacy-dark", scale: 2, targets: [org("profile/assets/feature-privacy-dark.png"), app("feature-privacy-dark.png")] },
    { id: "guide-contributing-light", scale: 2, targets: [org("assets/guidelines/contributing-banner-light.png"), app("contributing-banner-light.png")] },
    { id: "guide-contributing-dark", scale: 2, targets: [org("assets/guidelines/contributing-banner-dark.png"), app("contributing-banner-dark.png")] },
    { id: "guide-security-light", scale: 2, targets: [org("assets/guidelines/security-banner-light.png"), app("security-banner-light.png")] },
    { id: "guide-security-dark", scale: 2, targets: [org("assets/guidelines/security-banner-dark.png"), app("security-banner-dark.png")] },
    { id: "guide-support-light", scale: 2, targets: [org("assets/guidelines/support-banner-light.png")] },
    { id: "guide-support-dark", scale: 2, targets: [org("assets/guidelines/support-banner-dark.png")] },
    { id: "guide-coc-light", scale: 2, targets: [org("assets/guidelines/code-of-conduct-banner-light.png")] },
    { id: "guide-coc-dark", scale: 2, targets: [org("assets/guidelines/code-of-conduct-banner-dark.png")] },
    { id: "flow-contributing-org-light", scale: 2, targets: [org("assets/guidelines/contributing-flow-light.png")] },
    { id: "flow-contributing-org-dark", scale: 2, targets: [org("assets/guidelines/contributing-flow-dark.png")] },
    { id: "flow-contributing-app-light", scale: 2, targets: [app("contributing-flow-light.png")] },
    { id: "flow-contributing-app-dark", scale: 2, targets: [app("contributing-flow-dark.png")] },
    { id: "flow-security-light", scale: 2, targets: [org("assets/guidelines/security-flow-light.png"), app("security-flow-light.png")] },
    { id: "flow-security-dark", scale: 2, targets: [org("assets/guidelines/security-flow-dark.png"), app("security-flow-dark.png")] },
    { id: "social-mek", scale: 1, targets: [org("assets/social/mek.png")] },
    { id: "social-docs", scale: 1, targets: [org("assets/social/docs.png")] },
    { id: "social-site", scale: 1, targets: [org("assets/social/mekcitac.rs.png")] },
    { id: "social-org", scale: 1, targets: [org("assets/social/.github.png")] },
  ];
}

/** Captures and optimizes every artboard into org and optional app directories. */
async function renderWithPlaywright(options) {
  const { chromium } = await import("playwright-core");
  const sharp = (await import("sharp")).default;
  const executablePath = await resolveChromiumExecutable(chromium);
  const { server, url } = await startServer(options.palette, 0);
  const browser = await chromium.launch({
    executablePath,
    args: ["--disable-gpu", "--disable-dev-shm-usage", "--font-render-hinting=none"],
  });

  try {
    const specs = buildSpecs(options);
    for (const scale of [1, 2]) {
      const context = await browser.newContext({
        viewport: { width: 1440, height: 1000 },
        deviceScaleFactor: scale,
      });
      const page = await context.newPage();
      await page.goto(url, { waitUntil: "networkidle" });
      await page.evaluate(() => document.fonts.ready);

      for (const spec of specs.filter((item) => item.scale === scale)) {
        const targets = spec.targets.filter(Boolean);
        if (targets.length === 0) {
          continue;
        }
        const raw = await page.locator(`[data-artboard="${spec.id}"]`).screenshot({
          type: "png",
          omitBackground: true,
          scale: "device",
        });
        const buffer = await optimizePng(raw, sharp);
        for (const target of targets) {
          await mkdir(dirname(target), { recursive: true });
          await writeFile(target, buffer);
        }
        process.stdout.write(`rendered ${spec.id} @${scale}x (${buffer.length} B) -> ${targets.length} file(s)\n`);
      }

      await context.close();
    }
  } finally {
    await browser.close();
    server.close();
  }
}

/** Runs either the local preview server or the full Playwright render pipeline. */
async function main() {
  const options = parseArgs(process.argv.slice(2));
  if (options.serve) {
    const { url } = await startServer(options.palette, options.port);
    process.stdout.write(`ASSET_SERVER_URL=${url}\n`);
    return;
  }
  await renderWithPlaywright(options);
}

main().catch((error) => {
  process.stderr.write(`${error.stack ?? error}\n`);
  process.exit(1);
});
