import { SharedArray } from 'k6/data';

// Data Driven Test: a massa de buscas vem de um arquivo externo (buscas.json) e é carregada
// UMA vez, no init context, numa SharedArray. Todos os VUs leem a mesma cópia em memória,
// em vez de cada VU carregar o arquivo inteiro.
export const buscas = new SharedArray('buscas de produtos', function () {
  return JSON.parse(open('./buscas.json'));
});

export const sortearBusca = () => buscas[Math.floor(Math.random() * buscas.length)];
