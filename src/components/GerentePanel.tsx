"use client";

import { useEffect, useState, FormEvent } from "react";
import {
  addDoc,
  collection,
  doc,
  onSnapshot,
  query,
  serverTimestamp,
  updateDoc,
  where,
} from "firebase/firestore";
import { db, type UserProfile } from "@/lib/firebase";
import type { Equipe, Linha, Setor } from "@/lib/modelos";

type ComId<T> = T & { id: string };
type UsuarioComId = UserProfile & { id: string };

const inputCls =
  "w-full rounded-lg border border-zinc-700 bg-zinc-800 px-3 py-2.5 text-base text-white outline-none transition focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500";
const labelCls =
  "text-[13px] font-semibold uppercase tracking-wider text-zinc-300";
const btnCls =
  "rounded-lg bg-emerald-500 px-4 py-2.5 text-sm font-semibold text-emerald-950 transition hover:bg-emerald-400 disabled:cursor-not-allowed disabled:opacity-50";

/**
 * Painel do gerente: cadastra setores, linhas e equipes da empresa.
 * O gerente faz parte da equipe que cria (gerenteId = ele mesmo).
 * O cadastro de máquinas fica como próximo passo guiado.
 */
export function GerentePanel({
  perfil,
  uid,
}: {
  perfil: UserProfile;
  uid: string;
}) {
  const empresaId = perfil.empresaId;
  const [setores, setSetores] = useState<ComId<Setor>[]>([]);
  const [linhas, setLinhas] = useState<ComId<Linha>[]>([]);
  const [equipes, setEquipes] = useState<ComId<Equipe>[]>([]);
  const [usuarios, setUsuarios] = useState<UsuarioComId[]>([]);
  const [erro, setErro] = useState("");
  const [ok, setOk] = useState("");

  const [nomeSetor, setNomeSetor] = useState("");
  const [nomeLinha, setNomeLinha] = useState("");
  const [setorDaLinha, setSetorDaLinha] = useState("");
  const [nomeEquipe, setNomeEquipe] = useState("");
  const [setorEquipe, setSetorEquipe] = useState("");
  const [linhaEquipe, setLinhaEquipe] = useState("");
  const [supervisorId, setSupervisorId] = useState("");
  const [liderIds, setLiderIds] = useState<string[]>([]);

  useEffect(() => {
    if (!empresaId) return;
    const ouvir = <T,>(
      colecao: string,
      set: (v: ComId<T>[]) => void
    ) =>
      onSnapshot(
        query(collection(db, colecao), where("empresaId", "==", empresaId)),
        (snap) =>
          set(
            snap.docs.map((d) => ({ id: d.id, ...(d.data() as T) }))
          ),
        () => setErro(`Sem permissão para ler ${colecao}. Confira as regras publicadas.`)
      );

    const parar = [
      ouvir<Setor>("setores", setSetores),
      ouvir<Linha>("linhas", setLinhas),
      ouvir<Equipe>("equipes", setEquipes),
      onSnapshot(
        query(collection(db, "users"), where("empresaId", "==", empresaId)),
        (snap) =>
          setUsuarios(
            snap.docs
              .map((d) => ({ id: d.id, ...(d.data() as UserProfile) }))
              .filter((u) => u.ativo)
          ),
        () => {}
      ),
    ];
    return () => parar.forEach((p) => p());
  }, [empresaId]);

  if (!empresaId) {
    return (
      <section className="mb-6 rounded-xl border border-amber-900/60 bg-amber-950/20 p-5">
        <h2 className="text-sm font-semibold text-amber-300">
          Falta vincular sua empresa
        </h2>
        <p className="mt-1 text-sm text-zinc-400">
          Seu usuário ainda não tem <code>empresaId</code>. O TI precisa
          criar a empresa no Firestore e preencher esse campo no seu perfil
          para liberar o cadastro de setores, linhas e equipes.
        </p>
      </section>
    );
  }

  async function criar(
    e: FormEvent,
    colecao: string,
    dados: Record<string, unknown>,
    sucesso: string,
    limpar: () => void
  ) {
    e.preventDefault();
    setErro("");
    setOk("");
    try {
      await addDoc(collection(db, colecao), {
        ...dados,
        empresaId,
        ativo: true,
        criadoEm: serverTimestamp(),
        atualizadoEm: serverTimestamp(),
      });
      setOk(sucesso);
      limpar();
    } catch {
      setErro(`Não consegui criar em ${colecao}. Confira se as regras novas foram publicadas.`);
    }
  }

  async function editarNome(colecao: string, id: string, nomeAtual: string) {
    const novo = window.prompt("Novo nome:", nomeAtual)?.trim();
    if (!novo || novo === nomeAtual) return;
    setErro("");
    try {
      await updateDoc(doc(db, colecao, id), {
        nome: novo,
        atualizadoEm: serverTimestamp(),
      });
      setOk(`Renomeado para "${novo}".`);
    } catch {
      setErro("Não consegui editar. Confira as regras publicadas.");
    }
  }

  async function alternarAtivo(
    colecao: string,
    id: string,
    nome: string,
    ativo: boolean
  ) {
    const acao = ativo ? "desativar" : "reativar";
    if (!window.confirm(`Quer ${acao} "${nome}"? O histórico é mantido.`))
      return;
    setErro("");
    try {
      await updateDoc(doc(db, colecao, id), {
        ativo: !ativo,
        atualizadoEm: serverTimestamp(),
      });
      setOk(`"${nome}" ${ativo ? "desativado" : "reativado"}.`);
    } catch {
      setErro("Não consegui alterar. Confira as regras publicadas.");
    }
  }

  const botoesItem = (
    colecao: string,
    item: { id: string; nome: string; ativo: boolean }
  ) => (
    <span className="ml-2 inline-flex gap-2 text-xs">
      <button
        type="button"
        onClick={() => editarNome(colecao, item.id, item.nome)}
        className="text-zinc-400 underline-offset-2 transition hover:text-white hover:underline"
      >
        editar
      </button>
      <button
        type="button"
        onClick={() => alternarAtivo(colecao, item.id, item.nome, item.ativo)}
        className={
          item.ativo
            ? "text-red-400/80 underline-offset-2 transition hover:text-red-300 hover:underline"
            : "text-emerald-400 underline-offset-2 transition hover:underline"
        }
      >
        {item.ativo ? "desativar" : "reativar"}
      </button>
    </span>
  );

  const tile = (
    colecao: string,
    item: { id: string; nome: string; ativo: boolean },
    detalhe: string,
    cor: string
  ) => (
    <div
      key={item.id}
      className={`rounded-xl border border-zinc-800 bg-zinc-950/60 p-4 ${item.ativo ? "" : "opacity-40"}`}
    >
      <div className={`mb-3 flex h-10 w-10 items-center justify-center rounded-lg text-lg font-bold text-white ${cor}`}>
        {item.nome.trim().charAt(0).toUpperCase() || "?"}
      </div>
      <p className="text-sm font-semibold text-white">
        {item.nome}
        {!item.ativo && " (inativo)"}
      </p>
      <p className="mt-0.5 text-xs text-zinc-500">{detalhe}</p>
      <div className="mt-2">{botoesItem(colecao, item)}</div>
    </div>
  );

  const supervisores = usuarios.filter((u) => u.cargo === "supervisor");
  const lideres = usuarios.filter((u) => u.cargo === "lider");
  const nomeSetorDe = (id: string) =>
    setores.find((s) => s.id === id)?.nome ?? "—";
  const nomeLinhaDe = (id: string) =>
    linhas.find((l) => l.id === id)?.nome ?? "—";
  const nomeUsuarioDe = (id: string | null) =>
    usuarios.find((u) => u.id === id)?.nome ?? "—";

  return (
    <section className="mb-6 rounded-xl border border-zinc-800 bg-zinc-900 p-6">
      <h2 className="text-base font-semibold">Estrutura da operação</h2>
      <p className="mt-1 text-xs text-zinc-500">
        Setores, linhas e equipes da sua empresa. Você, gerente, faz parte
        das equipes que cria.
      </p>

      {erro && <p className="mt-4 text-sm font-medium text-red-400">{erro}</p>}
      {ok && <p className="mt-4 text-sm font-medium text-emerald-400">{ok}</p>}

      <div className="mt-6 grid gap-6 lg:grid-cols-3">
        {/* SETOR */}
        <form
          onSubmit={(e) =>
            criar(e, "setores", { nome: nomeSetor.trim() }, `Setor "${nomeSetor.trim()}" criado.`, () =>
              setNomeSetor("")
            )
          }
          className="space-y-3"
        >
          <h3 className="text-sm font-semibold text-emerald-400">1 · Setor</h3>
          <div>
            <label className={labelCls}>Nome do setor</label>
            <input
              value={nomeSetor}
              onChange={(e) => setNomeSetor(e.target.value)}
              placeholder="Ex.: Sólidos"
              required
              className={`${inputCls} mt-1.5`}
            />
          </div>
          <button type="submit" className={btnCls}>
            Criar setor
          </button>
          <div className="grid grid-cols-2 gap-3 pt-1">
            {setores.map((s) =>
              tile("setores", s, `${linhas.filter((l) => l.setorId === s.id && l.ativo).length} linha(s)`, "bg-blue-600")
            )}
          </div>
          {setores.length === 0 && <p className="text-sm text-zinc-600">Nenhum setor ainda.</p>}
        </form>

        {/* LINHA */}
        <form
          onSubmit={(e) =>
            criar(
              e,
              "linhas",
              { nome: nomeLinha.trim(), setorId: setorDaLinha },
              `Linha "${nomeLinha.trim()}" criada.`,
              () => setNomeLinha("")
            )
          }
          className="space-y-3"
        >
          <h3 className="text-sm font-semibold text-emerald-400">2 · Linha</h3>
          <div>
            <label className={labelCls}>Setor da linha</label>
            <select
              value={setorDaLinha}
              onChange={(e) => setSetorDaLinha(e.target.value)}
              required
              className={`${inputCls} mt-1.5`}
            >
              <option value="">Escolha o setor…</option>
              {setores.filter((s) => s.ativo).map((s) => (
                <option key={s.id} value={s.id}>
                  {s.nome}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className={labelCls}>Nome da linha</label>
            <input
              value={nomeLinha}
              onChange={(e) => setNomeLinha(e.target.value)}
              placeholder="Ex.: Linha 1"
              required
              className={`${inputCls} mt-1.5`}
            />
          </div>
          <button type="submit" className={btnCls} disabled={setores.length === 0}>
            Criar linha
          </button>
          <div className="grid grid-cols-2 gap-3 pt-1">
            {linhas.map((l) => tile("linhas", l, nomeSetorDe(l.setorId), "bg-violet-600"))}
          </div>
          {linhas.length === 0 && <p className="text-sm text-zinc-600">Nenhuma linha ainda.</p>}
        </form>

        {/* EQUIPE */}
        <form
          onSubmit={(e) =>
            criar(
              e,
              "equipes",
              {
                nome: nomeEquipe.trim(),
                setorId: setorEquipe,
                linhaId: linhaEquipe,
                gerenteId: uid,
                supervisorId: supervisorId || null,
                liderIds,
              },
              `Equipe "${nomeEquipe.trim()}" criada — com você dentro.`,
              () => {
                setNomeEquipe("");
                setLiderIds([]);
              }
            )
          }
          className="space-y-3"
        >
          <h3 className="text-sm font-semibold text-emerald-400">3 · Equipe</h3>
          <div>
            <label className={labelCls}>Nome da equipe</label>
            <input
              value={nomeEquipe}
              onChange={(e) => setNomeEquipe(e.target.value)}
              placeholder="Ex.: Equipe A"
              required
              className={`${inputCls} mt-1.5`}
            />
          </div>
          <div>
            <label className={labelCls}>Setor</label>
            <select
              value={setorEquipe}
              onChange={(e) => {
                setSetorEquipe(e.target.value);
                setLinhaEquipe("");
              }}
              required
              className={`${inputCls} mt-1.5`}
            >
              <option value="">Escolha o setor…</option>
              {setores.filter((s) => s.ativo).map((s) => (
                <option key={s.id} value={s.id}>
                  {s.nome}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className={labelCls}>Linha</label>
            <select
              value={linhaEquipe}
              onChange={(e) => setLinhaEquipe(e.target.value)}
              required
              className={`${inputCls} mt-1.5`}
            >
              <option value="">Escolha a linha…</option>
              {linhas
                .filter((l) => l.ativo && (!setorEquipe || l.setorId === setorEquipe))
                .map((l) => (
                  <option key={l.id} value={l.id}>
                    {l.nome}
                  </option>
                ))}
            </select>
          </div>
          <div>
            <label className={labelCls}>Supervisor</label>
            <select
              value={supervisorId}
              onChange={(e) => setSupervisorId(e.target.value)}
              className={`${inputCls} mt-1.5`}
            >
              <option value="">Definir depois</option>
              {supervisores.map((u) => (
                <option key={u.id} value={u.id}>
                  {u.nome}
                </option>
              ))}
            </select>
          </div>
          <div>
            <span className={labelCls}>Líderes</span>
            <div className="mt-1.5 space-y-1.5">
              {lideres.map((u) => (
                <label key={u.id} className="flex items-center gap-2 text-sm text-zinc-300">
                  <input
                    type="checkbox"
                    checked={liderIds.includes(u.id)}
                    onChange={(e) =>
                      setLiderIds((atual) =>
                        e.target.checked
                          ? [...atual, u.id]
                          : atual.filter((id) => id !== u.id)
                      )
                    }
                    className="h-4 w-4 accent-emerald-500"
                  />
                  {u.nome}
                </label>
              ))}
              {lideres.length === 0 && (
                <p className="text-sm text-zinc-600">
                  Nenhum líder ativo na empresa ainda.
                </p>
              )}
            </div>
          </div>
          <button type="submit" className={btnCls} disabled={linhas.length === 0}>
            Criar equipe
          </button>
        </form>
      </div>

      {equipes.length > 0 && (
        <div className="mt-8 border-t border-zinc-800 pt-5">
          <h3 className="text-sm font-semibold">Equipes criadas</h3>
          <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {equipes.map((eq) =>
              tile(
                "equipes",
                eq,
                `${nomeSetorDe(eq.setorId)} / ${nomeLinhaDe(eq.linhaId)} · supervisor: ${nomeUsuarioDe(eq.supervisorId)} · líderes: ${eq.liderIds.length ? eq.liderIds.map((id) => nomeUsuarioDe(id)).join(", ") : "—"}`,
                "bg-emerald-600"
              )
            )}
          </div>
        </div>
      )}
    </section>
  );
}
