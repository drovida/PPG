// The FCP code formats the Product Owner has approved (D-067, D-068). Countries are in countries.ts.
//
// This is the only place that knows a format. Administrators choose from this list; nothing
// here can be edited in the application. An approved entry is never changed or removed: a new
// rule is a new version with its own decision. Add an entry only when the Decision Log records
// the approval and an authoritative source for the format.

export interface CodeFormat {
  id: string;
  country: string;
  /** The rules belong to one profile, never to everyone in the country. */
  profile: string;
  version: number;
  name: string;
  /** Regular expression for the whole code. The browser form uses the same text. */
  pattern: string;
  rule: string;
  example: string;
  childCode: string;
  source: string;
  decision: string;
}

export const CODE_FORMATS: readonly CodeFormat[] = [
  {
    id: 'compassion-rw-v1',
    country: 'RW',
    profile: 'Compassion/FCP',
    version: 1,
    name: 'Compassion Rwanda, version 1',
    pattern: 'RW[0-9]{4}',
    rule: 'RW in capital letters and exactly four digits',
    example: 'RW0259',
    childCode: 'The FCP code followed by a child identifier. Never an FCP code.',
    source: 'Product Owner, 13 December 2026',
    decision: 'D-067',
  },
];

export const findCodeFormat = (id: string | null): CodeFormat | null => CODE_FORMATS.find((f) => f.id === id) ?? null;

export const matchesFormat = (code: string, format: CodeFormat): boolean => new RegExp(`^(?:${format.pattern})$`).test(code);
