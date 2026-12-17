"use client";

import { useEffect, useState } from "react";
import {
  collection,
  onSnapshot,
  query,
  where,
} from "firebase/firestore";
import { db, type UserProfile } from "@/lib/firebase";
import type { Equipe, Linha, Setor } from "@/lib/modelos";

type ComId<T> = T & { id: string };

const CLASSE_COR: Record<string, string> = {
  azul: "bg-blue-600",
  verde: "bg-emerald-600",
  roxo: "bg-violet-600",
  laranja: "bg-orange-600",
  rosa: "bg-pink-600",
  ciano: "bg-cyan-600",
  vermelho: "bg-red-600",
  amarelo: "bg-yellow-500",
};

/**
 * Setores de cara no Painel: só leitura, sem editar nem excluir.
 * Clicar num setor leva ao painel específico dele.
 */
export function SetoresPainel({
  perfil,
  aoAbrirSetor,
}: {
  perfil: UserProfile;
  aoAbrirSetor: (setorId: string) => void;
}) {
  const empresaId = perfil.empresaId;
  const [setores, setSetores] = useState<ComId<Setor>[]>([]);
  const [linhas, setLinhas] = useState<ComId<Linha>[]>([]);
  const [equipes, setEquipes] = useState<ComId<Equipe>[]>([]);

  useEffect(() => {
    if (!empresaId) return;
    const ouvir = <T,>(colecao: string, set: (v: ComId<T>[]) => void) =>
      onSnapshot(
        query(collection(db, colecao), where("empresaId", "==", empresaId)),
        (snap) => set(snap.docs.map((d) => ({ id: d.id, ...(d.data() as T) }))),
        () => {}
      );
    const parar = [
      ouvir<Setor>("setores", setSetores),
      ouvir<Linha>("linhas", setLinhas),
      ouvir<Equipe>("equipes", setEquipes),
    ];
    return () => parar.forEach((p) => p());
  }, [empresaId]);

  const ativos = setores.filter((s) => s.ativo);
  if (!empresaId || ativos.length === 0) return null;

  return (
    <section className="mb-6">
      <h2 className="text-lg font-bold">Setores</h2>
      <p className="mt-0.5 text-sm text-zinc-500">
        Toque num setor para abrir o painel dele.
      </p>
      <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {ativos.map((s) => {
          const classe = CLASSE_COR[s.cor ?? "azul"] ?? CLASSE_COR.azul;
          const qtdLinhas = linhas.filter(
            (l) => l.setorId === s.id && l.ativo
          ).length;
          const qtdEquipes = equipes.filter(
            (eq) => eq.setorId === s.id && eq.ativo
          ).length;
          return (
            <button
              key={s.id}
              onClick={() => aoAbrirSetor(s.id)}
              className="overflow-hidden rounded-xl border border-zinc-800 bg-zinc-900 text-left transition hover:border-zinc-600"
            >
              <div className={`h-2 ${classe}`} />
              <div className="flex items-center gap-3 p-5">
                <span
                  className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-xl text-xl font-bold text-white ${classe}`}
                >
                  {s.nome.trim().charAt(0).toUpperCase() || "?"}
                </span>
                <span className="min-w-0">
                  <span className="block truncate text-xl font-bold text-white">
                    {s.nome}
                  </span>
                  <span className="block text-xs text-zinc-500">
                    {qtdLinhas} linha(s) · {qtdEquipes} equipe(s)
                  </span>
                </span>
              </div>
            </button>
          );
        })}
      </div>
    </section>
  );
}
