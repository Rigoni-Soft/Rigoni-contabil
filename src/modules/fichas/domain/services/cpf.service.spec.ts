import { cpfValido } from "./cpf.service";

describe("cpfValido", () => {
  it.each(["52998224725", "11144477735"])("aceita %s", (cpf) => {
    expect(cpfValido(cpf)).toBe(true);
  });

  it.each(["52998224724", "11111111111", "123", "529.982.247-25", ""])("recusa %s", (cpf) => {
    expect(cpfValido(cpf)).toBe(false);
  });
});
