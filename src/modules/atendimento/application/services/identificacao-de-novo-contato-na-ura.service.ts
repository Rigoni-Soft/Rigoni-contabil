import {
  invalidosDe,
  type EtapaIdentificacao,
} from "@/modules/atendimento/application/dtos/sessao-identificacao.dto";
import {
  AVISO_RECEPCAO_CNPJ_NAO_ENCONTRADO,
  CNPJ_INVALIDO,
  CNPJ_NAO_ENCONTRADO,
  COMANDO_MENU,
  MAX_INVALIDOS,
  PEDIDO_DE_ATENDENTE,
  PEDIR_CNPJ,
  PERGUNTA_CLIENTE,
  RESUMO_CNPJ_CADASTRADO,
  RESUMO_CNPJ_NOVO,
  RESUMO_NAO_E_CLIENTE,
  RESUMO_PEDIU_ATENDENTE,
  RESUMO_RESPOSTAS_INVALIDAS,
  SIM_OU_NAO,
} from "@/modules/atendimento/application/mensagens/textos-da-ura";
import type { MensagemRecebida } from "@/modules/atendimento/application/ports/in/receber-mensagem.provider";
import type { IdentificacaoContatoPort } from "@/modules/atendimento/application/ports/out/identificacao-contato.provider";
import type {
  SessaoAtendimento,
  SessaoAtendimentoPort,
} from "@/modules/atendimento/application/ports/out/sessao-atendimento.provider";
import type {
  CanalDaUra,
  Origem,
} from "@/modules/atendimento/application/services/canal-da-ura.service";
import type { AppError } from "@/shared/errors/app.error";
import { cnpjValido, normalizarCnpj } from "@/shared/kernel/cnpj";
import { type Result } from "@/shared/kernel/result";
import { semAcento } from "@/shared/kernel/texto";

export class IdentificacaoDeNovoContatoNaUra {
  constructor(
    private readonly contatos: IdentificacaoContatoPort,
    private readonly sessoes: SessaoAtendimentoPort,
    private readonly canal: CanalDaUra,
  ) {}

  async identificar(
    { telefone, texto: textoDoContato, id: idExterno }: MensagemRecebida,
    chave: string,
    texto: string,
    sessao: SessaoAtendimento | null,
  ): Promise<Result<void, AppError>> {
    const origem: Origem = { telefone, chave, idExterno, textoDoContato, clienteId: null };
    const etapa = texto === COMANDO_MENU ? null : sessao?.etapa;
    const textoSemAcento = semAcento(texto);

    if (texto !== COMANDO_MENU && PEDIDO_DE_ATENDENTE.test(textoSemAcento)) {
      return this.canal.encaminhar(origem, { resumo: RESUMO_PEDIU_ATENDENTE });
    }
    if (etapa === "ja_cliente") return this.responderSeEhCliente(origem, textoSemAcento, sessao);
    if (etapa === "cnpj" || etapa === "cnpj_nova_tentativa") {
      return this.receberCnpj(origem, etapa, texto, sessao);
    }
    return this.avancar(origem, "ja_cliente", PERGUNTA_CLIENTE);
  }

  private responderSeEhCliente(
    origem: Origem,
    textoSemAcento: string,
    sessao: SessaoAtendimento | null,
  ): Promise<Result<void, AppError>> {
    if (["sim", "s"].includes(textoSemAcento)) return this.avancar(origem, "cnpj", PEDIR_CNPJ);
    if (["nao", "n"].includes(textoSemAcento)) {
      return this.canal.encaminhar(origem, { resumo: RESUMO_NAO_E_CLIENTE });
    }
    return this.tratarInvalido(origem, "ja_cliente", sessao, SIM_OU_NAO);
  }

  private async receberCnpj(
    origem: Origem,
    etapa: "cnpj" | "cnpj_nova_tentativa",
    texto: string,
    sessao: SessaoAtendimento | null,
  ): Promise<Result<void, AppError>> {
    if (!cnpjValido(texto)) return this.tratarInvalido(origem, etapa, sessao, CNPJ_INVALIDO);
    const cnpj = normalizarCnpj(texto);
    const cadastrado = await this.contatos.cnpjCadastrado(cnpj);
    if (!cadastrado.ok) return cadastrado;
    if (cadastrado.value) {
      return this.canal.encaminhar(origem, { resumo: RESUMO_CNPJ_CADASTRADO, cnpj });
    }
    if (etapa === "cnpj") return this.avancar(origem, "cnpj_nova_tentativa", CNPJ_NAO_ENCONTRADO);
    return this.canal.encaminhar(origem, {
      resumo: RESUMO_CNPJ_NOVO,
      aviso: AVISO_RECEPCAO_CNPJ_NAO_ENCONTRADO,
      cnpj,
    });
  }

  private async tratarInvalido(
    origem: Origem,
    etapa: EtapaIdentificacao,
    sessao: SessaoAtendimento | null,
    aviso: string,
  ): Promise<Result<void, AppError>> {
    const invalidos = invalidosDe(sessao) + 1;
    if (invalidos >= MAX_INVALIDOS) {
      return this.canal.encaminhar(origem, { resumo: RESUMO_RESPOSTAS_INVALIDAS });
    }
    const salva = await this.sessoes.salvar(origem.chave, { etapa, invalidos });
    return salva.ok ? this.canal.enviar(origem.telefone, aviso) : salva;
  }

  private async avancar(
    { telefone, chave }: Origem,
    etapa: EtapaIdentificacao,
    texto: string,
  ): Promise<Result<void, AppError>> {
    const salva = await this.sessoes.salvar(chave, { etapa, invalidos: 0 });
    return salva.ok ? this.canal.enviar(telefone, texto) : salva;
  }
}
