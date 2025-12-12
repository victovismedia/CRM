
export type LeadStatus = 'New' | 'Connected' | 'Qualified' | 'Quoted' | 'Converted' | 'Lost' | 'Disqualified';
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
  url: string; // Base64 or URL
  date: string;
  type: string;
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
  user_id?: string; // For multi-tenancy
  name: string;
  status: LeadStatus;
  priority: Priority;
  lastContacted: string; // Describe time e.g., "19 hours ago"
  age: string; // e.g., "2 days old"
  createdAt: string; // Raw timestamp for sorting
  phone: string;
  email: string;
  source: string;
  location?: string; // City
  rating: number; // 0-5
  value?: number; // Potential value for stats
  notes?: string;
  
  // Extended Details
  address?: string;
  service?: string;
  timeline?: string;
  budget?: number;
  callAttempts?: number; // 0-5
  quotedValue?: number;
  jobValue?: number;
  notesList?: Note[];
  photos?: Photo[];
  activityLog?: ActivityItem[];
}

export interface AppSettings {
  id: string;
  fb_page_access_token: string;
  fb_pixel_id?: string;
  fb_app_id?: string;
  updated_at?: string;
}

export interface StatCardProps {
  title: string;
  value: string;
  subtitle: string;
  type: 'opportunity' | 'revenue';
}

export interface ColumnProps {
  status: LeadStatus;
  color: string;
  leads: Lead[];
  onMoveLead?: (id: string, newStatus: LeadStatus) => void;
}
