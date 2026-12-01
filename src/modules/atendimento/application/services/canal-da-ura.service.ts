import { AVISO_RECEPCAO_SEM_CADASTRO } from "@/modules/atendimento/application/mensagens/textos-da-ura";
import type { AbrirAtendimentoPort } from "@/modules/atendimento/application/ports/in/abrir-atendimento.provider";
import type { AnexarMensagemAtendimentoPort } from "@/modules/atendimento/application/ports/in/anexar-mensagem-atendimento.provider";
import type { DocumentoContratual } from "@/modules/atendimento/application/ports/out/documentos-contratuais.provider";
import type {
  DocumentoEnviado,
  EnvioMensagemPort,
} from "@/modules/atendimento/application/ports/out/envio-mensagem.provider";
import type { ContatoIdentificado } from "@/modules/atendimento/application/ports/out/identificacao-contato.provider";
import type { SessaoAtendimentoPort } from "@/modules/atendimento/application/ports/out/sessao-atendimento.provider";
import type { SetoresProvider } from "@/modules/atendimento/application/ports/out/setores.provider";
import { recepcaoDesignada } from "@/modules/atendimento/application/services/recepcao-designada.service";
import { AVISO_AGUARDE } from "@/modules/atendimento/domain/services/aviso-fila.service";
import type { AppError } from "@/shared/errors/app.error";
import { EstadoInconsistenteError } from "@/shared/errors/estado-inconsistente.error";
import { ServicoExternoError } from "@/shared/errors/servico-externo.error";
import { err, ok, type Result } from "@/shared/kernel/result";
import type { SetorSlug } from "@/shared/kernel/setores";

export type Remetente = { telefone: string; chave: string; idExterno?: string };

export type Conversa = Remetente & { contato: ContatoIdentificado; texto: string };

export type Origem = Remetente & { textoDoContato: string; clienteId: string | null };

export type Encaminhamento = { resumo: string; aviso?: string; cnpj?: string; setor?: SetorSlug };

export type Documentos = {
  contrato: DocumentoContratual | null;
  alteracoes: DocumentoContratual[];
};

export function origemDe(
  { contato, telefone, chave, idExterno, texto }: Conversa,
  textoDoContato = texto,
): Origem {
  return { telefone, chave, idExterno, textoDoContato, clienteId: contato.clienteId };
}

export class CanalDaUra {
  constructor(
    private readonly envio: EnvioMensagemPort,
    private readonly sessoes: SessaoAtendimentoPort,
    private readonly atendimentos: AbrirAtendimentoPort,
    private readonly mensagens: AnexarMensagemAtendimentoPort,
    private readonly setores: SetoresProvider,
  ) {}

  async enviar(telefone: string, texto: string): Promise<Result<void, AppError>> {
    try {
      return await this.envio.enviar({ telefone, texto });
    } catch {
      return err(new ServicoExternoError("Falha ao enviar a mensagem."));
    }
  }

  async despacharDocumento(documento: DocumentoEnviado): Promise<Result<void, AppError>> {
    try {
      return await this.envio.enviarDocumento(documento);
    } catch {
      return err(new ServicoExternoError("Falha ao enviar o documento."));
    }
  }

  private async recepcao(): Promise<Result<SetorSlug, AppError>> {
    const recepcao = await recepcaoDesignada(this.setores);
    if (!recepcao.ok) return recepcao;
    return recepcao.value
      ? ok(recepcao.value)
      : err(new EstadoInconsistenteError("Não há recepção designada.", "setores"));
  }

  async encaminhar(
    { telefone, chave, idExterno, textoDoContato, clienteId }: Origem,
    {
      resumo,
      aviso: textoAviso = AVISO_RECEPCAO_SEM_CADASTRO,
      cnpj,
      setor: setorEscolhido,
    }: Encaminhamento,
  ): Promise<Result<void, AppError>> {
    const destino = setorEscolhido ? ok(setorEscolhido) : await this.recepcao();
    if (!destino.ok) return destino;
    const setor = destino.value;
    const aviso = await this.enviar(telefone, textoAviso);
    if (!aviso.ok) return aviso;
    const aberto = await this.atendimentos.execute({
      telefone,
      chave,
      clienteId,
      cnpjInformado: cnpj,
      resumo,
      setor,
      mensagens: [
        { autor: "contato", texto: textoDoContato, idExterno },
        { autor: "ura", texto: textoAviso },
      ],
    });
    if (!aberto.ok) return aberto;
    const limpa = await this.sessoes.limpar(chave);
    if (!limpa.ok) return limpa;
    const enviado = await this.enviar(telefone, AVISO_AGUARDE);
    if (!enviado.ok) return enviado;
    const registrada = await this.mensagens.execute({
      chave,
      mensagem: { autor: "ura", texto: AVISO_AGUARDE },
    });
    return registrada.ok ? ok(undefined) : registrada;
  }
}
