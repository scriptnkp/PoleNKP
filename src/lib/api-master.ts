import { supabase } from './supabase'
import type { PoleType, Yard } from './types'

export async function listPoleTypes(): Promise<PoleType[]> {
  const { data, error } = await supabase
    .from('pole_types')
    .select('*')
    .eq('is_active', true)
    .order('code')
  if (error) throw error
  return data ?? []
}

export async function listYards(): Promise<Yard[]> {
  const { data, error } = await supabase
    .from('yards')
    .select('*')
    .eq('is_active', true)
    .order('code')
  if (error) throw error
  return data ?? []
}

export async function createPoleType(input: { code: string; name: string; length_m?: number }) {
  const { data, error } = await supabase.from('pole_types').insert(input).select().single()
  if (error) throw error
  return data as PoleType
}

export async function createYard(input: { code: string; name: string; address?: string; lat?: number; lng?: number }) {
  const { data, error } = await supabase.from('yards').insert(input).select().single()
  if (error) throw error
  return data as Yard
}
