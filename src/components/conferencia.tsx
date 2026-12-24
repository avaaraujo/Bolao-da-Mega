"use client";

import Link from "next/link";
import { useMemo, useRef, useState } from "react";
import { toast } from "sonner";
import { useBolao, useStoredValue, writeStoredValue } from "@/components/bolao-provider";
import { GameList } from "@/components/jogos";
import { Button, cx, Label } from "@/components/riso";
import { pad2, plural } from "@/lib/format";
import { PICK } from "@/lib/rules";
import { checkGame, parseDrawn, splitDigits, type GameCheck } from "@/lib/sorteio";
import type { Game } from "@/lib/types";

const EMPTY: string[] = Array(PICK).fill("");

function parseCells(raw: string | null | undefined, published: number[] | null): string[] {
  try {
    const list = JSON.parse(raw ?? "null");
    if (Array.isArray(list) && list.length === PICK && list.every((c) => typeof c === "string")) return list;
  } catch {}
  return published ? published.map(pad2) : EMPTY;
}

function prizes(c: Pick<GameCheck, "sena" | "quina" | "quadra">) {
  return [
    c.sena > 0 && plural(c.sena, "sena", "senas"),
    c.quina > 0 && plural(c.quina, "quina", "quinas"),
    c.quadra > 0 && plural(c.quadra, "quadra", "quadras"),
  ]
    .filter(Boolean)
    .join(" + ");
}

/**
 * O organizador digita as 6 dezenas sorteadas e vê o que cada jogo acertou. O rascunho fica neste aparelho;
 * os participantes só veem depois do "Mostrar para os participantes".
 */
export function Conferencia({ games }: { games: Game[] | null }) {
  const { base, code, ds, snapshot } = useBolao();
  const [busy, setBusy] = useState(false);
  const published = snapshot?.edition.drawn ?? null;
  const released = snapshot?.edition.status === "apostada";
  const key = `bolao-da-mega:sorteio:${code.toUpperCase()}`;
  const raw = useStoredValue("local", key);
  const cells = useMemo(() => parseCells(raw, published), [raw, published]);
  const inputs = useRef<(HTMLInputElement | null)[]>([]);
  const parsed = parseDrawn(cells);
  const error = parsed && "error" in parsed ? parsed.error : null;
  const drawn = parsed && "numbers" in parsed ? parsed.numbers : null;

  // Parte do valor gravado, não do renderizado: digitar a 2ª casa grava e já dispara o blur no mesmo evento.
  function edit(fn: (c: string, k: number) => string) {
    let current: string | null = null;
    try {
      current = localStorage.getItem(key);
    } catch {}
    writeStoredValue("local", key, JSON.stringify(parseCells(current, published).map(fn)));
  }

  function change(i: number, text: string) {
    const digits = text.replace(/\D/g, "").slice(0, 2);
    edit((c, k) => (k === i ? digits : c));
    if (digits.length === 2) inputs.current[i + 1]?.focus();
  }

  function paste(i: number, e: React.ClipboardEvent) {
    const parts = splitDigits(e.clipboardData.getData("text"));
    if (parts.length < 2) return;
    e.preventDefault();
    const start = parts.length >= PICK ? 0 : i;
    edit((c, k) => parts[k - start]?.slice(0, 2) ?? c);
  }

  async function publish(numbers: number[] | null) {
    setBusy(true);
    edit((c) => c); // guarda o rascunho aqui: ao tirar da página, os números continuam nos campos
    try {
      await ds.updateEdition({ drawn: numbers });
      toast.success(numbers ? "Os participantes já veem a conferência." : "A conferência saiu da página dos participantes.");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Não deu para salvar. Tente de novo.");
    } finally {
      setBusy(false);
    }
  }

  const same = !!drawn && !!published && drawn.every((n) => published.includes(n));

  if (!games) {
    return (
      <section className="mt-7">
        <Label>Números sorteados</Label>
        <p className="mt-2 text-[16px] leading-snug text-ink-soft">
          Para conferir o sorteio, primeiro confirme os jogos na{" "}
          <Link href={`${base}/admin/jogos`} className="font-bold text-blue-deep underline underline-offset-4">
            aba Jogos
          </Link>
          .
        </p>
      </section>
    );
  }

  return (
    <section className="mt-7">
      <Label
        aside={
          cells.some(Boolean) && (
            <button
              type="button"
              onClick={() => {
                edit(() => "");
                inputs.current[0]?.focus();
              }}
              className="-my-3 min-h-11 text-[16px] uppercase hover:underline"
            >
              Limpar
            </button>
          )
        }
      >
        Números sorteados
      </Label>
      <p id="sorteio-dica" className="mt-1.5 text-[15px] leading-snug text-ink-soft">
        Digite as 6 dezenas da Mega para conferir os seus jogos.
      </p>
      <div role="group" aria-label="Números sorteados" aria-describedby="sorteio-dica" className="mt-3 grid grid-cols-6 gap-2">
        {cells.map((c, i) => (
          <input
            key={i}
            ref={(el) => {
              inputs.current[i] = el;
            }}
            value={c}
            onChange={(e) => change(i, e.target.value)}
            onPaste={(e) => paste(i, e)}
            onFocus={(e) => e.target.select()}
            onBlur={() => edit((x, k) => (k === i && x.length === 1 ? x.padStart(2, "0") : x))}
            onKeyDown={(e) => {
              if (e.key === "Backspace" && !c) inputs.current[i - 1]?.focus();
              if (e.key === "Enter") e.currentTarget.blur();
            }}
            inputMode="numeric"
            autoComplete="off"
            aria-label={`${i + 1}ª dezena`}
            aria-invalid={!!error}
            className="semi h-14 w-full min-w-0 rounded-md border-2 border-blue bg-transparent text-center text-[22px] font-bold tabular-nums text-blue-deep focus:border-pink focus:outline-none"
          />
        ))}
      </div>
      <div aria-live="polite">
        {error && <p className="mt-3 rounded-md bg-pink/15 px-3 py-2.5 text-[15px] leading-snug text-ink">{error}</p>}
      </div>
      {drawn && !same && released && (
        <Button className="mt-3 w-full" disabled={busy} onClick={() => publish(drawn)}>
          {published ? "Trocar o que os participantes veem" : "Mostrar para os participantes"}
        </Button>
      )}
      {drawn && !released && (
        <p className="mt-3 text-[15px] leading-snug text-ink-soft">
          Só você vê esta conferência. Para mostrar aos participantes, antes libere o resultado na{" "}
          <Link href={`${base}/admin/jogos`} className="font-bold text-blue-deep underline underline-offset-4">
            aba Jogos
          </Link>
          .
        </p>
      )}
      {released && published && (
        <p className="mt-3 text-[15px] leading-snug text-ink">
          Os participantes veem: <strong className="semi font-bold">{published.map(pad2).join(" ")}</strong>.{" "}
          <button
            type="button"
            disabled={busy}
            onClick={() => publish(null)}
            className="min-h-11 font-bold text-blue-deep underline underline-offset-4"
          >
            Tirar da página
          </button>
        </p>
      )}
      <div aria-live="polite">{drawn && <Verdict games={games} drawn={drawn} wonNote="Confira o valor do prêmio e os bilhetes na Caixa." />}</div>
    </section>
  );
}

/** Veredito do sorteio e os jogos, do que mais acertou para o que menos acertou. */
export function Verdict({ games, drawn, wonNote }: { games: Game[]; drawn: number[]; wonNote: string }) {
  const checks = new Map(games.map((g) => [g.index, checkGame(g, drawn)]));
  const all = [...checks.values()];
  const total = {
    sena: all.reduce((s, c) => s + c.sena, 0),
    quina: all.reduce((s, c) => s + c.quina, 0),
    quadra: all.reduce((s, c) => s + c.quadra, 0),
  };
  const won = prizes(total);
  const best = Math.max(...all.map((c) => c.hits.length));
  const sorted = [...games].sort((a, b) => checks.get(b.index)!.hits.length - checks.get(a.index)!.hits.length || a.index - b.index);

  return (
    <>
      <div className={cx("mt-4 rounded-md px-4 py-3.5 text-ink", won ? "bg-yellow" : "border-2 border-blue")}>
        <p className="semi text-[20px] font-bold leading-snug">{won ? `Premiado! ${won}` : "Nenhum jogo premiado."}</p>
        <p className="mt-1 text-[15px] leading-snug">
          {won
            ? wonNote
            : best > 0
              ? `O máximo foi ${plural(best, "acerto", "acertos")} num mesmo jogo. A Mega paga a partir de 4.`
              : "Nenhum dos números sorteados está nos jogos."}
        </p>
      </div>
      <div className="mt-6">
        <GameList
          games={sorted}
          highlight={drawn}
          aside={(g) => {
            const c = checks.get(g.index)!;
            return <span className={cx(c.hits.length >= 4 && "rounded-[3px] bg-yellow px-1.5")}>{plural(c.hits.length, "acerto", "acertos")}</span>;
          }}
          note={(g) => prizes(checks.get(g.index)!)}
        />
      </div>
    </>
  );
}
