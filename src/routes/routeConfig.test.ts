import { describe, expect, it } from "vitest";
import { protectedRoutes } from "./routeConfig";

describe("platform settings routes", () => {
  it("keeps every settings page behind the admin guard", () => {
    const settingsRoutes = protectedRoutes.filter(
      (route) => route.path === "/settings" || route.path === "/admin/settings"
    );

    expect(settingsRoutes.map((route) => route.path).sort()).toEqual(["/admin/settings", "/settings"]);
    for (const route of settingsRoutes) {
      expect(route.allowedRoles).toEqual(["admin"]);
    }
  });
});
