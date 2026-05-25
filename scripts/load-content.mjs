import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const viewerRoot = path.resolve(__dirname, "..");
const repoRoot = path.resolve(__dirname, "../../..");
const outputPath = path.resolve(viewerRoot, "src/generated/content.json");
const publicLogosDir = path.resolve(viewerRoot, "public/logos");
const sourceLogosDir = path.resolve(repoRoot, "02-brand-system/assets/logos");

const includeEntries = [
  "02-brand-system",
  "03-website",
  "04-microsite",
  "06-decisions",
  "PROJECT.md"
];

const excludedDirectories = new Set([
  ".git",
  "node_modules",
  "dist",
  "build",
  ".vite"
]);

function toPosix(value) {
  return value.split(path.sep).join("/");
}

function extractTitle(markdown, fallback) {
  const line = markdown.split(/\r?\n/).find((row) => row.startsWith("# "));
  return line ? line.replace(/^#\s+/, "").trim() : fallback;
}

function extractHeadings(markdown) {
  return markdown
    .split(/\r?\n/)
    .filter((line) => /^#{1,6}\s+/.test(line))
    .map((line) => line.replace(/^#{1,6}\s+/, "").trim());
}

async function pathExists(absPath) {
  try {
    await fs.access(absPath);
    return true;
  } catch {
    return false;
  }
}

async function canReadProjectSources() {
  const requiredSourcePaths = [
    ...includeEntries.map((entry) => path.resolve(repoRoot, entry)),
    sourceLogosDir
  ];
  const missing = [];

  for (const sourcePath of requiredSourcePaths) {
    if (!(await pathExists(sourcePath))) {
      missing.push(toPosix(path.relative(repoRoot, sourcePath)));
    }
  }

  if (missing.length === 0) {
    return true;
  }

  console.warn(
    [
      "Content sources were not found, so existing bundled content was left unchanged.",
      `Expected full project root: ${toPosix(repoRoot)}`,
      `Missing: ${missing.join(", ")}`,
      "Run this script only from the full Purity Health project tree when refreshing src/generated/content.json and public/logos/."
    ].join("\n")
  );
  return false;
}

async function collectMarkdownFiles(absPath, relativePath) {
  const stats = await fs.stat(absPath);
  if (stats.isFile()) {
    return relativePath.endsWith(".md") ? [relativePath] : [];
  }

  const entries = await fs.readdir(absPath, { withFileTypes: true });
  const all = [];

  for (const entry of entries) {
    if (excludedDirectories.has(entry.name)) continue;
    if (entry.name === ".DS_Store") continue;

    const entryAbsPath = path.join(absPath, entry.name);
    const entryRelPath = path.join(relativePath, entry.name);
    const entryRelPathPosix = toPosix(entryRelPath);

    if (entryRelPathPosix.startsWith("07-scratch/")) continue;
    if (!entryRelPathPosix.endsWith(".md") && entry.isFile()) continue;

    if (entry.isDirectory()) {
      const nested = await collectMarkdownFiles(entryAbsPath, entryRelPath);
      all.push(...nested);
    } else if (entry.isFile() && entryRelPathPosix.endsWith(".md")) {
      all.push(entryRelPathPosix);
    }
  }

  return all;
}

async function run() {
  if (!(await canReadProjectSources())) {
    return;
  }

  const fileSet = new Set();

  for (const includeEntry of includeEntries) {
    const absPath = path.resolve(repoRoot, includeEntry);
    const relPath = toPosix(path.relative(repoRoot, absPath));

    try {
      const files = await collectMarkdownFiles(absPath, relPath);
      for (const filePath of files) {
        fileSet.add(filePath);
      }
    } catch (error) {
      if (error && error.code === "ENOENT") {
        continue;
      }
      throw error;
    }
  }

  const sortedPaths = Array.from(fileSet).sort((a, b) =>
    a.localeCompare(b, "en")
  );

  const documents = [];
  for (const filePath of sortedPaths) {
    const absPath = path.resolve(repoRoot, filePath);
    const content = await fs.readFile(absPath, "utf8");
    const fileName = path.basename(filePath);
    const folderRaw = path.dirname(filePath);
    const folder = folderRaw === "." ? "root" : toPosix(folderRaw);

    documents.push({
      id: filePath,
      path: filePath,
      folder,
      fileName,
      title: extractTitle(content, fileName),
      headings: extractHeadings(content),
      content
    });
  }

  const logoAssets = await collectLogoAssets();

  const payload = {
    generatedAt: new Date().toISOString(),
    sourceRoot: toPosix(repoRoot),
    documents,
    logoAssets
  };

  await fs.mkdir(path.dirname(outputPath), { recursive: true });
  await fs.writeFile(outputPath, `${JSON.stringify(payload, null, 2)}\n`, "utf8");
  console.log(
    `Generated ${documents.length} markdown documents and ${logoAssets.length} logo assets.`
  );
}

async function collectLogoAssets() {
  try {
    await fs.access(sourceLogosDir);
  } catch {
    return [];
  }

  // Mirror the full logos tree into the viewer's public directory so Vite
  // serves each file at /logos/<group>/<filename>. We overwrite files in
  // place (no pre-clean — sandboxed / mounted filesystems refuse
  // recursive directory removal) and then prune any file in public/logos
  // that is no longer present in source. Handles renames and deletions.
  await fs.mkdir(publicLogosDir, { recursive: true });

  /** Relative POSIX paths (relative to publicLogosDir) of files we just
   *  copied from source. Anything in public that is NOT in this set is
   *  stale and gets removed. */
  const copied = new Set();

  async function copyTree(srcDir, dstDir, relPath = "") {
    await fs.mkdir(dstDir, { recursive: true });
    const entries = await fs.readdir(srcDir, { withFileTypes: true });
    for (const entry of entries) {
      if (entry.name === ".DS_Store") continue;
      const srcPath = path.join(srcDir, entry.name);
      const dstPath = path.join(dstDir, entry.name);
      const entryRel = relPath ? `${relPath}/${entry.name}` : entry.name;
      if (entry.isDirectory()) {
        await copyTree(srcPath, dstPath, entryRel);
      } else if (entry.isFile()) {
        await fs.copyFile(srcPath, dstPath);
        copied.add(entryRel);
      }
    }
  }
  await copyTree(sourceLogosDir, publicLogosDir);

  async function pruneStale(dir, relPath = "") {
    const entries = await fs.readdir(dir, { withFileTypes: true });
    for (const entry of entries) {
      if (entry.name === ".DS_Store") continue;
      const entryPath = path.join(dir, entry.name);
      const entryRel = relPath ? `${relPath}/${entry.name}` : entry.name;
      if (entry.isDirectory()) {
        await pruneStale(entryPath, entryRel);
        // Try to remove now-empty directories, but tolerate refusal on
        // mounted/sandboxed filesystems.
        try {
          await fs.rmdir(entryPath);
        } catch {
          /* directory not empty or permission denied — leave it */
        }
      } else if (entry.isFile() && !copied.has(entryRel)) {
        try {
          await fs.unlink(entryPath);
          console.log(`Pruned stale logo asset: ${entryRel}`);
        } catch (error) {
          console.warn(
            `Could not prune stale asset ${entryRel}:`,
            error && error.message ? error.message : error
          );
        }
      }
    }
  }
  await pruneStale(publicLogosDir);

  // Walk the now-mirrored tree and build an asset list that groups each
  // basename's SVG + PNG (when both exist), inlining the SVG text.
  const assets = [];
  const groups = await fs.readdir(publicLogosDir, { withFileTypes: true });
  for (const group of groups) {
    if (!group.isDirectory()) continue;
    const groupDir = path.join(publicLogosDir, group.name);
    const files = await fs.readdir(groupDir);

    // Group by filename-without-extension
    const baseMap = new Map();
    for (const file of files) {
      const ext = path.extname(file).toLowerCase();
      if (ext !== ".svg" && ext !== ".png") continue;
      const base = file.slice(0, -ext.length);
      if (!baseMap.has(base)) baseMap.set(base, {});
      baseMap.get(base)[ext.slice(1)] = file;
    }

    for (const [base, pair] of baseMap) {
      const svgFile = pair.svg;
      const pngFile = pair.png;
      const svgUrl = svgFile ? `/logos/${group.name}/${svgFile}` : null;
      const pngUrl = pngFile ? `/logos/${group.name}/${pngFile}` : null;
      let svgSource = null;
      if (svgFile) {
        svgSource = await fs.readFile(
          path.join(groupDir, svgFile),
          "utf8"
        );
      }

      assets.push({
        id: `${group.name}/${base}`,
        group: group.name,
        base,
        svgFileName: svgFile ?? null,
        pngFileName: pngFile ?? null,
        svgUrl,
        pngUrl,
        svgSource
      });
    }
  }

  assets.sort((a, b) => a.id.localeCompare(b.id, "en"));
  return assets;
}

run().catch((error) => {
  console.error(error);
  process.exit(1);
});
