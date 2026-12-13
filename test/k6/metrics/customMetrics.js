import { Counter, Rate, Trend } from 'k6/metrics';

// Métricas customizadas, declaradas uma única vez no init context.

// Rate de erros DA APLICAÇÃO (5xx ou falha de conexão/timeout), por endpoint.
// É a métrica do SLO de erro: separa o que é problema da API do que seria erro do script.
export const errosAplicacao = new Rate('erros_aplicacao');

// Rate de respostas 4xx, por endpoint. Nenhuma é esperada (massa e payloads válidos):
// serve para provar que o teste não enviou requisição inválida.
export const respostas4xx = new Rate('respostas_4xx');

// Tempo de ponta a ponta de uma jornada de compra CONCLUÍDA (inclui o think time), em ms.
export const jornadaCompraDuracao = new Trend('jornada_compra_duracao', true);

// Soma do tempo de resposta das requests de uma jornada concluída (sem think time), em ms.
export const jornadaCompraTempoApi = new Trend('jornada_compra_tempo_api', true);

// Rate de jornadas de compra que terminaram com o pedido criado e consultado.
export const jornadaCompraSucesso = new Rate('jornada_compra_sucesso');

// Contadores de negócio
export const pedidosCriados = new Counter('pedidos_criados');
export const usuariosCadastrados = new Counter('usuarios_cadastrados');
