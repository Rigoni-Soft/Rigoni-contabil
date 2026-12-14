import type { RegimeValor } from "@/shared/kernel/regimes";

export type SocioDaFichaDto = {
  id: string;
  ref: string;
  tipo: "pf" | "pj";
  nome: string;
  identificacao: string | null;
  participacao: number | null;
  administrador: boolean;
};

export type AtividadeDaFichaDto = {
  id: string;
  cnae: string;
  descricao: string;
  principal: boolean;
  anexos: string[];
  elegivelFatorR: boolean;
};

export type ValoresDaFichaDto = {
  despesasDeAbertura: number | null;
  honorariosMensais: number | null;
  balancoAnual: number | null;
  irpjAnual: number | null;
};

export type EnderecoDaFichaDto = {
  cep: string | null;
  logradouro: string | null;
  numero: string | null;
  complemento: string | null;
  bairro: string | null;
  cidade: string | null;
  uf: string | null;
};

export type AlteracaoContratualDaFichaDto = {
  id: string;
  numero: number;
  data: string;
  arquivoCaminho: string;
};

export type ContatoDaFichaDto = {
  nome: string;
  telefone: string | null;
  email: string | null;
};

export type DadosDoClienteDaFicha = {
  empresa: string;
  cnpj: string;
  regime: RegimeValor;
  email: string | null;
  contratoSocialCaminho: string | null;
  alteracoes: AlteracaoContratualDaFichaDto[];
  nomeFantasia: string | null;
  porte: string | null;
  telefone: string | null;
  endereco: EnderecoDaFichaDto;
  origem: "abertura" | "transferencia" | null;
  escritorioAntigo: string | null;
  dataInicioResponsabilidade: string | null;
  dataFimResponsabilidade: string | null;
  protocolo: string | null;
  codigoNoSistemaContabil: string | null;
  socios: SocioDaFichaDto[];
  atividades: AtividadeDaFichaDto[];
  contatos: ContatoDaFichaDto[];
  valores: ValoresDaFichaDto | null;
};
