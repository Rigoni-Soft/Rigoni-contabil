import type { Papel } from "./papeis";
import { SETOR_ADM, SETOR_RH, SETOR_SN, SETOR_SOCIETARIO, SETOR_TRIBUTARIO } from "./setores";

export type AtorDoAcesso = { papel: string; setor: string; setorEhRecepcao?: boolean };

type ClienteDoAcesso = {
  setoresEmQueSouResponsavel?: readonly string[];
  setorDoParcelamento?: string;
};

export type RecursoDoAcesso = ClienteDoAcesso & { delegadoDaFicha?: boolean };

type Regra = {
  setores?: readonly string[] | "o_do_parcelamento";
  exigeResponsavel?: "em_qualquer_setor" | "no_proprio_setor";
  recepcao?: "fica_de_fora" | "dispensa_responsavel";
  liberados?: readonly string[];
  vedados?: readonly string[];
  soSeDelegado?: true;
};

type MatrizDeAcoes = Record<string, Partial<Record<Papel, Regra>>>;

const SEM_RESTRICAO: Regra = {};
const SN = [SETOR_SN];
const RH = [SETOR_RH];
const SN_E_RH = [SETOR_SN, SETOR_RH];
const ADM = [SETOR_ADM];
const SEM_RESPONSAVEL_POR_CLIENTE = [SETOR_ADM, SETOR_SOCIETARIO];
const DO_ADMIN_E_DO_ADM = {
  admin: SEM_RESTRICAO,
  lider_setor: { setores: ADM },
  funcionario: { setores: ADM },
};

const MATRIZ = {
  ver: {
    admin: SEM_RESTRICAO,
    lider_setor: SEM_RESTRICAO,
    funcionario: {
      exigeResponsavel: "em_qualquer_setor",
      recepcao: "dispensa_responsavel",
      liberados: SEM_RESPONSAVEL_POR_CLIENTE,
    },
  },
  editar_cadastro_operacional: {
    admin: SEM_RESTRICAO,
    lider_setor: { setores: SN, liberados: ADM },
    funcionario: { setores: SN, exigeResponsavel: "em_qualquer_setor", liberados: ADM },
  },
  editar_cadastro_rh: {
    admin: SEM_RESTRICAO,
    lider_setor: { setores: RH, liberados: ADM },
    funcionario: { setores: RH, exigeResponsavel: "no_proprio_setor", liberados: ADM },
  },
  atribuir_responsavel: {
    lider_setor: { recepcao: "fica_de_fora", vedados: SEM_RESPONSAVEL_POR_CLIENTE },
  },
  gerir_parcelamento: {
    admin: SEM_RESTRICAO,
    lider_setor: { setores: "o_do_parcelamento", liberados: ADM },
    funcionario: {
      setores: "o_do_parcelamento",
      exigeResponsavel: "no_proprio_setor",
      liberados: ADM,
    },
  },
  definir_destino_de_envio: {
    lider_setor: { vedados: ADM },
    funcionario: { exigeResponsavel: "no_proprio_setor", vedados: ADM },
  },
  anexar_alteracao_contratual: DO_ADMIN_E_DO_ADM,
  editar_dados_do_cliente: DO_ADMIN_E_DO_ADM,
  ver_documentos_contratuais: {
    admin: SEM_RESTRICAO,
    lider_setor: { setores: SN_E_RH, liberados: ADM },
    funcionario: { setores: SN_E_RH, exigeResponsavel: "em_qualquer_setor", liberados: ADM },
  },
} satisfies Record<string, Partial<Record<Papel, Regra>>>;

export type AcaoNoCliente = keyof typeof MATRIZ;

const ADM_E_SOCIETARIO = [SETOR_ADM, SETOR_SOCIETARIO];
const SOCIETARIO = [SETOR_SOCIETARIO];
const LIDA_A_ATIVIDADE = [SETOR_SN, SETOR_TRIBUTARIO, SETOR_ADM, SETOR_SOCIETARIO];
const DO_ADMIN_E_DO_ADM_NA_FICHA = {
  admin: SEM_RESTRICAO,
  lider_setor: { setores: ADM },
  funcionario: { setores: ADM },
};
const DO_ADMIN_ADM_E_SOCIETARIO = {
  admin: SEM_RESTRICAO,
  lider_setor: { setores: ADM_E_SOCIETARIO },
  funcionario: { setores: ADM_E_SOCIETARIO },
};
const DO_SOCIETARIO = {
  lider_setor: { setores: SOCIETARIO },
  funcionario: { setores: SOCIETARIO },
};

const MATRIZ_DA_FICHA = {
  ver_ficha: DO_ADMIN_ADM_E_SOCIETARIO,
  criar_ficha_de_abertura: DO_ADMIN_E_DO_ADM_NA_FICHA,
  criar_ficha_de_transferencia: DO_ADMIN_E_DO_ADM_NA_FICHA,
  criar_ficha_de_alteracao: DO_ADMIN_ADM_E_SOCIETARIO,
  criar_ficha_de_baixa: DO_ADMIN_ADM_E_SOCIETARIO,
  preencher_ficha: DO_ADMIN_ADM_E_SOCIETARIO,
  completar_ficha: DO_ADMIN_E_DO_ADM_NA_FICHA,
  confirmar_ficha: {
    admin: SEM_RESTRICAO,
    lider_setor: { setores: ADM_E_SOCIETARIO, soSeDelegado: true },
  },
  devolver_ficha: {
    admin: SEM_RESTRICAO,
    lider_setor: { setores: ADM_E_SOCIETARIO, soSeDelegado: true, liberados: SOCIETARIO },
    funcionario: { setores: SOCIETARIO },
  },
  delegar_ficha: { admin: SEM_RESTRICAO },
  concluir_ficha: DO_SOCIETARIO,
  cancelar_ficha: {
    admin: SEM_RESTRICAO,
    lider_setor: { setores: ADM },
    funcionario: { setores: ADM },
  },
  pedir_cancelamento_da_ficha: DO_ADMIN_ADM_E_SOCIETARIO,
  anuir_cancelamento_da_ficha: { lider_setor: { setores: SOCIETARIO } },
  ver_valores_da_ficha: DO_ADMIN_E_DO_ADM_NA_FICHA,
  gerar_link_da_ficha: DO_ADMIN_E_DO_ADM_NA_FICHA,
  marcar_providencia: DO_SOCIETARIO,
  criar_cliente_pela_ficha: DO_SOCIETARIO,
  trocar_regime: DO_SOCIETARIO,
  ver_atividade_do_cliente: {
    admin: SEM_RESTRICAO,
    lider_setor: { setores: LIDA_A_ATIVIDADE },
    funcionario: {
      setores: [SETOR_SN, SETOR_TRIBUTARIO],
      exigeResponsavel: "em_qualquer_setor",
      liberados: ADM_E_SOCIETARIO,
    },
  },
} satisfies MatrizDeAcoes;

export type AcaoDaFicha = keyof typeof MATRIZ_DA_FICHA;
export const ACOES_DA_FICHA = Object.keys(MATRIZ_DA_FICHA) as AcaoDaFicha[];

const TODAS_AS_REGRAS: MatrizDeAcoes = { ...MATRIZ, ...MATRIZ_DA_FICHA };

function setorPermitido(regra: Regra, ator: AtorDoAcesso, cliente?: ClienteDoAcesso): boolean {
  if (!regra.setores) return true;
  if (regra.setores === "o_do_parcelamento") return cliente?.setorDoParcelamento === ator.setor;
  return regra.setores.includes(ator.setor);
}

function responsavelAtendido(regra: Regra, ator: AtorDoAcesso, cliente?: ClienteDoAcesso): boolean {
  const setores = cliente?.setoresEmQueSouResponsavel;
  if (!regra.exigeResponsavel || !setores) return true;
  if (regra.recepcao === "dispensa_responsavel" && ator.setorEhRecepcao === true) return true;
  return regra.exigeResponsavel === "no_proprio_setor"
    ? setores.includes(ator.setor)
    : setores.length > 0;
}

export function pode(
  ator: AtorDoAcesso,
  acao: AcaoNoCliente | AcaoDaFicha,
  recurso?: RecursoDoAcesso,
): boolean {
  const regras: Partial<Record<string, Regra>> = TODAS_AS_REGRAS[acao];
  const regra = Object.hasOwn(regras, ator.papel) ? regras[ator.papel] : undefined;
  if (!regra || regra.vedados?.includes(ator.setor)) return false;
  if (regra.liberados?.includes(ator.setor)) return true;
  if (regra.soSeDelegado && recurso?.delegadoDaFicha !== true) return false;
  if (regra.recepcao === "fica_de_fora" && ator.setorEhRecepcao !== false) return false;
  return setorPermitido(regra, ator, recurso) && responsavelAtendido(regra, ator, recurso);
}

/** Quem lê o Cliente ou o formulário dele: documentos e origem servem aos dois. */
export function podeVerFichaOuCliente(ator: AtorDoAcesso, recurso?: RecursoDoAcesso): boolean {
  return pode(ator, "ver", recurso) || pode(ator, "ver_ficha", recurso);
}

export function acessosDoCliente(
  ator: AtorDoAcesso,
  cliente: Required<ClienteDoAcesso>,
): Record<AcaoNoCliente, boolean> {
  return Object.fromEntries(
    (Object.keys(MATRIZ) as AcaoNoCliente[]).map((acao) => [acao, pode(ator, acao, cliente)]),
  ) as Record<AcaoNoCliente, boolean>;
}

export function acessosDaFicha(
  ator: AtorDoAcesso,
  recurso?: RecursoDoAcesso,
): Record<AcaoDaFicha, boolean> {
  return Object.fromEntries(
    (Object.keys(MATRIZ_DA_FICHA) as AcaoDaFicha[]).map((acao) => [
      acao,
      pode(ator, acao, recurso),
    ]),
  ) as Record<AcaoDaFicha, boolean>;
}
