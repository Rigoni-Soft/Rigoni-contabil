import type { AcaoNoCliente } from "@/shared/kernel/acesso-ao-cliente";

export type ChaveDeAcesso =
  Exclude<AcaoNoCliente, "gerir_parcelamento"> | "gerir_parcelamento_sn" | "gerir_parcelamento_rh";

export type CasoDeAcesso = {
  nome: string;
  email: string;
  ator: { papel: string; setor: string; setorEhRecepcao: boolean };
  responsavel: boolean;
  setorAnterior?: string;
  pode: ChaveDeAcesso[];
};

const atorDe = (papel: string, setor: string) => ({
  papel,
  setor,
  setorEhRecepcao: setor === "recepcao",
});

const caso = (
  nome: string,
  email: string,
  ator: CasoDeAcesso["ator"],
  responsavel: boolean,
  pode: ChaveDeAcesso[],
  setorAnterior?: string,
): CasoDeAcesso => ({
  nome,
  email: `${email}@rigonicontabil.local`,
  ator,
  responsavel,
  pode,
  setorAnterior,
});

const DO_ADM: ChaveDeAcesso[] = [
  "ver",
  "editar_cadastro_operacional",
  "editar_cadastro_rh",
  "gerir_parcelamento_sn",
  "gerir_parcelamento_rh",
  "anexar_alteracao_contratual",
  "editar_dados_do_cliente",
  "ver_documentos_contratuais",
];

export const CASOS_DE_ACESSO: CasoDeAcesso[] = [
  caso("Admin", "admin", atorDe("admin", "administrativo"), false, [
    "ver",
    "editar_cadastro_operacional",
    "editar_cadastro_rh",
    "gerir_parcelamento_sn",
    "gerir_parcelamento_rh",
    "anexar_alteracao_contratual",
    "editar_dados_do_cliente",
    "ver_documentos_contratuais",
  ]),
  caso("Líder do SN", "lider.sn", atorDe("lider_setor", "simples_nacional"), false, [
    "ver",
    "definir_destino_de_envio",
    "editar_cadastro_operacional",
    "gerir_parcelamento_sn",
    "atribuir_responsavel",
    "ver_documentos_contratuais",
  ]),
  caso(
    "Funcionário do SN Responsável",
    "funcionario.sn",
    atorDe("funcionario", "simples_nacional"),
    true,
    [
      "ver",
      "definir_destino_de_envio",
      "editar_cadastro_operacional",
      "gerir_parcelamento_sn",
      "ver_documentos_contratuais",
    ],
  ),
  caso(
    "Funcionário do SN não Responsável",
    "funcionario2.sn",
    atorDe("funcionario", "simples_nacional"),
    false,
    [],
  ),
  caso("Líder do RH", "lider.rh", atorDe("lider_setor", "rh"), false, [
    "ver",
    "definir_destino_de_envio",
    "editar_cadastro_rh",
    "gerir_parcelamento_rh",
    "atribuir_responsavel",
    "ver_documentos_contratuais",
  ]),
  caso("Funcionário do RH Responsável", "funcionario.rh", atorDe("funcionario", "rh"), true, [
    "ver",
    "definir_destino_de_envio",
    "editar_cadastro_rh",
    "gerir_parcelamento_rh",
    "ver_documentos_contratuais",
  ]),
  caso(
    "Funcionário do RH não Responsável",
    "funcionario2.rh",
    atorDe("funcionario", "rh"),
    false,
    [],
  ),
  caso(
    "Líder da Recepção",
    "teste-acesso-lider.recepcao",
    atorDe("lider_setor", "recepcao"),
    false,
    ["ver", "definir_destino_de_envio"],
  ),
  caso(
    "Funcionário da Recepção Responsável",
    "funcionario.recepcao",
    atorDe("funcionario", "recepcao"),
    true,
    ["ver", "definir_destino_de_envio"],
  ),
  caso(
    "Funcionário da Recepção não Responsável",
    "funcionario2.recepcao",
    atorDe("funcionario", "recepcao"),
    false,
    ["ver"],
  ),
  caso(
    "Funcionário do SN Responsável pelo Setor anterior",
    "teste-acesso-transferido.sn",
    atorDe("funcionario", "simples_nacional"),
    true,
    ["ver", "editar_cadastro_operacional", "ver_documentos_contratuais"],
    "contabil",
  ),
  caso(
    "Funcionário do RH Responsável pelo Setor anterior",
    "teste-acesso-transferido.rh",
    atorDe("funcionario", "rh"),
    true,
    ["ver", "ver_documentos_contratuais"],
    "tributario",
  ),
  caso(
    "Líder do ADM",
    "teste-acesso-lider.adm",
    atorDe("lider_setor", "administrativo"),
    false,
    DO_ADM,
  ),
  caso(
    "Funcionário do ADM",
    "funcionario.adm",
    atorDe("funcionario", "administrativo"),
    false,
    DO_ADM,
  ),
  caso(
    "Líder do Societário",
    "teste-acesso-lider.societario",
    atorDe("lider_setor", "societario"),
    false,
    ["ver", "definir_destino_de_envio", "ver_documentos_contratuais"],
  ),
  caso(
    "Funcionário do Societário",
    "teste-acesso-func.societario",
    atorDe("funcionario", "societario"),
    false,
    ["ver", "ver_documentos_contratuais"],
  ),
];

export function casoDeAcesso(nome: string): CasoDeAcesso {
  const encontrado = CASOS_DE_ACESSO.find((item) => item.nome === nome);
  if (!encontrado) throw new Error(`Caso de acesso desconhecido: ${nome}`);
  return encontrado;
}
