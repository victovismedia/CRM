
import React, { useState, useRef, useMemo, useEffect } from 'react';
import { ArrowLeft, Edit2, Upload, Activity, Clock, Phone, Flame, Download, Save, Users, Plus, Mail, Lock, Loader2, User } from 'lucide-react';
import { createClient } from '@supabase/supabase-js';
import { supabase } from '../services/supabaseClient';
import { SUPABASE_URL, SUPABASE_ANON_KEY } from '../constants';
import { Lead } from '../types';

interface ProfileProps {
  onBack: () => void;
  leads: Lead[];
  user: any;
  onUpdateLeads: () => void;
}

export const Profile: React.FC<ProfileProps> = ({ onBack, leads, user, onUpdateLeads }) => {
  const [isEditingName, setIsEditingName] = useState(false);
  const [fullName, setFullName] = useState(user?.user_metadata?.full_name || 'Admin User');
  const [savingName, setSavingName] = useState(false);
  
  // New User State
  const [newPartnerName, setNewPartnerName] = useState('');
  const [newPartnerEmail, setNewPartnerEmail] = useState('');
  const [newPartnerPassword, setNewPartnerPassword] = useState('');
  const [creatingPartner, setCreatingPartner] = useState(false);
  const [partnerMessage, setPartnerMessage] = useState('');

  const fileInputRef = useRef<HTMLInputElement>(null);

  // Define the main admin email
  const isMainAdmin = user?.email === 'mrabatoilid@gmail.com';

  useEffect(() => {
    if (user?.user_metadata?.full_name) {
      setFullName(user.user_metadata.full_name);
    }
  }, [user]);

  // --- Stats Calculation (Real-time) ---
  const stats = useMemo(() => {
    const totalLeads = leads.length;
    if (totalLeads === 0) return { avgCallAttempts: 0, activeStreak: 0, responseTime: 'N/A' };

    // Avg Call Attempts
    const totalAttempts = leads.reduce((sum, lead) => sum + (lead.callAttempts || 0), 0);
    const avgCallAttempts = (totalAttempts / totalLeads).toFixed(1);

    // Active Streak (Mock logic: consecutive days with leads created)
    // In a real app, this would query an 'audit_log' table.
    // Here we check lead creation dates.
    const uniqueDates = [...new Set(leads.map(l => new Date(l.createdAt).toDateString()))];
    // Sort dates desc
    uniqueDates.sort((a: string, b: string) => new Date(b).getTime() - new Date(a).getTime());
    
    let streak = 0;
    const today = new Date().toDateString();
    const yesterday = new Date(Date.now() - 86400000).toDateString();
    
    // Simple check: does today or yesterday exist?
    if (uniqueDates.includes(today)) streak = 1;
    if (uniqueDates.includes(yesterday) && streak === 0) streak = 1;
    // (This is a simplified streak logic)

    return {
      avgCallAttempts,
      activeStreak: streak > 0 ? "Active" : 0, // Simplified
      responseTime: "2h" // Placeholder as we don't track exact 'response' timestamp yet
    };
  }, [leads]);

  // --- Handlers ---

  const handleUpdateName = async () => {
    if (!fullName.trim()) return;
    setSavingName(true);
    try {
      const { error } = await supabase.auth.updateUser({
        data: { full_name: fullName }
      });
      if (error) throw error;
      setIsEditingName(false);
    } catch (err) {
      console.error("Error updating name:", err);
      alert("Failed to update name");
    } finally {
      setSavingName(false);
    }
  };

  const handleExportCSV = () => {
    if (leads.length === 0) return alert("No leads to export.");

    const headers = ['ID', 'Name', 'Status', 'Priority', 'Phone', 'Email', 'Source', 'Value', 'City', 'Created At'];
    const rows = leads.map(lead => [
      lead.id,
      `"${lead.name}"`,
      lead.status,
      lead.priority,
      lead.phone,
      lead.email,
      lead.source,
      lead.value,
      `"${lead.location}"`,
      new Date(lead.createdAt).toLocaleDateString()
    ]);

    const csvContent = [
      headers.join(','),
      ...rows.map(row => row.join(','))
    ].join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.setAttribute('href', url);
    link.setAttribute('download', `leads_export_${new Date().toISOString().split('T')[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleImportCSV = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = async (event) => {
      const text = event.target?.result as string;
      const lines = text.split('\n');
      // Assume Header: Name,Phone,Email,Status,Source
      // Simple parse: skipping header row 0
      const newLeads = [];
      
      for (let i = 1; i < lines.length; i++) {
        const line = lines[i].trim();
        if (!line) continue;
        const cols = line.split(',');
        
        // Very basic mapping, assumes specific column order or simple CSV
        // In prod, use a CSV library like PapaParse
        if (cols.length >= 3) {
            newLeads.push({
                user_id: user.id,
                name: cols[0]?.replace(/"/g, '') || 'Imported Lead',
                phone: cols[1]?.replace(/"/g, '') || '',
                email: cols[2]?.replace(/"/g, '') || '',
                status: 'New',
                priority: 'Medium',
                source: 'Import',
                created_at: new Date().toISOString(),
                // Default jsonb
                notes_list: [],
                photos: [],
                activity_log: []
            });
        }
      }

      if (newLeads.length > 0) {
          const { error } = await supabase.from('leads').insert(newLeads);
          if (error) {
              alert("Error importing leads: " + error.message);
          } else {
              alert(`Successfully imported ${newLeads.length} leads.`);
              onUpdateLeads();
          }
      }
    };
    reader.readAsText(file);
    // Reset
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const handleCreatePartner = async (e: React.FormEvent) => {
      e.preventDefault();
      setCreatingPartner(true);
      setPartnerMessage('');

      try {
          // IMPORTANT: Create a temporary isolated client to sign up the new user.
          // This prevents the current admin user from being signed out if "Auto Confirm" is enabled in Supabase.
          const tempSupabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
            auth: {
              persistSession: false, // Do not store this session in localStorage
              autoRefreshToken: false,
              detectSessionInUrl: false
            }
          });

          const { data, error } = await tempSupabase.auth.signUp({
              email: newPartnerEmail,
              password: newPartnerPassword,
              options: {
                  data: { full_name: newPartnerName || 'New Partner' } // Use the provided name or default
              }
          });

          if (error) throw error;

          if (data.user) {
              setPartnerMessage('Success! Partner account created. They can log in now.');
              setNewPartnerEmail('');
              setNewPartnerPassword('');
              setNewPartnerName('');
          }
      } catch (err: any) {
          setPartnerMessage('Error: ' + err.message);
      } finally {
          setCreatingPartner(false);
      }
  };

  return (
    <div className="max-w-4xl mx-auto p-8 animate-in fade-in duration-300">
      <div className="flex items-center gap-2 mb-8">
        <button onClick={onBack} className="flex items-center text-sm font-medium text-gray-600 hover:text-gray-900 transition-colors">
          <ArrowLeft size={16} className="mr-1" />
          Back to Leads
        </button>
      </div>

      <h1 className="text-3xl font-bold text-gray-800 mb-8">Dashboard Profile</h1>

      <div className="space-y-6">
        {/* Account Information */}
        <div className="bg-[#fcfbf9] rounded-xl p-8 shadow-sm border border-beige-300">
          <div className="flex justify-between items-start mb-6">
              <div>
                <h2 className="text-xl font-semibold text-gray-800 mb-1">Account Information</h2>
                <p className="text-gray-500 text-sm">Your personal details</p>
              </div>
              <button 
                onClick={() => isEditingName ? handleUpdateName() : setIsEditingName(true)}
                disabled={savingName}
                className="text-brand-orange hover:text-orange-700 text-sm font-medium flex items-center gap-1"
              >
                {savingName ? <Loader2 className="animate-spin" size={14}/> : (isEditingName ? <Save size={14}/> : <Edit2 size={14} />)}
                {isEditingName ? 'Save' : 'Edit'}
              </button>
          </div>

          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Full Name</label>
              {isEditingName ? (
                  <input 
                    type="text" 
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    className="w-full bg-white border border-brand-orange rounded-lg px-4 py-3 text-gray-800 focus:outline-none"
                  />
              ) : (
                <div className="w-full bg-white border border-gray-200 rounded-lg px-4 py-3 text-gray-800 shadow-sm">
                    {fullName}
                </div>
              )}
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Email (Username)</label>
              <div className="w-full bg-white border border-gray-200 rounded-lg px-4 py-3 text-gray-500 cursor-not-allowed shadow-sm">
                {user?.email}
              </div>
            </div>
          </div>
        </div>

        {/* Partner Management (Restricted to specific Admin) */}
        {isMainAdmin && (
          <div className="bg-[#fcfbf9] rounded-xl p-8 shadow-sm border border-beige-300">
             <div className="flex items-center gap-2 mb-1">
               <Users size={20} className="text-gray-700" />
               <h2 className="text-xl font-semibold text-gray-800">Partner Management</h2>
            </div>
            <p className="text-gray-500 text-sm mb-6">Create dashboards for your partners. Each partner sees their own data.</p>

            <form onSubmit={handleCreatePartner} className="bg-beige-100/50 p-6 rounded-lg border border-beige-200">
               <div className="flex justify-between items-center mb-4">
                   <h3 className="font-medium text-gray-800 flex items-center gap-2"><Plus size={16}/> Create New Partner</h3>
               </div>
               
               {partnerMessage && (
                   <div className={`text-sm p-3 rounded mb-4 ${partnerMessage.includes('Error') ? 'bg-red-50 text-red-600' : 'bg-green-50 text-green-600'}`}>
                       {partnerMessage}
                   </div>
               )}

               <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
                  {/* Name Input */}
                  <div>
                      <label className="block text-xs font-semibold text-gray-600 mb-1">Partner Name</label>
                      <div className="relative">
                          <User className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={14}/>
                          <input 
                              type="text" 
                              required
                              value={newPartnerName}
                              onChange={(e) => setNewPartnerName(e.target.value)}
                              placeholder="e.g. Acme Corp"
                              className="w-full pl-9 pr-3 py-2 rounded border border-beige-300 text-sm focus:outline-none focus:border-brand-orange bg-white"
                          />
                      </div>
                  </div>

                  {/* Email Input */}
                  <div>
                      <label className="block text-xs font-semibold text-gray-600 mb-1">Partner Email</label>
                      <div className="relative">
                          <Mail className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={14}/>
                          <input 
                              type="email" 
                              required
                              value={newPartnerEmail}
                              onChange={(e) => setNewPartnerEmail(e.target.value)}
                              placeholder="partner@example.com"
                              className="w-full pl-9 pr-3 py-2 rounded border border-beige-300 text-sm focus:outline-none focus:border-brand-orange bg-white"
                          />
                      </div>
                  </div>

                   {/* Password Input */}
                   <div className="md:col-span-2">
                      <label className="block text-xs font-semibold text-gray-600 mb-1">Password</label>
                      <div className="relative">
                          <Lock className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={14}/>
                          <input 
                              type="password" 
                              required
                              minLength={6}
                              value={newPartnerPassword}
                              onChange={(e) => setNewPartnerPassword(e.target.value)}
                              placeholder="Min 6 chars"
                              className="w-full pl-9 pr-3 py-2 rounded border border-beige-300 text-sm focus:outline-none focus:border-brand-orange bg-white"
                          />
                      </div>
                  </div>
               </div>
               
               <div className="flex flex-col sm:flex-row gap-4 justify-between items-start sm:items-center">
                   <button 
                      type="submit" 
                      disabled={creatingPartner}
                      className="bg-gray-800 hover:bg-gray-900 text-white px-4 py-2 rounded-lg text-sm font-medium transition-colors flex items-center gap-2"
                   >
                      {creatingPartner ? <Loader2 className="animate-spin" size={14}/> : 'Create Partner Account'}
                   </button>
               </div>
            </form>
          </div>
        )}

        {/* Data Management */}
        <div className="bg-[#fcfbf9] rounded-xl p-8 shadow-sm border border-beige-300">
          <div className="flex items-center gap-2 mb-1">
             <Upload size={20} className="text-gray-700" />
             <h2 className="text-xl font-semibold text-gray-800">Data Management</h2>
          </div>
          <p className="text-gray-500 text-sm mb-6">Import or export your specific leads data.</p>
          
          <div className="flex gap-4">
            <input 
                type="file" 
                ref={fileInputRef} 
                className="hidden" 
                accept=".csv"
                onChange={handleImportCSV}
            />
            <button 
                onClick={() => fileInputRef.current?.click()}
                className="px-6 py-2.5 bg-beige-300/50 hover:bg-beige-300 text-gray-800 rounded-lg font-medium transition-colors flex items-center gap-2"
            >
              <Upload size={16} />
              Import CSV
            </button>
            <button 
                onClick={handleExportCSV}
                className="px-6 py-2.5 bg-brand-orange hover:bg-orange-700 text-white rounded-lg font-medium transition-colors shadow-sm flex items-center gap-2"
            >
               <Download size={16} />
               Export CSV
            </button>
          </div>
          <p className="text-xs text-gray-400 mt-4 italic">CSV format required: Name, Phone, Email (in first 3 columns)</p>
        </div>

        {/* Performance Stats */}
        <div className="bg-[#fcfbf9] rounded-xl p-8 shadow-sm border border-beige-300">
           <div className="flex items-center gap-2 mb-1">
             <Activity size={20} className="text-gray-700" />
             <h2 className="text-xl font-semibold text-gray-800">Live Performance Stats</h2>
          </div>
          <p className="text-gray-500 text-sm mb-6">Metrics based on your current lead list ({leads.length} leads)</p>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="bg-brand-cyan/90 p-5 rounded-lg text-white">
                <div className="flex justify-between items-start mb-2">
                    <span className="text-xs font-semibold opacity-90">Avg. Response Time</span>
                    <Clock size={16} />
                </div>
                <div className="text-3xl font-bold mb-1">{stats.responseTime}</div>
                <div className="text-xs opacity-80">Estimated</div>
            </div>

            <div className="bg-brand-purple/80 p-5 rounded-lg text-white">
                <div className="flex justify-between items-start mb-2">
                    <span className="text-xs font-semibold opacity-90">Avg. Call Attempts</span>
                    <Phone size={16} />
                </div>
                <div className="text-3xl font-bold mb-1">{stats.avgCallAttempts}</div>
                <div className="text-xs opacity-80">Per lead</div>
            </div>

             <div className="bg-brand-orange p-5 rounded-lg text-white">
                <div className="flex justify-between items-start mb-2">
                    <span className="text-xs font-semibold opacity-90">Active Streak</span>
                    <Flame size={16} />
                </div>
                <div className="text-3xl font-bold mb-1">{stats.activeStreak}</div>
                <div className="text-xs opacity-80">Recent Activity</div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
