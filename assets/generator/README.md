# Brand Asset Generator

Renders all Mek GitHub banners, social preview, org avatar, hero popover, and feature illustrations from one HTML/CSS template and palette file. PNGs over 300 KiB are compressed with `sharp`. Images with alpha use lossless compression, and opaque images use palette quantization.

```sh
npm ci
npm run render -- --palette palette-tricolor.css --out-org ../.. --out-app /path/to/mek/.github/assets
```

If Playwright's Chromium is stored elsewhere, pass `CHROMIUM_PATH=/path/to/chromium` or install it with `npx playwright-core install chromium`.
