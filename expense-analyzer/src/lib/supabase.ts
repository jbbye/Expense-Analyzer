import { createClient } from '@supabase/supabase-js';

export type CalculationType = 'student' | 'bank';

export type SavedCalculation = {
  tracking_id: string;
  calculation_type: CalculationType;
  student_id: string | null;
  program_name: string | null;
  total_cost: number;
  calculation_data: Record<string, unknown>;
};

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseKey = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY || import.meta.env.VITE_SUPABASE_ANON_KEY;

export const supabase = supabaseUrl && supabaseKey ? createClient(supabaseUrl, supabaseKey) : null;

export const createTrackingId = (prefix: 'STU' | 'BNK') => {
  const randomPart = crypto.randomUUID().replaceAll('-', '').slice(0, 10).toUpperCase();
  return `${prefix}-${randomPart}`;
};

export async function saveCalculation(calculation: SavedCalculation) {
  if (!supabase) throw new Error('Supabase is not configured. Add the values from .env.example first.');
  const { error } = await supabase.from('calculations').insert(calculation);
  if (error) throw error;
}

export async function findCalculation(trackingId: string, type: CalculationType) {
  if (!supabase) throw new Error('Supabase is not configured. Add the values from .env.example first.');
  const { data, error } = await supabase
    .from('calculations')
    .select('tracking_id, calculation_type, student_id, program_name, total_cost, calculation_data')
    .eq('tracking_id', trackingId.trim().toUpperCase())
    .eq('calculation_type', type)
    .maybeSingle();
  if (error) throw error;
  return data as SavedCalculation | null;
}
