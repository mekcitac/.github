# GitHub artwork and README generator

The generator writes both repositories' GitHub artwork and the rendered READMEs. It uses headless Playwright Chromium for the brand art and Mek's SwiftUI offscreen renderer for app images. Popover previews use the native window surface and export its shadow over transparency. The signing picture comes from the offscreen signing renderer. Its export rounds the window edge and keeps the shadows transparent. The phone image crops the original bitmap to the controls before framing it.

## Refresh both repositories

Install the locked tools once from this directory.

```sh
npm ci
npx playwright-core install chromium
```

Run this command on a Mac with the app checkout and its current UI sources.

```sh
npm run render -- --app /path/to/mek
```

The command uses the app's existing XCFramework or builds it when absent. It then builds and runs the app test binary in preview mode. It never launches or installs Mek. Build artifacts stay in the app checkout's `build/` and `target/` paths. Set `CHROMIUM_PATH` to use an existing Playwright Chromium executable.

Use a preview checkout with the approved health insurance display. If it is separate from the README checkout, pass `--preview-app /path/to/preview-worktree`. To reuse a transparent native render, pass `--popover-dir /path/to/popover` with its `light` and `dark` subdirectories.

## GitHub release state

`MEK_GITHUB_STATE` defaults to `now`. Use `launch` once the installer, Homebrew tap, website and docs are publicly reachable. A full render switches both the copy and the social previews. The launch previews include the site and docs addresses.

Set `MEK_SIGNING_LIVE=1` and `MEK_PORTALS_LIVE=1` separately when those features ship. For signing, export the four native inputs with the test binary from the signing checkout. Keep the capture directory outside the public profile repository.

```sh
MEK_SIGNING_ALL_LOCALES=1 /path/to/signing/build/swift-app-tests \
  --render-signing-window /path/to/captures
MEK_GITHUB_STATE=launch MEK_SIGNING_LIVE=1 MEK_PORTALS_LIVE=1 \
  npm run render -- --app /path/to/mek --signing-dir /path/to/captures/single
```

`--signing-dir` takes the `03-one_{sr-Latn,en}_{light,dark}.png` captures. The generator makes the desktop and phone images from those files. It clears signing images from the public profile output whenever signing is off.

For a public Mac App Store listing, set `MEK_MAS_LIVE=1` and the full `MEK_MAS_URL`. The existing App Store badge artwork is reused.

Edit the marked sections in [`profile-readme.md.in`](profile-readme.md.in) and the app's `.github/docs/README.*.md.in` templates. Use `--docs-only` to refresh copy within the current state. With signing on, this mode needs the assets from a full signing render. Use `--out-org` and `--out-app` to write a review copy to a separate profile root and app `.github/assets` path.
