import { formatarDataIso } from "@/shared/kernel/data-iso";
import type {
  ApresentacaoDaNotificacao,
  FonteDeNotificacaoPort,
  NotificacaoParaApresentar,
} from "@/shared/kernel/notificacoes";
import { ROTA_FICHAS } from "@/shared/kernel/rotas";
import { ROTA_SOCIETARIO_PROVIDENCIAS, SETOR_SOCIETARIO } from "@/shared/kernel/setores";

const TITULOS: Readonly<Record<string, string>> = {
  formulario_link_gerado: "Link do prospect gerado",
  formulario_enviado_pelo_prospect: "Enviado pelo prospect",
  formulario_enviado_ao_adm: "Para completar",
  formulario_para_confirmar: "Aguardando confirmação",
  formulario_confirmado: "Formulário confirmado",
  formulario_devolvido: "Formulário devolvido",
  formulario_cancelamento_pedido: "Pedido de cancelamento",
  formulario_cancelamento_anuido: "Cancelamento anuído",
  formulario_cancelamento_negado: "Cancelamento negado",
  formulario_link_expirado: "Link do prospect expirou",
};

const TITULOS_DE_PRAZO: Readonly<Record<string, string>> = {
  providencia_a_vencer: "Providência a vencer",
  providencia_vencida: "Providência vencida",
};

function apresentarPrazo(
  tipo: string,
  dados: Record<string, string> | null,
): ApresentacaoDaNotificacao {
  const partes = [
    dados?.providencia,
    dados?.empresa,
    dados?.prazo && `prazo ${formatarDataIso(dados.prazo)}`,
  ];
  return {
    titulo: `${TITULOS_DE_PRAZO[tipo]}: ${partes.filter(Boolean).join(" · ")}`,
    href: ROTA_SOCIETARIO_PROVIDENCIAS,
  };
}

export class FonteDeNotificacaoDeFicha implements FonteDeNotificacaoPort {
  readonly tipos = Object.keys({ ...TITULOS, ...TITULOS_DE_PRAZO });

  apresentar(
    { tipo, fichaId, mensagem, dados }: NotificacaoParaApresentar,
    ator: { setor: string },
  ): ApresentacaoDaNotificacao {
    if (Object.hasOwn(TITULOS_DE_PRAZO, tipo)) return apresentarPrazo(tipo, dados);
    const titulo =
      tipo === "formulario_confirmado" && ator.setor === SETOR_SOCIETARIO
        ? "Para verificar"
        : TITULOS[tipo];
    const separador = tipo === "formulario_devolvido" ? ": " : ". ";
    return {
      titulo: mensagem ? `${titulo}${separador}${mensagem}` : titulo,
      href: `${ROTA_FICHAS}/${fichaId}`,
    };
  }
}
