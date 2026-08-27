export async function GET() {
  return Response.json({
    status: "ok" as const,
    version: process.env.APP_VERSION ?? "test",
  });
}
