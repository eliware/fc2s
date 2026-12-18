import path from "node:path";
import { mkdtemp, rename, rm, stat } from "node:fs/promises";
import withCleanup from "../with-cleanup.mjs";

export default async function atomicArchive(output, create, dependencies = {}) {
  const d = { mkdtemp, rename, rm, stat, ...dependencies };
  const directory = await d.mkdtemp(path.join(path.dirname(output), ".fc2s-archive-"));
  const temporary = path.join(directory, path.basename(output));
  await withCleanup(
    async () => {
      await create(temporary);
      if ((await d.stat(temporary)).size === 0) throw new Error("Empty archive");
      await d.rename(temporary, output);
    },
    () => d.rm(directory, { recursive: true, force: true }),
    "Archive creation and temporary cleanup failed",
  );
  return output;
}
