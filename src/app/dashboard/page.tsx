"use client";

import { useEffect, useState } from "react";
import { auth, db, type UserProfile } from "@/lib/firebase";
import { onAuthStateChanged, sendEmailVerification, signOut, type User } from "firebase/auth";
import { doc, getDoc } from "firebase/firestore";
import { AguardandoAprovacao } from "@/components/AguardandoAprovacao";
import { GerentePanel } from "@/components/GerentePanel";
import { PerfilPanel } from "@/components/PerfilPanel";
import { ResumoGestor } from "@/components/ResumoGestor";
import { SetoresPainel } from "@/components/SetoresPainel";
import { PainelSetor } from "@/components/PainelSetor";
import { GerenciaPanel } from "@/components/GerenciaPanel";
import { TiPanel, EMAIL_TI } from "@/components/TiPanel";
import { EmpresaBanner } from "@/components/EmpresaBanner";

const basePath = process.env.NEXT_PUBLIC_BASE_PATH ?? "";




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
  const [tela, setTela] = useState<"painel" | "estrutura" | "perfil" | "setor" | "gerencia" | "ti">("painel");
  const [setorInicial, setSetorInicial] = useState<string | null>(null);
  const [cabecalhoCompacto, setCabecalhoCompacto] = useState(false);

  // Ao rolar, o cabeçalho encolhe para dar espaço ao painel.
  useEffect(() => {
    const aoRolar = () => setCabecalhoCompacto(window.scrollY > 90);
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

          // Hierarquia (2026-12-23): confirmar o e-mail não ativa
          // mais sozinho. Gerente aguarda o TI; supervisor e líder
          // aguardam o gerente declarar setor e turno.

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


  const itensMenu = [
    { id: "painel" as const, rotulo: "Painel", icone: "▦" },
    ...(perfil.cargo === "gerente"
      ? [
          { id: "estrutura" as const, rotulo: "Estrutura", icone: "▤" },
          { id: "gerencia" as const, rotulo: "Gerência", icone: "👥" },
        ]
      : []),
    ...(usuario?.email === EMAIL_TI
      ? [{ id: "ti" as const, rotulo: "Área do TI", icone: "🛠️" }]
      : []),
    { id: "perfil" as const, rotulo: "Perfil", icone: "◉" },
  ];
  const inicial = (perfil.nome || "?").trim().charAt(0).toUpperCase();

  return (
    <main className="flex min-h-dvh overflow-x-clip bg-zinc-950 text-white">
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
          className="fixed right-6 z-10 flex h-[72px] w-[72px] [bottom:calc(1.5rem+env(safe-area-inset-bottom))] items-center justify-center rounded-full bg-gradient-to-br from-emerald-400 to-emerald-700 text-4xl shadow-[0_10px_30px_rgba(16,185,129,0.45)] ring-2 ring-emerald-300/60 transition active:scale-95 md:hidden"
        >
          🚀
        </button>
      )}
      <div className="min-w-0 flex-1">
      <div className="mx-auto max-w-7xl p-4 md:p-8">

        {/* HEADER */}
        <header className={`sticky top-0 z-20 -mx-4 mb-8 flex overflow-hidden [padding-top:env(safe-area-inset-top)] rounded-b-[2rem] border-b border-emerald-100 bg-gradient-to-br from-white via-emerald-50 to-zinc-200 text-zinc-950 shadow-[0_18px_50px_rgba(0,0,0,0.35)] transition-all duration-300 md:-mx-8 md:flex-row md:items-center md:justify-between md:px-8 ${
            cabecalhoCompacto
              ? "flex-row items-center justify-between gap-3 px-4 pb-3 pt-3"
              : "flex-col gap-5 px-5 pb-6 pt-5"
          }`}>
          <div>
            <span className={`text-xs font-bold uppercase tracking-[0.24em] text-emerald-700 ${cabecalhoCompacto ? "hidden" : ""}`}>
              VIGA Operacional
            </span>

            <h1 className={`font-black tracking-tight text-zinc-950 transition-all duration-300 ${cabecalhoCompacto ? "mt-0 text-lg md:text-xl" : "mt-2 text-3xl md:text-4xl"}`}>
              Olá, {perfil?.nome || usuario?.displayName || usuario?.email}
            </h1>

            {/* BADGE DE CARGO + SETOR (novo) */}
            <div className={`mt-2 flex flex-wrap items-center gap-2 ${cabecalhoCompacto ? "hidden" : ""}`}>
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

            <p className={`mt-2 text-sm font-medium text-zinc-600 ${cabecalhoCompacto ? "hidden" : ""}`}>
              Visão geral da operação
            </p>
          </div>

          <EmpresaBanner empresaId={perfil.empresaId} compacto={cabecalhoCompacto} />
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

        {tela === "gerencia" && perfil.cargo === "gerente" && (
          <GerenciaPanel perfil={perfil} />
        )}
        {tela === "ti" && usuario?.email === EMAIL_TI && <TiPanel />}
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

        <ResumoGestor perfil={perfil} />
          </>
        )}

      </div>
      </div>
    </main>
  );
}