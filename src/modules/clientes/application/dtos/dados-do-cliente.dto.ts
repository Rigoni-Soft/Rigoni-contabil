import type { ContatoProps } from "@/modules/clientes/domain/value-objects/contato.vo";

export type DadosDoCliente = { empresa: string; cnpj: string; email: string | null };

export type DadosDoClienteDto = DadosDoCliente & {
  id: string;
  regime: string;
  contatos: ContatoProps[];
};
