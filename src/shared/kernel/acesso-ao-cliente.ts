import type { Papel } from "./papeis";
import { SETOR_ADM, SETOR_RH, SETOR_SN, SETOR_SOCIETARIO } from "./setores";

export type AtorDoAcesso = { papel: string; setor: string; setorEhRecepcao?: boolean };

export type ClienteDoAcesso = {
  setoresEmQueSouResponsavel?: readonly string[];
  setorDoParcelamento?: string;
};

type Regra = {
  setores?: readonly string[] | "o_do_parcelamento";
  exigeResponsavel?: "em_qualquer_setor" | "no_proprio_setor";
  recepcao?: "fica_de_fora" | "dispensa_responsavel";
  liberados?: readonly string[];
  vedados?: readonly string[];
};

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
  criar_cliente: { admin: SEM_RESTRICAO },
} satisfies Record<string, Partial<Record<Papel, Regra>>>;

export type AcaoNoCliente = keyof typeof MATRIZ;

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

export function pode(ator: AtorDoAcesso, acao: AcaoNoCliente, cliente?: ClienteDoAcesso): boolean {
  const regras: Partial<Record<string, Regra>> = MATRIZ[acao];
  const regra = Object.hasOwn(regras, ator.papel) ? regras[ator.papel] : undefined;
  if (!regra || regra.vedados?.includes(ator.setor)) return false;
  if (regra.liberados?.includes(ator.setor)) return true;
  if (regra.recepcao === "fica_de_fora" && ator.setorEhRecepcao !== false) return false;
  return setorPermitido(regra, ator, cliente) && responsavelAtendido(regra, ator, cliente);
}

export function acessosDoCliente(
  ator: AtorDoAcesso,
  cliente: Required<ClienteDoAcesso>,
): Record<AcaoNoCliente, boolean> {
  return Object.fromEntries(
    (Object.keys(MATRIZ) as AcaoNoCliente[]).map((acao) => [acao, pode(ator, acao, cliente)]),
  ) as Record<AcaoNoCliente, boolean>;
}
