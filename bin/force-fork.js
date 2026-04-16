#!/usr/bin/env node

const fs = require("fs");
const path = require("path");
const crypto = require("crypto");

const projectSlug = process
  .cwd()
  .replace(/\//g, "-")
  .replace(/\\/g, "-")
  .replace(/:/g, "");
const projectDir = path.join(
  process.env.HOME || process.env.USERPROFILE,
  ".claude",
  "projects",
  projectSlug,
);

if (!fs.existsSync(projectDir)) {
  console.error(`No project dir: ${projectDir}`);
  process.exit(1);
}

let oldId = process.argv[2];
if (!oldId) {
  // Pick most recently modified .jsonl
  const jsonls = fs
    .readdirSync(projectDir)
    .filter((f) => f.endsWith(".jsonl"))
    .map((f) => ({
      name: f,
      mtime: fs.statSync(path.join(projectDir, f)).mtimeMs,
    }))
    .sort((a, b) => b.mtime - a.mtime);

  if (jsonls.length === 0) {
    console.error(`No .jsonl files in ${projectDir}`);
    process.exit(1);
  }
  oldId = jsonls[0].name.replace(/\.jsonl$/, "");
}

const oldJsonl = path.join(projectDir, `${oldId}.jsonl`);
if (!fs.existsSync(oldJsonl)) {
  console.error(`Not found: ${oldJsonl}`);
  process.exit(1);
}

const newId = crypto.randomUUID();
const newJsonl = path.join(projectDir, `${newId}.jsonl`);

const size = (fs.statSync(oldJsonl).size / 1024).toFixed(0);
console.log(`Forking ${oldId} -> ${newId}`);
console.log(`Size:   ${size}K`);

// Copy and rewrite the JSONL
let content = fs.readFileSync(oldJsonl, "utf-8");
content = content.replaceAll(oldId, newId);
fs.writeFileSync(newJsonl, content);

// Copy and rewrite the companion folder (subagents, tool-results)
const oldDir = path.join(projectDir, oldId);
if (fs.existsSync(oldDir)) {
  const newDir = path.join(projectDir, newId);
  copyDirSync(oldDir, newDir);

  // Rewrite session id inside subagent .jsonl files
  rewriteJsonlFiles(newDir, oldId, newId);
}

console.log();
console.log("Done. Resume with:");
console.log(`  claude --resume ${newId}`);

function copyDirSync(src, dest) {
  fs.mkdirSync(dest, { recursive: true });
  for (const entry of fs.readdirSync(src, { withFileTypes: true })) {
    const srcPath = path.join(src, entry.name);
    const destPath = path.join(dest, entry.name);
    if (entry.isDirectory()) {
      copyDirSync(srcPath, destPath);
    } else {
      fs.copyFileSync(srcPath, destPath);
    }
  }
}

function rewriteJsonlFiles(dir, oldStr, newStr) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      rewriteJsonlFiles(fullPath, oldStr, newStr);
    } else if (entry.name.endsWith(".jsonl")) {
      let data = fs.readFileSync(fullPath, "utf-8");
      data = data.replaceAll(oldStr, newStr);
      fs.writeFileSync(fullPath, data);
    }
  }
}
