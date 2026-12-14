import { Linha, Pilha } from "@/presentation/components/atoms/caixa.component";
import { EspacadorDeRotulo } from "@/presentation/components/atoms/espacador-de-rotulo.component";
import { CampoDeTexto } from "@/presentation/components/molecules/campo-de-texto.component";
import { CartaoDoPasso } from "@/presentation/components/molecules/cartao-do-passo.component";
import { Button } from "@/presentation/components/ui/button";

export type ValoresDoPassoEndereco = {
  cep: string;
  logradouro: string;
  numero: string;
  complemento: string;
  bairro: string;
  cidade: string;
  uf: string;
};

type PassoEnderecoProps = {
  valores: ValoresDoPassoEndereco;
  buscandoCep: boolean;
  avisoDoCep?: string;
  aoMudar: (parcial: Partial<ValoresDoPassoEndereco>) => void;
  aoBuscarCep?: () => void;
};

export function PassoEndereco({
  valores,
  buscandoCep,
  avisoDoCep,
  aoMudar,
  aoBuscarCep,
}: PassoEnderecoProps) {
  return (
    <CartaoDoPasso
      titulo="Endereço"
      apoio={
        aoBuscarCep
          ? "Informe o CEP e busque: logradouro, bairro, cidade e UF vêm preenchidos."
          : "Informe o endereço onde a empresa vai funcionar."
      }
    >
      <Linha
        alinhar="inicio"
        espaco={4}
        quebra
        className="sm:col-span-2 lg:col-span-4 lg:max-w-[calc(50%-0.5rem)]"
      >
        <CampoDeTexto
          id="ficha-cep"
          rotulo="CEP"
          inputMode="numeric"
          maxLength={9}
          erro={avisoDoCep}
          className="min-w-[10rem] flex-1"
          value={valores.cep}
          onChange={(evento) => aoMudar({ cep: evento.target.value })}
          onBlur={aoBuscarCep}
        />
        {aoBuscarCep && (
          <Pilha espaco="campo" className="min-w-[10rem] flex-1">
            <EspacadorDeRotulo />
            <Button
              type="button"
              variant="outline"
              aria-disabled={buscandoCep || undefined}
              onClick={() => {
                if (!buscandoCep) aoBuscarCep();
              }}
            >
              {buscandoCep ? "Buscando…" : "Buscar CEP"}
            </Button>
          </Pilha>
        )}
      </Linha>
      <CampoDeTexto
        id="ficha-logradouro"
        rotulo="Logradouro"
        maxLength={200}
        value={valores.logradouro}
        onChange={(evento) => aoMudar({ logradouro: evento.target.value })}
        className="sm:col-span-2"
      />
      <CampoDeTexto
        id="ficha-numero"
        rotulo="Número"
        maxLength={20}
        value={valores.numero}
        onChange={(evento) => aoMudar({ numero: evento.target.value })}
      />
      <CampoDeTexto
        id="ficha-complemento"
        rotulo="Complemento"
        maxLength={100}
        value={valores.complemento}
        onChange={(evento) => aoMudar({ complemento: evento.target.value })}
      />
      <CampoDeTexto
        id="ficha-bairro"
        rotulo="Bairro"
        maxLength={100}
        value={valores.bairro}
        onChange={(evento) => aoMudar({ bairro: evento.target.value })}
      />
      <CampoDeTexto
        id="ficha-cidade"
        rotulo="Cidade"
        maxLength={100}
        value={valores.cidade}
        onChange={(evento) => aoMudar({ cidade: evento.target.value })}
      />
      <CampoDeTexto
        id="ficha-uf"
        rotulo="UF"
        maxLength={2}
        value={valores.uf}
        onChange={(evento) => aoMudar({ uf: evento.target.value.toUpperCase() })}
      />
    </CartaoDoPasso>
  );
}
