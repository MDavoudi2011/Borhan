import assert from "node:assert/strict";
import { afterEach, beforeEach, describe, it } from "node:test";
import { isAuthorizedCronRequest } from "@/lib/cron/auth";

const originalSecret = process.env.CRON_SECRET;
const originalConsoleError = console.error;

function setSecret(value: string | undefined): void {
  if (value === undefined) {
    delete process.env.CRON_SECRET;
  } else {
    process.env.CRON_SECRET = value;
  }
}

function cronRequest(authorization?: string): Request {
  return new Request("http://localhost/api/cron/daily-challenge", {
    headers: authorization ? { authorization } : undefined,
  });
}

describe("isAuthorizedCronRequest", () => {
  beforeEach(() => {
    console.error = () => {};
  });

  afterEach(() => {
    console.error = originalConsoleError;
    setSecret(originalSecret);
  });

  it("rejects requests when CRON_SECRET is not configured", () => {
    setSecret(undefined);
    assert.equal(isAuthorizedCronRequest(cronRequest("Bearer anything")), false);
  });

  it("accepts an exact matching bearer token", () => {
    setSecret("super-secret-token");
    assert.equal(
      isAuthorizedCronRequest(cronRequest("Bearer super-secret-token")),
      true
    );
  });

  it("rejects missing, malformed and wrong bearer tokens", () => {
    setSecret("super-secret-token");
    assert.equal(isAuthorizedCronRequest(cronRequest()), false);
    assert.equal(isAuthorizedCronRequest(cronRequest("Basic super-secret-token")), false);
    assert.equal(isAuthorizedCronRequest(cronRequest("Bearer wrong-token")), false);
    assert.equal(isAuthorizedCronRequest(cronRequest("Bearer super-secret-token-x")), false);
  });
});
