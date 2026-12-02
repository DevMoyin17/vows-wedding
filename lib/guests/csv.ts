/**
 * Guests pasted from a spreadsheet or a CSV file: one guest per line,
 * "name, phone, group, seats" (only the name is required). A header row is
 * skipped. Commas or tabs both work, and quoted cells may contain commas.
 */
export type GuestRow = { name: string; phone: string | null; group: string | null; seats: number };
export type ImportResult = { guests: GuestRow[]; problems: string[] };

export const MAX_IMPORT = 500;

function cells(line: string): string[] {
  const sep = line.includes("\t") ? "\t" : ",";
  const out: string[] = [];
  let cur = "";
  let quoted = false;
  for (let i = 0; i < line.length; i++) {
    const c = line[i];
    if (c === '"') {
      if (quoted && line[i + 1] === '"') {
        cur += '"';
        i++;
      } else {
        quoted = !quoted;
      }
    } else if (c === sep && !quoted) {
      out.push(cur);
      cur = "";
    } else {
      cur += c;
    }
  }
  out.push(cur);
  return out.map((s) => s.trim());
}

export function parseGuests(text: string): ImportResult {
  const guests: GuestRow[] = [];
  const problems: string[] = [];
  const lines = text.replace(/^﻿/, "").split(/\r?\n/);
  lines.forEach((line, index) => {
    if (!line.trim()) return;
    const [name = "", phone = "", group = "", seats = ""] = cells(line);
    const n = index + 1;
    if (index === 0 && /^name$/i.test(name)) return; // header row
    if (!name) {
      problems.push(`Line ${n}: no name.`);
      return;
    }
    if (name.length > 120) {
      problems.push(`Line ${n}: the name is too long.`);
      return;
    }
    if (group.length > 60) {
      problems.push(`Line ${n}: the group is too long.`);
      return;
    }
    const count = seats ? Number(seats) : 1;
    if (!Number.isInteger(count) || count < 1 || count > 20) {
      problems.push(`Line ${n}: seats must be a whole number from 1 to 20.`);
      return;
    }
    guests.push({ name, phone: phone || null, group: group || null, seats: count });
  });
  if (guests.length > MAX_IMPORT) {
    problems.push(`Up to ${MAX_IMPORT} guests at a time; the rest were left out.`);
    guests.length = MAX_IMPORT;
  }
  return { guests, problems };
}

/** A CSV cell, quoted when needed; text that looks like a formula is defused for spreadsheets. */
export function csvCell(value: string | number | null | undefined): string {
  let s = value === null || value === undefined ? "" : String(value);
  if (/^[=+\-@\t\r]/.test(s)) s = `'${s}`;
  return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}
