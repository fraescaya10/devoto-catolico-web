"use client";

import { useTransition } from "react";

import { Button } from "@/components/ui/button";

export default function ErrorState({ retry }: { error: Error; retry: () => void }) {
  const [reintentando, startTransition] = useTransition();

  return (
    <main className="mx-auto max-w-2xl p-6">
      <p role="alert">No pudimos cargar las oraciones.</p>
      <Button
        variant="outline"
        onClick={() => startTransition(() => retry())}
        disabled={reintentando}
        focusableWhenDisabled
        className="mt-4 h-11 px-4 aria-disabled:opacity-50"
      >
        {reintentando ? "Reintentando…" : "Reintentar"}
      </Button>
    </main>
  );
}
