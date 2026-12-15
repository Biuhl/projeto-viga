import Link from "next/link";

/**
 * Botão "Voltar" padrão das telas de acesso (login e cadastro).
 * Marcação em vermelho, sempre no canto superior esquerdo,
 * pra pessoa saber exatamente onde volta.
 */
export function BackButton({
  href,
  label = "Voltar",
  ariaLabel,
}: {
  href: string;
  label?: string;
  ariaLabel?: string;
}) {
  return (
    <Link
      href={href}
      aria-label={ariaLabel ?? label}
      className="absolute left-4 top-4 sm:left-6 sm:top-6 inline-flex items-center gap-2 rounded-lg border border-red-800/70 bg-red-950/50 px-3.5 py-2.5 text-sm font-semibold text-red-300 shadow-[0_0_18px_rgba(220,38,38,0.15)] transition hover:border-red-500 hover:bg-red-900/60 hover:text-red-100 hover:shadow-[0_0_24px_rgba(220,38,38,0.35)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-500"
    >
      <svg
        viewBox="0 0 24 24"
        width="16"
        height="16"
        fill="none"
        stroke="currentColor"
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
        className="shrink-0"
        aria-hidden="true"
      >
        <path d="M19 12H5" />
        <path d="M12 19l-7-7 7-7" />
      </svg>
      <span>{label}</span>
    </Link>
  );
}
