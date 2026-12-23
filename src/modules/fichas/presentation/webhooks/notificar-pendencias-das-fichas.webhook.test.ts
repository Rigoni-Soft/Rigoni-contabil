/** @jest-environment node */
import { GET, POST } from "./notificar-pendencias-das-fichas.webhook";

const avisar = jest.fn();
let autorizado = true;

jest.mock("@/main/fichas-publica.factory", () => ({
  makeAutenticacaoJobDasFichas: () => ({ autorizado: () => autorizado }),
  makeNotificarPendenciasDasFichas: () => ({ execute: avisar }),
}));

const requisicao = () => new Request("http://localhost/api/jobs/fichas-notificacoes");
const CONTAGENS = { pendentes: 0, links: 1, prazos: 2, falhas: 0 };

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

  it("falha parcial responde 500, com as contagens, para o cron não passar por sucesso", async () => {
    avisar.mockResolvedValue({ ok: true, value: { ...CONTAGENS, falhas: 1 } });

    const resposta = await POST(requisicao());

    expect(resposta.status).toBe(500);
    expect(await resposta.json()).toMatchObject({ falhas: 1 });
  });

  it("falha do banco responde 502", async () => {
    avisar.mockResolvedValue({ ok: false, error: new Error("banco fora") });

    expect((await POST(requisicao())).status).toBe(502);
  });
});
