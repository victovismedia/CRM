
import React, { useState, useEffect, useMemo } from 'react';
import { 
  Search, LogOut, Plus, Filter, LayoutGrid, User, Loader2, ChevronDown, Check,
  Table as TableIcon, Columns as PipelineIcon, LayoutGrid as SimpleIcon,
  Phone, Mail, Calendar, Settings as SettingsIcon, Package, Home, FileText, ClipboardList, X,
  Trash2, AlertCircle, BarChart3, Edit2, Layers, Hammer, TrendingUp, RefreshCw
} from 'lucide-react';
import { Lead, LeadStatus, StockItem, Invoice, PipelineStageConfig, ProjectPipeline, TeamMember, UserProfile } from '../types';
import { LeadCard } from './LeadCard';
import { LeadDetail } from './LeadDetail';
import { PipelineLeadDetail } from './PipelineLeadDetail';
import { StatsCard } from './StatsCard';
import { AddLeadModal } from './AddLeadModal';
import { Profile } from './Profile';
import { Settings } from './Settings';
import { CalendarView } from './CalendarView'; 
import { supabase } from '../services/supabaseClient';
import { timeAgo, formatAge } from '../utils';

// --- Dashboard Component ---
interface DashboardProps {
    onLogout: () => void;
}

export const Dashboard: React.FC<DashboardProps> = ({ onLogout }) => {
  const [currentView, setCurrentView] = useState<'home' | 'pipeline' | 'projects' | 'stock' | 'billing' | 'calendar' | 'profile' | 'settings'>('home');
  const [selectedLead, setSelectedLead] = useState<Lead | null>(null);
  
  const [leads, setLeads] = useState<Lead[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [modalDefaultStatus, setModalDefaultStatus] = useState<LeadStatus>('New');
  const [user, setUser] = useState<any>(null);
  const [userProfile, setUserProfile] = useState<UserProfile | null>(null);

  // --- Dashboard Filter State ---
  const [dashboardDate, setDashboardDate] = useState(new Date());

  // --- Settings State (Dynamic Config) ---
  const [crmTitle, setCrmTitle] = useState(() => localStorage.getItem('crm_title') || 'CRM DecoPro');
  const [crmSubtitle, setCrmSubtitle] = useState(() => localStorage.getItem('crm_subtitle') || 'Cabinetry & Renovation');
  
  const [salesPipeline, setSalesPipeline] = useState<PipelineStageConfig[]>([]);
  const [projectPipelines, setProjectPipelines] = useState<ProjectPipeline[]>([]);
  const [activeProjectPipelineId, setActiveProjectPipelineId] = useState<string>(''); 
  const [teams, setTeams] = useState<TeamMember[]>([]);

  // --- Stock State ---
  const [stockItems, setStockItems] = useState<StockItem[]>([]);
  const [isStockModalOpen, setIsStockModalOpen] = useState(false);
  const [stockForm, setStockForm] = useState({ id: '', name: '', supplier: '', qty: '', unit: 'pcs' });
  const [isEditingStock, setIsEditingStock] = useState(false);

  // --- Billing State ---
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [isInvoiceModalOpen, setIsInvoiceModalOpen] = useState(false);
  const [invoiceForm, setInvoiceForm] = useState<Partial<Invoice>>({ client_name: '', amount: 0, status: 'Pending', due_date: '', invoice_number: '' });
  const [isEditingInvoice, setIsEditingInvoice] = useState(false);

  useEffect(() => {
    // 1. Get Auth User
    supabase.auth.getUser().then(async ({ data }) => {
        setUser(data.user);
        if (data.user) {
            // 2. Get Profile & Permissions
            const { data: profile } = await supabase.from('profiles').select('*').eq('id', data.user.id).single();
            if (profile) {
                setUserProfile(profile);
                // Trigger data fetch ONLY after we know who the user is
                fetchDataSequentially(data.user, profile);
                fetchSettings(data.user);
            } else {
                fetchDataSequentially(data.user, null);
                fetchSettings(data.user);
            }
        }
    });
  }, []);

  const fetchDataSequentially = async (currentUser: any, profile: UserProfile | null) => {
      await fetchLeads(currentUser, profile);
      await fetchStock(currentUser, profile);
      await fetchInvoices(currentUser, profile);
  };

  const fetchSettings = async (currentUser: any) => {
    try {
        // 1. Fetch GLOBAL Branding (Public Read)
        const { data: globalData } = await supabase.from('global_settings').select('*').limit(1).single();
        if (globalData) {
            if (globalData.crm_title) {
                setCrmTitle(globalData.crm_title);
                localStorage.setItem('crm_title', globalData.crm_title);
            }
            if (globalData.crm_subtitle) {
                setCrmSubtitle(globalData.crm_subtitle);
                localStorage.setItem('crm_subtitle', globalData.crm_subtitle);
            }
        }

        // 2. Fetch PER-USER Config (Pipelines, Teams)
        // RLS will ensure we only see our own row
        const { data: userData } = await supabase.from('app_settings')
            .select('*')
            .eq('user_id', currentUser.id)
            .maybeSingle();

        if (userData) {
            if (userData.pipeline_config) setSalesPipeline(userData.pipeline_config);
            if (userData.project_pipelines && Array.isArray(userData.project_pipelines) && userData.project_pipelines.length > 0) {
                setProjectPipelines(userData.project_pipelines);
                setActiveProjectPipelineId(userData.project_pipelines[0].id);
            }
            if (userData.team_members) setTeams(userData.team_members);
        } else {
             // Defaults if no user settings found
             setSalesPipeline([
                  {id: 'New', label: 'New', color: 'bg-brand-blue'},
                  {id: 'Connected', label: 'Connected', color: 'bg-brand-yellow'},
                  {id: 'Qualified', label: 'Qualified', color: 'bg-brand-purple'},
                  {id: 'Quoted', label: 'Quoted', color: 'bg-brand-cyan'},
                  {id: 'Converted', label: 'Converted', color: 'bg-brand-green'},
                  {id: 'Lost', label: 'Lost', color: 'bg-gray-500'}, 
                  {id: 'Disqualified', label: 'Disqualified', color: 'bg-brand-red'}
               ]);
             const defaultPipe = {
                id: 'default',
                name: 'Standard Projects',
                stages: [
                  {id: 'S0-New', label: 'S0 New', color: 'bg-gray-500'},
                  {id: 'S1-Procurement', label: 'S1 Appro', color: 'bg-yellow-600'},
                  {id: 'S2-Production', label: 'S2 Prod', color: 'bg-blue-600'},
                  {id: 'S3-Installation', label: 'S3 Install', color: 'bg-purple-600'},
                  {id: 'S4-Closed', label: 'S4 Closed', color: 'bg-green-600'}
                ]
            };
            setProjectPipelines([defaultPipe]);
            setActiveProjectPipelineId(defaultPipe.id);
        }
    } catch (e) {
        console.error("Settings fetch error", e);
    }
  };

  // --- Data Fetching with strict filtering ---
  const fetchLeads = async (currentUser: any, profile: UserProfile | null) => {
    setIsLoading(true);
    let query = supabase.from('leads').select('*').order('created_at', { ascending: false });
    
    // STRICT DATA ISOLATION:
    // If user is NOT admin, force filter by their ID.
    if (currentUser && profile && !profile.permissions?.admin) {
        query = query.eq('user_id', currentUser.id);
    }

    const { data, error } = await query;
    
    if (data) {
        setLeads(data.map((item: any) => ({
            ...item,
            createdAt: item.created_at,
            lastContacted: timeAgo(item.last_contacted_at),
            age: formatAge(item.created_at),
            callAttempts: item.call_attempts || 0,
            notesList: item.notes_list || [],
            photos: item.photos || [],
            documents: item.documents || [],
            activityLog: item.activity_log || [],
            materials: item.materials || [],
            
            // Map Snake Case DB columns to Camel Case props
            installationDate: item.installation_date,
            installationTeam: item.installation_team, 
            visitDate: item.visit_date,
            nextFollowUp: item.next_follow_up,
            pipelineId: item.pipeline_id
        })));
    }
    setIsLoading(false);
  };

  const fetchStock = async (currentUser: any, profile: UserProfile | null) => {
      let query = supabase.from('stock_items').select('*').order('created_at', { ascending: false });
      if (currentUser && profile && !profile.permissions?.admin) {
          query = query.eq('user_id', currentUser.id);
      }
      const { data } = await query;
      if (data) setStockItems(data);
  };

  const fetchInvoices = async (currentUser: any, profile: UserProfile | null) => {
      let query = supabase.from('invoices').select('*').order('created_at', { ascending: false });
      if (currentUser && profile && !profile.permissions?.admin) {
          query = query.eq('user_id', currentUser.id);
      }
      const { data } = await query;
      if (data) setInvoices(data);
  };

  // --- Handlers ---
  const openStockModal = (item?: StockItem) => {
      if (item) {
          setStockForm({
              id: item.id,
              name: item.name,
              supplier: item.supplier,
              qty: item.quantity.toString(),
              unit: item.unit
          });
          setIsEditingStock(true);
      } else {
          setStockForm({ id: '', name: '', supplier: '', qty: '', unit: 'pcs' });
          setIsEditingStock(false);
      }
      setIsStockModalOpen(true);
  };

  const handleSaveStock = async (e: React.FormEvent) => {
      e.preventDefault();
      if(!stockForm.name) return;
      
      const payload = {
          name: stockForm.name,
          supplier: stockForm.supplier || 'Unknown',
          quantity: Number(stockForm.qty) || 0,
          unit: stockForm.unit,
          user_id: user?.id // Explicitly assign owner
      };

      if (isEditingStock && stockForm.id) {
           const { error } = await supabase.from('stock_items').update(payload).eq('id', stockForm.id);
           if (!error) {
               fetchStock(user, userProfile);
               setIsStockModalOpen(false);
           }
      } else {
           const { error } = await supabase.from('stock_items').insert([payload]);
           if (!error) {
               fetchStock(user, userProfile);
               setIsStockModalOpen(false);
           }
      }
  };

  const handleDeleteStock = async (id: string) => {
      if(!window.confirm("Delete item?")) return;
      await supabase.from('stock_items').delete().eq('id', id);
      fetchStock(user, userProfile);
  };

  const openInvoiceModal = (invoice?: Invoice) => {
      if (invoice) {
          setIsEditingInvoice(true);
          setInvoiceForm({
              id: invoice.id,
              client_name: invoice.client_name,
              amount: invoice.amount,
              status: invoice.status,
              due_date: invoice.due_date ? invoice.due_date.split('T')[0] : '',
              invoice_number: invoice.invoice_number
          });
      } else {
          setIsEditingInvoice(false);
          setInvoiceForm({ client_name: '', amount: 0, status: 'Pending', due_date: '', invoice_number: '' });
      }
      setIsInvoiceModalOpen(true);
  };

  const handleSaveInvoice = async (e: React.FormEvent) => {
      e.preventDefault();
      if(!invoiceForm.client_name) return;
      const payload = {
          invoice_number: invoiceForm.invoice_number || `INV-${Math.floor(Math.random()*10000)}`,
          client_name: invoiceForm.client_name,
          amount: Number(invoiceForm.amount) || 0,
          status: invoiceForm.status,
          due_date: invoiceForm.due_date ? new Date(invoiceForm.due_date).toISOString() : null,
          user_id: user?.id
      };
      if (isEditingInvoice && invoiceForm.id) {
          const { error } = await supabase.from('invoices').update(payload).eq('id', invoiceForm.id);
          if (!error) { fetchInvoices(user, userProfile); setIsInvoiceModalOpen(false); }
      } else {
          const { error } = await supabase.from('invoices').insert([payload]);
          if (!error) { fetchInvoices(user, userProfile); setIsInvoiceModalOpen(false); }
      }
  };

  const handleDeleteInvoice = async (id: string) => {
      if(!window.confirm("Delete invoice?")) return;
      await supabase.from('invoices').delete().eq('id', id);
      fetchInvoices(user, userProfile);
  };

  const handleUpdateLead = (updated: Lead) => {
      setLeads(prev => prev.map(l => l.id === updated.id ? updated : l));
      if (selectedLead?.id === updated.id) setSelectedLead(updated);
  };

  const handleOpenModal = (status: LeadStatus) => {
      setModalDefaultStatus(status);
      setIsModalOpen(true);
  };

  const handleAddLead = async (leadData: any) => {
      // Explicitly attaching user_id
      const { error } = await supabase.from('leads').insert([
          { ...leadData, user_id: user?.id }
      ]);
      if (!error) {
          setIsModalOpen(false);
          fetchLeads(user, userProfile);
      }
  };

  const handleDateChange = (field: 'month' | 'day' | 'year', value: number) => {
      const newDate = new Date(dashboardDate);
      if (field === 'year') {
          newDate.setFullYear(value);
      } else if (field === 'month') {
          // Prevent day overflow (e.g. Mar 31 -> Feb)
          newDate.setDate(1); 
          newDate.setMonth(value);
          const maxDays = new Date(newDate.getFullYear(), newDate.getMonth() + 1, 0).getDate();
          newDate.setDate(Math.min(dashboardDate.getDate(), maxDays));
      } else if (field === 'day') {
          newDate.setDate(value);
      }
      setDashboardDate(newDate);
  };

  const stats = useMemo(() => {
     // Filter leads based on the dashboardDate (Historical Snapshot Logic)
     // We include leads created ON or BEFORE the end of the selected day
     const endOfSelectedDate = new Date(dashboardDate);
     endOfSelectedDate.setHours(23, 59, 59, 999);

     const snapshotLeads = leads.filter(l => new Date(l.createdAt) <= endOfSelectedDate);

     // Existing logic using snapshotLeads
     const newLeads = snapshotLeads.filter(l => l.status === 'New' || l.status.includes('S0')).length;
     const inProd = snapshotLeads.filter(l => l.status.includes('S2')).length;
     const install = snapshotLeads.filter(l => l.status.includes('S3')).length;
     const delayed = snapshotLeads.filter(l => l.status.includes('S1')).length; 
     
     // New Pipeline Stats
     const activePipeline = snapshotLeads.filter(l => !l.status.startsWith('S') && l.status !== 'Lost' && l.status !== 'Disqualified');
     const totalPipelineValue = activePipeline.reduce((acc, curr) => acc + (curr.value || 0), 0);
     const wonLeads = snapshotLeads.filter(l => l.status === 'Converted' || l.status === 'S4-Closed').length;
     const totalClosed = snapshotLeads.filter(l => ['Converted', 'Lost', 'Disqualified', 'S4-Closed'].includes(l.status)).length;
     const conversionRate = totalClosed > 0 ? Math.round((wonLeads / totalClosed) * 100) : 0;
     const avgDealValue = activePipeline.length > 0 ? Math.round(totalPipelineValue / activePipeline.length) : 0;

     // New Project Stats
     const activeProjects = snapshotLeads.filter(l => l.status.startsWith('S') && l.status !== 'S4-Closed');
     const activeProjectsCount = activeProjects.length;
     const productionValue = snapshotLeads.filter(l => l.status.includes('S2')).reduce((sum, l) => sum + (l.value || 0), 0);

     return { 
         newLeads, inProd, install, delayed,
         totalPipelineValue, conversionRate, avgDealValue,
         activeProjectsCount, productionValue
     };
  }, [leads, dashboardDate]);

  // View Renders
  const renderSidebar = () => {
      // PERMISSION CHECK
      // Default to TRUE for backward compatibility if permissions object is missing
      const p = userProfile?.permissions || { 
          admin: false, pipeline: true, projects: true, stock: true, billing: true, calendar: true 
      };

      return (
      <div className="w-64 bg-[#1f2937] text-gray-300 flex flex-col h-screen fixed left-0 top-0 z-20">
          <div className="p-6 border-b border-gray-700">
              <h1 className="text-xl font-bold text-white tracking-tight">{crmTitle}</h1>
              <div className="text-xs text-gray-500 mt-1">{crmSubtitle}</div>
          </div>
          <nav className="flex-1 p-4 space-y-2">
              <button onClick={() => { setCurrentView('home'); setSelectedLead(null); }} className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg transition-colors ${currentView === 'home' ? 'bg-brand-orange text-white' : 'hover:bg-gray-800'}`}><Home size={20}/> Dashboard</button>
              
              {p.pipeline && (
                  <button onClick={() => { setCurrentView('pipeline'); setSelectedLead(null); }} className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg transition-colors ${currentView === 'pipeline' ? 'bg-brand-orange text-white' : 'hover:bg-gray-800'}`}><PipelineIcon size={20}/> Pipeline</button>
              )}
              
              {p.projects && (
                  <button onClick={() => { setCurrentView('projects'); setSelectedLead(null); }} className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg transition-colors ${currentView === 'projects' ? 'bg-brand-orange text-white' : 'hover:bg-gray-800'}`}><ClipboardList size={20}/> Projects</button>
              )}
              
              {p.stock && (
                  <button onClick={() => { setCurrentView('stock'); setSelectedLead(null); }} className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg transition-colors ${currentView === 'stock' ? 'bg-brand-orange text-white' : 'hover:bg-gray-800'}`}><Package size={20}/> Stock</button>
              )}
              
              {p.billing && (
                  <button onClick={() => { setCurrentView('billing'); setSelectedLead(null); }} className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg transition-colors ${currentView === 'billing' ? 'bg-brand-orange text-white' : 'hover:bg-gray-800'}`}><FileText size={20}/> Billing</button>
              )}
              
              {p.calendar && (
                  <button onClick={() => { setCurrentView('calendar'); setSelectedLead(null); }} className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg transition-colors ${currentView === 'calendar' ? 'bg-brand-orange text-white' : 'hover:bg-gray-800'}`}><Calendar size={20}/> Calendar</button>
              )}
          </nav>
          <div className="p-4 border-t border-gray-700 space-y-2">
              <button onClick={() => setCurrentView('profile')} className={`w-full flex items-center gap-3 px-4 py-2 hover:text-white transition-colors text-sm ${currentView === 'profile' ? 'text-white' : ''}`}><User size={16}/> Profile & Partners</button>
              <button onClick={() => setCurrentView('settings')} className={`w-full flex items-center gap-3 px-4 py-2 hover:text-white transition-colors text-sm ${currentView === 'settings' ? 'text-white' : ''}`}><SettingsIcon size={16}/> Settings</button>
              <button onClick={onLogout} className="w-full flex items-center gap-3 px-4 py-2 hover:text-white transition-colors text-sm"><LogOut size={16}/> Logout</button>
          </div>
      </div>
  )};

  const renderHome = () => {
      const daysInCurrentMonth = new Date(dashboardDate.getFullYear(), dashboardDate.getMonth() + 1, 0).getDate();
      const yearsRange = Array.from({length: 10}, (_, i) => new Date().getFullYear() - 5 + i);

      return (
        <div className="p-8 max-w-7xl mx-auto animate-in fade-in space-y-8">
            {/* Header */}
            <div className="flex flex-col md:flex-row justify-between items-start md:items-end gap-4">
                <div>
                    <h2 className="text-3xl font-bold text-gray-800 tracking-tight">Executive Dashboard</h2>
                    <p className="text-gray-500 mt-1">Real-time overview of your pipeline and projects.</p>
                </div>
                <div className="flex items-center gap-2">
                    <div className="bg-white border border-beige-300 rounded-lg p-1.5 flex items-center shadow-sm hover:border-brand-orange/50 transition-colors">
                        <Calendar size={16} className="text-brand-orange ml-2 mr-1"/>
                        
                        {/* Custom Date Menu */}
                        <div className="flex items-center gap-1">
                            {/* Month */}
                            <select 
                                value={dashboardDate.getMonth()}
                                onChange={(e) => handleDateChange('month', parseInt(e.target.value))}
                                className="bg-transparent text-sm font-bold text-gray-700 py-1 pl-1 pr-0 focus:outline-none cursor-pointer hover:bg-gray-50 rounded"
                            >
                                {Array.from({length: 12}).map((_, i) => (
                                    <option key={i} value={i}>{new Date(0, i).toLocaleString('default', {month: 'short'})}</option>
                                ))}
                            </select>
                            <span className="text-gray-400">/</span>
                            {/* Day */}
                            <select 
                                value={dashboardDate.getDate()}
                                onChange={(e) => handleDateChange('day', parseInt(e.target.value))}
                                className="bg-transparent text-sm font-bold text-gray-700 py-1 pl-1 pr-0 focus:outline-none cursor-pointer hover:bg-gray-50 rounded text-center"
                            >
                                {Array.from({length: daysInCurrentMonth}).map((_, i) => (
                                    <option key={i+1} value={i+1}>{i+1}</option>
                                ))}
                            </select>
                            <span className="text-gray-400">/</span>
                            {/* Year */}
                            <select 
                                value={dashboardDate.getFullYear()}
                                onChange={(e) => handleDateChange('year', parseInt(e.target.value))}
                                className="bg-transparent text-sm font-bold text-gray-700 py-1 pl-1 pr-2 focus:outline-none cursor-pointer hover:bg-gray-50 rounded"
                            >
                                {yearsRange.map(y => (
                                    <option key={y} value={y}>{y}</option>
                                ))}
                            </select>
                        </div>
                    </div>
                    <button onClick={() => setDashboardDate(new Date())} title="Reset to Today" className="bg-white border border-beige-300 p-2 rounded-lg text-gray-500 hover:text-brand-orange shadow-sm">
                        <RefreshCw size={18}/>
                    </button>
                </div>
            </div>

            {/* Top KPIs */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <StatsCard 
                    title="Total Pipeline Value" 
                    value={`$${stats.totalPipelineValue.toLocaleString()}`} 
                    subtitle={`Until ${dashboardDate.toLocaleDateString()}`} 
                    type="opportunity" 
                />
                <StatsCard 
                    title="Revenue in Production" 
                    value={`$${stats.productionValue.toLocaleString()}`} 
                    subtitle={`${stats.inProd} active projects`} 
                    type="production" 
                />
                <div className="bg-white rounded-xl p-6 shadow-sm border border-beige-300 flex flex-col justify-between relative overflow-hidden group hover:border-brand-orange/30 transition-colors">
                    <div className="relative z-10">
                        <h3 className="text-sm font-medium text-gray-500 mb-1">Win Rate</h3>
                        <div className="text-3xl font-bold text-gray-800">{stats.conversionRate}%</div>
                        <p className="text-xs text-gray-400 mt-1">Leads converted to jobs</p>
                    </div>
                    <div className="absolute right-0 bottom-0 opacity-10 transform translate-x-4 translate-y-4 group-hover:scale-110 transition-transform">
                        <BarChart3 size={100} className="text-brand-orange"/>
                    </div>
                </div>
            </div>

            {/* Detailed Splits */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                
                {/* Pipeline Analytics */}
                <div className="bg-white rounded-xl shadow-sm border border-beige-300 p-6">
                    <div className="flex items-center justify-between mb-6">
                        <h3 className="text-lg font-bold text-gray-800 flex items-center gap-2">
                            <div className="bg-blue-100 p-1.5 rounded text-brand-blue"><BarChart3 size={18}/></div>
                            Sales Pipeline
                        </h3>
                    </div>

                    <div className="space-y-4">
                        {/* Funnel Visualization */}
                        <div className="relative pt-2 pb-6">
                            <div className="flex items-center justify-between mb-2">
                                <span className="text-sm font-semibold text-gray-600">New Leads</span>
                                <span className="text-sm font-bold text-gray-900">{stats.newLeads}</span>
                            </div>
                            <div className="w-full bg-gray-100 rounded-full h-2">
                                <div className="bg-brand-blue h-2 rounded-full" style={{ width: '100%' }}></div>
                            </div>

                            <div className="flex items-center justify-between mt-4 mb-2 px-4">
                                <span className="text-sm font-semibold text-gray-600">Qualified</span>
                                <span className="text-sm font-bold text-gray-900">{leads.filter(l => l.status === 'Qualified').length}</span>
                            </div>
                            <div className="w-full bg-gray-100 rounded-full h-2 mx-auto" style={{ width: '90%' }}>
                                <div className="bg-brand-purple h-2 rounded-full" style={{ width: `${(leads.filter(l => l.status === 'Qualified').length / (stats.newLeads || 1)) * 100}%` }}></div>
                            </div>

                            <div className="flex items-center justify-between mt-4 mb-2 px-8">
                                <span className="text-sm font-semibold text-gray-600">Quoted</span>
                                <span className="text-sm font-bold text-gray-900">{leads.filter(l => l.status === 'Quoted').length}</span>
                            </div>
                            <div className="w-full bg-gray-100 rounded-full h-2 mx-auto" style={{ width: '80%' }}>
                                <div className="bg-brand-cyan h-2 rounded-full" style={{ width: `${(leads.filter(l => l.status === 'Quoted').length / (stats.newLeads || 1)) * 100}%` }}></div>
                            </div>
                        </div>

                        <div className="grid grid-cols-2 gap-4 mt-4 pt-4 border-t border-gray-100">
                            <div className="text-center">
                                <div className="text-xs text-gray-500 uppercase font-bold">Avg Deal Size</div>
                                <div className="text-lg font-bold text-gray-800">${stats.avgDealValue.toLocaleString()}</div>
                            </div>
                            <div className="text-center">
                                <div className="text-xs text-gray-500 uppercase font-bold">Total Active</div>
                                <div className="text-lg font-bold text-gray-800">{leads.filter(l => !l.status.startsWith('S') && !['Lost', 'Disqualified'].includes(l.status)).length}</div>
                            </div>
                        </div>
                    </div>
                </div>

                {/* Projects Analytics */}
                <div className="bg-white rounded-xl shadow-sm border border-beige-300 p-6">
                    <div className="flex items-center justify-between mb-6">
                        <h3 className="text-lg font-bold text-gray-800 flex items-center gap-2">
                            <div className="bg-orange-100 p-1.5 rounded text-brand-orange"><Hammer size={18}/></div>
                            Project Operations
                        </h3>
                        <span className="text-xs font-medium bg-gray-100 px-2 py-1 rounded text-gray-600">{stats.activeProjectsCount} Active</span>
                    </div>

                    <div className="space-y-6">
                        {/* S1 */}
                        <div>
                            <div className="flex justify-between text-sm mb-1.5">
                                <span className="text-gray-600 font-medium">Procurement / Planning</span>
                                <span className="font-bold text-gray-900">{stats.delayed}</span>
                            </div>
                            <div className="w-full bg-gray-100 h-2.5 rounded-full overflow-hidden">
                                <div className="h-full bg-yellow-500" style={{ width: `${(stats.delayed / (stats.activeProjectsCount || 1)) * 100}%` }}></div>
                            </div>
                        </div>

                        {/* S2 */}
                        <div>
                            <div className="flex justify-between text-sm mb-1.5">
                                <span className="text-gray-600 font-medium">In Production</span>
                                <span className="font-bold text-gray-900">{stats.inProd}</span>
                            </div>
                            <div className="w-full bg-gray-100 h-2.5 rounded-full overflow-hidden">
                                <div className="h-full bg-blue-600" style={{ width: `${(stats.inProd / (stats.activeProjectsCount || 1)) * 100}%` }}></div>
                            </div>
                        </div>

                        {/* S3 */}
                        <div>
                            <div className="flex justify-between text-sm mb-1.5">
                                <span className="text-gray-600 font-medium">Installation Phase</span>
                                <span className="font-bold text-gray-900">{stats.install}</span>
                            </div>
                            <div className="w-full bg-gray-100 h-2.5 rounded-full overflow-hidden">
                                <div className="h-full bg-purple-600" style={{ width: `${(stats.install / (stats.activeProjectsCount || 1)) * 100}%` }}></div>
                            </div>
                        </div>
                        
                        {/* Alert Card */}
                        {stats.delayed > 0 && (
                            <div className="mt-4 bg-red-50 border border-red-100 rounded-lg p-3 flex items-start gap-3">
                                <AlertCircle size={18} className="text-red-500 mt-0.5"/>
                                <div>
                                    <div className="text-sm font-bold text-red-800">{stats.delayed} Projects in Planning</div>
                                    <div className="text-xs text-red-600">Check procurement status for materials.</div>
                                </div>
                            </div>
                        )}
                    </div>
                </div>
            </div>
        </div>
      );
  };

  const renderPipeline = () => (
      <div className="p-4 lg:p-8 max-w-[1600px] mx-auto animate-in fade-in">
          <div className="flex justify-between items-center mb-6">
              <h2 className="text-2xl font-bold text-gray-800">Sales Pipeline</h2>
              <button onClick={() => handleOpenModal('New')} className="bg-brand-orange text-white px-4 py-2 rounded-lg flex items-center gap-2 font-medium shadow-sm hover:bg-orange-700 transition-colors"><Plus size={18}/> New Lead</button>
          </div>
          <div className="flex overflow-x-auto pb-4 gap-6 min-h-[600px]">
              {salesPipeline.length > 0 ? salesPipeline.map(col => (
                  <div key={col.id} className="flex-none w-80 flex flex-col">
                      <div className={`${col.color} text-white px-4 py-3 rounded-t-lg flex justify-between items-center mb-3 shadow-sm`}>
                          <span className="font-bold">{col.label}</span>
                          <span className="bg-white/20 px-2 py-0.5 rounded text-xs font-bold">{leads.filter(l => l.status === col.id).length}</span>
                      </div>
                      <div className="space-y-3">
                          {leads.filter(l => l.status === col.id).map(lead => (
                                <LeadCard key={lead.id} lead={lead} onClick={(l) => { setSelectedLead(l); setCurrentView('pipeline'); }} onUpdate={handleUpdateLead} />
                            ))}
                      </div>
                  </div>
              )) : <div className="text-center w-full py-10 text-gray-500">Loading...</div>}
          </div>
      </div>
  );

  const renderProjects = () => {
      const activePipeline = projectPipelines.find(p => p.id === activeProjectPipelineId) || projectPipelines[0];
      return (
          <div className="p-4 lg:p-8 max-w-[1600px] mx-auto animate-in fade-in">
              <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-6">
                  <div>
                    <h2 className="text-2xl font-bold text-gray-800">Projects Pipeline</h2>
                    <p className="text-gray-500 text-sm">Manage ongoing jobs</p>
                  </div>
                  <div className="flex gap-3">
                      <div className="relative">
                          <select 
                            value={activeProjectPipelineId} 
                            onChange={(e) => setActiveProjectPipelineId(e.target.value)}
                            className="appearance-none bg-white border border-gray-300 text-gray-700 py-2 pl-4 pr-8 rounded-lg font-medium focus:outline-none focus:border-brand-orange hover:bg-gray-50"
                          >
                             {projectPipelines.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
                          </select>
                          <ChevronDown size={16} className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none"/>
                      </div>
                      <button onClick={() => handleOpenModal(activePipeline?.stages[0]?.id || 'S0-New')} className="bg-brand-orange text-white px-4 py-2 rounded-lg flex items-center gap-2 font-medium shadow-sm hover:bg-orange-700 transition-colors"><Plus size={18}/> New Project</button>
                  </div>
              </div>
              <div className="flex overflow-x-auto pb-4 gap-6 min-h-[600px]">
                  {activePipeline && activePipeline.stages.length > 0 ? activePipeline.stages.map(col => (
                      <div key={col.id} className="flex-none w-80 flex flex-col">
                          <div className={`${col.color} text-white px-4 py-3 rounded-t-lg flex justify-between items-center mb-3 shadow-sm`}>
                              <span className="font-bold">{col.label}</span>
                              <span className="bg-white/20 px-2 py-0.5 rounded text-xs font-bold">{leads.filter(l => l.status === col.id).length}</span>
                          </div>
                          <div className="space-y-3">
                              {leads.filter(l => l.status === col.id).map(lead => (
                                    <LeadCard key={lead.id} lead={lead} onClick={(l) => { setSelectedLead(l); setCurrentView('projects'); }} onUpdate={handleUpdateLead} />
                                ))}
                          </div>
                      </div>
                  )) : <div className="text-center w-full py-10 text-gray-500">Loading Pipeline...</div>}
              </div>
          </div>
      );
  };

  const renderStock = () => (
      <div className="p-4 lg:p-8 max-w-[1600px] mx-auto animate-in fade-in">
          <div className="flex justify-between items-center mb-6">
              <h2 className="text-2xl font-bold text-gray-800">Stock Inventory</h2>
              <button onClick={() => openStockModal()} className="bg-brand-orange text-white px-4 py-2 rounded-lg flex items-center gap-2 font-medium shadow-sm hover:bg-orange-700 transition-colors"><Plus size={18}/> Add Item</button>
          </div>

          <div className="bg-white rounded-xl shadow-sm border border-beige-300 overflow-hidden">
              <table className="w-full text-left">
                  <thead className="bg-gray-50 border-b border-gray-200">
                      <tr>
                          <th className="px-6 py-3 text-xs font-bold text-gray-500 uppercase tracking-wider">Item Name</th>
                          <th className="px-6 py-3 text-xs font-bold text-gray-500 uppercase tracking-wider">Supplier</th>
                          <th className="px-6 py-3 text-xs font-bold text-gray-500 uppercase tracking-wider">Quantity</th>
                          <th className="px-6 py-3 text-xs font-bold text-gray-500 uppercase tracking-wider">Actions</th>
                      </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-200">
                      {stockItems.map((item) => (
                          <tr key={item.id} className="hover:bg-gray-50 transition-colors">
                              <td className="px-6 py-4 whitespace-nowrap text-sm font-bold text-gray-800">{item.name}</td>
                              <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-600">{item.supplier}</td>
                              <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-800">
                                  <span className="bg-blue-100 text-blue-800 px-2 py-1 rounded-full text-xs font-bold">{item.quantity} {item.unit}</span>
                              </td>
                              <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-600 flex gap-2">
                                  <button onClick={() => openStockModal(item)} className="text-gray-400 hover:text-blue-600 p-1"><Edit2 size={16}/></button>
                                  <button onClick={() => handleDeleteStock(item.id)} className="text-gray-400 hover:text-red-600 p-1"><Trash2 size={16}/></button>
                              </td>
                          </tr>
                      ))}
                      {stockItems.length === 0 && (
                          <tr>
                              <td colSpan={4} className="px-6 py-8 text-center text-gray-400 text-sm">No stock items found.</td>
                          </tr>
                      )}
                  </tbody>
              </table>
          </div>

          {/* Stock Modal */}
          {isStockModalOpen && (
              <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4">
                  <div className="bg-white rounded-xl shadow-2xl w-full max-w-md overflow-hidden">
                      <div className="flex justify-between items-center px-6 py-4 border-b border-gray-100">
                          <h3 className="font-bold text-gray-800">{isEditingStock ? 'Edit Item' : 'Add Stock Item'}</h3>
                          <button onClick={() => setIsStockModalOpen(false)} className="text-gray-400 hover:text-gray-600"><X size={20}/></button>
                      </div>
                      <form onSubmit={handleSaveStock} className="p-6 space-y-4">
                          <div>
                              <label className="block text-sm font-medium text-gray-700 mb-1">Item Name</label>
                              <input required value={stockForm.name} onChange={e => setStockForm({...stockForm, name: e.target.value})} className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:border-brand-orange bg-white text-gray-900" />
                          </div>
                          <div>
                              <label className="block text-sm font-medium text-gray-700 mb-1">Supplier</label>
                              <input value={stockForm.supplier} onChange={e => setStockForm({...stockForm, supplier: e.target.value})} className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:border-brand-orange bg-white text-gray-900" />
                          </div>
                          <div className="grid grid-cols-2 gap-4">
                              <div>
                                  <label className="block text-sm font-medium text-gray-700 mb-1">Quantity</label>
                                  <input type="number" required value={stockForm.qty} onChange={e => setStockForm({...stockForm, qty: e.target.value})} className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:border-brand-orange bg-white text-gray-900" />
                              </div>
                              <div>
                                  <label className="block text-sm font-medium text-gray-700 mb-1">Unit</label>
                                  <select value={stockForm.unit} onChange={e => setStockForm({...stockForm, unit: e.target.value})} className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:border-brand-orange bg-white text-gray-900">
                                      <option value="pcs">pcs</option>
                                      <option value="m">m</option>
                                      <option value="m2">m²</option>
                                      <option value="kg">kg</option>
                                      <option value="box">box</option>
                                  </select>
                              </div>
                          </div>
                          <div className="pt-4 flex justify-end gap-2">
                              <button type="button" onClick={() => setIsStockModalOpen(false)} className="px-4 py-2 text-gray-600 hover:bg-gray-100 rounded-lg">Cancel</button>
                              <button type="submit" className="px-4 py-2 bg-brand-orange text-white font-bold rounded-lg hover:bg-orange-700">{isEditingStock ? 'Update' : 'Add Item'}</button>
                          </div>
                      </form>
                  </div>
              </div>
          )}
      </div>
  );

  const renderBilling = () => (
      <div className="p-4 lg:p-8 max-w-[1600px] mx-auto animate-in fade-in">
          <div className="flex justify-between items-center mb-6">
              <h2 className="text-2xl font-bold text-gray-800">Invoices & Billing</h2>
              <button onClick={() => openInvoiceModal()} className="bg-brand-orange text-white px-4 py-2 rounded-lg flex items-center gap-2 font-medium shadow-sm hover:bg-orange-700 transition-colors"><Plus size={18}/> Create Invoice</button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
              <div className="bg-white p-6 rounded-xl shadow-sm border border-beige-300">
                  <div className="text-sm text-gray-500 font-medium mb-1">Total Outstanding</div>
                  <div className="text-2xl font-bold text-gray-800">${invoices.filter(i => i.status !== 'Paid').reduce((sum, i) => sum + i.amount, 0).toLocaleString()}</div>
              </div>
              <div className="bg-white p-6 rounded-xl shadow-sm border border-beige-300">
                  <div className="text-sm text-gray-500 font-medium mb-1">Paid this Month</div>
                  <div className="text-2xl font-bold text-green-600">${invoices.filter(i => i.status === 'Paid').reduce((sum, i) => sum + i.amount, 0).toLocaleString()}</div>
              </div>
              <div className="bg-white p-6 rounded-xl shadow-sm border border-beige-300">
                  <div className="text-sm text-gray-500 font-medium mb-1">Overdue</div>
                  <div className="text-2xl font-bold text-red-600">${invoices.filter(i => i.status === 'Overdue').reduce((sum, i) => sum + i.amount, 0).toLocaleString()}</div>
              </div>
          </div>

          <div className="bg-white rounded-xl shadow-sm border border-beige-300 overflow-hidden">
              <table className="w-full text-left">
                  <thead className="bg-gray-50 border-b border-gray-200">
                      <tr>
                          <th className="px-6 py-3 text-xs font-bold text-gray-500 uppercase tracking-wider">Invoice #</th>
                          <th className="px-6 py-3 text-xs font-bold text-gray-500 uppercase tracking-wider">Client</th>
                          <th className="px-6 py-3 text-xs font-bold text-gray-500 uppercase tracking-wider">Amount</th>
                          <th className="px-6 py-3 text-xs font-bold text-gray-500 uppercase tracking-wider">Due Date</th>
                          <th className="px-6 py-3 text-xs font-bold text-gray-500 uppercase tracking-wider">Status</th>
                          <th className="px-6 py-3 text-xs font-bold text-gray-500 uppercase tracking-wider">Actions</th>
                      </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-200">
                      {invoices.map((inv) => (
                          <tr key={inv.id} className="hover:bg-gray-50 transition-colors cursor-pointer" onClick={() => openInvoiceModal(inv)}>
                              <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-800">{inv.invoice_number}</td>
                              <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-600">{inv.client_name}</td>
                              <td className="px-6 py-4 whitespace-nowrap text-sm font-bold text-gray-800">${inv.amount.toLocaleString()}</td>
                              <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-600">{inv.due_date ? new Date(inv.due_date).toLocaleDateString() : '-'}</td>
                              <td className="px-6 py-4 whitespace-nowrap">
                                  <span className={`px-2 py-1 rounded-full text-xs font-bold 
                                    ${inv.status === 'Paid' ? 'bg-green-100 text-green-700' : 
                                      inv.status === 'Overdue' ? 'bg-red-100 text-red-700' : 'bg-yellow-100 text-yellow-700'}`}>
                                      {inv.status}
                                  </span>
                              </td>
                              <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-600 flex gap-2" onClick={e => e.stopPropagation()}>
                                  <button onClick={() => openInvoiceModal(inv)} className="text-gray-400 hover:text-blue-600 p-1"><Edit2 size={16}/></button>
                                  <button onClick={() => handleDeleteInvoice(inv.id)} className="text-gray-400 hover:text-red-600 p-1"><Trash2 size={16}/></button>
                              </td>
                          </tr>
                      ))}
                      {invoices.length === 0 && (
                          <tr>
                              <td colSpan={6} className="px-6 py-8 text-center text-gray-400 text-sm">No invoices found.</td>
                          </tr>
                      )}
                  </tbody>
              </table>
          </div>

          {/* Invoice Modal */}
          {isInvoiceModalOpen && (
              <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4">
                  <div className="bg-white rounded-xl shadow-2xl w-full max-w-lg overflow-hidden">
                      <div className="flex justify-between items-center px-6 py-4 border-b border-gray-100">
                          <h3 className="font-bold text-gray-800">{isEditingInvoice ? 'Edit Invoice' : 'New Invoice'}</h3>
                          <button onClick={() => setIsInvoiceModalOpen(false)} className="text-gray-400 hover:text-gray-600"><X size={20}/></button>
                      </div>
                      <form onSubmit={handleSaveInvoice} className="p-6 space-y-4">
                          <div className="grid grid-cols-2 gap-4">
                              <div>
                                  <label className="block text-sm font-medium text-gray-700 mb-1">Invoice Number</label>
                                  <input placeholder="Auto-generated if empty" value={invoiceForm.invoice_number} onChange={e => setInvoiceForm({...invoiceForm, invoice_number: e.target.value})} className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:border-brand-orange bg-white text-gray-900" />
                              </div>
                              <div>
                                  <label className="block text-sm font-medium text-gray-700 mb-1">Status</label>
                                  <select value={invoiceForm.status} onChange={e => setInvoiceForm({...invoiceForm, status: e.target.value as any})} className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:border-brand-orange bg-white text-gray-900">
                                      <option value="Pending">Pending</option>
                                      <option value="Paid">Paid</option>
                                      <option value="Overdue">Overdue</option>
                                  </select>
                              </div>
                          </div>
                          <div>
                              <label className="block text-sm font-medium text-gray-700 mb-1">Client Name</label>
                              <input required value={invoiceForm.client_name} onChange={e => setInvoiceForm({...invoiceForm, client_name: e.target.value})} className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:border-brand-orange bg-white text-gray-900" />
                          </div>
                          <div className="grid grid-cols-2 gap-4">
                              <div>
                                  <label className="block text-sm font-medium text-gray-700 mb-1">Amount ($)</label>
                                  <input type="number" required value={invoiceForm.amount} onChange={e => setInvoiceForm({...invoiceForm, amount: Number(e.target.value)})} className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:border-brand-orange bg-white text-gray-900" />
                              </div>
                              <div>
                                  <label className="block text-sm font-medium text-gray-700 mb-1">Due Date</label>
                                  <input type="date" value={invoiceForm.due_date} onChange={e => setInvoiceForm({...invoiceForm, due_date: e.target.value})} className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:border-brand-orange bg-white text-gray-900" />
                              </div>
                          </div>
                          <div className="pt-4 flex justify-end gap-2">
                              <button type="button" onClick={() => setIsInvoiceModalOpen(false)} className="px-4 py-2 text-gray-600 hover:bg-gray-100 rounded-lg">Cancel</button>
                              <button type="submit" className="px-4 py-2 bg-brand-orange text-white font-bold rounded-lg hover:bg-orange-700">{isEditingInvoice ? 'Update' : 'Create'}</button>
                          </div>
                      </form>
                  </div>
              </div>
          )}
      </div>
  );

  return (
    <div className="min-h-screen bg-beige-200 font-sans text-gray-800 flex">
      {renderSidebar()}
      <main className="flex-1 ml-64 bg-beige-200 min-h-screen">
         {selectedLead ? (
             currentView === 'pipeline' ? (
                <PipelineLeadDetail lead={selectedLead} onBack={() => setSelectedLead(null)} onUpdate={handleUpdateLead} onDelete={() => { setSelectedLead(null); fetchLeads(user, userProfile); }} />
             ) : (
                <LeadDetail lead={selectedLead} onBack={() => setSelectedLead(null)} onUpdate={handleUpdateLead} onDelete={() => { setSelectedLead(null); fetchLeads(user, userProfile); }} teamOptions={teams.map(t => t.name)} />
             )
         ) : (
             <>
                 {currentView === 'home' && renderHome()}
                 {currentView === 'pipeline' && renderPipeline()}
                 {currentView === 'projects' && renderProjects()}
                 {currentView === 'stock' && renderStock()} 
                 {currentView === 'billing' && renderBilling()}
                 {currentView === 'calendar' && <div className="p-8"><CalendarView leads={leads} /></div>}
                 {currentView === 'settings' && <Settings onBack={() => { fetchSettings(user); setCurrentView('home'); }} userProfile={userProfile} />}
                 {currentView === 'profile' && <Profile onBack={() => setCurrentView('home')} leads={leads} user={user} userProfile={userProfile} onUpdateLeads={() => fetchLeads(user, userProfile)}/>}
             </>
         )}
      </main>
      <AddLeadModal isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} onAdd={handleAddLead} defaultStatus={modalDefaultStatus} />
    </div>
  );
};
