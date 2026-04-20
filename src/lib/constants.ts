export const LOJA_ID_PLACEHOLDER = 'loja-demo'

export const DIAS_SEMANA = [
  'Domingo',
  'Segunda-feira',
  'Terça-feira',
  'Quarta-feira',
  'Quinta-feira',
  'Sexta-feira',
  'Sábado',
]

export const STATUS_PEDIDO_ORDEM = [
  'pendente',
  'aceito',
  'em_preparo',
  'pronto',
  'saiu_entrega',
  'entregue',
  'cancelado',
] as const

export const FORMAS_PAGAMENTO = [
  { value: 'dinheiro', label: 'Dinheiro' },
  { value: 'pix', label: 'PIX' },
  { value: 'cartao_credito', label: 'Cartão de Crédito' },
  { value: 'cartao_debito', label: 'Cartão de Débito' },
]

export const NIVEIS_FIDELIDADE = [
  { value: 'bronze', label: 'Bronze', min: 0, max: 499 },
  { value: 'prata', label: 'Prata', min: 500, max: 1499 },
  { value: 'ouro', label: 'Ouro', min: 1500, max: Infinity },
]

export const CATEGORIAS_CONTAS = [
  'Aluguel',
  'Energia',
  'Água',
  'Internet',
  'Telefone',
  'Fornecedores',
  'Salários',
  'Marketing',
  'Embalagens',
  'Outros',
]
