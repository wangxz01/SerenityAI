import { getSession } from "@/server/meditation/file-session-store";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type RouteContext = {
  params: Promise<{ id: string }> | { id: string };
};

export async function GET(_request: Request, context: RouteContext) {
  const { id } = await Promise.resolve(context.params);

  try {
    const session = await getSession(id);
    return Response.json(session);
  } catch {
    return Response.json({ error: "session_not_found" }, { status: 404 });
  }
}

