import { CATALOGO_INICIAL_DE_PROVIDENCIAS } from "../../../../../test-support/catalogo-de-providencias-inicial";
import {
  dataBaseDaFicha,
  diasParaVencer,
  modelosDaFicha,
  montarProvidencias,
  pendentesParaConcluir,
  somarDias,
  validarMarca,
  vencida,
  type RegistroDeProvidencia,
} from "./providencias-da-ficha.service";

const chaves = (lista: { chave: string }[]) => lista.map((item) => item.chave);
const passosDe = (regime: string, data = "2026-12-01") => ({ empresa: { regime, data } });

const feito = (chave: string): RegistroDeProvidencia => ({
  chave,
  estado: "feito",
  data: null,
  observacao: null,
  valor: null,
  setorDoAcesso: null,
  responsavel: null,
  marcadoEm: null,
});

describe("catálogo por tipo e Regime", () => {
  it("dá à abertura do Simples as comuns, as do Simples e as postergáveis", () => {
    const modelos = modelosDaFicha(
      CATALOGO_INICIAL_DE_PROVIDENCIAS,
      "abertura",
      "simples_nacional",
    );

    expect(chaves(modelos)).toEqual([
      "procuracao_do_escritorio",
      "contrato_de_prestacao",
      "codigo_no_sistema_contabil",
      "codigo_do_simples",
      "receita_estadual",
      "protocolo_da_abertura",
      "ponto_de_referencia",
      "vinculo_com_a_prefeitura",
      "bombeiros",
      "vigilancia_sanitaria",
      "alvara",
    ]);
  });

  it("dá ao Presumido a procuração da Receita no lugar do código do Simples", () => {
    const modelos = chaves(
      modelosDaFicha(CATALOGO_INICIAL_DE_PROVIDENCIAS, "abertura", "lucro_presumido"),
    );

    expect(modelos).toContain("procuracao_da_receita");
    expect(modelos).not.toContain("codigo_do_simples");
  });

  it.each(["lucro_real", "mei"])("dá ao %s só as comuns obrigatórias", (regime) => {
    const obrigatorias = modelosDaFicha(CATALOGO_INICIAL_DE_PROVIDENCIAS, "abertura", regime)
      .filter((modelo) => modelo.obrigatoria)
      .map((modelo) => modelo.chave);

    expect(obrigatorias).toEqual([
      "procuracao_do_escritorio",
      "contrato_de_prestacao",
      "codigo_no_sistema_contabil",
    ]);
  });

  it("sem Regime escolhido, mostra só o que vale para todos", () => {
    const obrigatorias = modelosDaFicha(CATALOGO_INICIAL_DE_PROVIDENCIAS, "abertura", null)
      .filter((modelo) => modelo.obrigatoria)
      .map((modelo) => modelo.chave);

    expect(obrigatorias).toEqual([
      "procuracao_do_escritorio",
      "contrato_de_prestacao",
      "codigo_no_sistema_contabil",
    ]);
  });

  it("a alteração sem troca de Regime não tem providência e a baixa só tem as postergáveis dela", () => {
    expect(modelosDaFicha(CATALOGO_INICIAL_DE_PROVIDENCIAS, "alteracao", "mei")).toEqual([]);
    expect(modelosDaFicha(CATALOGO_INICIAL_DE_PROVIDENCIAS, "alteracao", "mei", "mei")).toEqual([]);
    expect(
      chaves(modelosDaFicha(CATALOGO_INICIAL_DE_PROVIDENCIAS, "baixa", "simples_nacional")),
    ).toEqual(["baixa_do_alvara", "baixa_na_receita_estadual"]);
  });

  it.each([
    ["lucro_presumido", ["alteracao_contratual", "procuracao_da_receita", "receita_estadual"]],
    ["simples_nacional", ["alteracao_contratual", "codigo_do_simples", "receita_estadual"]],
    ["mei", ["alteracao_contratual"]],
    ["lucro_real", ["alteracao_contratual"]],
  ])("a troca de Regime para %s gera as providências do novo Regime", (novo, esperadas) => {
    const anterior = novo === "mei" ? "simples_nacional" : "mei";

    const modelos = modelosDaFicha(CATALOGO_INICIAL_DE_PROVIDENCIAS, "alteracao", novo, anterior);

    expect(chaves(modelos)).toEqual(esperadas);
    expect(modelos.every((modelo) => modelo.obrigatoria)).toBe(true);
  });

  it("a alteração contratual da troca é documento obrigatório e trava a conclusão", () => {
    const montar = (categorias: string[]) =>
      montarProvidencias(
        CATALOGO_INICIAL_DE_PROVIDENCIAS,
        "alteracao",
        passosDe("lucro_real"),
        [],
        categorias,
        "mei",
      );

    expect(chaves(pendentesParaConcluir(montar([])))).toEqual(["alteracao_contratual"]);
    expect(pendentesParaConcluir(montar(["alteracoes_contratuais"]))).toEqual([]);
  });

  it("a cópia guardada na Ficha (JSON) monta a mesma lista, mesmo que o catálogo mude depois", () => {
    const copia = JSON.parse(JSON.stringify(CATALOGO_INICIAL_DE_PROVIDENCIAS));
    const catalogoDepois = CATALOGO_INICIAL_DE_PROVIDENCIAS.filter((m) => m.chave !== "bombeiros");

    expect(chaves(modelosDaFicha(copia, "abertura", "mei"))).toContain("bombeiros");
    expect(chaves(modelosDaFicha(catalogoDepois, "abertura", "mei"))).not.toContain("bombeiros");
    expect(modelosDaFicha(copia, "abertura", "mei")).toEqual(
      modelosDaFicha(CATALOGO_INICIAL_DE_PROVIDENCIAS, "abertura", "mei"),
    );
  });
});

describe("estado, documento e trava", () => {
  const montar = (registros: RegistroDeProvidencia[] = [], categorias: string[] = []) =>
    montarProvidencias(
      CATALOGO_INICIAL_DE_PROVIDENCIAS,
      "abertura",
      passosDe("simples_nacional"),
      registros,
      categorias,
    );

  it("nasce tudo a fazer, e as obrigatórias travam a conclusão", () => {
    const providencias = montar();

    expect(providencias.every((item) => item.estado === "a_fazer")).toBe(true);
    expect(chaves(pendentesParaConcluir(providencias))).toEqual([
      "procuracao_do_escritorio",
      "contrato_de_prestacao",
      "codigo_no_sistema_contabil",
      "codigo_do_simples",
      "receita_estadual",
    ]);
  });

  it("feito e não se aplica contam como cumpridas; falta assinar não", () => {
    const providencias = montar([
      feito("contrato_de_prestacao"),
      { ...feito("codigo_do_simples"), estado: "nao_se_aplica" },
      { ...feito("receita_estadual"), estado: "falta_assinar" },
    ]);

    expect(chaves(pendentesParaConcluir(providencias))).toEqual([
      "procuracao_do_escritorio",
      "codigo_no_sistema_contabil",
      "receita_estadual",
    ]);
  });

  it("anexar o documento da providência a cumpre, sem marcar nada", () => {
    const providencias = montar([], ["procuracoes", "receita_estadual"]);

    const procuracao = providencias.find((item) => item.chave === "procuracao_do_escritorio");
    expect(procuracao).toMatchObject({ estado: "a_fazer", documentoAnexado: true, cumprida: true });
    expect(chaves(pendentesParaConcluir(providencias))).not.toContain("receita_estadual");
  });

  it("só as obrigatórias travam; as postergáveis seguem para o Cliente", () => {
    const providencias = montar(CATALOGO_INICIAL_DE_PROVIDENCIAS.map((m) => feito(m.chave)));

    expect(pendentesParaConcluir(providencias)).toEqual([]);
    const aFazer = montar();
    expect(chaves(pendentesParaConcluir(aFazer))).not.toContain("bombeiros");
    expect(aFazer.find((item) => item.chave === "bombeiros")).toMatchObject({
      obrigatoria: false,
      cumprida: false,
    });
  });
});

describe("prazo", () => {
  it("soma os dias do modelo à data de abertura da abertura", () => {
    const providencias = montarProvidencias(
      CATALOGO_INICIAL_DE_PROVIDENCIAS,
      "abertura",
      passosDe("lucro_presumido", "2026-12-15"),
      [],
      [],
    );

    expect(providencias.find((item) => item.chave === "procuracao_da_receita")?.prazo).toBe(
      "2027-01-14",
    );
    expect(providencias.find((item) => item.chave === "bombeiros")?.prazo).toBeNull();
  });

  it("na transferência conta da data de responsabilidade", () => {
    const passos = { empresa: { regime: "simples_nacional", dataDeInicio: "2026-11-20" } };

    const providencias = montarProvidencias(
      CATALOGO_INICIAL_DE_PROVIDENCIAS,
      "transferencia",
      passos,
      [],
      [],
    );

    expect(dataBaseDaFicha("transferencia", passos)).toBe("2026-11-20");
    expect(providencias.find((item) => item.chave === "codigo_do_simples")?.prazo).toBe(
      "2026-12-20",
    );
  });

  it("sem data-base não há prazo", () => {
    const providencias = montarProvidencias(
      CATALOGO_INICIAL_DE_PROVIDENCIAS,
      "abertura",
      { empresa: { regime: "simples_nacional" } },
      [],
      [],
    );

    expect(providencias.find((item) => item.chave === "codigo_do_simples")?.prazo).toBeNull();
  });

  it("calcula os dias para vencer e destaca a vencida só enquanto não cumprida", () => {
    const [providencia] = montarProvidencias(
      CATALOGO_INICIAL_DE_PROVIDENCIAS.filter((m) => m.chave === "codigo_do_simples"),
      "abertura",
      passosDe("simples_nacional", "2026-12-01"),
      [],
      [],
    );

    expect(providencia.prazo).toBe("2026-12-31");
    expect(diasParaVencer("2026-12-31", "2026-12-24")).toBe(7);
    expect(vencida(providencia, "2027-01-01")).toBe(true);
    expect(vencida({ ...providencia, cumprida: true }, "2027-01-01")).toBe(false);
    expect(vencida(providencia, "2026-12-31")).toBe(false);
  });

  it("soma dias atravessando o fim do ano", () => {
    expect(somarDias("2026-12-31", 1)).toBe("2027-01-01");
  });
});

describe("validarMarca", () => {
  const modelo = (chave: string) => {
    const achado = CATALOGO_INICIAL_DE_PROVIDENCIAS.find((item) => item.chave === chave);
    if (!achado) throw new Error(chave);
    return achado;
  };
  const marca = {
    estado: "feito",
    data: null,
    observacao: null,
    valor: null,
    setorDoAcesso: null,
    responsavel: null,
  };

  it("aceita estado, data, observação e valor do modelo", () => {
    expect(
      validarMarca(modelo("codigo_no_sistema_contabil"), {
        ...marca,
        valor: "1234",
        data: "2026-12-15",
      }),
    ).toBeNull();
  });

  it.each([
    ["estado desconhecido", "bombeiros", { estado: "quase" }],
    ["data inválida", "bombeiros", { data: "15/12/2026" }],
    ["observação longa demais", "bombeiros", { observacao: "x".repeat(501) }],
    ["valor numa providência sem valor", "bombeiros", { valor: "1" }],
    ["Setor fora do acesso a portal", "bombeiros", { setorDoAcesso: "rh" }],
  ])("recusa %s", (_caso, chave, parcial) => {
    expect(validarMarca(modelo(chave), { ...marca, ...parcial })).not.toBeNull();
  });

  it("aceita o Setor que tem o acesso na providência de acesso a portal", () => {
    expect(
      validarMarca(modelo("vinculo_com_a_prefeitura"), {
        ...marca,
        valor: "PROT-1",
        setorDoAcesso: "simples_nacional",
      }),
    ).toBeNull();
  });
});
