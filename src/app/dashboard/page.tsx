"use client";

import { useEffect, useState } from "react";
import { auth, db, type UserProfile } from "@/lib/firebase";
import { onAuthStateChanged, sendEmailVerification, signOut, type User } from "firebase/auth";
import { doc, getDoc, serverTimestamp, updateDoc } from "firebase/firestore";
import { AguardandoAprovacao } from "@/components/AguardandoAprovacao";
import { GerentePanel } from "@/components/GerentePanel";
import { PerfilPanel } from "@/components/PerfilPanel";
import { SetoresPainel } from "@/components/SetoresPainel";
import { PainelSetor } from "@/components/PainelSetor";
import { EmpresaBanner } from "@/components/EmpresaBanner";

const basePath = process.env.NEXT_PUBLIC_BASE_PATH ?? "";

const producaoSemanal = [
  { dia: "Seg", producao: 1240 },
  { dia: "Ter", producao: 1380 },
  { dia: "Qua", producao: 1190 },
  { dia: "Qui", producao: 1520 },
  { dia: "Sex", producao: 1410 },
  { dia: "Sáb", producao: 980 },
  { dia: "Dom", producao: 720 },
];

const setores = [
  { nome: "Sólidos", producao: 4820, percentual: 86 },
  { nome: "Sachê", producao: 3610, percentual: 74 },
  { nome: "Cápsulas", producao: 2980, percentual: 68 },
  { nome: "Embalagem", producao: 4210, percentual: 81 },
];

const ocorrencias = [
  {
    horario: "14:32",
    setor: "Sólidos",
    tipo: "Parada",
    descricao: "Ajuste de equipamento",
    status: "Em análise",
  },
  {
    horario: "13:18",
    setor: "Embalagem",
    tipo: "Produção",
    descricao: "Meta diária atingida",
    status: "Concluído",
  },
  {
    horario: "11:47",
    setor: "Cápsulas",
    tipo: "Qualidade",
    descricao: "Inspeção de rotina",
    status: "Concluído",
  },
  {
    horario: "10:21",
    setor: "Sachê",
    tipo: "Parada",
    descricao: "Troca de formato",
    status: "Concluído",
  },
];

// Rótulos bonitos para exibir o cargo na tela.
const rotuloCargo: Record<string, string> = {
  lider: "Líder",
  supervisor: "Supervisor",
  gerente: "Gerente operacional",
};

export default function DashboardPage() {
  const [usuario, setUsuario] = useState<User | null>(null);
  const [perfil, setPerfil] = useState<UserProfile | null>(null);
  const [carregando, setCarregando] = useState(true);
  const [tela, setTela] = useState<"painel" | "estrutura" | "perfil" | "setor">("painel");
  const [setorInicial, setSetorInicial] = useState<string | null>(null);
  const [cabecalhoCompacto, setCabecalhoCompacto] = useState(false);

  // Ao rolar, o cabeçalho encolhe para dar espaço ao painel.
  useEffect(() => {
    const aoRolar = () => setCabecalhoCompacto(window.scrollY > 260);
    aoRolar();
    window.addEventListener("scroll", aoRolar, { passive: true });
    return () => window.removeEventListener("scroll", aoRolar);
  }, []);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      if (!user) {
        window.location.href = `${basePath}/login`;
        return;
      }

      setUsuario(user);

      // Busca o perfil do usuário no Firestore usando o uid como ID do doc.
      try {
        const snap = await getDoc(doc(db, "users", user.uid));
        if (snap.exists()) {
          let dados = snap.data() as UserProfile;

          // Confirmou o e-mail? A conta se ativa sozinha e entra
          // na empresa escolhida no cadastro (sem TI, sem gerente).
          await user.reload();
          if (
            user.emailVerified &&
            !dados.ativo &&
            dados.empresaSolicitadaId
          ) {
            await updateDoc(doc(db, "users", user.uid), {
              ativo: true,
              empresaId: dados.empresaSolicitadaId,
              atualizadoEm: serverTimestamp(),
            });
            dados = {
              ...dados,
              ativo: true,
              empresaId: dados.empresaSolicitadaId,
            };
          }

          setPerfil(dados);
        } else {
          setPerfil(null);
        }
      } catch (err) {
        console.error("[dashboard] erro ao ler perfil:", err);
        setPerfil(null);
      }

      setCarregando(false);
    });

    return () => unsubscribe();
  }, []);

  async function handleLogout() {
    await signOut(auth);
    window.location.href = `${basePath}/login`;
  }

  // Da tela de "aguardando confirmação": sai da conta e volta
  // para a tela inicial (a landing, com o botão LOGIN).
  async function handleVoltarInicio() {
    await signOut(auth);
    window.location.href = `${basePath}/`;
  }

  if (carregando) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-zinc-950 text-zinc-400 text-sm">
        Carregando painel do VIGA...
      </main>
    );
  }


  // Conta sem perfil ou aguardando confirmação não acessa o painel:
  // mostra a telinha simpática de "conta criada, aguarde a confirmação".
  if (!perfil || !perfil.ativo) {
    return (
      <AguardandoAprovacao
        nome={perfil?.nome || usuario?.displayName}
        email={usuario?.email}
        onReenviarEmail={
          usuario
            ? async () => {
                await sendEmailVerification(usuario, {
                  url: `${window.location.origin}${basePath}/login`,
                });
              }
            : undefined
        }
        onVoltarInicio={handleVoltarInicio}
      />
    );
  }

  const maiorProducao = Math.max(
    ...producaoSemanal.map((item) => item.producao)
  );

  const itensMenu = [
    { id: "painel" as const, rotulo: "Painel", icone: "▦" },
    ...(perfil.cargo === "gerente"
      ? [{ id: "estrutura" as const, rotulo: "Estrutura", icone: "▤" }]
      : []),
    { id: "perfil" as const, rotulo: "Perfil", icone: "◉" },
  ];
  const inicial = (perfil.nome || "?").trim().charAt(0).toUpperCase();

  return (
    <main className="flex min-h-screen overflow-x-clip bg-zinc-950 text-white">
      <style>{`
        @keyframes viga-fumaca {
          0%, 72%, 100% { box-shadow: 0 0 0 0 rgba(16,185,129,0); transform: translateX(0); }
          76% { box-shadow: 0 0 18px 2px rgba(16,185,129,0.55); transform: translateX(0.5px); }
          80% { transform: translateX(-0.5px); }
          84% { box-shadow: 0 0 26px 6px rgba(16,185,129,0.35); transform: translateX(0.5px); }
          88% { transform: translateX(0); }
        }
        @keyframes viga-brilho {
          0%, 70%, 100% { transform: translateX(-130%) skewX(-18deg); opacity: 0; }
          78% { opacity: 0.55; }
          92% { transform: translateX(230%) skewX(-18deg); opacity: 0; }
        }
        .viga-painel-destaque {
          background: linear-gradient(120deg, rgba(16,185,129,0.28), rgba(16,185,129,0.10));
          border: 1px solid rgba(16,185,129,0.45);
          animation: viga-fumaca 5s ease-in-out infinite;
        }
        .viga-painel-destaque::after {
          content: "";
          position: absolute;
          top: 0; bottom: 0;
          width: 45%;
          background: linear-gradient(90deg, transparent, rgba(167,243,208,0.5), transparent);
          animation: viga-brilho 5s ease-in-out infinite;
          pointer-events: none;
        }
      `}</style>
      {/* BARRA LATERAL */}
      <aside className={`sticky top-0 h-dvh w-16 shrink-0 flex-col items-center overflow-y-auto border-r border-zinc-800 bg-zinc-900 py-4 md:w-56 md:items-stretch md:px-3 ${tela === "painel" ? "hidden md:flex" : "flex"}`}>
        <button
          onClick={() => setTela("perfil")}
          className="mb-6 flex flex-col items-center gap-2 md:flex-row md:px-2"
          aria-label="Abrir perfil"
        >
          {perfil.foto ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={perfil.foto} alt="" className="h-11 w-11 rounded-full object-cover" />
          ) : (
            <span className="flex h-11 w-11 items-center justify-center rounded-full bg-emerald-600 text-lg font-bold">
              {inicial}
            </span>
          )}
          <span className="hidden text-left md:block">
            <span className="block text-sm font-semibold leading-tight">{perfil.nome}</span>
            <span className="block text-xs text-zinc-500">
              {rotuloCargo[perfil.cargo] ?? perfil.cargo}
            </span>
          </span>
        </button>

        <nav className="flex w-full flex-1 flex-col gap-1 px-1 md:px-0">
          {itensMenu.map((item) => (
            <button
              key={item.id}
              onClick={() => setTela(item.id)}
              className={`relative flex w-full flex-col items-center gap-1 overflow-hidden rounded-lg px-1 py-2.5 text-[10px] font-medium transition md:flex-row md:gap-3 md:px-2 md:text-sm ${
                item.id === "painel"
                  ? "viga-painel-destaque font-bold text-emerald-200"
                  : tela === item.id
                    ? "bg-emerald-600/15 text-emerald-300"
                    : "text-zinc-400 hover:bg-zinc-800 hover:text-white"
              }`}
            >
              <span className="text-lg leading-none">{item.icone}</span>
              {item.rotulo}
            </button>
          ))}
        </nav>

        <button
          onClick={handleLogout}
          className="rounded-lg px-2 py-2.5 text-[10px] font-medium text-zinc-400 transition hover:bg-zinc-800 hover:text-white md:text-left md:text-sm"
        >
          Sair
        </button>
      </aside>

      {tela === "painel" && (
        <button
          onClick={() => setTela("estrutura")}
          aria-label="Abrir menu"
          className="fixed bottom-6 right-6 z-10 flex h-[72px] w-[72px] items-center justify-center rounded-full bg-gradient-to-br from-emerald-400 to-emerald-700 text-4xl shadow-[0_10px_30px_rgba(16,185,129,0.45)] ring-2 ring-emerald-300/60 transition active:scale-95 md:hidden"
        >
          🚀
        </button>
      )}
      <div className="min-w-0 flex-1">
      <div className="mx-auto max-w-7xl p-4 md:p-8">

        {/* BARRA COMPACTA: aparece por cima ao rolar, sem mudar a altura
            da página (o cabeçalho grande rola junto e sai da tela).
            Antes o próprio cabeçalho encolhia sendo sticky, a página
            perdia altura, o scroll voltava e ele ficava expandindo e
            encolhendo em loop, sobrepondo os textos no mobile. */}
        <div
          aria-hidden={!cabecalhoCompacto}
          className={`fixed right-0 top-0 z-30 transition-all duration-300 ${
            tela === "painel" ? "left-0 md:left-56" : "left-16 md:left-56"
          } ${
            cabecalhoCompacto
              ? "translate-y-0 opacity-100"
              : "pointer-events-none -translate-y-full opacity-0"
          }`}
        >
          <div className="flex items-center justify-between gap-3 border-b border-emerald-100 bg-gradient-to-br from-white via-emerald-50 to-zinc-200 px-4 py-2.5 text-zinc-950 shadow-[0_14px_36px_rgba(0,0,0,0.35)] md:px-8">
            <span className="min-w-0 truncate text-base font-black tracking-tight md:text-lg">
              Olá, {perfil?.nome || usuario?.displayName || usuario?.email}
            </span>
            <EmpresaBanner empresaId={perfil.empresaId} compacto />
          </div>
        </div>

        {/* HEADER */}
        <header className="-mx-4 mb-8 flex flex-col gap-5 overflow-hidden rounded-b-[2rem] border-b border-emerald-100 bg-gradient-to-br from-white via-emerald-50 to-zinc-200 px-5 pb-6 pt-5 text-zinc-950 shadow-[0_18px_50px_rgba(0,0,0,0.35)] md:-mx-8 md:flex-row md:items-center md:justify-between md:px-8">
          <div>
            <span className="text-xs font-bold uppercase tracking-[0.24em] text-emerald-700">
              VIGA Operacional
            </span>

            <h1 className="mt-2 text-3xl font-black tracking-tight text-zinc-950 md:text-4xl">
              Olá, {perfil?.nome || usuario?.displayName || usuario?.email}
            </h1>

            {/* BADGE DE CARGO + SETOR (novo) */}
            <div className="mt-2 flex flex-wrap items-center gap-2">
              {perfil ? (
                <>
                  <span className="inline-flex items-center rounded-full border border-emerald-700/20 bg-emerald-600/10 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-emerald-800">
                    {rotuloCargo[perfil.cargo] ?? perfil.cargo}
                  </span>
                  {perfil.setor && (
                    <span className="inline-flex items-center rounded-full border border-zinc-700 bg-zinc-900 px-3 py-0.5 text-[11px] text-zinc-400">
                      {perfil.setor}
                    </span>
                  )}
                  {!perfil.ativo && (
                    <span className="inline-flex items-center rounded-full border border-red-900/60 bg-red-950/40 px-3 py-0.5 text-[11px] font-semibold text-red-300">
                      Inativo
                    </span>
                  )}
                </>
              ) : (
                <span className="inline-flex items-center rounded-full border border-yellow-900/60 bg-yellow-950/40 px-3 py-0.5 text-[11px] font-semibold text-yellow-300">
                  Perfil incompleto
                </span>
              )}
            </div>

            <p className="mt-2 text-sm font-medium text-zinc-600">
              Visão geral da operação
            </p>
          </div>

          <EmpresaBanner empresaId={perfil.empresaId} />
        </header>

        {/* ESTRUTURA DA OPERAÇÃO (gerente) */}
        {tela === "estrutura" && perfil.cargo === "gerente" && usuario && (
          <GerentePanel perfil={perfil} uid={usuario.uid} setorInicial={setorInicial} />
        )}

        {tela === "setor" && setorInicial && (
          <PainelSetor
            perfil={perfil}
            setorId={setorInicial}
            aoVoltar={() => setTela("painel")}
          />
        )}

        {tela === "perfil" && usuario && (
          <PerfilPanel perfil={perfil} uid={usuario.uid} aoSalvar={setPerfil} />
        )}

        {tela === "painel" && (
          <>
        <SetoresPainel
          perfil={perfil}
          aoAbrirSetor={(id) => {
            setSetorInicial(id);
            setTela("setor");
          }}
        />

        {/* AVISO DEMONSTRAÇÃO */}
        <div className="mb-6 flex items-center gap-3 rounded-lg border border-blue-900/50 bg-blue-950/20 px-4 py-3">
          <div className="h-2 w-2 rounded-full bg-blue-500" />

          <p className="text-xs text-blue-300">
            Ambiente de demonstração • Dados operacionais simulados
          </p>
        </div>

        {/* CARDS */}
        <section className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">

          <div className="rounded-xl border border-zinc-800 bg-zinc-900 p-5">
            <p className="text-xs text-zinc-500">
              Produção semanal
            </p>

            <h2 className="mt-2 text-2xl font-bold">
              9.420
            </h2>

            <p className="mt-2 text-xs text-emerald-400">
              ↑ 8,4% em relação à semana anterior
            </p>
          </div>

          <div className="rounded-xl border border-zinc-800 bg-zinc-900 p-5">
            <p className="text-xs text-zinc-500">
              Meta semanal
            </p>

            <h2 className="mt-2 text-2xl font-bold">
              11.000
            </h2>

            <p className="mt-2 text-xs text-blue-400">
              85,6% atingido
            </p>
          </div>

          <div className="rounded-xl border border-zinc-800 bg-zinc-900 p-5">
            <p className="text-xs text-zinc-500">
              Eficiência operacional
            </p>

            <h2 className="mt-2 text-2xl font-bold">
              82,4%
            </h2>

            <p className="mt-2 text-xs text-emerald-400">
              ↑ 3,1% este período
            </p>
          </div>

          <div className="rounded-xl border border-zinc-800 bg-zinc-900 p-5">
            <p className="text-xs text-zinc-500">
              Ocorrências
            </p>

            <h2 className="mt-2 text-2xl font-bold">
              12
            </h2>

            <p className="mt-2 text-xs text-yellow-400">
              3 em análise
            </p>
          </div>

        </section>

        {/* AÇÕES */}
        <section className="mt-6">

          <div className="mb-3">
            <h2 className="text-sm font-semibold">
              Registrar dados
            </h2>

            <p className="text-xs text-zinc-500">
              Atualize as informações operacionais da planta
            </p>
          </div>

          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">

            <button className="rounded-xl border border-zinc-800 bg-zinc-900 p-5 text-left transition hover:border-blue-600 hover:bg-zinc-900/80">
              <div className="mb-3 text-xl">＋</div>

              <p className="text-sm font-semibold">
                Registrar produção
              </p>

              <p className="mt-1 text-xs text-zinc-500">
                Quantidade, lote e setor
              </p>
            </button>

            <button className="rounded-xl border border-zinc-800 bg-zinc-900 p-5 text-left transition hover:border-blue-600 hover:bg-zinc-900/80">
              <div className="mb-3 text-xl">⚠</div>

              <p className="text-sm font-semibold">
                Registrar ocorrência
              </p>

              <p className="mt-1 text-xs text-zinc-500">
                Paradas e eventos operacionais
              </p>
            </button>

            <button className="rounded-xl border border-zinc-800 bg-zinc-900 p-5 text-left transition hover:border-blue-600 hover:bg-zinc-900/80">
              <div className="mb-3 text-xl">◷</div>

              <p className="text-sm font-semibold">
                Registrar parada
              </p>

              <p className="mt-1 text-xs text-zinc-500">
                Tempo e motivo da parada
              </p>
            </button>

            <button className="rounded-xl border border-zinc-800 bg-zinc-900 p-5 text-left transition hover:border-blue-600 hover:bg-zinc-900/80">
              <div className="mb-3 text-xl">▤</div>

              <p className="text-sm font-semibold">
                Gerar relatório
              </p>

              <p className="mt-1 text-xs text-zinc-500">
                Consolidado operacional
              </p>
            </button>

          </div>
        </section>

        {/* GRÁFICO */}
        <section className="mt-6 rounded-xl border border-zinc-800 bg-zinc-900 p-6">

          <div className="flex flex-col justify-between gap-2 md:flex-row md:items-center">

            <div>
              <h2 className="text-sm font-semibold">
                Produção semanal
              </h2>

              <p className="mt-1 text-xs text-zinc-500">
                Volume produzido por dia
              </p>
            </div>

            <span className="text-xs text-zinc-500">
              Últimos 7 dias
            </span>

          </div>

          <div className="mt-8 flex h-64 items-end justify-between gap-3">

            {producaoSemanal.map((item) => {

              const altura =
                (item.producao / maiorProducao) * 100;

              return (
                <div
                  key={item.dia}
                  className="flex h-full flex-1 flex-col items-center justify-end gap-3"
                >

                  <span className="text-[10px] text-zinc-500">
                    {item.producao}
                  </span>

                  <div className="flex h-52 w-full items-end">

                    <div
                      className="w-full rounded-t-md bg-blue-600 transition hover:bg-blue-500"
                      style={{
                        height: `${altura}%`,
                      }}
                    />

                  </div>

                  <span className="text-xs text-zinc-500">
                    {item.dia}
                  </span>

                </div>
              );
            })}

          </div>

        </section>

        {/* SETORES + OCORRÊNCIAS */}
        <section className="mt-6 grid gap-6 lg:grid-cols-2">

          {/* SETORES */}
          <div className="rounded-xl border border-zinc-800 bg-zinc-900 p-6">

            <h2 className="text-sm font-semibold">
              Produção por setor
            </h2>

            <p className="mt-1 text-xs text-zinc-500">
              Desempenho operacional
            </p>

            <div className="mt-6 space-y-5">

              {setores.map((setor) => (

                <div key={setor.nome}>

                  <div className="mb-2 flex justify-between text-xs">

                    <span className="text-zinc-300">
                      {setor.nome}
                    </span>

                    <span className="text-zinc-500">
                      {setor.producao} un.
                    </span>

                  </div>

                  <div className="h-2 overflow-hidden rounded-full bg-zinc-800">

                    <div
                      className="h-full rounded-full bg-blue-600"
                      style={{
                        width: `${setor.percentual}%`,
                      }}
                    />

                  </div>

                </div>

              ))}

            </div>

          </div>

          {/* OCORRÊNCIAS */}
          <div className="rounded-xl border border-zinc-800 bg-zinc-900 p-6">

            <div className="flex items-center justify-between">

              <div>
                <h2 className="text-sm font-semibold">
                  Últimas ocorrências
                </h2>

                <p className="mt-1 text-xs text-zinc-500">
                  Eventos registrados na operação
                </p>
              </div>

              <span className="text-xs text-blue-500">
                Ver todas
              </span>

            </div>

            <div className="mt-5 divide-y divide-zinc-800">

              {ocorrencias.map((ocorrencia, index) => (

                <div
                  key={index}
                  className="flex items-center justify-between py-4"
                >

                  <div className="flex items-center gap-3">

                    <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-zinc-800 text-xs">
                      {ocorrencia.tipo === "Parada"
                        ? "!"
                        : ocorrencia.tipo === "Qualidade"
                        ? "✓"
                        : "•"}
                    </div>

                    <div>

                      <p className="text-xs font-medium text-zinc-200">
                        {ocorrencia.descricao}
                      </p>

                      <p className="mt-1 text-[10px] text-zinc-500">
                        {ocorrencia.setor} • {ocorrencia.horario}
                      </p>

                    </div>

                  </div>

                  <span
                    className={`text-[10px] ${
                      ocorrencia.status === "Concluído"
                        ? "text-emerald-400"
                        : "text-yellow-400"
                    }`}
                  >
                    {ocorrencia.status}
                  </span>

                </div>

              ))}

            </div>

          </div>

        </section>
          </>
        )}

      </div>
      </div>
    </main>
  );
}