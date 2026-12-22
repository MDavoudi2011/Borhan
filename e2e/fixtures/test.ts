/**
 * Playwright test base: resets the mock Supabase state before every test,
 * optionally seeds an authenticated role, and exposes failure/seed controls.
 */
import { test as base, expect, type APIRequestContext } from "@playwright/test";
import { storageStateFor } from "./auth";
import { MOCK_SUPABASE_URL, type FixtureRole } from "./data";

export interface FailureRule {
  match: string;
  method?: string;
  status?: number;
  body?: unknown;
  abort?: boolean;
  delayMs?: number;
  times?: number;
}

export interface MockControl {
  fail(rule: FailureRule): Promise<void>;
  clearFailures(): Promise<void>;
  seed(body: unknown): Promise<void>;
  state(): Promise<any>;
  calls(): Promise<any[]>;
  reset(scenario?: "default" | "empty"): Promise<void>;
}

export type TestRole = FixtureRole | "guest";

interface Fixtures {
  role: TestRole;
  scenario: "default" | "empty";
  mock: MockControl;
  page: import("@playwright/test").Page;
}

export const test = base.extend<Fixtures>({
  role: ["guest", { option: true }],
  scenario: ["default", { option: true }],

  mock: async ({ request, role, scenario }, provide) => {
    void role;
    const control = createMockControl(request);
    await control.reset(scenario);
    await provide(control);
  },

  page: async ({ page, mock, role }, provide) => {
    void mock;
    if (role !== "guest") {
      await page.context().addCookies(storageStateFor(role).cookies);
    }
    await provide(page);
  },
});

function createMockControl(request: APIRequestContext): MockControl {
  return {
    async fail(rule) {
      const res = await request.post(`${MOCK_SUPABASE_URL}/__mock/failures`, {
        data: rule,
      });
      if (!res.ok()) throw new Error(`mock fail setup failed: ${res.status()}`);
    },
    async clearFailures() {
      await request.delete(`${MOCK_SUPABASE_URL}/__mock/failures`);
    },
    async seed(body) {
      const res = await request.post(`${MOCK_SUPABASE_URL}/__mock/seed`, {
        data: body,
      });
      if (!res.ok()) throw new Error(`mock seed failed: ${res.status()}`);
    },
    async state() {
      const res = await request.get(`${MOCK_SUPABASE_URL}/__mock/state`);
      return res.json();
    },
    async calls() {
      const res = await request.get(`${MOCK_SUPABASE_URL}/__mock/calls`);
      const payload = await res.json();
      return payload.calls ?? [];
    },
    async reset(scenario = "default") {
      const res = await request.post(`${MOCK_SUPABASE_URL}/__mock/reset`, {
        data: { scenario },
      });
      if (!res.ok()) throw new Error(`mock reset failed: ${res.status()}`);
    },
  };
}

export { expect };
