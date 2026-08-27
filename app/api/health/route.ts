import { parseBaseEnv } from "@/src/shared/env";

export async function GET() {
  const env = parseBaseEnv(process.env);

  return Response.json({
    status: "ok" as const,
    version: env.APP_VERSION,
  });
}
