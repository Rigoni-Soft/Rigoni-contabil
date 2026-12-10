import { ConsultorDeCnpjHttpGateway } from "@/modules/fichas/infra/gateways/consultor-de-cnpj-http.gateway";
import { NotFoundError } from "@/shared/errors/not-found.error";
import { ServicoExternoError } from "@/shared/errors/servico-externo.error";

const PRINCIPAL = "https://principal.test/cnpj";
const RESERVA = "https://reserva.test/cnpj";
const CNPJ = "11222333000181";
const AGORA = new Date("2026-12-10T15:00:00.000Z");

const json = (corpo: unknown, status = 200) => ({
  ok: status < 300,
  status,
  text: async () => JSON.stringify(corpo),
});

const DA_PRINCIPAL = {
  cnpj: CNPJ,
  razao_social: "PADARIA PAO QUENTE LTDA",
  nome_fantasia: "Pão Quente",
  descricao_porte: "MICRO EMPRESA",
  descricao_situacao_cadastral: "ATIVA",
  data_inicio_atividade: "2020-03-01",
  ddd_telefone_1: "1133334444",
  email: "CONTATO@PAOQUENTE.COM.BR",
  cep: "01310100",
  logradouro: "AVENIDA PAULISTA",
  numero: "1000",
  complemento: "SALA 2",
  bairro: "BELA VISTA",
  municipio: "SAO PAULO",
  uf: "SP",
  cnae_fiscal: 4721102,
  cnae_fiscal_descricao: "Padaria e confeitaria",
  cnaes_secundarios: [
    { codigo: 4712100, descricao: "Minimercado" },
    { codigo: 0, descricao: "" },
  ],
  qsa: [
    {
      nome_socio: "MARIA DA SILVA",
      cnpj_cpf_do_socio: "***123456**",
      qualificacao_socio: "Sócio-Administrador",
    },
  ],
};

const DA_RESERVA = {
  razao_social: "PADARIA PAO QUENTE LTDA",
  porte: { descricao: "Microempresa" },
  socios: [{ nome: "MARIA DA SILVA", cpf_cnpj_socio: "***123456**" }],
  estabelecimento: {
    cnpj: CNPJ,
    nome_fantasia: "Pão Quente",
    situacao_cadastral: "Ativa",
    data_inicio_atividade: "2020-03-01",
    ddd1: "11",
    telefone1: "33334444",
    email: "contato@paoquente.com.br",
    cep: "01310100",
    tipo_logradouro: "AVENIDA",
    logradouro: "PAULISTA",
    numero: "1000",
    complemento: "SALA 2",
    bairro: "BELA VISTA",
    cidade: { nome: "São Paulo" },
    estado: { sigla: "SP" },
    atividade_principal: { subclasse: "4721-1/02", descricao: "Padaria e confeitaria" },
    atividades_secundarias: [{ subclasse: "4712-1/00", descricao: "Minimercado" }],
    inscricoes_estaduais: [
      { inscricao_estadual: "111222333444", ativo: false, estado: { sigla: "SP" } },
      { inscricao_estadual: "999888777666", ativo: true, estado: { sigla: "SP" } },
    ],
  },
};

type Chamada = string;

function gateway(resposta: (url: string) => ReturnType<typeof json>) {
  const chamadas: Chamada[] = [];
  const http = (async (url: string) => {
    chamadas.push(url);
    return resposta(url);
  }) as unknown as typeof fetch;
  return {
    chamadas,
    consultor: new ConsultorDeCnpjHttpGateway(PRINCIPAL, RESERVA, http, () => AGORA),
  };
}

const daPrincipal = (url: string) => url.startsWith(PRINCIPAL);

describe("ConsultorDeCnpjHttpGateway", () => {
  it("devolve a sugestão da fonte principal e completa a inscrição estadual pela reserva", async () => {
    const { chamadas, consultor } = gateway((url) =>
      daPrincipal(url) ? json(DA_PRINCIPAL) : json(DA_RESERVA),
    );

    const resultado = await consultor.consultar(CNPJ);

    expect(resultado.ok && resultado.value).toEqual({
      cnpj: CNPJ,
      razaoSocial: "PADARIA PAO QUENTE LTDA",
      nomeFantasia: "Pão Quente",
      porte: "MICRO EMPRESA",
      situacaoCadastral: "ATIVA",
      dataDeAbertura: "2020-03-01",
      telefone: "1133334444",
      email: "contato@paoquente.com.br",
      endereco: {
        cep: "01310100",
        logradouro: "AVENIDA PAULISTA",
        numero: "1000",
        complemento: "SALA 2",
        bairro: "BELA VISTA",
        cidade: "SAO PAULO",
        uf: "SP",
      },
      atividadePrincipal: { cnae: "4721102", descricao: "Padaria e confeitaria" },
      atividadesSecundarias: [{ cnae: "4712100", descricao: "Minimercado" }],
      nomesDosSocios: ["MARIA DA SILVA"],
      inscricaoEstadual: "999888777666",
      consultadoEm: "2026-12-10T15:00:00.000Z",
    });
    expect(chamadas).toEqual([`${PRINCIPAL}/${CNPJ}`, `${RESERVA}/${CNPJ}`]);
  });

  it("sem a reserva, a sugestão da principal vale e a inscrição estadual fica vazia", async () => {
    const { consultor } = gateway((url) => (daPrincipal(url) ? json(DA_PRINCIPAL) : json({}, 429)));

    const resultado = await consultor.consultar(CNPJ);

    expect(resultado.ok && resultado.value.razaoSocial).toBe("PADARIA PAO QUENTE LTDA");
    expect(resultado.ok && resultado.value.inscricaoEstadual).toBeNull();
  });

  it("usa a reserva quando a principal falha e normaliza o que ela devolve", async () => {
    const { consultor } = gateway((url) => (daPrincipal(url) ? json({}, 503) : json(DA_RESERVA)));

    const resultado = await consultor.consultar(CNPJ);

    expect(resultado.ok && resultado.value).toMatchObject({
      cnpj: CNPJ,
      telefone: "1133334444",
      endereco: { logradouro: "AVENIDA PAULISTA", cidade: "São Paulo", uf: "SP" },
      atividadePrincipal: { cnae: "4721102", descricao: "Padaria e confeitaria" },
      atividadesSecundarias: [{ cnae: "4712100", descricao: "Minimercado" }],
      inscricaoEstadual: "999888777666",
      consultadoEm: "2026-12-10T15:00:00.000Z",
    });
  });

  it("usa a reserva também quando a principal devolve algo ilegível", async () => {
    const { consultor } = gateway((url) =>
      daPrincipal(url) ? json({ inesperado: true }) : json(DA_RESERVA),
    );

    const resultado = await consultor.consultar(CNPJ);

    expect(resultado.ok && resultado.value.razaoSocial).toBe("PADARIA PAO QUENTE LTDA");
  });

  it("usa a reserva quando a principal devolve um corpo grande demais", async () => {
    const { consultor } = gateway((url) =>
      daPrincipal(url) ? json({ lixo: "x".repeat(300 * 1024) }) : json(DA_RESERVA),
    );

    const resultado = await consultor.consultar(CNPJ);

    expect(resultado.ok && resultado.value.razaoSocial).toBe("PADARIA PAO QUENTE LTDA");
  });

  it("CNPJ inexistente na principal é erro tratado, sem tentar a reserva", async () => {
    const { chamadas, consultor } = gateway(() => json({ message: "não encontrado" }, 404));

    const resultado = await consultor.consultar(CNPJ);

    expect(!resultado.ok && resultado.error).toBeInstanceOf(NotFoundError);
    expect(chamadas).toEqual([`${PRINCIPAL}/${CNPJ}`]);
  });

  it("CNPJ inexistente na reserva também é erro tratado", async () => {
    const { consultor } = gateway((url) => (daPrincipal(url) ? json({}, 500) : json({}, 404)));

    const resultado = await consultor.consultar(CNPJ);

    expect(!resultado.ok && resultado.error).toBeInstanceOf(NotFoundError);
  });

  it("as duas fontes fora do ar devolvem erro tratado para preencher à mão", async () => {
    const { consultor } = gateway(() => json({}, 500));

    const resultado = await consultor.consultar(CNPJ);

    expect(!resultado.ok && resultado.error).toBeInstanceOf(ServicoExternoError);
    expect(!resultado.ok && resultado.error.message).toContain("à mão");
  });

  it("falha de rede também vira erro tratado", async () => {
    const http = (async () => {
      throw new Error("rede");
    }) as unknown as typeof fetch;

    const resultado = await new ConsultorDeCnpjHttpGateway(PRINCIPAL, RESERVA, http).consultar(
      CNPJ,
    );

    expect(!resultado.ok && resultado.error).toBeInstanceOf(ServicoExternoError);
  });

  it("nenhum CPF sai da consulta, nem o mascarado", async () => {
    const { consultor } = gateway((url) =>
      daPrincipal(url) ? json(DA_PRINCIPAL) : json(DA_RESERVA),
    );
    const daReserva = await new ConsultorDeCnpjHttpGateway(PRINCIPAL, RESERVA, (async (
      url: string,
    ) =>
      daPrincipal(url) ? json({}, 500) : json(DA_RESERVA)) as unknown as typeof fetch).consultar(
      CNPJ,
    );

    const principal = await consultor.consultar(CNPJ);

    for (const resultado of [principal, daReserva]) {
      expect(resultado.ok).toBe(true);
      const texto = JSON.stringify(resultado.ok ? resultado.value : null);
      expect(texto).not.toContain("123456");
      expect(texto).not.toContain("***");
      expect(texto).not.toMatch(/cpf/i);
    }
  });
});
