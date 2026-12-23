import { formatarCnpj } from "@/shared/kernel/cnpj";
import { formatarDataIso } from "@/shared/kernel/data-iso";
import type {
  ApresentacaoDaNotificacao,
  DadosDaNotificacao,
  FonteDeNotificacaoPort,
  NotificacaoParaApresentar,
} from "@/shared/kernel/notificacoes";
import { REGIME_LABEL } from "@/shared/kernel/regimes";
import { rotaDoSetor } from "@/shared/kernel/setores";
import { telefoneParaExibicao } from "@/shared/kernel/telefone";
import { juntar } from "@/shared/kernel/texto";

const TITULOS: Record<string, string> = {
  novo_cliente: "Novo cliente",
  nova_alteracao: "Nova Alteração contratual",
  cliente_baixado: "Cliente baixado",
  regime_alterado: "Mudança de Regime",
};

const rotuloDoRegime = (regime: string | null | undefined): string | null =>
  regime && Object.hasOwn(REGIME_LABEL, regime) ? REGIME_LABEL[regime] : null;

const empresaDe = (dados: DadosDaNotificacao) =>
  juntar([dados.razaoSocial, dados.cnpj && formatarCnpj(dados.cnpj)]);

function tituloDaConclusao(tipo: string, dados: DadosDaNotificacao): string {
  if (tipo === "cliente_baixado") {
    const fim = dados.dataDeFim && `fim em ${formatarDataIso(dados.dataDeFim)}`;
    return `${TITULOS[tipo]}: ${juntar([empresaDe(dados), fim])}`;
  }
  const regimes = [dados.regimeAnterior, dados.regimeNovo].map(
    (regime) => rotuloDoRegime(regime) ?? regime,
  );
  return `${TITULOS[tipo]}: ${juntar([dados.razaoSocial, regimes.join(" → ")])}`;
}

function apresentarNovoCliente(
  regime: string | null,
  dados: DadosDaNotificacao | null,
): { titulo: string; detalhes?: string } {
  const cabecalho =
    dados?.origem === "transferencia"
      ? `${TITULOS.novo_cliente}, transferido de outro escritório`
      : TITULOS.novo_cliente;
  const titulo = juntar([cabecalho, rotuloDoRegime(regime)]);
  if (!dados) return { titulo };
  const detalhes = juntar([
    empresaDe(dados),
    dados.dataDeInicio && `início em ${formatarDataIso(dados.dataDeInicio)}`,
    dados.telefone && telefoneParaExibicao(dados.telefone),
    dados.email,
    dados.escritorioAntigo && `antes em ${dados.escritorioAntigo}`,
  ]);
  return { titulo, detalhes };
}

function linkDoNovoCliente(clienteId: string | null, setor: string | null): string {
  const cliente = `/clientes/${clienteId}`;
  const rota = setor === null ? undefined : rotaDoSetor(setor);
  return rota === undefined ? cliente : `${cliente}?voltarPara=${encodeURIComponent(rota)}`;
}

export class FonteDeNotificacaoDeCliente implements FonteDeNotificacaoPort {
  readonly tipos = Object.keys(TITULOS);

  apresentar(notificacao: NotificacaoParaApresentar): ApresentacaoDaNotificacao {
    if (notificacao.tipo === "novo_cliente") {
      return {
        ...(notificacao.mensagem
          ? { titulo: notificacao.mensagem }
          : apresentarNovoCliente(notificacao.regime, notificacao.dados)),
        href: linkDoNovoCliente(notificacao.clienteId, notificacao.setor),
      };
    }
    const numero = notificacao.alteracaoNumero;
    const cliente = `/clientes/${notificacao.clienteId}`;
    if (notificacao.tipo === "cliente_baixado" || notificacao.tipo === "regime_alterado") {
      return {
        titulo: tituloDaConclusao(notificacao.tipo, notificacao.dados ?? {}),
        href: cliente,
      };
    }
    const titulo = notificacao.mensagem ?? TITULOS[notificacao.tipo];
    return {
      titulo: numero === null ? titulo : `${titulo} nº ${numero}`,
      href: numero === null ? cliente : `${cliente}?alteracao=${numero}`,
    };
  }
}
