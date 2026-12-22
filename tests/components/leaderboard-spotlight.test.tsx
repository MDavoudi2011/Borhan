import assert from "node:assert/strict";
import { afterEach, describe, it } from "node:test";
import React from "react";
import { LeaderboardSpotlight } from "@/components/leaderboard/leaderboard-spotlight";
import { cleanup, render, textOf } from "../helpers/render";

afterEach(() => {
  cleanup();
});

describe("LeaderboardSpotlight", () => {
  it("renders guest call to action linking to login", () => {
    (globalThis as unknown as Record<string, unknown>).self = globalThis;
    const { getByRole } = render(
      React.createElement(LeaderboardSpotlight, {
        isAuthenticated: false,
        entry: null,
        fallbackName: null,
        fallbackAvatar: null,
        fallbackXp: 0,
        fallbackStreak: 0,
        fallbackReputation: 0,
      })
    );
    assert.ok(textOf(getByRole("heading", { name: "جایگاه خود را ثبت کنید" })));
    const cta = getByRole("button", { name: "ورود / ثبت‌نام" });
    assert.equal(cta.getAttribute("href"), "/login");
  });

  it("renders authenticated rank, display name and Persian metrics", () => {
    const { getByRole } = render(
      React.createElement(LeaderboardSpotlight, {
        isAuthenticated: true,
        entry: {
          user_id: "u1",
          display_name: "سارا محمدی",
          avatar_url: null,
          xp: 420,
          streak: 5,
          reputation: 34,
          posts_count: 1,
          answers_count: 2,
          rank: 4,
        },
        fallbackName: null,
        fallbackAvatar: null,
        fallbackXp: 0,
        fallbackStreak: 0,
        fallbackReputation: 0,
      })
    );
    const spotlight = getByRole("region", { name: "جایگاه فعلی شما" });
    const text = textOf(spotlight);
    assert.match(text, /سارا محمدی/);
    assert.match(text, /۴/);
    assert.match(text, /۴۲۰/);
    assert.match(text, /۳۴/);
  });
});
