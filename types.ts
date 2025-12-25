
export type LeadStatus = string; 

export type Priority = 'High' | 'Medium' | 'Low';

export interface Note {
  id: string;
  text: string;
  date: string;
  author?: string;
}

export interface Photo {
  id: string;
  name: string;
  url: string; 
  date: string;
  type: string;
}

export interface DocumentItem {
  id: string;
  name: string;
  type: 'PDF' | 'Image' | 'Contract' | 'Plan' | 'Other';
  date: string;
  size?: string;
}

export interface Material {
  id: string;
  name: string;
  supplier: string;
  status: 'Pending' | 'Ordered' | 'Received';
  cost: number;
  dateOrdered?: string;
}

export interface StockItem {
  id: string;
  name: string;
  supplier: string;
  quantity: number;
  unit: string;
  user_id?: string;
}

export interface Invoice {
  id: string;
  invoice_number: string;
  client_name: string;
  amount: number;
  status: 'Pending' | 'Paid' | 'Overdue';
  due_date: string;
  created_at?: string;
  user_id?: string;
}

export interface ActivityItem {
  id: string;
  type: 'note' | 'call' | 'email' | 'text' | 'status' | 'financial' | 'upload' | 'estimate' | 'create' | 'info';
  title: string;
  description?: string;
  date: string;
}

export interface Lead {
  id: string;
  user_id?: string;
  name: string;
  status: LeadStatus;
  pipeline_id?: string; 
  priority: Priority;
  lastContacted: string;
  age: string;
  createdAt: string;
  phone: string;
  email: string;
  source: string;
  location?: string;
  rating: number;
  value?: number;
  notes?: string;
  
  // Marketing / External Data
  campaign_name?: string;
  form_name?: string;

  // Extended Details
  address?: string;
  service?: string;
  timeline?: string;
  budget?: number;
  callAttempts?: number;
  quotedValue?: number;
  jobValue?: number;
  
  // Project Management Specifics
  materials?: Material[];
  installationDate?: string;
  installationTeam?: string; 
  visitDate?: string;
  projectStart?: string;
  projectEnd?: string;
  
  // Sales Pipeline Specifics
  nextFollowUp?: string; 

  notesList?: Note[];
  photos?: Photo[];
  documents?: DocumentItem[];
  activityLog?: ActivityItem[];
}

export interface PipelineStageConfig {
    id: LeadStatus;
    label: string;
    color: string;
}

export interface ProjectPipeline {
    id: string;
    name: string;
    stages: PipelineStageConfig[];
}

export interface ProjectCatalogItem {
    id: string;
    name: string;
    description?: string;
    default_value?: number;
    stages: PipelineStageConfig[];
}

export interface TeamMember {
    id: string;
    name: string;
    memberIds: string[]; 
}

export interface UserPermissions {
    admin: boolean; 
    pipeline: boolean; 
    projects: boolean; 
    stock: boolean;
    billing: boolean;
    calendar: boolean;
    team_settings: boolean; 
}

export interface UserProfile {
    id: string;
    full_name: string;
    email: string;
    role: string;
    permissions?: UserPermissions;
    created_at?: string;
    temp_password?: string; 
}

export interface GlobalSettings {
    id: string;
    crm_title: string;
    crm_subtitle: string;
    language?: 'en' | 'fr';
}

export interface AppSettings {
  id: string;
  user_id?: string;
  fb_page_access_token?: string;
  fb_pixel_id?: string;
  fb_app_id?: string;
  google_sheet_url?: string;
  auto_sync_enabled?: boolean;
  last_sync_at?: string;
  updated_at?: string;
  language?: 'en' | 'fr';
  
  team_members?: TeamMember[]; 
  pipeline_config?: PipelineStageConfig[]; 
  project_pipelines?: ProjectPipeline[]; 
  project_catalog?: ProjectCatalogItem[];
}

export interface StatCardProps {
  title: string;
  value: string;
  subtitle: string;
  type: 'opportunity' | 'revenue' | 'production' | 'installation';
}

export interface ColumnProps {
  status: LeadStatus;
  color: string;
  leads: Lead[];
  onMoveLead?: (id: string, newStatus: LeadStatus) => void;
}
