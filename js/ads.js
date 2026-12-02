// Ödüllü reklam. Şimdilik sahte: kısa bir geri sayım gösterip ödülü verir.
// CrazyGames / Yandex / Poki SDK'sı eklenince yalnızca bu dosya değişecek.

const FAKE_AD_SECONDS = 3;
const TICK_MS = 1000;

/** @returns {Promise<boolean>} reklam sonuna kadar izlendiyse true */
export function showRewardedAd() {
  const overlay = document.getElementById("ad-overlay");
  const countdown = document.getElementById("ad-countdown");
  overlay.hidden = false;

  return new Promise((resolve) => {
    let remaining = FAKE_AD_SECONDS;
    countdown.textContent = String(remaining);
    const timer = setInterval(() => {
      remaining -= 1;
      countdown.textContent = String(remaining);
      if (remaining > 0) return;
      clearInterval(timer);
      overlay.hidden = true;
      resolve(true);
    }, TICK_MS);
  });
}
