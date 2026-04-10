import { createSessionInputSchema } from "@/features/meditation/model";
import { startScriptGeneration } from "@/server/meditation/session-orchestrator";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const input = createSessionInputSchema.parse(await request.json());
  const session = await startScriptGeneration(input);

  return Response.json({ id: session.id, status: session.status }, { status: 202 });
}

