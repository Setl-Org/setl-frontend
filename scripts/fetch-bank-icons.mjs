import https from "https";
import fs from "fs";
import path from "path";
import { spawnSync } from "child_process";
import { fileURLToPath } from "url";

const outDir = path.join(
  path.dirname(fileURLToPath(import.meta.url)),
  "../public/banks"
);

function download(url, dest) {
  return new Promise((resolve, reject) => {
    const file = fs.createWriteStream(dest);
    https
      .get(url, (res) => {
        if (res.statusCode >= 300 && res.statusCode < 400 && res.headers.location) {
          file.close();
          fs.unlinkSync(dest);
          download(res.headers.location, dest).then(resolve, reject);
          return;
        }
        res.pipe(file);
        file.on("finish", () => {
          file.close();
          resolve();
        });
      })
      .on("error", reject);
  });
}

const jobs = [
  {
    slug: "raqami",
    url: "https://is1-ssl.mzstatic.com/image/thumb/Purple221/v4/e8/34/48/e834489d-fb7d-bb7d-249a-22b1f1b3d8f6/AppIcon-0-0-1x_U007emarketing-0-8-0-85-220.png/512x512bb.jpg",
  },
  {
    slug: "mashreq",
    url: "https://is1-ssl.mzstatic.com/image/thumb/Purple221/v4/14/0a/af/140aaf81-c6a9-ae35-30fe-11e4b822d5a7/PkAppIcon-1x_U007epad-0-1-85-220-0.png/512x512bb.jpg",
  },
];

for (const { slug, url } of jobs) {
  const tmp = path.join(outDir, `${slug}.src.jpg`);
  const webp = path.join(outDir, `${slug}.webp`);
  await download(url, tmp);
  const py = `
from PIL import Image
im = Image.open(r"${tmp.replace(/\\/g, "/")}").convert("RGB")
im = im.resize((256, 256), Image.Resampling.LANCZOS)
im.save(r"${webp.replace(/\\/g, "/")}", "WEBP", quality=90)
`;
  const result = spawnSync("python", ["-c", py], { encoding: "utf8" });
  if (result.status !== 0) {
    console.error(result.stderr || result.stdout);
    process.exit(1);
  }
  fs.unlinkSync(tmp);
  console.log("wrote", webp);
}
