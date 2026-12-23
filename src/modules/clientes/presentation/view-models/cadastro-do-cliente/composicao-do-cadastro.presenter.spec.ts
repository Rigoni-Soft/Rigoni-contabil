import { abaDaUrl, composicaoDoCadastro, secoesDaAba } from "./composicao-do-cadastro.presenter";

describe("abas do Admin", () => {
  it("cai em Cadastro operacional quando a aba falta ou é desconhecida", () => {
    expect(abaDaUrl(undefined)).toBe("cadastro");
    expect(abaDaUrl("lixo")).toBe("cadastro");
    expect(abaDaUrl(["rh", "societario"])).toBe("rh");
  });

  it("separa as seções por setor, sem repetir nenhuma", () => {
    const secoes = {
      formulario: "f",
      origem: "o",
      documentos: "d",
      acaoDeAlteracao: "a",
      providencias: "p",
      acompanhamentoRh: "r",
      observacoesRh: "b",
    };

    expect(secoesDaAba("cadastro", secoes)).toEqual({ formulario: "f" });
    expect(secoesDaAba("administrativo", secoes)).toEqual({ origem: "o", documentos: "d" });
    expect(secoesDaAba("societario", secoes)).toEqual({ acaoDeAlteracao: "a", providencias: "p" });
    expect(secoesDaAba("rh", secoes)).toEqual({ acompanhamentoRh: "r", observacoesRh: "b" });
  });
});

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
    ["admin", "societario", "operacional", true, true, false],
    ["lider_setor", "societario", "societario", false, false, true],
    ["funcionario", "societario", "societario", false, false, true],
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
