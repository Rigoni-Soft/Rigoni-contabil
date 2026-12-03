import type { AcaoSobrePessoa } from "../src/modules/usuarios/domain/services/matriz-de-pessoas.service";

export type QuemAge =
  "admin" | "liderDoAdm" | "funcionarioDoAdm" | "liderDeOutro" | "funcionarioDeOutro";

export const PERFIL_DE_QUEM_AGE: Record<QuemAge, { papel: string; setor: string }> = {
  admin: { papel: "admin", setor: "administrativo" },
  liderDoAdm: { papel: "lider_setor", setor: "administrativo" },
  funcionarioDoAdm: { papel: "funcionario", setor: "administrativo" },
  liderDeOutro: { papel: "lider_setor", setor: "societario" },
  funcionarioDeOutro: { papel: "funcionario", setor: "societario" },
};

export type CasoDaMatriz = {
  quem: QuemAge;
  acao: AcaoSobrePessoa;
  alvo: { papel: string; setor: string; proprio?: boolean; ultimoDoAdm?: boolean };
  pode: boolean;
};

const FUNC_SOCIETARIO = { papel: "funcionario", setor: "societario" };
const LIDER_SOCIETARIO = { papel: "lider_setor", setor: "societario" };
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
    ["cadastrar", LIDER_SOCIETARIO, true],
    ["cadastrar", LIDER_ADM, true],
    ["cadastrar", FUNC_SOCIETARIO, false],
    ["cadastrar", FUNC_ADM, quem === "liderDoAdm"],
    ["promover", FUNC_SOCIETARIO, true],
    ["rebaixar", LIDER_SOCIETARIO, true],
    ["desativar", FUNC_SOCIETARIO, true],
    ["desativar", LIDER_SOCIETARIO, true],
    ["reativar", FUNC_SOCIETARIO, true],
    ["mover", FUNC_SOCIETARIO, true],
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
    ["cadastrar", LIDER_SOCIETARIO, false],
    ["cadastrar", FUNC_SOCIETARIO, false],
    ["promover", FUNC_SOCIETARIO, false],
    ["rebaixar", LIDER_SOCIETARIO, false],
    ["desativar", FUNC_SOCIETARIO, false],
    ["reativar", FUNC_SOCIETARIO, false],
    ["desativar", ADMIN, false],
    ["desativar", { ...FUNC_ADM, ultimoDoAdm: true }, false],
  ]),
  ...casos("liderDeOutro", [
    ["cadastrar", FUNC_SOCIETARIO, true],
    ["cadastrar", { papel: "funcionario", setor: "contabil" }, false],
    ["cadastrar", LIDER_SOCIETARIO, false],
    ["promover", FUNC_SOCIETARIO, false],
    ["rebaixar", LIDER_SOCIETARIO, false],
    ["desativar", FUNC_SOCIETARIO, false],
    ["reativar", FUNC_SOCIETARIO, false],
    ["mover", FUNC_SOCIETARIO, false],
  ]),
  ...casos("funcionarioDeOutro", [
    ["cadastrar", FUNC_SOCIETARIO, false],
    ["promover", FUNC_SOCIETARIO, false],
    ["desativar", FUNC_SOCIETARIO, false],
    ["reativar", FUNC_SOCIETARIO, false],
    ["mover", FUNC_SOCIETARIO, false],
  ]),
];
