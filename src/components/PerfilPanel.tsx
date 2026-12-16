"use client";

import { useState, ChangeEvent } from "react";
import { doc, serverTimestamp, updateDoc } from "firebase/firestore";
import { db, type UserProfile } from "@/lib/firebase";

/** Comprime a foto para caber no documento do Firestore (sem Storage). */
function fotoComprimida(arquivo: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    const url = URL.createObjectURL(arquivo);
    img.onload = () => {
      URL.revokeObjectURL(url);
      const lado = 256;
      const canvas = document.createElement("canvas");
      canvas.width = lado;
      canvas.height = lado;
      const ctx = canvas.getContext("2d");
      if (!ctx) return reject(new Error("canvas"));
      const escala = Math.max(lado / img.width, lado / img.height);
      const w = img.width * escala;
      const h = img.height * escala;
      ctx.drawImage(img, (lado - w) / 2, (lado - h) / 2, w, h);
      resolve(canvas.toDataURL("image/jpeg", 0.8));
    };
    img.onerror = reject;
    img.src = url;
  });
}

export function PerfilPanel({
  perfil,
  uid,
  aoSalvar,
}: {
  perfil: UserProfile;
  uid: string;
  aoSalvar: (p: UserProfile) => void;
}) {
  const [bio, setBio] = useState(perfil.bio ?? "");
  const [foto, setFoto] = useState(perfil.foto ?? "");
  const [salvando, setSalvando] = useState(false);
  const [msg, setMsg] = useState("");

  async function escolherFoto(e: ChangeEvent<HTMLInputElement>) {
    const arquivo = e.target.files?.[0];
    if (!arquivo) return;
    try {
      setFoto(await fotoComprimida(arquivo));
      setMsg("");
    } catch {
      setMsg("Não consegui ler essa imagem.");
    }
  }

  async function salvar() {
    setSalvando(true);
    setMsg("");
    try {
      await updateDoc(doc(db, "users", uid), {
        bio: bio.trim(),
        foto,
        atualizadoEm: serverTimestamp(),
      });
      aoSalvar({ ...perfil, bio: bio.trim(), foto });
      setMsg("Perfil salvo. ✅");
    } catch {
      setMsg("Não consegui salvar. Confira as regras publicadas.");
    }
    setSalvando(false);
  }

  const inicial = (perfil.nome || "?").trim().charAt(0).toUpperCase();

  return (
    <section className="max-w-xl rounded-xl border border-zinc-800 bg-zinc-900 p-6">
      <div className="flex items-center gap-4">
        {foto ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={foto}
            alt="Sua foto de perfil"
            className="h-20 w-20 rounded-full object-cover"
          />
        ) : (
          <div className="flex h-20 w-20 items-center justify-center rounded-full bg-emerald-600 text-3xl font-bold text-white">
            {inicial}
          </div>
        )}
        <div>
          <h2 className="text-lg font-semibold">{perfil.nome}</h2>
          <p className="text-sm text-zinc-400">{perfil.email}</p>
          <label className="mt-2 inline-block cursor-pointer rounded-lg border border-zinc-700 bg-zinc-800 px-3 py-1.5 text-xs font-medium text-zinc-200 transition hover:bg-zinc-700">
            Trocar foto
            <input
              type="file"
              accept="image/*"
              onChange={escolherFoto}
              className="hidden"
            />
          </label>
        </div>
      </div>

      <div className="mt-6">
        <label className="text-[13px] font-semibold uppercase tracking-wider text-zinc-300">
          Bio
        </label>
        <textarea
          value={bio}
          onChange={(e) => setBio(e.target.value)}
          maxLength={160}
          rows={3}
          placeholder="Ex.: Gerente do setor de Freios, turno 3. Qualquer parada na Linha Fiat, me chama."
          className="mt-1.5 w-full rounded-lg border border-zinc-700 bg-zinc-800 px-3 py-2.5 text-base text-white outline-none transition focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500"
        />
        <p className="mt-1 text-xs text-zinc-500">{bio.length}/160</p>
      </div>

      {msg && <p className="mt-3 text-sm text-emerald-400">{msg}</p>}

      <button
        onClick={salvar}
        disabled={salvando}
        className="mt-4 rounded-lg bg-emerald-500 px-5 py-2.5 text-sm font-semibold text-emerald-950 transition hover:bg-emerald-400 disabled:opacity-50"
      >
        {salvando ? "Salvando..." : "Salvar perfil"}
      </button>
    </section>
  );
}
