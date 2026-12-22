export type FiltroDeProvidenciasEmAbertoDto = "vencidas" | "vencem_em_7_dias";

export const EMPRESAS_POR_PAGINA = 10;

export type ContagensDoDashboardDoSocietarioDto = {
  fichasParaConcluir: number;
  providenciasVencidas: number;
  vencemEm7Dias: number;
  pedidosDeCancelamentoAAnuir: number;
};

export type ProvidenciaEmAbertoDto = {
  chave: string;
  nome: string;
  obrigatoria: boolean;
  estado: string;
  prazo: string | null;
  vencida: boolean;
};

export type EmpresaComProvidenciasEmAbertoDto = {
  origem: "ficha" | "cliente";
  fichaId: string | null;
  clienteId: string | null;
  tipo: string | null;
  empresa: string;
  cnpj: string | null;
  vencidas: number;
  providencias: ProvidenciaEmAbertoDto[];
};

export type PaginaDeProvidenciasEmAbertoDto = {
  total: number;
  pagina: number;
  itens: EmpresaComProvidenciasEmAbertoDto[];
};

export type ConsultaDeProvidenciasEmAbertoDto = {
  filtro: FiltroDeProvidenciasEmAbertoDto | null;
  pagina: number;
};

export type ConsultaPaginadaDeProvidenciasDto = ConsultaDeProvidenciasEmAbertoDto & {
  limite: number;
};
