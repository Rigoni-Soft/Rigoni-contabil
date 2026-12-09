import { setoresDoAdm } from "./lista-do-adm.presenter";

const SETOR = { slug: "rh", nome: "RH", ativo: true, recepcao: false };

describe("setoresDoAdm", () => {
  it.each([
    ["Ana Souza", 3, "Líder: Ana Souza · 3 pessoas ativas"],
    ["Ana Souza", 1, "Líder: Ana Souza · 1 pessoa ativa"],
    [null, 0, "Sem Líder · 0 pessoas ativas"],
  ])("escreve o apoio de Líder %s com %s pessoa(s)", (lider, pessoasAtivas, apoio) => {
    expect(setoresDoAdm([{ ...SETOR, lider, pessoasAtivas }])).toEqual([{ ...SETOR, apoio }]);
  });
});
