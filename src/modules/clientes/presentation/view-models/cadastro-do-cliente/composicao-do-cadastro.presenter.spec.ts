import { composicaoDoCadastro } from "./composicao-do-cadastro.presenter";

describe("composicaoDoCadastro", () => {
  it.each([
    ["admin", "administrativo", "operacional", true, true, false],
    ["lider_setor", "administrativo", "adm", true, true, false],
    ["funcionario", "administrativo", "adm", true, true, false],
    ["lider_setor", "simples_nacional", "operacional", false, false, false],
    ["funcionario", "simples_nacional", "operacional", false, false, false],
    ["lider_setor", "rh", "rh", false, false, false],
    ["funcionario", "rh", "rh", false, false, false],
    ["funcionario", "recepcao", "operacional", false, false, true],
    ["lider_setor", "societario", "operacional", false, false, true],
  ])(
    "%s de %s: tela %s, dados %s, anexar %s, só leitura %s",
    (papel, setor, tela, podeEditarDados, anexarAlteracao, readOnly) => {
      expect(composicaoDoCadastro({ papel, setor })).toEqual({
        tela,
        podeEditarDados,
        anexarAlteracao,
        readOnly,
      });
    },
  );
});
