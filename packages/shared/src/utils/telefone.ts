// DDD não tem zero em nenhum dos dois dígitos. Celular tem 11 dígitos e começa com 9 depois do DDD
// desde 2016; fixo tem 10 e começa com 2 a 5. Sem essa regra do fixo, o celular digitado com um
// dígito a menos, ou na forma antiga sem o 9, passaria como fixo e não tocaria.
const FORMATO_TELEFONE = /^[1-9]{2}(9\d{8}|[2-5]\d{7})$/;

export function normalizarTelefone(texto: string): string {
  return texto.replace(/\D/g, '');
}

export function telefoneValido(texto: string): boolean {
  return FORMATO_TELEFONE.test(normalizarTelefone(texto));
}

export function formatarTelefone(texto: string): string {
  const telefone = normalizarTelefone(texto);
  return telefone.replace(/^(\d{2})(\d{4,5})(\d{4})$/, '($1) $2-$3');
}
