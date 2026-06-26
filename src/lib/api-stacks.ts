import { supabase } from './supabase'
import type { Stack, StackOverviewRow, StackTier, Pole, PoleGridRow } from './types'

export async function listStackOverview(params?: { yardId?: string; poleTypeId?: string }): Promise<StackOverviewRow[]> {
  let query = supabase.from('v_stack_overview').select('*').order('created_at', { ascending: false })
  if (params?.yardId) query = query.eq('yard_id', params.yardId)
  if (params?.poleTypeId) query = query.eq('pole_type_id', params.poleTypeId)
  const { data, error } = await query
  if (error) throw error
  return data ?? []
}

export async function getStackOverview(stackId: string): Promise<StackOverviewRow | null> {
  const { data, error } = await supabase.from('v_stack_overview').select('*').eq('stack_id', stackId).maybeSingle()
  if (error) throw error
  return data
}

export async function getStackTiers(stackId: string): Promise<StackTier[]> {
  const { data, error } = await supabase
    .from('stack_tiers')
    .select('*')
    .eq('stack_id', stackId)
    .order('tier_no')
  if (error) throw error
  return data ?? []
}

export async function getPoleGrid(stackId: string): Promise<PoleGridRow[]> {
  const { data, error } = await supabase
    .from('v_pole_grid')
    .select('*')
    .eq('stack_id', stackId)
    .order('tier_no', { ascending: true })
    .order('column_no', { ascending: true })
  if (error) throw error
  return data ?? []
}

export async function generateStackNo(yardId: string, poleTypeId: string, zoneCode = '00') {
  const { data, error } = await supabase.rpc('generate_stack_no', {
    p_yard_id: yardId,
    p_pole_type_id: poleTypeId,
    p_zone_code: zoneCode,
  })
  if (error) throw error
  const row = Array.isArray(data) ? data[0] : data
  return row as { stack_no: string; sequence_no: number }
}

export async function createStack(input: {
  yard_id: string
  pole_type_id: string
  zone_code: string
  columns_per_tier: number
  lat?: number | null
  lng?: number | null
  photo_url?: string | null
  note?: string | null
  created_by?: string
}): Promise<Stack> {
  const { stack_no, sequence_no } = await generateStackNo(input.yard_id, input.pole_type_id, input.zone_code)
  const { data, error } = await supabase
    .from('stacks')
    .insert({ ...input, stack_no, sequence_no })
    .select()
    .single()
  if (error) throw error
  return data as Stack
}

export async function updateStack(stackId: string, patch: Partial<Pick<Stack, 'lat' | 'lng' | 'photo_url' | 'note' | 'is_active'>>) {
  const { data, error } = await supabase.from('stacks').update(patch).eq('id', stackId).select().single()
  if (error) throw error
  return data as Stack
}

export async function addStackTier(stackId: string, columnsCount?: number): Promise<StackTier> {
  const { data, error } = await supabase.rpc('add_stack_tier', {
    p_stack_id: stackId,
    p_columns_count: columnsCount ?? null,
  })
  if (error) throw error
  return data as StackTier
}

export async function upsertPoleInline(input: {
  stack_id: string
  tier_id: string
  column_no: number
  pole_no: string
  received_from?: string
  note?: string
}): Promise<Pole> {
  const { data, error } = await supabase.rpc('upsert_pole_inline', {
    p_stack_id: input.stack_id,
    p_tier_id: input.tier_id,
    p_column_no: input.column_no,
    p_pole_no: input.pole_no,
    p_received_from: input.received_from ?? null,
    p_note: input.note ?? null,
  })
  if (error) throw error
  return data as Pole
}

export async function updatePole(poleId: string, patch: Partial<Pick<Pole, 'received_from' | 'note' | 'status' | 'pole_no'>>) {
  const { data, error } = await supabase.from('poles').update(patch).eq('id', poleId).select().single()
  if (error) throw error
  return data as Pole
}

export async function deletePole(poleId: string) {
  const { error } = await supabase.from('poles').delete().eq('id', poleId)
  if (error) throw error
}

export async function listInStockPolesByStack(stackId: string): Promise<PoleGridRow[]> {
  const { data, error } = await supabase
    .from('v_pole_grid')
    .select('*')
    .eq('stack_id', stackId)
    .eq('status', 'in_stock')
    .order('tier_no')
    .order('column_no')
  if (error) throw error
  return data ?? []
}
