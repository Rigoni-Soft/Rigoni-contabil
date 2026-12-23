/** @jest-environment node */
import { GET, POST } from "./avisar-pendencias-das-fichas.webhook";

const avisar = jest.fn();
let autorizado = true;

jest.mock("@/main/fichas-publica.factory", () => ({
  makeAutenticacaoJobDasFichas: () => ({ autorizado: () => autorizado }),
  makeAvisarPendenciasDasFichas: () => ({ execute: avisar }),
}));

const requisicao = () => new Request("http://localhost/api/jobs/fichas-avisos");
const CONTAGENS = { links: 1, prazos: 2, falhas: 0 };

describe("job dos avisos das Fichas", () => {
  beforeEach(() => {
    avisar.mockReset().mockResolvedValue({ ok: true, value: CONTAGENS });
    autorizado = true;
  });

  it("sem segredo válido recusa com 401 e não avisa", async () => {
    autorizado = false;

    const resposta = await POST(requisicao());

    expect(resposta.status).toBe(401);
    expect(avisar).not.toHaveBeenCalled();
  });

  it("autenticado avisa e responde as contagens", async () => {
    const resposta = await GET(requisicao());

    expect(await resposta.json()).toEqual(CONTAGENS);
  });

  it("falha do banco responde 502", async () => {
    avisar.mockResolvedValue({ ok: false, error: new Error("banco fora") });

    expect((await POST(requisicao())).status).toBe(502);
  });
});
