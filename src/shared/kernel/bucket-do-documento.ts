const CAMINHO_DE_FICHA =
  /^[0-9a-f-]{36}\/(alteracoes-contratuais\/)?[0-9a-f-]{36}\.(pdf|doc|docx|jpg|png)$/;

export const bucketDoDocumento = (caminho: string): "fichas" | "documentos-clientes" =>
  CAMINHO_DE_FICHA.test(caminho) ? "fichas" : "documentos-clientes";
