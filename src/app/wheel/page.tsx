import type { Metadata } from "next";
import { NameWheel } from "@/components/wheel/name-wheel";

export const metadata: Metadata = { title: "Roleta de Nomes" };

export default function WheelPage() {
  return <NameWheel />;
}
