"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";

export function CopyLink({ path }: { path: string }) {
  const [status, setStatus] = useState("Copiar link de convite");

  async function copy() {
    const url = `${window.location.origin}${path}`;
    try {
      await navigator.clipboard.writeText(url);
      setStatus("Link copiado!");
    } catch {
      window.prompt("Copie o link:", url);
    }
  }

  return <Button onClick={copy}>{status}</Button>;
}
