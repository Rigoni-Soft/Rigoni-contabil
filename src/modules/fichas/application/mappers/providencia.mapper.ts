import type { ProvidenciaDaFichaDto } from "@/modules/fichas/application/dtos/ficha.dto";
import {
  diasParaVencer,
  vencida,
  type ProvidenciaDaFicha,
} from "@/modules/fichas/domain/services/providencias-da-ficha.service";

export function providenciaParaDto(item: ProvidenciaDaFicha, hoje: string): ProvidenciaDaFichaDto {
  return {
    chave: item.chave,
    nome: item.nome,
    obrigatoria: item.obrigatoria,
    estado: item.estado,
    data: item.data,
    observacao: item.observacao,
    valor: item.valor,
    tipoDeValor: item.tipoDeValor,
    documento: item.documento,
    documentoAnexado: item.documentoAnexado,
    acessoAPortal: item.acessoAPortal,
    setorDoAcesso: item.setorDoAcesso,
    responsavel: item.responsavel,
    prazo: item.prazo,
    diasParaVencer: item.prazo && !item.cumprida ? diasParaVencer(item.prazo, hoje) : null,
    vencida: vencida(item, hoje),
    cumprida: item.cumprida,
    marcadoEm: item.marcadoEm,
  };
}
