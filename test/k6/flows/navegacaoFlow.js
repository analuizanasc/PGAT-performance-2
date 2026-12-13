import { sortearBusca } from '../data/massaDeDados.js';
import {
  listarProdutos, detalharProduto, consultarEstoque, listarCategorias,
} from '../services/catalogService.js';
import { campo } from '../utils/http.js';

// Visitante navegando no catálogo (sem login). Roda no modelo aberto:
// a taxa de chegada é que define a carga, por isso não tem sleep no fim da iteração.
export function navegacaoCatalogo({ produtosCriados }) {
  const busca = sortearBusca(); // massa de dados externa (SharedArray)
  // Cada faixa de preço da massa tem ao menos ~33 produtos por categoria: páginas 1 a 3 de 10 itens sempre têm itens.
  const pagina = 1 + Math.floor(Math.random() * 3);
  const lista = listarProdutos({
    category: busca.categoria, minPrice: busca.precoMin, maxPrice: busca.precoMax, page: pagina, limit: 10,
  });

  const itens = campo(lista, 'items') || [];
  if (itens.length > 0) {
    detalharProduto(itens[Math.floor(Math.random() * itens.length)].id);
  }

  // Reaproveita os produtos que o administrador cadastrou no setup
  if (produtosCriados.length > 0) {
    consultarEstoque(produtosCriados[Math.floor(Math.random() * produtosCriados.length)]);
  }

  listarCategorias();
}
