import { render, screen } from "@testing-library/react";

import { ID_DO_CONTEUDO, LinkParaOConteudo } from "./link-para-o-conteudo.component";

describe("LinkParaOConteudo", () => {
  it("aponta para o id do conteúdo principal", () => {
    render(<LinkParaOConteudo />);

    expect(screen.getByRole("link", { name: "Pular para o conteúdo" })).toHaveAttribute(
      "href",
      `#${ID_DO_CONTEUDO}`,
    );
  });
});
