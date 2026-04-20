// ============================================================
// TIPOS GLOBAIS — Central de Sistemas Delivery
// ============================================================

export type StatusPedido =
  | 'pendente'
  | 'aceito'
  | 'em_preparo'
  | 'pronto'
  | 'saiu_entrega'
  | 'entregue'
  | 'cancelado'

export type FormaPagamento =
  | 'dinheiro'
  | 'pix'
  | 'cartao_credito'
  | 'cartao_debito'

export type NivelFidelidade = 'bronze' | 'prata' | 'ouro'

export type TipoPedido = 'delivery' | 'retirada' | 'mesa'

export type TipoCupom = 'percentual' | 'fixo' | 'frete_gratis'

export interface Loja {
  id: string
  nome: string
  logo_url?: string
  banner_url?: string
  cor_primaria: string
  cor_secundaria: string
  fonte: string
  endereco?: string
  telefone?: string
  whatsapp?: string
  latitude?: number
  longitude?: number
  taxa_entrega_base: number
  pedido_minimo: number
  tempo_entrega_min: number
  tempo_entrega_max: number
  aceita_dinheiro: boolean
  aceita_pix: boolean
  aceita_cartao: boolean
  ativo: boolean
  created_at: string
}

export interface HorarioFuncionamento {
  id: string
  loja_id: string
  dia_semana: number
  hora_abertura: string
  hora_fechamento: string
  ativo: boolean
}

export interface Categoria {
  id: string
  loja_id: string
  nome: string
  descricao?: string
  imagem_url?: string
  ordem: number
  ativo: boolean
  created_at: string
}

export interface Produto {
  id: string
  loja_id: string
  categoria_id: string
  nome: string
  descricao?: string
  preco: number
  preco_custo: number
  imagem_url?: string
  disponivel: boolean
  destaque: boolean
  ordem: number
  tempo_preparo_min: number
  created_at: string
  categoria?: Categoria
  grupos_adicionais?: GrupoAdicional[]
}

export interface GrupoAdicional {
  id: string
  loja_id: string
  nome: string
  obrigatorio: boolean
  min_escolhas: number
  max_escolhas: number
  ordem: number
  itens?: ItemAdicional[]
}

export interface ItemAdicional {
  id: string
  grupo_id: string
  nome: string
  preco: number
  disponivel: boolean
  ordem: number
}

export interface Cliente {
  id: string
  loja_id: string
  nome: string
  telefone: string
  email?: string
  cpf?: string
  data_nascimento?: string
  total_pedidos: number
  total_gasto: number
  pontos_fidelidade: number
  nivel_fidelidade: NivelFidelidade
  bloqueado: boolean
  created_at: string
  enderecos?: EnderecoCliente[]
}

export interface EnderecoCliente {
  id: string
  cliente_id: string
  cep?: string
  logradouro?: string
  numero?: string
  complemento?: string
  bairro?: string
  cidade?: string
  estado?: string
  latitude?: number
  longitude?: number
  apelido?: string
  principal: boolean
}

export interface Cupom {
  id: string
  loja_id: string
  codigo: string
  tipo: TipoCupom
  valor: number
  valor_minimo_pedido: number
  limite_uso?: number
  uso_por_cliente: number
  usos_realizados: number
  validade_inicio?: string
  validade_fim?: string
  ativo: boolean
  created_at: string
}

export interface AdicionalPedido {
  nome: string
  preco: number
  quantidade: number
}

export interface ItemPedido {
  id: string
  pedido_id: string
  produto_id: string
  nome_produto: string
  preco_unitario: number
  quantidade: number
  subtotal: number
  observacoes?: string
  adicionais?: AdicionalPedido[]
}

export interface Pedido {
  id: string
  loja_id: string
  cliente_id?: string
  numero_pedido: number
  status: StatusPedido
  tipo: TipoPedido
  subtotal: number
  taxa_entrega: number
  desconto: number
  total: number
  forma_pagamento?: FormaPagamento
  troco_para?: number
  cupom_id?: string
  observacoes?: string
  motivo_cancelamento?: string
  tempo_estimado_min?: number
  endereco_entrega?: EnderecoCliente
  agendado_para?: string
  aceito_em?: string
  preparo_iniciado_em?: string
  pronto_em?: string
  saiu_entrega_em?: string
  entregue_em?: string
  cancelado_em?: string
  created_at: string
  cliente?: Cliente
  itens?: ItemPedido[]
  cupom?: Cupom
}

export interface Avaliacao {
  id: string
  pedido_id: string
  cliente_id: string
  nota_geral: number
  nota_entrega?: number
  nota_produto?: number
  comentario?: string
  created_at: string
}

export interface Entregador {
  id: string
  loja_id: string
  nome: string
  telefone?: string
  veiculo?: string
  placa?: string
  ativo: boolean
  disponivel: boolean
  latitude_atual?: number
  longitude_atual?: number
  created_at: string
}

export interface Entrega {
  id: string
  pedido_id: string
  entregador_id: string
  status: 'atribuido' | 'coletado' | 'entregue'
  saiu_em?: string
  entregue_em?: string
  foto_comprovante_url?: string
  observacoes?: string
  pedido?: Pedido
  entregador?: Entregador
}

export interface Funcionario {
  id: string
  loja_id: string
  nome: string
  cargo?: string
  pin: string
  salario?: number
  ativo: boolean
  created_at: string
}

export interface RegistroPonto {
  id: string
  funcionario_id: string
  tipo: 'entrada' | 'saida'
  timestamp: string
  observacao?: string
  funcionario?: Funcionario
}

export interface Caixa {
  id: string
  loja_id: string
  funcionario_id: string
  status: 'aberto' | 'fechado'
  valor_abertura: number
  valor_fechamento?: number
  total_dinheiro: number
  total_pix: number
  total_cartao: number
  total_pedidos: number
  observacoes?: string
  aberto_em: string
  fechado_em?: string
  funcionario?: Funcionario
}

export interface ContaPagar {
  id: string
  loja_id: string
  descricao: string
  fornecedor?: string
  categoria?: string
  valor: number
  vencimento: string
  status: 'pendente' | 'pago' | 'atrasado'
  pago_em?: string
  valor_pago?: number
  comprovante_url?: string
  recorrente: boolean
  created_at: string
}

export interface LocalEntrega {
  id: string
  loja_id: string
  tipo: 'bairro' | 'raio'
  nome?: string
  bairro?: string
  cidade?: string
  raio_km?: number
  taxa: number
  tempo_estimado_min: number
  ativo: boolean
}

export interface Campanha {
  id: string
  loja_id: string
  nome: string
  tipo?: string
  mensagem?: string
  segmento?: string
  status: 'rascunho' | 'enviada' | 'agendada'
  agendado_para?: string
  enviado_em?: string
  total_enviados: number
  created_at: string
}

export interface TemplateWhatsapp {
  id: string
  loja_id: string
  nome: string
  evento: string
  mensagem: string
  ativo: boolean
}

// Tipos auxiliares para o carrinho
export interface ItemCarrinho {
  produto: Produto
  quantidade: number
  observacoes?: string
  adicionais: AdicionalPedido[]
  subtotal: number
}

// Métricas do dashboard
export interface MetricasDia {
  faturamento: number
  total_pedidos: number
  ticket_medio: number
  pedidos_pendentes: number
}
