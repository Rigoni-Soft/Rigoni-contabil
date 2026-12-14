"use client";

import { AvisoDeStatus } from "@/presentation/components/atoms/aviso-de-status.component";
import { Caixa, Pilha } from "@/presentation/components/atoms/caixa.component";
import { Texto } from "@/presentation/components/atoms/texto.component";
import { NavegacaoDoPasso } from "@/presentation/components/molecules/navegacao-do-passo.component";
import { ConsentimentoLgpd } from "@/presentation/components/organisms/consentimento-lgpd.component";
import { LinkIndisponivel } from "@/presentation/components/organisms/link-indisponivel.component";
import { PassoAtividade } from "@/presentation/components/organisms/passo-atividade.component";
import { PassoContatos } from "@/presentation/components/organisms/passo-contatos.component";
import { PassoDocumentos } from "@/presentation/components/organisms/passo-documentos.component";
import { PassoEmpresa } from "@/presentation/components/organisms/passo-empresa.component";
import { PassoEndereco } from "@/presentation/components/organisms/passo-endereco.component";
import { PassoIdentificacao } from "@/presentation/components/organisms/passo-identificacao.component";
import { PassoSocios } from "@/presentation/components/organisms/passo-socios.component";
import { PendenciasDaFicha } from "@/presentation/components/organisms/pendencias-da-ficha.component";
import { RecebidoDoProspect } from "@/presentation/components/organisms/recebido-do-prospect.component";
import { ACEITAR_DOCUMENTO } from "@/modules/fichas/presentation/view-models/ficha/documentos.presenter";
import { PORTES } from "@/modules/fichas/presentation/view-models/ficha/ficha.presenter";

import type { PassoDoProspect } from "./prospect.presenter";
import { useProspect, type FichaAbertaDoProspect } from "./use-prospect.hook";

const focar = (elemento: HTMLElement | null) => elemento?.focus();

export function ProspectContainer({
  token,
  ficha,
}: {
  token: string;
  ficha: FichaAbertaDoProspect;
}) {
  const { refDoPasso, ...prospect } = useProspect(token, ficha);
  const { dados, mudar, passo } = prospect;

  if (prospect.situacao === "indisponivel") return <LinkIndisponivel ref={focar} />;
  if (prospect.situacao === "recebida") return <RecebidoDoProspect ref={focar} />;
  if (!prospect.aceitou) return <ConsentimentoLgpd {...prospect.consentimento} />;

  return (
    <Pilha espaco={4}>
      <Texto variante="apoio" role="status">
        {prospect.progresso}
      </Texto>
      <Caixa ref={refDoPasso} tabIndex={-1} className="rounded-xl">
        {passo === "identificacao" && (
          <PassoIdentificacao
            valores={prospect.identificacao}
            aoMudar={prospect.mudarIdentificacao}
            erros={prospect.errosDaIdentificacao}
            aoSair={prospect.aoSairDoCampo}
          />
        )}
        {passo === "empresa" && (
          <PassoEmpresa
            valores={dados.empresa}
            portes={PORTES}
            erros={prospect.errosDaEmpresa}
            aoSair={prospect.aoSairDoCampo}
            aoMudar={(parcial) => mudar("empresa", parcial)}
          />
        )}
        {passo === "endereco" && (
          <PassoEndereco
            valores={dados.endereco}
            buscandoCep={false}
            aoMudar={(parcial) => mudar("endereco", parcial)}
          />
        )}
        {passo === "atividade" && (
          <PassoAtividade
            {...prospect.atividades}
            apoio="Busque pelo que a empresa vai fazer. Na dúvida, deixe em branco: ajudamos depois."
          />
        )}
        {passo === "contatos" && (
          <PassoContatos
            valores={dados.contatos}
            aoMudar={(contatos) => mudar("contatos", { contatos })}
          />
        )}
        {passo === "socios" && (
          <PassoSocios
            valores={dados.socios}
            aoMudar={(socios) => mudar("socios", { socios })}
            documentos={{
              grupos: prospect.documentosDosSocios,
              aceitar: ACEITAR_DOCUMENTO,
              ocupado: prospect.ocupado,
              erro: prospect.erroDoAnexo,
            }}
          />
        )}
        {passo === "documentos" && (
          <PassoDocumentos
            grupos={prospect.documentosDaEmpresa}
            avulso={prospect.avulso}
            aceitar={ACEITAR_DOCUMENTO}
            ocupado={prospect.ocupado}
            erro={prospect.erroDoAnexo}
          />
        )}
        {prospect.ehRevisao && (
          <PendenciasDaFicha
            pendencias={prospect.pendencias}
            enviada={false}
            instrucao="Confira o que falta. Para enviar bastam o seu contato, o nome e a data da empresa."
            aoIrParaPasso={(passoId) => void prospect.irPara(passoId as PassoDoProspect)}
          />
        )}
      </Caixa>
      {prospect.erro && <AvisoDeStatus tipo="erro" legivel texto={prospect.erro} />}
      <NavegacaoDoPasso
        aoVoltar={prospect.aoVoltar}
        aoAvancar={prospect.aoAvancar}
        aoEnviar={prospect.ehRevisao ? prospect.enviar : undefined}
        podeEnviar={prospect.podeEnviar}
        enviando={prospect.enviando}
        salvando={prospect.ocupado}
      />
    </Pilha>
  );
}
