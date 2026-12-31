import { mkdtemp } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";

export default async function tempDir() {
  return mkdtemp(path.join(tmpdir(), "fc2s-"));
}
