import type {
  ProvidenciaDaFichaDto,
  ProvidenciaDoClienteDto,
} from "@/modules/fichas/application/dtos/ficha.dto";

import {
  dataCurta,
  gruposDeProvidencias,
  marcaDoFormulario,
  opcoesDeSetor,
  providenciaNaLista,
  rotuloDoValor,
  TITULO_DAS_POSTERGAVEIS,
  TITULO_DAS_QUE_TRAVAM,
  valoresDoFormulario,
} from "./providencias.presenter";

const doSimples: ProvidenciaDaFichaDto = {
  chave: "codigo_do_simples",
  nome: "Código do Simples Nacional",
  obrigatoria: true,
  estado: "a_fazer",
  data: null,
  observacao: null,
  valor: null,
  tipoDeValor: null,
  documento: "codigo_do_simples",
  documentoAnexado: false,
  acessoAPortal: false,
  setorDoAcesso: null,
  responsavel: null,
  prazo: "2026-12-31",
  diasParaVencer: 11,
  vencida: false,
  cumprida: false,
  marcadoEm: null,
};

const prefeitura: ProvidenciaDaFichaDto = {
  ...doSimples,
  chave: "vinculo_com_a_prefeitura",
  nome: "Vínculo com a prefeitura",
  obrigatoria: false,
  estado: "feito",
  data: "2026-12-14",
  valor: "PROT-9",
  tipoDeValor: "protocolo",
  acessoAPortal: true,
  setorDoAcesso: "simples_nacional",
  documentoAnexado: true,
  prazo: null,
  diasParaVencer: null,
  cumprida: true,
};

const doCliente: ProvidenciaDoClienteDto = {
  chave: "bombeiros",
  nome: "Bombeiros",
  estado: "a_fazer",
  data: null,
  observacao: null,
  valor: null,
  tipoDeValor: null,
  documento: null,
  acessoAPortal: false,
  setorDoAcesso: null,
  responsavel: null,
  marcadoEm: null,
};

const SETORES = { simples_nacional: "Simples Nacional" };

describe("providencias.presenter", () => {
  it("ordena os Setores pelo nome para o campo de acesso", () => {
    expect(opcoesDeSetor({ rh: "RH", administrativo: "Administrativo" })).toEqual([
      { valor: "administrativo", rotulo: "Administrativo" },
      { valor: "rh", rotulo: "RH" },
    ]);
  });

  it("formata a data curta e ignora a inválida", () => {
    expect(dataCurta("2026-12-31")).toBe("31/12/2026");
    expect(dataCurta("2026-12-31T10:00:00Z")).toBe("31/12/2026");
    expect(dataCurta(null)).toBeNull();
    expect(dataCurta("x")).toBeNull();
  });

  it("mostra 'vence em N dias' enquanto não venceu", () => {
    expect(providenciaNaLista(doSimples, SETORES).prazo).toEqual({
      texto: "Vence em 11 dias",
      vencida: false,
    });
    expect(providenciaNaLista({ ...doSimples, diasParaVencer: 1 }, SETORES).prazo?.texto).toBe(
      "Vence em 1 dia",
    );
    expect(providenciaNaLista({ ...doSimples, diasParaVencer: 0 }, SETORES).prazo?.texto).toBe(
      "Vence hoje",
    );
  });

  it("destaca a vencida com a data e some com o prazo da cumprida", () => {
    expect(
      providenciaNaLista({ ...doSimples, vencida: true, diasParaVencer: -3 }, SETORES).prazo,
    ).toEqual({ texto: "Venceu em 31/12/2026", vencida: true });
    expect(providenciaNaLista({ ...doSimples, diasParaVencer: null }, SETORES).prazo).toBeNull();
  });

  it("lista data, protocolo, Setor do acesso e documento anexado", () => {
    expect(providenciaNaLista(prefeitura, SETORES)).toMatchObject({
      estadoRotulo: "Feito",
      detalhes: [
        "Data 14/12/2026",
        "Protocolo PROT-9",
        "Acesso com Simples Nacional",
        "Documento anexado",
      ],
    });
  });

  it("separa as que travam das postergáveis e esconde o grupo vazio", () => {
    const grupos = gruposDeProvidencias([doSimples, prefeitura], SETORES);
    expect(grupos.map((grupo) => grupo.titulo)).toEqual([
      TITULO_DAS_QUE_TRAVAM,
      TITULO_DAS_POSTERGAVEIS,
    ]);
    expect(gruposDeProvidencias([doCliente], SETORES).map((grupo) => grupo.titulo)).toEqual([
      TITULO_DAS_POSTERGAVEIS,
    ]);
    expect(gruposDeProvidencias([], SETORES)).toEqual([]);
  });

  it("dá o rótulo do valor que a providência guarda", () => {
    expect(rotuloDoValor(prefeitura)).toBe("Protocolo");
    expect(rotuloDoValor({ ...prefeitura, tipoDeValor: "codigo_no_sistema_contabil" })).toBe(
      "Código no sistema contábil",
    );
    expect(rotuloDoValor(doSimples)).toBeUndefined();
  });

  it("monta os valores do formulário e a marca a enviar", () => {
    const valores = valoresDoFormulario(prefeitura);
    expect(valores).toEqual({
      estado: "feito",
      data: "2026-12-14",
      valor: "PROT-9",
      setorDoAcesso: "simples_nacional",
      observacao: "",
      responsavel: "",
    });

    expect(
      marcaDoFormulario(prefeitura, { ...valores, observacao: "  ok  ", responsavel: "" }, [
        "simples_nacional",
      ]),
    ).toEqual({
      chave: "vinculo_com_a_prefeitura",
      estado: "feito",
      data: "2026-12-14",
      observacao: "ok",
      valor: "PROT-9",
      setorDoAcesso: "simples_nacional",
      responsavel: null,
    });
  });

  it("não manda valor nem Setor para a providência que não os guarda, nem Setor desconhecido", () => {
    const sujo = {
      estado: "feito",
      data: "",
      valor: "x",
      setorDoAcesso: "rh",
      observacao: "",
      responsavel: "",
    };

    expect(marcaDoFormulario(doSimples, sujo, ["rh"])).toMatchObject({
      data: null,
      valor: null,
      setorDoAcesso: null,
      responsavel: null,
    });
    expect(marcaDoFormulario(prefeitura, sujo, ["simples_nacional"]).setorDoAcesso).toBeNull();
  });
});
