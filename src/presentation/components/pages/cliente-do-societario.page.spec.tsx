import { render, screen } from "@testing-library/react";

import { ClienteDoSocietarioPage } from "./cliente-do-societario.page";

describe("ClienteDoSocietarioPage", () => {
  it("põe a empresa no título e as seções na ordem", () => {
    render(
      <ClienteDoSocietarioPage
        header={<p>topo</p>}
        titulo="Padaria Ltda"
        dados={<p>dados</p>}
        origem={<p>origem</p>}
        acaoDeAlteracao={<p>alteração</p>}
        documentos={<p>documentos</p>}
        providencias={<p>providências</p>}
      />,
    );

    expect(screen.getByRole("heading", { level: 1, name: "Padaria Ltda" })).toBeInTheDocument();
    const secoes = ["dados", "origem", "alteração", "documentos", "providências"];
    const textos = secoes.map((texto) => screen.getByText(texto));
    textos.slice(1).forEach((atual, i) => {
      expect(textos[i].compareDocumentPosition(atual)).toBe(Node.DOCUMENT_POSITION_FOLLOWING);
    });
  });
});
