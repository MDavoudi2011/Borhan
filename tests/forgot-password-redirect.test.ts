import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { describe, it } from "node:test";

function read(relativePath: string): string {
  return readFileSync(path.resolve(process.cwd(), relativePath), "utf8");
}

describe("legacy forgot-password redirect", () => {
  it("is configured as a 307 redirect and no longer rendered per-request", () => {
    const config = read("next.config.ts");
    assert.match(
      config,
      /source: "\/forgot-password",\s*destination: "\/login\?view=forgot",\s*permanent: false/
    );
    assert.equal(
      existsSync(
        path.resolve(
          process.cwd(),
          "src/app/(marketing)/forgot-password/page.tsx"
        )
      ),
      false
    );
  });
});
