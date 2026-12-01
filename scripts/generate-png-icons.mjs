import sharp from "sharp";
import fs from "fs";
import path from "path";

const sizes = [72, 96, 128, 144, 152, 192, 384, 512];
const logoMark = fs.readFileSync("public/favicon.svg");
const outputDir = "public/icons";

if (!fs.existsSync(outputDir)) {
  fs.mkdirSync(outputDir, { recursive: true });
}

for (const size of sizes) {
  await sharp(logoMark)
    .resize(size, size, { fit: "contain" })
    .png()
    .toFile(path.join(outputDir, `icon-${size}x${size}.png`));
}

await sharp(logoMark)
  .resize(410, 410, { fit: "contain" })
  .extend({
    top: 51,
    bottom: 51,
    left: 51,
    right: 51,
    background: "#F2F4FA",
  })
  .png()
  .toFile(path.join(outputDir, "maskable-icon-512x512.png"));

console.log("Generated ZicZo AI app icons.");
