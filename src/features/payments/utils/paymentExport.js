import { csvFile, shareOrDownloadFile } from '@/utils/shareFile';

const escape = (value) => `"${String(value ?? '').replaceAll('"', '""')}"`;

export function exportCsv(filename, headings, rows) {
  const csv = [headings, ...rows].map((row) => row.map(escape).join(',')).join('\r\n');
  return shareOrDownloadFile(csvFile(filename, csv), filename);
}
