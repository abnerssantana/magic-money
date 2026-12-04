export const TIPOS = ["Fixo", "Cartão", "Empréstimo", "Gasto", "Outro"] as const;
export type Tipo = (typeof TIPOS)[number];

export interface Conta {
  id: string;
  mes: string; // YYYY-MM
  venc: string; // YYYY-MM-DD ou ""
  nome: string;
  tipo: string;
  previsto: number;
  pago: boolean;
  parcial: number | null;
}

export interface Entrada {
  id: string;
  mes: string;
  venc: string;
  nome: string;
  valor: number;
  recebido: boolean;
}

export interface Dados {
  rev: number;
  saldoInicial: number;
  saldoInicialData?: string;
  gastoSolto?: number;
  gastoSoltoInicio?: string;
  items: Conta[];
  entradas: Entrada[];
  nextId?: number;
  lastBackup?: string;
}

export type Kind = "conta" | "entrada";
export type ActionResult = { error?: string; mes?: string };
