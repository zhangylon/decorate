import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const p = path.join(root, "src/app/app/procurement/import/page.tsx");
let c = fs.readFileSync(p, "utf8");

const labels = ["数量", "单价", "工序", "操作"];
for (const label of labels) {
  c = c.replace('<th className="px-2 py-2">??</th>', `<th className="px-2 py-2">${label}</th>`);
}

fs.writeFileSync(p, c, "utf8");
console.log("fixed table headers");
