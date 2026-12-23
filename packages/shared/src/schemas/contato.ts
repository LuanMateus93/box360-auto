import { z } from 'zod';
import { UFS } from '../constantes/ufs';
import { cepValido, normalizarCep } from '../utils/cep';
import { normalizarTelefone, telefoneValido } from '../utils/telefone';

// Minúsculas porque o banco compara letra por letra: sem isso, "Ana@x.com" e "ana@x.com" virariam
// duas contas.
export const emailSchema = z
  .string({ error: 'Informe o e-mail' })
  .trim()
  .toLowerCase()
  .max(254, { error: 'O e-mail pode ter no máximo 254 caracteres' })
  .pipe(z.email({ error: 'E-mail inválido' }));

export const telefoneSchema = z
  .string({ error: 'Informe o telefone' })
  .transform(normalizarTelefone)
  .refine(telefoneValido, { error: 'Telefone inválido: use o DDD e 8 ou 9 dígitos' });

export const cepSchema = z
  .string({ error: 'Informe o CEP' })
  .transform(normalizarCep)
  .refine(cepValido, { error: 'CEP inválido: são 8 dígitos' });

export const ufSchema = z
  .string({ error: 'Informe a UF' })
  .trim()
  .toUpperCase()
  .pipe(z.enum(UFS, { error: 'UF inválida' }));
