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
  nome: string | null;
  criadaEm: string;
  atualizadaEm: string;
};

export type LinkDaFichaDto = {
  estado: "ativo" | "expirado" | "revogado";
  geradoPorNome: string;
  geradoEm: string;
  expiraEm: string;
};

export type DelegavelDto = { id: string; nome: string; setor: string };

export type FichaDto = {
  id: string;
  tipo: string;
  estado: string;
  passos: Record<string, DadosDoPassoDto>;
  pendenciasParaEnviar: string[];
  pendenciasParaConfirmar: string[];
  delegado: { id: string; nome: string } | null;
  acoes: {
    editar: boolean;
    enviar: boolean;
    confirmar: boolean;
    devolver: boolean;
    delegar: boolean;
    revogarDelegacao: boolean;
    concluir: boolean;
    gerenciarLink: boolean;
  };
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
