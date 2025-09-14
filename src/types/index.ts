// Database Types
export interface Profile {
  id: string;
  user_id: string;
  name: string;
  email: string;
  phone: string;
  linkedin_url: string;
  base_resume: string;
  job_preferences: JobPreferences;
  created_at: string;
  updated_at: string;
}

export interface JobPreferences {
  job_titles: string[];
  locations: string[];
  work_type: 'remote' | 'hybrid' | 'onsite' | 'any';
  experience_level: 'entry' | 'mid' | 'senior' | 'executive';
  salary_min?: number;
  salary_max?: number;
  keywords: string[];
  indian_cities: string[];
  company_size?: 'startup' | 'mid' | 'enterprise' | 'any';
  industry_preferences: string[];
}

export interface Application {
  id: string;
  user_id: string;
  job_title: string;
  company: string;
  job_url: string;
  job_description: string;
  status: ApplicationStatus;
  tailored_content?: TailoredContent;
  applied_at?: string;
  created_at: string;
  updated_at: string;
}

export type ApplicationStatus = 
  | 'found'
  | 'tailoring'
  | 'ready_to_apply'
  | 'applied'
  | 'application_failed'
  | 'rejected'
  | 'interview_scheduled'
  | 'offer_received';

export interface TailoredContent {
  professional_summary: string;
  cover_letter_body: string;
  resume_bullet_points: string[];
  match_info?: {
    work_type: string;
    location: string;
    is_indian_company: boolean;
    match_score: number;
    tailoring_context: string;
  };
}

// API Response Types
export interface GroqResponse {
  professionalSummary: string;
  coverLetterBody: string;
  resumeBulletPoints: string[];
}

// Job Search Types
export interface JobSearchResult {
  title: string;
  company: string;
  location: string;
  url: string;
  description: string;
  posted_date: string;
  salary_range?: string;
  job_type?: 'full-time' | 'part-time' | 'contract' | 'internship';
  work_type?: 'remote' | 'hybrid' | 'onsite';
  company_size?: 'startup' | 'mid' | 'enterprise';
  industry?: string;
  is_indian_company?: boolean;
}

// Inngest Event Types
export interface JobFoundEvent {
  name: 'event/job.found';
  data: {
    application_id: string;
  };
}

export interface JobReadyToApplyEvent {
  name: 'event/job.ready-to-apply';
  data: {
    application_id: string;
  };
}

// UI State Types
export interface DashboardStats {
  total_applications: number;
  pending_applications: number;
  applied_today: number;
  success_rate: number;
}

export interface ApplicationFilters {
  status?: ApplicationStatus[];
  company?: string;
  date_range?: {
    start: string;
    end: string;
  };
}
