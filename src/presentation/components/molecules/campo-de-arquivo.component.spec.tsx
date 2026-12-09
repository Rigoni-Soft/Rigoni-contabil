import { createRef } from "react";
import { render, screen } from "@testing-library/react";

import { CampoDeArquivo } from "./campo-de-arquivo.component";

describe("CampoDeArquivo", () => {
  it("entrega o ref ao input, para o formulário levar o foco ao arquivo recusado", () => {
    const ref = createRef<HTMLInputElement>();

    render(<CampoDeArquivo id="doc" rotulo="Documento" onChange={() => undefined} ref={ref} />);

    expect(ref.current).toBe(screen.getByLabelText("Documento"));
  });
});
