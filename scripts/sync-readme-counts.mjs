#!/usr/bin/env node
/**
 * Syncs exact published Skill count into README.md & README_zh.md badges and copy.
 */
import fs from "node:fs";
import path from "node:path";

const ROOT = process.cwd();
const SKILLS_DIR = path.join(ROOT, "skills");

const skillCount = fs
  .readdirSync(SKILLS_DIR, { withFileTypes: true })
  .filter(
    (d) => d.isDirectory() && fs.existsSync(path.join(SKILLS_DIR, d.name, "SKILL.md")),
  ).length;

for (const fileName of ["README.md", "README_zh.md"]) {
  const filePath = path.join(ROOT, fileName);
  if (!fs.existsSync(filePath)) continue;
  const before = fs.readFileSync(filePath, "utf8");
  const after = before
    .replace(/badge\/Skills-\d+\+?-orange/g, `badge/Skills-${skillCount}-orange`)
    .replace(/Browse \d+\+? Skills →/g, `Browse ${skillCount} Skills →`)
    .replace(/浏览全部 \d+\+? 技能 →/g, `浏览全部 ${skillCount} 个技能 →`)
    .replace(/浏览全部 \d+\+? 个技能 →/g, `浏览全部 ${skillCount} 个技能 →`)
    .replace(/manage \d+\+? curated/g, `manage ${skillCount} curated`)
    .replace(/并管理 \d+\+? 个精选/g, `并管理 ${skillCount} 个精选`)
    .replace(/All \d+\+? skills under/g, `All ${skillCount} skills under`)
    .replace(/目录下的 \d+\+? 个技能/g, `目录下的 ${skillCount} 个技能`)
    .replace(/List all \d+\+? skills/g, `List all ${skillCount} skills`)
    .replace(/获取全部 \d+\+? 技能列表/g, `获取全部 ${skillCount} 个技能列表`);

  if (after !== before) {
    fs.writeFileSync(filePath, after, "utf8");
    console.log(`[sync-readme] Updated ${fileName} -> ${skillCount} skills`);
  }
}
