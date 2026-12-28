const FORMATO_CEP = /^\d{8}$/;

export function normalizarCep(texto: string): string {
  return texto.replace(/\D/g, '');
}

export function cepValido(texto: string): boolean {
  return FORMATO_CEP.test(normalizarCep(texto));
}

export function formatarCep(texto: string): string {
  return normalizarCep(texto).replace(/^(\d{5})(\d{3})$/, '$1-$2');
}
