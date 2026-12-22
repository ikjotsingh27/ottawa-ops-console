// Builds the published site: site/ is copied to dist/ and its JavaScript is bundled.
// site/ itself runs without this step, so it can be opened with any local web server.
// Usage: npx --yes --package=esbuild@0.28.2 -- node scripts/build.mjs
import { cpSync, rmSync, mkdirSync } from "node:fs";
import { execFileSync } from "node:child_process";

rmSync("dist", { recursive: true, force: true });
cpSync("site", "dist", { recursive: true, filter: (p) => !/^site\/assets\/(js|css)/.test(p.replaceAll("\\", "/")) });
mkdirSync("dist/assets/js", { recursive: true });
execFileSync("esbuild", ["site/assets/js/app.js", "--bundle", "--splitting", "--format=esm", "--minify", "--target=es2022", "--outdir=dist/assets/js", "--chunk-names=c-[hash]"], { stdio: "inherit" });
execFileSync("esbuild", ["site/assets/css/tokens.css", "site/assets/css/base.css", "site/assets/css/components.css", "site/assets/css/views.css", "--minify", "--outdir=dist/assets/css"], { stdio: "inherit" });
