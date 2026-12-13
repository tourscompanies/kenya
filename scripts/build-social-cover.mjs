import { copyFile } from "node:fs/promises";
import path from "node:path";
import sharp from "sharp";

// Generate standard Next.js file-based metadata images, using the owner-approved safari photo.
// JPEG at 1200 × 630 is widely supported by social-sharing crawlers.
const source = path.join(process.cwd(), "public", "hero", "hero-safari-1440.webp");
const appDir = path.join(process.cwd(), "src", "app");
const og = path.join(appDir, "opengraph-image.jpg");
await sharp(source).resize(1200, 630, { fit: "cover", position: "centre" }).jpeg({ quality: 88, mozjpeg: true }).toFile(og);
await copyFile(og, path.join(appDir, "twitter-image.jpg"));
console.log("Generated safari Open Graph and Twitter sharing cover (1200 × 630).");
