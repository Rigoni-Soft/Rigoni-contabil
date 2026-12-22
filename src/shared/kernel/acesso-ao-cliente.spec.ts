import {
  CASOS_DE_ACESSO,
  type CasoDeAcesso,
  type ChaveDeAcesso,
} from "../../../test-support/casos-de-acesso-ao-cliente";
import { acessosDoCliente, pode, podeVerFichaOuCliente } from "./acesso-ao-cliente";

const clienteDo = ({ ator, responsavel, setorAnterior }: CasoDeAcesso) => ({
  setoresEmQueSouResponsavel: responsavel ? [setorAnterior ?? ator.setor] : [],
  setorDoParcelamento: ator.setor,
});

const permitidos = (caso: CasoDeAcesso): ChaveDeAcesso[] => {
  const cliente = clienteDo(caso);
  const gerir = (setorDoParcelamento: string) =>
    pode(caso.ator, "gerir_parcelamento", { ...cliente, setorDoParcelamento });
  const { gerir_parcelamento: gerirNoProprioSetor, ...demais } = acessosDoCliente(
    caso.ator,
    cliente,
  );
  expect(gerirNoProprioSetor).toBe(gerir(caso.ator.setor));
  const todos: Record<string, boolean> = {
    ...demais,
    gerir_parcelamento_sn: gerir("simples_nacional"),
    gerir_parcelamento_rh: gerir("rh"),
  };
  return Object.keys(todos).filter((chave) => todos[chave]) as ChaveDeAcesso[];
};

describe("matriz de acesso ao Cliente", () => {
  it.each(CASOS_DE_ACESSO)("$nome", (caso) => {
    expect(permitidos(caso).sort()).toEqual([...caso.pode].sort());
  });

  it("sem o Cliente, responde se o papel e o Setor permitem a ação em algum Cliente", () => {
    const funcionario = { papel: "funcionario", setor: "simples_nacional" };

    expect(pode(funcionario, "editar_cadastro_operacional")).toBe(true);
    expect(pode(funcionario, "editar_cadastro_rh")).toBe(false);
  });

  it("sem saber se o Setor é a Recepção, não atribui Responsável nem dispensa a atribuição", () => {
    expect(pode({ papel: "lider_setor", setor: "rh" }, "atribuir_responsavel")).toBe(false);
    expect(
      pode({ papel: "funcionario", setor: "recepcao" }, "ver", { setoresEmQueSouResponsavel: [] }),
    ).toBe(false);
  });

  it("acessosDoCliente responde o Parcelamento do Setor informado", () => {
    const lider = { papel: "lider_setor", setor: "rh" };
    const gerirNo = (setorDoParcelamento: string) =>
      acessosDoCliente(lider, { setoresEmQueSouResponsavel: [], setorDoParcelamento })
        .gerir_parcelamento;

    expect(gerirNo("rh")).toBe(true);
    expect(gerirNo("simples_nacional")).toBe(false);
  });

  it.each([
    ["o Admin", "admin", "administrativo", [], true],
    ["o Líder do Societário", "lider_setor", "societario", [], true],
    [
      "o Funcionário do ADM, sem ser Responsável (vê a Ficha)",
      "funcionario",
      "administrativo",
      [],
      true,
    ],
    [
      "o Funcionário do Societário, sem ser Responsável (vê a Ficha)",
      "funcionario",
      "societario",
      [],
      true,
    ],
    [
      "o Funcionário do SN Responsável (vê o Cliente)",
      "funcionario",
      "simples_nacional",
      ["simples_nacional"],
      true,
    ],
    ["o Funcionário do SN que não é Responsável", "funcionario", "simples_nacional", [], false],
    ["o Funcionário do RH que não é Responsável", "funcionario", "rh", [], false],
  ])("podeVerFichaOuCliente: %s", (_nome, papel, setor, responsavelEm, esperado) => {
    expect(
      podeVerFichaOuCliente({ papel, setor }, { setoresEmQueSouResponsavel: responsavelEm }),
    ).toBe(esperado);
  });

  it("podeVerFichaOuCliente recusa papel desconhecido", () => {
    expect(podeVerFichaOuCliente({ papel: "visitante", setor: "rh" })).toBe(false);
  });

  it("papel desconhecido não pode nada", () => {
    const acessos = acessosDoCliente(
      { papel: "visitante", setor: "rh" },
      { setoresEmQueSouResponsavel: ["rh"], setorDoParcelamento: "rh" },
    );

    expect(Object.values(acessos).some(Boolean)).toBe(false);
  });
});
