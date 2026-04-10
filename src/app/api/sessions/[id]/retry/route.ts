import { z } from "zod";

import { retryableStepSchema } from "@/features/meditation/model";
import { retrySessionStep } from "@/server/meditation/session-orchestrator";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type RouteContext = {
  params: Promise<{ id: string }> | { id: string };
};

const retryBodySchema = z.object({
  step: retryableStepSchema,
});

export async function POST(request: Request, context: RouteContext) {
  const { id } = await Promise.resolve(context.params);

  try {
    const body = retryBodySchema.parse(await request.json());
    const session = await retrySessionStep(id, body.step);
    return Response.json({ id: session.id, status: session.status }, { status: 202 });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return Response.json({ error: "invalid_retry_step" }, { status: 400 });
    }

    const message = error instanceof Error ? error.message : "";
    if (message.includes("不可重试")) {
      return Response.json({ error: "invalid_status" }, { status: 409 });
    }

    return Response.json({ error: "session_not_found" }, { status: 404 });
  }
}

