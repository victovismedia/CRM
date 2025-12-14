
import React, { useState, useEffect, useMemo } from 'react';
import { 
  Search, LogOut, Plus, Filter, LayoutGrid, User, Loader2, ChevronDown, Check,
  Table as TableIcon, Columns as PipelineIcon, LayoutGrid as SimpleIcon,
  Phone, Mail, Calendar, Settings as SettingsIcon, Package, Home, FileText, ClipboardList, X,
  Trash2, AlertCircle
} from 'lucide-react';
import { Lead, LeadStatus, StockItem, Invoice } from '../types';
import { LeadCard } from './LeadCard';
import { LeadDetail } from './LeadDetail';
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
  const [currentView, setCurrentView] = useState<'home' | 'projects' | 'stock' | 'billing' | 'calendar' | 'profile' | 'settings'>('home');
  const [selectedLead, setSelectedLead] = useState<Lead | null>(null);
  
  const [leads, setLeads] = useState<Lead[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [user, setUser] = useState<any>(null);

  // --- Stock State ---
  const [stockItems, setStockItems] = useState<StockItem[]>([]);
  const [isStockModalOpen, setIsStockModalOpen] = useState(false);
  const [newStockItem, setNewStockItem] = useState({ name: '', supplier: '', qty: '', unit: 'pcs' });

  // --- Billing State ---
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [isInvoiceModalOpen, setIsInvoiceModalOpen] = useState(false);
  const [newInvoice, setNewInvoice] = useState({ client_name: '', amount: '', status: 'Pending', due_date: '', invoice_number: '' });

  useEffect(() => {
    supabase.auth.getUser().then(({ data }) => setUser(data.user));
    fetchLeads();
    fetchStock();
    fetchInvoices();
  }, []);

  // --- Data Fetching ---
  const fetchLeads = async () => {
    setIsLoading(true);
    const { data, error } = await supabase.from('leads').select('*').order('created_at', { ascending: false });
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
            visitDate: item.visit_date
        })));
    }
    setIsLoading(false);
  };

  const fetchStock = async () => {
      const { data } = await supabase.from('stock_items').select('*').order('created_at', { ascending: false });
      if (data) setStockItems(data);
  };

  const fetchInvoices = async () => {
      const { data } = await supabase.from('invoices').select('*').order('created_at', { ascending: false });
      if (data) setInvoices(data);
  };

  // --- Stock Handlers ---
  const handleAddStock = async (e: React.FormEvent) => {
      e.preventDefault();
      if(!newStockItem.name) return;
      
      const { error } = await supabase.from('stock_items').insert([{
          name: newStockItem.name,
          supplier: newStockItem.supplier || 'Unknown',
          quantity: Number(newStockItem.qty) || 0,
          unit: newStockItem.unit
      }]);

      if (!error) {
          fetchStock();
          setNewStockItem({ name: '', supplier: '', qty: '', unit: 'pcs' });
          setIsStockModalOpen(false);
      }
  };

  const handleDeleteStock = async (id: string) => {
      if(!window.confirm("Are you sure you want to delete this item?")) return;
      await supabase.from('stock_items').delete().eq('id', id);
      fetchStock();
  };

  // --- Billing Handlers ---
  const handleAddInvoice = async (e: React.FormEvent) => {
      e.preventDefault();
      if(!newInvoice.client_name) return;

      const { error } = await supabase.from('invoices').insert([{
          invoice_number: newInvoice.invoice_number || `INV-${Math.floor(Math.random()*10000)}`,
          client_name: newInvoice.client_name,
          amount: Number(newInvoice.amount) || 0,
          status: newInvoice.status,
          due_date: newInvoice.due_date ? new Date(newInvoice.due_date).toISOString() : null
      }]);

      if (!error) {
          fetchInvoices();
          setNewInvoice({ client_name: '', amount: '', status: 'Pending', due_date: '', invoice_number: '' });
          setIsInvoiceModalOpen(false);
      }
  };

  const handleDeleteInvoice = async (id: string) => {
      if(!window.confirm("Delete this invoice?")) return;
      await supabase.from('invoices').delete().eq('id', id);
      fetchInvoices();
  };

  const handleUpdateLead = (updated: Lead) => {
      setLeads(prev => prev.map(l => l.id === updated.id ? updated : l));
      if (selectedLead?.id === updated.id) setSelectedLead(updated);
  };

  // Stats for "Home"
  const stats = useMemo(() => {
     const newLeads = leads.filter(l => l.status === 'New' || l.status === 'S0-New').length;
     const inProd = leads.filter(l => l.status === 'S2-Production').length;
     const install = leads.filter(l => l.status === 'S3-Installation').length;
     const delayed = leads.filter(l => l.status === 'S1-Procurement').length; 
     return { newLeads, inProd, install, delayed };
  }, [leads]);

  // --- Views ---

  const renderSidebar = () => (
      <div className="w-64 bg-[#1f2937] text-gray-300 flex flex-col h-screen fixed left-0 top-0 z-20">
          <div className="p-6 border-b border-gray-700">
              <h1 className="text-xl font-bold text-white tracking-tight">CRM DecoPro</h1>
              <div className="text-xs text-gray-500 mt-1">Cabinetry & Renovation</div>
          </div>
          <nav className="flex-1 p-4 space-y-2">
              <button onClick={() => setCurrentView('home')} className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg transition-colors ${currentView === 'home' ? 'bg-brand-orange text-white' : 'hover:bg-gray-800'}`}>
                  <Home size={20}/> Dashboard
              </button>
              <button onClick={() => setCurrentView('projects')} className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg transition-colors ${currentView === 'projects' ? 'bg-brand-orange text-white' : 'hover:bg-gray-800'}`}>
                  <ClipboardList size={20}/> Projects
              </button>
              <button onClick={() => setCurrentView('stock')} className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg transition-colors ${currentView === 'stock' ? 'bg-brand-orange text-white' : 'hover:bg-gray-800'}`}>
                  <Package size={20}/> Stock
              </button>
              <button onClick={() => setCurrentView('billing')} className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg transition-colors ${currentView === 'billing' ? 'bg-brand-orange text-white' : 'hover:bg-gray-800'}`}>
                  <FileText size={20}/> Billing
              </button>
              <button onClick={() => setCurrentView('calendar')} className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg transition-colors ${currentView === 'calendar' ? 'bg-brand-orange text-white' : 'hover:bg-gray-800'}`}>
                  <Calendar size={20}/> Calendar
              </button>
          </nav>
          <div className="p-4 border-t border-gray-700 space-y-2">
              <button onClick={() => setCurrentView('profile')} className={`w-full flex items-center gap-3 px-4 py-2 hover:text-white transition-colors text-sm ${currentView === 'profile' ? 'text-white' : ''}`}>
                  <User size={16}/> Profile & Partners
              </button>
              <button onClick={() => setCurrentView('settings')} className={`w-full flex items-center gap-3 px-4 py-2 hover:text-white transition-colors text-sm ${currentView === 'settings' ? 'text-white' : ''}`}>
                  <SettingsIcon size={16}/> Settings
              </button>
              <button onClick={onLogout} className="w-full flex items-center gap-3 px-4 py-2 hover:text-white transition-colors text-sm">
                  <LogOut size={16}/> Logout
              </button>
          </div>
      </div>
  );

  const renderHome = () => (
      <div className="p-8 max-w-7xl mx-auto animate-in fade-in">
          <h2 className="text-2xl font-bold text-gray-800 mb-6">Overview</h2>
          
          <div className="bg-white rounded-xl shadow-sm border border-beige-300 p-6 mb-8">
              <h3 className="text-lg font-bold text-gray-800 mb-4 border-b border-gray-100 pb-2">ACTIVITIES OF THE DAY</h3>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                  <div className="bg-blue-50 p-4 rounded-lg border-l-4 border-blue-500">
                      <div className="text-2xl font-bold text-blue-700">{stats.inProd}</div>
                      <div className="text-sm text-blue-600 font-medium">Projects in Prod</div>
                  </div>
                  <div className="bg-red-50 p-4 rounded-lg border-l-4 border-red-500">
                      <div className="text-2xl font-bold text-red-700">{stats.delayed}</div>
                      <div className="text-sm text-red-600 font-medium">Delayed / Appro</div>
                  </div>
                  <div className="bg-yellow-50 p-4 rounded-lg border-l-4 border-yellow-500">
                      <div className="text-2xl font-bold text-yellow-700">{stats.newLeads}</div>
                      <div className="text-sm text-yellow-600 font-medium">Pending Validation</div>
                  </div>
                  <div className="bg-green-50 p-4 rounded-lg border-l-4 border-green-500">
                      <div className="text-2xl font-bold text-green-700">{stats.install}</div>
                      <div className="text-sm text-green-600 font-medium">To Install (Week)</div>
                  </div>
              </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
              <div className="bg-white rounded-xl shadow-sm border border-beige-300 p-6">
                  <h3 className="font-bold text-gray-800 mb-4">PROJECTS BY STATUS</h3>
                  <div className="space-y-3">
                      <div className="flex justify-between p-3 bg-gray-50 rounded"><span>S0 New</span> <span className="font-bold">{leads.filter(l=>l.status === 'S0-New' || l.status === 'New').length}</span></div>
                      <div className="flex justify-between p-3 bg-yellow-50 rounded text-yellow-800"><span>S1 Procurement</span> <span className="font-bold">{leads.filter(l=>l.status === 'S1-Procurement').length}</span></div>
                      <div className="flex justify-between p-3 bg-blue-50 rounded text-blue-800"><span>S2 Production</span> <span className="font-bold">{leads.filter(l=>l.status === 'S2-Production').length}</span></div>
                      <div className="flex justify-between p-3 bg-purple-50 rounded text-purple-800"><span>S3 Installation</span> <span className="font-bold">{leads.filter(l=>l.status === 'S3-Installation').length}</span></div>
                      <div className="flex justify-between p-3 bg-green-50 rounded text-green-800"><span>S4 Closed</span> <span className="font-bold">{leads.filter(l=>l.status === 'S4-Closed').length}</span></div>
                  </div>
              </div>
          </div>
      </div>
  );

  const renderStock = () => (
      <div className="p-8 max-w-7xl mx-auto animate-in fade-in relative">
          <div className="flex justify-between items-center mb-6">
            <h2 className="text-2xl font-bold text-gray-800">Stock & Procurement</h2>
            <button onClick={() => setIsStockModalOpen(true)} className="bg-brand-orange text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-orange-700 transition-colors shadow-sm">+ Add Item</button>
          </div>
          <div className="bg-white rounded-xl shadow-sm border border-beige-300 overflow-hidden">
             <table className="w-full text-sm text-left">
                 <thead className="bg-gray-100 text-gray-600 font-semibold">
                     <tr><th className="p-4">Item Name</th><th className="p-4">Supplier</th><th className="p-4">Qty</th><th className="p-4">Unit</th><th className="p-4">Actions</th></tr>
                 </thead>
                 <tbody className="divide-y divide-gray-100">
                     {stockItems.map((item) => (
                         <tr key={item.id} className="hover:bg-gray-50">
                             <td className="p-4 font-medium text-gray-800">{item.name}</td>
                             <td className="p-4 text-gray-600">{item.supplier}</td>
                             <td className="p-4 font-bold text-blue-600">{item.quantity}</td>
                             <td className="p-4 text-gray-500">{item.unit}</td>
                             <td className="p-4">
                                <button onClick={() => handleDeleteStock(item.id)} className="text-red-400 hover:text-red-600 p-1"><Trash2 size={16}/></button>
                             </td>
                         </tr>
                     ))}
                     {stockItems.length === 0 && <tr><td colSpan={5} className="p-8 text-center text-gray-400">No stock items yet.</td></tr>}
                 </tbody>
             </table>
          </div>

          {isStockModalOpen && (
              <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm">
                  <div className="bg-white rounded-xl p-6 w-full max-w-md shadow-2xl animate-in zoom-in-95">
                      <div className="flex justify-between items-center mb-4">
                          <h3 className="text-lg font-bold">Add Stock Item</h3>
                          <button onClick={() => setIsStockModalOpen(false)}><X size={20}/></button>
                      </div>
                      <form onSubmit={handleAddStock} className="space-y-4">
                          <div>
                              <label className="block text-sm font-medium mb-1">Item Name</label>
                              <input required value={newStockItem.name} onChange={e => setNewStockItem({...newStockItem, name: e.target.value})} className="w-full bg-white border border-gray-300 rounded p-2 text-gray-900" placeholder="e.g. Screws" />
                          </div>
                          <div>
                              <label className="block text-sm font-medium mb-1">Supplier</label>
                              <input required value={newStockItem.supplier} onChange={e => setNewStockItem({...newStockItem, supplier: e.target.value})} className="w-full bg-white border border-gray-300 rounded p-2 text-gray-900" placeholder="e.g. Home Depot" />
                          </div>
                          <div className="grid grid-cols-2 gap-4">
                              <div>
                                <label className="block text-sm font-medium mb-1">Quantity</label>
                                <input required type="number" value={newStockItem.qty} onChange={e => setNewStockItem({...newStockItem, qty: e.target.value})} className="w-full bg-white border border-gray-300 rounded p-2 text-gray-900" placeholder="0" />
                              </div>
                              <div>
                                <label className="block text-sm font-medium mb-1">Unit</label>
                                <input required value={newStockItem.unit} onChange={e => setNewStockItem({...newStockItem, unit: e.target.value})} className="w-full bg-white border border-gray-300 rounded p-2 text-gray-900" placeholder="pcs" />
                              </div>
                          </div>
                          <button type="submit" className="w-full bg-brand-orange text-white py-2 rounded font-bold hover:bg-orange-700">Save Item</button>
                      </form>
                  </div>
              </div>
          )}
      </div>
  );
  
  const renderBilling = () => (
      <div className="p-8 max-w-7xl mx-auto animate-in fade-in relative">
          <div className="flex justify-between items-center mb-6">
            <h2 className="text-2xl font-bold text-gray-800">Billing & Invoices</h2>
            <button onClick={() => setIsInvoiceModalOpen(true)} className="bg-brand-orange text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-orange-700 transition-colors shadow-sm">+ Create Invoice</button>
          </div>
          <div className="bg-white rounded-xl shadow-sm border border-beige-300 overflow-hidden">
             <table className="w-full text-sm text-left">
                 <thead className="bg-gray-100 text-gray-600 font-semibold">
                     <tr><th className="p-4">Invoice #</th><th className="p-4">Client</th><th className="p-4">Amount</th><th className="p-4">Status</th><th className="p-4">Due Date</th><th className="p-4">Actions</th></tr>
                 </thead>
                 <tbody className="divide-y divide-gray-100">
                     {invoices.map((inv) => (
                         <tr key={inv.id} className="hover:bg-gray-50">
                             <td className="p-4 font-mono text-gray-600">{inv.invoice_number}</td>
                             <td className="p-4 font-medium text-gray-800">{inv.client_name}</td>
                             <td className="p-4 font-bold text-gray-900">${inv.amount?.toLocaleString()}</td>
                             <td className="p-4">
                                 <span className={`px-2 py-1 rounded text-xs font-bold ${
                                     inv.status === 'Paid' ? 'bg-green-100 text-green-700' :
                                     inv.status === 'Overdue' ? 'bg-red-100 text-red-700' :
                                     'bg-yellow-100 text-yellow-700'
                                 }`}>{inv.status}</span>
                             </td>
                             <td className="p-4 text-gray-500">{inv.due_date ? new Date(inv.due_date).toLocaleDateString() : '-'}</td>
                             <td className="p-4">
                                <button onClick={() => handleDeleteInvoice(inv.id)} className="text-red-400 hover:text-red-600 p-1"><Trash2 size={16}/></button>
                             </td>
                         </tr>
                     ))}
                     {invoices.length === 0 && <tr><td colSpan={6} className="p-8 text-center text-gray-400">No invoices generated yet.</td></tr>}
                 </tbody>
             </table>
          </div>

          {/* Invoice Modal */}
          {isInvoiceModalOpen && (
              <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm">
                  <div className="bg-white rounded-xl p-6 w-full max-w-md shadow-2xl animate-in zoom-in-95">
                      <div className="flex justify-between items-center mb-4">
                          <h3 className="text-lg font-bold">Create Invoice</h3>
                          <button onClick={() => setIsInvoiceModalOpen(false)}><X size={20}/></button>
                      </div>
                      <form onSubmit={handleAddInvoice} className="space-y-4">
                           <div>
                              <label className="block text-sm font-medium mb-1">Invoice Number (Optional)</label>
                              <input value={newInvoice.invoice_number} onChange={e => setNewInvoice({...newInvoice, invoice_number: e.target.value})} className="w-full bg-white border border-gray-300 rounded p-2 text-gray-900" placeholder="Auto-generated if empty" />
                          </div>
                          <div>
                              <label className="block text-sm font-medium mb-1">Client Name</label>
                              <select 
                                required 
                                value={newInvoice.client_name} 
                                onChange={e => setNewInvoice({...newInvoice, client_name: e.target.value})}
                                className="w-full bg-white border border-gray-300 rounded p-2 text-gray-900"
                              >
                                  <option value="">Select a Client</option>
                                  {leads.map(l => <option key={l.id} value={l.name}>{l.name}</option>)}
                                  <option value="Walk-in Customer">Walk-in Customer</option>
                              </select>
                          </div>
                          <div className="grid grid-cols-2 gap-4">
                              <div>
                                <label className="block text-sm font-medium mb-1">Amount ($)</label>
                                <input required type="number" value={newInvoice.amount} onChange={e => setNewInvoice({...newInvoice, amount: e.target.value})} className="w-full bg-white border border-gray-300 rounded p-2 text-gray-900" placeholder="0.00" />
                              </div>
                              <div>
                                <label className="block text-sm font-medium mb-1">Status</label>
                                <select value={newInvoice.status} onChange={e => setNewInvoice({...newInvoice, status: e.target.value})} className="w-full bg-white border border-gray-300 rounded p-2 text-gray-900">
                                    <option value="Pending">Pending</option>
                                    <option value="Paid">Paid</option>
                                    <option value="Overdue">Overdue</option>
                                </select>
                              </div>
                          </div>
                          <div>
                              <label className="block text-sm font-medium mb-1">Due Date</label>
                              <input type="date" value={newInvoice.due_date} onChange={e => setNewInvoice({...newInvoice, due_date: e.target.value})} className="w-full bg-white border border-gray-300 rounded p-2 text-gray-900" />
                          </div>
                          <button type="submit" className="w-full bg-brand-orange text-white py-2 rounded font-bold hover:bg-orange-700">Create Invoice</button>
                      </form>
                  </div>
              </div>
          )}
      </div>
  );

  const renderProjects = () => (
      <div className="p-4 lg:p-8 max-w-[1600px] mx-auto animate-in fade-in">
          <div className="flex justify-between items-center mb-6">
              <h2 className="text-2xl font-bold text-gray-800">Projects Pipeline</h2>
              <button onClick={() => setIsModalOpen(true)} className="bg-brand-orange text-white px-4 py-2 rounded-lg flex items-center gap-2 font-medium shadow-sm hover:bg-orange-700 transition-colors">
                  <Plus size={18}/> New Project
              </button>
          </div>
          
          <div className="flex overflow-x-auto pb-4 gap-6 min-h-[600px]">
              {[
                {id: 'S0-New', label: 'S0 New', color: 'bg-gray-500'},
                {id: 'S1-Procurement', label: 'S1 Appro', color: 'bg-yellow-600'},
                {id: 'S2-Production', label: 'S2 Prod', color: 'bg-blue-600'},
                {id: 'S3-Installation', label: 'S3 Install', color: 'bg-purple-600'},
                {id: 'S4-Closed', label: 'S4 Closed', color: 'bg-green-600'}
              ].map(col => (
                  <div key={col.id} className="flex-none w-80 flex flex-col">
                      <div className={`${col.color} text-white px-4 py-3 rounded-t-lg flex justify-between items-center mb-3 shadow-sm`}>
                          <span className="font-bold">{col.label}</span>
                          <span className="bg-white/20 px-2 py-0.5 rounded text-xs font-bold">
                              {leads.filter(l => l.status === col.id || (col.id === 'S0-New' && l.status === 'New')).length}
                          </span>
                      </div>
                      <div className="space-y-3">
                          {leads
                            .filter(l => l.status === col.id || (col.id === 'S0-New' && l.status === 'New'))
                            .map(lead => (
                                <LeadCard key={lead.id} lead={lead} onClick={(l) => { setSelectedLead(l); setCurrentView('projects'); }} />
                            ))}
                      </div>
                  </div>
              ))}
          </div>
      </div>
  );

  // Main Render Switch
  return (
    <div className="min-h-screen bg-beige-200 font-sans text-gray-800 flex">
      {renderSidebar()}
      
      <main className="flex-1 ml-64 bg-beige-200 min-h-screen">
         {selectedLead ? (
             <LeadDetail 
                lead={selectedLead} 
                onBack={() => setSelectedLead(null)} 
                onUpdate={handleUpdateLead} 
                onDelete={() => { setSelectedLead(null); fetchLeads(); }} 
             />
         ) : (
             <>
                 {currentView === 'home' && renderHome()}
                 {currentView === 'projects' && renderProjects()}
                 {currentView === 'stock' && renderStock()}
                 {currentView === 'billing' && renderBilling()}
                 {currentView === 'calendar' && <div className="p-8"><CalendarView leads={leads} /></div>}
                 {currentView === 'settings' && <Settings onBack={() => setCurrentView('home')} />}
                 {currentView === 'profile' && <Profile onBack={() => setCurrentView('home')} leads={leads} user={user} onUpdateLeads={fetchLeads}/>}
             </>
         )}
      </main>

      <AddLeadModal isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} onAdd={() => { setIsModalOpen(false); fetchLeads(); }} />
    </div>
  );
};
