import { renderHook } from "@testing-library/react";

import { useProvidenciar } from "@/modules/fichas/presentation/view-models/providencias/use-providenciar.hook";

import { useConclusaoDaFicha } from "./use-conclusao-da-ficha.hook";
import { useProvidenciarEConcluir } from "./use-providenciar-e-concluir.hook";

jest.mock("./use-conclusao-da-ficha.hook", () => ({ useConclusaoDaFicha: jest.fn() }));
jest.mock("@/modules/fichas/presentation/view-models/providencias/use-providenciar.hook", () => ({
  useProvidenciar: jest.fn(),
}));

const gravar = jest.fn();
const recarregar = jest.fn();

function montar({ itens = 1, concluindo = false, hrefDoCliente = "" } = {}) {
  jest.mocked(useProvidenciar).mockReturnValue({
    gravar,
    recarregar,
    formulario: { salvando: false },
  } as unknown as ReturnType<typeof useProvidenciar>);
  jest.mocked(useConclusaoDaFicha).mockReturnValue({
    concluindo,
    hrefDoCliente: hrefDoCliente || undefined,
  } as unknown as ReturnType<typeof useConclusaoDaFicha>);
  return renderHook(() =>
    useProvidenciarEConcluir({
      conclusao: { fichaId: "f1", tipo: "abertura" },
      providencias: {
        alvo: { fichaId: "f1" },
        itens: Array.from({ length: itens }, () => ({})) as never,
        setores: [],
        voltarHref: "/admin/formularios",
      },
      faltamParaConcluir: ["Receita Estadual"],
    }),
  ).result.current;
}

describe("useProvidenciarEConcluir", () => {
  it("o Concluir grava antes e recarrega se o servidor recusar", () => {
    montar();

    expect(useConclusaoDaFicha).toHaveBeenCalledWith({
      fichaId: "f1",
      tipo: "abertura",
      antesDeConcluir: gravar,
      aoFalhar: recarregar,
    });
  });

  it("enquanto conclui, o formulário fica ocupado", () => {
    expect(montar({ concluindo: true }).formulario?.salvando).toBe(true);
  });

  it("concluída, o formulário trava", () => {
    expect(montar({ hrefDoCliente: "/clientes/c1" }).formulario?.travado).toBe(true);
  });

  it("sem providências, não há formulário", () => {
    expect(montar({ itens: 0 }).formulario).toBeUndefined();
  });
});
