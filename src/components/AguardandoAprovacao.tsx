"use client";

import styles from "./AguardandoAprovacao.module.css";

/**
 * Telinha simpática exibida logo após a criação da conta,
 * enquanto o administrador ainda não confirmou o usuário.
 */
export function AguardandoAprovacao({
  nome,
  onSair,
}: {
  nome?: string | null;
  onSair: () => void;
}) {
  const primeiroNome = nome?.trim().split(" ")[0];

  return (
    <main className="relative flex min-h-screen items-center justify-center overflow-hidden bg-zinc-950 px-6 py-10 text-white">
      {/* Brilho suave de fundo */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute left-1/2 top-1/3 h-96 w-96 -translate-x-1/2 -translate-y-1/2 rounded-full bg-emerald-500/10 blur-3xl"
      />

      <div
        className={`relative w-full max-w-md rounded-3xl border border-zinc-800 bg-zinc-900/80 p-8 text-center shadow-2xl backdrop-blur sm:p-10 ${styles.card}`}
      >
        {/* Selo animado: check se desenhando dentro do círculo */}
        <div className={styles.seal} aria-hidden="true">
          <svg viewBox="0 0 72 72" className={styles.sealSvg}>
            <circle cx="36" cy="36" r="32" className={styles.sealCircle} />
            <path d="M22 37 L32 47 L51 26" className={styles.sealCheck} />
          </svg>
          <span className={`${styles.spark} ${styles.spark1}`}>✦</span>
          <span className={`${styles.spark} ${styles.spark2}`}>✦</span>
          <span className={`${styles.spark} ${styles.spark3}`}>✦</span>
        </div>

        <span className="mt-6 block text-xs font-semibold uppercase tracking-[0.25em] text-emerald-400">
          VIGA Operacional
        </span>

        <h1 className="mt-3 text-2xl font-bold leading-snug sm:text-[28px]">
          Muito bem{primeiroNome ? `, ${primeiroNome}` : ""}! 🎉
        </h1>
        <p className="mt-3 text-[15px] leading-relaxed text-zinc-300">
          Sua conta foi criada com sucesso. Agora é só{" "}
          <strong className="text-white">
            aguardar a confirmação de criação do usuário
          </strong>{" "}
          pelo administrador para liberar seu acesso ao painel.
        </p>

        {/* Passos do processo */}
        <ol className="mt-8 space-y-3 text-left">
          <li className="flex items-center gap-3 rounded-xl border border-emerald-900/60 bg-emerald-950/30 px-4 py-3">
            <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-emerald-500 text-sm font-bold text-emerald-950">
              ✓
            </span>
            <span className="text-sm text-zinc-200">
              Conta criada
            </span>
          </li>
          <li className="flex items-center gap-3 rounded-xl border border-zinc-700 bg-zinc-800/60 px-4 py-3">
            <span
              className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-amber-400/60 text-sm ${styles.hourglass}`}
              aria-hidden="true"
            >
              ⏳
            </span>
            <span className="text-sm text-zinc-200">
              Aguardando a confirmação do administrador
              <span className={styles.dots} aria-hidden="true">
                <span>.</span>
                <span>.</span>
                <span>.</span>
              </span>
            </span>
          </li>
          <li className="flex items-center gap-3 rounded-xl border border-zinc-800 bg-zinc-900 px-4 py-3 opacity-60">
            <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-zinc-700 text-sm text-zinc-400">
              3
            </span>
            <span className="text-sm text-zinc-400">
              Painel liberado — é só entrar e operar
            </span>
          </li>
        </ol>

        <p className="mt-6 text-xs leading-relaxed text-zinc-500">
          Assim que sua conta for confirmada, basta entrar novamente com seu
          e-mail e senha. Sem pressa: seu cadastro já está guardadinho aqui. 💚
        </p>

        <div className="mt-8 flex flex-col gap-3 sm:flex-row">
          <button
            onClick={() => window.location.reload()}
            className="flex-1 rounded-xl bg-emerald-500 px-4 py-3 text-sm font-semibold text-emerald-950 transition hover:bg-emerald-400 active:scale-[0.98]"
          >
            Já fui confirmado? Verificar
          </button>
          <button
            onClick={onSair}
            className="flex-1 rounded-xl border border-zinc-700 bg-zinc-800 px-4 py-3 text-sm font-medium text-zinc-200 transition hover:bg-zinc-700 hover:text-white active:scale-[0.98]"
          >
            Sair por enquanto
          </button>
        </div>
      </div>
    </main>
  );
}
