'use client';

/**
 * Horaires du laboratoire (demande du 20/12/2026) : rien n'est bloqué ; le
 * prescripteur voit quand les analyses normales sont faites, pour prévenir le
 * patient. Normal : de 7 h à 10 h les jours ouvrables (lundi au vendredi) ;
 * après 10 h, urgences seulement.
 */
const JOURS = ['dimanche', 'lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi'];
const ouvrable = (d: Date) => d.getDay() >= 1 && d.getDay() <= 5;

function prochainCreneau(maintenant: Date): string {
  if (ouvrable(maintenant) && maintenant.getHours() < 7) return "aujourd'hui à 7 h";
  const d = new Date(maintenant);
  for (let i = 1; i <= 7; i++) {
    d.setDate(d.getDate() + 1);
    if (ouvrable(d)) return i === 1 ? 'demain à 7 h' : `${JOURS[d.getDay()]} à 7 h`;
  }
  return 'au prochain jour ouvrable à 7 h';
}

export default function HorairesLabo({ urgence }: { urgence: string }) {
  const normal = urgence === 'NORMAL' || urgence === 'n';
  const maintenant = new Date();
  const h = maintenant.getHours();
  const horsCreneau = normal && !(ouvrable(maintenant) && h >= 7 && h < 10);
  return (
    <div style={{ marginTop: 8, marginBottom: 8, fontSize: 12, lineHeight: 1.45 }}>
      <div style={{ background: '#eff6ff', border: '1px solid #bfdbfe', borderRadius: 10, padding: '8px 10px', color: '#1e3a8a' }}>
        <strong>Horaires du laboratoire :</strong> analyses normales de 7 h à 10 h les jours ouvrables ; après 10 h, urgences seulement.
      </div>
      {horsCreneau && (
        <div style={{ marginTop: 6, background: '#fffbeb', border: '1px solid #fcd34d', borderRadius: 10, padding: '8px 10px', color: '#92400e', fontWeight: 600 }}>
          Hors des heures des analyses normales : prévenez le patient que son analyse sera faite {prochainCreneau(maintenant)}.
        </div>
      )}
    </div>
  );
}
