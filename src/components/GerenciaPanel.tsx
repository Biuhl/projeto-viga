"use client";

import { useEffect, useState } from "react";
import {
  collection,
  deleteDoc,
  doc,
  onSnapshot,
  query,
  serverTimestamp,
  updateDoc,
  where,
} from "firebase/firestore";
import { db, type UserProfile } from "@/lib/firebase";
import type { Setor } from "@/lib/modelos";

type ComId<T> = T & { id: string };
type Usuario = UserProfile & { setorId?: string; turno?: number };

const ROTULO_CARGO: Record<string, string> = {
  gerente: "Gerente",
  supervisor: "Supervisor",
  lider: "Líder",
};

/**
 * Gerência: hierarquia pura — setores com supervisores e líderes,
 * e a fila de solicitações de entrada. O gerente declara setor e
 * turno de quem aprova; recusar apaga a solicitação de vez.
 */
export function GerenciaPanel({ perfil }: { perfil: UserProfile }) {
  const empresaId = perfil.empresaId;
  const [setores, setSetores] = useState<ComId<Setor>[]>([]);
  const [usuarios, setUsuarios] = useState<ComId<Usuario>[]>([]);
  const [pendentes, setPendentes] = useState<ComId<Usuario>[]>([]);
  const [escolha, setEscolha] = useState<Record<string, { setorId: string; turno: number }>>({});
  const [msg, setMsg] = useState("");

  useEffect(() => {
    if (!empresaId) return;
    const parar = [
      onSnapshot(
        query(collection(db, "setores"), where("empresaId", "==", empresaId)),
        (s) => setSetores(s.docs.map((d) => ({ id: d.id, ...(d.data() as Setor) }))),
        () => {}
      ),
      onSnapshot(
        query(collection(db, "users"), where("empresaId", "==", empresaId)),
        (s) => setUsuarios(s.docs.map((d) => ({ id: d.id, ...(d.data() as Usuario) }))),
        () => {}
      ),
      onSnapshot(
        query(
          collection(db, "users"),
          where("empresaSolicitadaId", "==", empresaId),
          where("ativo", "==", false)
        ),
        (s) =>
          setPendentes(
            s.docs
              .map((d) => ({ id: d.id, ...(d.data() as Usuario) }))
              .filter((u) => u.cargo !== "gerente")
          ),
        () => {}
      ),
    ];
    return () => parar.forEach((p) => p());
  }, [empresaId]);

  async function aprovar(u: ComId<Usuario>) {
    const esc = escolha[u.id];
    if (!esc?.setorId) {
      setMsg(`Escolha o setor de ${u.nome} antes de aprovar.`);
      return;
    }
    try {
      await updateDoc(doc(db, "users", u.id), {
        ativo: true,
        empresaId,
        setorId: esc.setorId,
        turno: esc.turno || 1,
        atualizadoEm: serverTimestamp(),
      });
      setMsg(`${u.nome} autorizado(a). ✅`);
    } catch {
      setMsg("Não consegui aprovar. Confira as regras publicadas.");
    }
  }

  async function recusar(u: ComId<Usuario>) {
    if (!window.confirm(`Recusar ${u.nome}? A solicitação some de vez.`)) return;
    try {
      await deleteDoc(doc(db, "users", u.id));
      setMsg(`Solicitação de ${u.nome} recusada e apagada.`);
    } catch {
      setMsg("Não consegui recusar. Confira as regras publicadas.");
    }
  }

  const ativos = usuarios.filter((u) => u.ativo);
  const inputCls =
    "min-h-11 rounded-lg border border-zinc-700 bg-zinc-950 px-3 text-base text-white outline-none focus:border-emerald-500";

  return (
    <div className="space-y-8">
      <div>
        <h2 className="text-2xl font-bold">Gerência</h2>
        <p className="text-sm text-zinc-500">
          Quem entra, em qual setor e em qual turno — você declara.
        </p>
      </div>

      {msg && <p className="text-sm text-zinc-300">{msg}</p>}

      <section>
        <h3 className="text-lg font-bold">
          Solicitações de entrada{" "}
          {pendentes.length > 0 && (
            <span className="rounded-full bg-amber-500 px-2 py-0.5 text-xs font-bold text-zinc-950">
              {pendentes.length}
            </span>
          )}
        </h3>
        <div className="mt-4 space-y-3">
          {pendentes.map((u) => (
            <div
              key={u.id}
              className="rounded-xl border border-amber-900/60 bg-zinc-900 p-5"
            >
              <p className="text-lg font-bold text-white">
                {u.nome}{" "}
                <span className="text-sm font-semibold text-amber-300">
                  · {ROTULO_CARGO[u.cargo] ?? u.cargo}
                </span>
              </p>
              <p className="mt-1 text-sm text-zinc-400">
                {u.email} · pediu entrada em{" "}
                {u.empresaSolicitadaNome ?? "sua empresa"}
              </p>
              <div className="mt-4 flex flex-wrap items-end gap-2">
                <label className="text-xs text-zinc-400">
                  Setor
                  <select
                    className={`${inputCls} mt-1 block`}
                    value={escolha[u.id]?.setorId ?? ""}
                    onChange={(e) =>
                      setEscolha((c) => ({
                        ...c,
                        [u.id]: { setorId: e.target.value, turno: c[u.id]?.turno || 1 },
                      }))
                    }
                  >
                    <option value="">Escolha o setor…</option>
                    {setores
                      .filter((s) => s.ativo)
                      .map((s) => (
                        <option key={s.id} value={s.id}>
                          {s.nome}
                        </option>
                      ))}
                  </select>
                </label>
                <label className="text-xs text-zinc-400">
                  Turno
                  <select
                    className={`${inputCls} mt-1 block`}
                    value={escolha[u.id]?.turno || 1}
                    onChange={(e) =>
                      setEscolha((c) => ({
                        ...c,
                        [u.id]: {
                          setorId: c[u.id]?.setorId ?? "",
                          turno: Number(e.target.value),
                        },
                      }))
                    }
                  >
                    {[1, 2, 3].map((t) => (
                      <option key={t} value={t}>
                        {t}º turno
                      </option>
                    ))}
                  </select>
                </label>
                <button
                  onClick={() => aprovar(u)}
                  className="min-h-11 rounded-lg bg-emerald-600 px-4 font-bold text-white transition hover:bg-emerald-500 active:scale-95"
                >
                  Autorizar entrada
                </button>
                <button
                  onClick={() => recusar(u)}
                  className="min-h-11 rounded-lg border border-red-900 px-4 font-semibold text-red-300 transition hover:bg-red-950 active:scale-95"
                >
                  Recusar
                </button>
              </div>
            </div>
          ))}
          {pendentes.length === 0 && (
            <p className="text-sm text-zinc-600">
              Ninguém aguardando autorização.
            </p>
          )}
        </div>
      </section>

      <section>
        <h3 className="text-lg font-bold">Setores e hierarquia</h3>
        <div className="mt-4 grid gap-4 lg:grid-cols-2">
          {setores
            .filter((s) => s.ativo)
            .map((s) => {
              const doSetor = ativos.filter((u) => u.setorId === s.id);
              return (
                <div
                  key={s.id}
                  className="rounded-xl border border-zinc-800 bg-zinc-900 p-5"
                >
                  <p className="text-xl font-bold text-white">{s.nome}</p>
                  {[1, 2, 3].map((t) => {
                    const doTurno = doSetor.filter((u) => u.turno === t);
                    if (doTurno.length === 0) return null;
                    return (
                      <div key={t} className="mt-3">
                        <p className="text-xs font-bold uppercase tracking-wider text-zinc-500">
                          {t}º turno
                        </p>
                        {doTurno.map((u) => (
                          <p key={u.id} className="mt-1 text-sm text-zinc-200">
                            {u.cargo === "supervisor" ? "🧭" : "👷"} {u.nome}{" "}
                            <span className="text-xs text-zinc-500">
                              · {ROTULO_CARGO[u.cargo] ?? u.cargo}
                            </span>
                          </p>
                        ))}
                      </div>
                    );
                  })}
                  {doSetor.length === 0 && (
                    <p className="mt-2 text-sm text-zinc-600">
                      Ninguém vinculado ainda.
                    </p>
                  )}
                </div>
              );
            })}
          {setores.filter((s) => s.ativo).length === 0 && (
            <p className="text-sm text-zinc-600">
              Crie um setor na Estrutura primeiro.
            </p>
          )}
        </div>

        <div className="mt-4 rounded-xl border border-zinc-800 bg-zinc-900 p-5">
          <p className="font-bold text-white">Gerência da empresa</p>
          {ativos
            .filter((u) => u.cargo === "gerente")
            .map((u) => (
              <p key={u.id} className="mt-1 text-sm text-zinc-200">
                👔 {u.nome}{" "}
                <span className="text-xs text-zinc-500">· {u.email}</span>
              </p>
            ))}
        </div>
      </section>
    </div>
  );
}
