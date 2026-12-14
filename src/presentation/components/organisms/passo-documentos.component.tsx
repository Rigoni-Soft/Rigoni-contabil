import { AvisoDeStatus } from "@/presentation/components/atoms/aviso-de-status.component";
import { BotaoDeArquivo } from "@/presentation/components/atoms/botao-de-arquivo.component";
import { CaixaDeMarcacao } from "@/presentation/components/atoms/caixa-de-marcacao.component";
import { Pilha } from "@/presentation/components/atoms/caixa.component";
import { Texto } from "@/presentation/components/atoms/texto.component";
import { CampoDeTexto } from "@/presentation/components/molecules/campo-de-texto.component";
import { CartaoDoPasso } from "@/presentation/components/molecules/cartao-do-passo.component";
import { GrupoDeDocumentos } from "@/presentation/components/molecules/grupo-de-documentos.component";
import type { LinhaDoDocumento } from "@/presentation/components/molecules/linha-de-documento.component";

export type ValoresDoPassoDocumentos = {
  certificadoDigital: { tem: boolean; validade: string };
};

type NovoDocumentoAvulso = {
  linhas: LinhaDoDocumento[];
  rotulo: string;
  aoMudarRotulo: (rotulo: string) => void;
  aoEscolher: (arquivo: File) => void;
};

type PassoDocumentosProps = {
  grupos: GrupoDeDocumentos[];
  avulso: NovoDocumentoAvulso;
  valores?: ValoresDoPassoDocumentos;
  aoMudar?: (parcial: Partial<ValoresDoPassoDocumentos>) => void;
  aceitar: string;
  ocupado: boolean;
  erro?: string;
};

export function PassoDocumentos({
  grupos,
  avulso,
  valores,
  aoMudar,
  aceitar,
  ocupado,
  erro,
}: PassoDocumentosProps) {
  const certificado = valores?.certificadoDigital;
  const atualizarCertificado = (parcial: Partial<{ tem: boolean; validade: string }>) =>
    certificado && aoMudar?.({ certificadoDigital: { ...certificado, ...parcial } });

  return (
    <CartaoDoPasso
      titulo="Documentos"
      apoio="Anexe PDF, DOC, DOCX, JPEG ou PNG, até 10 MB cada e 50 MB por formulário. Documento que falta não impede o envio."
      colunas={false}
    >
      <Pilha espaco={4}>
        <Texto variante="apoio">
          Não coloque senha nem dados de acesso em documentos, no nome do documento nem nos campos
          livres.
        </Texto>
        {erro && <AvisoDeStatus tipo="erro" legivel texto={erro} />}

        {grupos.map((grupo) => (
          <GrupoDeDocumentos key={grupo.titulo} {...grupo} aceitar={aceitar} ocupado={ocupado} />
        ))}

        <GrupoDeDocumentos
          titulo="Outros"
          linhas={avulso.linhas}
          aceitar={aceitar}
          ocupado={ocupado}
        >
          <CampoDeTexto
            id="ficha-documento-outros-rotulo"
            rotulo="Nome do documento"
            obrigatorio
            ajuda={avulso.rotulo.trim() === "" ? "Preencha o nome para anexar." : undefined}
            maxLength={80}
            value={avulso.rotulo}
            onChange={(evento) => avulso.aoMudarRotulo(evento.target.value)}
          />
          <BotaoDeArquivo
            id="ficha-documento-outros"
            rotulo="Anexar em Outros"
            rotuloAcessivel="Anexar documento em Outros"
            descritoPor={
              avulso.rotulo.trim() === "" ? "ficha-documento-outros-rotulo-ajuda" : undefined
            }
            aceitar={aceitar}
            ocupado={ocupado || avulso.rotulo.trim() === ""}
            onEscolher={avulso.aoEscolher}
          />
        </GrupoDeDocumentos>

        {certificado && (
          <Pilha espaco={2}>
            <Texto como="h3" variante="destaque">
              Certificado digital
            </Texto>
            <Texto variante="apoio">Só registramos se a empresa tem e até quando vale.</Texto>
            <CaixaDeMarcacao
              rotulo="A empresa tem certificado digital"
              checked={certificado.tem}
              onChange={(evento) => atualizarCertificado({ tem: evento.target.checked })}
            />
            {certificado.tem && (
              <CampoDeTexto
                id="ficha-certificado-validade"
                rotulo="Validade do certificado"
                type="date"
                value={certificado.validade}
                onChange={(evento) => atualizarCertificado({ validade: evento.target.value })}
              />
            )}
          </Pilha>
        )}
      </Pilha>
    </CartaoDoPasso>
  );
}
