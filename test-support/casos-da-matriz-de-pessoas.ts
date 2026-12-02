import type { AcaoSobrePessoa } from "../src/modules/usuarios/domain/services/matriz-de-pessoas.service";

export type QuemAge =
  "admin" | "liderDoAdm" | "funcionarioDoAdm" | "liderDeOutro" | "funcionarioDeOutro";

export const PERFIL_DE_QUEM_AGE: Record<QuemAge, { papel: string; setor: string }> = {
  admin: { papel: "admin", setor: "administrativo" },
  liderDoAdm: { papel: "lider_setor", setor: "administrativo" },
  funcionarioDoAdm: { papel: "funcionario", setor: "administrativo" },
  liderDeOutro: { papel: "lider_setor", setor: "rh" },
  funcionarioDeOutro: { papel: "funcionario", setor: "rh" },
};

export type CasoDaMatriz = {
  quem: QuemAge;
  acao: AcaoSobrePessoa;
  alvo: { papel: string; setor: string; proprio?: boolean; ultimoDoAdm?: boolean };
  pode: boolean;
};

const FUNC_RH = { papel: "funcionario", setor: "rh" };
const LIDER_RH = { papel: "lider_setor", setor: "rh" };
const FUNC_ADM = { papel: "funcionario", setor: "administrativo" };
const LIDER_ADM = { papel: "lider_setor", setor: "administrativo" };
const ADMIN = { papel: "admin", setor: "administrativo" };

function casos(
  quem: QuemAge,
  linhas: [AcaoSobrePessoa, CasoDaMatriz["alvo"], boolean][],
): CasoDaMatriz[] {
  return linhas.map(([acao, alvo, pode]) => ({ quem, acao, alvo, pode }));
}

function doAdm(quem: "liderDoAdm" | "funcionarioDoAdm"): CasoDaMatriz[] {
  const proprio = { ...PERFIL_DE_QUEM_AGE[quem], proprio: true };
  return casos(quem, [
    ["cadastrar", LIDER_RH, true],
    ["cadastrar", LIDER_ADM, true],
    ["cadastrar", FUNC_RH, false],
    ["cadastrar", FUNC_ADM, quem === "liderDoAdm"],
    ["promover", FUNC_RH, true],
    ["rebaixar", LIDER_RH, true],
    ["desativar", FUNC_RH, true],
    ["desativar", LIDER_RH, true],
    ["reativar", FUNC_RH, true],
    ["mover", FUNC_RH, true],
    ["desativar", ADMIN, false],
    ["promover", proprio, false],
    ["rebaixar", proprio, false],
    ["desativar", proprio, false],
  ]);
}

export const CASOS_DA_MATRIZ: CasoDaMatriz[] = [
  ...doAdm("liderDoAdm"),
  ...doAdm("funcionarioDoAdm"),
  ...casos("admin", [
    ["cadastrar", LIDER_ADM, true],
    ["cadastrar", FUNC_ADM, true],
    ["promover", FUNC_ADM, true],
    ["rebaixar", LIDER_ADM, true],
    ["desativar", FUNC_ADM, true],
    ["reativar", FUNC_ADM, true],
    ["mover", FUNC_ADM, false],
    ["cadastrar", LIDER_RH, false],
    ["cadastrar", FUNC_RH, false],
    ["promover", FUNC_RH, false],
    ["rebaixar", LIDER_RH, false],
    ["desativar", FUNC_RH, false],
    ["reativar", FUNC_RH, false],
    ["desativar", ADMIN, false],
    ["desativar", { ...FUNC_ADM, ultimoDoAdm: true }, false],
  ]),
  ...casos("liderDeOutro", [
    ["cadastrar", FUNC_RH, true],
    ["cadastrar", { papel: "funcionario", setor: "contabil" }, false],
    ["cadastrar", LIDER_RH, false],
    ["promover", FUNC_RH, false],
    ["rebaixar", LIDER_RH, false],
    ["desativar", FUNC_RH, false],
    ["reativar", FUNC_RH, false],
    ["mover", FUNC_RH, false],
  ]),
  ...casos("funcionarioDeOutro", [
    ["cadastrar", FUNC_RH, false],
    ["promover", FUNC_RH, false],
    ["desativar", FUNC_RH, false],
    ["reativar", FUNC_RH, false],
    ["mover", FUNC_RH, false],
  ]),
];
