import type {
  ApresentacaoDaNotificacao,
  FonteDeNotificacaoPort,
  NotificacaoParaApresentar,
} from "@/shared/kernel/notificacoes";
import { REGIME_LABEL } from "@/shared/kernel/regimes";
import { rotaDoSetor } from "@/shared/kernel/setores";

const TITULOS: Record<string, string> = {
  novo_cliente: "Novo cliente",
  nova_alteracao: "Nova Alteração contratual",
};

function tituloDoNovoCliente(regime: string | null): string {
  const rotulo =
    regime !== null && Object.hasOwn(REGIME_LABEL, regime) ? REGIME_LABEL[regime] : null;
  return rotulo === null ? TITULOS.novo_cliente : `${TITULOS.novo_cliente} · ${rotulo}`;
}

// O Líder abre o Cliente na tela do seu Setor: o "voltar" leva de volta à home dele.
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
        titulo: notificacao.mensagem ?? tituloDoNovoCliente(notificacao.regime),
        href: linkDoNovoCliente(notificacao.clienteId, notificacao.setor),
      };
    }
    const numero = notificacao.alteracaoNumero;
    const cliente = `/clientes/${notificacao.clienteId}`;
    const titulo = notificacao.mensagem ?? TITULOS[notificacao.tipo];
    return {
      titulo: numero === null ? titulo : `${titulo} nº ${numero}`,
      href: numero === null ? cliente : `${cliente}?alteracao=${numero}`,
    };
  }
}
