import { cn } from "@/presentation/lib/utils";

type InputProps = React.InputHTMLAttributes<HTMLInputElement> & {
  /** Valor só exibido (linha fora da edição, ator já escolhido): `readOnly` legível, sem o esmaecido de campo travado. */
  visualizacao?: boolean;
};

export function Input({ className, visualizacao, ...props }: InputProps) {
  return (
    <input
      className={cn(
        "h-9 w-full rounded-md border border-input bg-background px-3 py-2 text-base text-foreground sm:text-sm pointer-coarse:h-11",
        "placeholder:text-muted-foreground",
        "transition-colors outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background",
        "aria-invalid:border-destructive aria-invalid:focus-visible:ring-destructive",
        "read-only:cursor-not-allowed read-only:opacity-50 disabled:cursor-not-allowed disabled:opacity-50",
        visualizacao && "read-only:enabled:cursor-default read-only:enabled:opacity-100",
        className,
      )}
      {...props}
    />
  );
}
