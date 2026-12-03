import { act, renderHook } from "@testing-library/react";

import { useRegiaoDeAnuncio } from "./use-regiao-de-anuncio.hook";

function montar() {
  const { result } = renderHook(() => useRegiaoDeAnuncio());
  const focus = jest.fn();
  result.current.refDaLista.current = { focus } as unknown as HTMLDivElement;
  return { result, focus };
}

describe("useRegiaoDeAnuncio", () => {
  it("guarda a mensagem anunciada sem mover o foco", () => {
    const { result, focus } = montar();
    expect(result.current.mensagem).toBe("");

    act(() => result.current.anunciar("Feito."));

    expect(result.current.mensagem).toBe("Feito.");
    expect(focus).not.toHaveBeenCalled();
  });

  it("quando a linha vai sumir, leva o foco à lista", () => {
    const { result, focus } = montar();

    act(() => result.current.anunciar("Feito.", { focarLista: true }));

    expect(focus).toHaveBeenCalledTimes(1);
  });
});
