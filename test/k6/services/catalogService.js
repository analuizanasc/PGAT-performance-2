import http from 'k6/http';
import { check } from 'k6';
import { url, params, registrarResposta, campo } from '../utils/http.js';

const query = (filtros) =>
  Object.entries(filtros)
    .filter(([, v]) => v !== undefined && v !== null && v !== '')
    .map(([k, v]) => `${encodeURIComponent(k)}=${encodeURIComponent(v)}`)
    .join('&');

export function listarCategorias() {
  const endpoint = 'GET /categories';
  const res = http.get(url('/categories'), params(endpoint));
  registrarResposta(res, endpoint);
  check(res, {
    'categorias: status 200': (r) => r.status === 200,
    'categorias: lista não vazia': (r) => (campo(r, 'items') || []).length > 0,
  });
  return res;
}

export function listarProdutos(filtros) {
  const endpoint = 'GET /products';
  const res = http.get(url(`/products?${query(filtros)}`), params(endpoint));
  registrarResposta(res, endpoint);
  check(res, {
    'produtos: status 200': (r) => r.status === 200,
    'produtos: resposta paginada': (r) => Array.isArray(campo(r, 'items')) && campo(r, 'page') !== undefined,
  });
  return res;
}

export function buscarProdutos(filtros) {
  const endpoint = 'GET /search/products';
  const res = http.get(url(`/search/products?${query(filtros)}`), params(endpoint));
  registrarResposta(res, endpoint);
  check(res, {
    'busca: status 200': (r) => r.status === 200,
    'busca: encontrou produtos': (r) => (campo(r, 'items') || []).length > 0,
  });
  return res;
}

export function detalharProduto(id) {
  const endpoint = 'GET /products/:id';
  const res = http.get(url(`/products/${id}`), params(endpoint));
  registrarResposta(res, endpoint);
  check(res, {
    'produto: status 200': (r) => r.status === 200,
    'produto: id confere': (r) => campo(r, 'id') === id,
  });
  return res;
}

export function consultarEstoque(id) {
  const endpoint = 'GET /products/:id/stock';
  const res = http.get(url(`/products/${id}/stock`), params(endpoint));
  registrarResposta(res, endpoint);
  check(res, {
    'estoque: status 200': (r) => r.status === 200,
    'estoque: é número': (r) => typeof campo(r, 'stock') === 'number',
  });
  return res;
}

export function criarProduto(produto, token) {
  const endpoint = 'POST /products';
  const res = http.post(url('/products'), JSON.stringify(produto), params(endpoint, token));
  registrarResposta(res, endpoint);
  check(res, {
    'criar produto: status 201': (r) => r.status === 201,
    'criar produto: nome confere': (r) => campo(r, 'name') === produto.name,
  });
  return res;
}

export function removerProduto(id, token) {
  const endpoint = 'DELETE /products/:id';
  const res = http.del(url(`/products/${id}`), null, params(endpoint, token));
  registrarResposta(res, endpoint);
  check(res, { 'remover produto: status 204': (r) => r.status === 204 });
  return res;
}
