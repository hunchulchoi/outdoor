import { z } from "zod";

const nodeEnvSchema = z.enum(["development", "test", "production"]);
const versionSchema = z.string().trim().min(1);

export type BaseEnv = {
  APP_VERSION: string;
  NODE_ENV: "development" | "test" | "production";
};

export function parseBaseEnv(input: Record<string, string | undefined>): BaseEnv {
  const NODE_ENV = nodeEnvSchema.parse(input.NODE_ENV ?? "development");
  const APP_VERSION = NODE_ENV === "production"
    ? versionSchema.parse(input.APP_VERSION)
    : versionSchema.default("test").parse(input.APP_VERSION);

  return { APP_VERSION, NODE_ENV };
}
