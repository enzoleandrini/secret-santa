import { Gift } from "lucide-react";
import Link from "next/link";

export function SiteHeader() {
  return (
    <header className="border-b bg-card/80 backdrop-blur">
      <nav className="mx-auto flex w-full max-w-4xl items-center justify-between px-4 py-3">
        <Link href="/" className="flex items-center gap-2 font-semibold">
          <span className="rounded-lg bg-primary p-1.5 text-primary-foreground">
            <Gift className="size-4" />
          </span>
          Amigo Secreto
        </Link>
        <div className="flex gap-4 text-sm text-muted-foreground">
          <Link href="/wheel" className="hover:text-foreground">Roleta</Link>
          <Link href="/events" className="hover:text-foreground">Meus eventos</Link>
        </div>
      </nav>
    </header>
  );
}
