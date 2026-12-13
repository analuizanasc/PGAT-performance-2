import http from 'k6/http';
import { check } from 'k6';
import { url, params, registrarResposta, campo } from '../utils/http.js';

export function criarPedido(token) {
  const endpoint = 'POST /orders';
  const res = http.post(url('/orders'), null, params(endpoint, token));
  registrarResposta(res, endpoint);
  check(res, {
    'pedido: criado (201)': (r) => r.status === 201,
    'pedido: status PENDING': (r) => campo(r, 'status') === 'PENDING',
  });
  return res;
}

// pedidoEsperado: id do pedido recém-criado (se houver), que precisa aparecer na lista.
export function listarPedidos(token, pedidoEsperado) {
  const endpoint = 'GET /orders';
  const res = http.get(url('/orders'), params(endpoint, token));
  registrarResposta(res, endpoint);
  const verificacoes = {
    'pedidos: status 200': (r) => r.status === 200,
    'pedidos: retorna lista': (r) => Array.isArray(campo(r, 'items')),
  };
  if (pedidoEsperado) {
    verificacoes['pedidos: lista contém o pedido criado'] = (r) =>
      (campo(r, 'items') || []).some((p) => p.id === pedidoEsperado);
  }
  check(res, verificacoes);
  return res;
}

export function consultarPedido(token, id) {
  const endpoint = 'GET /orders/:id';
  const res = http.get(url(`/orders/${id}`), params(endpoint, token));
  registrarResposta(res, endpoint);
  check(res, {
    'pedido: consulta 200': (r) => r.status === 200,
    'pedido: id confere': (r) => campo(r, 'id') === id,
  });
  return res;
}
