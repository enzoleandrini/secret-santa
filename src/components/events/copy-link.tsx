"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";

export function CopyLink({ path }: { path: string }) {
  const [status, setStatus] = useState("Enviar convite");

  async function copy() {
    const url = `${window.location.origin}${path}`;
    // Phones open their own share sheet (WhatsApp and others).
    if (navigator.share) {
      try {
        await navigator.share({ title: "Amigo Secreto", url });
        return;
      } catch (error) {
        if ((error as Error).name === "AbortError") return;
      }
    }
    try {
      await navigator.clipboard.writeText(url);
      setStatus("Link copiado!");
    } catch {
      window.prompt("Copie o link:", url);
    }
  }

  return <Button size="lg" onClick={copy}>{status}</Button>;
}
