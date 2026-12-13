import { sleep } from 'k6';
import { env } from '../config/env.js';

// User Think Time: pausa aleatória entre THINK_TIME_MIN e THINK_TIME_MAX segundos,
// simulando o usuário lendo a página ou decidindo a compra (apostila, seção 2.5).
export function pensar() {
  sleep(env.thinkTimeMin + Math.random() * (env.thinkTimeMax - env.thinkTimeMin));
}
