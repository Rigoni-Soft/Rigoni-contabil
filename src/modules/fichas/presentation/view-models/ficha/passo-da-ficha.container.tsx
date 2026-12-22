"use client";

import { AvisoDeStatus } from "@/presentation/components/atoms/aviso-de-status.component";
import { Caixa, Pilha } from "@/presentation/components/atoms/caixa.component";
import { NavegacaoDoPasso } from "@/presentation/components/molecules/navegacao-do-passo.component";
import { PassoAtividade } from "@/presentation/components/organisms/passo-atividade.component";
import { PassoContatos } from "@/presentation/components/organisms/passo-contatos.component";
import { PassoDocumentos } from "@/presentation/components/organisms/passo-documentos.component";
import { PassoEmpresa } from "@/presentation/components/organisms/passo-empresa.component";
import { PassoEndereco } from "@/presentation/components/organisms/passo-endereco.component";
import { PassoImovel } from "@/presentation/components/organisms/passo-imovel.component";
import { PassoSocios } from "@/presentation/components/organisms/passo-socios.component";
import { PassoTransferencia } from "@/presentation/components/organisms/passo-transferencia.component";
import { PassoValores } from "@/presentation/components/organisms/passo-valores.component";
import { PendenciasDaFicha } from "@/presentation/components/organisms/pendencias-da-ficha.component";

import { ACEITAR_DOCUMENTO } from "./documentos.presenter";
import { useFichaDoContexto } from "./ficha.context";
import {
  exibicaoDaTransferencia,
  PORTES,
  REGIMES_DA_FICHA,
  SITUACOES_DO_CORPO_DE_BOMBEIROS,
  TIPOS_DE_IMOVEL,
  type PassoDoAssistente,
} from "./ficha.presenter";

export function PassoDaFichaContainer() {
  const ficha = useFichaDoContexto();
  const { dados, mudar, passoAtual } = ficha;
  const revisao = ficha.ehRevisao;

  if (ficha.comOAdm) {
    return (
      <AvisoDeStatus
        tipo="atencao"
        legivel
        texto="O formulário está com o ADM para correção. Ele volta a aparecer aqui quando for reenviado."
      />
    );
  }

  if (ficha.comOProspect) {
    return (
      <AvisoDeStatus
        tipo="atencao"
        legivel
        texto={
          ficha.acoes.gerenciarLink
            ? "O formulário está com o prospect. Para preenchê-lo aqui, revogue o link."
            : "O formulário está com o prospect."
        }
      />
    );
  }

  return (
    <Pilha espaco={4}>
      {!revisao ? (
        <Caixa como="fieldset" disabled={!ficha.podeEditar} className="min-w-0">
          {passoAtual === "empresa" && ficha.tipo === "transferencia" && (
            <PassoTransferencia
              valores={dados.empresa}
              exibicao={exibicaoDaTransferencia(dados.empresa)}
              regimes={REGIMES_DA_FICHA}
              portes={PORTES}
              erros={ficha.errosDaEmpresa}
              aoSair={ficha.aoSairDoCampo}
              aoMudar={(parcial) => mudar("empresa", parcial)}
            />
          )}
          {passoAtual === "empresa" && ficha.tipo !== "transferencia" && (
            <PassoEmpresa
              alteracao={ficha.tipo === "alteracao"}
              valores={dados.empresa}
              regimes={REGIMES_DA_FICHA}
              portes={PORTES}
              erros={ficha.errosDaEmpresa}
              aoSair={ficha.aoSairDoCampo}
              aoMudar={(parcial) => mudar("empresa", parcial)}
            />
          )}
          {passoAtual === "atividade" && <PassoAtividade {...ficha.atividades} />}
          {passoAtual === "endereco" && (
            <PassoEndereco
              valores={dados.endereco}
              buscandoCep={ficha.buscandoCep}
              avisoDoCep={ficha.avisoDoCep}
              aoMudar={(parcial) => mudar("endereco", parcial)}
              aoBuscarCep={() => void ficha.buscarCep()}
            />
          )}
          {passoAtual === "imovel" && (
            <PassoImovel
              valores={dados.imovel}
              tiposDeImovel={TIPOS_DE_IMOVEL}
              situacoesDoCorpoDeBombeiros={SITUACOES_DO_CORPO_DE_BOMBEIROS}
              aoMudar={(parcial) => mudar("imovel", parcial)}
            />
          )}
          {passoAtual === "contatos" && (
            <PassoContatos
              valores={dados.contatos}
              aoMudar={(contatos) => mudar("contatos", { contatos })}
            />
          )}
          {passoAtual === "socios" && (
            <PassoSocios
              valores={dados.socios}
              aoMudar={(socios) => mudar("socios", { socios })}
              documentos={{
                grupos: ficha.documentos.gruposDosSocios,
                aceitar: ACEITAR_DOCUMENTO,
                ocupado: ficha.documentos.ocupado,
                erro: ficha.documentos.erro,
              }}
            />
          )}
          {passoAtual === "documentos" && (
            <PassoDocumentos
              grupos={ficha.documentos.grupos}
              avulso={ficha.documentos.avulso}
              ocupado={ficha.documentos.ocupado}
              erro={ficha.documentos.erro}
              aceitar={ACEITAR_DOCUMENTO}
              valores={dados.documentos}
              aoMudar={(parcial) => mudar("documentos", parcial)}
            />
          )}
          {passoAtual === "valores" && (
            <PassoValores
              valores={dados.valores}
              aoMudar={(parcial) => mudar("valores", parcial)}
            />
          )}
        </Caixa>
      ) : (
        <PendenciasDaFicha
          pendencias={ficha.pendencias}
          enviada={ficha.enviadaAgora}
          instrucao={ficha.enviada ? "Confira o que falta." : undefined}
          aoIrParaPasso={(passoId) => void ficha.irPara(passoId as PassoDoAssistente)}
        />
      )}
      {ficha.erro && <AvisoDeStatus tipo="erro" legivel texto={ficha.erro} />}
      <NavegacaoDoPasso
        aoVoltar={ficha.aoVoltar}
        aoAvancar={ficha.aoAvancar}
        aoEnviar={
          revisao && ficha.podeEnviarDaqui && !ficha.acoes.confirmar
            ? () => void ficha.enviar()
            : undefined
        }
        rotuloDoEnviar={ficha.enviaAoAdm ? "Enviar ao ADM" : "Enviar ao Admin"}
        podeEnviar={ficha.podeEnviar}
        enviando={ficha.enviando}
        salvando={ficha.salvando}
      />
    </Pilha>
  );
}
