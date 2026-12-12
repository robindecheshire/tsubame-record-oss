// Build-time step: minify the hand-written client scripts in dist/.
// public/scripts/*.js are copied verbatim by Astro, so without this step
// the site ships 204K + 52K of unminified JS. Sources stay readable in
// the repo; only the built output is minified (esbuild, no syntax
// lowering, no source maps).
import { transform } from "esbuild";
import { readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
for (const rel of ["dist/scripts/web-client.js", "dist/scripts/admin-client.js"]) {
  const p = join(root, rel);
  const src = readFileSync(p, "utf8");
  const out = await transform(src, { minify: true, legalComments: "none" });
  writeFileSync(p, out.code);
  console.log(`[minify] ${rel}: ${src.length} -> ${out.code.length} bytes`);
}
