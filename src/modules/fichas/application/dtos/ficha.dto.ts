import type { AcoesNaFicha } from "@/modules/fichas/domain/entities/ficha.entity";

type DadosDoPassoDto = Record<string, unknown>;

export type EventoDaLinhaDoTempoDto = {
  id: string;
  evento: string;
  atorNome: string;
  motivo: string | null;
  envolvidoNome: string | null;
  criadoEm: string;
};

export type FichaResumoDto = {
  id: string;
  tipo: string;
  estado: string;
  verificada: boolean;
  nome: string | null;
  criadaEm: string;
  atualizadaEm: string;
};

export type LinkDaFichaDto = {
  estado: "ativo" | "expirado" | "revogado";
  expiraEm: string;
  token: string | null;
};

export type DelegavelDto = { id: string; nome: string; setor: string };

export type CampoAlteradoDto = { chave: string; rotulo: string; atual: string; proposto: string };

export type DiferencaDaAlteracaoDto = {
  clienteId: string;
  campos: CampoAlteradoDto[];
  conflito: boolean;
};

export type FichaDto = {
  id: string;
  tipo: string;
  estado: string;
  passos: Record<string, DadosDoPassoDto>;
  pendenciasParaEnviar: string[];
  delegado: { id: string; nome: string } | null;
  acoes: AcoesNaFicha;
  verificada: boolean;
  comOProspect: boolean;
  prospect: { nome: string; contato: string } | null;
  clienteId: string | null;
  pontoSemVolta: boolean;
  pedidoDeCancelamento: PedidoDeCancelamentoDto | null;
  linhaDoTempo: EventoDaLinhaDoTempoDto[];
};

export type PedidoDeCancelamentoDto = {
  pedidoPorNome: string;
  justificativa: string;
  pedidoEm: string | null;
};

export type EnderecoPorCepDto = {
  cep: string;
  logradouro: string;
  bairro: string;
  cidade: string;
  uf: string;
};

export type FiltroDeFichasDto = {
  tipo?: string;
  estado?: string;
  comPedidoDeCancelamento?: boolean;
};

export type DocumentoDaFichaDto = {
  id: string;
  categoria: string;
  socioRef: string | null;
  rotulo: string | null;
  versao: number;
  nomeDoArquivo: string;
  tipoMime: string;
  tamanhoEmBytes: number;
  enviadoEm: string;
};

export type DocumentoDoClienteDto = DocumentoDaFichaDto;

export type PendenciaDeDocumentoDto = {
  categoria: string;
  socioRef: string | null;
  socioNome: string | null;
};

export type DocumentosDaFichaDto = {
  documentos: DocumentoDaFichaDto[];
  pendencias: PendenciaDeDocumentoDto[];
};

export type AtividadeSugeridaDto = { cnae: string; descricao: string };

export type ConsultaDeCnpjDto = {
  cnpj: string;
  razaoSocial: string;
  nomeFantasia: string | null;
  porte: string | null;
  situacaoCadastral: string | null;
  dataDeAbertura: string | null;
  telefone: string | null;
  email: string | null;
  endereco: {
    cep: string;
    logradouro: string;
    numero: string;
    complemento: string;
    bairro: string;
    cidade: string;
    uf: string;
  };
  atividadePrincipal: AtividadeSugeridaDto | null;
  atividadesSecundarias: AtividadeSugeridaDto[];
  nomesDosSocios: string[];
  inscricaoEstadual: string | null;
  consultadoEm: string;
};

export type ProvidenciaDaFichaDto = {
  chave: string;
  nome: string;
  obrigatoria: boolean;
  estado: string;
  data: string | null;
  observacao: string | null;
  valor: string | null;
  tipoDeValor: string | null;
  documento: string | null;
  documentoAnexado: boolean;
  acessoAPortal: boolean;
  setorDoAcesso: string | null;
  responsavel: string | null;
  prazo: string | null;
  diasParaVencer: number | null;
  vencida: boolean;
  cumprida: boolean;
  marcadoEm: string | null;
};

export type ProvidenciasDaFichaDto = {
  providencias: ProvidenciaDaFichaDto[];
  pendentesParaConcluir: string[];
};

export type ProvidenciaDoClienteDto = Omit<
  ProvidenciaDaFichaDto,
  "obrigatoria" | "documentoAnexado" | "prazo" | "diasParaVencer" | "vencida" | "cumprida"
>;
