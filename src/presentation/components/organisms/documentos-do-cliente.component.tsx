import { AvisoDeStatus } from "@/presentation/components/atoms/aviso-de-status.component";
import { BotaoDeArquivo } from "@/presentation/components/atoms/botao-de-arquivo.component";
import { Pilha } from "@/presentation/components/atoms/caixa.component";
import { Texto } from "@/presentation/components/atoms/texto.component";
import {
  AnexarAlteracaoContratualDoCliente,
  type AlteracaoContratualParaAnexar,
} from "@/presentation/components/molecules/anexar-alteracao-contratual-do-cliente.component";
import { CampoDeTexto } from "@/presentation/components/molecules/campo-de-texto.component";
import { GrupoDeDocumentos } from "@/presentation/components/molecules/grupo-de-documentos.component";

type NovoDocumentoAvulso = {
  rotulo: string;
  aoMudarRotulo: (rotulo: string) => void;
  aoEscolher: (arquivo: File) => void;
};

type DocumentosDoClienteProps = {
  grupos: GrupoDeDocumentos[];
  avulso?: NovoDocumentoAvulso;
  alteracao?: AlteracaoContratualParaAnexar;
  aceitar: string;
  ocupado: boolean;
  erro?: string;
};

export function DocumentosDoCliente({
  grupos,
  avulso,
  alteracao,
  aceitar,
  ocupado,
  erro,
}: DocumentosDoClienteProps) {
  return (
    <Pilha espaco={4} como="section" aria-labelledby="documentos-do-cliente">
      <Pilha espaco={1}>
        <Texto como="h2" variante="subtela" id="documentos-do-cliente">
          Documentos
        </Texto>
        <Texto variante="apoio">
          Anexar de novo cria uma nova versão: a anterior fica no histórico e nada se apaga. Não
          coloque senha nem dados de acesso em documentos.
        </Texto>
      </Pilha>
      {erro && <AvisoDeStatus tipo="erro" legivel texto={erro} />}
      {grupos.length === 0 && !avulso && !alteracao && (
        <Texto variante="apoio">Nenhum documento disponível.</Texto>
      )}
      {grupos.map((grupo) => (
        <GrupoDeDocumentos key={grupo.titulo} {...grupo} aceitar={aceitar} ocupado={ocupado} />
      ))}
      {alteracao && (
        <AnexarAlteracaoContratualDoCliente {...alteracao} aceitar={aceitar} ocupado={ocupado} />
      )}
      {avulso && (
        <Pilha espaco={2}>
          <Texto como="h3" variante="destaque">
            Outro documento
          </Texto>
          <CampoDeTexto
            id="cliente-documento-outros-rotulo"
            rotulo="Nome do novo documento"
            obrigatorio
            maxLength={80}
            ajuda={
              avulso.rotulo.trim() === "" ? "Preencha o nome para anexar em Outros." : undefined
            }
            value={avulso.rotulo}
            onChange={(evento) => avulso.aoMudarRotulo(evento.target.value)}
          />
          <BotaoDeArquivo
            id="cliente-documento-outros"
            rotulo="Anexar em Outros"
            rotuloAcessivel="Anexar documento em Outros"
            descritoPor={
              avulso.rotulo.trim() === "" ? "cliente-documento-outros-rotulo-ajuda" : undefined
            }
            aceitar={aceitar}
            ocupado={ocupado || avulso.rotulo.trim() === ""}
            onEscolher={avulso.aoEscolher}
          />
        </Pilha>
      )}
    </Pilha>
  );
}
