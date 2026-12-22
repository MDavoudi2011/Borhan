import React from "react";
import { render, renderHook, cleanup, act, waitFor } from "@testing-library/react";
import { setupDom } from "../setup/dom";

setupDom();

export { render, renderHook, cleanup, act, waitFor };

export function textOf(element: Element | null): string {
  return element?.textContent?.replace(/\s+/g, " ").trim() ?? "";
}
