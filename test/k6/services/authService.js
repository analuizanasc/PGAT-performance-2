import http from 'k6/http';
import { check } from 'k6';
import { url, params, registrarResposta, campo } from '../utils/http.js';

export function cadastrar(cliente) {
  const endpoint = 'POST /auth/register';
  const res = http.post(url('/auth/register'), JSON.stringify(cliente), params(endpoint));
  registrarResposta(res, endpoint);
  check(res, {
    'cadastro: status 201': (r) => r.status === 201,
    'cadastro: retorna o e-mail cadastrado': (r) => campo(r, 'user.email') === cliente.email.toLowerCase(),
  });
  return res;
}

// Retorna a resposta; o token JWT (campo "token") é reaproveitado nas próximas requests.
export function login(email, password) {
  const endpoint = 'POST /auth/login';
  const res = http.post(url('/auth/login'), JSON.stringify({ email, password }), params(endpoint));
  registrarResposta(res, endpoint);
  check(res, {
    'login: status 200': (r) => r.status === 200,
    'login: retorna token': (r) => typeof campo(r, 'token') === 'string',
  });
  return res;
}

export function usuarioLogado(token, emailEsperado) {
  const endpoint = 'GET /auth/me';
  const res = http.get(url('/auth/me'), params(endpoint, token));
  registrarResposta(res, endpoint);
  check(res, {
    'me: status 200': (r) => r.status === 200,
    'me: token identifica o usuário certo': (r) => campo(r, 'user.email') === emailEsperado.toLowerCase(),
  });
  return res;
}
