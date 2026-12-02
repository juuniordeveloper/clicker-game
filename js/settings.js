// Oyuncu ayarları; oyun kaydından ayrı tutulur, oyun sıfırlansa da korunur.
const SETTINGS_KEY = "kirmizi-buton-settings-v1";

export const DEFAULT_SETTINGS = {
  sound: true,
  shake: true,
  zoom: true,
};

export function loadSettings() {
  try {
    const saved = JSON.parse(localStorage.getItem(SETTINGS_KEY) ?? "{}");
    // Yalnızca bilinen ve doğru tipteki değerleri al.
    return Object.fromEntries(
      Object.entries(DEFAULT_SETTINGS).map(([key, fallback]) => [
        key,
        typeof saved[key] === typeof fallback ? saved[key] : fallback,
      ]),
    );
  } catch (error) {
    console.error("Ayarlar okunamadı, varsayılanlar kullanılıyor:", error);
    return { ...DEFAULT_SETTINGS };
  }
}

export function saveSettings(settings) {
  try {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
  } catch (error) {
    console.error("Ayarlar yazılamadı:", error);
  }
}
