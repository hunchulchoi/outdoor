import { describe, expect, it } from "vitest";

import { parseBaseEnv } from "@/src/shared/env";

describe("base environment", () => {
  it("provides deterministic test defaults", () => {
    expect(parseBaseEnv({ NODE_ENV: "test" })).toEqual({
      APP_VERSION: "test",
      NODE_ENV: "test",
    });
  });

  it("rejects an invalid Node environment", () => {
    expect(() => parseBaseEnv({ NODE_ENV: "preview" })).toThrow();
  });

  it("requires an explicit application version in production", () => {
    expect(() => parseBaseEnv({ NODE_ENV: "production" })).toThrow();
    expect(parseBaseEnv({ NODE_ENV: "production", APP_VERSION: "2026.09.1" }))
      .toEqual({ NODE_ENV: "production", APP_VERSION: "2026.09.1" });
  });
});
