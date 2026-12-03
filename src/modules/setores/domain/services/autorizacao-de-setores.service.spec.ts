import { podeGerirSetores } from "./autorizacao-de-setores.service";

describe("podeGerirSetores", () => {
  it.each([
    ["Líder do ADM", "lider_setor", "administrativo", true],
    ["Funcionário do ADM", "funcionario", "administrativo", true],
    ["Admin", "admin", "administrativo", false],
    ["Líder de outro Setor", "lider_setor", "rh", false],
    ["Funcionário de outro Setor", "funcionario", "simples_nacional", false],
  ])("%s", (_quem, papel, setor, esperado) => {
    expect(podeGerirSetores({ papel, setor })).toBe(esperado);
  });
});
