// Variáveis de ambiente: tudo que muda entre máquinas ou execuções entra por __ENV (-e NOME=valor),
// sempre com um valor padrão para o teste rodar sem parâmetros.
const numero = (nome, padrao) => {
  const valor = __ENV[nome];
  return valor === undefined || valor === '' ? padrao : Number(valor);
};

export const env = {
  baseUrl: __ENV.BASE_URL || 'http://localhost:3000',
  adminEmail: __ENV.ADMIN_EMAIL || 'admin@ecommerce.local',
  adminPassword: __ENV.ADMIN_PASSWORD || '123456',
  senhaClientes: __ENV.SENHA_CLIENTES || 'Senha@123',

  // Workload do modelo fechado (usuários virtuais)
  vusPico: numero('VUS_PICO', 20),
  // Workload do modelo aberto (iterações iniciadas por segundo)
  taxaPico: numero('TAXA_PICO', 15),
  // Duração do platô nos dois modelos
  plato: __ENV.PLATO || '2m',

  // Think time do usuário, em segundos
  thinkTimeMin: numero('THINK_TIME_MIN', 1),
  thinkTimeMax: numero('THINK_TIME_MAX', 3),

  // Produtos criados pelo administrador no setup
  produtosSetup: numero('PRODUTOS_SETUP', 5),
};
