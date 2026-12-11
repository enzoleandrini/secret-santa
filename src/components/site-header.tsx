import { Gift } from "lucide-react";
import Link from "next/link";

export function SiteHeader() {
  return (
    <header className="border-b bg-card/80 backdrop-blur">
      <nav className="mx-auto flex w-full max-w-4xl items-center justify-between px-4 py-3">
        <Link href="/" aria-label="Amigo Secreto" className="flex items-center gap-2 font-semibold">
          <span className="rounded-lg bg-primary p-1.5 text-primary-foreground">
            <Gift className="size-4" />
          </span>
          <span className="hidden min-[420px]:inline">Amigo Secreto</span>
        </Link>
        <div className="flex gap-4 text-base text-muted-foreground">
          <Link href="/wheel" className="py-2 hover:text-foreground">Roleta</Link>
          <Link href="/events" className="py-2 hover:text-foreground">Meus eventos</Link>
          <Link href="/profile" className="py-2 hover:text-foreground">Perfil</Link>
        </div>
      </nav>
    </header>
  );
}
