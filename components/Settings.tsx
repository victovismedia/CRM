
import React, { useState, useEffect } from 'react';
import { ArrowLeft, Save, CheckCircle2, AlertCircle, Loader2, Database, Layout, Users, Plus, Trash2, X, ChevronRight, Check, Hammer, List, Settings as SettingsIcon, Copy, Link } from 'lucide-react';
import { supabase } from '../services/supabaseClient';
import { PipelineStageConfig, ProjectPipeline, TeamMember, UserProfile, ProjectCatalogItem } from '../types';
import { translations, Language } from '../translations';
import { ConfirmModal } from './ConfirmModal';
import { SUPABASE_URL } from '../constants';

interface SettingsProps {
  onBack: () => void;
  userProfile: UserProfile | null;
}

// Default Constants
const DEFAULT_SALES_STAGES: PipelineStageConfig[] = [
  {id: 'New', label: 'New', color: 'bg-brand-blue'},
  {id: 'Connected', label: 'Connected', color: 'bg-brand-yellow'},
  {id: 'Qualified', label: 'Qualified', color: 'bg-brand-purple'},
  {id: 'Quoted', label: 'Quoted', color: 'bg-brand-cyan'},
  {id: 'Converted', label: 'Converted', color: 'bg-brand-green'},
  {id: 'Lost', label: 'Lost', color: 'bg-gray-500'}, 
  {id: 'Disqualified', label: 'Disqualified', color: 'bg-brand-red'}
];

const DEFAULT_CATALOG_STAGES: PipelineStageConfig[] = [
    {id: 'S0 New', label: 'S0 New', color: 'bg-brand-blue'},
    {id: 'S1 Appro', label: 'S1 Appro', color: 'bg-brand-yellow'},
    {id: 'S2 Prod', label: 'S2 Prod', color: 'bg-brand-blue'},
    {id: 'S3 Install', label: 'S3 Install', color: 'bg-brand-purple'},
    {id: 'S4 Closed', label: 'S4 Closed', color: 'bg-brand-green'}
];

const AVAILABLE_COLORS = [
    { name: 'Blue', value: 'bg-blue-600' },
    { name: 'Green', value: 'bg-green-600' },
    { name: 'Yellow', value: 'bg-yellow-500' },
    { name: 'Red', value: 'bg-red-600' },
    { name: 'Purple', value: 'bg-purple-600' },
    { name: 'Orange', value: 'bg-orange-500' },
    { name: 'Gray', value: 'bg-gray-500' },
    { name: 'Cyan', value: 'bg-cyan-600' },
    { name: 'Black', value: 'bg-gray-800' }
];

export const Settings: React.FC<SettingsProps> = ({ onBack, userProfile }) => {
  const isAdmin = userProfile?.permissions?.admin === true;

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<{ type: 'success' | 'error', text: string } | null>(null);
  
  // Multi-language UI State
  const [currentLang, setCurrentLang] = useState<Language>(() => (localStorage.getItem('crm_language') as Language) || 'fr');
  const t = translations[currentLang];

  // Tabs
  const [activeTab, setActiveTab] = useState<'general' | 'pipeline' | 'catalog' | 'team'>(isAdmin ? 'general' : 'pipeline');

  // Form State
  const [globalSettingsId, setGlobalSettingsId] = useState<string | null>(null);
  const [crmTitle, setCrmTitle] = useState('Victovis CRM');
  const [crmSubtitle, setCrmSubtitle] = useState('Cabinetry & Renovation');
  const [selectedLang, setSelectedLang] = useState<Language>(currentLang);
  
  const [salesPipelines, setSalesPipelines] = useState<ProjectPipeline[]>([]);
  const [activePipelineId, setActivePipelineId] = useState<string | null>(null);

  const [projectCatalog, setProjectCatalog] = useState<ProjectCatalogItem[]>([]);
  const [activeCatalogItemId, setActiveCatalogItemId] = useState<string | null>(null);

  const [teams, setTeams] = useState<TeamMember[]>([]);
  const [availableUsers, setAvailableUsers] = useState<UserProfile[]>([]);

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

  // Webhook URL
  const webhookUrl = `${SUPABASE_URL}/functions/v1/fb-webhook`;

  // Editing States
  const [isAddingTeam, setIsAddingTeam] = useState(false);
  const [newTeamName, setNewTeamName] = useState('');

  const [isAddingCatalogItem, setIsAddingCatalogItem] = useState(false);
  const [newCatalogName, setNewCatalogName] = useState('');

  const [isAddingPipeline, setIsAddingPipeline] = useState(false);
  const [newPipelineName, setNewPipelineName] = useState('');

  useEffect(() => {
    fetchData();
  }, []);
  
  const fetchData = async () => {
    setLoading(true);
    const { data: { user } } = await supabase.auth.getUser();

    try {
        const { data: profiles } = await supabase.from('profiles').select('*');
        if (profiles) setAvailableUsers(profiles);
    } catch (e) { console.error(e); }

    try {
         const { data: globalData } = await supabase.from('global_settings').select('*').limit(1).single();
         if (globalData) {
            setGlobalSettingsId(globalData.id);
            if (globalData.crm_title) setCrmTitle(globalData.crm_title);
            if (globalData.crm_subtitle) setCrmSubtitle(globalData.crm_subtitle);
            if (globalData.language) {
              setSelectedLang(globalData.language as Language);
              setCurrentLang(globalData.language as Language);
              localStorage.setItem('crm_language', globalData.language);
            }
         }
    } catch (e) { console.error(e); }

    if (user) {
        try {
            const { data } = await supabase
                .from('app_settings')
                .select('*')
                .eq('user_id', user.id)
                .maybeSingle();
            
            if (data) {
               if (data.language) {
                 setSelectedLang(data.language as Language);
                 setCurrentLang(data.language as Language);
                 localStorage.setItem('crm_language', data.language);
               }

               if (data.project_pipelines && Array.isArray(data.project_pipelines) && data.project_pipelines.length > 0) {
                   setSalesPipelines(data.project_pipelines);
                   setActivePipelineId(data.project_pipelines[0].id);
               } else {
                   const defaultSales: ProjectPipeline = { id: 'standard_sales', name: 'Main Sales', stages: DEFAULT_SALES_STAGES };
                   setSalesPipelines([defaultSales]);
                   setActivePipelineId(defaultSales.id);
               }

               let catalog = Array.isArray(data.project_catalog) ? data.project_catalog : [];
               if (catalog.length === 0) {
                   catalog = [{
                       id: 'default_workflow',
                       name: 'Standard Projects',
                       stages: [...DEFAULT_CATALOG_STAGES]
                   }];
               }
               setProjectCatalog(catalog);
               if (catalog.length > 0) setActiveCatalogItemId(catalog[0].id);

               if (data.team_members) setTeams(Array.isArray(data.team_members) ? data.team_members : []);
            } else {
               const defaultSales: ProjectPipeline = { id: 'standard_sales', name: 'Main Sales', stages: DEFAULT_SALES_STAGES };
               setSalesPipelines([defaultSales]);
               setActivePipelineId(defaultSales.id);

               const defaultCatalog: ProjectCatalogItem[] = [{
                   id: 'default_workflow',
                   name: 'Standard Projects',
                   stages: [...DEFAULT_CATALOG_STAGES]
               }];
               setProjectCatalog(defaultCatalog);
               setActiveCatalogItemId(defaultCatalog[0].id);
            }
        } catch (e) { console.error(e); }
    }
    setLoading(false);
  };

  const handleSave = async () => {
      setSaving(true);
      setMessage(null);
      const { data: { user } } = await supabase.auth.getUser();

      try {
          if (isAdmin) {
              const globalPayload: any = { 
                crm_title: crmTitle, 
                crm_subtitle: crmSubtitle, 
                language: selectedLang,
                updated_at: new Date().toISOString()
              };
              
              let gErr;
              if (globalSettingsId) {
                const { error } = await supabase.from('global_settings')
                  .update(globalPayload)
                  .eq('id', globalSettingsId);
                gErr = error;
              } else {
                const { error } = await supabase.from('global_settings')
                  .insert([globalPayload]);
                gErr = error;
              }
              
              if (gErr) throw gErr;
              localStorage.setItem('crm_title', crmTitle);
              localStorage.setItem('crm_subtitle', crmSubtitle);
          }

          if (user) {
               const localPayload: any = {
                  user_id: user.id,
                  project_pipelines: salesPipelines,
                  project_catalog: projectCatalog,
                  team_members: teams,
                  language: selectedLang,
                  updated_at: new Date().toISOString()
              };

              const { error: uErr } = await supabase.from('app_settings')
                .upsert(localPayload, { onConflict: 'user_id' });
              
              if (uErr) throw uErr;
              
              localStorage.setItem('crm_language', selectedLang);
              setCurrentLang(selectedLang);
          }
          
          setMessage({ 
            type: 'success', 
            text: selectedLang === 'fr' ? 'Paramètres enregistrés avec succès !' : 'Settings saved successfully!' 
          });
          
          setTimeout(() => setMessage(null), 4000);
      } catch (err: any) {
          console.error("Save error detailed:", err);
          
          let errorMsg = "An unexpected error occurred while saving.";
          if (typeof err === 'string') {
            errorMsg = err;
          } else if (err && typeof err === 'object') {
            errorMsg = err.message || err.details || err.hint || err.error_description || (err.error && err.error.message) || JSON.stringify(err);
          }
          
          const finalErrorMsg = String(errorMsg);
          
          setMessage({ 
            type: 'error', 
            text: selectedLang === 'fr' ? `Échec de l'enregistrement : ${finalErrorMsg}` : `Failed to save: ${finalErrorMsg}` 
          });
      } finally {
          setSaving(false);
      }
  };

  const handleCopyWebhook = () => {
    navigator.clipboard.writeText(webhookUrl);
    setMessage({
      type: 'success',
      text: selectedLang === 'fr' ? 'URL du Webhook copiée !' : 'Webhook URL copied!'
    });
    setTimeout(() => setMessage(null), 2000);
  };

  const openDeleteConfirm = (title: string, message: string, onConfirm: () => void) => {
    setConfirmModal({
        isOpen: true,
        title,
        message,
        onConfirm
    });
  };

  const handleAddPipeline = () => {
      if(!newPipelineName.trim()) return;
      const newItem: ProjectPipeline = {
          id: `pipe_${Date.now()}`,
          name: newPipelineName,
          stages: [...DEFAULT_SALES_STAGES]
      };
      setSalesPipelines(prev => [...(prev || []), newItem]);
      setActivePipelineId(newItem.id);
      setNewPipelineName('');
      setIsAddingPipeline(false);
  };

  const updateStageLabel = (isCatalog: boolean, itemId: string, stageId: string, val: string) => {
      if (isCatalog) {
          setProjectCatalog(prev => (prev || []).map(item => item.id === itemId ? { ...item, stages: (item.stages || []).map(s => s.id === stageId ? { ...s, label: val } : s) } : item));
      } else {
          setSalesPipelines(prev => (prev || []).map(item => item.id === itemId ? { ...item, stages: (item.stages || []).map(s => s.id === stageId ? { ...s, label: val } : s) } : item));
      }
  };

  const updateStageColor = (isCatalog: boolean, itemId: string, stageId: string, color: string) => {
      if (isCatalog) {
          setProjectCatalog(prev => (prev || []).map(item => item.id === itemId ? { ...item, stages: (item.stages || []).map(s => s.id === stageId ? { ...s, color } : s) } : item));
      } else {
          setSalesPipelines(prev => (prev || []).map(item => item.id === itemId ? { ...item, stages: (item.stages || []).map(s => s.id === stageId ? { ...s, color } : s) } : item));
      }
  };

  const handleCreateTeam = () => {
      if(!newTeamName.trim()) return;
      const newTeam: TeamMember = { id: `team_${Date.now()}`, name: newTeamName, memberIds: [] };
      setTeams(prev => [...(prev || []), newTeam]);
      setIsAddingTeam(false);
      setNewTeamName('');
  };

  const toggleMemberInTeam = (teamId: string, userId: string) => {
      setTeams(prev => (prev || []).map(t => t.id === teamId ? { ...t, memberIds: (t.memberIds || []).includes(userId) ? t.memberIds.filter(id => id !== userId) : [...(t.memberIds || []), userId] } : t));
  };

  const activeCatalogItem = (projectCatalog || []).find(item => item.id === activeCatalogItemId);
  const activeSalesPipeline = (salesPipelines || []).find(p => p.id === activePipelineId);

  return (
    <div className="max-w-6xl mx-auto p-4 lg:p-8 animate-in fade-in duration-300 pb-32">
      <div className="flex items-center gap-2 mb-8">
        <button onClick={onBack} className="flex items-center text-sm font-medium text-gray-600 hover:text-gray-900 transition-colors">
          <ArrowLeft size={16} className="mr-1" />
          {t.back_to_leads}
        </button>
      </div>

      {message && (
          <div className={`mb-6 p-4 rounded-xl flex items-center justify-between animate-in slide-in-from-top-4 border ${message.type === 'success' ? 'bg-green-50 text-green-800 border-green-200' : 'bg-red-50 text-red-800 border-red-200'}`}>
              <div className="flex items-center gap-3">
                  {message.type === 'success' ? <CheckCircle2 size={20} className="text-green-500" /> : <AlertCircle size={20} className="text-red-500" />}
                  <span className="font-bold">{message.text}</span>
              </div>
              <button onClick={() => setMessage(null)} className="text-gray-400 hover:text-gray-600">
                  <X size={16} />
              </button>
          </div>
      )}

      <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-8 gap-4">
        <div>
           <h1 className="text-3xl font-bold text-gray-800">{isAdmin ? t.system_settings : t.my_config}</h1>
           <p className="text-gray-500 mt-1">{isAdmin ? t.settings_desc_admin : t.settings_desc_user}</p>
        </div>
        <button 
            type="button" 
            onClick={handleSave} 
            disabled={saving} 
            className={`px-8 py-3 rounded-xl font-bold shadow-lg transition-all flex items-center gap-2 ${saving ? 'bg-gray-400 cursor-not-allowed' : 'bg-brand-orange text-white shadow-orange-500/20 hover:bg-orange-700'}`}
        >
            {saving ? <Loader2 className="animate-spin" size={18}/> : <Save size={18}/>}
            {saving ? (selectedLang === 'fr' ? 'Enregistrement...' : 'Saving...') : t.save_changes}
        </button>
      </div>

      <div className="flex border-b border-beige-300 mb-8 overflow-x-auto gap-2 custom-scrollbar no-scrollbar">
          {isAdmin && (
              <button onClick={() => setActiveTab('general')} className={`px-6 py-3 font-bold text-sm border-b-2 transition-colors flex items-center gap-2 whitespace-nowrap ${activeTab === 'general' ? 'border-brand-orange text-brand-orange' : 'border-transparent text-gray-400 hover:text-gray-800'}`}>
                  <Database size={16}/> {t.general}
              </button>
          )}
          <button onClick={() => setActiveTab('pipeline')} className={`px-6 py-3 font-bold text-sm border-b-2 transition-colors flex items-center gap-2 whitespace-nowrap ${activeTab === 'pipeline' ? 'border-brand-orange text-brand-orange' : 'border-transparent text-gray-400 hover:text-gray-800'}`}>
              <Layout size={16}/> {t.sales_pipeline}
          </button>
          <button onClick={() => setActiveTab('catalog')} className={`px-6 py-3 font-bold text-sm border-b-2 transition-colors flex items-center gap-2 whitespace-nowrap ${activeTab === 'catalog' ? 'border-brand-orange text-brand-orange' : 'border-transparent text-gray-400 hover:text-gray-800'}`}>
              <Hammer size={16}/> {t.project_catalog}
          </button>
          <button onClick={() => setActiveTab('team')} className={`px-6 py-3 font-bold text-sm border-b-2 transition-colors flex items-center gap-2 whitespace-nowrap ${activeTab === 'team' ? 'border-brand-orange text-brand-orange' : 'border-transparent text-gray-400 hover:text-gray-800'}`}>
              <Users size={16}/> {t.team_partners}
          </button>
      </div>

      <div className="relative">
          {loading && (
              <div className="absolute inset-0 z-10 bg-white/50 backdrop-blur-sm flex items-center justify-center rounded-xl">
                  <Loader2 size={32} className="animate-spin text-brand-orange" />
              </div>
          )}

          {activeTab === 'general' && (
              <div className="bg-[#fcfbf9] rounded-2xl border border-beige-300 p-6 md:p-8 shadow-sm space-y-8 animate-in fade-in">
                  <div>
                    <h3 className="text-xl font-bold text-gray-800 mb-6 flex items-center gap-2"><CheckCircle2 className="text-brand-orange" size={20}/> {t.global_branding}</h3>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        <div>
                          <label className="block text-xs font-bold text-gray-400 uppercase tracking-widest mb-2">{t.crm_title}</label>
                          <input value={crmTitle} onChange={e => setCrmTitle(e.target.value)} className="w-full p-4 rounded-xl border border-beige-300 bg-white text-gray-800 focus:outline-none focus:ring-4 focus:ring-brand-orange/10 font-bold transition-all" />
                        </div>
                        <div>
                          <label className="block text-xs font-bold text-gray-400 uppercase tracking-widest mb-2">{t.crm_subtitle}</label>
                          <input value={crmSubtitle} onChange={e => setCrmSubtitle(e.target.value)} className="w-full p-4 rounded-xl border border-beige-300 bg-white text-gray-800 focus:outline-none focus:ring-4 focus:ring-brand-orange/10 font-bold transition-all" />
                        </div>
                    </div>
                  </div>

                  <div className="pt-6 border-t border-beige-200">
                    <h3 className="text-xl font-bold text-gray-800 mb-6 flex items-center gap-2"><Link className="text-brand-orange" size={20}/> {t.webhook_url}</h3>
                    <div className="bg-white border border-beige-300 rounded-xl p-4 flex flex-col md:flex-row items-center gap-4 shadow-inner">
                        <div className="flex-1 font-mono text-xs text-gray-600 break-all bg-beige-50 p-3 rounded-lg border border-beige-200 w-full">
                            {webhookUrl}
                        </div>
                        <button 
                            onClick={handleCopyWebhook}
                            className="bg-gray-900 text-white px-6 py-3 rounded-xl font-bold text-sm flex items-center gap-2 hover:bg-gray-800 transition-all shadow-md w-full md:w-auto shrink-0"
                        >
                            <Copy size={16}/> {t.copy_webhook}
                        </button>
                    </div>
                    <p className="text-xs text-gray-400 mt-3 font-medium">Use this URL in your Facebook App's Webhooks configuration to automatically import Lead Ads. Verification Token: <code className="bg-gray-100 px-1 rounded text-brand-orange">mtm-crm-lead-verify-token-2025</code></p>
                  </div>

                  <div className="pt-6 border-t border-beige-200">
                    <h3 className="text-xl font-bold text-gray-800 mb-6 flex items-center gap-2"><SettingsIcon className="text-brand-blue" size={20}/> Regional Settings</h3>
                    <div className="max-w-xs">
                        <label className="block text-xs font-bold text-gray-400 uppercase tracking-widest mb-2">{t.system_language}</label>
                        <select 
                          value={selectedLang} 
                          onChange={e => setSelectedLang(e.target.value as Language)}
                          className="w-full p-4 rounded-xl border border-beige-300 bg-white text-gray-800 focus:outline-none focus:ring-4 focus:ring-brand-orange/10 font-bold transition-all appearance-none"
                        >
                          <option value="en">English</option>
                          <option value="fr">Français</option>
                        </select>
                    </div>
                  </div>
              </div>
          )}

          {activeTab === 'pipeline' && (
              <div className="grid grid-cols-1 lg:grid-cols-4 gap-6 animate-in fade-in">
                  <div className="lg:col-span-1 space-y-4">
                      <div className="bg-[#fcfbf9] rounded-2xl border border-beige-300 p-4 shadow-sm h-full">
                          <div className="flex justify-between items-center mb-4 px-2"><h3 className="font-bold text-gray-800 text-sm uppercase tracking-widest">{t.my_pipelines}</h3><button onClick={() => setIsAddingPipeline(true)} className="text-brand-orange hover:bg-orange-50 p-1.5 rounded-lg transition-colors"><Plus size={20}/></button></div>
                          {isAddingPipeline && (
                              <div className="mb-4 bg-white p-3 rounded-xl border border-brand-orange/20 space-y-3 shadow-sm"><input autoFocus value={newPipelineName} onChange={e => setNewPipelineName(e.target.value)} placeholder="Pipeline Name..." className="w-full text-sm border-beige-300 border p-2.5 rounded-lg bg-gray-50 text-gray-800 font-bold focus:ring-2 focus:ring-brand-orange/20" /><div className="flex gap-2"><button onClick={handleAddPipeline} className="flex-1 bg-brand-orange text-white py-2 rounded-lg text-xs font-bold">{t.save}</button><button onClick={() => setIsAddingPipeline(false)} className="flex-1 bg-gray-100 text-gray-600 py-2 rounded-lg text-xs font-bold">{t.cancel}</button></div></div>
                          )}
                          <div className="space-y-1.5 max-h-[400px] overflow-y-auto custom-scrollbar pr-1">
                              {(salesPipelines || []).map(item => (
                                  <button key={item.id} onClick={() => setActivePipelineId(item.id)} className={`w-full text-left px-4 py-3 rounded-xl text-sm font-bold flex justify-between items-center transition-all group ${activePipelineId === item.id ? 'bg-brand-orange text-white shadow-lg shadow-orange-500/20' : 'hover:bg-beige-100 text-gray-600'}`}><span className="truncate">{item.name}</span>{activePipelineId === item.id ? <Check size={14}/> : <ChevronRight size={14} className="opacity-0 group-hover:opacity-100" />}</button>
                              ))}
                          </div>
                      </div>
                  </div>
                  <div className="lg:col-span-3">
                      {activeSalesPipeline ? (
                          <div className="bg-[#fcfbf9] rounded-2xl border border-beige-300 p-6 md:p-8 shadow-sm">
                              <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center mb-8 pb-4 border-b border-beige-200 gap-4"><div><label className="text-[10px] text-gray-400 font-bold uppercase tracking-widest leading-none mb-1">{t.editing_pipeline}</label><h2 className="text-2xl font-bold text-gray-800">{activeSalesPipeline.name}</h2></div><button onClick={() => openDeleteConfirm(t.delete + ' ' + activeSalesPipeline.name, selectedLang === 'fr' ? 'Êtes-vous sûr de vouloir supprimer ce pipeline ?' : 'Are you sure you want to delete this pipeline?', () => { setSalesPipelines(prev => (prev || []).filter(p => p.id !== activeSalesPipeline.id)); setActivePipelineId(null); })} className="bg-red-50 text-red-500 hover:bg-red-600 hover:text-white px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-2 transition-all"><Trash2 size={16}/> {t.delete}</button></div>
                              <div className="space-y-6">
                                  <div className="flex justify-between items-center"><h3 className="font-bold text-gray-700 flex items-center gap-2"><List size={18} className="text-brand-orange"/> Stages Flow</h3><button onClick={() => setSalesPipelines(prev => (prev || []).map(p => p.id === activeSalesPipeline.id ? { ...p, stages: [...(p.stages || []), { id: `S-${Date.now()}`, label: 'New Stage', color: 'bg-gray-500' }] } : p))} className="bg-gray-900 text-white px-5 py-2.5 rounded-xl text-xs font-bold flex items-center gap-2"><Plus size={14}/>{t.add_stage}</button></div>
                                  <div className="space-y-3">{(activeSalesPipeline.stages || []).map((stage, idx) => (
                                      <div key={stage.id} className="flex flex-col sm:flex-row items-start sm:items-center gap-4 bg-white p-4 rounded-2xl border border-beige-200 shadow-sm group hover:border-brand-orange/30 transition-all"><div className={`w-10 h-10 rounded-xl ${stage.color} shrink-0 flex items-center justify-center font-bold text-white text-xs shadow-inner`}>{idx + 1}</div><div className="flex-1 w-full"><label className="text-[9px] font-bold text-gray-400 uppercase tracking-widest block mb-0.5">Stage Name</label><input value={stage.label} onChange={(e) => updateStageLabel(false, activeSalesPipeline.id, stage.id, e.target.value)} className="w-full bg-transparent border-none text-sm font-bold text-gray-800 focus:outline-none" /></div><div className="flex flex-wrap gap-1.5 p-1 bg-beige-50 rounded-lg">{AVAILABLE_COLORS.map(c => (<button key={c.name} onClick={() => updateStageColor(false, activeSalesPipeline.id, stage.id, c.value)} className={`w-5 h-5 rounded-md border-2 transition-all ${c.value} ${stage.color === c.value ? 'border-gray-800 scale-110' : 'border-transparent opacity-40 hover:opacity-100'}`}></button>))}</div><button onClick={() => openDeleteConfirm(t.delete + ' ' + stage.label, selectedLang === 'fr' ? 'Supprimer cette étape ?' : 'Delete this stage?', () => setSalesPipelines(prev => (prev || []).map(p => p.id === activeSalesPipeline.id ? { ...p, stages: (p.stages || []).filter(s => s.id !== stage.id) } : p)))} className="text-gray-300 hover:text-red-500 p-2 transition-colors ml-auto sm:ml-0"><Trash2 size={16}/></button></div>
                                  ))}</div>
                              </div>
                          </div>
                      ) : <div className="h-64 flex flex-col items-center justify-center p-12 text-center text-gray-400 font-bold italic border-2 border-dashed border-beige-300 rounded-2xl bg-beige-50/50">Select a pipeline from the list to customize stages.</div>}
                  </div>
              </div>
          )}

          {activeTab === 'catalog' && (
              <div className="grid grid-cols-1 lg:grid-cols-4 gap-6 animate-in fade-in">
                  <div className="lg:col-span-1 space-y-4">
                      <div className="bg-[#fcfbf9] rounded-2xl border border-beige-300 p-4 shadow-sm h-full">
                          <div className="flex justify-between items-center mb-4 px-2"><h3 className="font-bold text-gray-800 text-sm uppercase tracking-widest">{t.my_projects}</h3><button onClick={() => setIsAddingCatalogItem(true)} className="text-brand-orange hover:bg-orange-50 p-1.5 rounded-lg transition-colors"><Plus size={20}/></button></div>
                          {isAddingCatalogItem && (
                              <div className="mb-4 bg-white p-3 rounded-xl border border-brand-orange/20 space-y-3 shadow-sm"><input autoFocus value={newCatalogName} onChange={e => setNewCatalogName(e.target.value)} placeholder="Project Name..." className="w-full text-sm border-beige-300 border p-2.5 rounded-lg bg-gray-50 text-gray-800 font-bold focus:ring-2 focus:ring-brand-orange/20" /><div className="flex gap-2"><button onClick={() => { if(!newCatalogName.trim()) return; setProjectCatalog(prev => [...(prev || []), { id: `cat_${Date.now()}`, name: newCatalogName, stages: DEFAULT_CATALOG_STAGES.map(s => ({ ...s, id: `${s.id}-${Date.now()}` })) }]); setIsAddingCatalogItem(false); setNewCatalogName(''); }} className="flex-1 bg-brand-orange text-white py-2 rounded-lg text-xs font-bold">{t.save}</button><button onClick={() => setIsAddingCatalogItem(false)} className="flex-1 bg-gray-100 text-gray-600 py-2 rounded-lg text-xs font-bold">{t.cancel}</button></div></div>
                          )}
                          <div className="space-y-1.5 max-h-[400px] overflow-y-auto custom-scrollbar pr-1">
                              {(projectCatalog || []).map(item => (<button key={item.id} onClick={() => setActiveCatalogItemId(item.id)} className={`w-full text-left px-4 py-3 rounded-xl text-sm font-bold flex justify-between items-center transition-all group ${activeCatalogItemId === item.id ? 'bg-brand-orange text-white shadow-lg shadow-orange-500/20' : 'hover:bg-beige-100 text-gray-600'}`}><span className="truncate">{item.name}</span>{activeCatalogItemId === item.id ? <Check size={14}/> : <ChevronRight size={14} className="opacity-0 group-hover:opacity-100" />}</button>))}
                          </div>
                      </div>
                  </div>
                  <div className="lg:col-span-3">
                      {activeCatalogItem ? (
                          <div className="bg-[#fcfbf9] rounded-2xl border border-beige-300 p-6 md:p-8 shadow-sm">
                              <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center mb-8 pb-4 border-b border-beige-200 gap-4"><div><label className="text-[10px] text-gray-400 font-bold uppercase tracking-widest leading-none mb-1">{t.editing_project_workflow}</label><h2 className="text-2xl font-bold text-gray-800">{activeCatalogItem.name}</h2></div><button onClick={() => openDeleteConfirm(t.delete + ' ' + activeCatalogItem.name, selectedLang === 'fr' ? 'Supprimer ce type de projet ?' : 'Delete this project type?', () => { setProjectCatalog(prev => (prev || []).filter(i => i.id !== activeCatalogItem.id)); setActiveCatalogItemId(null); })} className="bg-red-50 text-red-500 hover:bg-red-600 hover:text-white px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-2 transition-all"><Trash2 size={16}/> {t.delete}</button></div>
                              <div className="space-y-6">
                                  <div className="flex justify-between items-center"><h3 className="font-bold text-gray-700 flex items-center gap-2"><Hammer size={18} className="text-brand-orange"/> Workflow Stages</h3><button onClick={() => setProjectCatalog(prev => (prev || []).map(p => p.id === activeCatalogItem.id ? { ...p, stages: [...(p.stages || []), { id: `S-${Date.now()}`, label: 'New Stage', color: 'bg-gray-500' }] } : p))} className="bg-gray-900 text-white px-5 py-2.5 rounded-xl text-xs font-bold flex items-center gap-2"><Plus size={14}/>{t.add_stage}</button></div>
                                  <div className="space-y-3">{(activeCatalogItem.stages || []).map((stage, idx) => (
                                      <div key={stage.id} className="flex flex-col sm:flex-row items-start sm:items-center gap-4 bg-white p-4 rounded-2xl border border-beige-200 shadow-sm group hover:border-brand-orange/30 transition-all"><div className={`w-10 h-10 rounded-xl ${stage.color} shrink-0 flex items-center justify-center font-bold text-white text-xs shadow-inner`}>{idx}</div><div className="flex-1 w-full"><label className="text-[9px] font-bold text-gray-400 uppercase tracking-widest block mb-0.5">Workflow Step</label><input value={stage.label} onChange={(e) => updateStageLabel(true, activeCatalogItem.id, stage.id, e.target.value)} className="w-full bg-transparent border-none text-sm font-bold text-gray-800 focus:outline-none" /></div><div className="flex flex-wrap gap-1.5 p-1 bg-beige-50 rounded-lg">{AVAILABLE_COLORS.map(c => (<button key={c.name} onClick={() => updateStageColor(true, activeCatalogItem.id, stage.id, c.value)} className={`w-5 h-5 rounded-md border-2 transition-all ${c.value} ${stage.color === c.value ? 'border-gray-800 scale-110' : 'border-transparent opacity-40 hover:opacity-100'}`}></button>))}</div><button onClick={() => openDeleteConfirm(t.delete + ' ' + stage.label, selectedLang === 'fr' ? 'Supprimer cette étape ?' : 'Delete this step?', () => setProjectCatalog(prev => (prev || []).map(p => p.id === activeCatalogItem.id ? { ...p, stages: (p.stages || []).filter(s => s.id !== stage.id) } : p)))} className="text-gray-300 hover:text-red-500 p-2 transition-colors ml-auto sm:ml-0"><Trash2 size={16}/></button></div>
                                  ))}</div>
                              </div>
                          </div>
                      ) : <div className="h-64 flex flex-col items-center justify-center p-12 text-center text-gray-400 font-bold italic border-2 border-dashed border-beige-300 rounded-2xl bg-beige-50/50">Select a project type to manage its operational workflow.</div>}
                  </div>
              </div>
          )}

          {activeTab === 'team' && (
              <div className="bg-[#fcfbf9] rounded-2xl border border-beige-300 p-6 md:p-8 shadow-sm space-y-8 animate-in fade-in">
                  <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4"><h3 className="text-xl font-bold text-gray-800 flex items-center gap-2"><Users className="text-brand-orange" size={20}/> {t.team_partners}</h3><button onClick={() => setIsAddingTeam(true)} className="w-full sm:w-auto bg-gray-900 text-white px-6 py-2.5 rounded-xl text-sm font-bold flex items-center justify-center gap-2 shadow-lg"><Plus size={18}/> {t.new_team}</button></div>
                  {isAddingTeam && (<div className="bg-white p-6 rounded-2xl border border-brand-orange/30 space-y-4 shadow-xl animate-in zoom-in-95"><div className="flex justify-between items-center"><label className="text-xs font-bold text-gray-400 uppercase tracking-widest">{t.create_team}</label><button onClick={() => setIsAddingTeam(false)}><X size={18} className="text-gray-400"/></button></div><input autoFocus value={newTeamName} onChange={e => setNewTeamName(e.target.value)} placeholder={t.team_name_placeholder} className="w-full p-4 rounded-xl border border-beige-300 bg-gray-50 text-gray-800 font-bold focus:ring-4 focus:ring-brand-orange/10 outline-none" /><div className="flex gap-2 pt-2"><button onClick={handleCreateTeam} className="flex-1 bg-brand-orange text-white py-3 rounded-xl font-bold shadow-md hover:bg-orange-700">{t.save}</button><button onClick={() => setIsAddingTeam(false)} className="flex-1 bg-gray-100 text-gray-600 py-3 rounded-xl font-bold">{t.cancel}</button></div></div>)}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">{(teams || []).map(team => (
                      <div key={team.id} className="bg-white rounded-2xl border border-beige-200 p-6 shadow-sm group hover:border-brand-orange/20 transition-all"><div className="flex justify-between items-center mb-6"><div className="bg-brand-orange/10 p-2 rounded-lg text-brand-orange"><Users size={18}/></div><h4 className="flex-1 mx-3 text-lg font-bold text-gray-800 truncate">{team.name}</h4><button onClick={() => openDeleteConfirm(t.delete + ' ' + team.name, selectedLang === 'fr' ? 'Supprimer cette équipe ?' : 'Delete this team?', () => setTeams((teams || []).filter(t => t.id !== team.id)))} className="text-gray-300 hover:text-red-500 transition-colors p-2"><Trash2 size={18}/></button></div><div className="space-y-1 max-h-48 overflow-y-auto pr-2 custom-scrollbar">{(availableUsers || []).map(user => (<button key={user.id} onClick={() => toggleMemberInTeam(team.id, user.id)} className={`w-full flex items-center justify-between p-3 rounded-xl text-sm font-bold transition-all ${(team.memberIds || []).includes(user.id) ? 'bg-orange-50 text-brand-orange border border-brand-orange/10' : 'hover:bg-gray-50 text-gray-500'}`}><span className="truncate">{user.full_name || user.email}</span>{(team.memberIds || []).includes(user.id) && <div className="bg-brand-orange text-white p-0.5 rounded-full shrink-0"><Check size={10}/></div>}</button>))}</div></div>
                  ))}</div>
              </div>
          )}
      </div>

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
