import { useState, useRef } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Search, ShoppingCart, Plus, Minus, Star, Clock, MapPin, X, ChevronRight } from 'lucide-react'
import { supabase } from '@/lib/supabase'
import { useCarrinho } from '@/hooks/useCarrinho'
import { formatCurrency } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { PageLoading } from '@/components/shared/LoadingSpinner'
import { CheckoutModal } from './CheckoutModal'
import type { Produto, Categoria, Loja } from '@/types'

function useProdutosPublicos() {
  return useQuery({
    queryKey: ['cardapio-publico'],
    queryFn: async () => {
      const [lojaRes, categoriasRes, produtosRes] = await Promise.all([
        supabase.from('lojas').select('*').eq('ativo', true).single(),
        supabase.from('categorias').select('*').eq('ativo', true).order('ordem'),
        supabase.from('produtos').select('*, categoria:categorias(*)').eq('disponivel', true).order('ordem'),
      ])
      return {
        loja: lojaRes.data as Loja | null,
        categorias: (categoriasRes.data ?? []) as Categoria[],
        produtos: (produtosRes.data ?? []) as Produto[],
      }
    },
  })
}

export function CardapioPage() {
  const { data, isLoading } = useProdutosPublicos()
  const [search, setSearch] = useState('')
  const [activeCategoria, setActiveCategoria] = useState<string | null>(null)
  const [showCarrinho, setShowCarrinho] = useState(false)
  const [showCheckout, setShowCheckout] = useState(false)
  const [selectedProduto, setSelectedProduto] = useState<Produto | null>(null)
  const { itens, totalItens, subtotal, addItem, removeItem, updateQuantidade } = useCarrinho()
  const categoriasRef = useRef<HTMLDivElement>(null)

  if (isLoading) return <PageLoading />

  const { loja, categorias, produtos } = data ?? { loja: null, categorias: [], produtos: [] }

  const produtosFiltrados = produtos.filter(p => {
    const matchSearch = !search || p.nome.toLowerCase().includes(search.toLowerCase())
    const matchCategoria = !activeCategoria || p.categoria_id === activeCategoria
    return matchSearch && matchCategoria
  })

  const produtosPorCategoria = categorias.map(cat => ({
    categoria: cat,
    produtos: produtosFiltrados.filter(p => p.categoria_id === cat.id),
  })).filter(g => g.produtos.length > 0)

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Banner / Header da loja */}
      <div className="relative">
        {loja?.banner_url ? (
          <img src={loja.banner_url} alt="Banner" className="w-full h-40 sm:h-56 object-cover" />
        ) : (
          <div className="w-full h-40 sm:h-56 bg-gradient-to-r from-orange-400 to-amber-500" />
        )}
        <div className="absolute inset-0 bg-black/30" />

        <div className="absolute bottom-0 left-0 right-0 p-4 sm:p-6">
          <div className="max-w-4xl mx-auto flex items-end gap-4">
            {loja?.logo_url && (
              <img src={loja.logo_url} alt="Logo" className="w-16 h-16 rounded-2xl border-4 border-white shadow-lg object-cover" />
            )}
            <div className="text-white">
              <h1 className="text-xl sm:text-2xl font-bold">{loja?.nome ?? 'Restaurante'}</h1>
              <div className="flex flex-wrap items-center gap-3 mt-1 text-sm text-white/80">
                {loja?.endereco && (
                  <span className="flex items-center gap-1">
                    <MapPin className="h-3.5 w-3.5" />
                    {loja.endereco}
                  </span>
                )}
                <span className="flex items-center gap-1">
                  <Clock className="h-3.5 w-3.5" />
                  {loja?.tempo_entrega_min}–{loja?.tempo_entrega_max} min
                </span>
                <span className="bg-green-500 text-white text-xs px-2 py-0.5 rounded-full font-medium">
                  Aberto
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Barra de busca */}
      <div className="bg-white border-b border-gray-100 sticky top-0 z-20 shadow-sm">
        <div className="max-w-4xl mx-auto px-4 py-3">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
            <Input
              placeholder="Buscar produtos..."
              value={search}
              onChange={e => setSearch(e.target.value)}
              className="pl-9"
            />
          </div>
        </div>

        {/* Categorias */}
        <div ref={categoriasRef} className="max-w-4xl mx-auto px-4 pb-3 overflow-x-auto flex gap-2 scrollbar-hide">
          <button
            onClick={() => setActiveCategoria(null)}
            className={`whitespace-nowrap px-4 py-1.5 rounded-full text-sm font-medium transition-colors ${
              !activeCategoria ? 'bg-orange-500 text-white' : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
            }`}
          >
            Todos
          </button>
          {categorias.map(cat => (
            <button
              key={cat.id}
              onClick={() => setActiveCategoria(cat.id)}
              className={`whitespace-nowrap px-4 py-1.5 rounded-full text-sm font-medium transition-colors ${
                activeCategoria === cat.id ? 'bg-orange-500 text-white' : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
              }`}
            >
              {cat.nome}
            </button>
          ))}
        </div>
      </div>

      {/* Produtos */}
      <div className="max-w-4xl mx-auto px-4 py-6 space-y-8 pb-32">
        {produtosPorCategoria.map(({ categoria, produtos: prods }) => (
          <section key={categoria.id}>
            <h2 className="text-lg font-bold text-gray-900 mb-4">{categoria.nome}</h2>
            <div className="grid sm:grid-cols-2 gap-4">
              {prods.map(produto => (
                <ProdutoCard
                  key={produto.id}
                  produto={produto}
                  onAdd={() => setSelectedProduto(produto)}
                />
              ))}
            </div>
          </section>
        ))}

        {produtosFiltrados.length === 0 && (
          <div className="text-center py-16">
            <p className="text-gray-400">Nenhum produto encontrado</p>
          </div>
        )}
      </div>

      {/* Modal de produto */}
      {selectedProduto && (
        <ProdutoModal
          produto={selectedProduto}
          onClose={() => setSelectedProduto(null)}
          onAdd={(obs, adicionais) => {
            addItem(selectedProduto, 1, obs, adicionais)
            setSelectedProduto(null)
          }}
        />
      )}

      {/* FAB do Carrinho */}
      {totalItens() > 0 && !showCarrinho && (
        <button
          onClick={() => setShowCarrinho(true)}
          className="fixed bottom-6 left-1/2 -translate-x-1/2 bg-orange-500 text-white px-6 py-3.5 rounded-2xl shadow-xl flex items-center gap-3 hover:bg-orange-600 transition-colors z-30 animate-fade-in"
        >
          <ShoppingCart className="h-5 w-5" />
          <span className="font-semibold">{totalItens()} iten{totalItens() !== 1 ? 's' : ''}</span>
          <span className="font-bold">{formatCurrency(subtotal())}</span>
        </button>
      )}

      {/* Drawer do carrinho */}
      {showCarrinho && (
        <CarrinhoDrawer
          itens={itens}
          onClose={() => setShowCarrinho(false)}
          onCheckout={() => { setShowCarrinho(false); setShowCheckout(true) }}
          onUpdateQtd={updateQuantidade}
          onRemove={removeItem}
          subtotal={subtotal()}
          taxaEntrega={loja?.taxa_entrega_base ?? 0}
        />
      )}

      {/* Checkout */}
      {showCheckout && loja && (
        <CheckoutModal
          loja={loja}
          itens={itens}
          subtotal={subtotal()}
          onClose={() => setShowCheckout(false)}
        />
      )}
    </div>
  )
}

function ProdutoCard({ produto, onAdd }: { produto: Produto; onAdd: () => void }) {
  return (
    <div
      className="bg-white rounded-2xl border border-gray-100 overflow-hidden shadow-sm hover:shadow-md transition-all cursor-pointer group"
      onClick={onAdd}
    >
      {/* Imagem */}
      <div className="relative h-40 bg-gray-100 overflow-hidden">
        {produto.imagem_url ? (
          <img
            src={produto.imagem_url}
            alt={produto.nome}
            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
          />
        ) : (
          <div className="w-full h-full flex flex-col items-center justify-center text-gray-300">
            <div className="text-4xl mb-1">🍽️</div>
            <p className="text-xs text-gray-300">Sem foto</p>
          </div>
        )}
        {produto.destaque && (
          <span className="absolute top-2 left-2 bg-amber-500 text-white text-xs font-bold px-2 py-0.5 rounded-full flex items-center gap-1">
            <Star className="h-3 w-3 fill-current" /> Destaque
          </span>
        )}
        <button
          onClick={e => { e.stopPropagation(); onAdd() }}
          className="absolute bottom-2 right-2 w-9 h-9 bg-orange-500 rounded-xl flex items-center justify-center text-white hover:bg-orange-600 transition-colors shadow-lg"
        >
          <Plus className="h-4 w-4" />
        </button>
      </div>

      {/* Info */}
      <div className="p-3">
        <h3 className="font-semibold text-gray-900 text-sm leading-snug">{produto.nome}</h3>
        {produto.descricao && (
          <p className="text-xs text-gray-400 line-clamp-1 mt-0.5">{produto.descricao}</p>
        )}
        <div className="flex items-center justify-between mt-2">
          <span className="text-base font-bold text-orange-600">{formatCurrency(produto.preco)}</span>
          {produto.tempo_preparo_min && (
            <span className="text-xs text-gray-400 flex items-center gap-1">
              <Clock className="h-3 w-3" /> {produto.tempo_preparo_min} min
            </span>
          )}
        </div>
      </div>
    </div>
  )
}

function ProdutoModal({
  produto,
  onClose,
  onAdd,
}: {
  produto: Produto
  onClose: () => void
  onAdd: (obs: string, adicionais: { nome: string; preco: number; quantidade: number }[]) => void
}) {
  const [quantidade, setQuantidade] = useState(1)
  const [observacoes, setObservacoes] = useState('')

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center">
      <div className="absolute inset-0 bg-black/50" onClick={onClose} />
      <div className="relative bg-white w-full sm:max-w-md rounded-t-3xl sm:rounded-2xl overflow-hidden shadow-2xl max-h-[90vh] overflow-y-auto animate-slide-in">
        {produto.imagem_url && (
          <img src={produto.imagem_url} alt={produto.nome} className="w-full h-48 object-cover" />
        )}
        <button onClick={onClose} className="absolute top-4 right-4 bg-white/90 p-1.5 rounded-full shadow">
          <X className="h-4 w-4" />
        </button>

        <div className="p-5">
          <h2 className="text-xl font-bold text-gray-900">{produto.nome}</h2>
          {produto.descricao && <p className="text-sm text-gray-500 mt-1">{produto.descricao}</p>}
          <p className="text-2xl font-bold text-orange-600 mt-2">{formatCurrency(produto.preco)}</p>

          <div className="mt-4">
            <label className="text-sm font-medium text-gray-700 block mb-1">Observações</label>
            <textarea
              className="w-full border border-gray-200 rounded-xl p-3 text-sm resize-none focus:outline-none focus:ring-2 focus:ring-orange-500"
              rows={2}
              placeholder="Alguma observação? (opcional)"
              value={observacoes}
              onChange={e => setObservacoes(e.target.value)}
            />
          </div>

          <div className="flex items-center justify-between mt-5">
            <div className="flex items-center gap-3">
              <button
                onClick={() => setQuantidade(Math.max(1, quantidade - 1))}
                className="w-9 h-9 rounded-xl border border-gray-200 flex items-center justify-center text-gray-600 hover:bg-gray-50"
              >
                <Minus className="h-4 w-4" />
              </button>
              <span className="font-bold text-lg w-6 text-center">{quantidade}</span>
              <button
                onClick={() => setQuantidade(quantidade + 1)}
                className="w-9 h-9 rounded-xl bg-orange-500 flex items-center justify-center text-white hover:bg-orange-600"
              >
                <Plus className="h-4 w-4" />
              </button>
            </div>
            <Button
              onClick={() => onAdd(observacoes, [])}
              className="flex-1 ml-4"
            >
              Adicionar {formatCurrency(produto.preco * quantidade)}
            </Button>
          </div>
        </div>
      </div>
    </div>
  )
}

function CarrinhoDrawer({
  itens,
  onClose,
  onCheckout,
  onUpdateQtd,
  onRemove,
  subtotal,
  taxaEntrega,
}: {
  itens: import('@/types').ItemCarrinho[]
  onClose: () => void
  onCheckout: () => void
  onUpdateQtd: (id: string, qtd: number) => void
  onRemove: (id: string) => void
  subtotal: number
  taxaEntrega: number
}) {
  const total = subtotal + taxaEntrega

  return (
    <div className="fixed inset-0 z-40 flex justify-end">
      <div className="absolute inset-0 bg-black/40" onClick={onClose} />
      <div className="relative bg-white w-full max-w-sm flex flex-col shadow-2xl animate-slide-in">
        <div className="flex items-center justify-between p-4 border-b border-gray-100">
          <h2 className="font-bold text-gray-900 flex items-center gap-2">
            <ShoppingCart className="h-5 w-5 text-orange-500" />
            Seu Carrinho
          </h2>
          <button onClick={onClose}><X className="h-5 w-5 text-gray-400" /></button>
        </div>

        <div className="flex-1 overflow-y-auto p-4 space-y-3">
          {itens.map(item => (
            <div key={item.produto.id} className="flex items-center gap-3">
              {item.produto.imagem_url && (
                <img src={item.produto.imagem_url} alt={item.produto.nome} className="w-12 h-12 rounded-xl object-cover" />
              )}
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-gray-900 truncate">{item.produto.nome}</p>
                <p className="text-xs text-orange-600 font-semibold">{formatCurrency(item.subtotal)}</p>
              </div>
              <div className="flex items-center gap-1.5">
                <button onClick={() => onUpdateQtd(item.produto.id, item.quantidade - 1)} className="w-6 h-6 rounded-full border border-gray-200 flex items-center justify-center text-gray-500 text-xs">
                  <Minus className="h-3 w-3" />
                </button>
                <span className="text-sm font-bold w-4 text-center">{item.quantidade}</span>
                <button onClick={() => onUpdateQtd(item.produto.id, item.quantidade + 1)} className="w-6 h-6 rounded-full bg-orange-500 flex items-center justify-center text-white text-xs">
                  <Plus className="h-3 w-3" />
                </button>
              </div>
            </div>
          ))}
        </div>

        <div className="border-t border-gray-100 p-4 space-y-3">
          <div className="space-y-1 text-sm">
            <div className="flex justify-between text-gray-500">
              <span>Subtotal</span>
              <span>{formatCurrency(subtotal)}</span>
            </div>
            <div className="flex justify-between text-gray-500">
              <span>Taxa de entrega</span>
              <span>{taxaEntrega === 0 ? 'Grátis' : formatCurrency(taxaEntrega)}</span>
            </div>
            <div className="flex justify-between font-bold text-gray-900 text-base">
              <span>Total</span>
              <span>{formatCurrency(total)}</span>
            </div>
          </div>
          <Button className="w-full" size="lg" onClick={onCheckout}>
            Finalizar Pedido
            <ChevronRight className="h-4 w-4" />
          </Button>
        </div>
      </div>
    </div>
  )
}
