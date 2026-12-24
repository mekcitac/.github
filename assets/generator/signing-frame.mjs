import sharp from "sharp";

function silhouette(width, height, box, color = "#000", opacity = 1) {
  const { x, y, w, h, radius } = box;
  return Buffer.from(
    `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}">
      <rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${radius}" fill="${color}" opacity="${opacity}"/>
    </svg>`,
  );
}

async function windowFrame(capture, theme, mobile = false) {
  const { width, height } = await sharp(capture).metadata();
  const inset = mobile ? 38 : 64;
  const offset = mobile ? 9 : 16;
  const blur = mobile ? 9 : 15;
  const radius = mobile ? 28 : 44;
  const box = { x: 0, y: 0, w: width, h: height, radius };
  const mask = silhouette(width, height, box);
  const window = await sharp(capture)
    .ensureAlpha()
    .composite([{ input: mask, blend: "dest-in" }])
    .png()
    .toBuffer();

  const drop = silhouette(
    width + 2 * inset,
    height + 2 * inset,
    { ...box, x: inset, y: inset + offset },
    theme === "dark" ? "#000" : "#10233b",
    theme === "dark" ? .50 : .22,
  );
  const shadow = await sharp(drop).blur(blur).png().toBuffer();
  return sharp(shadow)
    .composite([{ input: window, left: inset, top: inset }])
    .png({ compressionLevel: 9, adaptiveFiltering: true })
    .toBuffer();
}

/** Adds the window silhouette to the native signing bitmap without redrawing its contents. */
export async function frameSigningCaptures(capture, theme) {
  const { width, height } = await sharp(capture).metadata();
  const controls = await sharp(capture).extract({
    left: Math.round(width * .515),
    top: Math.round(height * .102),
    width: Math.round(width * .468),
    height: Math.round(height * .750),
  }).png().toBuffer();
  return Promise.all([windowFrame(capture, theme), windowFrame(controls, theme, true)]);
}
