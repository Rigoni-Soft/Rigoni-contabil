/** @jest-environment node */
import type { AddressInfo } from "node:net";

const CNPJ = "11444777000161";

describe("mock fiscal: guias do CNPJ", () => {
  let base: string;
  let fechar: () => void;

  beforeAll(async () => {
    process.env.MOCK_API_PORT = "0";
    const { servidor } = await import("./server.mjs");
    await new Promise<void>((pronto) => servidor.once("listening", pronto));
    base = `http://127.0.0.1:${(servidor.address() as AddressInfo).port}`;
    fechar = () => servidor.close();
  });
  afterAll(() => fechar());

  const modo = (m: string) =>
    fetch(`${base}/__modo`, { method: "POST", body: JSON.stringify({ modo: m }) });
  const parcelas = async (consulta = "") => {
    const r = await fetch(`${base}/clientes/${CNPJ}/parcelamentos${consulta}`);
    return {
      status: r.status,
      guias: (await r.json()).guias?.map((g: { parcela: string }) => g.parcela),
    };
  };

  it("no modo normal devolve a atrasada e a do mês; o endpoint por código não existe mais", async () => {
    await modo("normal");

    expect(await parcelas()).toEqual({ status: 200, guias: ["202608", "202609"] });
    expect((await fetch(`${base}/clientes/${CNPJ}/parcelamentos/PARC-AB12CD34`)).status).toBe(404);
    expect((await fetch(`${base}/clientes/${CNPJ}/parcelamento`)).status).toBe(404);
  });

  it("não emite as parcelas pedidas em ?ignorar=", async () => {
    await modo("normal");

    expect((await parcelas("?ignorar=202608")).guias).toEqual(["202609"]);
  });

  it("o DAS devolve a competência do período pedido, ou a padrão sem período", async () => {
    await modo("normal");
    const das = async (consulta = "") =>
      (await fetch(`${base}/clientes/${CNPJ}/das${consulta}`)).json();

    expect(await das("?regime=mei&periodo=2026-03")).toMatchObject({ competencia: "2026-03" });
    expect(await das()).toMatchObject({ competencia: "2026-09" });
  });

  it("modo sem_parcelas não devolve guia nenhuma", async () => {
    await modo("sem_parcelas");

    expect((await parcelas()).guias).toEqual([]);
  });
});
