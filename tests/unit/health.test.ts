import { afterEach, describe, expect, it } from "vitest";

import { GET } from "@/app/api/health/route";

describe("GET /api/health", () => {
  afterEach(() => {
    delete process.env.APP_VERSION;
  });
  it("returns service status without configuration secrets", async () => {
    const response = await GET();

    expect(response.status).toBe(200);
    await expect(response.json()).resolves.toEqual({
      status: "ok",
      version: "test",
    });
  });

  it("reports the deployed application version when configured", async () => {
    process.env.APP_VERSION = "2026.09.1";

    const response = await GET();

    expect(response.headers.get("content-type")).toContain("application/json");
    await expect(response.json()).resolves.toEqual({
      status: "ok",
      version: "2026.09.1",
    });
  });
});
