"use client";

import { useMemo } from 'react';
import ArchiveModele, { infosPatientArchive, texteDe, type ElementArchive } from '@/components/archive/ArchiveModele';
import { ArchivePatient } from '@/components/archive/ArchivePatient';
import { diagnosticRetenuDe } from '@/components/archive/ParcoursArchive';
import { useAuth } from '@/context/AuthContext';
import { useAllConsultations } from '@/hooks/use-consultations';
import { getVisiteLabel, type ConsultationApi } from '@/lib/api/consultation';

/**
 * Archives de la consultation externe (21/12/2026) : présentation commune à tous
 * les services (ArchiveModele). Une ligne par patient ; un passage par prise en
 * charge (consultation initiale et ses contrôles).
 */

// Jour où la consultation a réellement été faite (fin de consultation), et non
// la date prévue du rendez-vous, souvent antérieure.
const faiteLe = (c: ConsultationApi) => c.observation?.createdAt ?? (c.termine ? c.updatedAt : undefined) ?? c.date;

const FILTRES: [string, string][] = [['urgence', 'Urgence'], ['prise', 'Prise en charge']];

function elementsDe(consultations: ConsultationApi[], chuId?: string): ElementArchive[] {
  const parId = new Map(consultations.map((c) => [c.id, c]));
  const racine = (c: ConsultationApi) => {
    let x = c;
    for (let i = 0; i < 50 && x.consultationParenteId != null; i++) {
      const parent = parId.get(x.consultationParenteId);
      if (!parent) return x.consultationParenteId;
      x = parent;
    }
    return x.id;
  };
  const prises = new Map<number, ConsultationApi[]>();
  for (const c of consultations) prises.set(racine(c), [...(prises.get(racine(c)) ?? []), c]);

  return [...prises.entries()].map(([id, etapes]) => {
    etapes.sort((a, b) => faiteLe(b).localeCompare(faiteLe(a)));
    const derniere = etapes[0];
    const p = derniere.patient;
    const motif = etapes[etapes.length - 1].motif?.trim();
    const diagnostic = etapes.map((e) => diagnosticRetenuDe(e.observation)).find(Boolean);
    const urgence = etapes.some((e) => e.urgence);
    return {
      cle: String(id),
      passage: String(id),
      patient: {
        id: derniere.patientId,
        nom: p?.nom?.trim() || p?.displayName || 'Patient inconnu',
        prenom: p?.nom?.trim() ? p?.prenom : null,
        infos: [
          ...infosPatientArchive(p),
          ['Prise en charge', p?.priseEnCharge ? `${p.priseEnCharge.companyName}${p.priseEnCharge.isActive ? '' : ' (inactive)'}` : null],
        ],
        priseEnCharge: Boolean(p?.priseEnCharge?.isActive),
      },
      date: faiteLe(derniere),
      avecHeure: true,
      type: 'Consultation externe',
      resume: [
        motif,
        diagnostic && `Diagnostic : ${diagnostic}`,
        etapes.length > 1 ? `${etapes.length} visites, dernière : ${getVisiteLabel(derniere)}` : getVisiteLabel(derniere),
      ].filter(Boolean).join(' · '),
      statut: urgence ? { texte: 'Urgence', ton: 'refus' } : { texte: 'Terminée', ton: 'ok' },
      criteres: { urgence: urgence ? 'Urgence' : 'Normal', prise: p?.priseEnCharge?.companyName ?? 'Sans prise en charge' },
      texte: texteDe(etapes),
      // Tout le parcours : initiale + contrôles, avec traitements, examens et résultats.
      contenu: () => <ArchivePatient patientId={derniere.patientId} consultationOuverte={derniere.id} chuId={chuId} seulParcours />,
    };
  });
}

export default function ArchivePage() {
  const { medecin } = useAuth();
  const { data: consultations = [], isLoading, isError } = useAllConsultations({ archived: true });
  const elements = useMemo(() => elementsDe(consultations, medecin?.chuId), [consultations, medecin?.chuId]);

  return (
    <div className="min-h-full bg-slate-50 print:bg-white">
      <div className="mx-auto max-w-[1400px] space-y-5 p-4 sm:p-6 lg:p-8">
        <h1 className="text-[22px] font-extrabold leading-tight text-gray-900">Archives</h1>
        <ArchiveModele
          service="Consultation externe"
          elements={elements}
          chargement={isLoading}
          erreur={isError ? 'Impossible de charger les archives.' : null}
          motElement="consultation"
          motPassage="prise en charge"
          exemples="Nom du patient, motif, diagnostic, observation…"
          filtres={FILTRES}
        />
      </div>
    </div>
  );
}
