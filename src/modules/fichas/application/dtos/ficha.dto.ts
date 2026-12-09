export type DadosDoPassoDto = Record<string, unknown>;

export type EventoDaLinhaDoTempoDto = {
  id: string;
  evento: string;
  atorNome: string;
  motivo: string | null;
  criadoEm: string;
};

export type FichaResumoDto = {
  id: string;
  tipo: string;
  estado: string;
  nome: string | null;
  criadaEm: string;
  atualizadaEm: string;
};

export type FichaDto = {
  id: string;
  tipo: string;
  estado: string;
  passos: Record<string, DadosDoPassoDto>;
  pendenciasParaEnviar: string[];
  linhaDoTempo: EventoDaLinhaDoTempoDto[];
};

export type EnderecoPorCepDto = {
  cep: string;
  logradouro: string;
  bairro: string;
  cidade: string;
  uf: string;
};

export type FiltroDeFichasDto = { tipo?: string; estado?: string };
