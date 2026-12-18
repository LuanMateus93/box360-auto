import { createCipheriv, createDecipheriv, createHmac, randomBytes } from 'node:crypto';
import { normalizarDocumento } from '@box360/shared';
import { env } from '../../config/env';

const chave = Buffer.from(env.DOCUMENTO_CHAVE, 'hex');
const chaveDeBusca = Buffer.from(env.DOCUMENTO_CHAVE_BUSCA, 'hex');

const ALGORITMO = 'aes-256-gcm';
const TAMANHO_IV = 12;
const TAMANHO_TAG = 16;

// Guarda numa string só: IV, tag e o texto cifrado, nessa ordem, em base64.
export function criptografarDocumento(documento: string): string {
  // IV novo a cada vez: repetir o IV com a mesma chave no GCM revela a diferença entre os dois
  // textos e deixa forjar a tag.
  const iv = randomBytes(TAMANHO_IV);
  const cifra = createCipheriv(ALGORITMO, chave, iv);
  const cifrado = Buffer.concat([
    cifra.update(normalizarDocumento(documento), 'utf8'),
    cifra.final(),
  ]);
  return Buffer.concat([iv, cifra.getAuthTag(), cifrado]).toString('base64');
}

export function descriptografarDocumento(guardado: string): string {
  const dados = Buffer.from(guardado, 'base64');
  const decifra = createDecipheriv(ALGORITMO, chave, dados.subarray(0, TAMANHO_IV), {
    authTagLength: TAMANHO_TAG,
  });
  decifra.setAuthTag(dados.subarray(TAMANHO_IV, TAMANHO_IV + TAMANHO_TAG));
  // O final() lança erro quando a tag não confere: texto adulterado ou chave errada.
  return Buffer.concat([
    decifra.update(dados.subarray(TAMANHO_IV + TAMANHO_TAG)),
    decifra.final(),
  ]).toString('utf8');
}

// HMAC, e não um hash comum: existem só 1 bilhão de CPFs possíveis, e sem a chave daria para
// calcular o hash de todos e descobrir cada um.
export function indiceDeBusca(documento: string): string {
  return createHmac('sha256', chaveDeBusca).update(normalizarDocumento(documento)).digest('hex');
}
