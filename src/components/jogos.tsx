"use client";

import { useRef, type ReactNode } from "react";
import type { Game } from "@/lib/types";
import { brlShort, pad2 } from "@/lib/format";
import { cx, Stamp } from "./riso";
import { useDrop, usePasses } from "./motion";

const INKS = ["bg-blue", "bg-pink", "bg-yellow"];

/** Faixa de custo: cada jogo ocupa a fração exata do valor arrecadado. */
export function CostBar({ games, total }: { games: Game[]; total: number }) {
  // Cada jogo é uma passada de tinta: imprime da esquerda, um depois do outro.
  const ref = useRef<HTMLDivElement>(null);
  usePasses(ref, "[data-pass]", [games.length]);
  return (
    <div ref={ref} className="flex flex-col gap-1.5">
      <div
        className="flex h-9 w-full overflow-hidden rounded-[3px] border-2 border-blue bg-paper p-[2px]"
        role="img"
        aria-label={games.map((g) => `Jogo de ${g.size}: ${brlShort(g.cost)}`).join("; ")}
      >
        {/* Onde dois jogos grandes se encontram, a passada seguinte invade a anterior:
            a riso imprime ali a terceira cor. Jogos pequenos mantêm a própria faixa. */}
        {games.map((g, i) => {
          const wide = (x?: Game) => !!x && x.cost / total >= 0.04;
          const overprint = i > 0 && wide(g) && wide(games[i - 1]);
          return (
            <span
              key={g.index}
              data-pass
              className={cx(
                "ink h-full min-w-[4px] rounded-[1px]",
                INKS[g.index % INKS.length],
                i > 0 && (overprint ? "-ml-[7px] translate-y-[1.5px]" : "ml-[2px]"),
              )}
              style={{ flexGrow: g.cost, flexBasis: 0 }}
            />
          );
        })}
      </div>
      <div className="semi flex justify-between text-[13px] font-semibold text-ink-soft">
        <span>R$ 0</span>
        <span>{brlShort(total)}</span>
      </div>
    </div>
  );
}

export function GameList({
  games,
  highlight = [],
  aside,
  note,
}: {
  games: Game[];
  highlight?: number[];
  /** Troca o custo, à direita do título do jogo. */
  aside?: (g: Game) => ReactNode;
  note?: (g: Game) => string;
}) {
  // As dezenas caem do globo e quicam até o lugar.
  const ref = useRef<HTMLOListElement>(null);
  useDrop(ref, "[data-ball]");
  return (
    <ol ref={ref} className="flex flex-col">
      {games.map((g) => (
        <li key={g.index} className="flex flex-col gap-2 border-t-2 border-blue py-3.5 first:border-t-0 first:pt-0">
          <div className="condensed flex items-baseline justify-between gap-3">
            <span className="flex items-center gap-2 text-[19px] font-extrabold uppercase text-blue-deep">
              <span aria-hidden="true" className={cx("ink inline-block h-3.5 w-3.5 rounded-[2px]", INKS[g.index % INKS.length])} />
              Jogo {g.index + 1} · {g.size} números
            </span>
            <span className="text-[19px] font-extrabold tabular-nums text-ink">{aside ? aside(g) : brlShort(g.cost)}</span>
          </div>
          {note?.(g) && <p className="semi text-[16px] font-bold text-ink">{note(g)}</p>}
          <p className="semi grid grid-cols-6 gap-y-1 text-[22px] font-bold leading-tight text-blue-deep">
            {g.numbers.map((n) => (
              <span key={n} data-ball className="relative inline-block justify-self-start px-0.5">
                {pad2(n)}
                {highlight.includes(n) && <Stamp n={n} className="h-[1.32em] -translate-x-px" />}
              </span>
            ))}
          </p>
        </li>
      ))}
    </ol>
  );
}

export function gamesAsText(games: Game[], title: string) {
  const lines = games.map(
    (g) => `Jogo ${g.index + 1} (${g.size} números, ${brlShort(g.cost)}): ${g.numbers.map(pad2).join(" ")}`,
  );
  return [title, ...lines].join("\n");
}
