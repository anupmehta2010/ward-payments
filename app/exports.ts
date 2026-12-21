import type { Transaction } from './model';

export function downloadText(name: string, contents: string, type: string) {
  const url = URL.createObjectURL(new Blob([contents], { type }));
  const link = document.createElement('a');
  link.href = url;
  link.download = name;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function csvCell(value: string | number) {
  if (typeof value === 'number') return value.toString();
  const safe = /^[\s]*[=+\-@]|^[\t\r\n]/.test(value) ? `'${value}` : value;
  return `"${safe.replaceAll('"', '""')}"`;
}

export function downloadActivity(items: Transaction[]) {
  const columns = ['Reference', 'Date (UTC)', 'Recipient or sender', 'Demo ID', 'Direction', 'Amount (INR)', 'Status', 'Category', 'Note'];
  const rows = items.map(item => [item.id, item.date, item.person.name, item.person.handle, item.direction, item.paise / 100, item.status, item.category, item.note ?? '']);
  const csv = [columns, ...rows].map(row => row.map(csvCell).join(',')).join('\r\n');
  downloadText('WARD-demo-activity.csv', `\ufeff${csv}`, 'text/csv;charset=utf-8');
}
