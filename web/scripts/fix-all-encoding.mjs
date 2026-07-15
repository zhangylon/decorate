import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");

const targetedFixes = [
  {
    file: "src/app/app/settings/page.tsx",
    replacements: [[/\?\?\?\?\s*\n\s*<\/Button>/, "退出登录\n            </Button>"]],
  },
  {
    file: "src/app/app/phases/page.tsx",
    replacements: [
      ["节点验收?", "节点验收"],
      [/\?\?\?\?\?\s*\n\s*<\/Link>/, "甘特图视图\n        </Link>"],
    ],
  },
  {
    file: "src/app/app/gantt/page.tsx",
    replacements: [[/\?\?\?\?\s*\n\s*<\/Link>/, "编辑排期\n        </Link>"]],
  },
  {
    file: "src/app/app/procurement/import/page.tsx",
    replacements: [[/\?\?\?\?\s*\n\s*<\/Button>/, "确认导入\n            </Button>"]],
  },
];

for (const { file, replacements } of targetedFixes) {
  const fullPath = path.join(root, file);
  let content = fs.readFileSync(fullPath, "utf8");
  for (const [from, to] of replacements) {
    content =
      typeof from === "string"
        ? content.replace(from, to)
        : content.replace(from, to);
  }
  fs.writeFileSync(fullPath, content, "utf8");
  console.log("fixed:", file);
}

function walk(dir, files = []) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      if (entry.name !== "node_modules" && entry.name !== "generated") {
        walk(full, files);
      }
    } else if (/\.(tsx|ts|jsx|js)$/.test(entry.name)) {
      files.push(full);
    }
  }
  return files;
}

const suspicious = [];
for (const file of walk(path.join(root, "src"))) {
  const rel = path.relative(root, file);
  if (rel.includes("scripts" + path.sep)) continue;
  const lines = fs.readFileSync(file, "utf8").split("\n");
  lines.forEach((line, i) => {
    if (/^\s*\?+\s*,?\s*$/.test(line)) {
      suspicious.push(`${rel}:${i + 1}: ${line.trim()}`);
    }
    if (/>\s*\?{2,}\s*</.test(line)) {
      suspicious.push(`${rel}:${i + 1}: ${line.trim()}`);
    }
    if (/["'`]\?{3,}["'`]/.test(line) && !line.includes("??")) {
      suspicious.push(`${rel}:${i + 1}: ${line.trim()}`);
    }
  });
}

if (suspicious.length === 0) {
  console.log("scan: no suspicious question-mark lines in src/");
} else {
  console.log("scan: suspicious lines:");
  for (const s of suspicious) console.log(" ", s);
}
