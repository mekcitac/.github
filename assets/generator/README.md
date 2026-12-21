# Brand Asset Generator

Renders all Mek GitHub banners, org avatar, hero popover, feature illustrations, guideline banners and workflow strips, and per-repository social previews from one HTML/CSS template and palette file. PNGs over 300 KiB are compressed with `sharp`. Images with alpha use lossless compression, and opaque images use palette quantization.

Generated outputs:

- Org profile and brand assets in `profile/assets/`, `assets/org-avatar.png`, and `assets/social-preview.png`
- Guideline header banners and 3-step workflow strips in `assets/guidelines/` (and in the app repo's `.github/assets/` when `--out-app` is passed). The `CONTRIBUTING.md` workflow strip has separate org and app variants to match each guide.
- Per-repository 1280×640 social previews in `assets/social/mek.png`, `assets/social/docs.png`, `assets/social/mekcitac.rs.png`, and `assets/social/.github.png`

```sh
npm ci
npm run render -- --palette palette-tricolor.css --out-org ../.. --out-app /path/to/mek/.github/assets
```

Omit `--out-app` to regenerate only the `mekcitac/.github` outputs.

If Playwright's Chromium is stored elsewhere, pass `CHROMIUM_PATH=/path/to/chromium` or install it with `npx playwright-core install chromium`.
