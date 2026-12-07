// Deletes dist/ so the next build starts fresh. A Node script rather than `rm -rf` so it works on
// macOS, Linux and Windows (npm runs scripts in cmd.exe there, which has no `rm`).
import { rmSync } from "node:fs";
import { fileURLToPath } from "node:url";

rmSync(fileURLToPath(new URL("../dist", import.meta.url)), { recursive: true, force: true });
