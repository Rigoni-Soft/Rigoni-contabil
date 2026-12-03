import {
  CASOS_DA_MATRIZ,
  PERFIL_DE_QUEM_AGE,
} from "../../../../../test-support/casos-da-matriz-de-pessoas";
import { acoesPermitidas, ehUltimoDoAdm, motivoDaRecusa } from "./matriz-de-pessoas.service";

describe("matriz de autorização de pessoas", () => {
  it.each(CASOS_DA_MATRIZ)(
    "$quem $acao $alvo.papel de $alvo.setor (próprio=$alvo.proprio) → $pode",
    ({ quem, acao, alvo, pode }) => {
      const ator = { id: "quem-age", ...PERFIL_DE_QUEM_AGE[quem] };

      const motivo = motivoDaRecusa(ator, acao, {
        ...alvo,
        id: alvo.proprio ? ator.id : "outra-pessoa",
      });

      expect(motivo === null).toBe(pode);
    },
  );

  it("diz com clareza por que o Funcionário comum não gere pessoas", () => {
    const ator = { id: "a", papel: "funcionario", setor: "rh" };

    expect(motivoDaRecusa(ator, "desativar", { id: "b", papel: "funcionario", setor: "rh" })).toBe(
      "Só o setor Administrativo faz essa ação com pessoas.",
    );
  });

  describe("ações permitidas sobre uma pessoa", () => {
    const adm = { id: "adm", papel: "funcionario", setor: "administrativo" };
    const pessoa = {
      id: "p",
      papel: "funcionario",
      setor: "rh",
      desativado: false,
      desativacaoPendente: false,
    };

    it.each([
      ["Funcionário ativo", pessoa, ["promover", "desativar", "mover"]],
      ["Líder ativo", { ...pessoa, papel: "lider_setor" }, ["rebaixar", "desativar"]],
      ["desativado", { ...pessoa, desativado: true }, ["reativar"]],
      [
        "desativação por concluir",
        { ...pessoa, desativado: true, desativacaoPendente: true },
        ["desativar", "reativar"],
      ],
      ["Admin", { ...pessoa, papel: "admin", setor: "administrativo" }, []],
    ])("sobre %s", (_caso, alvo, esperado) => {
      expect(acoesPermitidas(adm, alvo)).toEqual(esperado);
    });

    it("não oferece nada ao Líder de outro Setor", () => {
      expect(acoesPermitidas({ id: "l", papel: "lider_setor", setor: "rh" }, pessoa)).toEqual([]);
    });
  });
});

describe("ehUltimoDoAdm", () => {
  const doAdm = (id: string, senhaProvisoria: boolean) => ({
    id,
    papel: "funcionario",
    setor: "administrativo",
    senhaProvisoria,
  });

  it("quem ainda não trocou a Senha provisória não vale como substituto", () => {
    expect(ehUltimoDoAdm("a", [doAdm("a", false), doAdm("b", true)])).toBe(true);
    expect(ehUltimoDoAdm("a", [doAdm("a", false), doAdm("b", false)])).toBe(false);
  });
});
