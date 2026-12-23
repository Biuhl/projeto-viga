/**
 * Modelagem do VIGA (decisões fechadas com o Gabriel em 2026-12-16):
 * - Multi-empresa desde já: tudo carrega `empresaId`.
 * - Gerente faz parte da equipe que cria.
 * - Operador NÃO tem usuário: só aponta a parada no tablet,
 *   sob responsabilidade do líder da equipe.
 * - Setores e linhas são cadastros próprios (não texto livre),
 *   criados pelo gerente; equipe aponta para setor + linha.
 */

export interface Empresa {
  nome: string;
  ativo: boolean;
  ramo?: string; // ex.: "Farmacêutica", "Automotiva", "Alimentícia"
  logoUrl?: string; // logo próprio; sem ele, usa o logo pelo domínio
}

export interface Setor {
  empresaId: string;
  nome: string; // ex.: "Freios"
  cor?: string; // cor do card do setor, escolhida pelo gerente
  ativo: boolean;
}

export interface Linha {
  empresaId: string;
  setorId: string;
  nome: string; // ex.: "Linha 1"
  produto?: string;
  ativo: boolean;
}

export interface Equipe {
  empresaId: string;
  nome: string; // ex.: "Equipe A"
  setorId: string;
  linhaId: string;
  /** Gerente que criou a equipe — e faz parte dela. */
  gerenteId: string;
  supervisorId: string | null;
  liderIds: string[];
  ativo: boolean;
}

export type StatusMaquina = "rodando" | "parada" | "manutencao" | "setup";

export interface Maquina {
  empresaId: string;
  // Decisão do Gabriel (2026-12-16): máquina pertence à LINHA,
  // não à equipe. Gerente e supervisor editam as máquinas.
  setorId: string;
  linhaId: string;
  nome: string;
  /** Código que a fábrica usa para a máquina. */
  codigo: string;
  status: StatusMaquina;
  /** Quando o status mudou — daqui sai o tempo de parada ao vivo. */
  statusDesde: unknown; // Timestamp do Firestore
  produtoAtual?: string;
  ativo: boolean;
}

export const ROTULO_STATUS_MAQUINA: Record<StatusMaquina, string> = {
  rodando: "Rodando",
  parada: "Parada",
  manutencao: "Manutenção",
  setup: "Setup",
};

/** Meta de produção de uma linha num turno (decisão 2026-12-23):
 *  gerente e supervisor editam; meta/hora = metaTurno / horasTurno.
 *  Sem desconto de almoço: linha roda 24h com revezamento. */
export interface MetaTurno {
  empresaId: string;
  setorId: string;
  linhaId: string;
  turno: number; // 1, 2 ou 3
  metaTurno: number; // peças no turno
  horasTurno: number; // horas trabalhadas do turno (editável)
  horaInicio?: number; // hora do relógio em que o turno começa (0–23)
}

/** Apontamento manual do líder, hora a hora, no tablet da linha. */
export interface ApontamentoProducao {
  empresaId: string;
  setorId: string;
  linhaId: string;
  turno: number;
  data: string; // AAAA-MM-DD
  hora: number; // 1ª, 2ª, 3ª... hora do turno
  quantidade: number; // peças produzidas naquela hora
  apontadoPor: string;
}
