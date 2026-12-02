// Görsellerde ortak kademe kuralı: her MERGE_SIZE parça birleşip bir üst kademede tek parça olur.
export const MERGE_SIZE = 5;

/**
 * Adedi kademelere böler: 7 -> [1, 0, 0] (1 üst kademe + 2 alt kademe).
 * Son kademede birleşme durur, kalanlar o kademede birikir.
 * @param {number} count
 * @param {number} tierCount toplam kademe sayısı
 * @param {number} [tier]
 * @returns {number[]} en yüksek kademe başta
 */
export function mergeTiers(count, tierCount, tier = 0) {
  if (count <= 0) return [];
  if (tier === tierCount - 1) return Array(count).fill(tier);
  return [
    ...mergeTiers(Math.floor(count / MERGE_SIZE), tierCount, tier + 1),
    ...Array(count % MERGE_SIZE).fill(tier),
  ];
}

/**
 * Tek parça olarak çizilen görseller için (fabrika, kara delik...): her MERGE_SIZE alımda bir üst kademe,
 * aradaki alımlarda o kademede büyüme adımı. 7 alım -> { tier: 1, step: 2 }.
 */
export function machineLevel(count, tierCount) {
  const tier = Math.min(Math.floor(count / MERGE_SIZE), tierCount - 1);
  const step = Math.min(count - tier * MERGE_SIZE, MERGE_SIZE - 1);
  return { tier, step };
}
