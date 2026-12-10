import { Disc3, Gift, Mail, Shuffle, Users } from "lucide-react";
import Link from "next/link";
import { buttonVariants } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

const steps = [
  { icon: Users, title: "Reúna a família", text: "Crie o evento e compartilhe o convite." },
  { icon: Shuffle, title: "Faça o sorteio", text: "Os nomes são tirados automaticamente." },
  { icon: Mail, title: "Cada um vê o seu", text: "Ninguém enxerga o resultado dos outros." },
];

const tools = [
  {
    icon: Gift,
    title: "Amigo Secreto",
    description: "Crie um evento, convide a família e sorteie os nomes.",
    href: "/events",
    action: "Entrar",
    note: "Para a família toda",
  },
  {
    icon: Disc3,
    title: "Roleta de Nomes",
    description: "Digite os nomes, gire a roleta e veja quem sai.",
    href: "/wheel",
    action: "Girar a roleta",
    note: "Sem precisar de conta",
  },
];

export default function Home() {
  return (
    <main className="mx-auto flex w-full max-w-4xl flex-1 flex-col gap-12 px-4 py-12">
      <section className="flex flex-col items-center gap-3 text-center">
        <h1 className="text-4xl font-bold tracking-tight text-balance sm:text-5xl">
          O sorteio da família, <span className="text-primary">sem papelzinho</span>
        </h1>
        <p className="max-w-xl text-lg text-muted-foreground">
          Organize o amigo secreto ou sorteie um nome na hora.
        </p>
      </section>

      <section className="grid gap-4 sm:grid-cols-2">
        {tools.map(({ icon: Icon, ...tool }) => (
          <Card key={tool.title}>
            <CardHeader className="gap-3">
              <span className="w-fit rounded-xl bg-primary/10 p-3 text-primary">
                <Icon className="size-6" />
              </span>
              <CardTitle className="text-xl">{tool.title}</CardTitle>
              <CardDescription>{tool.description}</CardDescription>
            </CardHeader>
            <CardContent className="mt-auto flex flex-wrap items-center gap-3">
              <Link href={tool.href} className={buttonVariants({ size: "lg" })}>
                {tool.action}
              </Link>
              <span className="text-sm text-muted-foreground">{tool.note}</span>
            </CardContent>
          </Card>
        ))}
      </section>

      <section className="grid gap-6 sm:grid-cols-3">
        {steps.map(({ icon: Icon, title, text }) => (
          <div key={title} className="flex flex-col items-center gap-2 text-center">
            <Icon className="size-6 text-primary" />
            <h2 className="font-medium">{title}</h2>
            <p className="text-sm text-muted-foreground">{text}</p>
          </div>
        ))}
      </section>
    </main>
  );
}
