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

export function EmpresaBanner({ empresaId, compacto = false }: { empresaId?: string; compacto?: boolean }) {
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
    <div className={`flex items-center border border-white/70 bg-white/80 shadow-[0_16px_40px_rgba(24,24,27,0.14)] backdrop-blur transition-all duration-300 ${compacto ? "w-auto gap-3 rounded-2xl p-2 pr-4" : "w-full max-w-md gap-5 self-start rounded-[1.75rem] p-4 pr-6 md:w-auto md:self-center"}`}>
      <span className={`flex shrink-0 items-center justify-center overflow-hidden bg-white shadow-inner ring-1 ring-zinc-200 transition-all duration-300 ${compacto ? "h-11 w-11 rounded-xl p-1.5" : "h-24 w-24 rounded-3xl p-3 md:h-28 md:w-28"}`}>
        {logo && !logoFalhou ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={logo}
            alt={`Logo ${empresa.nome}`}
            className="max-h-full max-w-full object-contain"
            onError={() => setLogoFalhou(true)}
          />
        ) : (
          <span className="flex h-full w-full items-center justify-center rounded-lg bg-gradient-to-br from-emerald-500 to-emerald-800 text-3xl font-black tracking-wide text-white">
            {iniciais}
          </span>
        )}
      </span>
      <span className="min-w-0">
        <span className={`block text-[11px] font-bold uppercase tracking-[0.24em] text-emerald-700 ${compacto ? "hidden" : ""}`}>
          Empresa
        </span>
        <span className={`block truncate font-black leading-tight tracking-tight text-zinc-950 transition-all duration-300 ${compacto ? "text-base md:text-lg" : "text-2xl md:text-3xl"}`}>
          {empresa.nome}
        </span>
        {empresa.ramo && !compacto && (
          <span className="block text-sm font-medium text-zinc-600">
            Indústria {empresa.ramo.toLowerCase()}
          </span>
        )}
      </span>
    </div>
  );
}
