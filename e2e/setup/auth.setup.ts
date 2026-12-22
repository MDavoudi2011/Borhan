/**
 * Writes reusable Playwright storage states (no real credentials).
 * The main projects depend on this project so the files exist before tests.
 */
import { test as setup } from "@playwright/test";
import { mkdir } from "node:fs/promises";
import path from "node:path";
import { storageStateFor } from "../fixtures/auth";

const ROLES = ["onboarded", "newUser", "admin", "second"] as const;

for (const role of ROLES) {
  setup(`auth storage state: ${role}`, async () => {
    const dir = path.resolve("e2e", ".auth");
    await mkdir(dir, { recursive: true });
    const file = path.join(dir, `${role}.json`);
    const fs = await import("node:fs/promises");
    await fs.writeFile(file, JSON.stringify(storageStateFor(role), null, 2));
    setup.info().annotations.push({ type: "storageState", description: file });
  });
}
