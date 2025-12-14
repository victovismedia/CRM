
export type LeadStatus = 
  | 'New' | 'Connected' | 'Qualified' | 'Quoted' | 'Converted' | 'Lost' | 'Disqualified' // Old
  | 'S0-New' | 'S1-Procurement' | 'S2-Production' | 'S3-Installation' | 'S4-Closed'; // New Project Flow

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
  installationTeam?: string;
  visitDate?: string; // New
  projectStart?: string;
  projectEnd?: string;
  
  notesList?: Note[];
  photos?: Photo[];
  documents?: DocumentItem[]; // New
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
  type: 'opportunity' | 'revenue' | 'production' | 'installation';
}

export interface ColumnProps {
  status: LeadStatus;
  color: string;
  leads: Lead[];
  onMoveLead?: (id: string, newStatus: LeadStatus) => void;
}
