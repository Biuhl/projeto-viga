"use client";

import { useEffect, useState } from "react";
import { collection, onSnapshot, query, where } from "firebase/firestore";
import { db, type UserProfile } from "@/lib/firebase";
import type {
  ApontamentoProducao,
  Linha,
  Maquina,
  MetaTurno,
  Setor,
} from "@/lib/modelos";

type ComId<T> = T & { id: string };

function hoje() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(
    d.getDate()
  ).padStart(2, "0")}`;
}

/**
 * Resumo do gestor com dados reais: relógio da rotina, máquinas
 * rodando/paradas, produção apontada hoje e meta dos turnos.
 * Atualiza sozinho a cada 20s e a cada apontamento novo.
 */
export function ResumoGestor({ perfil }: { perfil: UserProfile }) {
  const empresaId = perfil.empresaId;
  const [setores, setSetores] = useState<ComId<Setor>[]>([]);
  const [linhas, setLinhas] = useState<ComId<Linha>[]>([]);
  const [maquinas, setMaquinas] = useState<ComId<Maquina>[]>([]);
  const [apontamentos, setApontamentos] = useState<
    ComId<ApontamentoProducao>[]
  >([]);
  const [metas, setMetas] = useState<ComId<MetaTurno>[]>([]);
  const [agora, setAgora] = useState(() => new Date());

  useEffect(() => {
    const t = setInterval(() => setAgora(new Date()), 20000);
    return () => clearInterval(t);
  }, []);

  useEffect(() => {
    if (!empresaId) return;
    const ouvir = <T,>(
      colecao: string,
      set: (v: ComId<T>[]) => void,
      extra: ReturnType<typeof where>[] = []
    ) =>
      onSnapshot(
        query(
          collection(db, colecao),
          where("empresaId", "==", empresaId),
          ...extra
        ),
        (snap) =>
          set(snap.docs.map((d) => ({ id: d.id, ...(d.data() as T) }))),
        () => {}
      );
    const parar = [
      ouvir<Setor>("setores", setSetores),
      ouvir<Linha>("linhas", setLinhas),
      ouvir<Maquina>("maquinas", setMaquinas),
      ouvir<MetaTurno>("metasTurno", setMetas),
      ouvir<ApontamentoProducao>("apontamentos", setApontamentos, [
        where("data", "==", hoje()),
      ]),
    ];
    return () => parar.forEach((p) => p());
  }, [empresaId]);

  const maquinasAtivas = maquinas.filter((m) => m.ativo);
  const rodando = maquinasAtivas.filter((m) => m.status === "rodando");
  const paradas = maquinasAtivas.filter((m) => m.status !== "rodando");
  const produzidoHoje = apontamentos.reduce((s, a) => s + a.quantidade, 0);
  const metaHoje = metas.reduce((s, m) => s + (m.metaTurno || 0), 0);
  const percentual = metaHoje > 0 ? (produzidoHoje / metaHoje) * 100 : 0;

  // Turnos rodando agora, pelo relógio.
  const turnosAgora = metas.filter((m) => {
    const inicio = m.horaInicio ?? 6;
    const decorrido = (agora.getHours() - inicio + 24) % 24;
    return decorrido < (m.horasTurno || 8);
  });

  const card =
    "rounded-xl border border-zinc-800 bg-zinc-900 p-5";

  return (
    <div className="mb-6 space-y-4">
      <div className="flex flex-wrap items-center gap-3 rounded-lg border border-emerald-900/50 bg-emerald-950/20 px-4 py-3">
        <span className="h-2 w-2 animate-pulse rounded-full bg-emerald-400" />
        <p className="text-xs text-emerald-200">
          Rotina ao vivo ·{" "}
          {String(agora.getHours()).padStart(2, "0")}:
          {String(agora.getMinutes()).padStart(2, "0")} ·{" "}
          {turnosAgora.length > 0
            ? `${turnosAgora.length} turno(s) rodando agora`
            : "nenhum turno configurado rodando agora"}
        </p>
      </div>

      <section className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        <div className={card}>
          <p className="text-xs text-zinc-500">Produção apontada hoje</p>
          <h2 className="mt-2 text-2xl font-bold">
            {produzidoHoje.toLocaleString("pt-BR")}
          </h2>
          <p className="mt-2 text-xs text-zinc-500">
            {apontamentos.length} apontamento(s) hora a hora
          </p>
        </div>
        <div className={card}>
          <p className="text-xs text-zinc-500">Meta dos turnos (dia)</p>
          <h2 className="mt-2 text-2xl font-bold">
            {metaHoje > 0 ? metaHoje.toLocaleString("pt-BR") : "—"}
          </h2>
          <p
            className={`mt-2 text-xs ${
              percentual >= 100 ? "text-emerald-400" : "text-amber-400"
            }`}
          >
            {metaHoje > 0
              ? `${percentual.toFixed(1).replace(".", ",")}% atingido`
              : "defina a meta nas linhas"}
          </p>
        </div>
        <div className={card}>
          <p className="text-xs text-zinc-500">Máquinas rodando</p>
          <h2 className="mt-2 text-2xl font-bold text-emerald-400">
            {rodando.length}
            <span className="text-base text-zinc-500">
              {" "}/ {maquinasAtivas.length}
            </span>
          </h2>
          <p className="mt-2 text-xs text-zinc-500">
            {setores.filter((s) => s.ativo).length} setor(es) ·{" "}
            {linhas.filter((l) => l.ativo).length} linha(s)
          </p>
        </div>
        <div className={card}>
          <p className="text-xs text-zinc-500">Máquinas paradas</p>
          <h2 className="mt-2 text-2xl font-bold text-amber-400">
            {paradas.length}
          </h2>
          <p className="mt-2 truncate text-xs text-zinc-500">
            {paradas.length > 0
              ? paradas.map((m) => m.nome).join(", ")
              : "tudo rodando"}
          </p>
        </div>
      </section>
    </div>
  );
}
