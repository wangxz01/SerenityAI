"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";

import { confirmSession, retrySession } from "@/features/meditation/api-client";
import { GenerationProgress } from "@/features/meditation/components/generation-progress";
import { ScriptPreviewCard } from "@/features/meditation/components/script-preview-card";
import { useSessionStatus } from "@/features/meditation/use-session-status";

type PreviewScreenProps = {
  id: string;
};

export function PreviewScreen({ id }: PreviewScreenProps) {
  const router = useRouter();
  const { isLoading, session, refreshNow } = useSessionStatus(id, { mode: "preview" });
  const [isMutating, setIsMutating] = useState(false);

  useEffect(() => {
    if (!session) {
      return;
    }

    if (["ready", "partial_ready", "failed"].includes(session.status)) {
      router.replace(`/sessions/${id}`);
    }
  }, [id, router, session]);

  if (isLoading || !session || session.status === "generating_script" || session.status === "generating_media") {
    return <GenerationProgress status={session?.status ?? "generating_script"} />;
  }

  if (session.status !== "script_ready") {
    return <GenerationProgress status={session.status} />;
  }

  return (
    <ScriptPreviewCard
      isMutating={isMutating}
      onBack={() => router.push("/sessions/new")}
      onConfirm={() => {
        setIsMutating(true);
        void confirmSession(id)
          .then(() => {
            router.replace(`/sessions/${id}`);
          })
          .catch(() => {
            void refreshNow();
          })
          .finally(() => {
            setIsMutating(false);
          });
      }}
      onRegenerate={() => {
        setIsMutating(true);
        void retrySession(id, "script").finally(() => {
          void refreshNow();
          setIsMutating(false);
        });
      }}
      session={session}
    />
  );
}

export default function PreviewPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const [id, setId] = useState("");

  useEffect(() => {
    void params.then((value) => setId(value.id));
  }, [params]);

  return <main className="page-shell">{id ? <PreviewScreen id={id} /> : null}</main>;
}
