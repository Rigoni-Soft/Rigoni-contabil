import { nomeDePerfilRowSchema } from "./perfil-row.dto";

describe("nomeDePerfilRowSchema", () => {
  it("aceita id e nome e recusa nome nulo, que viraria o texto 'null'", () => {
    expect(nomeDePerfilRowSchema.safeParse({ id: "a1", nome: "Ana" }).success).toBe(true);
    expect(nomeDePerfilRowSchema.safeParse({ id: "a1", nome: null }).success).toBe(false);
  });
});
