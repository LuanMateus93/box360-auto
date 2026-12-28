import type { CadastroOficina } from '@box360/shared/oficina';
import type { Request, Response } from 'express';
import { cadastrarOficina } from './oficina.service';

export async function cadastrar(req: Request, res: Response) {
  // O validar já trocou o corpo pelo resultado do schema.
  const resultado = await cadastrarOficina(req.body as CadastroOficina);
  res.status(201).json(resultado);
}
