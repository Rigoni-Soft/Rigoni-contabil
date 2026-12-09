import { abrirModal, fecharModal } from "./modal-por-id";

function dialogo(aberto: boolean) {
  const el = document.createElement("dialog");
  el.id = "modal-x";
  Object.defineProperty(el, "open", { value: aberto, configurable: true });
  el.showModal = jest.fn();
  el.close = jest.fn();
  document.body.append(el);
  return el;
}

describe("modal-por-id", () => {
  afterEach(() => document.body.replaceChildren());

  it("abre o diálogo fechado", () => {
    const el = dialogo(false);

    abrirModal("modal-x");

    expect(el.showModal).toHaveBeenCalledTimes(1);
  });

  it("não reabre o que já está aberto", () => {
    const el = dialogo(true);

    abrirModal("modal-x");

    expect(el.showModal).not.toHaveBeenCalled();
  });

  it("fecha o diálogo", () => {
    const el = dialogo(true);

    fecharModal("modal-x");

    expect(el.close).toHaveBeenCalledTimes(1);
  });

  it("id que não existe não faz nada nem lança", () => {
    expect(() => abrirModal("nao-existe")).not.toThrow();
    expect(() => fecharModal("nao-existe")).not.toThrow();
  });
});
