
export type LeadStatus = string; 
// was strict union, now string to allow dynamic statuses from settings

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
  pipeline_id?: string; // Links to a specific Project Pipeline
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
  installationTeam?: string; // ID of the team
  visitDate?: string;
  projectStart?: string;
  projectEnd?: string;
  
  // Sales Pipeline Specifics
  nextFollowUp?: string; // New field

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

export interface TeamMember {
    id: string;
    name: string;
    memberIds: string[]; // IDs of profiles assigned to this team
}

export interface UserPermissions {
    admin: boolean; // Can access Partner Management & General Settings
    pipeline: boolean; // Can access Sales Pipeline
    projects: boolean; // Can access Projects
    stock: boolean;
    billing: boolean;
    calendar: boolean;
    team_settings: boolean; // Specific access to Team Settings without General Settings
}

export interface UserProfile {
    id: string;
    full_name: string;
    email: string;
    role: string;
    permissions?: UserPermissions;
    created_at?: string;
    temp_password?: string; // ONLY for admin display
}

// Global Branding (Shared)
export interface GlobalSettings {
    id: string;
    crm_title: string;
    crm_subtitle: string;
}

// User Specific Config (Private)
export interface AppSettings {
  id: string;
  user_id?: string;
  fb_page_access_token?: string;
  fb_pixel_id?: string;
  fb_app_id?: string;
  updated_at?: string;
  
  // User Private Settings
  team_members?: TeamMember[]; 
  pipeline_config?: PipelineStageConfig[]; // Sales Pipeline
  project_pipelines?: ProjectPipeline[]; // Multiple Project Pipelines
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
