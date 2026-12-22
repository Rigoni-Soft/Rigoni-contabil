import { bucketDoDocumento } from "./bucket-do-documento";

const ID = "0b8f4a1e-3c2d-4e5f-8a9b-1c2d3e4f5a6b";

describe("bucketDoDocumento", () => {
  it("o caminho que a Ficha gravou é lido no bucket das Fichas", () => {
    expect(bucketDoDocumento(`${ID}/${ID}.pdf`)).toBe("fichas");
  });

  it("a alteração contratual anexada no cadastro do Cliente fica no bucket das Fichas", () => {
    expect(bucketDoDocumento(`${ID}/alteracoes-contratuais/${ID}.pdf`)).toBe("fichas");
  });

  it.each([
    `${ID}/contrato-social.pdf`,
    `${ID}/alteracoes-contratuais/3-alteracao.pdf`,
    `${ID}/${ID}.exe`,
    `${ID}.pdf`,
  ])("%s é do bucket dos documentos do Cliente", (caminho) => {
    expect(bucketDoDocumento(caminho)).toBe("documentos-clientes");
  });
});
