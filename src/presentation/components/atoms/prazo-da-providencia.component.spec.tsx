import { render, screen } from "@testing-library/react";

import { PrazoDaProvidencia } from "./prazo-da-providencia.component";

describe("PrazoDaProvidencia", () => {
  it("mostra o texto do prazo sem destaque quando ainda não venceu", () => {
    render(<PrazoDaProvidencia texto="Vence em 5 dias" vencida={false} />);

    expect(screen.getByText("Vence em 5 dias")).not.toHaveClass("text-destructive");
  });

  it("destaca a providência vencida", () => {
    render(<PrazoDaProvidencia texto="Venceu em 10/12/2026" vencida />);

    expect(screen.getByText("Venceu em 10/12/2026")).toHaveClass("text-destructive");
  });
});
