import { ConsultorDeCepHttpGateway } from "@/modules/fichas/infra/gateways/consultor-de-cep-http.gateway";
import { NotFoundError } from "@/shared/errors/not-found.error";
import { ServicoExternoError } from "@/shared/errors/servico-externo.error";

const PRINCIPAL = "https://principal.test/cep";
const RESERVA = "https://reserva.test/ws";

const json = (corpo: unknown, status = 200) => ({
  ok: status < 300,
  status,
  json: async () => corpo,
});

const DA_PRINCIPAL = {
  cep: "01310100",
  street: "Avenida Paulista",
  neighborhood: "Bela Vista",
  city: "São Paulo",
  state: "SP",
};
const DA_RESERVA = {
  cep: "01310-100",
  logradouro: "Avenida Paulista",
  bairro: "Bela Vista",
  localidade: "São Paulo",
  uf: "SP",
};
const ENDERECO = {
  cep: "01310100",
  logradouro: "Avenida Paulista",
  bairro: "Bela Vista",
  cidade: "São Paulo",
  uf: "SP",
};

function gateway(
  resposta: (url: string) => ReturnType<typeof json> | Promise<ReturnType<typeof json>>,
) {
  const chamadas: string[] = [];
  const http = (async (url: string) => {
    chamadas.push(url);
    return resposta(url);
  }) as unknown as typeof fetch;
  return { chamadas, consultor: new ConsultorDeCepHttpGateway(PRINCIPAL, RESERVA, http) };
}

describe("ConsultorDeCepHttpGateway", () => {
  it("devolve logradouro, bairro, cidade e UF da fonte principal", async () => {
    const { chamadas, consultor } = gateway(() => json(DA_PRINCIPAL));

    const resultado = await consultor.consultar("01310100");

    expect(resultado.ok && resultado.value).toEqual(ENDERECO);
    expect(chamadas).toEqual([`${PRINCIPAL}/01310100`]);
  });

  it("CEP genérico sem rua nem bairro volta com texto vazio", async () => {
    const { consultor } = gateway(() =>
      json({ ...DA_PRINCIPAL, street: null, neighborhood: null }),
    );

    const resultado = await consultor.consultar("01310100");

    expect(resultado.ok && resultado.value).toMatchObject({ logradouro: "", bairro: "" });
  });

  it("CEP inexistente na principal não consulta a reserva", async () => {
    const { chamadas, consultor } = gateway(() => json({}, 404));

    const resultado = await consultor.consultar("99999999");

    expect(!resultado.ok && resultado.error).toBeInstanceOf(NotFoundError);
    expect(chamadas).toHaveLength(1);
  });

  it("com a principal fora do ar, usa a reserva", async () => {
    const { chamadas, consultor } = gateway((url) =>
      url.startsWith(PRINCIPAL) ? json({}, 503) : json(DA_RESERVA),
    );

    const resultado = await consultor.consultar("01310100");

    expect(resultado.ok && resultado.value).toEqual(ENDERECO);
    expect(chamadas).toEqual([`${PRINCIPAL}/01310100`, `${RESERVA}/01310100/json/`]);
  });

  it("a reserva que não acha o CEP diz que não existe", async () => {
    const { consultor } = gateway((url) =>
      url.startsWith(PRINCIPAL) ? json({}, 500) : json({ erro: true }),
    );

    const resultado = await consultor.consultar("99999999");

    expect(!resultado.ok && resultado.error).toBeInstanceOf(NotFoundError);
  });

  it.each([
    ["resposta fora do contrato", () => json({ inesperado: 1 })],
    ["erro do servidor", () => json({}, 500)],
    [
      "rede caída",
      () => {
        throw new TypeError("fetch failed");
      },
    ],
  ])(
    "as duas fontes com %s devolvem erro tratado para preencher à mão",
    async (_caso, resposta) => {
      const { consultor } = gateway(resposta);

      const resultado = await consultor.consultar("01310100");

      expect(!resultado.ok && resultado.error).toBeInstanceOf(ServicoExternoError);
      expect(!resultado.ok && resultado.error.message).toContain("à mão");
    },
  );
});
