"use client";

import { useEffect, useState } from "react";
import { ChevronDown } from "lucide-react";
import { cn } from "@/lib/utils";
import { consultationApi, type ArchivePatientApi } from "@/lib/api/consultation";
import { ParcoursArchive, diagnosticRetenuDe } from "./ParcoursArchive";

/**
 * Archive d'un patient : une seule fiche, qui liste toutes ses prises en charge
 * (chacune = consultation initiale + ses contrôles), avec leurs dates. Un
 * patient revenu dix fois a dix parcours ici, du plus récent au plus ancien.
 */

const dateFr = (d?: string | null) => (d ? new Date(d).toLocaleDateString("fr-FR") : "—");

export function ArchivePatient({
  patientId,
  chuId,
  consultationOuverte,
  tousMedecins = false,
  etapeMasquee,
  seulParcours = false,
  messageVide = "Aucune prise en charge archivée.",
}: {
  patientId: string;
  chuId?: string;
  consultationOuverte?: number;
  /** Aussi les parcours suivis par d'autres médecins (médecin qui traite le patient). */
  tousMedecins?: boolean;
  /** Étape en cours de saisie : retirée de l'historique (elle est remplie à côté). */
  etapeMasquee?: number;
  /** Seulement la prise en charge de `consultationOuverte`, sans en-tête (page d'archives). */
  seulParcours?: boolean;
  messageVide?: string;
}) {
  const [archive, setArchive] = useState<
    (Omit<ArchivePatientApi, "parcours"> & {
      parcours: (ArchivePatientApi["parcours"][number] & { prochainControle: string | null; controleManque: string | null })[];
    }) | null
  >(null);
  const [erreur, setErreur] = useState(false);
  const [ouverts, setOuverts] = useState<Set<number>>(new Set());

  useEffect(() => {
    let annule = false;
    consultationApi
      .getParcoursPatient(patientId, { tousMedecins })
      .then((reponse) => {
        if (annule) return;
        const parcours = reponse.parcours
          .map((p) => {
            // L'historique montre le travail fait : seulement les étapes closes.
            // Les contrôles programmés mais pas encore tenus sont résumés par la
            // date du prochain (ils sont déjà cités dans l'étape qui les a demandés).
            const etapes = p.etapes.filter((e) => e.termine && e.id !== etapeMasquee);
            // Jours comparés en heure locale (UTC+3 au CHU), pas en UTC.
            const jourLocal = (d: string | Date) => new Date(d).toLocaleDateString("sv-SE");
            const aujourdhui = jourLocal(new Date());
            const aVenir = p.etapes
              .filter((e) => !e.termine && e.id !== etapeMasquee && jourLocal(e.date) >= aujourdhui)
              .map((e) => e.date)
              .sort();
            // Étape restée ouverte à une date passée : contrôle jamais tenu. C'est
            // elle qui garde la prise en charge « en cours ».
            const manques = p.etapes
              .filter((e) => !e.termine && e.id !== etapeMasquee && jourLocal(e.date) < aujourdhui)
              .map((e) => e.date)
              .sort();
            const faiteLe = (e: (typeof etapes)[number]) => e.dateRealisation ?? e.date;
            return {
              ...p,
              etapes,
              debut: etapes.length ? faiteLe(etapes[0]) : p.debut,
              fin: etapes.length ? faiteLe(etapes[etapes.length - 1]) : p.fin,
              prochainControle: aVenir[0] ?? null,
              controleManque: manques[manques.length - 1] ?? null,
            };
          })
          .filter((p) => p.etapes.length > 0 && (!seulParcours || p.etapes.some((e) => e.id === consultationOuverte)));
        const a = { ...reponse, parcours };
        setArchive(a);
        // Ouvert d'office : le parcours de la ligne cliquée, sinon le plus récent.
        const i = a.parcours.findIndex((p) => p.etapes.some((e) => e.id === consultationOuverte));
        setOuverts(new Set([i >= 0 ? i : 0]));
      })
      .catch(() => !annule && setErreur(true));
    return () => {
      annule = true;
    };
  }, [patientId, consultationOuverte, tousMedecins, etapeMasquee, seulParcours]);

  if (erreur) return <p className="rounded-2xl bg-red-50 p-4 text-[13px] text-red-700">Impossible de charger l&apos;archive de ce patient.</p>;
  if (!archive) return <p className="py-8 text-center text-[13px] text-slate-400">Chargement de l&apos;archive…</p>;
  if (!archive.parcours.length) return <p className="text-[13px] italic text-slate-400">{messageVide}</p>;

  if (seulParcours) {
    const p = archive.parcours[0];
    return (
      <div className="space-y-3">
        {!p.termine && (
          <p className={cn("rounded-xl px-3 py-2 text-[12px] font-semibold", !p.prochainControle && p.controleManque ? "bg-red-50 text-red-700" : "bg-amber-50 text-amber-700")}>
            {p.prochainControle
              ? `En cours : prochain contrôle prévu le ${dateFr(p.prochainControle)}`
              : p.controleManque
                ? `Contrôle prévu le ${dateFr(p.controleManque)} : le patient n'est pas venu`
                : "Prise en charge en cours"}
          </p>
        )}
        <ParcoursArchive parcours={p} chuId={chuId} />
      </div>
    );
  }

  const basculer = (i: number) =>
    setOuverts((o) => {
      const n = new Set(o);
      if (n.has(i)) n.delete(i);
      else n.add(i);
      return n;
    });

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-[13px] font-bold text-slate-700">
          {archive.parcours.length} prise{archive.parcours.length > 1 ? "s" : ""} en charge
        </p>
        <div className="flex gap-2 print:hidden">
          <button
            type="button"
            onClick={() => setOuverts(new Set(archive.parcours.map((_, i) => i)))}
            className="rounded-full border border-slate-200 px-3 py-1 text-[11px] font-bold text-[#005b82] hover:bg-slate-50"
          >
            Tout déplier
          </button>
          <button
            type="button"
            onClick={() => setOuverts(new Set())}
            className="rounded-full border border-slate-200 px-3 py-1 text-[11px] font-bold text-slate-500 hover:bg-slate-50"
          >
            Tout replier
          </button>
        </div>
      </div>

      {archive.parcours.map((p, i) => {
        const ouvert = ouverts.has(i);
        const nbControles = p.etapes.filter((e) => e.isControl).length;
        const diagnostic =
          [...p.etapes].reverse().map((e) => diagnosticRetenuDe(e.observation)).find(Boolean) ?? "";
        return (
          <section key={p.etapes[0].id} className="break-inside-avoid rounded-2xl border border-slate-200 bg-white">
            <button
              type="button"
              onClick={() => basculer(i)}
              className="flex w-full items-start justify-between gap-3 px-4 py-3 text-left"
            >
              <div className="min-w-0">
                <p className="text-[14px] font-extrabold text-slate-900">
                  Du {dateFr(p.debut)} au {dateFr(p.fin)}
                  {!p.termine && (
                    <span
                      className={cn(
                        "ml-2 rounded-full px-2 py-0.5 text-[10px] font-bold",
                        !p.prochainControle && p.controleManque ? "bg-red-50 text-red-700" : "bg-amber-50 text-amber-700",
                      )}
                    >
                      {!p.prochainControle && p.controleManque ? "Contrôle non effectué" : "En cours"}
                    </span>
                  )}
                </p>
                <p className="mt-0.5 text-[12px] text-slate-500">
                  {p.etapes[0].motif?.trim() || "Motif non renseigné"}
                  {" · "}
                  {nbControles ? `consultation initiale + ${nbControles} contrôle${nbControles > 1 ? "s" : ""}` : "consultation initiale"}
                </p>
                <p className={cn("mt-0.5 text-[12px]", diagnostic ? "text-slate-700" : "italic text-slate-400")}>
                  Diagnostic retenu : {diagnostic || "non renseigné"}
                </p>
                {p.prochainControle && (
                  <p className="mt-0.5 text-[12px] font-semibold text-amber-700">
                    Prochain contrôle prévu le {dateFr(p.prochainControle)}
                  </p>
                )}
                {!p.prochainControle && p.controleManque && (
                  <p className="mt-0.5 text-[12px] font-semibold text-red-700">
                    Contrôle prévu le {dateFr(p.controleManque)} : le patient n&apos;est pas venu
                  </p>
                )}
              </div>
              <ChevronDown className={cn("mt-1 h-4 w-4 shrink-0 text-slate-400 transition-transform print:hidden", ouvert && "rotate-180")} />
            </button>
            {ouvert && (
              <div className="border-t border-slate-100 px-4 py-4">
                <ParcoursArchive parcours={p} chuId={chuId} selectionId={consultationOuverte} />
              </div>
            )}
          </section>
        );
      })}
    </div>
  );
}
