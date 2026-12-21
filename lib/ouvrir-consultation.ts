import { alerteModale, confirmerModale } from "./boite-dialogue";
import { consultationApi } from "@/lib/api/consultation";

export type OuvertureResultat =
  | { ok: true }
  | { ok: false; message: string; consultationEnCoursId?: number };

/**
 * Passe une consultation "en cours". Refusé (409) si le médecin en a déjà une
 * autre en cours : l'appelant ne doit alors pas naviguer vers la nouvelle.
 * Toute autre erreur reste non bloquante (comportement historique : la page
 * traitement se charge quand même, la consultation restant "en attente").
 */
export async function ouvrirConsultation(id: string | number): Promise<OuvertureResultat> {
  try {
    await consultationApi.traiterConsultation(id, "ouvrir");
    return { ok: true };
  } catch (error) {
    const e = error as Error & { status?: number; data?: { consultationEnCoursId?: number } };
    if (e.status === 409) {
      return { ok: false, message: e.message, consultationEnCoursId: e.data?.consultationEnCoursId };
    }
    console.error("Impossible de marquer la consultation comme en cours:", error);
    return { ok: true };
  }
}

/**
 * Message affiché quand une autre consultation est déjà en cours, avec le nom
 * du patient concerné ; renvoie l'adresse de celle-ci si le médecin choisit de
 * la reprendre.
 */
export async function proposerReprise(resultat: Extract<OuvertureResultat, { ok: false }>, origin: string): Promise<string | null> {
  const id = resultat.consultationEnCoursId;
  if (!id) {
    await alerteModale(resultat.message);
    return null;
  }
  // Nom indisponible : le message s'affiche quand même, sans lui.
  const patient = (await consultationApi.getConsultationById(id).catch(() => null))?.patient;
  const nom = patient?.displayName || [patient?.nom, patient?.prenom].filter(Boolean).join(" ");
  const reprendre = await confirmerModale(
    "Terminez cette consultation ou faites « Retour » avant d'en ouvrir une nouvelle.",
    {
      titre: "Une consultation est déjà en cours",
      detail: nom ? `Patient : ${nom}` : null,
      oui: "Reprendre la consultation",
      non: "Fermer",
    },
  );
  return reprendre
    ? `/modules/consultation-externe/traitement?id=${id}&origin=${origin}`
    : null;
}
