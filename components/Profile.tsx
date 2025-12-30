
import React, { useState, useRef, useMemo, useEffect } from 'react';
import { ArrowLeft, Edit2, Upload, Activity, Clock, Phone, Flame, Download, Save, Users, Plus, Mail, Lock, Loader2, User, ToggleLeft, ToggleRight, Check, Eye, EyeOff, Trash2, X } from 'lucide-react';
import { createClient } from '@supabase/supabase-js';
import { supabase } from '../services/supabaseClient';
import { SUPABASE_URL, SUPABASE_ANON_KEY } from '../constants';
import { Lead, UserPermissions, UserProfile } from '../types';
import { ConfirmModal } from './ConfirmModal';

interface ProfileProps {
  onBack: () => void;
  leads: Lead[];
  user: any;
  userProfile: UserProfile | null;
  onUpdateLeads: () => void;
  t: any;
}

export const Profile: React.FC<ProfileProps> = ({ onBack, leads, user, userProfile, onUpdateLeads, t }) => {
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

  // Edit Partner State
  const [editingPartner, setEditingPartner] = useState<UserProfile | null>(null);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);

  // Deletion Modal State
  const [confirmModal, setConfirmModal] = useState<{
    isOpen: boolean;
    title: string;
    message: string;
    onConfirm: () => void;
  }>({
    isOpen: false,
    title: '',
    message: '',
    onConfirm: () => {}
  });

  // Available Users List (For Admin View)
  const [allUsers, setAllUsers] = useState<UserProfile[]>([]);
  const [deletingUserId, setDeletingUserId] = useState<string | null>(null);

  // Check if current user is Main Admin (Full Access)
  const isMainAdmin = user?.email === 'mrabatoilid@gmail.com' || userProfile?.permissions?.admin === true;

  const canCreateUsers = true; 

  useEffect(() => {
    if (user?.user_metadata?.full_name) {
      setFullName(user.user_metadata.full_name);
    }
    fetchAllUsers();
  }, [user]);

  const fetchAllUsers = async () => {
      const { data } = await supabase.from('profiles').select('*').order('created_at', { ascending: false });
      if (data) {
          const others = data.filter(u => u.id !== user.id);
          setAllUsers(others);
      }
  };

  const handleUpdateName = async () => {
    if (!fullName.trim()) return;
    setSavingName(true);
    try {
      const { error } = await supabase.auth.updateUser({
        data: { full_name: fullName }
      });
      if (error) throw error;
      await supabase.from('profiles').update({ full_name: fullName }).eq('id', user.id);
      setIsEditingName(false);
    } catch (err) {
      console.error("Error updating name:", err);
    } finally {
      setSavingName(false);
    }
  };

  const handleCreatePartner = async (e: React.FormEvent) => {
      e.preventDefault();
      setCreatingPartner(true);
      setPartnerMessage('');

      try {
          const tempSupabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
            auth: {
              persistSession: false,
              autoRefreshToken: false,
              detectSessionInUrl: false
            }
          });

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
                      created_by: user.id
                  }
              }
          });

          if (error) throw error;

          if (data.user) {
              await supabase.from('profiles').upsert([{
                  id: data.user.id,
                  email: newPartnerEmail,
                  full_name: newPartnerName || 'New Partner',
                  role: 'partner',
                  permissions: safePermissions,
                  temp_password: newPartnerPassword,
                  created_by: user.id
              }]);

              setPartnerMessage('Success!');
              setNewPartnerEmail('');
              setNewPartnerPassword('');
              setNewPartnerName('');
              setNewPermissions({ admin: false, pipeline: true, projects: true, stock: true, billing: true, calendar: true, team_settings: false });
              fetchAllUsers();
          }
      } catch (err: any) {
          setPartnerMessage('Error: ' + err.message);
      } finally {
          setCreatingPartner(false);
      }
  };

  const openDeleteConfirm = (targetId: string, name: string) => {
    setConfirmModal({
        isOpen: true,
        title: t.delete + ' ' + name,
        message: t.language === 'fr' ? `Êtes-vous sûr de vouloir supprimer ${name} ?` : `Are you sure you want to delete ${name}?`,
        onConfirm: () => handleDeleteUser(targetId)
    });
  };

  const handleDeleteUser = async (targetId: string) => {
      setDeletingUserId(targetId);
      try {
          const { error } = await supabase.rpc('delete_user_by_admin', { target_user_id: targetId });
          if (error) throw error;
          fetchAllUsers();
      } catch (err: any) {
          console.error("Delete error:", err);
      } finally {
          setDeletingUserId(null);
      }
  };

  const openEditModal = (target: UserProfile) => {
    setEditingPartner({ ...target });
    setIsEditModalOpen(true);
  };

  const handleUpdatePartner = async () => {
    if (!editingPartner) return;
    try {
        const { error } = await supabase.from('profiles').update({
            full_name: editingPartner.full_name,
            permissions: editingPartner.permissions
        }).eq('id', editingPartner.id);

        if (error) throw error;
        fetchAllUsers();
        setIsEditModalOpen(false);
    } catch (err) {
        console.error("Error updating partner:", err);
    }
  };

  const togglePermission = (key: keyof UserPermissions, isEdit: boolean = false) => {
      if (isEdit && editingPartner) {
          setEditingPartner({
              ...editingPartner,
              permissions: {
                  ...editingPartner.permissions,
                  [key]: !editingPartner.permissions?.[key as keyof UserPermissions]
              } as UserPermissions
          });
      } else {
          setNewPermissions(prev => ({ ...prev, [key]: !prev[key] }));
      }
  };

  const togglePasswordVisibility = (userId: string) => {
      setVisiblePasswords(prev => ({
          ...prev,
          [userId]: !prev[userId]
      }));
  };

  const getPermissionLabels = (perms?: UserPermissions) => {
      if (!perms) return <span className="text-gray-400 italic">None</span>;
      if (perms.admin) return <span className="text-red-600 font-bold">Admin</span>;

      const active = Object.entries(perms)
        .filter(([key, val]) => val === true && key !== 'admin')
        .map(([key]) => {
            switch(key) {
                case 'pipeline': return t.sales_pipeline;
                case 'projects': return t.projects;
                case 'stock': return t.inventory;
                case 'billing': return t.billing;
                case 'calendar': return t.calendar;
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
    <div className="max-w-6xl mx-auto p-4 lg:p-8 animate-in fade-in duration-300 pb-32">
      <div className="flex items-center gap-2 mb-8">
        <button onClick={onBack} className="flex items-center text-sm font-medium text-gray-600 hover:text-gray-900 transition-colors">
          <ArrowLeft size={16} className="mr-1" />
          {t.back_to_leads}
        </button>
      </div>

      <h1 className="text-3xl font-bold text-gray-800 mb-8">{t.profile_title}</h1>

      <div className="space-y-6">
        {/* Account Information */}
        <div className="bg-[#fcfbf9] rounded-xl p-6 md:p-8 shadow-sm border border-beige-300">
          <div className="flex justify-between items-start mb-6">
              <div>
                <h2 className="text-xl font-semibold text-gray-800 mb-1">{t.account_info}</h2>
                <p className="text-gray-500 text-sm">{t.personal_details}</p>
              </div>
              <button 
                onClick={() => isEditingName ? handleUpdateName() : setIsEditingName(true)}
                disabled={savingName}
                className="text-brand-orange hover:text-orange-700 text-sm font-medium flex items-center gap-1"
              >
                {savingName ? <Loader2 className="animate-spin" size={14}/> : (isEditingName ? <Save size={14}/> : <Edit2 size={14} />)}
                {isEditingName ? t.save : t.edit}
              </button>
          </div>

          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">{t.full_name}</label>
              {isEditingName ? (
                  <input 
                    type="text" 
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    className="w-full bg-white border border-brand-orange rounded-lg px-4 py-3 text-gray-800 focus:outline-none font-bold"
                  />
              ) : (
                <div className="w-full bg-white border border-gray-200 rounded-lg px-4 py-3 text-gray-800 shadow-sm font-bold">
                    {fullName}
                </div>
              )}
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">{t.email_username}</label>
              <div className="w-full bg-white border border-gray-200 rounded-lg px-4 py-3 text-gray-500 cursor-not-allowed shadow-sm font-bold">
                {user?.email}
              </div>
            </div>
          </div>
        </div>

        {/* Partner Management */}
        {canCreateUsers && (
          <div className="bg-[#fcfbf9] rounded-xl p-6 md:p-8 shadow-sm border border-beige-300">
             <div className="flex items-center gap-2 mb-1">
               <Users size={20} className="text-gray-700" />
               <h2 className="text-xl font-semibold text-gray-800">{t.partner_mgmt}</h2>
            </div>
            <p className="text-gray-500 text-sm mb-6">
                {isMainAdmin ? t.partner_mgmt_admin : t.partner_mgmt_partner}
            </p>

            <form onSubmit={handleCreatePartner} className="bg-beige-100/50 p-6 rounded-lg border border-beige-200">
               <div className="flex justify-between items-center mb-4">
                   <h3 className="font-bold text-gray-800 flex items-center gap-2"><Plus size={16}/> {t.create_new_partner}</h3>
               </div>
               
               {partnerMessage && (
                   <div className={`text-sm p-3 rounded mb-4 ${partnerMessage.includes('Error') ? 'bg-red-50 text-red-600' : 'bg-green-50 text-green-600'}`}>
                       {partnerMessage}
                   </div>
               )}

               <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
                  <div>
                      <label className="block text-xs font-bold text-gray-600 mb-1">{t.partner_name}</label>
                      <input 
                          type="text" 
                          required
                          value={newPartnerName}
                          onChange={(e) => setNewPartnerName(e.target.value)}
                          className="w-full p-2 rounded border border-beige-300 bg-white focus:border-brand-orange outline-none font-bold text-gray-800"
                      />
                  </div>
                  <div>
                      <label className="block text-xs font-bold text-gray-600 mb-1">{t.partner_email}</label>
                      <input 
                          type="email" 
                          required
                          value={newPartnerEmail}
                          onChange={(e) => setNewPartnerEmail(e.target.value)}
                          className="w-full p-2 rounded border border-beige-300 bg-white focus:border-brand-orange outline-none font-bold text-gray-800"
                      />
                  </div>
                   <div className="md:col-span-2">
                      <label className="block text-xs font-bold text-gray-600 mb-1">{t.password}</label>
                      <input 
                          type="password" 
                          required
                          minLength={6}
                          value={newPartnerPassword}
                          onChange={(e) => setNewPartnerPassword(e.target.value)}
                          className="w-full p-2 rounded border border-beige-300 bg-white focus:border-brand-orange outline-none font-bold text-gray-800"
                      />
                  </div>
               </div>

               <div className="md:col-span-2 border-t border-beige-300 pt-4 mt-4">
                  <div className="flex justify-between items-center mb-3">
                      <label className="block text-xs font-bold text-gray-800 uppercase tracking-wide">{t.access_permissions}</label>
                  </div>
                  
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                      {[
                        { id: 'pipeline', label: t.sales_pipeline },
                        { id: 'projects', label: t.projects },
                        { id: 'stock', label: t.inventory },
                        { id: 'billing', label: t.billing },
                        { id: 'calendar', label: t.calendar }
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
                  </div>
               </div>
               
               <div className="mt-6 pt-4 border-t border-beige-300">
                   <button 
                      type="submit" 
                      disabled={creatingPartner}
                      className="bg-gray-900 hover:bg-gray-800 text-white px-6 py-2.5 rounded-lg text-sm font-bold transition-colors flex items-center gap-2 shadow-sm"
                   >
                      {creatingPartner ? <Loader2 className="animate-spin" size={16}/> : t.create_partner_acc}
                   </button>
               </div>
            </form>
            
            {/* USER LIST TABLE WITH SCROLL */}
            <div className="mt-8 border-t border-beige-300 pt-6">
                <h3 className="text-lg font-bold text-gray-800 mb-4">
                    {isMainAdmin ? t.all_partners_users : t.my_team_members}
                </h3>
                <div className="bg-white rounded-lg border border-gray-200 shadow-sm overflow-hidden">
                    <div className="overflow-x-auto custom-scrollbar">
                        <table className="w-full text-left text-sm min-w-[800px]">
                            <thead className="bg-gray-50 text-gray-600 border-b border-gray-200">
                                <tr>
                                    <th className="p-3 font-bold w-1/5">{t.full_name}</th>
                                    <th className="p-3 font-bold w-1/5">{t.email}</th>
                                    <th className="p-3 font-bold w-1/12 text-center">{t.role}</th>
                                    <th className="p-3 font-bold w-1/6 text-center">{t.password}</th>
                                    <th className="p-3 font-bold w-1/4">{t.active_permissions}</th>
                                    <th className="p-3 font-bold text-center">{t.actions}</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-gray-100">
                                {allUsers.map((u) => (
                                    <tr key={u.id} className="hover:bg-gray-50 transition-colors">
                                        <td className="p-3 font-bold text-gray-800">
                                            {u.full_name || 'N/A'}
                                        </td>
                                        <td className="p-3 text-gray-600 font-medium">{u.email}</td>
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
                                            <div className="flex items-center justify-center gap-2">
                                                <button 
                                                    onClick={() => openEditModal(u)}
                                                    className="text-gray-400 hover:text-brand-orange transition-colors"
                                                    title={t.edit}
                                                >
                                                    <Edit2 size={16}/>
                                                </button>
                                                <button 
                                                    onClick={() => openDeleteConfirm(u.id, u.full_name)}
                                                    disabled={!!u.permissions?.admin || deletingUserId === u.id}
                                                    className="text-red-400 hover:text-red-600 disabled:opacity-30 transition-colors"
                                                    title={t.delete}
                                                >
                                                    <Trash2 size={16}/>
                                                </button>
                                            </div>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </div>
            </div>
          </div>
        )}
      </div>

      {/* Edit Partner Modal */}
      {isEditModalOpen && editingPartner && (
          <div className="fixed inset-0 z-[110] flex items-center justify-center bg-black/50 backdrop-blur-sm p-4">
              <div className="bg-[#fcfbf9] rounded-2xl shadow-2xl w-full max-w-lg overflow-hidden animate-in zoom-in-95 duration-200">
                  <div className="flex justify-between items-center px-6 py-4 border-b border-beige-300">
                      <h2 className="text-xl font-bold text-gray-800">{t.edit} Partner</h2>
                      <button onClick={() => setIsEditModalOpen(false)} className="text-gray-400 hover:text-gray-600"><X size={20}/></button>
                  </div>
                  <div className="p-6 space-y-6">
                      <div>
                          <label className="block text-xs font-bold text-gray-500 uppercase tracking-widest mb-2">{t.full_name}</label>
                          <input 
                            value={editingPartner.full_name} 
                            onChange={e => setEditingPartner({ ...editingPartner, full_name: e.target.value })}
                            className="w-full p-3 rounded-xl border border-beige-400 bg-white font-bold text-gray-800 outline-none focus:border-brand-orange" 
                          />
                      </div>
                      
                      <div>
                        <label className="block text-xs font-bold text-gray-500 uppercase tracking-widest mb-3">{t.access_permissions}</label>
                        <div className="grid grid-cols-2 gap-3">
                            {[
                                { id: 'pipeline', label: t.sales_pipeline },
                                { id: 'projects', label: t.projects },
                                { id: 'stock', label: t.inventory },
                                { id: 'billing', label: t.billing },
                                { id: 'calendar', label: t.calendar }
                            ].map((item: any) => (
                                <button 
                                    key={item.id}
                                    type="button"
                                    onClick={() => togglePermission(item.id, true)}
                                    className={`p-3 rounded-xl border text-left transition-all flex items-center gap-3
                                        ${editingPartner.permissions?.[item.id as keyof UserPermissions] ? 'bg-white border-brand-orange shadow-sm' : 'bg-gray-50 border-gray-200 opacity-70'}
                                    `}
                                >
                                    <div className={`w-4 h-4 rounded flex items-center justify-center border ${editingPartner.permissions?.[item.id as keyof UserPermissions] ? 'bg-brand-orange border-brand-orange text-white' : 'bg-white border-gray-300'}`}>
                                        {editingPartner.permissions?.[item.id as keyof UserPermissions] && <Check size={10}/>}
                                    </div>
                                    <span className="text-xs font-bold text-gray-800">{item.label}</span>
                                </button>
                            ))}
                        </div>
                      </div>
                  </div>
                  <div className="p-4 bg-gray-50 flex gap-3 border-t border-beige-200">
                      <button onClick={() => setIsEditModalOpen(false)} className="flex-1 px-4 py-2.5 rounded-xl font-bold text-gray-700 bg-white border border-gray-200 hover:bg-gray-100">{t.cancel}</button>
                      <button onClick={handleUpdatePartner} className="flex-1 px-4 py-2.5 rounded-xl font-bold bg-brand-orange text-white hover:bg-orange-700 shadow-md">{t.save}</button>
                  </div>
              </div>
          </div>
      )}

      <ConfirmModal 
        isOpen={confirmModal.isOpen}
        title={confirmModal.title}
        message={confirmModal.message}
        onConfirm={confirmModal.onConfirm}
        onClose={() => setConfirmModal(prev => ({ ...prev, isOpen: false }))}
        confirmText={t.delete}
        cancelText={t.cancel}
        variant="danger"
      />
    </div>
  );
};
