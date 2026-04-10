import { getSession } from "@/server/meditation/file-session-store";
import { confirmMediaGeneration } from "@/server/meditation/session-orchestrator";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type RouteContext = {
  params: Promise<{ id: string }> | { id: string };
};

export async function POST(_request: Request, context: RouteContext) {
  const { id } = await Promise.resolve(context.params);

  try {
    const session = await getSession(id);

    if (session.status !== "script_ready") {
      return Response.json({ error: "invalid_status" }, { status: 409 });
    }

    const updated = await confirmMediaGeneration(id);
    return Response.json({ id: updated.id, status: updated.status }, { status: 202 });
  } catch {
    return Response.json({ error: "session_not_found" }, { status: 404 });
  }
}

