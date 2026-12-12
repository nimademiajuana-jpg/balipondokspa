/**
 * Kunci in-process per key (mis. per tanggal) untuk mencegah dua request
 * membuat/mengubah slot yang sama secara bersamaan. Berlaku untuk satu
 * instance API; PostgreSQL Serializable tetap dipakai sebagai lapisan kedua.
 */
const tails = new Map<string, Promise<void>>();

export async function withKeyLock<T>(key: string, fn: () => Promise<T>): Promise<T> {
  const previous = tails.get(key) ?? Promise.resolve();
  let release!: () => void;
  const gate = new Promise<void>((resolve) => {
    release = resolve;
  });
  const tail = previous.then(() => gate);
  tails.set(key, tail);
  await previous.catch(() => undefined);
  try {
    return await fn();
  } finally {
    release();
    // Bersihkan bila tidak ada antrean berikutnya.
    if (tails.get(key) === tail) tails.delete(key);
  }
}
