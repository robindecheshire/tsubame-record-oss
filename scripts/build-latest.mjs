// Build-time generator: public/data/latest.json
// The home news flow only needs the 6 most recent releases, but it used to
// download the full works.json (484K) at boot to get them. This slices the
// same rows (same shape, same date-descending order the client applied)
// into a ~2K file; works.json itself is now fetched only by the History
// era showcase and the Archive view, both on entry.
import { readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const works = JSON.parse(readFileSync(join(root, "public/data/works.json"), "utf8"));
const sorted = works.slice().sort((a, b) => {
  const da = a[2] || "", db = b[2] || "";
  return da > db ? -1 : da < db ? 1 : 0;
});
const latest = sorted.slice(0, 6);
writeFileSync(join(root, "public/data/latest.json"), JSON.stringify(latest));
console.log(`[latest] wrote ${latest.length} latest releases to public/data/latest.json`);
