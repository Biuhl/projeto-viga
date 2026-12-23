"use client";

import { useEffect, useState } from "react";
import { doc, getDoc } from "firebase/firestore";
import { db } from "@/lib/firebase";

/**
 * Identidade da empresa no topo do painel: logo em alta resolução
 * (serviço de logos por domínio) num cartão branco limpo, nome e
 * ramo ao lado. Se o logo não carregar, cai para as iniciais.
 */
const DOMINIOS: Record<string, string> = {
  EMS: "ems.com.br",
  Eurofarma: "eurofarma.com.br",
  "Aché": "ache.com.br",
  "Hypera Pharma": "hypera.com.br",
  Cimed: "cimedremedios.com.br",
  "Neo Química": "neoquimica.com.br",
  Volkswagen: "vw.com.br",
  "Fiat (Stellantis)": "fiat.com.br",
  "Chevrolet (GM)": "chevrolet.com.br",
  Toyota: "toyota.com.br",
  Honda: "honda.com.br",
  Hyundai: "hyundai.com.br",
  Ambev: "ambev.com.br",
  BRF: "brf-global.com",
  JBS: "jbs.com.br",
  "Nestlé Brasil": "nestle.com.br",
  Marfrig: "marfrig.com.br",
  "Aurora Alimentos": "auroraalimentos.com.br",
};

interface EmpresaInfo {
  nome: string;
  ramo?: string;
  logoUrl?: string;
}

export function EmpresaBanner({ empresaId }: { empresaId?: string }) {
  const [empresa, setEmpresa] = useState<EmpresaInfo | null>(null);
  const [logoFalhou, setLogoFalhou] = useState(false);

  useEffect(() => {
    if (!empresaId) return;
    let vivo = true;
    getDoc(doc(db, "empresas", empresaId))
      .then((snap) => {
        if (vivo && snap.exists()) setEmpresa(snap.data() as EmpresaInfo);
      })
      .catch((err) => console.error("[empresa] erro ao ler:", err));
    return () => {
      vivo = false;
    };
  }, [empresaId]);

  if (!empresa) return null;

  const dominio = DOMINIOS[empresa.nome];
  const logo =
    empresa.logoUrl ??
    (dominio ? `https://www.google.com/s2/favicons?domain=${dominio}&sz=256` : undefined);
  const iniciais = empresa.nome
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p.charAt(0).toUpperCase())
    .join("");

  return (
    <div className="flex items-center gap-4 self-start rounded-2xl border border-zinc-800 bg-zinc-900/70 py-3 pl-3 pr-5 shadow-[0_8px_30px_rgba(0,0,0,0.35)] md:self-center">
      <span className="flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-white p-1.5 ring-1 ring-white/20">
        {logo && !logoFalhou ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={logo}
            alt={`Logo ${empresa.nome}`}
            className="max-h-full max-w-full object-contain"
            onError={() => setLogoFalhou(true)}
          />
        ) : (
          <span className="flex h-full w-full items-center justify-center rounded-lg bg-gradient-to-br from-emerald-500 to-emerald-800 text-lg font-black tracking-wide text-white">
            {iniciais}
          </span>
        )}
      </span>
      <span className="min-w-0">
        <span className="block text-[10px] font-semibold uppercase tracking-[0.22em] text-emerald-400">
          Empresa
        </span>
        <span className="block truncate text-lg font-bold leading-tight text-white">
          {empresa.nome}
        </span>
        {empresa.ramo && (
          <span className="block text-xs text-zinc-400">
            Indústria {empresa.ramo.toLowerCase()}
          </span>
        )}
      </span>
    </div>
  );
}
