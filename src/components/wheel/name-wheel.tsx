"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { useStoredText } from "./use-stored-text";

const MAX_NAMES = 60;
const SPIN_MS = 4500;
const COLORS = ["#0284c7", "#15803d", "#b45309", "#1d4ed8", "#7e22ce", "#0f766e"];

const UPRIGHT_LIMIT = 10;

function shorten(name: string, max: number) {
  return name.length > max ? `${name.slice(0, max - 1)}…` : name;
}

/** Unbiased random integer in [0, max). */
function randomInt(max: number) {
  const limit = Math.floor(0x1_0000_0000 / max) * max;
  const buffer = new Uint32Array(1);
  do crypto.getRandomValues(buffer);
  while (buffer[0] >= limit);
  return buffer[0] % max;
}

/** Point on the wheel; 0 degrees is the top, clockwise. */
function point(degrees: number, radius = 100) {
  const radians = (degrees * Math.PI) / 180;
  return `${radius * Math.sin(radians)} ${-radius * Math.cos(radians)}`;
}

export function NameWheel() {
  const [text, setText] = useStoredText();
  const [rotation, setRotation] = useState(0);
  const [spinning, setSpinning] = useState(false);
  const [winner, setWinner] = useState<{ name: string; index: number } | null>(null);

  const lines = text.split("\n");
  const names = lines.map((line) => line.trim()).filter(Boolean).slice(0, MAX_NAMES);
  const slice = 360 / Math.max(names.length, 1);
  const transition = `transform ${SPIN_MS}ms cubic-bezier(0.15, 0.8, 0.2, 1)`;

  /** One name per line, so the line count is capped. */
  function edit(value: string) {
    const next = value.split("\n");
    if (next.length > MAX_NAMES) {
      // Already full: refuse the new line. Otherwise (a long paste) keep the first ones.
      if (lines.length >= MAX_NAMES && next.length > lines.length) return;
      setText(next.slice(0, MAX_NAMES).join("\n"));
    } else {
      setText(value);
    }
    setWinner(null);
  }

  function spin() {
    const index = randomInt(names.length);
    // Land inside the chosen slice, away from its edges.
    const jitter = ((randomInt(71) - 35) / 100) * slice;
    const target = 360 - (index + 0.5) * slice + jitter;
    setWinner(null);
    setSpinning(true);
    setRotation(rotation - (rotation % 360) + 360 * 6 + target);
    setTimeout(() => {
      setSpinning(false);
      setWinner({ name: names[index], index });
    }, SPIN_MS);
  }

  function removeWinner() {
    if (!winner) return;
    const kept = lines.map((line) => line.trim()).filter(Boolean);
    kept.splice(winner.index, 1);
    setText(kept.join("\n"));
    setWinner(null);
  }

  return (
    <main className="mx-auto flex w-full max-w-4xl flex-1 flex-col gap-6 px-4 py-8">
      <div className="text-center">
        <h1 className="text-3xl font-bold tracking-tight">Roleta de Nomes</h1>
        <p className="text-muted-foreground">Escreva os nomes e deixe a sorte decidir.</p>
      </div>
      <div className="grid items-start gap-8 md:grid-cols-2">
        <div className="mx-auto flex w-full max-w-sm flex-col items-center gap-4 rounded-2xl border bg-card p-5 shadow-sm">
          <div className="relative w-full">
            <div aria-hidden className="absolute left-1/2 top-0 z-10 -translate-x-1/2 border-x-[10px] border-t-[18px] border-x-transparent border-t-foreground drop-shadow" />
            <svg
              viewBox="-102 -102 204 204"
              aria-hidden
              className="w-full drop-shadow-lg"
              style={{
                transform: `rotate(${rotation}deg)`,
                transition,
              }}
            >
              <circle r="100" fill={names.length === 1 ? COLORS[0] : "#e5e5e5"} />
              {names.map((name, i) => {
                // A last slice with the first color would merge with its neighbor.
                const color = i === names.length - 1 && i % COLORS.length === 0 && i > 0 ? 1 : i;
                return (
                  <g key={i}>
                    {names.length > 1 && (
                      <path
                        d={`M 0 0 L ${point(i * slice)} A 100 100 0 0 1 ${point((i + 1) * slice)} Z`}
                        fill={COLORS[color % COLORS.length]}
                      />
                    )}
                    {names.length <= UPRIGHT_LIMIT ? (
                      // Counter-rotated with the same timing, so it stays level while spinning.
                      <g transform={`translate(${point((i + 0.5) * slice, 62)})`}>
                        <text
                          textAnchor="middle"
                          dominantBaseline="middle"
                          fill="white"
                          fontSize="8"
                          fontWeight="600"
                          style={{ transform: `rotate(${-rotation}deg)`, transition }}
                        >
                          {shorten(name, names.length <= 6 ? 13 : 9)}
                        </text>
                      </g>
                    ) : (
                      // Too many to stay level: write along the slice, flipped on the left half.
                      <text
                        transform={
                          (((i + 0.5) * slice + rotation) % 360) > 180
                            ? `rotate(${(i + 0.5) * slice + 90})`
                            : `rotate(${(i + 0.5) * slice - 90})`
                        }
                        x={((i + 0.5) * slice + rotation) % 360 > 180 ? -94 : 94}
                        textAnchor={((i + 0.5) * slice + rotation) % 360 > 180 ? "start" : "end"}
                        dominantBaseline="middle"
                        fill="white"
                        fontSize={names.length > 24 ? 5 : 8}
                      >
                        {shorten(name, 14)}
                      </text>
                    )}
                  </g>
                );
              })}
              <circle r="14" fill="white" stroke="#0284c7" strokeWidth="4" />
            </svg>
          </div>
          <Button size="lg" className="w-40" onClick={spin} disabled={spinning || names.length < 2}>
            {spinning ? "Girando..." : "Girar"}
          </Button>
          <div role="status" className="flex min-h-20 flex-col items-center gap-2">
            {winner && (
              <>
                <p className="rounded-full bg-primary/10 px-5 py-2 text-center text-2xl font-bold break-all text-primary">
                  🎉 Saiu: {winner.name}
                </p>
                <Button variant="outline" onClick={removeWinner}>Remover da roleta</Button>
              </>
            )}
          </div>
        </div>
        <label className="order-first flex flex-col gap-2 rounded-2xl border bg-card p-5 text-sm shadow-sm md:order-none">
          Nomes (um por linha)
          <textarea
            value={text}
            onChange={(event) => edit(event.target.value)}
            disabled={spinning}
            rows={8}
            placeholder={"Ana\nCarlos\nPedro"}
            className="rounded-md border border-input bg-transparent p-3 text-base outline-none focus-visible:ring-2 focus-visible:ring-ring"
          />
          <span className="text-muted-foreground">
            {names.length} {names.length === 1 ? "nome" : "nomes"} (mínimo 2, máximo {MAX_NAMES}). Ficam salvos neste navegador.
          </span>
          {lines.length >= MAX_NAMES && (
            <span role="status" className="font-medium text-destructive">
              Limite de {MAX_NAMES} linhas atingido.
            </span>
          )}
        </label>
      </div>
    </main>
  );
}
