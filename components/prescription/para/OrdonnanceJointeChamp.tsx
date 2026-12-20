"use client";

import { useRef, useState } from "react";

/**
 * Ordonnance jointe à une prescription d'imagerie (CHU, 20/12/2026) : une
 * image ou un PDF, 5 Mo au plus. Le fichier est déposé dans le service
 * Upload au moment de l'envoi de la prescription.
 */
const TAILLE_MAX = 5 * 1024 * 1024;

export default function OrdonnanceJointeChamp({
  fichier,
  onChange,
}: {
  fichier: File | null;
  onChange: (f: File | null) => void;
}) {
  const champ = useRef<HTMLInputElement>(null);
  const [erreur, setErreur] = useState("");

  const choisir = (f: File | undefined) => {
    setErreur("");
    if (!f) return;
    if (!/^image\//.test(f.type) && f.type !== "application/pdf") {
      setErreur("Choisissez une image ou un PDF.");
      return;
    }
    if (f.size > TAILLE_MAX) {
      setErreur("Fichier trop lourd : 5 Mo au plus.");
      return;
    }
    onChange(f);
  };

  return (
    <div style={{ border: "1px solid #E2E8F0", borderRadius: 10, padding: 12, marginBottom: 12, background: "#fff" }}>
      <div style={{ fontSize: 12, fontWeight: 700, color: "#334155", marginBottom: 6 }}>
        Ordonnance (image ou PDF) — facultatif
      </div>
      <input
        ref={champ}
        type="file"
        accept="image/*,application/pdf"
        style={{ display: "none" }}
        onChange={(e) => {
          choisir(e.target.files?.[0]);
          e.target.value = "";
        }}
      />
      {fichier ? (
        <div style={{ display: "flex", alignItems: "center", gap: 8, fontSize: 13 }}>
          <span style={{ flex: 1, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", color: "#0F172A" }}>
            {fichier.type === "application/pdf" ? "📄" : "🖼️"} {fichier.name}
          </span>
          <button
            type="button"
            onClick={() => onChange(null)}
            style={{ border: "1px solid #FCA5A5", color: "#B91C1C", background: "#FEF2F2", borderRadius: 8, padding: "4px 10px", fontSize: 12, cursor: "pointer" }}
          >
            Retirer
          </button>
        </div>
      ) : (
        <button
          type="button"
          onClick={() => champ.current?.click()}
          style={{ width: "100%", border: "2px dashed #94A3B8", background: "#F8FAFC", color: "#334155", borderRadius: 8, padding: "10px 12px", fontSize: 13, fontWeight: 600, cursor: "pointer" }}
        >
          Importer l&apos;ordonnance
        </button>
      )}
      {erreur && <div style={{ color: "#B91C1C", fontSize: 12, marginTop: 6 }}>{erreur}</div>}
    </div>
  );
}
