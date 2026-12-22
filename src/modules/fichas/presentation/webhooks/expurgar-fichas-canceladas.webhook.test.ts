import { GET, POST } from "./expurgar-fichas-canceladas.webhook";

const expurgar = jest.fn();
let autorizado = true;

jest.mock("@/main/fichas-publica.factory", () => ({
  makeAutenticacaoJobDasFichas: () => ({ autorizado: () => autorizado }),
  makeExpurgarFichasCanceladas: () => ({ execute: expurgar }),
}));

const requisicao = () => new Request("http://localhost/api/jobs/fichas-expurgo");

describe("job do expurgo das Fichas canceladas", () => {
  beforeEach(() => {
    expurgar.mockReset().mockResolvedValue({ ok: true, value: { expurgadas: 1, falhas: 0 } });
    autorizado = true;
  });

  it("sem segredo válido recusa com 401 e não apaga nada", async () => {
    autorizado = false;

    const resposta = await POST(requisicao());

    expect(resposta.status).toBe(401);
    expect(expurgar).not.toHaveBeenCalled();
  });

  it("autenticado expurga e responde as contagens", async () => {
    const resposta = await GET(requisicao());

    expect(await resposta.json()).toEqual({ expurgadas: 1, falhas: 0 });
    expect(expurgar).toHaveBeenCalledTimes(1);
  });

  it("falha do banco ao expurgar responde 502", async () => {
    expurgar.mockResolvedValue({ ok: false, error: new Error("banco fora") });

    const resposta = await POST(requisicao());

    expect(resposta.status).toBe(502);
  });
});
