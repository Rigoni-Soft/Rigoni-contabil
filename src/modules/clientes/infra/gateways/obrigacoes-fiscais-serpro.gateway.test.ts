import { createServer, type Server } from "node:http";
import type { AddressInfo } from "node:net";

import forge from "node-forge";

import {
  ObrigacoesFiscaisSerproGateway,
  type TransporteHttp,
} from "./obrigacoes-fiscais-serpro.gateway";

const CLIENTE = "11444777000161";

function certificadoDeTeste() {
  const keys = forge.pki.rsa.generateKeyPair(2048);
  const cert = forge.pki.createCertificate();
  cert.publicKey = keys.publicKey;
  cert.serialNumber = "01";
  cert.validity.notBefore = new Date();
  cert.validity.notAfter = new Date();
  cert.validity.notAfter.setFullYear(cert.validity.notBefore.getFullYear() + 1);
  const attrs = [{ name: "commonName", value: "Teste Procurador" }];
  cert.setSubject(attrs);
  cert.setIssuer(attrs);
  cert.sign(keys.privateKey, forge.md.sha256.create());
  const asn1 = forge.pkcs12.toPkcs12Asn1(keys.privateKey, [cert], "senha-teste", {
    algorithm: "3des",
  });
  return Buffer.from(forge.asn1.toDer(asn1).getBytes(), "latin1");
}

const PFX = certificadoDeTeste();

const transporteFetch: TransporteHttp = async (req) => {
  const res = await fetch(req.url, {
    method: "POST",
    headers: { ...req.headers, connection: "close" },
    body: req.corpo,
  });
  const etag = res.headers.get("etag");
  const expires = res.headers.get("expires");
  return {
    status: res.status,
    corpo: await res.text(),
    headers: { ...(etag && { etag }), ...(expires && { expires }) },
  };
};

type PedidoCapturado = {
  url: string;
  headers: Record<string, string | string[] | undefined>;
  corpo: string;
};

describe("ObrigacoesFiscaisSerproGateway — fronteira HTTP (servidor local)", () => {
  let servidor: Server;
  let base: string;
  const pedidos: PedidoCapturado[] = [];

  beforeAll(async () => {
    servidor = createServer((req, res) => {
      const partes: Buffer[] = [];
      req.on("data", (p: Buffer) => partes.push(p));
      req.on("end", () => {
        const corpo = Buffer.concat(partes).toString("utf8");
        pedidos.push({ url: req.url ?? "", headers: req.headers, corpo });
        const responder = (status: number, dados: unknown) => {
          res.writeHead(status, { "Content-Type": "application/json" });
          res.end(JSON.stringify(dados));
        };
        if (req.url === "/auth") {
          responder(200, { access_token: "a", jwt_token: "j", expires_in: 2000 });
        } else if (req.url === "/v1/Apoiar") {
          responder(200, {
            dados: {
              autenticar_procurador_token: "token-do-apoiar",
              data_hora_expiracao: "2999-01-01T00:00:00",
            },
          });
        } else if (req.url === "/v1/Emitir") {
          responder(200, {
            dados: [
              {
                pdf: "JVBERg==",
                detalhamento: {
                  periodoApuracao: "202512",
                  numeroDocumento: "1",
                  dataVencimento: "20260120",
                  valores: { total: 1234.56 },
                },
              },
            ],
          });
        } else {
          responder(404, {});
        }
      });
    });
    await new Promise<void>((pronto) => servidor.listen(0, "127.0.0.1", pronto));
    base = `http://127.0.0.1:${(servidor.address() as AddressInfo).port}`;
  });

  afterAll(async () => {
    servidor.closeAllConnections();
    await new Promise<void>((pronto) => servidor.close(() => pronto()));
  });

  it("emite o DAS no socket real: termo assinado ao Apoiar e token do procurador no Emitir", async () => {
    const gw = new ObrigacoesFiscaisSerproGateway(
      {
        urlAutenticacao: `${base}/auth`,
        urlBase: `${base}/v1`,
        cnpjEscritorio: "11222333000181",
        acesso: {
          tipo: "producao",
          consumerKey: "k",
          consumerSecret: "s",
          certificadoP12: Buffer.from("p12"),
          certificadoSenha: "senha",
        },
        procurador: {
          cpf: "12345678901",
          nome: "Teste Procurador",
          nomeContratante: "EMPRESA TESTE LTDA",
          certificadoP12: PFX,
          certificadoSenha: "senha-teste",
        },
      },
      transporteFetch,
    );

    const primeiro = await gw.buscarDas(CLIENTE);
    const segundo = await gw.buscarDas(CLIENTE);

    expect(primeiro.ok && segundo.ok).toBe(true);
    const apoiar = pedidos.filter((p) => p.url === "/v1/Apoiar");
    expect(apoiar).toHaveLength(1);
    const corpoApoiar = JSON.parse(apoiar[0].corpo);
    expect(corpoApoiar.pedidoDados).toMatchObject({
      idSistema: "AUTENTICAPROCURADOR",
      idServico: "ENVIOXMLASSINADO81",
    });
    expect(corpoApoiar.autorPedidoDados).toEqual({ numero: "12345678901", tipo: 1 });
    const xml = Buffer.from(JSON.parse(corpoApoiar.pedidoDados.dados).xml, "base64").toString(
      "utf8",
    );
    expect(xml).toContain("<termoDeAutorizacao>");
    expect(xml).toContain("<Signature");
    const emitir = pedidos.filter((p) => p.url === "/v1/Emitir");
    expect(emitir).toHaveLength(2);
    expect(emitir[0].headers["autenticar_procurador_token"]).toBe("token-do-apoiar");
    expect(JSON.parse(emitir[0].corpo).autorPedidoDados).toEqual({
      numero: "12345678901",
      tipo: 1,
    });
  });
});
