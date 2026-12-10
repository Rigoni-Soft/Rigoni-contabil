import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

import { BotaoAdicionarItem, ListaRepetivel } from "./lista-repetivel.component";

type Item = { nome: string };

function montar(itens: Item[]) {
  const aoMudar = jest.fn();
  render(
    <ListaRepetivel
      itens={itens}
      aoMudar={aoMudar}
      novo={{ nome: "" }}
      idBase="teste"
      campoInicial="nome"
      nomeDoItem="item"
      vazio="Nenhum item."
      linha={({ item, indice, idDoCampo, mudar, remover }) => (
        <>
          <input
            id={idDoCampo("nome")}
            aria-label={`Nome ${indice + 1}`}
            value={item.nome}
            onChange={(evento) => mudar({ nome: evento.target.value })}
          />
          {remover}
        </>
      )}
    />,
  );
  return aoMudar;
}

describe("ListaRepetivel", () => {
  it("sem itens mostra o texto de vazio", () => {
    montar([]);

    expect(screen.getByText("Nenhum item.")).toBeInTheDocument();
  });

  it("Adicionar acrescenta um item novo ao fim", async () => {
    const aoMudar = jest.fn();
    render(
      <BotaoAdicionarItem
        itens={[{ nome: "A" }]}
        aoMudar={aoMudar}
        novo={{ nome: "" }}
        idBase="teste"
        campoInicial="nome"
        nomeDoItem="item"
      />,
    );

    await userEvent.click(screen.getByRole("button", { name: "Adicionar item" }));

    expect(aoMudar).toHaveBeenCalledWith([{ nome: "A" }, { nome: "" }]);
  });

  it("cada item é um grupo nomeado pelo número", () => {
    montar([{ nome: "A" }, { nome: "B" }]);

    expect(screen.getByRole("group", { name: "Item 2" })).toBeInTheDocument();
  });

  it("editar um campo muda só o item da linha", async () => {
    const aoMudar = montar([{ nome: "A" }, { nome: "B" }]);

    await userEvent.type(screen.getByLabelText("Nome 2"), "x");

    expect(aoMudar).toHaveBeenCalledWith([{ nome: "A" }, { nome: "Bx" }]);
  });

  it("Remover tira o item da linha, com nome acessível pelo número", async () => {
    const aoMudar = montar([{ nome: "A" }, { nome: "B" }]);

    await userEvent.click(screen.getByRole("button", { name: "Remover item 1" }));

    expect(aoMudar).toHaveBeenCalledWith([{ nome: "B" }]);
  });
});
