import { createClient } from '@supabase/supabase-js';
import type { Database } from '../types/database';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseAnonKey) {
  throw new Error('Missing Supabase environment variables');
}

export const supabase = createClient<Database>(supabaseUrl, supabaseAnonKey);

// Database helper functions
export const db = {
  // Profile operations
  async getProfile(userId: string) {
    const { data, error } = await supabase
      .from('profiles')
      .select('*')
      .eq('user_id', userId)
      .single();
    
    if (error) throw error;
    return data;
  },

  async upsertProfile(profile: Partial<Database['public']['Tables']['profiles']['Insert']>) {
    const { data, error } = await supabase
      .from('profiles')
      .upsert(profile)
      .select()
      .single();
    
    if (error) throw error;
    return data;
  },

  // Application operations
  async getApplications(userId: string, filters?: { status?: string[] }) {
    let query = supabase
      .from('applications')
      .select('*')
      .eq('user_id', userId)
      .order('created_at', { ascending: false });

    if (filters?.status) {
      query = query.in('status', filters.status);
    }

    const { data, error } = await query;
    if (error) throw error;
    return data;
  },

  async createApplication(application: Database['public']['Tables']['applications']['Insert']) {
    const { data, error } = await supabase
      .from('applications')
      .insert(application)
      .select()
      .single();
    
    if (error) throw error;
    return data;
  },

  async updateApplication(id: string, updates: Partial<Database['public']['Tables']['applications']['Update']>) {
    const { data, error } = await supabase
      .from('applications')
      .update(updates)
      .eq('id', id)
      .select()
      .single();
    
    if (error) throw error;
    return data;
  },

  async getApplicationById(id: string) {
    const { data, error } = await supabase
      .from('applications')
      .select('*')
      .eq('id', id)
      .single();
    
    if (error) throw error;
    return data;
  },

  // Dashboard stats
  async getDashboardStats(userId: string) {
    const { data: applications, error } = await supabase
      .from('applications')
      .select('status, created_at, applied_at')
      .eq('user_id', userId);

    if (error) throw error;

    const total = applications.length;
    const pending = applications.filter(app => 
      ['found', 'tailoring', 'ready_to_apply'].includes(app.status)
    ).length;
    
    const today = new Date().toISOString().split('T')[0];
    const appliedToday = applications.filter(app => 
      app.applied_at?.startsWith(today)
    ).length;

    const successful = applications.filter(app => 
      ['applied', 'interview_scheduled', 'offer_received'].includes(app.status)
    ).length;
    
    const successRate = total > 0 ? (successful / total) * 100 : 0;

    return {
      total_applications: total,
      pending_applications: pending,
      applied_today: appliedToday,
      success_rate: Math.round(successRate)
    };
  }
};
