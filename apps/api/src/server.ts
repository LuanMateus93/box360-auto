// Ponto de entrada da API: liga numa porta o app montado no app.ts.
import { criarApp } from './app';

const porta = 3333; // fixa por enquanto: vira variável de ambiente na F0-3.2

criarApp().listen(porta, (erro) => {
  // No Express 5, se a porta não abrir (ex.: já está em uso), o erro chega aqui.
  // Sem este if, a API mostraria "ouvindo" mesmo sem estar no ar.
  if (erro) throw erro;
  console.log(`API ouvindo na porta ${porta}`); // provisório: vira o logger na F0-2.4
});
