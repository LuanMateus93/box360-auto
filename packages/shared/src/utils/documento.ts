const FORMATO_CPF = /^\d{11}$/;
// Desde julho de 2026, as 12 primeiras posições podem ter letras. Os dois dígitos do fim continuam números.
const FORMATO_CNPJ = /^[0-9A-Z]{12}\d{2}$/;
// "111.111.111-11" passa na conta do dígito, mas a Receita não emite documento com tudo igual.
const TODOS_IGUAIS = /^(.)\1+$/;

const PESOS_CPF = [11, 10, 9, 8, 7, 6, 5, 4, 3, 2];
const PESOS_CNPJ = [6, 5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2];

// Tira só a pontuação, e não tudo o que não é número: isso apagaria as letras do CNPJ novo.
export function normalizarDocumento(texto: string): string {
  return texto.replace(/[\s./-]/g, '').toUpperCase();
}

// A Receita manda usar o código ASCII menos 48: os números continuam valendo 0 a 9, e as letras
// valem de 17 (A) a 42 (Z). Assim a mesma conta serve para o CPF, o CNPJ antigo e o novo.
function digitoVerificador(base: string, pesos: number[]): number {
  const soma = pesos.reduce((total, peso, i) => total + (base.charCodeAt(i) - 48) * peso, 0);
  const resto = soma % 11;
  return resto < 2 ? 0 : 11 - resto;
}

function digitosConferem(documento: string, pesos: number[]): boolean {
  const base = documento.slice(0, -2);
  const primeiro = digitoVerificador(base, pesos.slice(1));
  const segundo = digitoVerificador(base + primeiro, pesos);
  return documento.endsWith(`${primeiro}${segundo}`);
}

export function cpfValido(texto: string): boolean {
  const cpf = normalizarDocumento(texto);
  return FORMATO_CPF.test(cpf) && !TODOS_IGUAIS.test(cpf) && digitosConferem(cpf, PESOS_CPF);
}

export function cnpjValido(texto: string): boolean {
  const cnpj = normalizarDocumento(texto);
  return FORMATO_CNPJ.test(cnpj) && !TODOS_IGUAIS.test(cnpj) && digitosConferem(cnpj, PESOS_CNPJ);
}

export function documentoValido(texto: string): boolean {
  return cpfValido(texto) || cnpjValido(texto);
}

export function formatarDocumento(texto: string): string {
  const documento = normalizarDocumento(texto);
  if (documento.length === 11) {
    return documento.replace(/^(.{3})(.{3})(.{3})(.{2})$/, '$1.$2.$3-$4');
  }
  if (documento.length === 14) {
    return documento.replace(/^(.{2})(.{3})(.{3})(.{4})(.{2})$/, '$1.$2.$3/$4-$5');
  }
  return documento;
}
