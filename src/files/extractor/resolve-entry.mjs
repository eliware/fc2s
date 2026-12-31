import path from "node:path";

export default function resolveEntry(output, entryName) {
  const root = path.resolve(output);
  const target = path.resolve(output, entryName);
  if (
    entryName.includes("\\") ||
    path.isAbsolute(entryName) ||
    (target !== root && !target.startsWith(root + path.sep))
  ) {
    throw new Error("Unsafe ZIP path");
  }
  return target;
}
