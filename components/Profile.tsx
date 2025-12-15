
import React, { useState, useRef, useMemo, useEffect } from 'react';
import { ArrowLeft, Edit2, Upload, Activity, Clock, Phone, Flame, Download, Save, Users, Plus, Mail, Lock, Loader2, User, ToggleLeft, ToggleRight, Check, Eye, EyeOff, Trash2 } from 'lucide-react';
import { createClient } from '@supabase/supabase-js';
import { supabase } from '../services/supabaseClient';
import { SUPABASE_URL, SUPABASE_ANON_KEY } from '../constants';
import { Lead, UserPermissions, UserProfile } from '../types';

interface ProfileProps {
  onBack: () => void;
  leads: Lead[];
  user: any;
  userProfile: UserProfile | null;
  onUpdateLeads: () => void;
}

export const Profile: React.FC<ProfileProps> = ({ onBack, leads, user, userProfile, onUpdateLeads }) => {
  const [isEditingName, setIsEditingName] = useState(false);
  const [fullName, setFullName] = useState(user?.user_metadata?.full_name || 'User');
  const [savingName, setSavingName] = useState(false);
  
  // New User State
  const [newPartnerName, setNewPartnerName] = useState('');
  const [newPartnerEmail, setNewPartnerEmail] = useState('');
  const [newPartnerPassword, setNewPartnerPassword] = useState('');
  const [creatingPartner, setCreatingPartner] = useState(false);
  const [partnerMessage, setPartnerMessage] = useState('');
  
  // Visibility States
  const [visiblePasswords, setVisiblePasswords] = useState<Record<string, boolean>>({});

  // Permission State for New Partner
  const [newPermissions, setNewPermissions] = useState<UserPermissions>({
      admin: false,
      pipeline: true,
      projects: true,
      stock: true,
      billing: true,
      calendar: true,
      team_settings: false
  });

  // Available Users List (For Admin View)
  const [allUsers, setAllUsers] = useState<UserProfile[]>([]);
  const [deletingUserId, setDeletingUserId] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);

  // Check if current user is Main Admin (Full Access)
  const isMainAdmin = user?.email === 'mrabatoilid@gmail.com' || userProfile?.permissions?.admin === true;

  // IMPORTANT: Any partner can now create sub-users, but they can't grant Admin access
  // and they can only see users they created (enforced by RLS)
  const canCreateUsers = true; 

  useEffect(() => {
    if (user?.user_metadata?.full_name) {
      setFullName(user.user_metadata.full_name);
    }
    // Fetch users (RLS will filter this automatically to only show users created by me, or all if admin)
    fetchAllUsers();
  }, [user]);

  const fetchAllUsers = async () => {
      // RLS Policy "Read Profiles" handles filtering:
      // Admins -> See All
      // Partners -> See Self + Created By Me
      const { data } = await supabase.from('profiles').select('*').order('created_at', { ascending: false });
      if (data) {
          // Filter out myself from the list to avoid clutter, optional
          const others = data.filter(u => u.id !== user.id);
          setAllUsers(others);
      }
  };

  // --- Stats Calculation (Real-time) ---
  const stats = useMemo(() => {
    const totalLeads = leads.length;
    if (totalLeads === 0) return { avgCallAttempts: 0, activeStreak: 0, responseTime: 'N/A' };

    // Avg Call Attempts
    const totalAttempts = leads.reduce((sum, lead) => sum + (lead.callAttempts || 0), 0);
    const avgCallAttempts = (totalAttempts / totalLeads).toFixed(1);

    // Active Streak (Mock logic: consecutive days with leads created)
    const uniqueDates = [...new Set(leads.map(l => new Date(l.createdAt).toDateString()))];
    uniqueDates.sort((a: string, b: string) => new Date(b).getTime() - new Date(a).getTime());
    
    let streak = 0;
    const today = new Date().toDateString();
    const yesterday = new Date(Date.now() - 86400000).toDateString();
    
    if (uniqueDates.includes(today)) streak = 1;
    if (uniqueDates.includes(yesterday) && streak === 0) streak = 1;

    return {
      avgCallAttempts,
      activeStreak: streak > 0 ? "Active" : 0, 
      responseTime: "2h"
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
      
      // Also update profiles table
      await supabase.from('profiles').update({ full_name: fullName }).eq('id', user.id);
      
      setIsEditingName(false);
    } catch (err) {
      console.error("Error updating name:", err);
      alert("Failed to update name");
    } finally {
      setSavingName(false);
    }
  };

  const handleCreatePartner = async (e: React.FormEvent) => {
      e.preventDefault();
      setCreatingPartner(true);
      setPartnerMessage('');

      try {
          // IMPORTANT: Create a temporary isolated client to sign up the new user.
          const tempSupabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
            auth: {
              persistSession: false,
              autoRefreshToken: false,
              detectSessionInUrl: false
            }
          });

          // Ensure permissions are safe (non-admins cannot create admins)
          const safePermissions = {
              ...newPermissions,
              admin: isMainAdmin ? newPermissions.admin : false
          };

          const { data, error } = await tempSupabase.auth.signUp({
              email: newPartnerEmail,
              password: newPartnerPassword,
              options: {
                  data: { 
                      full_name: newPartnerName || 'New Partner',
                      created_by: user.id // Pass creator ID for Trigger to use
                  }
              }
          });

          if (error) throw error;

          if (data.user) {
              // INSERT into public profiles table for tracking WITH PERMISSIONS & PASSWORD
              // We explicitely set created_by here as well to be safe
              const { error: profileError } = await supabase.from('profiles').upsert([{
                  id: data.user.id,
                  email: newPartnerEmail,
                  full_name: newPartnerName || 'New Partner',
                  role: 'partner',
                  permissions: safePermissions,
                  temp_password: newPartnerPassword,
                  created_by: user.id
              }]);

              if (profileError) {
                  console.error("Profile insert error", profileError);
                  // Don't throw here if the trigger already worked, just log it.
                  // But usually we need to update permissions if the trigger defaulted them.
              }

              setPartnerMessage('Success! Partner account created.');
              setNewPartnerEmail('');
              setNewPartnerPassword('');
              setNewPartnerName('');
              // Reset permissions to defaults
              setNewPermissions({ admin: false, pipeline: true, projects: true, stock: true, billing: true, calendar: true, team_settings: false });
              fetchAllUsers();
          }
      } catch (err: any) {
          setPartnerMessage('Error: ' + err.message);
      } finally {
          setCreatingPartner(false);
      }
  };

  const handleDeleteUser = async (targetId: string, isTargetAdmin?: boolean) => {
      if (isTargetAdmin) {
          alert("Safety: You cannot delete a System Admin.");
          return;
      }

      if (!confirm("Are you sure you want to delete this partner? This action cannot be undone.")) return;

      setDeletingUserId(targetId);
      try {
          const { error } = await supabase.rpc('delete_user_by_admin', { target_user_id: targetId });
          
          if (error) throw error;
          
          // Refresh list
          fetchAllUsers();
      } catch (err: any) {
          console.error("Delete error:", err);
          alert("Failed to delete user: " + err.message);
      } finally {
          setDeletingUserId(null);
      }
  };

  const togglePermission = (key: keyof UserPermissions) => {
      setNewPermissions(prev => ({ ...prev, [key]: !prev[key] }));
  };

  const toggleAllPermissions = () => {
      setNewPermissions({ 
          admin: true, pipeline: true, projects: true, stock: true, billing: true, calendar: true, team_settings: true 
      });
  };

  const setPresetOperations = () => {
      setNewPermissions({ 
          admin: false, pipeline: false, projects: true, stock: true, billing: false, calendar: true, team_settings: true 
      });
  };

  const togglePasswordVisibility = (userId: string) => {
      setVisiblePasswords(prev => ({ ...prev, [userId]: !prev[userId] }));
  };

  const getPermissionLabels = (perms?: UserPermissions) => {
      if (!perms) return <span className="text-gray-400 italic">None</span>;
      if (perms.admin) return <span className="text-red-600 font-bold">Full Admin Access</span>;

      const active = Object.entries(perms)
        .filter(([key, val]) => val === true && key !== 'admin')
        .map(([key]) => {
            switch(key) {
                case 'pipeline': return 'Pipeline';
                case 'projects': return 'Projects';
                case 'stock': return 'Stock';
                case 'billing': return 'Billing';
                case 'calendar': return 'Calendar';
                case 'team_settings': return 'Teams';
                default: return key;
            }
        });
      
      if (active.length === 0) return <span className="text-gray-400 italic">No Access</span>;
      
      return (
          <div className="flex flex-wrap gap-1">
              {active.map(label => (
                  <span key={label} className="bg-gray-100 text-gray-700 px-1.5 py-0.5 rounded text-[10px] font-semibold border border-gray-200">
                      {label}
                  </span>
              ))}
          </div>
      );
  };

  return (
    <div className="max-w-6xl mx-auto p-8 animate-in fade-in duration-300 pb-32">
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

        {/* Partner Management (Available to everyone, but limited scope) */}
        {canCreateUsers && (
          <div className="bg-[#fcfbf9] rounded-xl p-8 shadow-sm border border-beige-300">
             <div className="flex items-center gap-2 mb-1">
               <Users size={20} className="text-gray-700" />
               <h2 className="text-xl font-semibold text-gray-800">Partner Management</h2>
            </div>
            <p className="text-gray-500 text-sm mb-6">
                {isMainAdmin 
                    ? "As an Admin, you can create and manage all users." 
                    : "Create sub-accounts for your team members. You can only see users you created."}
            </p>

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
                  <div>
                      <label className="block text-xs font-semibold text-gray-600 mb-1">Partner Name</label>
                      <input 
                          type="text" 
                          required
                          value={newPartnerName}
                          onChange={(e) => setNewPartnerName(e.target.value)}
                          className="w-full p-2 rounded border border-beige-300 bg-white focus:border-brand-orange outline-none"
                      />
                  </div>
                  <div>
                      <label className="block text-xs font-semibold text-gray-600 mb-1">Partner Email</label>
                      <input 
                          type="email" 
                          required
                          value={newPartnerEmail}
                          onChange={(e) => setNewPartnerEmail(e.target.value)}
                          className="w-full p-2 rounded border border-beige-300 bg-white focus:border-brand-orange outline-none"
                      />
                  </div>
                   <div className="md:col-span-2">
                      <label className="block text-xs font-semibold text-gray-600 mb-1">Password</label>
                      <input 
                          type="password" 
                          required
                          minLength={6}
                          value={newPartnerPassword}
                          onChange={(e) => setNewPartnerPassword(e.target.value)}
                          className="w-full p-2 rounded border border-beige-300 bg-white focus:border-brand-orange outline-none"
                      />
                  </div>
               </div>

               {/* PERMISSIONS TOGGLES */}
               <div className="md:col-span-2 border-t border-beige-300 pt-4 mt-4">
                  <div className="flex justify-between items-center mb-3">
                      <label className="block text-xs font-bold text-gray-800 uppercase tracking-wide">Access Permissions</label>
                      <div className="flex gap-2">
                          <button 
                            type="button" 
                            onClick={setPresetOperations}
                            className="text-xs bg-white border border-gray-300 px-2 py-1 rounded hover:bg-gray-50 text-gray-600"
                          >
                              Preset: Project Ops & Team
                          </button>
                          
                          {/* Only Main Admin can give ALL access (including Admin rights) */}
                          {isMainAdmin && (
                            <button 
                                type="button" 
                                onClick={toggleAllPermissions}
                                className="text-xs bg-brand-orange text-white px-2 py-1 rounded hover:bg-orange-700"
                            >
                                Give All Access
                            </button>
                          )}
                      </div>
                  </div>
                  
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                      {/* Standard Toggles */}
                      {[
                        { id: 'pipeline', label: 'Sales Pipeline' },
                        { id: 'projects', label: 'Projects' },
                        { id: 'stock', label: 'Stock' },
                        { id: 'billing', label: 'Billing' },
                        { id: 'calendar', label: 'Calendar' },
                        { id: 'team_settings', label: 'Team Settings' }
                      ].map((item: any) => (
                           <button 
                              key={item.id}
                              type="button"
                              onClick={() => togglePermission(item.id)}
                              className={`p-3 rounded-lg border text-left transition-all flex items-center gap-2
                                  ${newPermissions[item.id as keyof UserPermissions] ? 'bg-white border-brand-orange shadow-sm' : 'bg-gray-50 border-gray-200 opacity-70'}
                              `}
                          >
                              <div className={`w-4 h-4 rounded flex items-center justify-center border ${newPermissions[item.id as keyof UserPermissions] ? 'bg-brand-orange border-brand-orange text-white' : 'bg-white border-gray-300'}`}>
                                  {newPermissions[item.id as keyof UserPermissions] && <Check size={10}/>}
                              </div>
                              <span className="text-xs font-bold text-gray-800">{item.label}</span>
                          </button>
                      ))}

                      {/* Admin Toggle - RESTRICTED */}
                      {isMainAdmin && (
                        <button 
                            type="button"
                            onClick={() => togglePermission('admin')}
                            className={`p-3 rounded-lg border text-left transition-all flex items-center gap-2
                                ${newPermissions.admin ? 'bg-white border-red-500 shadow-sm' : 'bg-gray-50 border-gray-200 opacity-70'}
                            `}
                        >
                            <div className={`w-4 h-4 rounded flex items-center justify-center border ${newPermissions.admin ? 'bg-red-500 border-red-500 text-white' : 'bg-white border-gray-300'}`}>
                                {newPermissions.admin && <Check size={10}/>}
                            </div>
                            <span className="text-xs font-bold text-gray-800">Full Admin</span>
                        </button>
                      )}
                  </div>
               </div>
               
               <div className="mt-6 pt-4 border-t border-beige-300">
                   <button 
                      type="submit" 
                      disabled={creatingPartner}
                      className="bg-gray-900 hover:bg-gray-800 text-white px-6 py-2.5 rounded-lg text-sm font-bold transition-colors flex items-center gap-2 shadow-sm"
                   >
                      {creatingPartner ? <Loader2 className="animate-spin" size={16}/> : 'Create Partner Account'}
                   </button>
               </div>
            </form>
            
            {/* --- USER LIST TABLE --- */}
            <div className="mt-8 border-t border-beige-300 pt-6">
                <h3 className="text-lg font-bold text-gray-800 mb-4">
                    {isMainAdmin ? "All Partners & Users" : "My Team Members"}
                </h3>
                <div className="bg-white rounded-lg border border-gray-200 overflow-hidden shadow-sm">
                    <table className="w-full text-left text-sm">
                        <thead className="bg-gray-50 text-gray-600 border-b border-gray-200">
                            <tr>
                                <th className="p-3 font-bold w-1/5">Name</th>
                                <th className="p-3 font-bold w-1/5">Email</th>
                                <th className="p-3 font-bold w-1/5 text-center">Role</th>
                                <th className="p-3 font-bold w-1/5 text-center">Password</th>
                                <th className="p-3 font-bold w-1/5">Active Permissions</th>
                                <th className="p-3 font-bold text-center">Action</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-100">
                            {allUsers.map((u) => (
                                <tr key={u.id} className="hover:bg-gray-50 transition-colors">
                                    <td className="p-3 font-medium text-gray-800">
                                        {u.full_name || <span className="text-gray-400 italic">No Name</span>}
                                        <div className="text-[10px] text-gray-400 mt-0.5">Created: {u.created_at ? new Date(u.created_at).toLocaleDateString() : '-'}</div>
                                    </td>
                                    <td className="p-3 text-gray-600 truncate max-w-[150px]" title={u.email}>{u.email}</td>
                                    <td className="p-3 text-center">
                                        {u.permissions?.admin ? (
                                            <span className="bg-red-100 text-red-800 px-2 py-1 rounded text-xs font-bold border border-red-200">Admin</span>
                                        ) : (
                                            <span className="bg-blue-100 text-blue-800 px-2 py-1 rounded text-xs font-bold border border-blue-200">Partner</span>
                                        )}
                                    </td>
                                    <td className="p-3 text-center">
                                        <div className="flex items-center justify-center gap-2">
                                            <span className="font-mono text-gray-600 bg-gray-100 px-2 py-1 rounded text-xs min-w-[80px]">
                                                {visiblePasswords[u.id] ? (u.temp_password || 'N/A') : '••••••••'}
                                            </span>
                                            {u.temp_password && (
                                                <button onClick={() => togglePasswordVisibility(u.id)} className="text-gray-400 hover:text-gray-600">
                                                    {visiblePasswords[u.id] ? <EyeOff size={14}/> : <Eye size={14}/>}
                                                </button>
                                            )}
                                        </div>
                                    </td>
                                    <td className="p-3">
                                        {getPermissionLabels(u.permissions)}
                                    </td>
                                    <td className="p-3 text-center">
                                        <button 
                                            onClick={() => handleDeleteUser(u.id, u.permissions?.admin)}
                                            disabled={!!u.permissions?.admin || deletingUserId === u.id}
                                            className={`p-1.5 rounded transition-colors ${
                                                u.permissions?.admin 
                                                ? 'text-gray-300 cursor-not-allowed' 
                                                : 'text-red-400 hover:bg-red-50 hover:text-red-600'
                                            }`}
                                            title={u.permissions?.admin ? "Cannot delete Admins" : "Delete User"}
                                        >
                                            {deletingUserId === u.id ? <Loader2 className="animate-spin" size={16}/> : <Trash2 size={16}/>}
                                        </button>
                                    </td>
                                </tr>
                            ))}
                            {allUsers.length === 0 && (
                                <tr>
                                    <td colSpan={6} className="p-8 text-center text-gray-400">
                                        {isMainAdmin ? "No users found." : "You haven't created any team members yet."}
                                    </td>
                                </tr>
                            )}
                        </tbody>
                    </table>
                </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
