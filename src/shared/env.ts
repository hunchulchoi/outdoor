import { z } from "zod";

const baseEnvSchema = z.object({
  APP_VERSION: z.string().min(1).default("test"),
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
});

export type BaseEnv = z.infer<typeof baseEnvSchema>;

export function parseBaseEnv(input: Record<string, string | undefined>): BaseEnv {
  return baseEnvSchema.parse(input);
}

export const baseEnv = parseBaseEnv(process.env);
