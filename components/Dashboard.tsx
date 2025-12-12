
import React, { useState, useEffect, useMemo, useRef } from 'react';
import { 
  Search, 
  LogOut, 
  Plus, 
  Filter, 
  LayoutGrid, 
  User,
  Loader2,
  ChevronDown,
  Check,
  Table as TableIcon,
  Columns as PipelineIcon,
  LayoutGrid as SimpleIcon,
  Phone,
  Mail,
  Calendar,
  Settings as SettingsIcon
} from 'lucide-react';
import { Lead, LeadStatus } from '../types';
import { LeadCard } from './LeadCard';
import { LeadDetail } from './LeadDetail';
import { StatsCard } from './StatsCard';
import { AddLeadModal } from './AddLeadModal';
import { Profile } from './Profile';
import { Settings } from './Settings';
import { supabase } from '../services/supabaseClient';
import { timeAgo, formatAge } from '../utils';

// --- Custom Dropdown Component ---
interface DropdownOption {
  label: string;
  value: string;
  count?: number;
  icon?: React.ReactNode;
}

interface FilterDropdownProps {
  label: string;
  value: string;
  options: DropdownOption[];
  onChange: (value: string) => void;
  icon?: React.ReactNode;
  fixedLabel?: string;
}

const FilterDropdown: React.FC<FilterDropdownProps> = ({ label, value, options, onChange, icon, fixedLabel }) => {
  const [isOpen, setIsOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  // Close when clicking outside
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const selectedOption = options.find(o => o.value === value);
  
  return (
    <div className="relative" ref={dropdownRef}>
      <button 
        onClick={() => setIsOpen(!isOpen)}
        className={`
          flex items-center gap-2 px-3 py-2 rounded-lg text-sm font-medium transition-all duration-200 border
          ${isOpen || (value !== 'All' && !fixedLabel)
            ? 'bg-[#dcd6ca] border-[#dcd6ca] text-gray-900 shadow-sm' 
            : 'bg-[#eae6de] border-transparent text-gray-700 hover:bg-[#dcd6ca]'}
        `}
      >
        {icon && <span className="text-gray-500">{icon}</span>}
        <span>
          {fixedLabel ? fixedLabel : (value === 'All' ? label : `${selectedOption?.label || label}`)}
        </span>
        <ChevronDown size={14} className={`text-gray-500 transition-transform ${isOpen ? 'rotate-180' : ''}`} />
      </button>

      {isOpen && (
        <div className="absolute top-full left-0 mt-2 w-56 bg-[#fcfbf9] rounded-xl shadow-xl border border-[#efebe4] z-50 overflow-hidden animate-in fade-in zoom-in-95 duration-100 origin-top-left">
          <div className="py-1">
            {options.map((option) => (
              <button
                key={option.value}
                onClick={() => {
                  onChange(option.value);
                  setIsOpen(false);
                }}
                className={`
                  w-full text-left px-4 py-2.5 text-sm flex items-center justify-between group transition-colors
                  ${value === option.value ? 'bg-brand-orange/10 text-brand-orange font-medium' : 'text-gray-700 hover:bg-[#efebe4]'}
                `}
              >
                <div className="flex items-center gap-2.5">
                  {option.icon && (
                    <span className={`${value === option.value ? 'text-brand-orange' : 'text-gray-400 group-hover:text-gray-600'}`}>
                      {option.icon}
                    </span>
                  )}
                  <span>{option.label}</span>
                </div>
                {value === option.value && <Check size={14} className="text-brand-orange" />}
                {option.count !== undefined && value !== option.value && (
                  <span className="text-xs text-gray-400 group-hover:text-gray-500">{option.count}</span>
                )}
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

interface DashboardProps {
    onLogout: () => void;
}

export const Dashboard: React.FC<DashboardProps> = ({ onLogout }) => {
  const [view, setView] = useState<'dashboard' | 'profile' | 'detail' | 'settings'>('dashboard');
  const [selectedLead, setSelectedLead] = useState<Lead | null>(null);
  const [currentUser, setCurrentUser] = useState<any>(null);
  
  const [dashboardView, setDashboardView] = useState<'pipeline' | 'table' | 'simple'>('pipeline');
  const [leads, setLeads] = useState<Lead[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);

  // Filter & Search States
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('All');
  const [priorityFilter, setPriorityFilter] = useState<string>('All');
  const [sourceFilter, setSourceFilter] = useState<string>('All');
  const [sortOrder, setSortOrder] = useState<string>('newest');

  // Helper to map DB data to Frontend Lead type
  const mapAndSetLeads = (data: any[]) => {
    const mappedLeads: Lead[] = data.map((item: any) => ({
      id: item.id,
      user_id: item.user_id,
      name: item.name,
      status: item.status || 'New',
      priority: item.priority || 'Medium',
      lastContacted: timeAgo(item.last_contacted_at),
      age: formatAge(item.created_at),
      createdAt: item.created_at, // Store raw date for sorting
      phone: item.phone || '',
      email: item.email || '',
      source: item.source || '',
      location: item.location || '',
      rating: item.rating || 0,
      value: item.value || 0,
      // Extended Details Mapping
      address: item.address || '',
      service: item.service || '',
      timeline: item.timeline || '',
      budget: item.budget || 0,
      callAttempts: item.call_attempts || 0,
      quotedValue: item.quoted_value || 0,
      jobValue: item.job_value || 0,
      notesList: item.notes_list || [],
      photos: item.photos || [],
      activityLog: item.activity_log || []
    }));
    setLeads(mappedLeads);
  };

  // Fetch Leads from Supabase
  const fetchLeads = async () => {
    setIsLoading(true);
    try {
      const { data: { user } } = await supabase.auth.getUser();
      setCurrentUser(user);

      if (!user) {
         setIsLoading(false);
         return;
      }

      // 1. Try fetching with user_id (Multi-tenancy)
      const { data, error } = await supabase
        .from('leads')
        .select('*')
        .eq('user_id', user.id) // Multi-tenancy: Only fetch leads for this user
        .order('created_at', { ascending: false });

      if (error) {
        // 2. Fallback check: If column "user_id" missing. 
        if (error.code === '42703' || error.code === 'PGRST204' || (error.message && error.message.includes('column'))) {
             console.warn("Multi-tenancy column 'user_id' missing (Error 42703). Falling back to legacy fetch. Please run SQL migration.");
             
             const { data: legacyData, error: legacyError } = await supabase
                .from('leads')
                .select('*')
                .order('created_at', { ascending: false });
             
             if (legacyError) {
                 console.error('Error fetching leads (legacy):', JSON.stringify(legacyError, null, 2));
             } else if (legacyData) {
                 mapAndSetLeads(legacyData);
             }
        } else {
             // Real error
             console.error('Error fetching leads (primary):', JSON.stringify(error, null, 2));
        }
      } else if (data) {
        mapAndSetLeads(data);
      }
    } catch (err) {
      console.error('Unexpected error:', err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchLeads();
  }, []);

  // --- Derived Data for Dropdowns ---
  const uniqueSources = useMemo(() => {
    const sources = new Set(leads.map(l => l.source).filter(Boolean));
    return Array.from(sources);
  }, [leads]);

  const statusCounts = useMemo(() => {
    const counts: Record<string, number> = {
      'New': 0, 
      'Connected': 0, 
      'Qualified': 0, 
      'Quoted': 0,
      'Converted': 0,
      'Lost': 0,
      'Disqualified': 0
    };
    leads.forEach(lead => {
      if (counts[lead.status] !== undefined) {
        counts[lead.status]++;
      }
    });
    return counts;
  }, [leads]);


  // --- Filtering & Sorting Logic ---
  const filteredLeads = useMemo(() => {
    return leads
      .filter(lead => {
        // 1. Search Filter (Name, Phone, Email, Location, Source)
        const query = searchQuery.toLowerCase().trim();
        if (!query) return true;

        const matchesSearch = 
          (lead.name && lead.name.toLowerCase().includes(query)) || 
          (lead.phone && lead.phone.toLowerCase().includes(query)) || 
          (lead.email && lead.email.toLowerCase().includes(query)) || 
          (lead.location && lead.location.toLowerCase().includes(query)) ||
          (lead.source && lead.source.toLowerCase().includes(query));

        return matchesSearch;
      })
      .filter(lead => {
        // 2. Status Filter
        if (statusFilter !== 'All' && lead.status !== statusFilter) return false;
        // 3. Priority Filter
        if (priorityFilter !== 'All' && lead.priority !== priorityFilter) return false;
        // 4. Source Filter
        if (sourceFilter !== 'All' && lead.source !== sourceFilter) return false;
        
        return true;
      })
      .sort((a, b) => {
        // 5. Sorting
        const dateA = new Date(a.createdAt).getTime();
        const dateB = new Date(b.createdAt).getTime();
        
        if (sortOrder === 'newest') return dateB - dateA; // Newest first
        if (sortOrder === 'oldest') return dateA - dateB; // Oldest first
        if (sortOrder === 'value-high') return (b.value || 0) - (a.value || 0); // Value High to Low
        
        // "Next Follow-up" logic: usually implies oldest Last Contacted first (who hasn't been touched in a while)
        if (sortOrder === 'follow-up') return dateA - dateB; 
        
        return 0;
      });
  }, [leads, searchQuery, statusFilter, priorityFilter, sourceFilter, sortOrder]);


  const totalOpportunity = useMemo(() => 
    leads.reduce((acc, lead) => acc + (lead.value || 0), 0)
  , [leads]);
  
  const totalRevenue = useMemo(() => 
    leads
      .filter(l => l.status === 'Quoted' || l.status === 'Qualified' || l.status === 'Converted')
      .reduce((acc, lead) => acc + (lead.value || 0), 0)
  , [leads]);

  // Define Columns
  const columns: { status: LeadStatus; color: string; count: number }[] = [
    { status: 'New', color: 'bg-brand-blue', count: filteredLeads.filter(l => l.status === 'New').length },
    { status: 'Connected', color: 'bg-brand-yellow', count: filteredLeads.filter(l => l.status === 'Connected').length },
    { status: 'Qualified', color: 'bg-brand-purple', count: filteredLeads.filter(l => l.status === 'Qualified').length },
    { status: 'Quoted', color: 'bg-brand-cyan', count: filteredLeads.filter(l => l.status === 'Quoted').length },
    { status: 'Converted', color: 'bg-brand-green', count: filteredLeads.filter(l => l.status === 'Converted').length },
    { status: 'Lost', color: 'bg-brand-slate', count: filteredLeads.filter(l => l.status === 'Lost').length },
    { status: 'Disqualified', color: 'bg-brand-red', count: filteredLeads.filter(l => l.status === 'Disqualified').length },
  ];

  const handleAddLead = async (newLeadData: any) => {
    if (!currentUser) return;
    try {
      const optimisticLead: Lead = {
        ...newLeadData,
        id: Math.random().toString(36).substr(2, 9),
        user_id: currentUser.id,
        age: 'Just now',
        lastContacted: 'Never',
        rating: 0,
        createdAt: new Date().toISOString(),
        notesList: [],
        photos: [],
        activityLog: []
      };
      setLeads([optimisticLead, ...leads]);

      const commonData = {
          name: newLeadData.name,
          phone: newLeadData.phone,
          email: newLeadData.email,
          status: 'New',
          priority: newLeadData.priority,
          source: newLeadData.source,
          location: newLeadData.location,
          value: newLeadData.value || 0,
          created_at: new Date().toISOString(),
          last_contacted_at: null,
          notes_list: [],
          photos: [],
          activity_log: []
      };

      // 1. Try inserting WITH user_id
      let { data, error } = await supabase
        .from('leads')
        .insert([{
          user_id: currentUser.id, // Assign to current user
          ...commonData
        }])
        .select();

      // 2. Fallback: If column missing (42703 or PGRST204), insert without user_id
      if (error && (error.code === '42703' || error.code === 'PGRST204' || error.message.includes('column'))) {
           console.warn('Falling back to legacy insert (no user_id).');
           const retry = await supabase.from('leads').insert([commonData]).select();
           data = retry.data;
           error = retry.error;
      }

      if (error) throw error;
      if (data && data[0]) fetchLeads();
    } catch (err: any) {
      console.error('Error adding lead:', JSON.stringify(err, null, 2));
      // No alert needed for minor failures if optimistic UI is there, but usually good to sync
      fetchLeads();
    }
  };
  
  const handleLeadClick = (lead: Lead) => {
    setSelectedLead(lead);
    setView('detail');
  };

  const handleUpdateLead = async (updatedLead: Lead) => {
    // 1. Update local state to reflect changes immediately (Optimistic UI)
    setLeads(prev => prev.map(l => l.id === updatedLead.id ? updatedLead : l));
    if (selectedLead?.id === updatedLead.id) {
        setSelectedLead(updatedLead);
    }

    // 2. Persist to Supabase
    try {
        const payload = {
            name: updatedLead.name,
            status: updatedLead.status,
            priority: updatedLead.priority,
            phone: updatedLead.phone,
            email: updatedLead.email,
            source: updatedLead.source,
            location: updatedLead.location,
            value: updatedLead.value || 0,
            rating: updatedLead.rating || 0,
            address: updatedLead.address || null,
            service: updatedLead.service || null,
            timeline: updatedLead.timeline || null,
            budget: updatedLead.budget || null,
            call_attempts: updatedLead.callAttempts || 0,
            quoted_value: updatedLead.quotedValue || null,
            job_value: updatedLead.jobValue || null,
            notes_list: updatedLead.notesList || [],
            photos: updatedLead.photos || [],
            activity_log: updatedLead.activityLog || []
        };

        const { error } = await supabase
            .from('leads')
            .update(payload)
            .eq('id', updatedLead.id);

        if (error) throw error;
    } catch (err: any) {
        console.error('Error updating lead in DB:', JSON.stringify(err, null, 2));
        
        // If error is related to missing columns, log helpful message
        if (err.message && (err.message.includes('column') || err.message.includes('exist'))) {
            alert("Database schema mismatch: Please run the SQL commands found in sql_commands.txt in your Supabase SQL Editor.");
        }
    }
  };

  const handleDeleteLead = async (id: string) => {
      // 1. Optimistic Delete
      setLeads(prev => prev.filter(l => l.id !== id));
      setSelectedLead(null);
      setView('dashboard');

      // 2. Persist Delete
      const { error } = await supabase
        .from('leads')
        .delete()
        .eq('id', id);
      
      if (error) {
        console.error('Error deleting lead:', JSON.stringify(error, null, 2));
        alert("Failed to delete lead from DB.");
        fetchLeads(); // Revert on error
      }
  };

  const getStatusColor = (status: string) => {
    switch(status) {
      case 'New': return 'bg-brand-blue text-white';
      case 'Connected': return 'bg-brand-yellow text-white';
      case 'Qualified': return 'bg-brand-purple text-white';
      case 'Quoted': return 'bg-brand-cyan text-white';
      case 'Converted': return 'bg-brand-green text-white';
      case 'Lost': return 'bg-brand-slate text-white';
      case 'Disqualified': return 'bg-brand-red text-white';
      default: return 'bg-gray-500 text-white';
    }
  };

  const getPriorityColor = (priority: string) => {
    switch(priority) {
      case 'High': return 'text-red-600 bg-red-50';
      case 'Medium': return 'text-brand-blue bg-blue-50';
      case 'Low': return 'text-gray-600 bg-gray-100';
      default: return 'text-gray-600';
    }
  };

  const DashboardContent = () => (
    <div className="max-w-[1600px] mx-auto p-4 lg:p-8 animate-in fade-in duration-500">
      {/* Filters and Controls */}
      <div className="mb-8 space-y-4">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={20} />
          <input 
            type="text" 
            placeholder="Search by name, phone, email, city, or source..." 
            className="w-full bg-[#eae6de] border-none rounded-lg py-3 pl-10 pr-4 text-gray-700 placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-brand-orange/20 transition-all"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
        </div>

        <div className="flex flex-wrap justify-between items-center gap-4">
          <div className="flex flex-wrap gap-3 items-center">
             {/* View Toggle */}
            <div className="mr-2">
               <FilterDropdown 
                  label="View"
                  fixedLabel="View"
                  value={dashboardView}
                  onChange={(v) => setDashboardView(v as any)}
                  icon={<LayoutGrid size={16} />}
                  options={[
                    { label: 'Simple', value: 'simple', icon: <SimpleIcon size={16} /> },
                    { label: 'Table', value: 'table', icon: <TableIcon size={16} /> },
                    { label: 'Pipeline', value: 'pipeline', icon: <PipelineIcon size={16} /> },
                  ]}
               />
            </div>
            
            <div className="flex items-center gap-3 flex-wrap">
               <Filter size={18} className="text-gray-400 mr-1" />
               
               {/* Status Filter */}
               <FilterDropdown 
                  label={`All Status (${leads.length})`}
                  value={statusFilter}
                  onChange={setStatusFilter}
                  options={[
                    { label: `All Status (${leads.length})`, value: 'All' },
                    { label: 'New', value: 'New', count: statusCounts['New'] },
                    { label: 'Connected', value: 'Connected', count: statusCounts['Connected'] },
                    { label: 'Qualified', value: 'Qualified', count: statusCounts['Qualified'] },
                    { label: 'Quoted', value: 'Quoted', count: statusCounts['Quoted'] },
                    { label: 'Converted', value: 'Converted', count: statusCounts['Converted'] },
                    { label: 'Lost', value: 'Lost', count: statusCounts['Lost'] },
                    { label: 'Disqualified', value: 'Disqualified', count: statusCounts['Disqualified'] },
                  ]}
               />

               {/* Priority Filter */}
               <FilterDropdown 
                  label="All Priority"
                  value={priorityFilter}
                  onChange={setPriorityFilter}
                  options={[
                    { label: 'All Priority', value: 'All' },
                    { label: 'High', value: 'High' },
                    { label: 'Medium', value: 'Medium' },
                    { label: 'Low', value: 'Low' },
                  ]}
               />

               {/* Source Filter */}
               <FilterDropdown 
                  label="All Sources"
                  value={sourceFilter}
                  onChange={setSourceFilter}
                  options={[
                    { label: 'All Sources', value: 'All' },
                    ...uniqueSources.map(s => ({ label: s, value: s }))
                  ]}
               />

               {/* Sort Order */}
               <div className="ml-2 pl-4 border-l border-[#dcd6ca]">
                <FilterDropdown 
                    label="Sort By"
                    value={sortOrder}
                    onChange={setSortOrder}
                    options={[
                      { label: 'Newest First', value: 'newest' },
                      { label: 'Next Follow-up', value: 'follow-up' },
                      { label: 'Highest Value', value: 'value-high' },
                      { label: 'Oldest First', value: 'oldest' },
                    ]}
                />
               </div>
            </div>
          </div>

          <button 
            onClick={() => setIsModalOpen(true)}
            className="bg-brand-orange hover:bg-orange-700 text-white px-5 py-2.5 rounded-lg font-medium transition-colors shadow-sm flex items-center gap-2"
          >
            <Plus size={18} />
            Add Lead
          </button>
        </div>
      </div>

      {/* Stats Area */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
        <StatsCard 
          title="Pipeline Opportunity" 
          value={`$${totalOpportunity.toLocaleString('en-US', { minimumFractionDigits: 0 })}`}
          subtitle="Total value of all leads"
          type="opportunity"
        />
        <StatsCard 
          title="Potential Revenue" 
          value={`$${totalRevenue.toLocaleString('en-US', { minimumFractionDigits: 0 })}`}
          subtitle="Value of Qualified & Quoted leads"
          type="revenue"
        />
      </div>

      {/* Loading State */}
      {isLoading && (
        <div className="flex justify-center items-center h-64 text-gray-500">
          <Loader2 className="animate-spin mr-2" /> Loading leads...
        </div>
      )}

      {/* --- PIPELINE VIEW --- */}
      {!isLoading && dashboardView === 'pipeline' && (
        <div className="flex overflow-x-auto pb-4 gap-6 min-h-[600px]">
          {columns.map((col) => {
             if (statusFilter !== 'All' && col.status !== statusFilter) return null;
             return (
              <div key={col.status} className={`flex-none w-80 ${statusFilter !== 'All' ? 'lg:w-1/3' : 'lg:w-[calc(25%-18px)]'} flex flex-col transition-all duration-300`}>
                <div className={`${col.color} text-white px-4 py-3 rounded-t-lg flex justify-between items-center mb-3 shadow-sm`}>
                  <span className="font-semibold">{col.status}</span>
                  <span className="bg-white/20 px-2 py-0.5 rounded text-xs font-medium">{col.count}</span>
                </div>
                <div className="flex-1 space-y-3">
                  {filteredLeads
                    .filter(lead => lead.status === col.status)
                    .map(lead => (
                      <LeadCard 
                        key={lead.id} 
                        lead={lead} 
                        onClick={handleLeadClick} 
                      />
                    ))}
                  {filteredLeads.filter(lead => lead.status === col.status).length === 0 && (
                    <div className="text-center py-8 border-2 border-dashed border-gray-300 rounded-lg text-gray-400 text-sm">
                      No leads
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* --- TABLE VIEW --- */}
      {!isLoading && dashboardView === 'table' && (
        <div className="bg-[#fcfbf9] rounded-xl shadow-sm border border-beige-300 overflow-hidden animate-in fade-in">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm text-gray-600">
              <thead className="bg-[#f3f0e8] text-gray-900 font-semibold border-b border-beige-300">
                <tr>
                  <th className="px-6 py-4">Name</th>
                  <th className="px-6 py-4">Status</th>
                  <th className="px-6 py-4">Priority</th>
                  <th className="px-6 py-4">Value</th>
                  <th className="px-6 py-4">Contact</th>
                  <th className="px-6 py-4">Source</th>
                  <th className="px-6 py-4">Date Added</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-beige-300">
                {filteredLeads.map((lead) => (
                  <tr 
                    key={lead.id} 
                    onClick={() => handleLeadClick(lead)}
                    className="hover:bg-beige-200/50 transition-colors cursor-pointer"
                  >
                    <td className="px-6 py-4 font-medium text-gray-900">{lead.name}</td>
                    <td className="px-6 py-4">
                      <span className={`px-2.5 py-1 rounded-full text-xs font-medium ${getStatusColor(lead.status)}`}>
                        {lead.status}
                      </span>
                    </td>
                    <td className="px-6 py-4">
                       <span className={`px-2 py-0.5 rounded text-xs font-medium ${getPriorityColor(lead.priority)}`}>
                        {lead.priority}
                       </span>
                    </td>
                    <td className="px-6 py-4 font-medium">
                      {lead.value ? `$${lead.value.toLocaleString()}` : '-'}
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex flex-col gap-1">
                        <span className="text-xs flex items-center gap-1"><Phone size={12}/> {lead.phone}</span>
                        <span className="text-xs flex items-center gap-1 text-gray-500"><Mail size={12}/> {lead.email}</span>
                      </div>
                    </td>
                    <td className="px-6 py-4">{lead.source}</td>
                    <td className="px-6 py-4 text-gray-500">{new Date(lead.createdAt).toLocaleDateString()}</td>
                  </tr>
                ))}
                {filteredLeads.length === 0 && (
                  <tr>
                    <td colSpan={7} className="px-6 py-12 text-center text-gray-500">
                      No leads found matching your filters.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* --- SIMPLE VIEW --- */}
      {!isLoading && dashboardView === 'simple' && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 animate-in fade-in">
          {filteredLeads.map((lead) => (
            <div 
                key={lead.id} 
                onClick={() => handleLeadClick(lead)}
                className="bg-[#fcfbf9] p-5 rounded-lg border border-beige-300 hover:shadow-md transition-all cursor-pointer"
            >
              <div className="flex justify-between items-start mb-3">
                 <div className="font-bold text-gray-800 truncate pr-2">{lead.name}</div>
                 <span className={`w-2.5 h-2.5 rounded-full flex-shrink-0 ${
                   lead.status === 'New' ? 'bg-brand-blue' :
                   lead.status === 'Connected' ? 'bg-brand-yellow' :
                   lead.status === 'Qualified' ? 'bg-brand-purple' : 
                   lead.status === 'Quoted' ? 'bg-brand-cyan' :
                   lead.status === 'Converted' ? 'bg-brand-green' :
                   lead.status === 'Lost' ? 'bg-brand-slate' : 'bg-brand-red'
                 }`} />
              </div>
              
              <div className="text-xs text-gray-500 mb-3 flex flex-col gap-1.5">
                 <div className="flex items-center gap-2">
                   <Phone size={14} className="text-gray-400"/> {lead.phone}
                 </div>
                 <div className="flex items-center gap-2">
                   <Calendar size={14} className="text-gray-400"/> {new Date(lead.createdAt).toLocaleDateString()}
                 </div>
              </div>

              <div className="flex justify-between items-center pt-3 border-t border-gray-100">
                <span className={`px-2 py-0.5 rounded text-[10px] font-medium uppercase tracking-wider ${getPriorityColor(lead.priority)}`}>
                  {lead.priority}
                </span>
                <span className="font-semibold text-gray-700 text-sm">
                  {lead.value ? `$${lead.value.toLocaleString()}` : '$0'}
                </span>
              </div>
            </div>
          ))}
          {filteredLeads.length === 0 && (
             <div className="col-span-full text-center py-12 text-gray-500 border-2 border-dashed border-gray-300 rounded-xl">
               No leads found.
             </div>
          )}
        </div>
      )}
    </div>
  );

  return (
    <div className="min-h-screen bg-beige-200 font-sans text-gray-800">
      {/* Top Navigation */}
      <nav className="flex items-center justify-between px-6 py-4 bg-beige-200">
        <div className="flex items-center gap-4">
          <h1 className="text-xl font-bold tracking-tight text-gray-900">MTM Lead Flow</h1>
          <span className="text-sm font-medium text-gray-500">CRM Dashboard</span>
        </div>
        
        <div className="flex items-center gap-4">
           <button 
            onClick={() => setView('settings')}
            className="p-2 text-gray-600 hover:bg-beige-300 rounded-full transition-colors"
            title="Settings"
          >
            <SettingsIcon size={20} />
          </button>
          <button 
            onClick={() => setView('profile')}
            className="p-2 text-gray-600 hover:bg-beige-300 rounded-full transition-colors"
            title="Profile"
          >
            <User size={20} />
          </button>
          <button onClick={onLogout} className="p-2 text-gray-600 hover:bg-beige-300 rounded-full transition-colors" title="Logout">
            <LogOut size={20} />
          </button>
        </div>
      </nav>

      {/* Main Content */}
      <main>
        {view === 'dashboard' && <DashboardContent />}
        {view === 'settings' && (
          <Settings 
            onBack={() => setView('dashboard')}
          />
        )}
        {view === 'profile' && (
          <Profile 
            onBack={() => setView('dashboard')} 
            leads={leads}
            user={currentUser}
            onUpdateLeads={fetchLeads} // Allow Profile import to refresh list
          />
        )}
        {view === 'detail' && selectedLead && (
            <LeadDetail 
                lead={selectedLead} 
                onBack={() => setView('dashboard')}
                onUpdate={handleUpdateLead}
                onDelete={handleDeleteLead}
            />
        )}
      </main>

      <AddLeadModal 
        isOpen={isModalOpen} 
        onClose={() => setIsModalOpen(false)}
        onAdd={handleAddLead}
      />
    </div>
  );
};