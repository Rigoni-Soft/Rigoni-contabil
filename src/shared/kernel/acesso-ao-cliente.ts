import { SETOR_RH, SETOR_SN } from "./setores";

const ACOES_NO_CLIENTE = [
  "ver",
  "editar_cadastro_operacional",
  "editar_cadastro_rh",
  "atribuir_responsavel",
  "gerir_parcelamento",
  "anexar_alteracao_contratual",
  "ver_documentos_contratuais",
  "criar_cliente",
] as const;
export type AcaoNoCliente = (typeof ACOES_NO_CLIENTE)[number];

export type AtorDoAcesso = { papel: string; setor: string; setorEhRecepcao?: boolean };

export type ClienteDoAcesso = {
  setoresEmQueSouResponsavel?: readonly string[];
  setorDoParcelamento?: string;
};

type Regra = {
  setores?: readonly string[] | "o_do_parcelamento";
  exigeResponsavel?: "em_qualquer_setor" | "no_proprio_setor";
  recepcao?: "fica_de_fora" | "dispensa_responsavel";
};

const TODOS: Regra = {};
const SN = [SETOR_SN];
const RH = [SETOR_RH];
const SN_E_RH = [SETOR_SN, SETOR_RH];

const MATRIZ: Record<AcaoNoCliente, Partial<Record<string, Regra>>> = {
  ver: {
    admin: TODOS,
    lider_setor: TODOS,
    funcionario: { exigeResponsavel: "em_qualquer_setor", recepcao: "dispensa_responsavel" },
  },
  editar_cadastro_operacional: {
    admin: TODOS,
    lider_setor: { setores: SN },
    funcionario: { setores: SN, exigeResponsavel: "em_qualquer_setor" },
  },
  editar_cadastro_rh: {
    admin: TODOS,
    lider_setor: { setores: RH },
    funcionario: { setores: RH, exigeResponsavel: "no_proprio_setor" },
  },
  atribuir_responsavel: {
    lider_setor: { recepcao: "fica_de_fora" },
  },
  gerir_parcelamento: {
    admin: TODOS,
    lider_setor: { setores: "o_do_parcelamento" },
    funcionario: { setores: "o_do_parcelamento", exigeResponsavel: "no_proprio_setor" },
  },
  anexar_alteracao_contratual: { admin: TODOS },
  ver_documentos_contratuais: {
    admin: TODOS,
    lider_setor: { setores: SN_E_RH },
    funcionario: { setores: SN_E_RH, exigeResponsavel: "em_qualquer_setor" },
  },
  criar_cliente: { admin: TODOS },
};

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

/**
 * Sem `setoresEmQueSouResponsavel`, responde se o papel e o Setor permitem a ação em algum
 * Cliente; quem confere o Responsável daquele Cliente é o banco.
 */
export function pode(ator: AtorDoAcesso, acao: AcaoNoCliente, cliente?: ClienteDoAcesso): boolean {
  const regra = Object.hasOwn(MATRIZ[acao], ator.papel) ? MATRIZ[acao][ator.papel] : undefined;
  if (!regra) return false;
  if (regra.recepcao === "fica_de_fora" && ator.setorEhRecepcao !== false) return false;
  return setorPermitido(regra, ator, cliente) && responsavelAtendido(regra, ator, cliente);
}

export function acessosDoCliente(
  ator: AtorDoAcesso,
  cliente: ClienteDoAcesso,
): Record<AcaoNoCliente, boolean> {
  return Object.fromEntries(
    ACOES_NO_CLIENTE.map((acao) => [acao, pode(ator, acao, cliente)]),
  ) as Record<AcaoNoCliente, boolean>;
}
