import { z } from 'zod';
import { normalizarPlaca, placaValida } from '../utils/placa';

export const placaSchema = z
  .string()
  .transform(normalizarPlaca)
  .refine(placaValida, { error: 'Placa inválida' });
