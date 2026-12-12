export function normalizePhone(value: string): string {
  return value.replace(/[^\d+]/g, "");
}

export function phoneDigits(value: string): string {
  return value.replace(/\D/g, "");
}

export function phonesMatch(a: string, b: string): boolean {
  const da = phoneDigits(a);
  const db = phoneDigits(b);
  if (!da || !db) return false;
  if (da === db) return true;
  // tolerate country code / leading zero differences (e.g. 0812 vs 62812)
  const shorter = da.length <= db.length ? da : db;
  const longer = da.length > db.length ? da : db;
  return shorter.length >= 8 && longer.endsWith(shorter);
}
