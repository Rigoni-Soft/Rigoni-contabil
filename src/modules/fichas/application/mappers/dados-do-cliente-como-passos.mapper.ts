import type { DadosAtuaisDoClienteDto } from "@/modules/fichas/application/ports/out/leitor-do-cliente.provider";

type Registro = Record<string, unknown>;

const registro = (valor: unknown): Registro =>
  typeof valor === "object" && valor !== null && !Array.isArray(valor) ? (valor as Registro) : {};
const lista = (valor: unknown): unknown[] => (Array.isArray(valor) ? valor : []);

/** Converte o retrato do Cliente (RPC) na forma dos passos da Ficha, para a revisão comparar. */
export function dadosDoClienteComoPassos(
  clienteId: string,
  retrato: unknown,
): DadosAtuaisDoClienteDto {
  const bruto = registro(retrato);
  const empresa = registro(bruto.empresa);
  const nome = typeof empresa.razaoSocial === "string" ? empresa.razaoSocial : "";
  const dados: DadosAtuaisDoClienteDto["dados"] = {
    empresa: { ...empresa, razaoSocial: [nome] },
    endereco: registro(bruto.endereco),
    atividade: { atividades: lista(bruto.atividades) },
    socios: { socios: lista(bruto.socios) },
    ...(bruto.valores ? { valores: registro(bruto.valores) } : {}),
  };
  return {
    id: clienteId,
    empresa: nome,
    cnpj: typeof empresa.cnpj === "string" ? empresa.cnpj : "",
    regime: typeof empresa.regime === "string" ? empresa.regime : "",
    dados,
  };
}
