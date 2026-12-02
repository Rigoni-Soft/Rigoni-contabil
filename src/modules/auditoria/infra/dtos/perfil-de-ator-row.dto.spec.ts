import { perfilDeAtorRowSchema } from "./perfil-de-ator-row.dto";

const linha = { id: "a1", nome: "Ana", setor: "contabil", papel: "admin" };

describe("perfilDeAtorRowSchema", () => {
  it("aceita a linha no formato do banco e recusa nome nulo", () => {
    expect(perfilDeAtorRowSchema.safeParse(linha).success).toBe(true);
    expect(perfilDeAtorRowSchema.safeParse({ ...linha, nome: null }).success).toBe(false);
  });
});
