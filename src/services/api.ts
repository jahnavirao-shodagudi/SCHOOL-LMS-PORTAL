export interface ApiResponse<T = unknown> {
  ok: boolean;
  data?: T;
  error?: string;
  issues?: Record<string, string[]>;
}

export async function apiPost<T>(path: string, body: unknown): Promise<ApiResponse<T>> {
  const res = await fetch(path, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  return res.json() as Promise<ApiResponse<T>>;
}

export async function exportCsvReport(
  reportName: string,
  columns: string[],
  rows: (string | number | boolean | null | undefined)[][],
): Promise<void> {
  const res = await fetch('/api/reports/export-csv', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      reportName,
      columns,
      rows: rows.map((r) => r.map((cell) => (cell === undefined ? '' : cell))),
    }),
  });
  if (!res.ok) {
    throw new Error('Could not export CSV report.');
  }
  const blob = await res.blob();
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `eduvanta-${reportName.toLowerCase().replace(/\s+/g, '-')}.csv`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}
