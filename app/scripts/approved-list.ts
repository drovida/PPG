/**
 * The migrations that db/migrations/approved.sha256 allows, name to SHA-256. A line that ends in "disposable-only" counts
 * in a disposable installation only, and a line with any other word after the name never counts.
 */
export function approvedList(text: string, disposable: boolean): Map<string, string> {
  const lines = text.split(/\r?\n/).map((l) => l.trim()).filter((l) => l && !l.startsWith('#')).map((l) => l.split(/\s+/));
  return new Map(lines.filter(([, , limit]) => limit === undefined || (disposable && limit === 'disposable-only')).map(([hash, name]) => [name, hash]));
}
