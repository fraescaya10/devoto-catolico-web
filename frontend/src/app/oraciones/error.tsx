"use client";

import { Button } from "@/components/ui/button";

export default function ErrorState({ reset }: { error: Error; reset: () => void }) {
  return (
    <main className="mx-auto max-w-2xl p-6">
      <p role="alert">No pudimos cargar las oraciones.</p>
      <Button variant="outline" onClick={reset} className="mt-4">
        Reintentar
      </Button>
    </main>
  );
}
