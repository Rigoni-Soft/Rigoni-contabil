import type { AcaoDaFicha } from "@/shared/kernel/acesso-ao-cliente";

import { casoDeAcesso, type CasoDeAcesso } from "./casos-de-acesso-ao-cliente";

export type CasoDaFicha = Omit<CasoDeAcesso, "pode"> & {
  delegado: boolean;
  pode: AcaoDaFicha[];
};

const daMatrizDoCliente = (nome: string, pode: AcaoDaFicha[], delegado = false): CasoDaFicha => {
  const { email, ator, responsavel, setorAnterior } = casoDeAcesso(nome);
  const rotulo = delegado ? `${nome} delegado` : nome;
  return { nome: rotulo, email, ator, responsavel, setorAnterior, delegado, pode };
};

const novoDoTributario = (
  nome: string,
  email: string,
  papel: string,
  responsavel: boolean,
  pode: AcaoDaFicha[],
): CasoDaFicha => ({
  nome,
  email: `${email}@rigonicontabil.local`,
  ator: { papel, setor: "tributario", setorEhRecepcao: false },
  responsavel,
  delegado: false,
  pode,
});

const DO_ADMIN: AcaoDaFicha[] = [
  "ver_ficha",
  "criar_ficha_de_abertura",
  "criar_ficha_de_transferencia",
  "criar_ficha_de_alteracao",
  "criar_ficha_de_baixa",
  "preencher_ficha",
  "completar_ficha",
  "confirmar_ficha",
  "devolver_ficha",
  "delegar_ficha",
  "cancelar_ficha",
  "pedir_cancelamento_da_ficha",
  "ver_valores_da_ficha",
  "gerar_link_da_ficha",
  "ver_atividade_do_cliente",
];

const DO_ADM: AcaoDaFicha[] = [
  "ver_ficha",
  "criar_ficha_de_abertura",
  "criar_ficha_de_transferencia",
  "criar_ficha_de_alteracao",
  "criar_ficha_de_baixa",
  "preencher_ficha",
  "completar_ficha",
  "cancelar_ficha",
  "pedir_cancelamento_da_ficha",
  "ver_valores_da_ficha",
  "gerar_link_da_ficha",
  "ver_atividade_do_cliente",
];

const DO_SOCIETARIO: AcaoDaFicha[] = [
  "ver_ficha",
  "criar_ficha_de_alteracao",
  "criar_ficha_de_baixa",
  "preencher_ficha",
  "devolver_ficha",
  "pedir_cancelamento_da_ficha",
  "concluir_ficha",
  "marcar_providencia",
  "criar_cliente_pela_ficha",
  "trocar_regime",
  "ver_atividade_do_cliente",
];

const ATIVIDADE: AcaoDaFicha[] = ["ver_atividade_do_cliente"];

export const CASOS_DA_FICHA: CasoDaFicha[] = [
  daMatrizDoCliente("Admin", DO_ADMIN),
  daMatrizDoCliente("Líder do ADM", DO_ADM),
  daMatrizDoCliente("Funcionário do ADM", DO_ADM),
  daMatrizDoCliente("Líder do Societário", [...DO_SOCIETARIO, "anuir_cancelamento_da_ficha"]),
  daMatrizDoCliente("Funcionário do Societário", DO_SOCIETARIO),
  daMatrizDoCliente("Líder do ADM", [...DO_ADM, "confirmar_ficha", "devolver_ficha"], true),
  daMatrizDoCliente("Funcionário do ADM", DO_ADM, true),
  daMatrizDoCliente(
    "Líder do Societário",
    [...DO_SOCIETARIO, "anuir_cancelamento_da_ficha", "confirmar_ficha"],
    true,
  ),
  daMatrizDoCliente("Líder do SN", ATIVIDADE),
  daMatrizDoCliente("Funcionário do SN Responsável", ATIVIDADE),
  daMatrizDoCliente("Funcionário do SN não Responsável", []),
  novoDoTributario(
    "Líder do Tributário",
    "teste-ficha-lider.tributario",
    "lider_setor",
    false,
    ATIVIDADE,
  ),
  novoDoTributario(
    "Funcionário do Tributário Responsável",
    "teste-ficha-func.tributario",
    "funcionario",
    true,
    ATIVIDADE,
  ),
  novoDoTributario(
    "Funcionário do Tributário não Responsável",
    "teste-ficha-func2.tributario",
    "funcionario",
    false,
    [],
  ),
  daMatrizDoCliente("Líder do RH", []),
  daMatrizDoCliente("Líder da Recepção", []),
  daMatrizDoCliente("Funcionário da Recepção Responsável", []),
];
