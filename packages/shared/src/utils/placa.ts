// Antiga: ABC1234. Mercosul: ABC1D23. A única diferença é o 5º caractere, número na antiga e letra
// na Mercosul: por isso uma expressão só cobre as duas.
const FORMATO_PLACA = /^[A-Z]{3}[0-9][A-Z0-9][0-9]{2}$/;
const FORMATO_ANTIGO = /^[A-Z]{3}[0-9]{4}$/;

export function normalizarPlaca(texto: string): string {
  return texto.replace(/[\s-]/g, '').toUpperCase();
}

export function placaValida(texto: string): boolean {
  return FORMATO_PLACA.test(normalizarPlaca(texto));
}

export function formatarPlaca(texto: string): string {
  const placa = normalizarPlaca(texto);
  // A placa Mercosul não tem hífen.
  return FORMATO_ANTIGO.test(placa) ? `${placa.slice(0, 3)}-${placa.slice(3)}` : placa;
}
