import { normalizarEmailDoContato, podeCadastrarContatoUra } from "./contato-ura.service";

const DONO = { id: "func-1", papel: "funcionario" as const, setor: "recepcao" as const };
const ATENDIMENTO = { setor: "recepcao" as const, funcionarioId: "func-1" };

describe("podeCadastrarContatoUra", () => {
  it("libera o Funcionário da Recepção dono do Atendimento da Recepção", () => {
    expect(podeCadastrarContatoUra(DONO, ATENDIMENTO, "recepcao")).toBe(true);
  });

  it("libera o Líder da Recepção quando é o dono", () => {
    expect(
      podeCadastrarContatoUra({ ...DONO, papel: "lider_setor" }, ATENDIMENTO, "recepcao"),
    ).toBe(true);
  });

  it("recusa quem não é o dono, mesmo da Recepção", () => {
    expect(podeCadastrarContatoUra({ ...DONO, id: "func-2" }, ATENDIMENTO, "recepcao")).toBe(false);
  });

  it("recusa o Atendimento sem dono (na espera)", () => {
    expect(podeCadastrarContatoUra(DONO, { ...ATENDIMENTO, funcionarioId: null }, "recepcao")).toBe(
      false,
    );
  });

  it("recusa quem é de outro Setor, ainda que dono do Atendimento", () => {
    const rh = { id: "func-1", papel: "funcionario" as const, setor: "rh" as const };
    expect(podeCadastrarContatoUra(rh, { setor: "rh", funcionarioId: "func-1" }, "recepcao")).toBe(
      false,
    );
  });

  it("a recepção é a designada: vale outro slug e recusa o antigo", () => {
    const portaria = { id: "func-1", papel: "funcionario" as const, setor: "portaria" };
    const atendimento = { setor: "portaria", funcionarioId: "func-1" };

    expect(podeCadastrarContatoUra(portaria, atendimento, "portaria")).toBe(true);
    expect(podeCadastrarContatoUra(DONO, ATENDIMENTO, "portaria")).toBe(false);
  });

  it("recusa tudo enquanto não houver recepção designada", () => {
    expect(podeCadastrarContatoUra(DONO, ATENDIMENTO, null)).toBe(false);
  });

  it("recusa o Atendimento que já saiu da Recepção", () => {
    expect(podeCadastrarContatoUra(DONO, { ...ATENDIMENTO, setor: "contabil" }, "recepcao")).toBe(
      false,
    );
  });
});

describe("normalizarEmailDoContato", () => {
  it.each([[null], [""], ["   "]])("em branco (%p) vale sem e-mail: null", (entrada) => {
    expect(normalizarEmailDoContato(entrada)).toBeNull();
  });

  it("apara e põe em minúsculas, como o banco grava", () => {
    expect(normalizarEmailDoContato("  Maria@Padaria-Ura.TESTE ")).toBe("maria@padaria-ura.teste");
  });

  it.each([["abc"], ["maria@"], ["@padaria.teste"], ["maria@padaria"], ["ma ria@padaria.teste"]])(
    "e-mail digitado sem formato (%p) devolve undefined",
    (entrada) => {
      expect(normalizarEmailDoContato(entrada)).toBeUndefined();
    },
  );
});
