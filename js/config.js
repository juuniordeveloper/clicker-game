export const SAVE_KEY = "kirmizi-buton-save-v1";
export const SAVE_INTERVAL_MS = 5000;
export const MAX_OFFLINE_SECONDS = 8 * 60 * 60;
export const MIN_OFFLINE_REWARD = 1;
export const UNLOCK_RATIO = 0.5;
// Oyun başında dükkân boş görünmesin diye ilk ucuz geliştirmeler açık başlar.
export const STARTER_UNLOCK_POINTS = 10;
export const TOAST_DURATION_MS = 4000;
// Sahnede görsel olarak çizilen geliştirmeler: görsel adı -> geliştirme id'si.
export const VISUAL_UPGRADE_IDS = {
  hands: "arm",
  arrows: "helper",
  robots: "robot",
  factories: "factory",
  quantum: "quantum",
  satellites: "satellite",
  circuits: "ai",
  gears: "timeMachine",
  parallel: "parallel",
  blackHole: "blackHole",
};

// Bir geliştirmeden bu sayılara ulaşınca o geliştirmenin üretimi MILESTONE_MULTIPLIER katına çıkar.
export const MILESTONES = [10, 25, 50, 100, 150, 200, 250, 300, 400, 500];
export const MILESTONE_MULTIPLIER = 2;
export const MILESTONE_COLOR = "#facc15";

// Dükkândaki toplu alım seçenekleri; "max" alınabilecek en fazla adettir.
export const BUY_MODES = [1, 10, 100, "max"];

// Hızlı art arda basış kombo sayar; COMBO_TIMEOUT_SECONDS içinde basılmazsa kombo biter.
export const COMBO_TIMEOUT_SECONDS = 0.7;
export const COMBO_MIN_DISPLAY = 5;
// Kamera odağı ve kararma bu kombo sayısında en üst seviyeye ulaşır.
export const COMBO_FULL_INTENSITY = 80;
export const COMBO_TIERS = [
  { min: 10, multiplier: 1.5, label: "GÜZEL!", color: "#facc15" },
  { min: 25, multiplier: 2, label: "SÜPER!", color: "#fb923c" },
  { min: 50, multiplier: 3, label: "MUHTEŞEM!", color: "#f43f5e" },
  { min: 100, multiplier: 5, label: "EFSANE!", color: "#c084fc" },
];

// Altın parıltı: rastgele yerde belirir, tıklanınca ödül verir. Süreler saniye.
export const SHIMMER_FIRST_DELAY = [15, 30];
export const SHIMMER_DELAY = [60, 150];
export const SHIMMER_LIFETIME = 12;
export const SHIMMER_COLOR = "#facc15";
// Gold Yağmuru: otomatik gelirin bu kadar saniyelik karşılığı ya da bu kadar basış, hangisi büyükse.
export const LUCKY_AUTO_SECONDS = 600;
export const LUCKY_CLICKS = 100;
// target: "all" tüm gold, "click" yalnızca basış. weight: çıkma ağırlığı.
export const SHIMMER_REWARDS = [
  { id: "frenzy", name: "Altın Rüzgar", label: "Tüm gold ×7", weight: 5, boost: { target: "all", multiplier: 7, duration: 30 } },
  { id: "clickFrenzy", name: "Parmak Fırtınası", label: "Basış ×15", weight: 2, boost: { target: "click", multiplier: 15, duration: 13 } },
  { id: "lucky", name: "Gold Yağmuru", label: "Anında gold", weight: 4, boost: null },
];

// Ödüllü reklam yerleri. Gerçek reklam SDK'sı eklenene kadar ads.js sahte reklam gösterir.
export const AD_BOOST = { id: "adBoost", name: "Reklam Bonusu", label: "Tüm gold ×2", target: "all", multiplier: 2, duration: 120 };
export const AD_BOOST_COOLDOWN = 300;
// Yokken kazanılan gold için "×2" penceresi en az bu kadar saniye uzak kalınca çıkar.
export const OFFLINE_AD_MIN_SECONDS = 60;

// --- Başarımlar ---
// Her açılan başarım tüm gold kazancına bu oranda kalıcı bonus verir.
export const ACHIEVEMENT_BONUS = 0.02;
// Başarımlar sekmesinde bu sırayla, başlıklar altında gruplanır.
export const ACHIEVEMENT_CATEGORIES = [
  { id: "clicks", name: "Basış" },
  { id: "gold", name: "Gold" },
  { id: "combo", name: "Kombo" },
  { id: "producers", name: "Geliştirmeler" },
  { id: "shimmer", name: "Altın Parıltı" },
  { id: "time", name: "Zaman" },
  { id: "secret", name: "Gizli" },
];

const inCategory = (category, list) => list.map((achievement) => ({ ...achievement, category }));

// stat: state.js içindeki STAT_READERS anahtarlarından biri; goal'e ulaşınca açılır.
// stat'ı olmayanlar oyundaki bir olayla açılır (main.js). secret: açılana kadar "???" görünür.
const BASE_ACHIEVEMENTS = [
  ...inCategory("clicks", [
    { id: "clicks100", name: "Isınma Turu", desc: "100 kez bas", stat: "clicks", goal: 100 },
    { id: "clicks1k", name: "Parmak Jimnastiği", desc: "1.000 kez bas", stat: "clicks", goal: 1000 },
    { id: "clicks10k", name: "Durdurulamaz", desc: "10.000 kez bas", stat: "clicks", goal: 10000 },
    { id: "clicks50k", name: "Parmak Efsanesi", desc: "50.000 kez bas", stat: "clicks", goal: 50000 },
  ]),
  ...inCategory("gold", [
    { id: "gold1k", name: "İlk Birikim", desc: "Toplam 1K gold kazan", stat: "totalPoints", goal: 1e3 },
    { id: "gold1m", name: "Milyoner", desc: "Toplam 1M gold kazan", stat: "totalPoints", goal: 1e6 },
    { id: "gold1b", name: "Milyarder", desc: "Toplam 1B gold kazan", stat: "totalPoints", goal: 1e9 },
    { id: "gold1t", name: "Trilyoner", desc: "Toplam 1T gold kazan", stat: "totalPoints", goal: 1e12 },
    { id: "gold1qa", name: "Gold Okyanusu", desc: "Toplam 1Qa gold kazan", stat: "totalPoints", goal: 1e15 },
    { id: "rate100", name: "Pasif Gelir", desc: "Saniyede 100 gold kazan", stat: "rate", goal: 100 },
    { id: "rate10k", name: "Gold Musluğu", desc: "Saniyede 10K gold kazan", stat: "rate", goal: 1e4 },
    { id: "rate1m", name: "Gold Nehri", desc: "Saniyede 1M gold kazan", stat: "rate", goal: 1e6 },
    { id: "rate100m", name: "Gold Şelalesi", desc: "Saniyede 100M gold kazan", stat: "rate", goal: 1e8 },
  ]),
  ...inCategory("combo", [
    { id: "combo10", name: "Ritmi Yakaladın", desc: "10 kombo yap", stat: "bestCombo", goal: 10 },
    { id: "combo50", name: "Kombo Ustası", desc: "50 kombo yap", stat: "bestCombo", goal: 50 },
    { id: "combo100", name: "Kombo Efsanesi", desc: "100 kombo yap", stat: "bestCombo", goal: 100 },
    { id: "combo200", name: "Kombo Tanrısı", desc: "200 kombo yap", stat: "bestCombo", goal: 200 },
  ]),
  ...inCategory("producers", [
    { id: "blue", name: "Mavi Dalga", desc: "İlk mavi eli elde et (5 Mekanik Kol)", stat: "cursors", goal: 5 },
    { id: "green", name: "Yeşil Işık", desc: "İlk yeşil eli elde et (25 Mekanik Kol)", stat: "cursors", goal: 25 },
    { id: "yellow", name: "Sarı Şimşek", desc: "İlk sarı eli elde et (125 Mekanik Kol)", stat: "cursors", goal: 125 },
    { id: "upgrades50", name: "Koleksiyoncu", desc: "Toplam 50 geliştirme al", stat: "upgrades", goal: 50 },
    { id: "upgrades200", name: "Sanayici", desc: "Toplam 200 geliştirme al", stat: "upgrades", goal: 200 },
  ]),
  ...inCategory("shimmer", [
    { id: "shimmer1", name: "Parıltı Avcısı", desc: "İlk altın parıltıyı yakala", stat: "shimmers", goal: 1 },
    { id: "shimmer10", name: "Parıltı Meraklısı", desc: "10 altın parıltı yakala", stat: "shimmers", goal: 10 },
    { id: "shimmer25", name: "Altın Koleksiyoner", desc: "25 altın parıltı yakala", stat: "shimmers", goal: 25 },
    { id: "shimmer50", name: "Parıltı Efsanesi", desc: "50 altın parıltı yakala", stat: "shimmers", goal: 50 },
  ]),
  ...inCategory("time", [
    { id: "play600", name: "Isındık", desc: "10 dakika oyna", stat: "playTime", goal: 600 },
    { id: "play3600", name: "Bir Saat Daha", desc: "1 saat oyna", stat: "playTime", goal: 3600 },
    { id: "play36000", name: "Buton Bağımlısı", desc: "10 saat oyna", stat: "playTime", goal: 36000 },
  ]),
  ...inCategory("secret", [
    { id: "patience", name: "Sabır Taşı", desc: "1 dakika hiç basma", secret: true },
    { id: "reflex", name: "Refleks", desc: "Altın parıltıyı çıktıktan sonraki 1 saniyede yakala", secret: true },
    { id: "miser", name: "Cimri", desc: "Hiç geliştirme almadan 1M gold biriktir", stat: "miser", goal: 1e6, secret: true },
    { id: "storm", name: "Altın Fırtına", desc: "İki bonus aynı anda etkinken bas", secret: true },
    { id: "nightOwl", name: "Gece Kuşu", desc: "Gece 00:00 ile 05:00 arasında oyna", secret: true },
    { id: "supporter", name: "Destekçi", desc: "Bir reklam izle", secret: true },
  ]),
];

// type: "click" basış başına, "auto" saniye başına gold ekler.
export const UPGRADES = [
  { id: "finger", name: "Güçlü Parmak", type: "click", amount: 1, baseCost: 20, growth: 1.5 },
  { id: "helper", name: "Yardımcı Parmak", type: "auto", amount: 1, baseCost: 15, growth: 1.15 },
  { id: "arm", name: "Mekanik Kol", type: "auto", amount: 5, baseCost: 100, growth: 1.15 },
  { id: "glove", name: "Altın Eldiven", type: "click", amount: 10, baseCost: 500, growth: 1.6 },
  { id: "robot", name: "Buton Robotu", type: "auto", amount: 25, baseCost: 1100, growth: 1.15 },
  { id: "factory", name: "Buton Fabrikası", type: "auto", amount: 120, baseCost: 12000, growth: 1.15 },
  { id: "quantum", name: "Kuantum Basıcı", type: "auto", amount: 700, baseCost: 130000, growth: 1.15 },
  { id: "satellite", name: "Uydu Basıcı", type: "auto", amount: 4000, baseCost: 1.4e6, growth: 1.15 },
  { id: "ai", name: "Yapay Zekâ Çekirdeği", type: "auto", amount: 25000, baseCost: 2e7, growth: 1.15 },
  { id: "timeMachine", name: "Zaman Makinesi", type: "auto", amount: 150000, baseCost: 3.3e8, growth: 1.15 },
  { id: "parallel", name: "Paralel Evren", type: "auto", amount: 1e6, baseCost: 5.1e9, growth: 1.15 },
  { id: "blackHole", name: "Kara Delik", type: "auto", amount: 7e6, baseCost: 7.5e10, growth: 1.15 },
];

// --- Tek seferlik yükseltmeler ---
// effect.type:
//   "producer"      bir geliştirmenin üretimi × value
//   "click"         basış gücü × value
//   "global"        tüm gold × value
//   "clickFromAuto" her basış, saniyedeki gelirin value katı kadar ekstra gold verir
//   "comboTime"     kombo süresi + value saniye
//   "shimmerDelay"  parıltılar arası bekleme × value
//   "boostTime"     parıltı bonusları + value saniye
//   "lucky"         Gold Yağmuru × value
// requires: { upgradeId, count } o geliştirmeden adet ya da { stat, goal } state.js STAT_READERS ile.

export const RESEARCH_MULTIPLIER = 2;
const ROMAN = ["I", "II", "III", "IV"];
// Kademe başına: hangi adette açılır, fiyatı geliştirmenin taban fiyatının kaç katı.
const PRODUCER_RESEARCH_TIERS = [
  { count: 1, costFactor: 10 },
  { count: 25, costFactor: 500 },
  { count: 50, costFactor: 5e4 },
  { count: 100, costFactor: 5e6 },
];
const PRODUCER_RESEARCH_NAMES = {
  finger: "Parmak Antrenmanı",
  helper: "Yardımcı Eğitimi",
  arm: "Hidrolik Kol",
  glove: "Altın Kaplama",
  robot: "Robot Yazılımı",
  factory: "Seri Üretim",
  quantum: "Kuantum Dolanıklık",
  satellite: "Yörünge Ayarı",
  ai: "Derin Öğrenme",
  timeMachine: "Zaman Döngüsü",
  parallel: "Çoklu Evren",
  blackHole: "Olay Ufku",
};

const PRODUCER_RESEARCH = UPGRADES.flatMap((upgrade) =>
  PRODUCER_RESEARCH_TIERS.map(({ count, costFactor }, index) => ({
    id: `${upgrade.id}-${index + 1}`,
    name: `${PRODUCER_RESEARCH_NAMES[upgrade.id]} ${ROMAN[index]}`,
    desc: `${upgrade.name} üretimi ×${RESEARCH_MULTIPLIER}`,
    cost: upgrade.baseCost * costFactor,
    requires: { upgradeId: upgrade.id, count },
    effect: { type: "producer", upgradeId: upgrade.id, value: RESEARCH_MULTIPLIER },
  })),
);

const SPECIAL_RESEARCH = [
  { id: "touch", name: "Dokunmatik Ekran", desc: "Basış gücü ×2", cost: 5e3, requires: { stat: "clicks", goal: 500 }, effect: { type: "click", value: 2 } },
  { id: "steel", name: "Çelik Parmaklar", desc: "Basış gücü ×2", cost: 5e5, requires: { stat: "clicks", goal: 5000 }, effect: { type: "click", value: 2 } },
  { id: "smart", name: "Akıllı Basış", desc: "Her basış, saniyedeki gelirin %1'i kadar ekstra gold verir", cost: 2.5e5, requires: { stat: "totalPoints", goal: 1e5 }, effect: { type: "clickFromAuto", value: 0.01 } },
  { id: "smarter", name: "Dâhice Basış", desc: "Her basış, saniyedeki gelirin %2'si kadar daha ekstra gold verir", cost: 5e8, requires: { stat: "totalPoints", goal: 1e8 }, effect: { type: "clickFromAuto", value: 0.02 } },
  { id: "rhythm", name: "Ritim Eğitimi", desc: "Kombo süresi +0,2 sn", cost: 5e4, requires: { stat: "bestCombo", goal: 25 }, effect: { type: "comboTime", value: 0.2 } },
  { id: "metronome", name: "Metronom", desc: "Kombo süresi +0,3 sn", cost: 5e7, requires: { stat: "bestCombo", goal: 100 }, effect: { type: "comboTime", value: 0.3 } },
  { id: "magnet", name: "Altın Mıknatıs", desc: "Parıltılar %25 daha sık çıkar", cost: 1e6, requires: { stat: "shimmers", goal: 3 }, effect: { type: "shimmerDelay", value: 0.8 } },
  { id: "lucky", name: "Şanslı Para", desc: "Gold Yağmuru ×2", cost: 1e7, requires: { stat: "shimmers", goal: 5 }, effect: { type: "lucky", value: 2 } },
  { id: "longShine", name: "Uzun Parıltı", desc: "Parıltı bonusları +10 sn sürer", cost: 5e7, requires: { stat: "shimmers", goal: 10 }, effect: { type: "boostTime", value: 10 } },
  { id: "goldenAge", name: "Altın Çağ", desc: "Tüm gold ×1,5", cost: 2e9, requires: { stat: "totalPoints", goal: 1e9 }, effect: { type: "global", value: 1.5 } },
  { id: "philosophy", name: "Buton Felsefesi", desc: "Tüm gold ×2", cost: 2e12, requires: { stat: "totalPoints", goal: 1e12 }, effect: { type: "global", value: 2 } },
];

export const RESEARCH = [...PRODUCER_RESEARCH, ...SPECIAL_RESEARCH];

// Geliştirme ve yükseltme listelerine bağlı başarımlar; bu yüzden dosyanın sonunda.
const PRODUCER_ACHIEVEMENT_TIERS = [
  { count: 1, title: "İlk" },
  { count: 50, title: "Usta" },
  { count: 100, title: "Efsane" },
];

const PRODUCER_ACHIEVEMENTS = inCategory(
  "producers",
  UPGRADES.flatMap((upgrade) =>
    PRODUCER_ACHIEVEMENT_TIERS.map(({ count, title }) => ({
      id: `own-${upgrade.id}-${count}`,
      name: `${title} ${upgrade.name}`,
      desc: `${upgrade.name}: ${count} adet`,
      stat: `owned:${upgrade.id}`,
      goal: count,
    })),
  ),
);

const RESEARCH_ACHIEVEMENTS = inCategory("producers", [
  { id: "research10", name: "Araştırmacı", desc: "10 yükseltme al", stat: "research", goal: 10 },
  { id: "research25", name: "Mucit", desc: "25 yükseltme al", stat: "research", goal: 25 },
  { id: "researchAll", name: "Her Şeyi Bilen", desc: "Bütün yükseltmeleri al", stat: "research", goal: RESEARCH.length },
]);

export const ACHIEVEMENTS = [...BASE_ACHIEVEMENTS, ...PRODUCER_ACHIEVEMENTS, ...RESEARCH_ACHIEVEMENTS];
