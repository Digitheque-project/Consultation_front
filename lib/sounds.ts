import { jouerSonNotificationCommun } from './son-notification';
export type SoundType =
  | 'arrival'             // Accueil confirme l'arrivée d'un patient
  | 'prescription-sent'   // Prescription envoyée avec succès
  | 'prescription-incoming'    // Prescription reçue — urgence NORMALE
  | 'prescription-urgent'      // Prescription reçue — urgence URGENTE
  | 'prescription-stat';       // Prescription reçue — urgence STAT (vie en danger)

type OscType = OscillatorType;

function tone(
  ctx: AudioContext,
  freq: number,
  startSec: number,
  durationSec: number,
  volume = 0.5,
  shape: OscType = 'sine',
) {
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.type = shape;
  osc.frequency.value = freq;
  const t = ctx.currentTime + startSec;
  gain.gain.setValueAtTime(0, t);
  gain.gain.linearRampToValueAtTime(volume, t + 0.01);
  gain.gain.exponentialRampToValueAtTime(0.001, t + durationSec);
  osc.start(t);
  osc.stop(t + durationSec + 0.05);
}

export function playSound(type: SoundType): void {
  if (typeof window === 'undefined') return;
  // Sonnerie commune du CHU (20/12/2026) pour les notifications normales ; les urgences
  // (URGENTE, STAT) gardent leur son propre.
  if (type === 'arrival' || type === 'prescription-incoming') {
    jouerSonNotificationCommun();
    return;
  }
  try {
    const Ctx =
      window.AudioContext ??
      (window as Window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Ctx) return;
    const ctx = new Ctx();

    switch (type) {

      // Double ping discret — confirmation d'envoi
      case 'prescription-sent':
        tone(ctx, 660, 0.00, 0.18, 0.28);
        tone(ctx, 880, 0.22, 0.22, 0.22);
        break;


      // Triple bip aigu — urgence URGENTE (attire l'attention)
      case 'prescription-urgent':
        tone(ctx, 880, 0.00, 0.18, 0.55, 'square');
        tone(ctx, 880, 0.25, 0.18, 0.55, 'square');
        tone(ctx, 880, 0.50, 0.18, 0.55, 'square');
        break;

      // Alarme alternée 880/1200 Hz × 4 — STAT, critique
      case 'prescription-stat':
        for (let i = 0; i < 4; i++) {
          tone(ctx, i % 2 === 0 ? 880 : 1200, i * 0.22, 0.18, 0.70, 'sawtooth');
        }
        break;
    }
  } catch {
    // Ignore si AudioContext non disponible (ex. SSR)
  }
}
