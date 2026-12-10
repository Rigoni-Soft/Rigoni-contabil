import { AvisoDeStatus } from "@/presentation/components/atoms/aviso-de-status.component";
import { BotaoDeArquivo } from "@/presentation/components/atoms/botao-de-arquivo.component";
import { CaixaDeMarcacao } from "@/presentation/components/atoms/caixa-de-marcacao.component";
import { Caixa, Pilha } from "@/presentation/components/atoms/caixa.component";
import { ListaComDivisores } from "@/presentation/components/atoms/lista-com-divisores.component";
import { Texto } from "@/presentation/components/atoms/texto.component";
import { CampoDeTexto } from "@/presentation/components/molecules/campo-de-texto.component";
import { CartaoDoPasso } from "@/presentation/components/molecules/cartao-do-passo.component";
import {
  LinhaDeDocumento,
  type LinhaDoDocumento,
} from "@/presentation/components/molecules/linha-de-documento.component";

export type { LinhaDoDocumento };

export type GrupoDeDocumentos = { titulo: string; linhas: LinhaDoDocumento[] };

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
  valores: ValoresDoPassoDocumentos;
  aoMudar: (parcial: Partial<ValoresDoPassoDocumentos>) => void;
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
  const { tem, validade } = valores.certificadoDigital;
  const atualizarCertificado = (parcial: Partial<{ tem: boolean; validade: string }>) =>
    aoMudar({ certificadoDigital: { ...valores.certificadoDigital, ...parcial } });

  return (
    <CartaoDoPasso
      titulo="Documentos"
      apoio="Anexe PDF, DOC, DOCX, JPEG ou PNG, até 10 MB cada e 50 MB por Ficha. Documento que falta não impede o envio."
      colunas={false}
    >
      <Pilha espaco={4}>
        <Texto variante="apoio">
          Não coloque senha nem dados de acesso em documentos, no nome do documento nem nos campos
          livres.
        </Texto>
        {erro && <AvisoDeStatus tipo="erro" legivel texto={erro} />}

        {grupos.map(({ titulo, linhas }) => (
          <Pilha espaco={2} key={titulo}>
            <Texto como="h3" variante="destaque">
              {titulo}
            </Texto>
            <ListaComDivisores>
              {linhas.map((linha) => (
                <Caixa como="li" key={linha.chave}>
                  <LinhaDeDocumento linha={linha} aceitar={aceitar} ocupado={ocupado} />
                </Caixa>
              ))}
            </ListaComDivisores>
          </Pilha>
        ))}

        <Pilha espaco={2}>
          <Texto como="h3" variante="destaque">
            Outros
          </Texto>
          {avulso.linhas.length > 0 && (
            <ListaComDivisores>
              {avulso.linhas.map((linha) => (
                <Caixa como="li" key={linha.chave}>
                  <LinhaDeDocumento linha={linha} aceitar={aceitar} ocupado={ocupado} />
                </Caixa>
              ))}
            </ListaComDivisores>
          )}
          <CampoDeTexto
            id="ficha-documento-outros-rotulo"
            rotulo="Nome do documento"
            maxLength={80}
            value={avulso.rotulo}
            onChange={(evento) => avulso.aoMudarRotulo(evento.target.value)}
          />
          <BotaoDeArquivo
            id="ficha-documento-outros"
            rotulo="Anexar em Outros"
            rotuloAcessivel="Anexar documento em Outros"
            aceitar={aceitar}
            ocupado={ocupado || avulso.rotulo.trim() === ""}
            onEscolher={avulso.aoEscolher}
          />
        </Pilha>

        <Pilha espaco={2}>
          <Texto como="h3" variante="destaque">
            Certificado digital
          </Texto>
          <Texto variante="apoio">Só registramos se a empresa tem e até quando vale.</Texto>
          <CaixaDeMarcacao
            rotulo="A empresa tem certificado digital"
            checked={tem}
            onChange={(evento) => atualizarCertificado({ tem: evento.target.checked })}
          />
          {tem && (
            <CampoDeTexto
              id="ficha-certificado-validade"
              rotulo="Validade do certificado"
              type="date"
              value={validade}
              onChange={(evento) => atualizarCertificado({ validade: evento.target.value })}
            />
          )}
        </Pilha>
      </Pilha>
    </CartaoDoPasso>
  );
}
