import { atividadesDoPasso } from "@/modules/fichas/domain/services/atividades-da-ficha.service";
import { cpfValido } from "@/modules/fichas/domain/services/cpf.service";
import type { TipoDeFichaValor } from "@/modules/fichas/domain/value-objects/tipo-de-ficha.vo";
import { cnpjValido } from "@/shared/kernel/cnpj";
import { TAMANHO_MAXIMO_DE_EMAIL } from "@/shared/kernel/email";
import {
  MENSAGEM_NOME,
  MENSAGEM_REGIME,
  pendenciasMinimasDaAbertura,
  pendenciasMinimasDaBaixa,
  pendenciasMinimasDaTransferencia,
  type DadosDosPassos,
} from "@/shared/kernel/minimos-da-ficha";
import { chaveDoTelefone, telefoneTemDdd } from "@/shared/kernel/telefone";

const FORMATO_DE_EMAIL = /^[^@\s]+@[^@\s]+$/;

const texto = (valor: unknown): string => (typeof valor === "string" ? valor.trim() : "");

function itens(valor: unknown): Record<string, unknown>[] {
  return Array.isArray(valor)
    ? valor.filter((item): item is Record<string, unknown> => typeof item === "object" && !!item)
    : [];
}

const emailInvalido = (email: string): boolean =>
  email !== "" && (email.length > TAMANHO_MAXIMO_DE_EMAIL || !FORMATO_DE_EMAIL.test(email));

function pendenciasDosSocios(dados: Record<string, unknown> | undefined): string[] {
  const socios = itens(dados?.socios);
  if (socios.length === 0) return ["Informe ao menos um sócio."];
  return socios.flatMap((socio, indice) => {
    const posicao = indice + 1;
    const pendencias = texto(socio.nome) === "" ? [`O sócio ${posicao} precisa de nome.`] : [];
    const identificacao = texto(socio.identificacao);
    const pj = socio.tipo === "pj";
    if (identificacao !== "" && !(pj ? cnpjValido(identificacao) : cpfValido(identificacao))) {
      pendencias.push(`O ${pj ? "CNPJ" : "CPF"} do sócio ${posicao} é inválido.`);
    }
    return pendencias;
  });
}

function pendenciaDoContato(telefone: string, email: string, posicao: number): string | null {
  if (telefone === "" && email === "") return `O contato ${posicao} precisa de telefone ou e-mail.`;
  if (telefone !== "" && !telefoneTemDdd(telefone)) {
    return `O WhatsApp do contato ${posicao} precisa de DDD.`;
  }
  return emailInvalido(email) ? `O e-mail do contato ${posicao} é inválido.` : null;
}

function pendenciasDosContatos(dados: Record<string, unknown> | undefined): string[] {
  const usados = new Set<string>();
  return itens(dados?.contatos).flatMap((contato, indice) => {
    const posicao = indice + 1;
    const telefone = texto(contato.telefone);
    const email = texto(contato.email).toLowerCase();
    const propria = pendenciaDoContato(telefone, email, posicao);
    if (propria) return [propria];
    const chaves = [chaveDoTelefone(telefone), email].filter((chave): chave is string => !!chave);
    const repetido = chaves.some((chave) => usados.has(chave));
    chaves.forEach((chave) => usados.add(chave));
    return repetido ? [`O contato ${posicao} repete o WhatsApp ou o e-mail de outro.`] : [];
  });
}

function minimosParaConfirmar(tipo: TipoDeFichaValor, passos: DadosDosPassos): string[] {
  if (tipo === "abertura") return pendenciasMinimasDaAbertura(passos);
  const doNomeEDoRegime = pendenciasMinimasDaAbertura(passos).filter(
    (pendencia) => pendencia === MENSAGEM_NOME || pendencia === MENSAGEM_REGIME,
  );
  return [...pendenciasMinimasDaTransferencia(passos), ...doNomeEDoRegime];
}

export function pendenciasParaConfirmar(tipo: TipoDeFichaValor, passos: DadosDosPassos): string[] {
  if (tipo === "baixa") return pendenciasMinimasDaBaixa(passos);
  if (tipo !== "abertura" && tipo !== "transferencia") return [];
  const principal = atividadesDoPasso(passos.atividade).some((atividade) => atividade.principal);
  return [
    ...minimosParaConfirmar(tipo, passos),
    ...(emailInvalido(texto(passos.empresa?.email)) ? ["O e-mail da empresa é inválido."] : []),
    ...(principal ? [] : ["Informe a atividade principal."]),
    ...pendenciasDosSocios(passos.socios),
    ...pendenciasDosContatos(passos.contatos),
  ];
}
