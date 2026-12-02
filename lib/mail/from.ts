/** "VOWS <hello@vows.ng>" or "hello@vows.ng" → address and name */
export function parseFrom(from: string): { address: string; name: string } {
  const m = from.match(/^\s*(.*?)\s*<([^>]+)>\s*$/);
  if (m) return { name: m[1] || "VOWS", address: m[2]!.trim() };
  return { name: "VOWS", address: from.trim() };
}
