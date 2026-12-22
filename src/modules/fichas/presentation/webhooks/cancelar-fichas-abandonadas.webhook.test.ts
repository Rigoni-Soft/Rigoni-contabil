import { GET, POST } from "./cancelar-fichas-abandonadas.webhook";

const executar = jest.fn();
const expurgar = jest.fn();
let autorizado = true;

jest.mock("@/main/fichas-publica.factory", () => ({
  makeAutenticacaoJobDasFichas: () => ({ autorizado: () => autorizado }),
  makeCancelarFichasAbandonadas: () => ({ execute: executar }),
  makeExpurgarFichasCanceladas: () => ({ execute: expurgar }),
}));

const requisicao = () => new Request("http://localhost/api/jobs/fichas");

describe("job das Fichas (abandonadas e expurgo)", () => {
  beforeEach(() => {
    executar.mockReset().mockResolvedValue({ ok: true, value: { canceladas: 2 } });
    expurgar.mockReset().mockResolvedValue({ ok: true, value: { expurgadas: 1, falhas: 0 } });
    autorizado = true;
  });

  it("sem segredo válido recusa com 401 e não cancela nem apaga nada", async () => {
    autorizado = false;

    const resposta = await POST(requisicao());

    expect(resposta.status).toBe(401);
    expect(executar).not.toHaveBeenCalled();
    expect(expurgar).not.toHaveBeenCalled();
  });

  it("autenticado cancela, expurga e responde as contagens", async () => {
    const resposta = await GET(requisicao());

    expect(await resposta.json()).toEqual({ canceladas: 2, expurgadas: 1, falhas: 0 });
    expect(executar).toHaveBeenCalledTimes(1);
    expect(expurgar).toHaveBeenCalledTimes(1);
  });

  it("falha do banco ao cancelar responde 502 e não expurga", async () => {
    executar.mockResolvedValue({ ok: false, error: new Error("banco fora") });

    const resposta = await POST(requisicao());

    expect(resposta.status).toBe(502);
    expect(expurgar).not.toHaveBeenCalled();
  });

  it("falha do banco ao expurgar responde 502", async () => {
    expurgar.mockResolvedValue({ ok: false, error: new Error("banco fora") });

    const resposta = await POST(requisicao());

    expect(resposta.status).toBe(502);
  });
});
