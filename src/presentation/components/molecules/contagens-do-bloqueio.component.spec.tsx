import { render, screen } from "@testing-library/react";

import { ContagensDoBloqueio } from "./contagens-do-bloqueio.component";

describe("ContagensDoBloqueio", () => {
  it("lista cada rótulo com a sua quantidade", () => {
    render(<ContagensDoBloqueio contagens={[{ rotulo: "Clientes soltos", quantidade: 0 }]} />);

    expect(screen.getByText("Clientes soltos").nextSibling).toHaveTextContent("0");
  });
});
