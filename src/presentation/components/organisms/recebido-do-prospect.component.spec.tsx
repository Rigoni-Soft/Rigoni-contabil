import { render, screen } from "@testing-library/react";

import { RecebidoDoProspect } from "./recebido-do-prospect.component";

describe("RecebidoDoProspect", () => {
  it("anuncia o recebimento, sem links", () => {
    render(<RecebidoDoProspect />);

    expect(screen.getByRole("status")).toHaveTextContent("Recebido");
    expect(screen.queryByRole("link")).not.toBeInTheDocument();
  });
});
