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

const CORES = [
  { id: "azul", classe: "bg-blue-600", anel: "ring-blue-500" },
  { id: "verde", classe: "bg-emerald-600", anel: "ring-emerald-500" },
  { id: "roxo", classe: "bg-violet-600", anel: "ring-violet-500" },
  { id: "laranja", classe: "bg-orange-600", anel: "ring-orange-500" },
  { id: "rosa", classe: "bg-pink-600", anel: "ring-pink-500" },
  { id: "ciano", classe: "bg-cyan-600", anel: "ring-cyan-500" },
  { id: "vermelho", classe: "bg-red-600", anel: "ring-red-500" },
  { id: "amarelo", classe: "bg-yellow-500", anel: "ring-yellow-400" },
];

const corDe = (id?: string) => CORES.find((c) => c.id === id) ?? CORES[0];

const inputCls =
  "w-full rounded-lg border border-zinc-700 bg-zinc-800 px-3 py-2.5 text-base text-white outline-none transition focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500";
const labelCls =
  "text-[13px] font-semibold uppercase tracking-wider text-zinc-300";
const btnCls =
  "rounded-lg bg-emerald-500 px-4 py-2.5 text-sm font-semibold text-emerald-950 transition hover:bg-emerald-400 disabled:cursor-not-allowed disabled:opacity-50";
const cardCls = "rounded-xl border border-zinc-800 bg-zinc-900 p-5";

/**
 * Estrutura da operação, em seções separadas:
 * Setores (cards clicáveis, com cor própria) → painel do setor
 * com suas linhas e equipes. Criação em cards próprios.
 */
export function GerentePanel({
  perfil,
  uid,
  setorInicial,
}: {
  perfil: UserProfile;
  uid: string;
  setorInicial?: string | null;
}) {
  const empresaId = perfil.empresaId;
  const [setores, setSetores] = useState<ComId<Setor>[]>([]);
  const [linhas, setLinhas] = useState<ComId<Linha>[]>([]);
  const [equipes, setEquipes] = useState<ComId<Equipe>[]>([]);
  const [usuarios, setUsuarios] = useState<UsuarioComId[]>([]);
  const [erro, setErro] = useState("");
  const [ok, setOk] = useState("");
  const [setorAberto, setSetorAberto] = useState<string | null>(setorInicial ?? null);

  const [nomeSetor, setNomeSetor] = useState("");
  const [corSetor, setCorSetor] = useState("azul");
  const [nomeLinha, setNomeLinha] = useState("");
  const [setorDaLinha, setSetorDaLinha] = useState("");
  const [nomeEquipe, setNomeEquipe] = useState("");
  const [setorEquipe, setSetorEquipe] = useState("");
  const [linhaEquipe, setLinhaEquipe] = useState("");
  const [supervisorId, setSupervisorId] = useState("");
  const [liderIds, setLiderIds] = useState<string[]>([]);

  useEffect(() => {
    if (!empresaId) return;
    const ouvir = <T,>(colecao: string, set: (v: ComId<T>[]) => void) =>
      onSnapshot(
        query(collection(db, colecao), where("empresaId", "==", empresaId)),
        (snap) => set(snap.docs.map((d) => ({ id: d.id, ...(d.data() as T) }))),
        () =>
          setErro(
            `Sem permissão para ler ${colecao}. Confira as regras publicadas.`
          )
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
      <section className="rounded-xl border border-amber-900/60 bg-amber-950/20 p-5">
        <h2 className="text-sm font-semibold text-amber-300">
          Falta vincular sua empresa
        </h2>
        <p className="mt-1 text-sm text-zinc-400">
          Seu usuário ainda não tem <code>empresaId</code>. O TI precisa
          criar a empresa no Firestore e preencher esse campo no seu perfil.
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
      setErro(
        `Não consegui criar em ${colecao}. Confira se as regras novas foram publicadas.`
      );
    }
  }

  async function editarNome(colecao: string, id: string, nomeAtual: string) {
    const novo = window.prompt("Novo nome:", nomeAtual)?.trim();
    if (!novo || novo === nomeAtual) return;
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
    if (
      !window.confirm(
        `Quer ${ativo ? "desativar" : "reativar"} "${nome}"? O histórico é mantido.`
      )
    )
      return;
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

  async function trocarCor(setor: ComId<Setor>, cor: string) {
    try {
      await updateDoc(doc(db, "setores", setor.id), {
        cor,
        atualizadoEm: serverTimestamp(),
      });
    } catch {
      setErro("Não consegui trocar a cor.");
    }
  }

  const botoesItem = (
    colecao: string,
    item: { id: string; nome: string; ativo: boolean }
  ) => (
    <span className="inline-flex gap-3 text-xs">
      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          editarNome(colecao, item.id, item.nome);
        }}
        className="text-zinc-400 underline-offset-2 transition hover:text-white hover:underline"
      >
        editar
      </button>
      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          alternarAtivo(colecao, item.id, item.nome, item.ativo);
        }}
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

  const supervisores = usuarios.filter((u) => u.cargo === "supervisor");
  const lideres = usuarios.filter((u) => u.cargo === "lider");
  const nomeSetorDe = (id: string) =>
    setores.find((s) => s.id === id)?.nome ?? "—";
  const nomeLinhaDe = (id: string) =>
    linhas.find((l) => l.id === id)?.nome ?? "—";
  const nomeUsuarioDe = (id: string | null) =>
    usuarios.find((u) => u.id === id)?.nome ?? "—";

  const setorSel = setores.find((s) => s.id === setorAberto) ?? null;

  return (
    <div className="space-y-8">
      {erro && <p className="text-sm font-medium text-red-400">{erro}</p>}
      {ok && <p className="text-sm font-medium text-emerald-400">{ok}</p>}

      {/* ===== SEÇÃO SETORES ===== */}
      <section>
        <h2 className="text-lg font-bold">Setores</h2>
        <p className="mt-0.5 text-sm text-zinc-500">
          Toque num setor para abrir o painel dele.
        </p>
        <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {setores.map((s) => {
            const cor = corDe(s.cor);
            const qtdLinhas = linhas.filter(
              (l) => l.setorId === s.id && l.ativo
            ).length;
            const qtdEquipes = equipes.filter(
              (eq) => eq.setorId === s.id && eq.ativo
            ).length;
            return (
              <div
                key={s.id}
                onClick={() => s.ativo && setSetorAberto(s.id)}
                className={`overflow-hidden rounded-xl border border-zinc-800 bg-zinc-900 text-left transition ${
                  s.ativo
                    ? "cursor-pointer hover:border-zinc-600"
                    : "opacity-40"
                } ${setorAberto === s.id ? `ring-2 ${cor.anel}` : ""}`}
              >
                <div className={`h-2 ${cor.classe}`} />
                <div className="p-5">
                  <div className="flex items-center gap-3">
                    <span
                      className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-xl text-xl font-bold text-white ${cor.classe}`}
                    >
                      {s.nome.trim().charAt(0).toUpperCase() || "?"}
                    </span>
                    <div className="min-w-0">
                      <p className="truncate text-xl font-bold text-white">
                        {s.nome}
                        {!s.ativo && (
                          <span className="text-sm font-normal text-zinc-500">
                            {" "}
                            (inativo)
                          </span>
                        )}
                      </p>
                      <p className="text-xs text-zinc-500">
                        {qtdLinhas} linha(s) · {qtdEquipes} equipe(s)
                      </p>
                    </div>
                  </div>
                  <div
                    className="mt-4 flex flex-wrap items-center justify-between gap-2"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <span className="flex flex-wrap gap-1.5">
                      {CORES.map((c) => (
                        <button
                          key={c.id}
                          type="button"
                          aria-label={`Cor ${c.id}`}
                          onClick={() => trocarCor(s, c.id)}
                          className={`h-5 w-5 rounded-full ${c.classe} transition ${
                            (s.cor ?? "azul") === c.id
                              ? "ring-2 ring-white ring-offset-2 ring-offset-zinc-900"
                              : "opacity-50 hover:opacity-100"
                          }`}
                        />
                      ))}
                    </span>
                    {botoesItem("setores", s)}
                  </div>
                </div>
              </div>
            );
          })}
          {setores.length === 0 && (
            <p className="text-sm text-zinc-600">
              Nenhum setor ainda. Crie o primeiro abaixo.
            </p>
          )}
        </div>
      </section>

      {/* ===== PAINEL DO SETOR ===== */}
      {setorSel && (
        <section className={cardCls}>
          <div className="flex items-center justify-between gap-3">
            <h2 className="flex items-center gap-3 text-xl font-bold">
              <span
                className={`flex h-10 w-10 items-center justify-center rounded-lg text-lg font-bold text-white ${corDe(setorSel.cor).classe}`}
              >
                {setorSel.nome.trim().charAt(0).toUpperCase()}
              </span>
              Setor {setorSel.nome}
            </h2>
            <button
              onClick={() => setSetorAberto(null)}
              className="rounded-lg border border-zinc-700 px-3 py-1.5 text-xs font-medium text-zinc-300 transition hover:bg-zinc-800"
            >
              Fechar
            </button>
          </div>

          <h3 className="mt-6 text-sm font-semibold uppercase tracking-wider text-zinc-400">
            Linhas
          </h3>
          <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {linhas
              .filter((l) => l.setorId === setorSel.id)
              .map((l) => (
                <div
                  key={l.id}
                  className={`rounded-xl border border-zinc-800 bg-zinc-950/60 p-4 ${l.ativo ? "" : "opacity-40"}`}
                >
                  <p className="text-lg font-bold text-white">
                    {l.nome}
                    {!l.ativo && (
                      <span className="text-sm font-normal text-zinc-500">
                        {" "}
                        (inativa)
                      </span>
                    )}
                  </p>
                  <div className="mt-2">{botoesItem("linhas", l)}</div>
                </div>
              ))}
            {linhas.filter((l) => l.setorId === setorSel.id).length === 0 && (
              <p className="text-sm text-zinc-600">
                Nenhuma linha neste setor ainda.
              </p>
            )}
          </div>

          <h3 className="mt-6 text-sm font-semibold uppercase tracking-wider text-zinc-400">
            Equipes e turnos
          </h3>
          <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {equipes
              .filter((eq) => eq.setorId === setorSel.id)
              .map((eq) => (
                <div
                  key={eq.id}
                  className={`rounded-xl border border-zinc-800 bg-zinc-950/60 p-4 ${eq.ativo ? "" : "opacity-40"}`}
                >
                  <p className="text-lg font-bold text-white">
                    {eq.nome}
                    {!eq.ativo && (
                      <span className="text-sm font-normal text-zinc-500">
                        {" "}
                        (inativa)
                      </span>
                    )}
                  </p>
                  <p className="mt-1 text-xs text-zinc-500">
                    {nomeLinhaDe(eq.linhaId)} · supervisor:{" "}
                    {nomeUsuarioDe(eq.supervisorId)} · líderes:{" "}
                    {eq.liderIds.length
                      ? eq.liderIds.map((id) => nomeUsuarioDe(id)).join(", ")
                      : "—"}
                  </p>
                  <div className="mt-2">{botoesItem("equipes", eq)}</div>
                </div>
              ))}
            {equipes.filter((eq) => eq.setorId === setorSel.id).length ===
              0 && (
              <p className="text-sm text-zinc-600">
                Nenhuma equipe neste setor ainda.
              </p>
            )}
          </div>
        </section>
      )}

      {/* ===== CRIAÇÃO, CARDS SEPARADOS ===== */}
      <section>
        <h2 className="text-lg font-bold">Criar</h2>
        <div className="mt-4 grid items-start gap-4 lg:grid-cols-3">
          <form
            onSubmit={(e) =>
              criar(
                e,
                "setores",
                { nome: nomeSetor.trim(), cor: corSetor },
                `Setor "${nomeSetor.trim()}" criado.`,
                () => setNomeSetor("")
              )
            }
            className={`${cardCls} space-y-3`}
          >
            <h3 className="text-sm font-semibold text-emerald-400">
              1 · Novo setor
            </h3>
            <div>
              <label className={labelCls}>Nome do setor</label>
              <input
                value={nomeSetor}
                onChange={(e) => setNomeSetor(e.target.value)}
                placeholder="Ex.: Freios"
                required
                className={`${inputCls} mt-1.5`}
              />
            </div>
            <div>
              <span className={labelCls}>Cor do card</span>
              <div className="mt-2 flex flex-wrap gap-2">
                {CORES.map((c) => (
                  <button
                    key={c.id}
                    type="button"
                    aria-label={`Cor ${c.id}`}
                    onClick={() => setCorSetor(c.id)}
                    className={`h-7 w-7 rounded-full ${c.classe} transition ${
                      corSetor === c.id
                        ? "ring-2 ring-white ring-offset-2 ring-offset-zinc-900"
                        : "opacity-50 hover:opacity-100"
                    }`}
                  />
                ))}
              </div>
            </div>
            <button type="submit" className={btnCls}>
              Criar setor
            </button>
          </form>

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
            className={`${cardCls} space-y-3`}
          >
            <h3 className="text-sm font-semibold text-emerald-400">
              2 · Nova linha
            </h3>
            <div>
              <label className={labelCls}>Setor da linha</label>
              <select
                value={setorDaLinha}
                onChange={(e) => setSetorDaLinha(e.target.value)}
                required
                className={`${inputCls} mt-1.5`}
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
            </div>
            <div>
              <label className={labelCls}>Nome da linha</label>
              <input
                value={nomeLinha}
                onChange={(e) => setNomeLinha(e.target.value)}
                placeholder="Ex.: Linha Fiat"
                required
                className={`${inputCls} mt-1.5`}
              />
            </div>
            <button
              type="submit"
              className={btnCls}
              disabled={setores.filter((s) => s.ativo).length === 0}
            >
              Criar linha
            </button>
          </form>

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
            className={`${cardCls} space-y-3`}
          >
            <h3 className="text-sm font-semibold text-emerald-400">
              3 · Nova equipe / turno
            </h3>
            <div>
              <label className={labelCls}>Nome da equipe</label>
              <input
                value={nomeEquipe}
                onChange={(e) => setNomeEquipe(e.target.value)}
                placeholder="Ex.: Equipe 3 turno"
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
                {setores
                  .filter((s) => s.ativo)
                  .map((s) => (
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
                  .filter(
                    (l) => l.ativo && (!setorEquipe || l.setorId === setorEquipe)
                  )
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
                  <label
                    key={u.id}
                    className="flex items-center gap-2 text-sm text-zinc-300"
                  >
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
            <button
              type="submit"
              className={btnCls}
              disabled={linhas.filter((l) => l.ativo).length === 0}
            >
              Criar equipe
            </button>
          </form>
        </div>
      </section>
    </div>
  );
}
