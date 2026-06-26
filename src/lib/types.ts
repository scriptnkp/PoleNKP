// Types ที่ตรงกับ schema ใน Supabase (ดู /sql/*.sql)

export type PoleStatus = 'in_stock' | 'dispatched' | 'returned' | 'damaged'
export type DispatchStatus = 'dispatched' | 'partially_returned' | 'fully_returned'

export interface PoleType {
  id: string
  code: string
  name: string
  length_m: number | null
  is_active: boolean
  created_at: string
}

export interface Yard {
  id: string
  code: string
  name: string
  address: string | null
  lat: number | null
  lng: number | null
  is_active: boolean
  created_at: string
}

export interface Stack {
  id: string
  stack_no: string
  yard_id: string
  pole_type_id: string
  zone_code: string
  sequence_no: number
  columns_per_tier: number
  lat: number | null
  lng: number | null
  photo_url: string | null
  note: string | null
  is_active: boolean
  created_by: string | null
  created_at: string
  updated_at: string
}

export interface StackTier {
  id: string
  stack_id: string
  tier_no: number
  columns_count: number
  created_at: string
}

export interface Pole {
  id: string
  pole_no: string
  asset_code: string
  stack_id: string
  tier_id: string
  column_no: number
  running_no: number
  status: PoleStatus
  received_from: string | null
  note: string | null
  created_at: string
  updated_at: string
}

export interface Dispatch {
  id: string
  dispatch_no: string
  responsible_person: string
  team_name: string | null
  network_name: string | null
  wbs: string | null
  job_name: string | null
  dispatch_date: string
  status: DispatchStatus
  note: string | null
  created_by: string | null
  created_at: string
}

export interface DispatchItem {
  id: string
  dispatch_id: string
  pole_id: string
  returned_at: string | null
  created_at: string
}

export interface ReturnRecord {
  id: string
  return_no: string
  dispatch_id: string | null
  pole_id: string
  return_to_stack_id: string | null
  return_to_tier_id: string | null
  return_to_column: number | null
  condition: 'good' | 'damaged'
  returned_by: string | null
  note: string | null
  created_at: string
}

// ---- Views ----

export interface DashboardSummaryRow {
  yard_id: string
  yard_name: string
  pole_type_id: string
  pole_type_name: string
  in_stock_count: number
  dispatched_count: number
  damaged_count: number
  stack_count: number
}

export interface YardTypeSummaryRow {
  yard_id: string
  yard_name: string
  pole_type_id: string
  pole_type_name: string
  stack_count: number
  in_stock_count: number
  dispatched_count: number
  damaged_count: number
}

export interface StackOverviewRow {
  stack_id: string
  stack_no: string
  yard_id: string
  yard_name: string
  pole_type_id: string
  pole_type_name: string
  lat: number | null
  lng: number | null
  photo_url: string | null
  note: string | null
  is_active: boolean
  created_at: string
  total_poles: number
  in_stock_count: number
  dispatched_count: number
  damaged_count: number
  tier_count: number
}

export interface PoleGridRow {
  pole_id: string
  pole_no: string
  asset_code: string
  status: PoleStatus
  received_from: string | null
  note: string | null
  stack_id: string
  stack_no: string
  tier_id: string
  tier_no: number
  columns_count: number
  column_no: number
}

export interface DispatchDetailRow {
  dispatch_id: string
  dispatch_no: string
  responsible_person: string
  team_name: string | null
  network_name: string | null
  wbs: string | null
  job_name: string | null
  dispatch_date: string
  status: DispatchStatus
  created_at: string
  pole_id: string
  pole_no: string
  asset_code: string
  returned_at: string | null
  stack_no: string
  pole_type_name: string
}
