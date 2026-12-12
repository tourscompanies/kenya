import { mkdir, readFile } from "node:fs/promises";
import path from "node:path";
import sharp from "sharp";
import { gunzipSync } from "node:zlib";

const publicDir = path.join(process.cwd(), "public");
const manifestPath = path.join(process.cwd(), "scripts", "company-image-atlas-manifest.json");
const manifest = await readFile(`${manifestPath}.gz`);
const assets = JSON.parse(gunzipSync(manifest).toString("utf8"));

sharp.concurrency(1);
for (const asset of assets) {
  const atlasPath = path.join(publicDir, asset.atlas);
  const outputPath = path.join(publicDir, "company-assets", asset.filename);
  await mkdir(path.dirname(outputPath), { recursive: true });
  await sharp(atlasPath)
    .extract({
      left: (asset.index % asset.columns) * asset.cellWidth,
      top: Math.floor(asset.index / asset.columns) * asset.cellHeight,
      width: asset.cellWidth,
      height: asset.cellHeight,
    })
    .webp({ quality: asset.kind === "logo" ? 88 : 90, effort: 4 })
    .toFile(outputPath);
}

console.log(`Built ${assets.length} self-hosted company images from atlas files.`);
