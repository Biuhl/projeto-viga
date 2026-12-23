"use client";

import { useEffect, useMemo, useState } from "react";
import {
  addDoc,
  collection,
  doc,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  where,
} from "firebase/firestore";
import { db, type UserProfile } from "@/lib/firebase";
import type { ApontamentoProducao, Linha, MetaTurno } from "@/lib/modelos";

type ComId<T> = T & { id: string };

function hoje() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(
    d.getDate()
  ).padStart(2, "0")}`;
}

/**
 * Motor de produção (começo pequeno): meta do turno e horas editáveis
 * por gerente/supervisor; líder aponta a produção hora a hora;
 * gráfico de barras vs. meta/hora e % da meta atingida.
 */
export function ProducaoLinha({
  perfil,
  linha,
}: {
  perfil: UserProfile;
  linha: ComId<Linha>;
}) {
  const empresaId = perfil.empresaId;
  const podeEditarMeta =
    perfil.cargo === "gerente" || perfil.cargo === "supervisor";
  const [turno, setTurno] = useState(1);
  const [meta, setMeta] = useState<MetaTurno | null>(null);
  const [apontamentos, setApontamentos] = useState<
    ComId<ApontamentoProducao>[]
  >([]);
  const [metaInput, setMetaInput] = useState("");
  const [horasInput, setHorasInput] = useState("8");
  const [horaInput, setHoraInput] = useState("");
  const [qtdInput, setQtdInput] = useState("");
  const [msg, setMsg] = useState("");
  const [inicioInput, setInicioInput] = useState("6");
  const [agora, setAgora] = useState(() => new Date());

  // Rotina: relógio do painel, atualiza a cada 20s.
  useEffect(() => {
    const t = setInterval(() => setAgora(new Date()), 20000);
    return () => clearInterval(t);
  }, []);

  useEffect(() => {
    if (!empresaId) return;
    const pararMeta = onSnapshot(
      doc(db, "metasTurno", `${linha.id}_${turno}`),
      (snap) => setMeta(snap.exists() ? (snap.data() as MetaTurno) : null),
      () => {}
    );
    const pararApont = onSnapshot(
      query(
        collection(db, "apontamentos"),
        where("empresaId", "==", empresaId),
        where("linhaId", "==", linha.id),
        where("data", "==", hoje()),
        where("turno", "==", turno)
      ),
      (snap) =>
        setApontamentos(
          snap.docs.map((d) => ({
            id: d.id,
            ...(d.data() as ApontamentoProducao),
          }))
        ),
      () => {}
    );
    return () => {
      pararMeta();
      pararApont();
    };
  }, [empresaId, linha.id, turno]);

  const horas = meta?.horasTurno ?? 8;
  const horaInicio = meta?.horaInicio ?? 6;
  const horaFim = (horaInicio + horas) % 24;
  const rotuloHora = (h: number) =>
    `${String((horaInicio + h - 1) % 24).padStart(2, "0")}:00`;
  // Em que hora do turno estamos agora (null = fora do turno).
  const decorrido = (agora.getHours() - horaInicio + 24) % 24;
  const horaAtual = decorrido < horas ? decorrido + 1 : null;
  const metaTurno = meta?.metaTurno ?? 0;
  const metaHora = metaTurno > 0 ? metaTurno / horas : 0;

  const porHora = useMemo(() => {
    const mapa = new Map<number, number>();
    for (const a of apontamentos)
      mapa.set(a.hora, (mapa.get(a.hora) ?? 0) + a.quantidade);
    return Array.from({ length: horas }, (_, i) => ({
      hora: i + 1,
      quantidade: mapa.get(i + 1) ?? 0,
      apontado: mapa.has(i + 1),
    }));
  }, [apontamentos, horas]);

  const total = porHora.reduce((s, h) => s + h.quantidade, 0);
  const percentual = metaTurno > 0 ? (total / metaTurno) * 100 : 0;
  const maior = Math.max(metaHora, ...porHora.map((h) => h.quantidade), 1);

  async function salvarMeta(e: React.FormEvent) {
    e.preventDefault();
    setMsg("");
    const metaValor = Number(metaInput);
    const horasValor = Number(horasInput);
    if (!metaValor || metaValor <= 0 || !horasValor || horasValor <= 0) {
      setMsg("Meta e horas precisam ser maiores que zero.");
      return;
    }
    try {
      await setDoc(doc(db, "metasTurno", `${linha.id}_${turno}`), {
        empresaId,
        setorId: linha.setorId,
        linhaId: linha.id,
        turno,
        metaTurno: metaValor,
        horasTurno: horasValor,
        horaInicio: Math.min(Math.max(Number(inicioInput) || 0, 0), 23),
        atualizadoEm: serverTimestamp(),
      });
      setMsg("Meta salva. ✅");
    } catch {
      setMsg("Não consegui salvar a meta. Confira as regras publicadas.");
    }
  }

  async function apontar(e: React.FormEvent) {
    e.preventDefault();
    setMsg("");
    const hora = Number(horaInput);
    const quantidade = Number(qtdInput);
    if (!hora || hora < 1 || hora > horas || qtdInput === "" || quantidade < 0) {
      setMsg(`Hora entre 1 e ${horas} e quantidade válida, por favor.`);
      return;
    }
    try {
      await addDoc(collection(db, "apontamentos"), {
        empresaId,
        setorId: linha.setorId,
        linhaId: linha.id,
        turno,
        data: hoje(),
        hora,
        quantidade,
        apontadoPor: perfil.nome,
        criadoEm: serverTimestamp(),
      });
      setQtdInput("");
      setMsg(`Hora ${hora} apontada: ${quantidade} peças. ✅`);
    } catch {
      setMsg("Não consegui apontar. Confira as regras publicadas.");
    }
  }

  const inputCls =
    "w-full rounded-lg border border-zinc-700 bg-zinc-950 px-3 py-2 text-base text-white outline-none focus:border-emerald-500";

  return (
    <div className="mt-4 rounded-xl border border-zinc-800 bg-zinc-950/60 p-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h4 className="font-bold text-white">Produção hora a hora</h4>
        <div className="flex gap-1" role="group" aria-label="Turno">
          {[1, 2, 3].map((t) => (
            <button
              key={t}
              onClick={() => setTurno(t)}
              className={`min-h-11 rounded-lg px-3 text-sm font-semibold transition ${
                turno === t
                  ? "bg-emerald-600 text-white"
                  : "bg-zinc-800 text-zinc-300 hover:bg-zinc-700"
              }`}
            >
              {t}º turno
            </button>
          ))}
        </div>
      </div>

      <p className="mt-2 flex flex-wrap items-center gap-2 text-sm">
        <span
          className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-bold ${
            horaAtual
              ? "bg-emerald-950 text-emerald-300"
              : "bg-zinc-800 text-zinc-400"
          }`}
        >
          <span
            className={`h-2 w-2 rounded-full ${
              horaAtual ? "animate-pulse bg-emerald-400" : "bg-zinc-500"
            }`}
          />
          {horaAtual
            ? `Rodando agora · ${rotuloHora(horaAtual)}–${rotuloHora(horaAtual + 1)} (${horaAtual}ª hora)`
            : `Fora do turno · ${String(horaInicio).padStart(2, "0")}:00–${String(horaFim).padStart(2, "0")}:00`}
        </span>
        <span className="text-xs text-zinc-500">
          relógio {String(agora.getHours()).padStart(2, "0")}:
          {String(agora.getMinutes()).padStart(2, "0")}
        </span>
      </p>
      <p className="mt-2 text-sm text-zinc-400">
        {metaTurno > 0 ? (
          <>
            Meta do turno:{" "}
            <strong className="text-white">
              {metaTurno.toLocaleString("pt-BR")}
            </strong>{" "}
            em {horas}h ·{" "}
            <strong className="text-emerald-300">
              {Math.round(metaHora).toLocaleString("pt-BR")}/hora
            </strong>
          </>
        ) : (
          "Meta ainda não definida para este turno."
        )}
      </p>

      {/* Gráfico de produção */}
      <div className="mt-4 flex h-36 items-end gap-1.5" aria-label="Gráfico de produção por hora">
        {porHora.map((h) => {
          const altura = Math.max((h.quantidade / maior) * 100, h.apontado ? 3 : 1);
          const bateu = metaHora > 0 && h.quantidade >= metaHora;
          return (
            <div key={h.hora} className="flex flex-1 flex-col items-center gap-1">
              <span className="text-[10px] font-semibold text-zinc-300">
                {h.apontado ? h.quantidade.toLocaleString("pt-BR") : "—"}
              </span>
              <div className="relative flex h-24 w-full items-end">
                {metaHora > 0 && (
                  <div
                    className="absolute left-0 right-0 border-t-2 border-dashed border-emerald-400/70"
                    style={{ bottom: `${(metaHora / maior) * 100}%` }}
                  />
                )}
                <div
                  className={`w-full rounded-t-md transition-all duration-300 ${
                    horaAtual === h.hora ? "ring-2 ring-emerald-300/80" : ""
                  } ${
                    !h.apontado
                      ? "bg-zinc-800"
                      : bateu
                        ? "bg-emerald-500"
                        : "bg-amber-500"
                  }`}
                  style={{ height: `${altura}%` }}
                />
              </div>
              <span
                className={`text-[10px] ${
                  horaAtual === h.hora
                    ? "font-bold text-emerald-300"
                    : "text-zinc-500"
                }`}
              >
                {rotuloHora(h.hora)}
              </span>
            </div>
          );
        })}
      </div>
      <p className="mt-1 text-[11px] text-zinc-500">
        Linha tracejada = meta por hora · verde bateu, âmbar ficou abaixo
      </p>

      <div className="mt-3 flex flex-wrap items-baseline gap-x-4 gap-y-1">
        <p className="text-lg font-bold text-white">
          {total.toLocaleString("pt-BR")} peças no turno
        </p>
        {metaTurno > 0 && (
          <p
            className={`font-bold ${
              percentual >= 100 ? "text-emerald-400" : "text-amber-400"
            }`}
          >
            {percentual.toFixed(1).replace(".", ",")}% da meta
          </p>
        )}
      </div>

      {/* Apontamento do líder */}
      <form onSubmit={apontar} className="mt-4 grid grid-cols-[1fr_1fr_auto] items-end gap-2">
        <label className="text-xs text-zinc-400">
          Hora do turno
          <input
            className={inputCls}
            type="number"
            inputMode="numeric"
            min={1}
            max={horas}
            value={horaInput}
            onChange={(e) => setHoraInput(e.target.value)}
            placeholder={horaAtual ? `agora: ${horaAtual}ª` : `1–${horas}`}
          />
        </label>
        <label className="text-xs text-zinc-400">
          Peças produzidas
          <input
            className={inputCls}
            type="number"
            inputMode="numeric"
            min={0}
            value={qtdInput}
            onChange={(e) => setQtdInput(e.target.value)}
            placeholder="Ex.: 580"
          />
        </label>
        <button className="min-h-11 rounded-lg bg-emerald-600 px-4 font-bold text-white transition hover:bg-emerald-500 active:scale-95">
          Apontar
        </button>
      </form>

      {/* Meta: gerente e supervisor */}
      {podeEditarMeta && (
        <form
          onSubmit={salvarMeta}
          className="mt-4 grid grid-cols-2 items-end gap-2 border-t border-zinc-800 pt-4 sm:grid-cols-[1fr_1fr_1fr_auto]"
        >
          <label className="text-xs text-zinc-400">
            Meta do turno (peças)
            <input
              className={inputCls}
              type="number"
              inputMode="numeric"
              min={1}
              value={metaInput}
              onChange={(e) => setMetaInput(e.target.value)}
              placeholder={metaTurno ? String(metaTurno) : "Ex.: 4800"}
            />
          </label>
          <label className="text-xs text-zinc-400">
            Horas do turno
            <input
              className={inputCls}
              type="number"
              inputMode="numeric"
              min={1}
              max={24}
              value={horasInput}
              onChange={(e) => setHorasInput(e.target.value)}
            />
          </label>
          <label className="text-xs text-zinc-400">
            Início do turno (relógio)
            <input
              className={inputCls}
              type="number"
              inputMode="numeric"
              min={0}
              max={23}
              value={inicioInput}
              onChange={(e) => setInicioInput(e.target.value)}
              placeholder="Ex.: 6 = 06:00"
            />
          </label>
          <button className="min-h-11 rounded-lg border border-emerald-700 px-4 font-semibold text-emerald-300 transition hover:bg-emerald-950 active:scale-95">
            Salvar meta
          </button>
        </form>
      )}

      {msg && <p className="mt-3 text-sm text-zinc-300">{msg}</p>}
    </div>
  );
}
