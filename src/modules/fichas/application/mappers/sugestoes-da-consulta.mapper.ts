import type { ConsultaDeCnpjDto } from "@/modules/fichas/application/dtos/ficha.dto";

export type PassosSugeridos = {
  empresa: Record<string, unknown>;
  endereco: Record<string, unknown>;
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
  };
}

/** A consulta só preenche o que a Ficha ainda não tem: o que a pessoa digitou vence. */
export function mesclarSugestoes(
  atual: Record<string, unknown> | undefined,
  sugerido: Record<string, unknown>,
): Record<string, unknown> {
  const vazio = (valor: unknown) =>
    valor === undefined ||
    valor === null ||
    (typeof valor === "string" && valor.trim() === "") ||
    (Array.isArray(valor) && valor.length === 0);
  const base = atual ?? {};
  const novos = Object.fromEntries(
    Object.entries(sugerido).filter(([chave]) => vazio(base[chave])),
  );
  return { ...base, ...novos };
}
