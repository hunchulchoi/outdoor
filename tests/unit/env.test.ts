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
});
