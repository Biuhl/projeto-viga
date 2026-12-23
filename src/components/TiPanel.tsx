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

/** E-mail do TI do VIGA: só ele vê e usa esta tela. */
export const EMAIL_TI = "gabriel.silva27513@gmail.com";

type ComId<T> = T & { id: string };

/**
 * Área do TI: valida a entrada de gerentes. Supervisor e líder
 * quem autoriza é o gerente da empresa, na tela Gerência.
 * Recusar apaga a solicitação de vez.
 */
export function TiPanel() {
  const [pendentes, setPendentes] = useState<ComId<UserProfile>[]>([]);
  const [msg, setMsg] = useState("");

  useEffect(() => {
    return onSnapshot(
      query(
        collection(db, "users"),
        where("cargo", "==", "gerente"),
        where("ativo", "==", false)
      ),
      (s) =>
        setPendentes(
          s.docs.map((d) => ({ id: d.id, ...(d.data() as UserProfile) }))
        ),
      () => {}
    );
  }, []);

  async function aprovar(u: ComId<UserProfile>) {
    if (!u.empresaSolicitadaId) {
      setMsg(`${u.nome} não declarou empresa no cadastro.`);
      return;
    }
    try {
      await updateDoc(doc(db, "users", u.id), {
        ativo: true,
        empresaId: u.empresaSolicitadaId,
        atualizadoEm: serverTimestamp(),
      });
      setMsg(`Gerente ${u.nome} autorizado em ${u.empresaSolicitadaNome}. ✅`);
    } catch {
      setMsg("Não consegui aprovar. Confira as regras publicadas.");
    }
  }

  async function recusar(u: ComId<UserProfile>) {
    if (!window.confirm(`Recusar ${u.nome}? A solicitação some de vez.`)) return;
    try {
      await deleteDoc(doc(db, "users", u.id));
      setMsg(`Solicitação de ${u.nome} recusada e apagada.`);
    } catch {
      setMsg("Não consegui recusar. Confira as regras publicadas.");
    }
  }

  return (
    <div className="space-y-8">
      <div>
        <h2 className="text-2xl font-bold">Área do TI</h2>
        <p className="text-sm text-zinc-500">
          Só você vê esta tela. Gerente novo só entra com a sua validação.
        </p>
      </div>

      {msg && <p className="text-sm text-zinc-300">{msg}</p>}

      <section>
        <h3 className="text-lg font-bold">
          Gerentes aguardando validação{" "}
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
                  · Gerente
                </span>
              </p>
              <p className="mt-1 text-sm text-zinc-400">
                {u.email} · pediu entrada em{" "}
                <strong className="text-zinc-200">
                  {u.empresaSolicitadaNome ?? "—"}
                </strong>
              </p>
              <div className="mt-4 flex flex-wrap gap-2">
                <button
                  onClick={() => aprovar(u)}
                  className="min-h-11 rounded-lg bg-emerald-600 px-4 font-bold text-white transition hover:bg-emerald-500 active:scale-95"
                >
                  Validar gerente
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
              Nenhum gerente aguardando validação.
            </p>
          )}
        </div>
      </section>
    </div>
  );
}
