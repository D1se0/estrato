/**
 * Sonido opcional del taller (brief §10), apagado por defecto. Todo se sintetiza con Web Audio:
 * no hay archivos de sonido ni de terceros. El motor no sabe qué suena: el dispositivo pone nombre
 * a cada `cue` y aquí se le da voz. Sin preferencia guardada no se crea ningún AudioContext.
 */
export type SoundCue = "tornillo" | "clip" | "conector";

let ctx: AudioContext | null = null;
let noise: AudioBuffer | null = null;
let last = 0;

function context(): AudioContext | null {
  if (typeof window === "undefined" || !("AudioContext" in window)) return null;
  ctx ??= new AudioContext();
  if (!noise) {
    // Ruido blanco con semilla fija: 0,2 s.
    noise = ctx.createBuffer(1, Math.floor(ctx.sampleRate * 0.2), ctx.sampleRate);
    const d = noise.getChannelData(0);
    let x = 1234567;
    for (let i = 0; i < d.length; i++) {
      x ^= x << 13;
      x ^= x >>> 17;
      x ^= x << 5;
      d[i] = ((x >>> 0) / 4294967295) * 2 - 1;
    }
  }
  return ctx;
}

/** Debe llamarse dentro de un gesto del usuario (el clic que enciende el sonido). */
export function unlockSound() {
  void context()?.resume();
}

function burst(c: AudioContext, at: number, freq: number, q: number, dur: number, gain: number) {
  const src = c.createBufferSource();
  src.buffer = noise;
  const f = c.createBiquadFilter();
  f.type = "bandpass";
  f.frequency.value = freq;
  f.Q.value = q;
  const g = c.createGain();
  g.gain.setValueAtTime(gain, at);
  g.gain.exponentialRampToValueAtTime(0.0001, at + dur);
  src.connect(f).connect(g).connect(c.destination);
  src.start(at);
  src.stop(at + dur + 0.02);
}

function ping(c: AudioContext, at: number, freq: number, dur: number, gain: number) {
  const o = c.createOscillator();
  o.type = "sine";
  o.frequency.value = freq;
  const g = c.createGain();
  g.gain.setValueAtTime(gain, at);
  g.gain.exponentialRampToValueAtTime(0.0001, at + dur);
  o.connect(g).connect(c.destination);
  o.start(at);
  o.stop(at + dur + 0.02);
}

export function playCue(cue: string) {
  const c = context();
  if (!c || c.state !== "running") return;
  const now = c.currentTime;
  // Varios a la vez (ocho tornillos en fila) se espacian 40 ms para no sumarse en un golpe.
  const at = Math.max(now, last + 0.04);
  last = at;
  switch (cue as SoundCue) {
    case "tornillo": // tic metálico corto con un brillo agudo
      burst(c, at, 5200, 6, 0.035, 0.22);
      ping(c, at, 3150, 0.07, 0.05);
      break;
    case "clip": // chasquido de plástico: dos golpes muy seguidos
      burst(c, at, 1900, 3, 0.025, 0.3);
      burst(c, at + 0.018, 2600, 4, 0.02, 0.18);
      break;
    case "conector": // clic sordo
      burst(c, at, 900, 2, 0.04, 0.28);
      ping(c, at, 520, 0.05, 0.06);
      break;
  }
}
