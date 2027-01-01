import { RiskLevel } from '../types';

export function cn(...classes: (string | false | null | undefined)[]): string {
  return classes.filter(Boolean).join(' ');
}

export function getRiskBadgeClasses(level: RiskLevel): string {
  if (level === 'High') {
    return 'text-[#F87171] bg-[rgba(239,68,68,0.14)] border border-[#EF4444]/30 font-medium';
  }
  if (level === 'Medium') {
    return 'text-[#FBBF24] bg-[rgba(245,158,11,0.14)] border border-[#F59E0B]/30 font-medium';
  }
  return 'text-[#34D399] bg-[rgba(16,185,129,0.14)] border border-[#10B981]/30 font-medium';
}

export function getRiskBarColor(level: RiskLevel): string {
  if (level === 'High') return '#EF4444';
  if (level === 'Medium') return '#F59E0B';
  return '#10B981';
}

export function downloadTextFile(filename: string, content: string, mime = 'text/markdown;charset=utf-8'): void {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export function formatUtcTimestamp(date = new Date()): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${date.getUTCFullYear()}-${pad(date.getUTCMonth() + 1)}-${pad(date.getUTCDate())} ${pad(
    date.getUTCHours()
  )}:${pad(date.getUTCMinutes())} UTC`;
}

export function formatShortTime(date = new Date()): string {
  return date.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' });
}

export function sanitizeId(raw: string): string {
  return raw.replace(/[^a-zA-Z0-9_-]/g, '-').slice(0, 100);
}
