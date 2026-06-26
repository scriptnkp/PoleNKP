import { supabase } from './supabase'
import type { Dispatch, DispatchDetailRow } from './types'

export async function createDispatch(input: {
  responsible_person: string
  team_name?: string
  network_name?: string
  wbs?: string
  job_name?: string
  note?: string
  created_by?: string
  pole_ids: string[]
}): Promise<Dispatch> {
  const { data, error } = await supabase.rpc('create_dispatch', {
    p_responsible_person: input.responsible_person,
    p_team_name: input.team_name ?? null,
    p_network_name: input.network_name ?? null,
    p_wbs: input.wbs ?? null,
    p_job_name: input.job_name ?? null,
    p_note: input.note ?? null,
    p_created_by: input.created_by ?? null,
    p_pole_ids: input.pole_ids,
  })
  if (error) throw error
  return data as Dispatch
}

export async function listDispatches(): Promise<Dispatch[]> {
  const { data, error } = await supabase.from('dispatches').select('*').order('created_at', { ascending: false })
  if (error) throw error
  return data ?? []
}

export async function getDispatchDetail(dispatchId: string): Promise<DispatchDetailRow[]> {
  const { data, error } = await supabase.from('v_dispatch_detail').select('*').eq('dispatch_id', dispatchId)
  if (error) throw error
  return data ?? []
}

export async function listActiveDispatchItemsByStack(stackId: string): Promise<DispatchDetailRow[]> {
  // ใช้สำหรับหน้า "ส่งคืนเสา" — หาเสาที่เบิกไปแล้วยังไม่คืน จากกองที่เลือก
  const { data, error } = await supabase
    .from('v_dispatch_detail')
    .select('*')
    .eq('stack_no', stackId)
    .is('returned_at', null)
  if (error) throw error
  return data ?? []
}

export async function listActiveDispatchItems(): Promise<DispatchDetailRow[]> {
  const { data, error } = await supabase.from('v_dispatch_detail').select('*').is('returned_at', null)
  if (error) throw error
  return data ?? []
}

export async function createReturn(input: {
  pole_ids: string[]
  return_to_stack_id: string
  return_to_tier_id: string
  condition: 'good' | 'damaged'
  returned_by?: string
  note?: string
}) {
  const { data, error } = await supabase.rpc('create_return', {
    p_pole_ids: input.pole_ids,
    p_return_to_stack_id: input.return_to_stack_id,
    p_return_to_tier_id: input.return_to_tier_id,
    p_condition: input.condition,
    p_returned_by: input.returned_by ?? null,
    p_note: input.note ?? null,
  })
  if (error) throw error
  return data
}
