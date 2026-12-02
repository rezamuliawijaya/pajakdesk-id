/**
 * Parser CSV sederhana yang menangani tanda kutip ganda dan jeda baris
 * di dalam field. Mengembalikan larik baris; baris kosong dilewati.
 */
export function parseCsv(text: string): string[][] {
  const rows: string[][] = [];
  let cur: string[] = [];
  let field = '';
  let inQ = false;

  for (let i = 0; i < text.length; i += 1) {
    const ch = text[i];
    if (inQ) {
      if (ch === '"') {
        if (text[i + 1] === '"') {
          field += '"';
          i += 1;
        } else {
          inQ = false;
        }
      } else {
        field += ch;
      }
    } else if (ch === '"') {
      inQ = true;
    } else if (ch === ',') {
      cur.push(field);
      field = '';
    } else if (ch === '\n' || ch === '\r') {
      if (ch === '\r' && text[i + 1] === '\n') i += 1;
      cur.push(field);
      field = '';
      if (cur.some((s) => s.trim() !== '')) rows.push(cur);
      cur = [];
    } else {
      field += ch;
    }
  }

  if (field !== '' || cur.length > 0) {
    cur.push(field);
    if (cur.some((s) => s.trim() !== '')) rows.push(cur);
  }

  return rows;
}
