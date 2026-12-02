import {
  CASOS_DE_ACESSO,
  type CasoDeAcesso,
  type ChaveDeAcesso,
} from "../../../test-support/casos-de-acesso-ao-cliente";
import { acessosDoCliente, pode } from "./acesso-ao-cliente";

const clienteDo = ({ ator, responsavel }: CasoDeAcesso) => ({
  setoresEmQueSouResponsavel: responsavel ? [ator.setor] : [],
});

const permitidos = (caso: CasoDeAcesso): ChaveDeAcesso[] => {
  const cliente = clienteDo(caso);
  const { gerir_parcelamento: _semSetor, ...acessos } = acessosDoCliente(caso.ator, cliente);
  const gerir = (setorDoParcelamento: string) =>
    pode(caso.ator, "gerir_parcelamento", { ...cliente, setorDoParcelamento });
  const todos: Record<ChaveDeAcesso, boolean> = {
    ...acessos,
    gerir_parcelamento_sn: gerir("simples_nacional"),
    gerir_parcelamento_rh: gerir("rh"),
  };
  return (Object.keys(todos) as ChaveDeAcesso[]).filter((chave) => todos[chave]);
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

  it("Responsável em outro Setor não gere o Parcelamento do próprio Setor", () => {
    const funcionario = { papel: "funcionario", setor: "rh" };
    const cliente = {
      setoresEmQueSouResponsavel: ["simples_nacional"],
      setorDoParcelamento: "rh",
    };

    expect(pode(funcionario, "ver", cliente)).toBe(true);
    expect(pode(funcionario, "gerir_parcelamento", cliente)).toBe(false);
    expect(pode(funcionario, "editar_cadastro_rh", cliente)).toBe(false);
  });

  it("sem saber se o Setor é a Recepção, não atribui Responsável nem dispensa a atribuição", () => {
    expect(pode({ papel: "lider_setor", setor: "rh" }, "atribuir_responsavel")).toBe(false);
    expect(
      pode({ papel: "funcionario", setor: "recepcao" }, "ver", { setoresEmQueSouResponsavel: [] }),
    ).toBe(false);
  });

  it("papel desconhecido não pode nada", () => {
    const acessos = acessosDoCliente({ papel: "visitante", setor: "rh" }, {});

    expect(Object.values(acessos).some(Boolean)).toBe(false);
  });
});
