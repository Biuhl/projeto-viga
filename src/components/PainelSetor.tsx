"use client";

import { useEffect, useState } from "react";
import {
  addDoc,
  collection,
  doc,
  getDoc,
  onSnapshot,
  query,
  serverTimestamp,
  updateDoc,
  where,
} from "firebase/firestore";
import { db, type UserProfile } from "@/lib/firebase";
import { ProducaoLinha } from "@/components/ProducaoLinha";
import {
  ROTULO_STATUS_MAQUINA,
  type Equipe,
  type Linha,
  type Maquina,
  type Setor,
  type StatusMaquina,
} from "@/lib/modelos";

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
 * Painel específico do setor: dados reais — status das máquinas,
 * produção hora a hora por linha e equipes. Estrutura fica na
 * tela Estrutura.
 */
export function PainelSetor({
  perfil,
  setorId,
  aoVoltar,
}: {
  perfil: UserProfile;
  setorId: string;
  aoVoltar: () => void;
}) {
  const empresaId = perfil.empresaId;
  const [setor, setSetor] = useState<ComId<Setor> | null>(null);
  const [linhas, setLinhas] = useState<ComId<Linha>[]>([]);
  const [equipes, setEquipes] = useState<ComId<Equipe>[]>([]);
  const [maquinas, setMaquinas] = useState<ComId<Maquina>[]>([]);
  const [nomeMaquina, setNomeMaquina] = useState("");
  const [codigoMaquina, setCodigoMaquina] = useState("");
  const [linhaMaquina, setLinhaMaquina] = useState("");
  const [msgMaquina, setMsgMaquina] = useState("");
  const podeEditarMaquina =
    perfil.cargo === "gerente" || perfil.cargo === "supervisor";

  useEffect(() => {
    getDoc(doc(db, "setores", setorId)).then((snap) => {
      if (snap.exists())
        setSetor({ id: snap.id, ...(snap.data() as Setor) });
    });
    if (!empresaId) return;
    const ouvir = <T,>(colecao: string, set: (v: ComId<T>[]) => void) =>
      onSnapshot(
        query(
          collection(db, colecao),
          where("empresaId", "==", empresaId),
          where("setorId", "==", setorId)
        ),
        (snap) => set(snap.docs.map((d) => ({ id: d.id, ...(d.data() as T) }))),
        () => {}
      );
    const parar = [
      ouvir<Linha>("linhas", setLinhas),
      ouvir<Equipe>("equipes", setEquipes),
      ouvir<Maquina>("maquinas", setMaquinas),
    ];
    return () => parar.forEach((p) => p());
  }, [empresaId, setorId]);

  async function criarMaquina(e: React.FormEvent) {
    e.preventDefault();
    setMsgMaquina("");
    try {
      await addDoc(collection(db, "maquinas"), {
        empresaId,
        setorId,
        linhaId: linhaMaquina,
        nome: nomeMaquina.trim(),
        codigo: codigoMaquina.trim(),
        status: "rodando" as StatusMaquina,
        statusDesde: serverTimestamp(),
        ativo: true,
        criadoEm: serverTimestamp(),
        atualizadoEm: serverTimestamp(),
      });
      setNomeMaquina("");
      setCodigoMaquina("");
      setMsgMaquina("Máquina cadastrada. ✅");
    } catch {
      setMsgMaquina("Não consegui cadastrar. Confira as regras publicadas.");
    }
  }

  async function editarMaquina(m: ComId<Maquina>) {
    const novo = window.prompt("Novo nome da máquina:", m.nome)?.trim();
    if (!novo || novo === m.nome) return;
    try {
      await updateDoc(doc(db, "maquinas", m.id), {
        nome: novo,
        atualizadoEm: serverTimestamp(),
      });
    } catch {
      setMsgMaquina("Não consegui editar a máquina.");
    }
  }

  const classe = CLASSE_COR[setor?.cor ?? "azul"] ?? CLASSE_COR.azul;
  const linhasAtivas = linhas.filter((l) => l.ativo);
  const equipesAtivas = equipes.filter((eq) => eq.ativo);

  return (
    <div className="space-y-8">
      <div>
        <button
          onClick={aoVoltar}
          className="rounded-lg border border-red-900/70 bg-red-950/30 px-3 py-1.5 text-xs font-semibold text-red-300 transition hover:bg-red-950/60"
        >
          ← Voltar aos setores
        </button>
        <div className="mt-4 flex items-center gap-4">
          <span
            className={`flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl text-2xl font-bold text-white ${classe}`}
          >
            {(setor?.nome ?? "?").trim().charAt(0).toUpperCase()}
          </span>
          <div>
            <h2 className="text-2xl font-bold">
              {setor ? `Setor ${setor.nome}` : "Carregando setor..."}
            </h2>
            <p className="text-sm text-zinc-500">
              Painel operacional do setor
            </p>
          </div>
        </div>
      </div>

      <section className="grid gap-4 sm:grid-cols-3">
        <div className="rounded-xl border border-zinc-800 bg-zinc-900 p-5">
          <p className="text-xs text-zinc-500">Máquinas rodando</p>
          <h3 className="mt-2 text-2xl font-bold text-emerald-400">
            {maquinas.filter((m) => m.ativo && m.status === "rodando").length}
            <span className="text-base text-zinc-500">
              {" "}/ {maquinas.filter((m) => m.ativo).length}
            </span>
          </h3>
          <p className="mt-1 text-xs text-zinc-500">status real das máquinas</p>
        </div>
        <div className="rounded-xl border border-zinc-800 bg-zinc-900 p-5">
          <p className="text-xs text-zinc-500">Máquinas paradas</p>
          <h3 className="mt-2 text-2xl font-bold text-amber-400">
            {maquinas.filter((m) => m.ativo && m.status !== "rodando").length}
          </h3>
          <p className="mt-1 text-xs text-zinc-500">
            parada, manutenção ou setup
          </p>
        </div>
        <div className="rounded-xl border border-zinc-800 bg-zinc-900 p-5">
          <p className="text-xs text-zinc-500">Linhas ativas</p>
          <h3 className="mt-2 text-2xl font-bold">{linhasAtivas.length}</h3>
          <p className="mt-1 text-xs text-zinc-500">
            {equipesAtivas.length} equipe(s) no setor
          </p>
        </div>
      </section>

      <section>
        <h3 className="text-lg font-bold">Linhas</h3>
        <div className="mt-4 grid gap-4 lg:grid-cols-2">
          {linhasAtivas.map((l) => (
            <div
              key={l.id}
              className="overflow-hidden rounded-xl border border-zinc-800 bg-zinc-900"
            >
              <div className={`h-2 ${classe}`} />
              <div className="p-5">
                <p className="text-xl font-bold text-white">{l.nome}</p>
                {(() => {
                  const daLinha = maquinas.filter(
                    (m) => m.linhaId === l.id && m.ativo
                  );
                  const rodando = daLinha.filter(
                    (m) => m.status === "rodando"
                  ).length;
                  return (
                    <p
                      className={`mt-1 flex items-center gap-2 text-xs ${
                        daLinha.length === 0
                          ? "text-zinc-500"
                          : rodando === daLinha.length
                            ? "text-emerald-400"
                            : "text-amber-400"
                      }`}
                    >
                      <span
                        className={`h-2 w-2 rounded-full ${
                          daLinha.length === 0
                            ? "bg-zinc-600"
                            : rodando === daLinha.length
                              ? "animate-pulse bg-emerald-500"
                              : "bg-amber-500"
                        }`}
                      />
                      {daLinha.length === 0
                        ? "Sem máquinas cadastradas"
                        : `${rodando} de ${daLinha.length} máquina(s) rodando`}
                    </p>
                  );
                })()}
                <div className="mt-3 space-y-1.5">
                  {maquinas
                    .filter((m) => m.linhaId === l.id && m.ativo)
                    .map((m) => (
                      <p key={m.id} className="flex items-center justify-between gap-2 text-sm text-zinc-200">
                        <span className="min-w-0 truncate">
                          ⚙️ {m.nome}
                          {m.codigo && (
                            <span className="text-xs text-zinc-500"> · {m.codigo}</span>
                          )}
                          <span className="text-xs text-zinc-500">
                            {" "}· {ROTULO_STATUS_MAQUINA[m.status]}
                          </span>
                        </span>
                        {podeEditarMaquina && (
                          <button
                            onClick={() => editarMaquina(m)}
                            className="shrink-0 text-xs text-zinc-400 underline-offset-2 transition hover:text-white hover:underline"
                          >
                            editar
                          </button>
                        )}
                      </p>
                    ))}
                  {maquinas.filter((m) => m.linhaId === l.id && m.ativo)
                    .length === 0 && (
                    <p className="text-xs text-zinc-600">
                      Nenhuma máquina cadastrada nesta linha.
                    </p>
                  )}
                </div>
                <ProducaoLinha perfil={perfil} linha={l} />
                <p className="mt-3 text-xs text-zinc-500">
                  Equipes:{" "}
                  {equipesAtivas
                    .filter((eq) => eq.linhaId === l.id)
                    .map((eq) => eq.nome)
                    .join(", ") || "—"}
                </p>
              </div>
            </div>
          ))}
          {linhasAtivas.length === 0 && (
            <p className="text-sm text-zinc-600">
              Nenhuma linha neste setor ainda.
            </p>
          )}
        </div>
      </section>

      {podeEditarMaquina && (
        <section className="max-w-xl rounded-xl border border-zinc-800 bg-zinc-900 p-5">
          <h3 className="text-sm font-semibold text-emerald-400">
            Nova máquina
          </h3>
          <form onSubmit={criarMaquina} className="mt-3 space-y-3">
            <div>
              <label className="text-[13px] font-semibold uppercase tracking-wider text-zinc-300">
                Linha da máquina
              </label>
              <select
                value={linhaMaquina}
                onChange={(e) => setLinhaMaquina(e.target.value)}
                required
                className="mt-1.5 w-full rounded-lg border border-zinc-700 bg-zinc-800 px-3 py-2.5 text-base text-white outline-none transition focus:border-emerald-500"
              >
                <option value="">Escolha a linha…</option>
                {linhasAtivas.map((l) => (
                  <option key={l.id} value={l.id}>
                    {l.nome}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="text-[13px] font-semibold uppercase tracking-wider text-zinc-300">
                Nome da máquina
              </label>
              <input
                value={nomeMaquina}
                onChange={(e) => setNomeMaquina(e.target.value)}
                placeholder="Ex.: Prensa 04"
                required
                className="mt-1.5 w-full rounded-lg border border-zinc-700 bg-zinc-800 px-3 py-2.5 text-base text-white outline-none transition focus:border-emerald-500"
              />
            </div>
            <div>
              <label className="text-[13px] font-semibold uppercase tracking-wider text-zinc-300">
                Código
              </label>
              <input
                value={codigoMaquina}
                onChange={(e) => setCodigoMaquina(e.target.value)}
                placeholder="Ex.: PRE-04"
                className="mt-1.5 w-full rounded-lg border border-zinc-700 bg-zinc-800 px-3 py-2.5 text-base text-white outline-none transition focus:border-emerald-500"
              />
            </div>
            {msgMaquina && (
              <p className="text-sm text-emerald-400">{msgMaquina}</p>
            )}
            <button
              type="submit"
              disabled={linhasAtivas.length === 0}
              className="rounded-lg bg-emerald-500 px-4 py-2.5 text-sm font-semibold text-emerald-950 transition hover:bg-emerald-400 disabled:opacity-50"
            >
              Cadastrar máquina
            </button>
          </form>
        </section>
      )}

      <section>
        <h3 className="text-lg font-bold">Equipes e turnos</h3>
        <div className="mt-4 grid gap-4 lg:grid-cols-2">
          {equipesAtivas.map((eq) => (
            <div
              key={eq.id}
              className="rounded-xl border border-zinc-800 bg-zinc-900 p-5"
            >
              <p className="text-xl font-bold text-white">{eq.nome}</p>
              <p className="mt-1 text-xs text-zinc-500">
                {linhas.find((l) => l.id === eq.linhaId)?.nome ?? "—"}
              </p>
            </div>
          ))}
          {equipesAtivas.length === 0 && (
            <p className="text-sm text-zinc-600">
              Nenhuma equipe neste setor ainda.
            </p>
          )}
        </div>
      </section>
    </div>
  );
}
