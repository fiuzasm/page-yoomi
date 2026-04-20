import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import type { Produto, ItemCarrinho, AdicionalPedido } from '@/types'

interface CarrinhoState {
  itens: ItemCarrinho[]
  addItem: (produto: Produto, quantidade?: number, observacoes?: string, adicionais?: AdicionalPedido[]) => void
  removeItem: (produtoId: string) => void
  updateQuantidade: (produtoId: string, quantidade: number) => void
  clearCarrinho: () => void
  subtotal: () => number
  totalItens: () => number
}

function calcSubtotal(item: ItemCarrinho): number {
  const adicionaisTotal = item.adicionais.reduce((s, a) => s + a.preco * a.quantidade, 0)
  return (item.produto.preco + adicionaisTotal) * item.quantidade
}

/** Store do carrinho de compras — persistido no localStorage. */
export const useCarrinho = create<CarrinhoState>()(
  persist(
    (set, get) => ({
      itens: [],

      addItem: (produto, quantidade = 1, observacoes, adicionais = []) => {
        set((state) => {
          const existe = state.itens.find((i) => i.produto.id === produto.id)
          if (existe) {
            return {
              itens: state.itens.map((i) =>
                i.produto.id === produto.id
                  ? { ...i, quantidade: i.quantidade + quantidade, subtotal: calcSubtotal({ ...i, quantidade: i.quantidade + quantidade }) }
                  : i
              ),
            }
          }
          const novoItem: ItemCarrinho = { produto, quantidade, observacoes, adicionais, subtotal: 0 }
          novoItem.subtotal = calcSubtotal(novoItem)
          return { itens: [...state.itens, novoItem] }
        })
      },

      removeItem: (produtoId) =>
        set((state) => ({ itens: state.itens.filter((i) => i.produto.id !== produtoId) })),

      updateQuantidade: (produtoId, quantidade) =>
        set((state) => ({
          itens:
            quantidade <= 0
              ? state.itens.filter((i) => i.produto.id !== produtoId)
              : state.itens.map((i) =>
                  i.produto.id === produtoId
                    ? { ...i, quantidade, subtotal: calcSubtotal({ ...i, quantidade }) }
                    : i
                ),
        })),

      clearCarrinho: () => set({ itens: [] }),

      subtotal: () => get().itens.reduce((s, i) => s + i.subtotal, 0),

      totalItens: () => get().itens.reduce((s, i) => s + i.quantidade, 0),
    }),
    { name: 'carrinho-storage' }
  )
)
