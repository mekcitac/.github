import { mkdir, readFile, writeFile } from "node:fs/promises";
import { dirname, join, resolve } from "node:path";

const masLink = /^https:\/\/apps\.apple\.com\/(?:[a-z]{2}\/)?app\/[^/\s"<>?#]+\/id[1-9][0-9]{8,10}\/?(?:[?#][^\s"<>]*)?$/;

export function getRelease(environment = process.env) {
  const state = environment.MEK_GITHUB_STATE ?? "now";
  if (state !== "now" && state !== "launch") {
    throw new Error("MEK_GITHUB_STATE must be now or launch");
  }
  const launch = state === "launch";
  const mas = launch && environment.MEK_MAS_LIVE === "1";
  const masUrl = (environment.MEK_MAS_URL ?? "").trim();
  if (mas && !masLink.test(masUrl)) {
    throw new Error("Set MEK_MAS_URL to the public Mac App Store listing when MEK_MAS_LIVE=1");
  }
  return {
    launch,
    signing: launch && environment.MEK_SIGNING_LIVE === "1",
    portals: launch && environment.MEK_PORTALS_LIVE === "1",
    mas,
    masUrl: masUrl.replaceAll("&", "&amp;"),
  };
}

/** Reads one conditional block at a time so a misplaced marker fails the generation. */
export function selectCopy(source, release) {
  const lines = [];
  let active = null;
  for (const line of source.split("\n")) {
    const start = /^<!-- if (\w+) -->$/.exec(line);
    if (start) {
      if (active !== null || !["launch", "signing", "portals", "mas"].includes(start[1])) {
        throw new Error(`Invalid release block: ${line}`);
      }
      active = start[1];
    } else if (line === "<!-- endif -->") {
      if (active === null) throw new Error("Release block ends without an opening marker");
      active = null;
    } else if (active === null || release[active]) {
      lines.push(line);
    }
  }
  if (active !== null) throw new Error(`Unclosed release block: ${active}`);
  const visible = lines.join("\n").replace(/\n{3,}/g, "\n\n").trimEnd();
  return visible.replaceAll("{{mas-url}}", release.masUrl) + "\n";
}

async function write(path, contents) {
  await mkdir(dirname(path), { recursive: true });
  await writeFile(path, contents);
}

export async function renderReadmes(options, generator, release) {
  const profile = "assets/generator/profile-readme.md.in";
  const readmes = [
    [join(generator, "profile-readme.md.in"), join(options.outOrg, "profile/README.md"), profile],
  ];
  if (options.app) {
    const appOutput = resolve(options.outApp, "../..");
    for (const [locale, readme] of [["sr-Latn", "README.md"], ["en", "README.en.md"]]) {
      const source = `.github/docs/README.${locale}.md.in`;
      readmes.push([join(options.app, source), join(appOutput, readme), source]);
    }
  }
  for (const [source, target, label] of readmes) {
    const header = `<!-- Generated from ${label}. See the GitHub asset generator for release switches. -->\n\n`;
    await write(target, header + selectCopy(await readFile(source, "utf8"), release));
  }
}
