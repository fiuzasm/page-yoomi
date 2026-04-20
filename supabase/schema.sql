-- ============================================================
-- SCHEMA COMPLETO — Central de Sistemas Delivery
-- Execute no SQL Editor do Supabase
-- ============================================================

-- LOJA / CONFIGURAÇÕES
create table if not exists lojas (
  id uuid primary key default gen_random_uuid(),
  nome text not null,
  logo_url text,
  banner_url text,
  cor_primaria text default '#F97316',
  cor_secundaria text default '#1F2937',
  fonte text default 'Inter',
  endereco text,
  telefone text,
  whatsapp text,
  latitude numeric,
  longitude numeric,
  taxa_entrega_base numeric default 0,
  pedido_minimo numeric default 0,
  tempo_entrega_min int default 30,
  tempo_entrega_max int default 60,
  aceita_dinheiro boolean default true,
  aceita_pix boolean default true,
  aceita_cartao boolean default true,
  ativo boolean default true,
  created_at timestamptz default now()
);

-- HORÁRIOS DE FUNCIONAMENTO
create table if not exists horarios_funcionamento (
  id uuid primary key default gen_random_uuid(),
  loja_id uuid references lojas(id) on delete cascade,
  dia_semana int not null,
  hora_abertura time not null,
  hora_fechamento time not null,
  ativo boolean default true
);

-- CATEGORIAS
create table if not exists categorias (
  id uuid primary key default gen_random_uuid(),
  loja_id uuid references lojas(id) on delete cascade,
  nome text not null,
  descricao text,
  imagem_url text,
  ordem int default 0,
  ativo boolean default true,
  created_at timestamptz default now()
);

-- PRODUTOS
create table if not exists produtos (
  id uuid primary key default gen_random_uuid(),
  loja_id uuid references lojas(id) on delete cascade,
  categoria_id uuid references categorias(id) on delete set null,
  nome text not null,
  descricao text,
  preco numeric not null,
  preco_custo numeric default 0,
  imagem_url text,
  disponivel boolean default true,
  destaque boolean default false,
  ordem int default 0,
  tempo_preparo_min int default 15,
  created_at timestamptz default now()
);

-- GRUPOS DE ADICIONAIS
create table if not exists grupos_adicionais (
  id uuid primary key default gen_random_uuid(),
  loja_id uuid references lojas(id) on delete cascade,
  nome text not null,
  obrigatorio boolean default false,
  min_escolhas int default 0,
  max_escolhas int default 1,
  ordem int default 0
);

-- ITENS DE ADICIONAIS
create table if not exists itens_adicionais (
  id uuid primary key default gen_random_uuid(),
  grupo_id uuid references grupos_adicionais(id) on delete cascade,
  nome text not null,
  preco numeric default 0,
  disponivel boolean default true,
  ordem int default 0
);

-- RELAÇÃO PRODUTO x GRUPOS
create table if not exists produto_grupos_adicionais (
  produto_id uuid references produtos(id) on delete cascade,
  grupo_id uuid references grupos_adicionais(id) on delete cascade,
  primary key (produto_id, grupo_id)
);

-- CLIENTES
create table if not exists clientes (
  id uuid primary key default gen_random_uuid(),
  loja_id uuid references lojas(id) on delete cascade,
  nome text not null,
  telefone text not null,
  email text,
  cpf text,
  data_nascimento date,
  total_pedidos int default 0,
  total_gasto numeric default 0,
  pontos_fidelidade int default 0,
  nivel_fidelidade text default 'bronze',
  bloqueado boolean default false,
  created_at timestamptz default now()
);

-- ENDEREÇOS DOS CLIENTES
create table if not exists enderecos_clientes (
  id uuid primary key default gen_random_uuid(),
  cliente_id uuid references clientes(id) on delete cascade,
  cep text,
  logradouro text,
  numero text,
  complemento text,
  bairro text,
  cidade text,
  estado text,
  latitude numeric,
  longitude numeric,
  apelido text,
  principal boolean default false
);

-- CUPONS
create table if not exists cupons (
  id uuid primary key default gen_random_uuid(),
  loja_id uuid references lojas(id) on delete cascade,
  codigo text not null unique,
  tipo text not null,
  valor numeric not null,
  valor_minimo_pedido numeric default 0,
  limite_uso int,
  uso_por_cliente int default 1,
  usos_realizados int default 0,
  validade_inicio timestamptz,
  validade_fim timestamptz,
  ativo boolean default true,
  created_at timestamptz default now()
);

-- PEDIDOS
create table if not exists pedidos (
  id uuid primary key default gen_random_uuid(),
  loja_id uuid references lojas(id) on delete cascade,
  cliente_id uuid references clientes(id) on delete set null,
  numero_pedido serial,
  status text default 'pendente',
  tipo text default 'delivery',
  subtotal numeric not null,
  taxa_entrega numeric default 0,
  desconto numeric default 0,
  total numeric not null,
  forma_pagamento text,
  troco_para numeric,
  cupom_id uuid references cupons(id) on delete set null,
  observacoes text,
  motivo_cancelamento text,
  tempo_estimado_min int,
  endereco_entrega jsonb,
  agendado_para timestamptz,
  aceito_em timestamptz,
  preparo_iniciado_em timestamptz,
  pronto_em timestamptz,
  saiu_entrega_em timestamptz,
  entregue_em timestamptz,
  cancelado_em timestamptz,
  created_at timestamptz default now()
);

-- ITENS DO PEDIDO
create table if not exists itens_pedido (
  id uuid primary key default gen_random_uuid(),
  pedido_id uuid references pedidos(id) on delete cascade,
  produto_id uuid references produtos(id) on delete set null,
  nome_produto text not null,
  preco_unitario numeric not null,
  quantidade int not null,
  subtotal numeric not null,
  observacoes text,
  adicionais jsonb
);

-- AVALIAÇÕES
create table if not exists avaliacoes (
  id uuid primary key default gen_random_uuid(),
  pedido_id uuid references pedidos(id) on delete cascade,
  cliente_id uuid references clientes(id) on delete set null,
  nota_geral int not null check (nota_geral between 1 and 5),
  nota_entrega int check (nota_entrega between 1 and 5),
  nota_produto int check (nota_produto between 1 and 5),
  comentario text,
  created_at timestamptz default now()
);

-- ENTREGADORES
create table if not exists entregadores (
  id uuid primary key default gen_random_uuid(),
  loja_id uuid references lojas(id) on delete cascade,
  nome text not null,
  telefone text,
  veiculo text,
  placa text,
  ativo boolean default true,
  disponivel boolean default true,
  latitude_atual numeric,
  longitude_atual numeric,
  created_at timestamptz default now()
);

-- ENTREGAS
create table if not exists entregas (
  id uuid primary key default gen_random_uuid(),
  pedido_id uuid references pedidos(id) on delete cascade,
  entregador_id uuid references entregadores(id) on delete set null,
  status text default 'atribuido',
  saiu_em timestamptz,
  entregue_em timestamptz,
  foto_comprovante_url text,
  observacoes text
);

-- FUNCIONÁRIOS
create table if not exists funcionarios (
  id uuid primary key default gen_random_uuid(),
  loja_id uuid references lojas(id) on delete cascade,
  nome text not null,
  cargo text,
  pin text not null,
  salario numeric,
  ativo boolean default true,
  created_at timestamptz default now()
);

-- REGISTROS DE PONTO
create table if not exists registros_ponto (
  id uuid primary key default gen_random_uuid(),
  funcionario_id uuid references funcionarios(id) on delete cascade,
  tipo text not null,
  timestamp timestamptz default now(),
  observacao text
);

-- CAIXAS
create table if not exists caixas (
  id uuid primary key default gen_random_uuid(),
  loja_id uuid references lojas(id) on delete cascade,
  funcionario_id uuid references funcionarios(id) on delete set null,
  status text default 'aberto',
  valor_abertura numeric default 0,
  valor_fechamento numeric,
  total_dinheiro numeric default 0,
  total_pix numeric default 0,
  total_cartao numeric default 0,
  total_pedidos int default 0,
  observacoes text,
  aberto_em timestamptz default now(),
  fechado_em timestamptz
);

-- CONTAS A PAGAR
create table if not exists contas_pagar (
  id uuid primary key default gen_random_uuid(),
  loja_id uuid references lojas(id) on delete cascade,
  descricao text not null,
  fornecedor text,
  categoria text,
  valor numeric not null,
  vencimento date not null,
  status text default 'pendente',
  pago_em date,
  valor_pago numeric,
  comprovante_url text,
  recorrente boolean default false,
  created_at timestamptz default now()
);

-- LOCAIS DE ENTREGA
create table if not exists locais_entrega (
  id uuid primary key default gen_random_uuid(),
  loja_id uuid references lojas(id) on delete cascade,
  tipo text default 'bairro',
  nome text,
  bairro text,
  cidade text,
  raio_km numeric,
  taxa numeric not null,
  tempo_estimado_min int default 30,
  ativo boolean default true
);

-- CAMPANHAS
create table if not exists campanhas (
  id uuid primary key default gen_random_uuid(),
  loja_id uuid references lojas(id) on delete cascade,
  nome text not null,
  tipo text,
  mensagem text,
  segmento text,
  status text default 'rascunho',
  agendado_para timestamptz,
  enviado_em timestamptz,
  total_enviados int default 0,
  created_at timestamptz default now()
);

-- TEMPLATES WHATSAPP
create table if not exists templates_whatsapp (
  id uuid primary key default gen_random_uuid(),
  loja_id uuid references lojas(id) on delete cascade,
  nome text not null,
  evento text,
  mensagem text not null,
  ativo boolean default true
);

-- ============================================================
-- ROW LEVEL SECURITY (RLS)
-- ============================================================

alter table lojas enable row level security;
alter table categorias enable row level security;
alter table produtos enable row level security;
alter table pedidos enable row level security;
alter table itens_pedido enable row level security;
alter table clientes enable row level security;
alter table cupons enable row level security;
alter table funcionarios enable row level security;
alter table registros_ponto enable row level security;
alter table contas_pagar enable row level security;
alter table entregadores enable row level security;
alter table entregas enable row level security;

-- Políticas permissivas para anon (cardápio público)
create policy "Lojas públicas são visíveis" on lojas for select using (ativo = true);
create policy "Categorias públicas" on categorias for select using (ativo = true);
create policy "Produtos públicos" on produtos for select using (disponivel = true);

-- Pedidos: anon pode inserir (fazer pedido), autenticado vê todos
create policy "Anon pode fazer pedido" on pedidos for insert with check (true);
create policy "Autenticado vê pedidos" on pedidos for select using (auth.role() = 'authenticated');
create policy "Autenticado atualiza pedidos" on pedidos for update using (auth.role() = 'authenticated');

-- Itens do pedido: anon pode inserir
create policy "Anon pode inserir itens" on itens_pedido for insert with check (true);
create policy "Autenticado vê itens" on itens_pedido for select using (auth.role() = 'authenticated');

-- Clientes: anon pode inserir, autenticado vê tudo
create policy "Anon pode criar cliente" on clientes for insert with check (true);
create policy "Autenticado vê clientes" on clientes for select using (auth.role() = 'authenticated');
create policy "Autenticado atualiza cliente" on clientes for update using (auth.role() = 'authenticated');

-- Demais tabelas: apenas autenticados
create policy "Autenticado gerencia cupons" on cupons for all using (auth.role() = 'authenticated');
create policy "Autenticado gerencia funcionarios" on funcionarios for all using (auth.role() = 'authenticated');
create policy "Autenticado gerencia ponto" on registros_ponto for all using (auth.role() = 'authenticated');
create policy "Autenticado gerencia contas" on contas_pagar for all using (auth.role() = 'authenticated');
create policy "Autenticado gerencia entregadores" on entregadores for all using (auth.role() = 'authenticated');
create policy "Autenticado gerencia entregas" on entregas for all using (auth.role() = 'authenticated');

-- ============================================================
-- ÍNDICES
-- ============================================================
create index if not exists idx_pedidos_status on pedidos(status);
create index if not exists idx_pedidos_created_at on pedidos(created_at);
create index if not exists idx_pedidos_loja on pedidos(loja_id);
create index if not exists idx_produtos_categoria on produtos(categoria_id);
create index if not exists idx_itens_pedido_pedido on itens_pedido(pedido_id);

-- ============================================================
-- DADOS DE EXEMPLO (opcional — remova em produção)
-- ============================================================
insert into lojas (nome, cor_primaria, taxa_entrega_base, pedido_minimo, tempo_entrega_min, tempo_entrega_max)
values ('Meu Restaurante', '#F97316', 5.00, 20.00, 30, 60)
on conflict do nothing;
