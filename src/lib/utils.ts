import { type ClassValue, clsx } from 'clsx'
import { twMerge } from 'tailwind-merge'
import { format, formatDistance } from 'date-fns'
import { ptBR } from 'date-fns/locale'

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

export function formatCurrency(value: number): string {
  return new Intl.NumberFormat('pt-BR', {
    style: 'currency',
    currency: 'BRL',
  }).format(value)
}

export function formatDate(date: string | Date, fmt = 'dd/MM/yyyy HH:mm'): string {
  return format(new Date(date), fmt, { locale: ptBR })
}

export function formatRelative(date: string | Date): string {
  return formatDistance(new Date(date), new Date(), { addSuffix: true, locale: ptBR })
}

export function statusLabel(status: string): string {
  const labels: Record<string, string> = {
    pendente: 'Pendente',
    aceito: 'Aceito',
    em_preparo: 'Em Preparo',
    pronto: 'Pronto',
    saiu_entrega: 'Saiu p/ Entrega',
    entregue: 'Entregue',
    cancelado: 'Cancelado',
  }
  return labels[status] ?? status
}

export function statusColor(status: string): string {
  const colors: Record<string, string> = {
    pendente: 'bg-yellow-100 text-yellow-800',
    aceito: 'bg-blue-100 text-blue-800',
    em_preparo: 'bg-orange-100 text-orange-800',
    pronto: 'bg-purple-100 text-purple-800',
    saiu_entrega: 'bg-indigo-100 text-indigo-800',
    entregue: 'bg-green-100 text-green-800',
    cancelado: 'bg-red-100 text-red-800',
  }
  return colors[status] ?? 'bg-gray-100 text-gray-800'
}

export function nivelFidelidadeColor(nivel: string): string {
  const colors: Record<string, string> = {
    bronze: 'text-amber-700',
    prata: 'text-gray-500',
    ouro: 'text-yellow-500',
  }
  return colors[nivel] ?? 'text-gray-500'
}

export function elapsedMinutes(from: string | Date): number {
  return Math.floor((Date.now() - new Date(from).getTime()) / 60000)
}

export function maskPhone(value: string): string {
  return value
    .replace(/\D/g, '')
    .replace(/^(\d{2})(\d)/, '($1) $2')
    .replace(/(\d{5})(\d)/, '$1-$2')
    .slice(0, 15)
}

export function maskCep(value: string): string {
  return value.replace(/\D/g, '').replace(/(\d{5})(\d)/, '$1-$2').slice(0, 9)
}

export async function fetchCep(cep: string) {
  const clean = cep.replace(/\D/g, '')
  if (clean.length !== 8) return null
  const res = await fetch(`https://viacep.com.br/ws/${clean}/json/`)
  if (!res.ok) return null
  const data = await res.json()
  if (data.erro) return null
  return data
}
