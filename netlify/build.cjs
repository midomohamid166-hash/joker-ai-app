// Publish only tracked browser assets, never environment files or server directories.
const fs = require("fs"), path = require("path"), cp = require("child_process");
const out = "netlify-publish";
fs.rmSync(out, { recursive: true, force: true });
fs.mkdirSync(out, { recursive: true });
const files = cp.execFileSync("git", ["ls-files", "-z"], { encoding: "utf8" }).split("\0");
const allowed = /\.(html|css|js|mjs|json|png|jpe?g|webp|gif|svg|ico|woff2?|ttf|mp3|wav|ogg|mp4|webm|glb|gltf|bin|wasm|webmanifest)$/i;
for (const file of files) {
  if (!file || !allowed.test(file) || /(^|\/)(\.|api|netlify|node_modules|tests?|scripts|server|netlify-publish)(\/|$)/i.test(file) || /(^|\/)(package(-lock)?\.json|vercel\.json|.*\.test\.js)$/i.test(file)) continue;
  const dest = path.join(out, file);
  fs.mkdirSync(path.dirname(dest), { recursive: true });
  fs.copyFileSync(file, dest);
}
if (!fs.existsSync(path.join(out, "index.html"))) throw Error("Missing index.html");
