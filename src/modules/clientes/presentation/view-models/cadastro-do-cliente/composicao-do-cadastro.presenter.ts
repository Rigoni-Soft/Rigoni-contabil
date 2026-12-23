import { pode } from "@/shared/kernel/acesso-ao-cliente";
import { ehDoAdm, PAPEL_ADMIN, usaCadastroDoRh } from "@/shared/kernel/papeis";
import { SETOR_SOCIETARIO } from "@/shared/kernel/setores";

type TelaDoCadastro = "adm" | "rh" | "societario" | "operacional";

function telaDoCadastro(papel: string, setor: string): TelaDoCadastro {
  if (ehDoAdm(papel, setor)) return "adm";
  if (usaCadastroDoRh(papel, setor)) return "rh";
  return papel !== PAPEL_ADMIN && setor === SETOR_SOCIETARIO ? "societario" : "operacional";
}

export function composicaoDoCadastro({ papel, setor }: { papel: string; setor: string }) {
  const ator = { papel, setor };
  const rh = usaCadastroDoRh(papel, setor);
  const tela = telaDoCadastro(papel, setor);
  return {
    tela,
    podeEditarDados: pode(ator, "editar_dados_do_cliente"),
    anexarAlteracao: pode(ator, "anexar_alteracao_contratual"),
    readOnly: !pode(ator, rh ? "editar_cadastro_rh" : "editar_cadastro_operacional"),
  };
}

export const ABAS_DO_ADMIN = [
  { valor: "cadastro", rotulo: "Cadastro operacional" },
  { valor: "administrativo", rotulo: "Administrativo" },
  { valor: "societario", rotulo: "Societário" },
  { valor: "rh", rotulo: "RH" },
] as const;

export type AbaDoAdmin = (typeof ABAS_DO_ADMIN)[number]["valor"];

const ABA_DA_SECAO: Record<string, AbaDoAdmin> = {
  alteracoesContratuais: "cadastro",
  responsavelDoSetor: "cadastro",
  formulario: "cadastro",
  origem: "administrativo",
  documentos: "administrativo",
  acaoDeAlteracao: "societario",
  providencias: "societario",
  acompanhamentoRh: "rh",
  observacoesRh: "rh",
};

export function abaDaUrl(bruto: string | string[] | undefined): AbaDoAdmin {
  const valor = Array.isArray(bruto) ? bruto[0] : bruto;
  return ABAS_DO_ADMIN.find((aba) => aba.valor === valor)?.valor ?? "cadastro";
}

export function secoesDaAba<T extends Record<string, unknown>>(aba: AbaDoAdmin, secoes: T) {
  return Object.fromEntries(
    Object.entries(secoes).filter(([nome]) => ABA_DA_SECAO[nome] === aba),
  ) as Partial<T>;
}
