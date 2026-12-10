import Link from "next/link";
import { buttonVariants } from "@/components/ui/button";
import {
  Card,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

const tools = [
  {
    title: "Amigo Secreto",
    description: "Crie um evento, convide a família e sorteie os nomes.",
  },
  {
    title: "Roleta de Nomes",
    description: "Digite os nomes, gire a roleta e veja quem sai.",
  },
];

export default function Home() {
  return (
    <main className="mx-auto flex w-full max-w-2xl flex-1 flex-col justify-center gap-6 px-4 py-12">
      <h1 className="text-3xl font-semibold tracking-tight">Amigo Secreto</h1>
      <Link href="/events" className={buttonVariants({ className: "self-start" })}>
        Entrar
      </Link>
      <div className="grid gap-4 sm:grid-cols-2">
        {tools.map((tool) => (
          <Card key={tool.title}>
            <CardHeader>
              <CardTitle>{tool.title}</CardTitle>
              <CardDescription>{tool.description}</CardDescription>
              <p className="text-sm text-muted-foreground">Em breve</p>
            </CardHeader>
          </Card>
        ))}
      </div>
    </main>
  );
}
