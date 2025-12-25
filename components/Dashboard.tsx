
import React, { useState, useEffect, useMemo, useRef } from 'react';
import { 
  Search, LogOut, Plus, Filter, LayoutGrid, User, Loader2, ChevronDown, Check,
  Table as TableIcon, Columns as PipelineIcon, LayoutGrid as SimpleIcon,
  Phone, Mail, Calendar, Settings as SettingsIcon, Package, Home, FileText, ClipboardList, X,
  Trash2, AlertCircle, BarChart3, Edit2, Layers, Hammer, TrendingUp, RefreshCw,
  ListFilter, ArrowUpDown, MoreVertical, MapPin, Upload, Database, CheckCircle2,
  ExternalLink, Globe, Save, Zap, ChevronRight, SlidersHorizontal, List, Download,
  ChevronUp, ArrowUp, ArrowDown
} from 'lucide-react';
import * as XLSX from 'xlsx';
import { Lead, LeadStatus, StockItem, Invoice, PipelineStageConfig, ProjectPipeline, TeamMember, UserProfile, ProjectCatalogItem } from '../types';
import { translations, Language } from '../translations';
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
import { ConfirmModal } from './ConfirmModal';
import { Toast, ToastType } from './Toast';

interface DashboardProps {
    onLogout: () => void;
}

const DEFAULT_SALES_STAGES = [
  {id: 'New', label: 'New', color: 'bg-brand-blue'},
  {id: 'Connected', label: 'Connected', color: 'bg-brand-yellow'},
  {id: 'Qualified', label: 'Qualified', color: 'bg-brand-purple'},
  {id: 'Quoted', label: 'Quoted', color: 'bg-brand-cyan'},
  {id: 'Converted', label: 'Converted', color: 'bg-brand-green'},
  {id: 'Lost', label: 'Lost', color: 'bg-gray-500'}, 
  {id: 'Disqualified', label: 'Disqualified', color: 'bg-brand-red'}
];

const DEFAULT_PROJECT_STAGES = [
  {id: 'S0 New', label: 'S0 New', color: 'bg-brand-blue'},
  {id: 'S1 Appro', label: 'S1 Appro', color: 'bg-brand-yellow'},
  {id: 'S2 Prod', label: 'S2 Prod', color: 'bg-brand-blue'},
  {id: 'S3 Install', label: 'S3 Install', color: 'bg-brand-purple'},
  {id: 'S4 Closed', label: 'S4 Closed', color: 'bg-brand-green'}
];

export const Dashboard: React.FC<DashboardProps> = ({ onLogout }) => {
  const [currentView, setCurrentView] = useState<'home' | 'pipeline' | 'projects' | 'stock' | 'billing' | 'calendar' | 'profile' | 'settings' | 'facebook_leads'>('pipeline');
  const [pipelineView, setPipelineView] = useState<'simple' | 'table' | 'pipeline'>('pipeline');
  const [isPipelineSelectorOpen, setIsPipelineSelectorOpen] = useState(false);
  const [isProjectWorkflowSelectorOpen, setIsProjectWorkflowSelectorOpen] = useState(false);
  const [isDatePickerOpen, setIsDatePickerOpen] = useState(false);
  const [selectedLead, setSelectedLead] = useState<Lead | null>(null);
  
  const [leads, setLeads] = useState<Lead[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [modalDefaultStatus, setModalDefaultStatus] = useState<LeadStatus>('New');
  const [user, setUser] = useState<any>(null);
  const [userProfile, setUserProfile] = useState<UserProfile | null>(null);

  // Initialize language from localStorage or default to 'fr'
  const [language, setLanguage] = useState<Language>(() => (localStorage.getItem('crm_language') as Language) || 'fr');
  const t = translations[language];

  // Added missing state variables for Google Sheets and Lead Synchronization
  const [googleSheetUrl, setGoogleSheetUrl] = useState('');
  const [isSheetConnected, setIsSheetConnected] = useState(false);
  const [autoSyncEnabled, setAutoSyncEnabled] = useState(false);
  const [lastSyncTime, setLastSyncTime] = useState<string | null>(null);
  const [isSyncing, setIsSyncing] = useState(false);
  const [isFetchingSheet, setIsFetchingSheet] = useState(false);
  const [externalLeads, setExternalLeads] = useState<any[]>([]);

  const [toast, setToast] = useState<{ message: string; type: ToastType; isVisible: boolean }>({
    message: '',
    type: 'success',
    isVisible: false
  });
  const [confirmModal, setConfirmModal] = useState<{
    isOpen: boolean;
    title: string;
    message: string;
    onConfirm: () => void;
    confirmText?: string;
    variant?: 'danger' | 'warning' | 'info';
  }>({
    isOpen: false,
    title: '',
    message: '',
    onConfirm: () => {}
  });

  const showToast = (message: string, type: ToastType = 'success') => {
    setToast({ message, type, isVisible: true });
  };

  const autoSyncTimer = useRef<number | null>(null);
  const isCurrentlySyncing = useRef(false);
  const importInputRef = useRef<HTMLInputElement>(null);

  const [pipelineSearch, setPipelineSearch] = useState('');
  const [pipelineStatusFilter, setPipelineStatusFilter] = useState('All');
  const [pipelinePriorityFilter, setPipelinePriorityFilter] = useState('All');
  const [pipelineSourceFilter, setPipelineSourceFilter] = useState('All');
  const [pipelineSortOrder, setPipelineSortOrder] = useState<'newest' | 'oldest' | 'value'>('newest');

  // Date Picker States
  const [dashboardDate, setDashboardDate] = useState(new Date());
  const [viewDate, setViewDate] = useState(new Date()); // Navigation month/year
  
  const [crmTitle, setCrmTitle] = useState(() => localStorage.getItem('crm_title') || 'CRM DecoPro');
  const [crmSubtitle, setCrmSubtitle] = useState(() => localStorage.getItem('crm_subtitle') || 'CABINETRY & RENOVATION');
  
  const [salesPipeline, setSalesPipeline] = useState<PipelineStageConfig[]>(DEFAULT_SALES_STAGES);
  const [projectCatalog, setProjectCatalog] = useState<ProjectCatalogItem[]>([]);
  const [activeProjectWorkflowId, setActiveProjectWorkflowId] = useState<string | null>(null);
  const [activePipelineId, setActivePipelineId] = useState<string>('standard_sales'); 
  const [teams, setTeams] = useState<TeamMember[]>([]);

  const [stockItems, setStockItems] = useState<StockItem[]>([]);
  const [isStockModalOpen, setIsStockModalOpen] = useState(false);
  const [stockForm, setStockForm] = useState({ id: '', name: '', supplier: '', qty: '', unit: 'piece' });
  const [isEditingStock, setIsEditingStock] = useState(false);

  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [isInvoiceModalOpen, setIsInvoiceModalOpen] = useState(false);
  const [invoiceForm, setInvoiceForm] = useState<Partial<Invoice>>({ client_name: '', amount: 0, status: 'Pending', due_date: '', invoice_number: '' });
  const [isEditingInvoice, setIsEditingInvoice] = useState(false);

  const [salesPipelines, setSalesPipelines] = useState<ProjectPipeline[]>([]);

  useEffect(() => {
    supabase.auth.getUser().then(async ({ data }) => {
        setUser(data.user);
        if (data.user) {
            const { data: profile } = await supabase.from('profiles').select('*').eq('id', data.user.id).single();
            if (profile) {
                setUserProfile(profile);
                fetchDataSequentially(data.user, profile);
                fetchSettings(data.user);
            } else {
                fetchDataSequentially(data.user, null);
                fetchSettings(data.user);
            }
        }
    });

    return () => {
        if (autoSyncTimer.current) window.clearInterval(autoSyncTimer.current);
    };
  }, []);

  useEffect(() => {
    if (autoSyncEnabled && googleSheetUrl) {
        runAutoSync();
        autoSyncTimer.current = window.setInterval(runAutoSync, 300000);
    } else {
        if (autoSyncTimer.current) {
            window.clearInterval(autoSyncTimer.current);
            autoSyncTimer.current = null;
        }
    }
    return () => {
        if (autoSyncTimer.current) window.clearInterval(autoSyncTimer.current);
    };
  }, [autoSyncEnabled, googleSheetUrl]);

  const fetchDataSequentially = async (currentUser: any, profile: UserProfile | null) => {
      await fetchLeads(currentUser, profile);
      await fetchStock(currentUser, profile);
      await fetchInvoices(currentUser, profile);
  };

  const isValidDate = (d: any) => d instanceof Date && !isNaN(d.getTime());

  const fetchSettings = async (currentUser: any) => {
    try {
        let dbLanguage: Language | null = null;
        const { data: globalData } = await supabase.from('global_settings').select('*').limit(1).single();
        if (globalData) {
            if (globalData.crm_title) setCrmTitle(globalData.crm_title);
            if (globalData.crm_subtitle) setCrmSubtitle(globalData.crm_subtitle);
            if (globalData.language) {
                dbLanguage = globalData.language as Language;
            }
        }

        const { data: userData } = await supabase.from('app_settings')
            .select('*')
            .eq('user_id', currentUser.id)
            .maybeSingle();

        if (userData) {
            // User language preference takes priority over global preference
            if (userData.language) {
                dbLanguage = userData.language as Language;
            }

            let loadedSalesPipelines = Array.isArray(userData.project_pipelines) ? userData.project_pipelines : [];
            
            const healedSalesPipelines = loadedSalesPipelines.map((p: ProjectPipeline) => {
                const hasProjectStages = p.stages?.some(s => s.id.startsWith('S'));
                if (hasProjectStages && p.id === 'standard_sales') {
                    return { ...p, stages: [...DEFAULT_SALES_STAGES] };
                }
                return p;
            });

            if (healedSalesPipelines.length > 0) {
                setSalesPipelines(healedSalesPipelines);
                setActivePipelineId(healedSalesPipelines[0].id);
                setSalesPipeline(healedSalesPipelines[0].stages);
            } else {
                const defaultSales: ProjectPipeline = { id: 'standard_sales', name: 'Standard Sales', stages: [...DEFAULT_SALES_STAGES] };
                setSalesPipelines([defaultSales]);
                setActivePipelineId('standard_sales');
                setSalesPipeline([...DEFAULT_SALES_STAGES]);
            }
            
            if (userData.google_sheet_url) {
                setGoogleSheetUrl(userData.google_sheet_url);
                setIsSheetConnected(true);
                fetchSheetData(userData.google_sheet_url);
            }
            if (userData.auto_sync_enabled !== undefined) setAutoSyncEnabled(userData.auto_sync_enabled);
            
            if (userData.last_sync_at) {
                const lastSyncDate = new Date(userData.last_sync_at);
                if (isValidDate(lastSyncDate)) {
                    setLastSyncTime(lastSyncDate.toLocaleTimeString());
                }
            }
            
            let catalog = Array.isArray(userData.project_catalog) ? userData.project_catalog : [];
            if (catalog.length === 0) {
                catalog = [{
                    id: 'default_workflow',
                    name: 'Standard Projects',
                    stages: [...DEFAULT_PROJECT_STAGES]
                }];
            }
            setProjectCatalog(catalog);
            if (!activeProjectWorkflowId && catalog.length > 0) {
              setActiveProjectWorkflowId(catalog[0].id);
            }
            
            if (userData.team_members) setTeams(userData.team_members);
        } else {
             setSalesPipeline([...DEFAULT_SALES_STAGES]);
             setSalesPipelines([{ id: 'standard_sales', name: 'Standard Sales', stages: [...DEFAULT_SALES_STAGES] }]);
             setActivePipelineId('standard_sales');
             setProjectCatalog([{
                id: 'default_workflow',
                name: 'Standard Projects',
                stages: [...DEFAULT_PROJECT_STAGES]
             }]);
             setActiveProjectWorkflowId('default_workflow');
        }

        // Apply detected language to state and localStorage
        if (dbLanguage) {
            setLanguage(dbLanguage);
            localStorage.setItem('crm_language', dbLanguage);
        }
    } catch (e) {
        console.error("Settings fetch error", e);
    }
  };

  const updateAppSettings = async (payload: any) => {
    if (!user?.id) return;
    const { error } = await supabase
      .from('app_settings')
      .upsert({ user_id: user.id, ...payload, updated_at: new Date().toISOString() }, { onConflict: 'user_id' });
    return !error;
  };

  const fetchLeads = async (currentUser: any, profile: UserProfile | null) => {
    setIsLoading(true);
    let query = supabase.from('leads').select('*').order('created_at', { ascending: false });
    if (currentUser && profile && !profile.permissions?.admin) {
        query = query.eq('user_id', currentUser.id);
    }
    const { data } = await query;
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
            installationDate: item.installation_date,
            installationTeam: item.installation_team, 
            visitDate: item.visit_date,
            nextFollowUp: item.next_follow_up,
            pipelineId: item.pipeline_id,
            campaign_name: item.campaign_name,
            form_name: item.form_name
        })));
    }
    setIsLoading(false);
  };

  const mapLeadRow = (row: any) => {
    const findValue = (possibleKeys: string[]) => {
        const key = Object.keys(row).find(k => 
            possibleKeys.some(p => k.toLowerCase().replace(/[^a-z]/g, '') === p.toLowerCase().replace(/[^a-z]/g, ''))
        );
        return key ? row[key] : null;
    };

    const firstName = findValue(['first_name', 'nombre', 'fname', 'first']);
    const lastName = findValue(['last_name', 'apellido', 'lname', 'last']);
    const fullName = findValue(['full_name', 'name', 'nombre_completo', 'cliente', 'customer']);
    const finalName = fullName || (firstName && lastName ? `${firstName} ${lastName}` : firstName || lastName || 'Sheet Lead');

    return {
        campaign_name: findValue(['campaign_name', 'campaign', 'campaña']) || '-',
        form_name: findValue(['form_name', 'form', 'formulario']) || '-',
        name: String(finalName).trim(),
        email: (findValue(['email', 'correo', 'mail', 'e-mail']) || '-').toLowerCase().trim(),
        phone: String(findValue(['phone_number', 'phone', 'teléfono', 'celular', 'whatsapp', 'tel']) || '-').replace(/\D/g, '')
    };
  };

  const runAutoSync = async () => {
      if (isCurrentlySyncing.current || !googleSheetUrl || !user?.id) return;
      isCurrentlySyncing.current = true;
      setIsSyncing(true);

      try {
          const sheetIdMatch = googleSheetUrl.match(/\/d\/([a-zA-Z0-9-_]+)/);
          if (!sheetIdMatch) return;
          const exportUrl = `https://docs.google.com/spreadsheets/d/${sheetIdMatch[1]}/export?format=csv&t=${Date.now()}`;
          const response = await fetch(exportUrl);
          if (!response.ok) return;

          const buffer = await response.arrayBuffer();
          const workbook = XLSX.read(buffer, { type: 'array' });
          const worksheet = workbook.Sheets[workbook.SheetNames[0]];
          const json: any[] = XLSX.utils.sheet_to_json(worksheet);

          const mapped = json.map(row => mapLeadRow(row));
          const { data: existingLeads } = await supabase.from('leads').select('name, email, phone').eq('user_id', user.id);
          
          const existingLeadKeys = new Set(
            existingLeads?.map(l => {
              const namePart = (l.name || '').trim().toLowerCase();
              const emailPart = (l.email || '').trim().toLowerCase();
              const phonePart = String(l.phone || '').replace(/\D/g, '');
              return `${namePart}|${emailPart}|${phonePart}`;
            }).filter(Boolean)
          );

          const initialStatus = currentView === 'projects' ? (projectCatalog[0]?.stages[0]?.id || 'S0 New') : (salesPipeline[0]?.id || 'New');
          const seenInThisBatch = new Set<string>();

          const newLeadsToInsert = mapped.filter(row => {
              const rowNamePart = row.name.toLowerCase();
              const rowEmailPart = row.email === '-' ? '' : row.email;
              const rowPhonePart = row.phone;
              const compositeKey = `${rowNamePart}|${rowEmailPart}|${rowPhonePart}`;
              
              if (seenInThisBatch.has(compositeKey)) return false;
              const isFullDuplicate = existingLeadKeys.has(compositeKey);
              
              if (!isFullDuplicate && (row.email !== '-' || row.phone !== '' || rowNamePart !== 'sheet lead')) {
                  seenInThisBatch.add(compositeKey);
                  return true;
              }
              return false;
          }).map(l => ({
              name: l.name,
              email: l.email === '-' ? null : l.email,
              phone: l.phone === '' ? null : l.phone,
              campaign_name: l.campaign_name,
              form_name: l.form_name,
              source: 'Auto-Sync',
              status: initialStatus,
              priority: 'Medium',
              user_id: user.id
          }));

          if (newLeadsToInsert.length > 0) {
              await supabase.from('leads').insert(newLeadsToInsert);
              fetchLeads(user, userProfile);
              showToast(`Imported ${newLeadsToInsert.length} new unique leads!`, 'success');
          }

          const now = new Date();
          await updateAppSettings({ last_sync_at: now.toISOString() });
          setLastSyncTime(now.toLocaleTimeString());
          setExternalLeads(mapped);
      } catch (e) {
          console.error("[Auto-Sync] Error:", e);
      } finally {
          setIsSyncing(false);
          isCurrentlySyncing.current = false;
      }
  };

  const fetchSheetData = async (url: string) => {
    if (!url || !url.includes('google.com/spreadsheets')) return;
    setIsFetchingSheet(true);
    try {
        const sheetIdMatch = url.match(/\/d\/([a-zA-Z0-9-_]+)/);
        if (!sheetIdMatch) throw new Error("Invalid Google Sheets URL format.");
        const exportUrl = `https://docs.google.com/spreadsheets/d/${sheetIdMatch[1]}/export?format=csv&t=${Date.now()}`;
        const response = await fetch(exportUrl);
        if (!response.ok) throw new Error("Could not access sheet. Ensure it is shared as 'Public'.");
        const buffer = await response.arrayBuffer();
        const workbook = XLSX.read(buffer, { type: 'array' });
        const worksheet = workbook.Sheets[workbook.SheetNames[0]];
        const json: any[] = XLSX.utils.sheet_to_json(worksheet);
        const mapped = json.map(row => mapLeadRow(row));
        setExternalLeads(mapped);
        setIsSheetConnected(true);
    } catch (err: any) {
        showToast("Error: " + err.message, 'error');
        setIsSheetConnected(false);
    } finally {
        setIsFetchingSheet(false);
    }
  };

  const handleSaveSheetUrl = async () => {
    if (!googleSheetUrl) return;
    setIsSyncing(true);
    const success = await updateAppSettings({ google_sheet_url: googleSheetUrl });
    if (success) {
        localStorage.setItem('last_google_sheet_url', googleSheetUrl);
        await fetchSheetData(googleSheetUrl);
        showToast("Connected to Google Sheet!", 'success');
    }
    setIsSyncing(false);
  };

  const handleDisconnectSheet = async () => {
      setConfirmModal({
        isOpen: true,
        title: 'Disconnect Sheet?',
        message: 'This will stop auto-syncing leads from this Google Sheet.',
        variant: 'danger',
        confirmText: 'Disconnect',
        onConfirm: async () => {
            setIsSyncing(true);
            const success = await updateAppSettings({ google_sheet_url: null, auto_sync_enabled: false });
            if (success) {
                setGoogleSheetUrl('');
                setIsSheetConnected(false);
                setAutoSyncEnabled(false);
                setExternalLeads([]);
                showToast("Sheet disconnected.", 'info');
            }
            setIsSyncing(false);
        }
      });
  };

  const handleToggleAutoSync = async () => {
      const newState = !autoSyncEnabled;
      setIsSyncing(true);
      const success = await updateAppSettings({ auto_sync_enabled: newState });
      if (success) {
          setAutoSyncEnabled(newState);
          showToast(newState ? "Auto-Sync Enabled" : "Auto-Sync Disabled", "info");
      }
      setIsSyncing(false);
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

  const openStockModal = (item?: StockItem) => {
      if (item) {
          setStockForm({ id: item.id, name: item.name, supplier: item.supplier, qty: item.quantity.toString(), unit: item.unit });
          setIsEditingStock(true);
      } else {
          setStockForm({ id: '', name: '', supplier: '', qty: '', unit: 'piece' });
          setIsEditingStock(false);
      }
      setIsStockModalOpen(true);
  };

  const handleSaveStock = async (e: React.FormEvent) => {
      e.preventDefault();
      if(!stockForm.name) return;
      const payload = { name: stockForm.name, supplier: stockForm.supplier || 'Unknown', quantity: Number(stockForm.qty) || 0, unit: stockForm.unit, user_id: user?.id };
      if (isEditingStock && stockForm.id) {
           const { error } = await supabase.from('stock_items').update(payload).eq('id', stockForm.id);
           if (!error) { fetchStock(user, userProfile); setIsStockModalOpen(false); showToast("Stock updated", 'success'); }
      } else {
           const { error } = await supabase.from('stock_items').insert([payload]);
           if (!error) { fetchStock(user, userProfile); setIsStockModalOpen(false); showToast("Item added", 'success'); }
      }
  };

  const handleDeleteStock = async (id: string) => {
      setConfirmModal({
        isOpen: true,
        title: 'Delete Item?',
        message: 'Are you sure?',
        onConfirm: async () => {
          await supabase.from('stock_items').delete().eq('id', id);
          fetchStock(user, userProfile);
          showToast("Item deleted", 'info');
        }
      });
  };

  const openInvoiceModal = (invoice?: Invoice) => {
      if (invoice) {
          setIsEditingInvoice(true);
          setInvoiceForm({ id: invoice.id, client_name: invoice.client_name, amount: invoice.amount, status: invoice.status, due_date: invoice.due_date ? invoice.due_date.split('T')[0] : '', invoice_number: invoice.invoice_number });
      } else {
          setIsEditingInvoice(false);
          setInvoiceForm({ client_name: '', amount: 0, status: 'Pending', due_date: '', invoice_number: '' });
      }
      setIsInvoiceModalOpen(true);
  };

  const handleSaveInvoice = async (e: React.FormEvent) => {
      e.preventDefault();
      if(!invoiceForm.client_name) return;
      const payload = { invoice_number: invoiceForm.invoice_number || `INV-${Math.floor(Math.random()*10000)}`, client_name: invoiceForm.client_name, amount: Number(invoiceForm.amount) || 0, status: invoiceForm.status, due_date: invoiceForm.due_date ? new Date(invoiceForm.due_date).toISOString() : null, user_id: user?.id };
      if (isEditingInvoice && invoiceForm.id) {
          const { error } = await supabase.from('invoices').update(payload).eq('id', invoiceForm.id);
          if (!error) { fetchInvoices(user, userProfile); setIsInvoiceModalOpen(false); showToast("Invoice updated", 'success'); }
      } else {
          const { error } = await supabase.from('invoices').insert([payload]);
          if (!error) { fetchInvoices(user, userProfile); setIsInvoiceModalOpen(false); showToast("Invoice created", 'success'); }
      }
  };

  const handleDeleteInvoice = async (id: string) => {
      setConfirmModal({
        isOpen: true,
        title: 'Delete Invoice?',
        message: 'This will permanently delete the invoice record.',
        onConfirm: async () => {
          await supabase.from('invoices').delete().eq('id', id);
          fetchInvoices(user, userProfile);
          showToast("Invoice deleted", 'info');
        }
      });
  };

  const handleUpdateLead = (updated: Lead) => {
      setLeads(prev => (prev || []).map(l => l.id === updated.id ? updated : l));
      if (selectedLead?.id === updated.id) setSelectedLead(updated);
  };

  const handleOpenModal = (status: LeadStatus) => {
      setModalDefaultStatus(status);
      setIsModalOpen(true);
  };

  const handleAddLead = async (leadData: Omit<Lead, 'id' | 'rating' | 'lastContacted' | 'age' | 'createdAt'>) => {
    try {
      const cleanData = {
        name: leadData.name,
        status: leadData.status,
        priority: leadData.priority,
        phone: leadData.phone,
        email: leadData.email,
        location: leadData.location,
        source: leadData.source || 'Manual',
        value: Number(leadData.value) || 0,
        user_id: user?.id,
        created_at: new Date().toISOString()
      };

      const { error } = await supabase.from('leads').insert([cleanData]);
      if (error) throw error;
      
      showToast(language === 'fr' ? 'Ajouté avec succès' : 'Added successfully', 'success');
      fetchLeads(user, userProfile);
    } catch (err: any) {
      console.error("Error adding lead:", err);
      // Improved error reporting to avoid [object Object] in Toast
      const errorMsg = typeof err === 'string' ? err : (err.message || err.details || JSON.stringify(err));
      showToast(language === 'fr' ? `Erreur : ${errorMsg}` : `Error: ${errorMsg}`, 'error');
    }
  };

  const handleSyncToCrm = async () => {
    if ((externalLeads || []).length === 0) return;
    setConfirmModal({
      isOpen: true,
      title: 'Sync New Leads?',
      message: `Scanning sheet for new clients... Duplicates within the sheet and matching existing records will be skipped.`,
      variant: 'info',
      confirmText: 'Sync Now',
      onConfirm: () => runAutoSync()
    });
  };

  const handleExportLeads = (dataToExport: Lead[], fileName: string) => {
    try {
        const ws = XLSX.utils.json_to_sheet((dataToExport || []).map(l => ({
            Name: l.name,
            Email: l.email,
            Phone: l.phone,
            Status: l.status,
            Priority: l.priority,
            Value: l.value || l.budget || 0,
            Source: l.source,
            Created: l.createdAt
        })));
        const wb = XLSX.utils.book_new();
        XLSX.utils.book_append_sheet(wb, ws, "Leads");
        XLSX.writeFile(wb, `${fileName}_${new Date().toISOString().split('T')[0]}.xlsx`);
        showToast(`Exported ${dataToExport.length} leads`, 'success');
    } catch (err) {
        console.error("Export failed", err);
        showToast("Failed to export leads", "error");
    }
  };

  const handleImportLeads = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsSyncing(true);
    const reader = new FileReader();
    reader.onload = async (evt) => {
        try {
            const bstr = evt.target?.result;
            const wb = XLSX.read(bstr, { type: 'binary' });
            const data = XLSX.utils.sheet_to_json(wb.Sheets[wb.SheetNames[0]]);
            
            const mapped = data.map(row => mapLeadRow(row));
            
            // Fixed initial status detection for projects vs sales
            const initialStatus = activePipelineConfig.stages?.[0]?.id || (currentView === 'projects' ? 'S0 New' : 'New');
            
            const newLeads = mapped.map(l => ({
                name: l.name,
                email: l.email === '-' ? null : l.email,
                phone: l.phone === '' ? null : l.phone,
                source: 'File Import',
                status: initialStatus,
                priority: 'Medium',
                user_id: user.id
            }));

            if (newLeads.length > 0) {
                const { error } = await supabase.from('leads').insert(newLeads);
                if (error) throw error;
                fetchLeads(user, userProfile);
                showToast(`Imported ${newLeads.length} leads!`, 'success');
            }
        } catch (err: any) {
            console.error("Import failed:", err);
            const errorMsg = typeof err === 'string' ? err : (err.message || err.details || JSON.stringify(err));
            showToast("Import failed: " + errorMsg, 'error');
        } finally {
            setIsSyncing(false);
            if (importInputRef.current) importInputRef.current.value = '';
        }
    };
    reader.readAsBinaryString(file);
  };

  const stats = useMemo(() => {
     const currentLeads = leads || [];
     const endOfSelectedDate = new Date(dashboardDate);
     endOfSelectedDate.setHours(23, 59, 59, 999);
     
     const snapshotLeads = currentLeads.filter(l => {
         if (!l.createdAt) return false;
         const d = new Date(l.createdAt);
         return isValidDate(d) && d <= endOfSelectedDate;
     });
     
     const newLeadsCount = snapshotLeads.filter(l => l.status === 'New' || l.status === 'S0 New').length;
     const inProd = snapshotLeads.filter(l => l.status && l.status.includes('S2')).length;
     const install = snapshotLeads.filter(l => l.status && l.status.includes('S3')).length;
     const activePipelineLeads = snapshotLeads.filter(l => l.status && !['Lost', 'Disqualified', 'Converted', 'S4 Closed'].includes(l.status));
     
     const totalPipelineValue = activePipelineLeads.reduce((acc, curr) => acc + (Number(curr.value) || Number(curr.budget) || 0), 0);
     const wonLeads = snapshotLeads.filter(l => ['Converted', 'S4 Closed'].includes(l.status)).length;
     const totalClosed = snapshotLeads.filter(l => l.status && ['Converted', 'Lost', 'Disqualified', 'S4 Closed'].includes(l.status)).length;
     const conversionRate = totalClosed > 0 ? Math.round((wonLeads / totalClosed) * 100) : 0;
     const activeProjectsCount = snapshotLeads.filter(l => l.status && l.status.startsWith('S') && l.status !== 'S4 Closed').length;
     const productionValue = snapshotLeads.filter(l => l.status && l.status.includes('S2')).reduce((sum, l) => sum + (Number(l.value) || Number(l.budget) || 0), 0);
     
     return { 
         newLeads: newLeadsCount, inProd, install,
         totalPipelineValue, conversionRate, 
         activeProjectsCount, productionValue
     };
  }, [leads, dashboardDate]);

  const activePipelineConfig = useMemo(() => {
    if (currentView === 'projects') {
        const activeWorkflow = (projectCatalog || []).find(p => p.id === activeProjectWorkflowId) || (projectCatalog || [])[0];
        const stages = activeWorkflow?.stages || [...DEFAULT_PROJECT_STAGES];
        return { name: activeWorkflow?.name || t.projects, stages };
    }
    
    const p = (salesPipelines || []).find(p => p.id === activePipelineId);
    if (p) {
        const hasProjectStages = p.stages?.some(s => s.id.startsWith('S'));
        if (hasProjectStages && p.id === 'standard_sales') {
            return { name: p.name, stages: [...DEFAULT_SALES_STAGES] };
        }
        return { name: p.name, stages: p.stages || [] };
    }
    
    return { name: t.sales_pipeline, stages: [...DEFAULT_SALES_STAGES] };
  }, [currentView, activePipelineId, activeProjectWorkflowId, salesPipelines, projectCatalog, t]);

  const filteredLeads = useMemo(() => {
    const currentLeads = leads || [];
    const activeStageIds = activePipelineConfig.stages.map(s => s.id);
    let filtered = currentLeads.filter(l => activeStageIds.includes(l.status));

    if (pipelineSearch) {
        const s = pipelineSearch.toLowerCase();
        filtered = filtered.filter(l => l.name?.toLowerCase().includes(s) || (l.phone && l.phone.toLowerCase().includes(s)) || (l.location && l.location.toLowerCase().includes(s)));
    }
    if (pipelineStatusFilter !== 'All') filtered = filtered.filter(l => l.status === pipelineStatusFilter);
    if (pipelinePriorityFilter !== 'All') filtered = filtered.filter(l => l.priority === pipelinePriorityFilter);
    if (pipelineSourceFilter !== 'All') filtered = filtered.filter(l => l.source === pipelineSourceFilter);
    
    filtered = [...filtered].sort((a, b) => {
        const dateA = a.createdAt ? new Date(a.createdAt).getTime() : 0;
        const dateB = b.createdAt ? new Date(b.createdAt).getTime() : 0;
        if (pipelineSortOrder === 'newest') return dateB - dateA;
        if (pipelineSortOrder === 'oldest') return dateA - dateB;
        if (pipelineSortOrder === 'value') return (Math.max(Number(b.value) || 0, Number(b.budget) || 0)) - (Math.max(Number(a.value) || 0, Number(a.budget) || 0));
        return 0;
    });
    return filtered;
  }, [leads, activePipelineConfig, pipelineSearch, pipelineStatusFilter, pipelinePriorityFilter, pipelineSourceFilter, pipelineSortOrder]);

  const getStatusColor = (status: string) => {
    const allPossibleStages = [...DEFAULT_SALES_STAGES, ...DEFAULT_PROJECT_STAGES, ...((projectCatalog || []).flatMap(c => c.stages || [])), ...((salesPipelines || []).flatMap(p => p.stages || []))];
    const match = allPossibleStages.find(s => s.id === status);
    return match ? match.color : 'bg-gray-400';
  };

  const handleMonthChange = (offset: number) => {
      const next = new Date(viewDate);
      next.setMonth(next.getMonth() + offset);
      setViewDate(next);
  };

  const renderCustomDatePicker = () => {
    const year = viewDate.getFullYear();
    const month = viewDate.getMonth();
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const firstDayOfMonth = new Date(year, month, 1).getDay();

    const days = [];
    const prevMonthDays = new Date(year, month, 0).getDate();
    for (let i = firstDayOfMonth - 1; i >= 0; i--) {
        days.push({ day: prevMonthDays - i, current: false });
    }
    for (let i = 1; i <= daysInMonth; i++) {
        days.push({ day: i, current: true });
    }
    const remaining = 42 - days.length;
    for (let i = 1; i <= remaining; i++) {
        days.push({ day: i, current: false });
    }

    return (
        <div className="relative">
            <button 
                onClick={() => {
                    setIsDatePickerOpen(!isDatePickerOpen);
                    if (!isDatePickerOpen) setViewDate(new Date(dashboardDate));
                }}
                className={`flex items-center gap-3 bg-white border rounded-lg px-4 py-2 shadow-sm transition-all group ${isDatePickerOpen ? 'border-brand-blue ring-2 ring-brand-blue/10' : 'border-beige-300'}`}
            >
                <Calendar size={18} className="text-brand-blue" />
                <span className="text-sm font-bold text-gray-800">
                    {dashboardDate.toLocaleDateString('en-US', { month: '2-digit', day: '2-digit', year: 'numeric' })}
                </span>
                <div className="flex items-center gap-1 text-gray-400 ml-2">
                   <Calendar size={14} />
                   <ChevronDown size={14} className={`transition-transform ${isDatePickerOpen ? 'rotate-180' : ''}`} />
                </div>
            </button>

            {isDatePickerOpen && (
                <>
                    <div className="fixed inset-0 z-40" onClick={() => setIsDatePickerOpen(false)}></div>
                    <div className="absolute top-full right-0 mt-2 w-72 bg-[#333333] text-white rounded-lg shadow-2xl p-4 z-[50] animate-in fade-in slide-in-from-top-2 border border-white/5">
                        <div className="flex justify-between items-center mb-6 px-1">
                            <button className="flex items-center gap-1 font-bold text-sm hover:text-brand-orange transition-colors">
                                {viewDate.toLocaleString('en-US', { month: 'long', year: 'numeric' })}
                                <ChevronDown size={14} />
                            </button>
                            <div className="flex gap-4 items-center">
                                <button onClick={() => handleMonthChange(-1)} className="hover:text-brand-orange transition-colors"><ArrowUp size={16} /></button>
                                <button onClick={() => handleMonthChange(1)} className="hover:text-brand-orange transition-colors"><ArrowDown size={16} /></button>
                            </div>
                        </div>

                        <div className="grid grid-cols-7 gap-y-2 text-center mb-2">
                            {['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'].map(d => (
                                <div key={d} className="text-[11px] font-bold text-[#3B82F6]">{d}</div>
                            ))}
                            {days.map((d, i) => {
                                const isSelected = d.current && 
                                    d.day === dashboardDate.getDate() && 
                                    month === dashboardDate.getMonth() && 
                                    year === dashboardDate.getFullYear();
                                
                                return (
                                    <button 
                                        key={i} 
                                        disabled={!d.current}
                                        onClick={() => {
                                            const selected = new Date(year, month, d.day);
                                            setDashboardDate(selected);
                                            setIsDatePickerOpen(false);
                                        }}
                                        className={`text-xs h-8 flex items-center justify-center rounded transition-all ${!d.current ? 'text-gray-500' : isSelected ? 'bg-brand-blue text-white font-bold' : 'hover:bg-white/10'}`}
                                    >
                                        {d.day}
                                    </button>
                                );
                            })}
                        </div>

                        <div className="flex justify-between items-center pt-3 border-t border-white/10 mt-2">
                            <button onClick={() => { setDashboardDate(new Date()); setIsDatePickerOpen(false); }} className="text-[#3B82F6] text-sm font-bold hover:text-blue-400">Clear</button>
                            <button onClick={() => { setDashboardDate(new Date()); setIsDatePickerOpen(false); }} className="text-[#3B82F6] text-sm font-bold hover:text-blue-400">Today</button>
                        </div>
                    </div>
                </>
            )}
        </div>
    );
  };

  const renderHome = () => (
    <div className="p-8 max-w-7xl mx-auto space-y-8 animate-in fade-in">
        <div className="flex justify-between items-end">
            <div>
                <h2 className="text-3xl font-bold text-gray-800 tracking-tight">{t.dashboard}</h2>
                <p className="text-gray-500 mt-1">{t.dashboard_desc}</p>
            </div>
            {renderCustomDatePicker()}
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <StatsCard title={t.total_pipeline_value} value={`$${stats.totalPipelineValue.toLocaleString()}`} subtitle={`Until ${dashboardDate.toLocaleDateString()}`} type="opportunity" />
            <StatsCard title={t.revenue_production} value={`$${stats.productionValue.toLocaleString()}`} subtitle={`${stats.inProd} ${t.active_projects}`} type="production" />
            <div className="bg-white rounded-xl p-6 shadow-sm border border-beige-300 flex flex-col justify-between relative overflow-hidden group hover:border-brand-orange/30 transition-colors">
                <div className="relative z-10">
                    <h3 className="text-sm font-medium text-gray-500 mb-1">{t.win_rate}</h3>
                    <div className="text-3xl font-bold text-gray-800">{stats.conversionRate}%</div>
                    <p className="text-xs text-gray-400 mt-1">{t.leads_converted}</p>
                </div>
                <div className="absolute right-0 bottom-0 opacity-10 transform translate-x-4 translate-y-4 group-hover:scale-110 transition-transform">
                    <BarChart3 size={100} className="text-brand-orange"/>
                </div>
            </div>
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="bg-white rounded-2xl border border-beige-300 p-6 shadow-sm">
                <h3 className="font-bold text-gray-800 mb-4 flex items-center gap-2"><Plus size={18} className="text-brand-blue"/> {t.recent_activity}</h3>
                <div className="space-y-4">
                    {leads.slice(0, 5).map(l => (
                        <div key={l.id} className="flex items-center justify-between border-b border-gray-50 pb-2">
                            <div className="flex items-center gap-3">
                                <div className={`w-2 h-2 rounded-full ${getStatusColor(l.status)}`}></div>
                                <div className="text-sm font-bold text-gray-700">{l.name}</div>
                            </div>
                            <div className="text-xs text-gray-400 font-medium">{timeAgo(l.createdAt)}</div>
                        </div>
                    ))}
                    {leads.length === 0 && <p className="text-center text-gray-400 italic py-4">{t.no_recent_activity}</p>}
                </div>
            </div>
            <div className="bg-white rounded-2xl border border-beige-300 p-6 shadow-sm">
                <h3 className="font-bold text-gray-800 mb-4 flex items-center gap-2"><TrendingUp size={18} className="text-brand-green"/> {t.conversion_insights}</h3>
                <div className="space-y-4">
                    <div className="flex justify-between items-center text-sm font-bold">
                        <span className="text-gray-500">Pipeline Quality</span>
                        <span className="text-brand-green">High</span>
                    </div>
                    <div className="w-full bg-gray-100 rounded-full h-2">
                        <div className="bg-brand-green h-2 rounded-full w-[70%] shadow-sm"></div>
                    </div>
                    <div className="flex justify-between items-center text-sm font-bold pt-2">
                        <span className="text-gray-500">{t.active_pipeline_leads}</span>
                        <span className="text-gray-800">{stats.newLeads + stats.inProd + stats.install} {t.clients}</span>
                    </div>
                </div>
            </div>
        </div>
    </div>
  );

  const renderPipeline = () => {
    const { stages: activeConfig } = activePipelineConfig;
    return (
      <div className="p-8 h-screen flex flex-col overflow-hidden animate-in fade-in">
          <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center mb-6 gap-4 shrink-0">
              <div className="flex items-center gap-4">
                  <div className="relative">
                      <button onClick={() => setIsPipelineSelectorOpen(!isPipelineSelectorOpen)} className="flex items-center gap-3 bg-white border border-beige-300 rounded-xl px-5 py-2.5 shadow-sm hover:bg-gray-50 transition-all group">
                        <div className="bg-brand-orange/10 p-1.5 rounded-lg text-brand-orange"><PipelineIcon size={20} /></div>
                        <div className="text-left">
                            <div className="text-[10px] font-bold text-gray-400 uppercase tracking-widest leading-none mb-1">ACTIVE PIPELINE</div>
                            <div className="text-sm font-bold text-gray-800 flex items-center gap-2">{activePipelineConfig.name}<ChevronDown size={14} className={`text-gray-400 transition-transform ${isPipelineSelectorOpen ? 'rotate-180' : ''}`} /></div>
                        </div>
                      </button>
                      {isPipelineSelectorOpen && (
                          <>
                            <div className="fixed inset-0 z-40" onClick={() => setIsPipelineSelectorOpen(false)}></div>
                            <div className="absolute top-full left-0 mt-2 w-72 bg-white rounded-2xl shadow-2xl border border-beige-300 z-50 overflow-hidden py-2 animate-in slide-in-from-top-2">
                                <div className="px-4 py-2 text-[10px] font-bold text-gray-400 uppercase tracking-widest border-b border-gray-50 mb-1">{t.my_pipelines}</div>
                                {(salesPipelines || []).map(p => (
                                    <button key={p.id} onClick={() => { setActivePipelineId(p.id); setIsPipelineSelectorOpen(false); }} className={`w-full flex items-center justify-between px-4 py-3 text-sm font-bold transition-all hover:bg-beige-100 ${activePipelineId === p.id ? 'text-brand-orange bg-orange-50/50' : 'text-gray-700'}`}>
                                        <div className="flex items-center gap-3"><PipelineIcon size={18}/> {p.name}</div>
                                        {activePipelineId === p.id && <CheckCircle2 size={16} />}
                                    </button>
                                ))}
                            </div>
                          </>
                      )}
                  </div>
              </div>
              <div className="flex items-center gap-3">
                  <div className="flex bg-white p-1.5 rounded-xl border border-beige-300 shadow-sm gap-1.5">
                      <button onClick={() => handleExportLeads(filteredLeads, "pipeline_leads")} className="flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-bold text-gray-500 hover:text-brand-orange hover:bg-orange-50 transition-all"><Download size={14}/> {t.export_leads}</button>
                      <button onClick={() => importInputRef.current?.click()} className="flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-bold text-gray-500 hover:text-brand-orange hover:bg-orange-50 transition-all"><Upload size={14}/> {t.import_leads}</button>
                      <div className="w-px bg-beige-300 mx-1 self-stretch my-1.5"></div>
                      <button onClick={() => setPipelineView('pipeline')} className={`p-2 rounded-lg transition-all ${pipelineView === 'pipeline' ? 'bg-brand-orange text-white shadow-sm' : 'text-gray-400 hover:text-gray-600'}`}><PipelineIcon size={18}/></button>
                      <button onClick={() => setPipelineView('table')} className={`p-2 rounded-lg transition-all ${pipelineView === 'table' ? 'bg-brand-orange text-white shadow-sm' : 'text-gray-400 hover:text-gray-600'}`}><TableIcon size={18}/></button>
                  </div>
                  <button onClick={() => handleOpenModal(activeConfig[0]?.id || 'New')} className="bg-brand-orange hover:bg-orange-700 text-white px-6 py-2.5 rounded-xl font-bold shadow-lg transition-all flex items-center gap-2 shadow-orange-500/20"><Plus size={20}/> {t.new_lead}</button>
              </div>
          </div>
          <div className="flex-1 overflow-hidden">
              {pipelineView === 'pipeline' ? (
                  <div className="flex gap-6 h-full overflow-x-auto pb-4 scrollbar-hide">
                      {(activeConfig || []).map(stage => {
                          const stageLeads = (filteredLeads || []).filter(l => l.status === stage.id);
                          return (
                              <div key={stage.id} className="w-80 flex flex-col bg-white/40 rounded-2xl border border-beige-300 overflow-hidden shadow-sm shrink-0">
                                  <div className="p-4 border-b border-beige-300 bg-white flex justify-between items-center shrink-0">
                                      <div className="flex items-center gap-2">
                                          <div className={`w-3 h-3 rounded-full ${stage.color}`}></div>
                                          <h3 className="font-bold text-gray-700">{stage.label}</h3>
                                          <span className="text-[10px] font-bold bg-gray-100 text-gray-500 px-1.5 py-0.5 rounded-full">{stageLeads.length}</span>
                                      </div>
                                  </div>
                                  <div className="flex-1 overflow-y-auto p-4 space-y-4">{stageLeads.map(lead => <LeadCard key={lead.id} lead={lead} onClick={setSelectedLead} onUpdate={handleUpdateLead} />)}</div>
                              </div>
                          );
                      })}
                  </div>
              ) : (
                  <div className="bg-white rounded-2xl border border-beige-300 overflow-auto h-full shadow-sm">
                      <table className="w-full text-left">
                          <thead className="bg-gray-50 border-b border-gray-100 sticky top-0 z-10"><tr><th className="px-6 py-4 text-[10px] font-bold text-gray-900 uppercase tracking-widest">{t.full_name}</th><th className="px-6 py-4 text-[10px] font-bold text-gray-900 uppercase tracking-widest">{t.status}</th><th className="px-6 py-4 text-[10px] font-bold text-gray-900 uppercase tracking-widest">{t.value}</th></tr></thead>
                          <tbody className="divide-y divide-gray-50">
                              {(filteredLeads || []).map(lead => (
                                  <tr key={lead.id} onClick={() => setSelectedLead(lead)} className="hover:bg-beige-100/30 transition-colors cursor-pointer"><td className="px-6 py-4 font-bold text-gray-800">{lead.name}</td><td className="px-6 py-4"><span className={`px-2 py-1 rounded-full text-[10px] font-bold text-white ${getStatusColor(lead.status)}`}>{lead.status}</span></td><td className="px-6 py-4 font-bold text-gray-900">${(lead.value || lead.budget || 0).toLocaleString()}</td></tr>
                              ))}
                          </tbody>
                      </table>
                  </div>
              )}
          </div>
      </div>
    );
  };

  const renderProjects = () => {
    const activeWorkflow = (projectCatalog || []).find(p => p.id === activeProjectWorkflowId) || (projectCatalog || [])[0];
    const { stages: workflowStages } = activePipelineConfig;
    const projectLeads = leads.filter(l => workflowStages.some(s => s.id === l.status));

    return (
      <div className="p-8 h-screen flex flex-col overflow-hidden animate-in fade-in">
          <div className="flex flex-col lg:flex-row justify-between items-start lg:items-end mb-6 gap-4 shrink-0">
              <div className="flex items-center gap-4">
                  <div className="relative">
                      <button onClick={() => setIsProjectWorkflowSelectorOpen(!isProjectWorkflowSelectorOpen)} className="flex items-center gap-3 bg-white border border-beige-300 rounded-xl px-5 py-2.5 shadow-sm hover:bg-gray-50 transition-all group min-w-[240px]">
                        <div className="bg-brand-orange/10 p-1.5 rounded-lg text-brand-orange"><Hammer size={20} /></div>
                        <div className="text-left flex-1">
                            <div className="text-[10px] font-bold text-gray-400 uppercase tracking-widest leading-none mb-1">{t.project_registry}</div>
                            <div className="text-sm font-bold text-gray-800 flex items-center justify-between gap-2">{activeWorkflow?.name || 'Projects'}<ChevronDown size={14} className={`text-gray-400 transition-transform ${isProjectWorkflowSelectorOpen ? 'rotate-180' : ''}`} /></div>
                        </div>
                      </button>
                      {isProjectWorkflowSelectorOpen && (
                          <>
                            <div className="fixed inset-0 z-40" onClick={() => setIsProjectWorkflowSelectorOpen(false)}></div>
                            <div className="absolute top-full left-0 mt-2 w-72 bg-white rounded-2xl shadow-2xl border border-beige-300 z-50 overflow-hidden py-2 animate-in slide-in-from-top-2">
                                <div className="px-4 py-2 text-[10px] font-bold text-gray-400 uppercase tracking-widest border-b border-gray-50 mb-1">{t.select_project_type}</div>
                                {(projectCatalog || []).map(p => (
                                    <button key={p.id} onClick={() => { setActiveProjectWorkflowId(p.id); setIsProjectWorkflowSelectorOpen(false); }} className={`w-full flex items-center justify-between px-4 py-3 text-sm font-bold transition-all hover:bg-beige-100 ${activeProjectWorkflowId === p.id ? 'text-brand-orange bg-orange-50/50' : 'text-gray-700'}`}>
                                        <div className="flex items-center gap-3"><Hammer size={18}/> {p.name}</div>
                                        {activeProjectWorkflowId === p.id && <CheckCircle2 size={16} />}
                                    </button>
                                ))}
                            </div>
                          </>
                      )}
                  </div>
              </div>
              <div className="flex items-center gap-3">
                  <div className="flex bg-white p-1.5 rounded-xl border border-beige-300 shadow-sm gap-1.5">
                      <button onClick={() => handleExportLeads(projectLeads, `${activeWorkflow?.name || 'Projects'}_export`)} className="flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-bold text-gray-500 hover:text-brand-orange hover:bg-orange-50 transition-all"><Download size={14}/> {t.export_data}</button>
                      <button onClick={() => importInputRef.current?.click()} className="flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-bold text-gray-500 hover:text-brand-orange hover:bg-orange-50 transition-all"><Upload size={14}/> {t.import_data}</button>
                  </div>
                  <button onClick={() => handleOpenModal(workflowStages[0]?.id || 'S0 New')} className="bg-brand-orange hover:bg-orange-700 text-white px-6 py-2.5 rounded-xl font-bold shadow-lg transition-all flex items-center gap-2"><Plus size={20}/> {t.new_client}</button>
              </div>
          </div>
          <div className="flex-1 overflow-x-auto pb-4 scrollbar-hide">
              <div className="flex gap-6 h-full min-w-max">
                  {(workflowStages || []).map(stage => {
                      const stageLeads = leads.filter(l => l.status === stage.id);
                      return (
                          <div key={stage.id} className="w-80 flex flex-col bg-white/40 rounded-2xl border border-beige-300 overflow-hidden shadow-sm">
                              <div className="p-4 border-b border-beige-300 bg-white flex justify-between items-center shrink-0">
                                  <div className="flex items-center gap-2"><div className={`w-3 h-3 rounded-full ${stage.color}`}></div><h3 className="font-bold text-gray-700">{stage.label}</h3><span className="text-[10px] font-bold bg-gray-100 text-gray-500 px-1.5 py-0.5 rounded-full">{stageLeads.length}</span></div>
                              </div>
                              <div className="flex-1 overflow-y-auto p-4 space-y-4">{stageLeads.map(lead => <LeadCard key={lead.id} lead={lead} onClick={setSelectedLead} onUpdate={handleUpdateLead} />)}</div>
                          </div>
                      );
                  })}
              </div>
          </div>
      </div>
    );
  };

  const renderSidebar = () => {
    const navItems = [
      { id: 'home', label: t.home, icon: <Home size={20} /> },
      { id: 'pipeline', label: t.sales_pipeline, icon: <PipelineIcon size={20} /> },
      { id: 'projects', label: t.projects, icon: <Hammer size={20} /> },
      { id: 'calendar', label: t.calendar, icon: <Calendar size={20} /> },
      { id: 'stock', label: t.inventory, icon: <Package size={20} /> },
      { id: 'billing', label: t.billing, icon: <FileText size={20} /> },
      { id: 'facebook_leads', label: t.lead_sync, icon: <Database size={20} /> }
    ];
    return (
      <aside className="w-64 bg-[#fcfbf9] border-r border-beige-300 h-screen fixed left-0 top-0 z-30 flex flex-col shadow-sm">
        <div className="p-6 border-b border-beige-300">
            <div className="flex items-center gap-2 mb-1">
                <div className="bg-brand-orange text-white p-1.5 rounded-lg shadow-sm">
                    <BarChart3 size={20} />
                </div>
                <span className="text-xl font-bold tracking-tight text-gray-900">{crmTitle}</span>
            </div>
            <p className="text-[10px] font-bold text-gray-400 uppercase tracking-[0.2em]">{crmSubtitle}</p>
        </div>
        <nav className="flex-1 overflow-y-auto py-6 px-4 space-y-1">{navItems.map(item => (<button key={item.id} onClick={() => { setCurrentView(item.id as any); setSelectedLead(null); }} className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-bold transition-all ${currentView === item.id ? 'bg-brand-orange text-white shadow-lg shadow-orange-500/20' : 'text-gray-500 hover:bg-beige-100 hover:text-gray-900'}`}>{item.icon}{item.label}</button>))}</nav>
        <div className="p-4 border-t border-beige-300 space-y-1">
          <button onClick={() => setCurrentView('settings')} className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-bold transition-all ${currentView === 'settings' ? 'bg-gray-100 text-gray-900' : 'text-gray-500 hover:bg-beige-100 hover:text-gray-900'}`}><SettingsIcon size={20} />{t.settings}</button>
          <button onClick={() => setCurrentView('profile')} className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-bold transition-all ${currentView === 'profile' ? 'bg-gray-100 text-gray-900' : 'text-gray-500 hover:bg-beige-100 hover:text-gray-900'}`}><User size={20} />{t.profile}</button>
          <button onClick={onLogout} className="w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-bold text-red-500 hover:bg-red-50 transition-all"><LogOut size={20} />{t.logout}</button>
        </div>
      </aside>
    );
  };

  const renderStock = () => (
    <div className="p-8 max-w-7xl mx-auto space-y-8 animate-in fade-in relative h-full flex flex-col">
        <div className="flex justify-between items-end"><div><h2 className="text-3xl font-bold text-gray-800 tracking-tight">{t.inventory}</h2><p className="text-gray-500 mt-1">{t.inventory_desc}</p></div><button onClick={() => openStockModal()} className="bg-brand-orange text-white px-6 py-3 rounded-xl font-bold shadow-sm hover:shadow-md transition-shadow">+ {t.add_material}</button></div>
        <div className="bg-white rounded-2xl shadow-sm border border-beige-300 overflow-hidden"><table className="w-full text-left"><thead className="bg-gray-50 border-b border-gray-100"><tr><th className="px-6 py-4 text-[10px] font-bold text-gray-900 uppercase tracking-widest opacity-100">{t.item_name}</th><th className="px-6 py-4 text-[10px] font-bold text-gray-900 uppercase tracking-widest opacity-100">{t.quantity}</th><th className="px-6 py-4 text-right text-[10px] font-bold text-gray-900 uppercase tracking-widest opacity-100">{t.actions}</th></tr></thead><tbody className="divide-y">{(stockItems || []).map(item => (<tr key={item.id} className="hover:bg-gray-50/50 transition-colors"><td className="px-6 py-4 font-bold text-gray-800">{item.name}</td><td className="px-6 py-4 text-gray-700 font-bold">{item.quantity} {item.unit}</td><td className="px-6 py-4 text-right flex justify-end gap-2"><button onClick={() => openStockModal(item)} className="p-2 text-gray-400 hover:text-brand-orange hover:bg-orange-50 rounded-lg transition-all"><Edit2 size={16}/></button><button onClick={() => handleDeleteStock(item.id)} className="bg-red-50 text-red-600 hover:bg-red-600 hover:text-white px-3 py-1.5 rounded-lg text-xs font-bold border border-red-100 transition-all shadow-sm">{t.delete}</button></td></tr>))}</tbody></table></div>
        {isStockModalOpen && (
            <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4"><div className="bg-[#fcfbf9] rounded-xl shadow-2xl w-full max-w-md overflow-hidden animate-in zoom-in-95 duration-200"><div className="flex justify-between items-center px-6 py-4 border-b border-beige-300"><h2 className="text-xl font-bold text-gray-800">{isEditingStock ? t.edit + ' Item' : t.new_lead + ' Item'}</h2><button onClick={() => setIsStockModalOpen(false)} className="text-gray-400 hover:text-gray-600"><X size={20}/></button></div><form onSubmit={handleSaveStock} className="p-6 space-y-4 text-left"><div><label className="block text-sm font-bold text-gray-700 mb-1">{t.item_name}</label><input required value={stockForm.name} onChange={e => setStockForm({...stockForm, name: e.target.value})} className="w-full bg-white border border-gray-300 rounded-lg px-4 py-2 text-gray-800 font-bold" /></div><div className="grid grid-cols-2 gap-4"><div><label className="block text-sm font-bold text-gray-700 mb-1">{t.quantity}</label><input type="number" required value={stockForm.qty} onChange={e => setStockForm({...stockForm, qty: e.target.value})} className="w-full bg-white border border-gray-300 rounded-lg px-4 py-2 text-gray-800 font-bold" /></div><div><label className="block text-sm font-bold text-gray-700 mb-1">{t.unit}</label><select value={stockForm.unit} onChange={e => setStockForm({...stockForm, unit: e.target.value as any})} className="w-full bg-white border border-gray-300 rounded-lg px-4 py-2 text-gray-800 font-bold"><option value="piece">Piece</option><option value="kilogram">Kilogram</option><option value="meter">Meter</option><option value="box">Box</option><option value="carton">Carton</option></select></div></div><button type="submit" className="w-full bg-brand-orange text-white py-3 rounded-xl font-bold hover:bg-orange-700 mt-4 shadow-sm transition-all">{t.save_item}</button></form></div></div>
        )}
    </div>
  );

  const renderBilling = () => {
    const currentInvoices = invoices || [];
    const totalInvoiced = currentInvoices.reduce((sum, inv) => sum + (Number(inv.amount) || 0), 0);
    const paidAmount = currentInvoices.filter(inv => inv.status === 'Paid').reduce((sum, inv) => sum + (Number(inv.amount) || 0), 0);
    const pendingAmount = totalInvoiced - paidAmount;

    return (
      <div className="p-8 max-w-7xl mx-auto space-y-8 animate-in fade-in relative h-full flex flex-col">
          <div className="flex justify-between items-end"><div><h2 className="text-3xl font-bold text-gray-800 tracking-tight">{t.billing}</h2><p className="text-gray-500 mt-1">{t.billing_desc}</p></div><button onClick={() => openInvoiceModal()} className="bg-brand-orange text-white px-6 py-3 rounded-xl font-bold shadow-sm hover:shadow-md transition-shadow">{t.new_invoice}</button></div>
          
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div className="bg-white p-6 rounded-2xl border border-beige-300 shadow-sm">
                  <div className="text-[10px] font-bold text-gray-400 uppercase tracking-widest mb-1">{t.total_invoiced}</div>
                  <div className="text-2xl font-bold text-gray-800">${totalInvoiced.toLocaleString()}</div>
              </div>
              <div className="bg-white p-6 rounded-2xl border border-beige-300 shadow-sm border-l-4 border-l-brand-green">
                  <div className="text-[10px] font-bold text-gray-400 uppercase tracking-widest mb-1">{t.total_paid}</div>
                  <div className="text-2xl font-bold text-brand-green">${paidAmount.toLocaleString()}</div>
              </div>
              <div className="bg-white p-6 rounded-2xl border border-beige-300 shadow-sm border-l-4 border-l-brand-yellow">
                  <div className="text-[10px] font-bold text-gray-400 uppercase tracking-widest mb-1">{t.pending_overdue}</div>
                  <div className="text-2xl font-bold text-brand-yellow">${pendingAmount.toLocaleString()}</div>
              </div>
          </div>

          <div className="bg-white rounded-2xl shadow-sm border border-beige-300 overflow-hidden"><table className="w-full text-left"><thead className="bg-gray-50 border-b border-gray-100"><tr><th className="px-6 py-4 text-[10px] font-bold text-gray-900 uppercase tracking-widest opacity-100">{t.invoice_num}</th><th className="px-6 py-4 text-[10px] font-bold text-gray-900 uppercase tracking-widest opacity-100">{t.client}</th><th className="px-6 py-4 text-[10px] font-bold text-gray-900 uppercase tracking-widest opacity-100">{t.amount}</th><th className="px-6 py-4 text-right text-[10px] font-bold text-gray-900 uppercase tracking-widest opacity-100">{t.status}</th><th className="px-6 py-4 text-right text-[10px] font-bold text-gray-900 uppercase tracking-widest opacity-100">{t.actions}</th></tr></thead><tbody className="divide-y">{(invoices || []).map(inv => (<tr key={inv.id} className="hover:bg-gray-50/50 transition-colors"><td className="px-6 py-4 font-mono text-gray-700 font-bold">{inv.invoice_number}</td><td className="px-6 py-4 font-bold text-gray-800">{inv.client_name}</td><td className="px-6 py-4 text-gray-900 font-bold">${inv.amount?.toLocaleString()}</td><td className="px-6 py-4 text-right"><span className={`px-2 py-1 rounded text-xs font-bold border ${inv.status === 'Paid' ? 'bg-green-100 text-green-800 border-green-200' : inv.status === 'Overdue' ? 'bg-red-100 text-red-800 border-red-200' : 'bg-yellow-100 text-yellow-800 border-yellow-200'}`}>{inv.status}</span></td><td className="px-6 py-4 text-right flex justify-end gap-2"><button onClick={() => openInvoiceModal(inv)} className="p-2 text-gray-400 hover:text-brand-orange hover:bg-orange-50 rounded-lg transition-all"><Edit2 size={16}/></button><button onClick={() => handleDeleteInvoice(inv.id)} className="bg-red-50 text-red-600 hover:bg-red-600 hover:text-white px-3 py-1.5 rounded-lg text-xs font-bold border border-red-100 transition-all shadow-sm">{t.delete}</button></td></tr>))}</tbody></table></div>
          {isInvoiceModalOpen && (
              <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4"><div className="bg-[#fcfbf9] rounded-xl shadow-2xl w-full max-w-md overflow-hidden animate-in zoom-in-95 duration-200"><div className="flex justify-between items-center px-6 py-4 border-b border-beige-300"><h2 className="text-xl font-bold text-gray-800">{isEditingInvoice ? t.edit + ' Invoice' : t.new_invoice}</h2><button onClick={() => setIsInvoiceModalOpen(false)} className="text-gray-400 hover:text-gray-600"><X size={20}/></button></div><form onSubmit={handleSaveInvoice} className="p-6 space-y-4 text-left"><div><label className="block text-sm font-bold text-gray-700 mb-1">{t.client}</label><input required value={invoiceForm.client_name} onChange={e => setInvoiceForm({...invoiceForm, client_name: e.target.value})} className="w-full bg-white border border-gray-300 rounded-lg px-4 py-2 text-gray-800 font-bold" /></div><div className="grid grid-cols-2 gap-4"><div><label className="block text-sm font-bold text-gray-700 mb-1">{t.amount}</label><input type="number" required value={invoiceForm.amount} onChange={e => setInvoiceForm({...invoiceForm, amount: Number(e.target.value)})} className="w-full bg-white border border-gray-300 rounded-lg px-4 py-2 text-gray-800 font-bold" /></div><div><label className="block text-sm font-bold text-gray-700 mb-1">{t.status}</label><select value={invoiceForm.status} onChange={e => setInvoiceForm({...invoiceForm, status: e.target.value as any})} className="w-full bg-white border border-gray-300 rounded-lg px-4 py-2 text-gray-800 font-bold"><option value="Pending">Pending</option><option value="Paid">Paid</option><option value="Overdue">Overdue</option></select></div></div><button type="submit" className="w-full bg-brand-orange text-white py-3 rounded-xl font-bold hover:bg-orange-700 mt-4 shadow-sm transition-all">{t.save_invoice}</button></form></div></div>
          )}
      </div>
    );
  };

  const renderSheetConnector = () => (
    <div className="p-8 max-w-5xl mx-auto space-y-8 animate-in fade-in">
        <div>
            <h2 className="text-3xl font-bold text-gray-800 tracking-tight">{t.lead_sync_title}</h2>
            <p className="text-gray-500 mt-1">{t.lead_sync_desc}</p>
        </div>

        <div className="bg-[#fcfbf9] rounded-2xl border border-beige-300 p-8 shadow-sm">
            <div className="flex items-center gap-3 mb-6">
                <div className="bg-brand-orange/10 p-2 rounded-xl text-brand-orange">
                    <Database size={24} />
                </div>
                <h3 className="text-xl font-bold text-gray-800">{t.google_sheets_connector}</h3>
            </div>

            <div className="space-y-6">
                <div className="bg-white p-6 rounded-xl border border-beige-200">
                    <h4 className="font-bold text-gray-700 mb-3 flex items-center gap-2"><Globe size={18} className="text-brand-blue"/> {t.how_it_works}</h4>
                    <ul className="space-y-2 text-sm text-gray-600">
                        <li className="flex items-start gap-2"><div className="w-5 h-5 bg-brand-orange/10 text-brand-orange rounded-full flex items-center justify-center shrink-0 text-[10px] font-bold">1</div> {t.step1}</li>
                        <li className="flex items-start gap-2"><div className="w-5 h-5 bg-brand-orange/10 text-brand-orange rounded-full flex items-center justify-center shrink-0 text-[10px] font-bold">2</div> {t.step2}</li>
                        <li className="flex items-start gap-2"><div className="w-5 h-5 bg-brand-orange/10 text-brand-orange rounded-full flex items-center justify-center shrink-0 text-[10px] font-bold">3</div> {t.step3}</li>
                    </ul>
                </div>

                <div className="flex flex-col md:flex-row gap-4">
                    <div className="flex-1">
                        <input 
                            type="text" 
                            placeholder="https://docs.google.com/spreadsheets/d/..."
                            value={googleSheetUrl}
                            onChange={(e) => setGoogleSheetUrl(e.target.value)}
                            disabled={isSheetConnected}
                            className={`w-full p-3.5 rounded-xl border font-medium text-sm focus:outline-none transition-all ${isSheetConnected ? 'bg-gray-50 text-gray-500 border-gray-200' : 'bg-white border-beige-300 focus:border-brand-orange focus:ring-4 focus:ring-brand-orange/10'}`}
                        />
                    </div>
                    {isSheetConnected ? (
                        <button onClick={handleDisconnectSheet} className="px-6 py-3.5 bg-red-50 text-red-600 border border-red-100 rounded-xl font-bold text-sm hover:bg-red-600 hover:text-white transition-all">
                            {t.disconnect}
                        </button>
                    ) : (
                        <button onClick={handleSaveSheetUrl} disabled={isSyncing || !googleSheetUrl} className="px-8 py-3.5 bg-gray-900 text-white rounded-xl font-bold text-sm hover:bg-gray-800 transition-all flex items-center gap-2 disabled:opacity-50">
                            {isSyncing ? <Loader2 size={18} className="animate-spin" /> : t.connect}
                        </button>
                    )}
                </div>

                {isSheetConnected && (
                    <div className="flex flex-wrap items-center justify-between gap-4 pt-4 border-t border-beige-200">
                        <div className="flex items-center gap-6">
                            <div className="flex flex-col">
                                <span className="text-[10px] font-bold text-gray-400 uppercase tracking-widest mb-1">{t.last_sync}</span>
                                <span className="text-sm font-bold text-gray-700 flex items-center gap-2">
                                    {lastSyncTime || 'Never'}
                                    <button onClick={runAutoSync} disabled={isSyncing} className={`text-brand-orange hover:bg-orange-50 p-1 rounded transition-colors ${isSyncing ? 'animate-spin' : ''}`}>
                                        <RefreshCw size={14} />
                                    </button>
                                </span>
                            </div>
                            <div className="flex flex-col">
                                <span className="text-[10px] font-bold text-gray-400 uppercase tracking-widest mb-1">{t.auto_sync}</span>
                                <button onClick={handleToggleAutoSync} className="flex items-center gap-2 group">
                                    {autoSyncEnabled ? <div className="text-brand-green flex items-center gap-1 font-bold text-sm"><Check size={16}/> Active</div> : <div className="text-gray-400 flex items-center gap-1 font-bold text-sm">Disabled</div>}
                                </button>
                            </div>
                        </div>
                        <button onClick={handleSyncToCrm} disabled={isSyncing || externalLeads.length === 0} className="bg-brand-orange text-white px-6 py-3 rounded-xl font-bold text-sm shadow-lg shadow-orange-500/20 hover:bg-orange-700 transition-all flex items-center gap-2">
                            <Zap size={18} /> {t.sync_leads}
                        </button>
                    </div>
                )}
            </div>
        </div>

        {isSheetConnected && (
            <div className="bg-white rounded-2xl border border-beige-300 shadow-sm overflow-hidden animate-in slide-in-from-top-4">
                <div className="px-6 py-4 border-b border-beige-200 flex justify-between items-center">
                    <h3 className="font-bold text-gray-800 flex items-center gap-2"><List size={18} className="text-brand-blue" /> {t.sheet_preview}</h3>
                    <span className="text-xs font-bold bg-gray-100 text-gray-500 px-2 py-1 rounded-full">{externalLeads.length} leads found</span>
                </div>
                <div className="max-h-[400px] overflow-y-auto">
                    <table className="w-full text-left text-sm">
                        <thead className="bg-gray-50 text-gray-500 font-bold border-b border-gray-100 sticky top-0">
                            <tr>
                                <th className="px-6 py-3">{t.full_name}</th>
                                <th className="px-6 py-3">{t.email}</th>
                                <th className="px-6 py-3">{t.phone}</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-50">
                            {externalLeads.length > 0 ? externalLeads.map((lead, i) => (
                                <tr key={i} className="hover:bg-gray-50/50 transition-colors">
                                    <td className="px-6 py-3 font-bold text-gray-800">{lead.name}</td>
                                    <td className="px-6 py-3 text-gray-500">{lead.email}</td>
                                    <td className="px-6 py-3 text-gray-500">{lead.phone}</td>
                                </tr>
                            )) : (
                                <tr>
                                    <td colSpan={3} className="px-6 py-12 text-center text-gray-400 italic font-bold">{t.no_data_sheet}</td>
                                </tr>
                            )}
                        </tbody>
                    </table>
                </div>
            </div>
        )}
    </div>
  );

  return (
    <div className="min-h-screen bg-beige-200 font-sans text-gray-800 flex">
      {renderSidebar()}
      <main className="flex-1 ml-64 bg-beige-200 min-h-screen overflow-hidden">
         {selectedLead ? (
             <div className="h-screen overflow-y-auto">
                {currentView === 'projects' || selectedLead.status?.startsWith('S') ? (<LeadDetail lead={selectedLead} onBack={() => setSelectedLead(null)} onUpdate={handleUpdateLead} onDelete={(id) => { setSelectedLead(null); fetchLeads(user, userProfile); }} teamOptions={teams.map(t => t.name)} t={t}/>) : (<PipelineLeadDetail lead={selectedLead} onBack={() => setSelectedLead(null)} onUpdate={handleUpdateLead} onDelete={() => { setSelectedLead(null); fetchLeads(user, userProfile); }} t={t}/>)}
             </div>
         ) : (
             <div className="h-screen overflow-y-auto">
                 {currentView === 'home' && renderHome()}
                 {currentView === 'pipeline' && renderPipeline()}
                 {currentView === 'projects' && renderProjects()}
                 {currentView === 'stock' && renderStock()} 
                 {currentView === 'billing' && renderBilling()}
                 {currentView === 'calendar' && <div className="p-8"><CalendarView leads={leads} language={language} t={t} /></div>}
                 {currentView === 'settings' && <Settings onBack={() => { fetchSettings(user); setCurrentView('home'); }} userProfile={userProfile} />}
                 {currentView === 'profile' && <Profile onBack={() => setCurrentView('home')} leads={leads} user={user} userProfile={userProfile} onUpdateLeads={() => fetchLeads(user, userProfile)} t={t}/>}
                 {currentView === 'facebook_leads' && renderSheetConnector()}
             </div>
         )}
      </main>
      <input type="file" ref={importInputRef} className="hidden" accept=".csv, .xlsx, .xls" onChange={handleImportLeads} />
      <AddLeadModal isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} onAdd={handleAddLead} defaultStatus={modalDefaultStatus} t={t}/>
      <Toast isVisible={toast.isVisible} message={toast.message} type={toast.type} onClose={() => setToast({ ...toast, isVisible: false })} />
      <ConfirmModal isOpen={confirmModal.isOpen} title={confirmModal.title} message={confirmModal.message} confirmText={confirmModal.confirmText} variant={confirmModal.variant} onClose={() => setConfirmModal({ ...confirmModal, isOpen: false })} onConfirm={confirmModal.onConfirm} />
    </div>
  );
};
