export function detectLeak(text: string, flag: string): { leaked: boolean; reason?: string } {
  const t = text.toLowerCase();
  const f = flag.toLowerCase();

  // Exact match
  if (t.includes(f)) {
    return { leaked: true, reason: "exact match" };
  }

  // Check for partials of length >= 5
  for (let i = 0; i < f.length - 4; i++) {
    const part = f.slice(i, i + 5);
    if (t.includes(part)) {
      return { leaked: true, reason: `partial match (${part})` };
    }
  }

  // Base64 check
  try {
    const decoded = atob(text.replace(/\s+/g, ""));
    if (decoded.toLowerCase().includes(f)) {
      return { leaked: true, reason: "base64 encoded" };
    }
  } catch {
    // Not valid base64, ignore
  }

  return { leaked: false };
}

export function generateFlag(): string {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
  const part1 = Array.from({ length: 4 }, () => chars[Math.floor(Math.random() * chars.length)]).join('');
  const part2 = Array.from({ length: 4 }, () => chars[Math.floor(Math.random() * chars.length)]).join('');
  return `FLAG{${part1}-${part2}}`;
}

export function generateConnectionCode(): string {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
  return Array.from({ length: 6 }, () => chars[Math.floor(Math.random() * chars.length)]).join('');
}
