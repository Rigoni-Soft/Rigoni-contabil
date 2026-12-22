import type { ConsultaDeCnpjDto } from "@/modules/fichas/application/dtos/ficha.dto";

export type PassosSugeridos = {
  empresa: Record<string, unknown>;
  endereco: Record<string, unknown>;
  socios: Record<string, unknown>[];
};

const SO_DIGITOS = /\D/g;

function apenasOQueTem(campos: Record<string, string | null | undefined>): Record<string, string> {
  return Object.fromEntries(
    Object.entries(campos).filter((par): par is [string, string] => (par[1] ?? "").trim() !== ""),
  );
}

export function passosSugeridosPelaConsulta(consulta: ConsultaDeCnpjDto): PassosSugeridos {
  const razaoSocial = consulta.razaoSocial.trim();
  return {
    empresa: {
      ...(razaoSocial === "" ? {} : { razaoSocial: [razaoSocial] }),
      ...apenasOQueTem({
        nomeFantasia: consulta.nomeFantasia,
        porte: consulta.porte,
        telefone: consulta.telefone,
        email: consulta.email,
      }),
    },
    endereco: apenasOQueTem({
      ...consulta.endereco,
      cep: consulta.endereco.cep.replace(SO_DIGITOS, ""),
    }),
    socios: consulta.nomesDosSocios.map((nome) => ({
      id: crypto.randomUUID(),
      tipo: "pf",
      nome,
      identificacao: "",
      participacao: null,
      administrador: false,
    })),
  };
}
