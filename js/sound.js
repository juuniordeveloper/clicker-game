// Ses efektleri: hepsi Web Audio ile kodda üretilir, ses dosyası yok.
// Tarayıcılar sesi ancak bir kullanıcı hareketinden sonra açtığı için AudioContext ilk çalmada oluşturulur.

const MASTER_VOLUME = 0.5;
// Aynı sesin üst üste binip gürültüye dönmemesi için en kısa tekrar aralığı (saniye).
const MIN_REPEAT_SECONDS = 0.03;
// Basış sesi kombo arttıkça incelir; bu sayıdan sonra artık yükselmez.
const PRESS_PITCH_MAX_COMBO = 100;
const PRESS_PITCH_RANGE = 0.6;
// Üretici tıkı: pahalı üreticiler daha pes; her tık hafifçe farklı perdede çalar.
const PRODUCER_BASE_FREQ = 900;
const PRODUCER_PITCH_DROP = 0.2;
const PRODUCER_DETUNE = 0.08;

let context = null;
let master = null;
let enabled = true;
const lastPlayed = new Map();

function ensureContext() {
  if (!context) {
    context = new AudioContext();
    master = context.createGain();
    master.gain.value = MASTER_VOLUME;
    // Çok ses aynı anda çalınca patlamasın.
    const limiter = context.createDynamicsCompressor();
    master.connect(limiter).connect(context.destination);
  }
  if (context.state === "suspended") context.resume();
  return context;
}

/**
 * Tek bir nota: hızlı yükselip üstel sönen zarf.
 * @param {{ freq: number, to?: number, type?: OscillatorType, start?: number, duration: number, volume: number }} note
 */
function tone({ freq, to, type = "sine", start = 0, duration, volume }) {
  const t = context.currentTime + start;
  const osc = context.createOscillator();
  const gain = context.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t);
  if (to) osc.frequency.exponentialRampToValueAtTime(to, t + duration);
  gain.gain.setValueAtTime(0.0001, t);
  gain.gain.exponentialRampToValueAtTime(volume, t + 0.005);
  gain.gain.exponentialRampToValueAtTime(0.0001, t + duration);
  osc.connect(gain).connect(master);
  osc.start(t);
  osc.stop(t + duration + 0.02);
}

/** Kısa beyaz gürültü patlaması (mekanik "tık" için). */
function noise({ start = 0, duration, volume, filter }) {
  const t = context.currentTime + start;
  const length = Math.ceil(context.sampleRate * duration);
  const buffer = context.createBuffer(1, length, context.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < length; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / length);
  const source = context.createBufferSource();
  source.buffer = buffer;
  const highpass = context.createBiquadFilter();
  highpass.type = "highpass";
  highpass.frequency.value = filter;
  const gain = context.createGain();
  gain.gain.value = volume;
  source.connect(highpass).connect(gain).connect(master);
  source.start(t);
}

/** Notaları sırayla çalar. */
function arpeggio(freqs, { gap, duration, volume, type }) {
  freqs.forEach((freq, i) => tone({ freq, type, start: i * gap, duration, volume }));
}

const SOUNDS = {
  press({ combo = 0 }) {
    const pitch = 1 + (Math.min(combo, PRESS_PITCH_MAX_COMBO) / PRESS_PITCH_MAX_COMBO) * PRESS_PITCH_RANGE;
    noise({ duration: 0.03, volume: 0.25, filter: 2500 });
    tone({ freq: 320 * pitch, to: 140 * pitch, type: "triangle", duration: 0.09, volume: 0.35 });
  },
  buy() {
    arpeggio([660, 990], { gap: 0.05, duration: 0.1, volume: 0.2, type: "square" });
  },
  milestone() {
    arpeggio([523, 659, 784, 1047], { gap: 0.06, duration: 0.18, volume: 0.18, type: "square" });
  },
  research() {
    arpeggio([784, 988, 1175, 1568], { gap: 0.05, duration: 0.22, volume: 0.16, type: "triangle" });
  },
  achievement() {
    arpeggio([1047, 1319, 1568, 2093], { gap: 0.08, duration: 0.5, volume: 0.2, type: "sine" });
  },
  comboTier({ level = 1 }) {
    tone({ freq: 200 * level, to: 900 * level, type: "sawtooth", duration: 0.25, volume: 0.08 });
    arpeggio([523 * level, 659 * level, 784 * level], { gap: 0, duration: 0.35, volume: 0.12, type: "triangle" });
  },
  producer({ level = 0 }) {
    const freq = (PRODUCER_BASE_FREQ / (1 + level * PRODUCER_PITCH_DROP)) * (1 + (Math.random() - 0.5) * PRODUCER_DETUNE);
    noise({ duration: 0.02, volume: 0.05, filter: 3000 });
    tone({ freq, to: freq * 0.5, type: "triangle", duration: 0.07, volume: 0.06 });
  },
  shimmerAppear() {
    arpeggio([1568, 2093, 2637], { gap: 0.07, duration: 0.25, volume: 0.07, type: "sine" });
  },
  coin() {
    tone({ freq: 988, type: "square", duration: 0.08, volume: 0.15 });
    tone({ freq: 1319, type: "square", start: 0.07, duration: 0.3, volume: 0.15 });
  },
};

export function setSoundEnabled(value) {
  enabled = value;
}

/**
 * Oyuncu hareketi olmadan çalan sesler (üretici tıkları, parıltı belirmesi) içindir.
 * Ses henüz bir tıklamayla açılmadıysa sessizce atlar; tarayıcının otomatik oynatma uyarısına yol açmaz.
 * @param {keyof typeof SOUNDS} name
 * @param {{ level?: number }} [options]
 */
export function playAmbient(name, options = {}) {
  if (context?.state !== "running") return;
  playSound(name, options);
}

/**
 * @param {keyof typeof SOUNDS} name
 * @param {{ combo?: number, level?: number }} [options]
 */
export function playSound(name, options = {}) {
  if (!enabled) return;
  const now = performance.now() / 1000;
  if (now - (lastPlayed.get(name) ?? -Infinity) < MIN_REPEAT_SECONDS) return;
  lastPlayed.set(name, now);
  ensureContext();
  SOUNDS[name](options);
}
