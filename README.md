# Central de Sistemas — Delivery

Sistema completo de delivery para restaurantes e lanchonetes, construído com React + TypeScript + Supabase.

## Stack

- **Frontend:** React 18 + TypeScript + Vite
- **Estilização:** TailwindCSS v4
- **Componentes:** Radix UI (shadcn style)
- **Estado:** Zustand + TanStack Query
- **Formulários:** React Hook Form + Zod
- **Backend:** Supabase (PostgreSQL + Auth + Realtime)
- **Gráficos:** Recharts
- **Ícones:** Lucide React

## Módulos

| Rota | Acesso | Descrição |
|------|--------|-----------|
| `/cardapio` | Público | Cardápio online para clientes |
| `/login` | Público | Login administrativo |
| `/hub` | Autenticado | Central de acesso aos módulos |
| `/admin` | Autenticado | Painel administrativo completo |
| `/cozinha` | Autenticado | Painel de produção (kanban) |
| `/financeiro` | Autenticado | DRE, caixa e contas a pagar |
| `/entregas` | Autenticado | Gestão de delivery e entregadores |
| `/ponto` | Público | Sistema de ponto por PIN |

## Setup

### 1. Clone e instale

```bash
git clone <repo>
cd central-delivery
npm install
```

### 2. Configure o Supabase

1. Crie um projeto em [supabase.com](https://supabase.com)
2. Vá em **SQL Editor** e execute o arquivo `supabase/schema.sql`
3. Copie `.env.example` para `.env` e preencha as variáveis:

```bash
cp .env.example .env
```

```
VITE_SUPABASE_URL=https://seu-projeto.supabase.co
VITE_SUPABASE_ANON_KEY=sua-chave-anonima
```

### 3. Crie o primeiro usuário admin

No Supabase Dashboard → Authentication → Users → Add user

### 4. Inicie o desenvolvimento

```bash
npm run dev
```

Acesse `http://localhost:5173`

## Estrutura do Projeto

```
src/
├── app/              # Router e Providers globais
├── components/
│   ├── ui/           # Componentes base (Button, Input, etc.)
│   ├── shared/       # Componentes reutilizáveis
│   └── layouts/      # Layouts de página
├── modules/
│   ├── auth/         # Login e AuthGuard
│   ├── hub/          # Página central
│   ├── cardapio/     # Loja pública
│   ├── admin/        # Painel administrativo
│   ├── cozinha/      # Painel de produção
│   ├── financeiro/   # Módulo financeiro
│   ├── delivery/     # Logística de entregas
│   └── ponto/        # Sistema de ponto
├── hooks/            # Custom hooks
├── lib/              # Supabase, utils, constants
├── types/            # TypeScript types
└── styles/           # CSS global
```

## Build

```bash
npm run build
npm run preview
```

## Banco de Dados

O schema completo está em `supabase/schema.sql`. Execute no SQL Editor do Supabase para criar todas as tabelas, índices e políticas RLS.
