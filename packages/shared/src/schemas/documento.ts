import { z } from 'zod';
import { documentoValido, normalizarDocumento } from '../utils/documento';

// Um schema só para os dois: a oficina e o cliente podem ser pessoa física ou empresa.
export const documentoSchema = z
  .string()
  .transform(normalizarDocumento)
  .refine(documentoValido, { error: 'CPF ou CNPJ inválido' });
