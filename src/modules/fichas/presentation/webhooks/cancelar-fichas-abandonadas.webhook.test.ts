import { GET, POST } from "./cancelar-fichas-abandonadas.webhook";

const executar = jest.fn();
let autorizado = true;

jest.mock("@/main/fichas-publica.factory", () => ({
  makeAutenticacaoJobDasFichas: () => ({ autorizado: () => autorizado }),
  makeCancelarFichasAbandonadas: () => ({ execute: executar }),
}));

const requisicao = () => new Request("http://localhost/api/jobs/fichas");

describe("job das Fichas abandonadas", () => {
  beforeEach(() => {
    executar.mockReset().mockResolvedValue({ ok: true, value: { canceladas: 2 } });
    autorizado = true;
  });

  it("sem segredo válido recusa com 401 e não cancela nada", async () => {
    autorizado = false;

    const resposta = await POST(requisicao());

    expect(resposta.status).toBe(401);
    expect(executar).not.toHaveBeenCalled();
  });

  it("autenticado cancela e responde a contagem", async () => {
    const resposta = await GET(requisicao());

    expect(await resposta.json()).toEqual({ canceladas: 2 });
    expect(executar).toHaveBeenCalledTimes(1);
  });

  it("falha do banco ao cancelar responde 502", async () => {
    executar.mockResolvedValue({ ok: false, error: new Error("banco fora") });

    const resposta = await POST(requisicao());

    expect(resposta.status).toBe(502);
  });
});
