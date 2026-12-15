import {
  abrirLinkSchema,
  anexarPeloLinkSchema,
  buscarAtividadePeloLinkSchema,
  preencherPeloLinkSchema,
} from "./prospect.schema";

const token = "a".repeat(43);

describe("preencherPeloLinkSchema", () => {
  it("aceita o aceite, a identificação e o envio", () => {
    expect(
      preencherPeloLinkSchema.safeParse({ token, acao: "aceitar", declaraAutorizacao: true })
        .success,
    ).toBe(true);
    expect(
      preencherPeloLinkSchema.safeParse({
        token,
        acao: "identificar",
        nome: "Ana",
        contato: "ana@x.com",
      }).success,
    ).toBe(true);
    expect(preencherPeloLinkSchema.safeParse({ token, acao: "enviar" }).success).toBe(true);
  });

  it.each(["curto", `${"a".repeat(42)}!`, "a".repeat(44)])("recusa o token %s", (invalido) => {
    expect(preencherPeloLinkSchema.safeParse({ token: invalido, acao: "enviar" }).success).toBe(
      false,
    );
  });

  it("aceita os passos do prospect com os campos permitidos", () => {
    const passos = [
      ["empresa", { razaoSocial: ["A", "B"], data: "2026-12-01", porte: "me" }],
      ["empresa", { data: "" }],
      ["endereco", { cep: "85900000", uf: "PR" }],
      ["contatos", { contatos: [{ nome: "Ana", telefone: "45998324311" }] }],
      ["socios", { socios: [{ tipo: "pj", nome: "Cia", participacao: null }] }],
    ] as const;
    for (const [passo, dados] of passos) {
      const lido = preencherPeloLinkSchema.safeParse({ token, acao: "salvar_passo", passo, dados });
      expect(lido.success).toBe(true);
    }
  });

  it.each([
    ["empresa", { cnpj: "11444777000161" }],
    ["empresa", { regime: "mei" }],
    ["empresa", { data: "01/12/2026" }],
    ["empresa", { razaoSocial: ["a", "b", "c", "d"] }],
    ["empresa", { nomeFantasia: "x".repeat(201) }],
    ["endereco", { uf: "PRR" }],
    ["contatos", { contatos: Array.from({ length: 21 }, () => ({})) }],
    ["contatos", { contatos: [{ cargo: "dono" }] }],
    ["socios", { socios: Array.from({ length: 31 }, () => ({})) }],
    ["socios", { socios: [{ tipo: "outro" }] }],
    ["socios", { socios: [{ participacao: 101 }] }],
  ] as const)("recusa o passo %s com %o", (passo, dados) => {
    expect(
      preencherPeloLinkSchema.safeParse({ token, acao: "salvar_passo", passo, dados }).success,
    ).toBe(false);
  });

  it("recusa passo que não é do prospect, como a atividade e os documentos", () => {
    for (const passo of ["atividade", "documentos"]) {
      expect(
        preencherPeloLinkSchema.safeParse({ token, acao: "salvar_passo", passo, dados: {} })
          .success,
      ).toBe(false);
    }
  });

  it("recusa campo sobrando na própria ação", () => {
    expect(preencherPeloLinkSchema.safeParse({ token, acao: "enviar", extra: 1 }).success).toBe(
      false,
    );
  });

  it("atividade exige o CNAE de 7 dígitos", () => {
    expect(
      preencherPeloLinkSchema.safeParse({
        token,
        acao: "atribuir_atividade",
        cnae: "6201501",
        principal: true,
      }).success,
    ).toBe(true);
    expect(
      preencherPeloLinkSchema.safeParse({ token, acao: "remover_atividade", cnae: "62015" })
        .success,
    ).toBe(false);
  });
});

describe("abrirLinkSchema e buscarAtividadePeloLinkSchema", () => {
  it("exigem o token no formato e limitam o termo da busca a 100 caracteres", () => {
    expect(abrirLinkSchema.safeParse({ token }).success).toBe(true);
    expect(abrirLinkSchema.safeParse({ token: "x" }).success).toBe(false);
    expect(buscarAtividadePeloLinkSchema.safeParse({ token, termo: "padaria" }).success).toBe(true);
    expect(buscarAtividadePeloLinkSchema.safeParse({ token, termo: "x".repeat(101) }).success).toBe(
      false,
    );
  });
});

describe("anexarPeloLinkSchema", () => {
  const arquivo = new File(["x"], "a.pdf", { type: "application/pdf" });

  it("aceita categoria e arquivo, com sócio e rótulo opcionais", () => {
    expect(anexarPeloLinkSchema.safeParse({ token, categoria: "rg_e_cpf", arquivo }).success).toBe(
      true,
    );
  });

  it("recusa categoria vazia, rótulo longo e arquivo que não é File", () => {
    expect(anexarPeloLinkSchema.safeParse({ token, categoria: "", arquivo }).success).toBe(false);
    expect(
      anexarPeloLinkSchema.safeParse({
        token,
        categoria: "outros",
        rotulo: "x".repeat(81),
        arquivo,
      }).success,
    ).toBe(false);
    expect(
      anexarPeloLinkSchema.safeParse({ token, categoria: "outros", arquivo: "texto" }).success,
    ).toBe(false);
  });
});
