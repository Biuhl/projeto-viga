"use client";

import { useState } from "react";
import styles from "./AguardandoAprovacao.module.css";

/**
 * Telinha simpática exibida logo após a criação da conta,
 * enquanto o usuário não confirma o e-mail.
 */
export function AguardandoAprovacao({
  nome,
  email,
  onReenviarEmail,
  onVoltarInicio,
}: {
  nome?: string | null;
  email?: string | null;
  onReenviarEmail?: () => Promise<void>;
  onVoltarInicio: () => void;
}) {
  const [reenviado, setReenviado] = useState(false);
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
          Sua conta foi criada com sucesso. Enviamos um{" "}
          <strong className="text-white">e-mail de confirmação</strong>
          {email ? (
            <>
              {" "}para <strong className="text-white">{email}</strong>
            </>
          ) : null}
          . Confirme pelo link e aguarde a autorização de entrada. 📩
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
              Confirme seu e-mail pelo link que enviamos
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
              Autorização da gerência — aí o painel libera
            </span>
          </li>
        </ol>

        <p className="mt-6 text-xs leading-relaxed text-zinc-500">
          Confirmou o e-mail? Sua solicitação já está com a gerência
          (gerente novo, com o TI). Quando autorizarem, é só entrar
          novamente. Não achou o e-mail? Olha o spam ou reenvia. 💚
        </p>

        {onReenviarEmail && (
          <button
            onClick={async () => {
              await onReenviarEmail();
              setReenviado(true);
            }}
            className="mt-8 w-full rounded-xl border border-emerald-500/60 px-4 py-3.5 text-sm font-semibold text-emerald-300 transition hover:bg-emerald-500/10 active:scale-[0.98]"
          >
            {reenviado ? "E-mail reenviado ✓" : "Reenviar e-mail de confirmação"}
          </button>
        )}

        <button
          onClick={onVoltarInicio}
          className="mt-3 w-full rounded-xl bg-emerald-500 px-4 py-3.5 text-sm font-semibold text-emerald-950 transition hover:bg-emerald-400 active:scale-[0.98]"
        >
          ← Voltar à tela inicial
        </button>
      </div>
    </main>
  );
}
