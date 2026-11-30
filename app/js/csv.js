/* CSV and JSON downloads. No dependencies: a Blob, an object URL and a temporary anchor.
 *
 * The CSV is written for Excel and Google Sheets: UTF-8 with a BOM, CRLF line ends, and
 * every cell quoted only when it needs to be. A cell that starts like a spreadsheet
 * formula (=, +, @, tab, CR) is prefixed with an apostrophe so a student's name or a
 * note cannot turn into a formula in the office's spreadsheet.
 */

const formulaLike = (text) => /^[=+@\t\r]/.test(text) || (/^-/.test(text) && !/^-\d+(\.\d+)?$/.test(text));

const cell = (value) => {
  if (value === null || value === undefined) return '';
  let text = String(value);
  if (formulaLike(text)) text = "'" + text;
  return /[",\r\n]|^\s|\s$/.test(text) ? '"' + text.replace(/"/g, '""') + '"' : text;
};

export function csvText(headers, rows) {
  const lines = [headers, ...rows].map((row) => row.map(cell).join(','));
  return '\uFEFF' + lines.join('\r\n') + '\r\n';
}

function saveBlob(filename, blob) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.rel = 'noopener';
  a.style.display = 'none';
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function downloadCsv(filename, headers, rows) {
  saveBlob(filename, new Blob([csvText(headers, rows)], { type: 'text/csv;charset=utf-8' }));
}

export function downloadJson(filename, data) {
  saveBlob(filename, new Blob([JSON.stringify(data, null, 2) + '\n'], { type: 'application/json' }));
}

/* Local calendar date (not UTC) so a file exported at 2 am in Pakistan is not dated yesterday. */
export function fileStamp(date = new Date()) {
  return new Date(date.getTime() - date.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
}

export function slug(text) {
  return String(text || '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 40);
}
