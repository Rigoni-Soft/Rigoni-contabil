import { AvisoDeStatus } from "@/presentation/components/atoms/aviso-de-status.component";
import { Pilha } from "@/presentation/components/atoms/caixa.component";
import { CampoDeTexto } from "@/presentation/components/molecules/campo-de-texto.component";
import { CartaoDoPasso } from "@/presentation/components/molecules/cartao-do-passo.component";
import { Button } from "@/presentation/components/ui/button";
import { Label } from "@/presentation/components/ui/label";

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
  aoBuscarCep: () => void;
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
      apoio="Informe o CEP e busque: logradouro, bairro, cidade e UF vêm preenchidos."
    >
      <CampoDeTexto
        id="ficha-cep"
        rotulo="CEP"
        inputMode="numeric"
        maxLength={9}
        value={valores.cep}
        onChange={(evento) => aoMudar({ cep: evento.target.value })}
        onBlur={aoBuscarCep}
      />
      <Pilha espaco="campo">
        <Label aria-hidden="true" className="invisible max-sm:hidden">
          &nbsp;
        </Label>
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
      {avisoDoCep && (
        <Pilha espaco={1} className="sm:col-span-2">
          <AvisoDeStatus tipo="atencao" legivel texto={avisoDoCep} />
        </Pilha>
      )}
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
