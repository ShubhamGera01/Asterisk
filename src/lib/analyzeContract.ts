import { authenticatedFetch } from './api';

export interface ContractAnalysis {
  isContract: boolean;
  summary: string;
  parties: string[];
  obligations: { party: string; duty: string; deadline: string; page: number; quote: string }[];
  risks: { severity: 'High' | 'Medium' | 'Low'; title: string; reason: string; page: number; quote: string }[];
}

export async function analyzeContract(file: File): Promise<ContractAnalysis> {
  const data = new FormData();
  data.append('file', file, file.name);
  const response = await authenticatedFetch('/api/contracts/analyze', { method: 'POST', body: data });
  const body = await response.json().catch(() => null);
  if (!response.ok) throw new Error(body?.error || `Analysis failed (${response.status}).`);
  return body as ContractAnalysis;
}