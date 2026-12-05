import { existsSync, mkdirSync, statSync, writeFileSync } from "node:fs";
import { dirname, isAbsolute, join, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";

// Anchor: every path decision is rooted at this script's own folder,
// never at the process working directory.
const SCRIPT_DIR = dirname(fileURLToPath(import.meta.url));

// The entry, assembled from clauses so the single sentence stays
// readable in source while the emitted bytes stay fixed.
const CLAUSES: readonly string[] = [
  "The dining room is a grey crater ",
  "with no atmosphere in either sense, ",
  "the cheese course is the floor, ",
  "and the bill arrives by rocket \u2014 ",
  "yet it is the only table I would queue ",
  "behind every astronaut alive to book again.",
];

const ENTRY_TEXT: string = CLAUSES.join("");
const ENTRY_FILE = "entry.txt";
const FALLBACK_OUTPUT = "/output/entry.txt";

function pathIsDirectory(candidate: string): boolean {
  try {
    return existsSync(candidate) && statSync(candidate).isDirectory();
  } catch {
    return false;
  }
}

function asEntryFile(candidate: string): string {
  return pathIsDirectory(candidate) ? join(candidate, ENTRY_FILE) : candidate;
}

function envValue(name: string): string | undefined {
  const raw = process.env[name];
  if (raw === undefined) return undefined;
  const trimmed = raw.trim();
  return trimmed.length > 0 ? trimmed : undefined;
}

function resolveOutputPath(): string {
  const makefunDir = envValue("MAKEFUN_OUTPUT_DIR");
  if (makefunDir !== undefined) {
    return join(makefunDir, ENTRY_FILE);
  }

  const outputPath = envValue("OUTPUT_PATH");
  if (outputPath !== undefined) {
    return asEntryFile(outputPath);
  }

  const cliArg = process.argv[2];
  if (cliArg !== undefined && cliArg.trim().length > 0) {
    const anchored = isAbsolute(cliArg)
      ? cliArg
      : resolve(process.cwd(), cliArg);
    return asEntryFile(anchored);
  }

  return FALLBACK_OUTPUT;
}

function guardOutsideRepo(target: string): string {
  const absolute = resolve(target);
  const repoRoot = resolve(SCRIPT_DIR);
  if (absolute === repoRoot || absolute.startsWith(repoRoot + sep)) {
    throw new Error("Refusing to write the entry inside the repo directory.");
  }
  return absolute;
}

function main(): void {
  const target = guardOutsideRepo(resolveOutputPath());
  mkdirSync(dirname(target), { recursive: true });
  writeFileSync(target, ENTRY_TEXT + "\n", "utf8");
}

main();
