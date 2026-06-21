import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";

const root = process.cwd();
const rawDir = path.join(root, "data/raw");
const outputDir = path.join(rawDir, "hanzi-writer-data");
const candidates = [
  path.join(rawDir, "hanzi-writer-data-2.0.1.tgz"),
  path.join(rawDir, "hanzi-writer-data.tgz"),
];
const archive = candidates.find((file) => fs.existsSync(file));

if (!archive) {
  console.error("Missing hanzi-writer-data archive. Save it as data/raw/hanzi-writer-data-2.0.1.tgz or data/raw/hanzi-writer-data.tgz.");
  process.exit(1);
}

fs.mkdirSync(outputDir, { recursive: true });
execFileSync("tar", ["-xzf", archive, "-C", outputDir, "--strip-components", "1"], { stdio: "inherit" });
console.log(`Unpacked ${path.relative(root, archive)} to ${path.relative(root, outputDir)}`);
