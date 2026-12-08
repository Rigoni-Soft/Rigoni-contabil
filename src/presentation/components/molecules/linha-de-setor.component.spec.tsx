import { render, screen } from "@testing-library/react";

import { LinhaDeSetor } from "./linha-de-setor.component";

describe("LinhaDeSetor", () => {
  it("é um item de lista cuja linha inteira leva à tela do Setor", () => {
    render(
      <ul>
        <LinhaDeSetor
          href="/administrativo/setores/rh"
          nome="RH"
          ativo
          recepcao={false}
          lider={null}
          pessoasAtivas={2}
        />
      </ul>,
    );

    const link = screen.getByRole("link");
    expect(screen.getByRole("listitem")).toContainElement(link);
    expect(link).toHaveAttribute("href", "/administrativo/setores/rh");
    expect(link).toHaveTextContent("RH");
    expect(link).toHaveTextContent("Sem Líder · 2 pessoas ativas");
    expect(link).toHaveTextContent("Ativo");
    expect(link).toHaveTextContent("Ver setor");
  });
});
