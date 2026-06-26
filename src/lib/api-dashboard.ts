import { supabase } from './supabase'
import type { DashboardSummaryRow, YardTypeSummaryRow } from './types'

export async function getDashboardSummary(): Promise<DashboardSummaryRow[]> {
  const { data, error } = await supabase.from('v_dashboard_summary').select('*')
  if (error) throw error
  return data ?? []
}

export async function getYardTypeSummary(): Promise<YardTypeSummaryRow[]> {
  const { data, error } = await supabase.from('v_yard_type_summary').select('*')
  if (error) throw error
  return data ?? []
}
