import { criarApp } from './app';

const porta = 3333; // TODO: ler da variável de ambiente

criarApp().listen(porta, (erro) => {
  // No Express 5, o erro ao abrir a porta (ex.: porta em uso) chega aqui em vez de ser lançado.
  if (erro) throw erro;
  console.log(`API ouvindo na porta ${porta}`); // TODO: trocar pelo logger
});
