import {
  camposProibidos,
  passosDoProspect,
  sanear,
  situacaoDoProspect,
} from "./acesso-do-prospect.service";

const AGORA = new Date("2026-12-15T12:00:00Z");
const ATIVO = { expiraEm: "2026-12-20T12:00:00Z", revogadoEm: null };

describe("situacaoDoProspect", () => {
  it("sem link, indisponível", () => {
    expect(situacaoDoProspect(null, AGORA)).toBe("indisponivel");
  });

  it("link ativo com a Ficha em rascunho, aberta", () => {
    expect(situacaoDoProspect({ ...ATIVO, estadoDaFicha: "rascunho" }, AGORA)).toBe("aberta");
  });

  it.each(["aguardando_confirmacao", "em_complemento_do_adm", "confirmada"])(
    "link ativo com a Ficha %s, recebida",
    (estadoDaFicha) => {
      expect(situacaoDoProspect({ ...ATIVO, estadoDaFicha }, AGORA)).toBe("recebida");
    },
  );

  it("Ficha cancelada é indisponível mesmo com o link ativo", () => {
    expect(situacaoDoProspect({ ...ATIVO, estadoDaFicha: "cancelada" }, AGORA)).toBe(
      "indisponivel",
    );
  });

  it("link expirado ou revogado é indisponível", () => {
    const expirado = { expiraEm: "2026-12-10T12:00:00Z", revogadoEm: null };
    const revogado = { ...ATIVO, revogadoEm: "2026-12-14T12:00:00Z" };

    expect(situacaoDoProspect({ ...expirado, estadoDaFicha: "rascunho" }, AGORA)).toBe(
      "indisponivel",
    );
    expect(situacaoDoProspect({ ...revogado, estadoDaFicha: "rascunho" }, AGORA)).toBe(
      "indisponivel",
    );
  });
});

describe("camposProibidos", () => {
  it("aceita só os campos do passo", () => {
    expect(camposProibidos("abertura", "empresa", { razaoSocial: ["A"], porte: "me" })).toEqual([]);
  });

  it("barra o que o prospect não pode escrever, como o CNPJ e o regime", () => {
    expect(
      camposProibidos("abertura", "empresa", { razaoSocial: ["A"], cnpj: "1", regime: "x" }),
    ).toEqual(["cnpj", "regime"]);
  });

  it("escritorioAntigo só vale na transferência", () => {
    expect(camposProibidos("transferencia", "empresa", { escritorioAntigo: "X" })).toEqual([]);
    expect(camposProibidos("abertura", "empresa", { escritorioAntigo: "X" })).toEqual([
      "escritorioAntigo",
    ]);
  });

  it.each(["atividade", "documentos", "inexistente"])(
    "o passo %s não é do prospect: o próprio passo é proibido",
    (passo) => {
      expect(camposProibidos("abertura", passo, { qualquer: 1 })).toEqual([passo]);
    },
  );

  it("endereço e listas têm só os seus campos", () => {
    expect(camposProibidos("abertura", "endereco", { cep: "1", extra: 2 })).toEqual(["extra"]);
    expect(camposProibidos("abertura", "socios", { socios: [] })).toEqual([]);
    expect(camposProibidos("abertura", "contatos", { contatos: [], outro: 1 })).toEqual(["outro"]);
  });
});

describe("sanear", () => {
  it("tira caracteres de controle e apara o texto, mantendo quebra de linha e tabulação", () => {
    expect(sanear("  a\u0000b\u0007c\u007F \n")).toBe("abc");
    expect(sanear("linha1\nlinha2\tx")).toBe("linha1\nlinha2\tx");
  });

  it("desce em listas e objetos aninhados", () => {
    expect(sanear({ socios: [{ nome: " Ana\u0001 ", cotas: 10 }], ok: true, vazio: null })).toEqual(
      { socios: [{ nome: "Ana", cotas: 10 }], ok: true, vazio: null },
    );
  });

  it("deixa números, booleanos e nulos como estão", () => {
    expect(sanear(3)).toBe(3);
    expect(sanear(false)).toBe(false);
    expect(sanear(null)).toBeNull();
    expect(sanear(undefined)).toBeUndefined();
  });
});

describe("passosDoProspect", () => {
  const ATIVIDADE = {
    cnae: "6201501",
    descricao: "Software",
    regimePossivel: "simples_nacional",
    anexos: ["V"],
    elegivelFatorR: true,
    principal: true,
  };

  it("entrega só os campos permitidos e some o que é do escritório", () => {
    const passos = {
      empresa: { razaoSocial: ["A"], cnpj: "123", regime: "mei", escritorioAntigo: "X" },
      endereco: { cep: "85900000", interno: 1 },
      atividade: { atividades: [ATIVIDADE] },
    };

    expect(passosDoProspect("abertura", passos)).toEqual({
      empresa: { razaoSocial: ["A"] },
      endereco: { cep: "85900000" },
      contatos: {},
      socios: {},
      atividade: { atividades: [{ cnae: "6201501", descricao: "Software", principal: true }] },
    });
  });

  it("na transferência devolve também o escritório antigo", () => {
    const resposta = passosDoProspect("transferencia", { empresa: { escritorioAntigo: "X" } });

    expect(resposta.empresa).toEqual({ escritorioAntigo: "X" });
  });

  it("sem passos, devolve os passos do prospect vazios e a atividade sem itens", () => {
    expect(passosDoProspect("abertura", {})).toEqual({
      empresa: {},
      endereco: {},
      contatos: {},
      socios: {},
      atividade: { atividades: [] },
    });
  });
});
