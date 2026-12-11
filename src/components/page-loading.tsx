import { LoaderCircle } from "lucide-react";

export function PageLoading() {
  return (
    <main role="status" className="flex flex-1 items-center justify-center gap-2 py-24 text-muted-foreground">
      <LoaderCircle className="size-5 animate-spin text-primary" />
      Carregando...
    </main>
  );
}
