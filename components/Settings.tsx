
import React, { useState, useEffect } from 'react';
import { ArrowLeft, Save, CheckCircle2, AlertCircle, Loader2, Database, Layout, Users, Plus, Trash2, X, ChevronRight, Check } from 'lucide-react';
import { supabase } from '../services/supabaseClient';
import { PipelineStageConfig, ProjectPipeline, TeamMember, UserProfile } from '../types';

interface SettingsProps {
  onBack: () => void;
  userProfile: UserProfile | null;
}

// Default Constants
const DEFAULT_SALES_PIPELINE: PipelineStageConfig[] = [
  {id: 'New', label: 'New', color: 'bg-brand-blue'},
  {id: 'Connected', label: 'Connected', color: 'bg-brand-yellow'},
  {id: 'Qualified', label: 'Qualified', color: 'bg-brand-purple'},
  {id: 'Quoted', label: 'Quoted', color: 'bg-brand-cyan'},
  {id: 'Converted', label: 'Converted', color: 'bg-brand-green'},
  {id: 'Lost', label: 'Lost', color: 'bg-gray-500'}, 
  {id: 'Disqualified', label: 'Disqualified', color: 'bg-brand-red'}
];

const DEFAULT_PROJECT_PIPELINES: ProjectPipeline[] = [
    {
        id: 'default',
        name: 'Standard Projects',
        stages: [
          {id: 'S0-New', label: 'S0 New', color: 'bg-gray-500'},
          {id: 'S1-Procurement', label: 'S1 Appro', color: 'bg-yellow-600'},
          {id: 'S2-Production', label: 'S2 Prod', color: 'bg-blue-600'},
          {id: 'S3-Installation', label: 'S3 Install', color: 'bg-purple-600'},
          {id: 'S4-Closed', label: 'S4 Closed', color: 'bg-green-600'}
        ]
    }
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
  
  // Initialize tab based on permission (Strict Enforcement)
  const [activeTab, setActiveTab] = useState<'general' | 'pipeline' | 'team'>(isAdmin ? 'general' : 'pipeline');

  // Form State
  const [settingsId, setSettingsId] = useState<string | null>(null); // For local settings
  const [globalSettingsId, setGlobalSettingsId] = useState<string | null>(null); // For branding

  const [crmTitle, setCrmTitle] = useState('CRM DecoPro');
  const [crmSubtitle, setCrmSubtitle] = useState('Cabinetry & Renovation');
  
  const [salesPipeline, setSalesPipeline] = useState<PipelineStageConfig[]>(DEFAULT_SALES_PIPELINE);
  const [projectPipelines, setProjectPipelines] = useState<ProjectPipeline[]>(DEFAULT_PROJECT_PIPELINES);
  const [activePipelineId, setActivePipelineId] = useState<string>('');

  const [teams, setTeams] = useState<TeamMember[]>([]);
  const [availableUsers, setAvailableUsers] = useState<UserProfile[]>([]);

  // Editing States
  const [isAddingTeam, setIsAddingTeam] = useState(false);
  const [editingTeam, setEditingTeam] = useState<TeamMember | null>(null);
  const [newTeamName, setNewTeamName] = useState('');

  const [isAddingPipeline, setIsAddingPipeline] = useState(false);
  const [newPipelineName, setNewPipelineName] = useState('');

  useEffect(() => {
    // Check localStorage first for immediate display
    const cachedTitle = localStorage.getItem('crm_title');
    const cachedSubtitle = localStorage.getItem('crm_subtitle');
    if (cachedTitle) setCrmTitle(cachedTitle);
    if (cachedSubtitle) setCrmSubtitle(cachedSubtitle);

    fetchData();
  }, []);
  
  const fetchData = async () => {
    setLoading(true);
    const { data: { user } } = await supabase.auth.getUser();

    // 1. Fetch Users (Profiles) - needed for team assignment
    try {
        const { data: profiles, error: profileError } = await supabase.from('profiles').select('*');
        if (profileError) console.error('Error fetching profiles:', profileError);
        if (profiles) setAvailableUsers(profiles);
    } catch (e) {
        console.error('Profile fetch exception:', e);
    }

    // 2. Fetch GLOBAL Branding (Only necessary to display if Admin)
    try {
         const { data: globalData } = await supabase.from('global_settings').select('*').limit(1).single();
         if (globalData) {
            setGlobalSettingsId(globalData.id);
            if (globalData.crm_title) setCrmTitle(globalData.crm_title);
            if (globalData.crm_subtitle) setCrmSubtitle(globalData.crm_subtitle);
         }
    } catch (e) { console.error("Global settings error", e); }

    // 3. Fetch LOCAL User Settings (Everyone has this)
    if (user) {
        try {
            const { data, error } = await supabase
                .from('app_settings')
                .select('*')
                .eq('user_id', user.id)
                .maybeSingle();
            
            if (data) {
               setSettingsId(data.id);
               if (data.pipeline_config) setSalesPipeline(data.pipeline_config);
               
               if (data.project_pipelines && Array.isArray(data.project_pipelines) && data.project_pipelines.length > 0) {
                   setProjectPipelines(data.project_pipelines);
                   setActivePipelineId(data.project_pipelines[0].id);
               } else {
                   setProjectPipelines(DEFAULT_PROJECT_PIPELINES);
                   setActivePipelineId(DEFAULT_PROJECT_PIPELINES[0].id);
               }

               if (data.team_members) setTeams(data.team_members);
            } else {
                setActivePipelineId(DEFAULT_PROJECT_PIPELINES[0].id);
            }
        } catch (e) {
            console.error('User Settings fetch exception:', e);
        }
    }
    setLoading(false);
  };

  const handleSave = async () => {
      setSaving(true);
      setMessage(null);
      const { data: { user } } = await supabase.auth.getUser();

      try {
          // A. Save Global Branding (Admin Only)
          if (isAdmin) {
              const globalPayload = {
                  crm_title: crmTitle,
                  crm_subtitle: crmSubtitle,
                  updated_at: new Date().toISOString()
              };
              
              if (globalSettingsId) {
                  await supabase.from('global_settings').update(globalPayload).eq('id', globalSettingsId);
              } else {
                  // Fallback create
                  await supabase.from('global_settings').insert([globalPayload]);
              }
              
              // Immediate local update
              localStorage.setItem('crm_title', crmTitle);
              localStorage.setItem('crm_subtitle', crmSubtitle);
          }

          // B. Save User Local Settings (Pipelines/Teams)
          if (user) {
               const localPayload = {
                  user_id: user.id,
                  pipeline_config: salesPipeline,
                  project_pipelines: projectPipelines,
                  team_members: teams,
                  updated_at: new Date().toISOString()
              };
              
              const upsertPayload = settingsId ? { ...localPayload, id: settingsId } : localPayload;
              const { data, error } = await supabase.from('app_settings').upsert(upsertPayload).select().single();
              
              if (error) throw error;
              if (data) setSettingsId(data.id);
          }

          setMessage({ type: 'success', text: 'Settings saved successfully!' });
      } catch (err: any) {
          console.error('Save error:', err);
          setMessage({ type: 'error', text: 'Failed to save: ' + err.message });
      } finally {
          setSaving(false);
      }
  };

  // --- Pipeline Handlers ---
  const handleAddPipeline = () => {
      if (!newPipelineName.trim()) return;
      const newPipeline: ProjectPipeline = {
          id: `pipe_${Date.now()}`,
          name: newPipelineName,
          stages: [
             {id: `S0-${Date.now()}`, label: 'New', color: 'bg-gray-500'},
             {id: `S1-${Date.now()}`, label: 'In Progress', color: 'bg-blue-600'},
             {id: `S2-${Date.now()}`, label: 'Done', color: 'bg-green-600'}
          ]
      };
      setProjectPipelines(prev => [...prev, newPipeline]);
      setActivePipelineId(newPipeline.id);
      setNewPipelineName('');
      setIsAddingPipeline(false);
  };

  const handleDeletePipeline = (pid: string) => {
      if (projectPipelines.length <= 1) return alert("You must have at least one project pipeline.");
      if (confirm("Delete this pipeline?")) {
          setProjectPipelines(prev => {
              const filtered = prev.filter(p => p.id !== pid);
              // If we deleted the active one, switch to the first available
              if (activePipelineId === pid && filtered.length > 0) {
                  setActivePipelineId(filtered[0].id);
              }
              return filtered;
          });
      }
  };

  const activePipeline = projectPipelines.find(p => p.id === activePipelineId);

  const updateStageLabel = (pid: string, stageId: string, val: string) => {
      setProjectPipelines(prev => prev.map(p => {
          if (p.id !== pid) return p;
          return {
              ...p,
              stages: p.stages.map(s => s.id === stageId ? { ...s, label: val } : s)
          };
      }));
  };

  const updateStageColor = (pid: string, stageId: string, colorClass: string) => {
      setProjectPipelines(prev => prev.map(p => {
          if (p.id !== pid) return p;
          return {
              ...p,
              stages: p.stages.map(s => s.id === stageId ? { ...s, color: colorClass } : s)
          };
      }));
  };

  const addStageToPipeline = (pid: string) => {
      setProjectPipelines(prev => prev.map(p => {
          if (p.id !== pid) return p;
          // Create unique ID
          const newId = `Stage-${Date.now()}-${Math.floor(Math.random() * 1000)}`;
          return {
              ...p,
              stages: [...p.stages, { id: newId, label: 'New Stage', color: 'bg-gray-500' }]
          };
      }));
  };
  
  const removeStageFromPipeline = (pid: string, stageId: string) => {
      if(confirm("Are you sure you want to remove this stage?")) {
          setProjectPipelines(prevPipelines => {
              return prevPipelines.map(p => {
                  if (p.id !== pid) return p;
                  return {
                      ...p,
                      stages: p.stages.filter(s => s.id !== stageId)
                  };
              });
          });
      }
  };

  // --- Team Handlers ---
  const handleCreateTeam = () => {
      if(!newTeamName.trim()) return;
      const newTeam: TeamMember = {
          id: `team_${Date.now()}`,
          name: newTeamName,
          memberIds: []
      };
      setTeams(prev => [...prev, newTeam]);
      setEditingTeam(newTeam);
      setNewTeamName('');
      setIsAddingTeam(false);
  };

  const toggleMemberInTeam = (teamId: string, userId: string) => {
      setTeams(prevTeams => {
          const updatedTeams = prevTeams.map(t => {
              if (t.id !== teamId) return t;
              const hasUser = t.memberIds.includes(userId);
              return {
                  ...t,
                  memberIds: hasUser ? t.memberIds.filter(id => id !== userId) : [...t.memberIds, userId]
              };
          });
          
          if (editingTeam && editingTeam.id === teamId) {
             const updatedCurrentTeam = updatedTeams.find(t => t.id === teamId);
             if (updatedCurrentTeam) setEditingTeam(updatedCurrentTeam);
          }
          
          return updatedTeams;
      });
  };

  const handleDeleteTeam = (tid: string) => {
      if(confirm("Delete this team?")) {
          setTeams(prevTeams => prevTeams.filter(t => t.id !== tid));
          if (editingTeam?.id === tid) setEditingTeam(null);
      }
  };

  return (
    <div className="max-w-6xl mx-auto p-4 lg:p-8 animate-in fade-in duration-300 pb-32">
      <div className="flex items-center gap-2 mb-8">
        <button onClick={onBack} className="flex items-center text-sm font-medium text-gray-600 hover:text-gray-900 transition-colors">
          <ArrowLeft size={16} className="mr-1" />
          Back to Dashboard
        </button>
      </div>

      <div className="flex justify-between items-center mb-8">
        <div>
           {/* Dynamic Title based on Role */}
           <h1 className="text-3xl font-bold text-gray-800">{isAdmin ? 'System Settings' : 'My Configuration'}</h1>
           <p className="text-gray-500 mt-1">Configure {isAdmin ? 'global branding and' : 'your personal'} pipelines and teams.</p>
        </div>
        <button 
            type="button"
            onClick={handleSave}
            disabled={saving}
            className="bg-brand-orange text-white px-6 py-2 rounded-lg font-bold shadow-sm hover:bg-orange-700 transition-colors flex items-center gap-2"
        >
            {saving ? <Loader2 className="animate-spin" size={18}/> : <Save size={18}/>}
            Save Changes
        </button>
      </div>

      {message && (
        <div className={`p-4 rounded-lg border mb-6 flex items-center gap-2 ${message.type === 'success' ? 'bg-green-50 border-green-200 text-green-700' : 'bg-red-50 border-red-200 text-red-700'}`}>
          {message.type === 'success' ? <CheckCircle2 size={18} /> : <AlertCircle size={18} />}
          {message.text}
        </div>
      )}

      {/* Tabs */}
      <div className="flex border-b border-beige-300 mb-8 overflow-x-auto">
          {/* STRICT CHECK: Only render General tab if Admin */}
          {isAdmin && (
              <button 
                onClick={() => setActiveTab('general')}
                className={`px-6 py-3 font-medium text-sm border-b-2 transition-colors flex items-center gap-2 whitespace-nowrap ${activeTab === 'general' ? 'border-brand-orange text-brand-orange' : 'border-transparent text-gray-500 hover:text-gray-800'}`}
              >
                  <Database size={16}/> General
              </button>
          )}
          <button 
            onClick={() => setActiveTab('pipeline')}
            className={`px-6 py-3 font-medium text-sm border-b-2 transition-colors flex items-center gap-2 whitespace-nowrap ${activeTab === 'pipeline' ? 'border-brand-orange text-brand-orange' : 'border-transparent text-gray-500 hover:text-gray-800'}`}
          >
              <Layout size={16}/> Project Pipelines
          </button>
          <button 
            onClick={() => setActiveTab('team')}
            className={`px-6 py-3 font-medium text-sm border-b-2 transition-colors flex items-center gap-2 whitespace-nowrap ${activeTab === 'team' ? 'border-brand-orange text-brand-orange' : 'border-transparent text-gray-500 hover:text-gray-800'}`}
          >
              <Users size={16}/> Team & Partners
          </button>
      </div>

      {/* --- GENERAL SETTINGS (ADMIN ONLY) --- */}
      {/* Strict Condition: activeTab is general AND isAdmin is true */}
      {activeTab === 'general' && isAdmin && (
          <div className="bg-[#fcfbf9] rounded-xl border border-beige-300 p-6 shadow-sm space-y-6">
               <div>
                  <h3 className="text-lg font-bold text-gray-800 mb-4">Branding</h3>
                  <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-3 text-sm text-yellow-800 mb-4">
                      Note: Changes here affect the branding for <strong>all</strong> users.
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      <div>
                          <label className="block text-sm font-semibold text-gray-700 mb-2">CRM Title</label>
                          <input 
                              value={crmTitle}
                              onChange={(e) => setCrmTitle(e.target.value)}
                              className="w-full bg-white border border-gray-300 rounded px-3 py-2 text-gray-900 focus:outline-none focus:border-brand-orange"
                          />
                      </div>
                      <div>
                          <label className="block text-sm font-semibold text-gray-700 mb-2">Subtitle</label>
                          <input 
                              value={crmSubtitle}
                              onChange={(e) => setCrmSubtitle(e.target.value)}
                              className="w-full bg-white border border-gray-300 rounded px-3 py-2 text-gray-900 focus:outline-none focus:border-brand-orange"
                          />
                      </div>
                  </div>
               </div>
          </div>
      )}

      {/* --- PIPELINE SETTINGS --- */}
      {activeTab === 'pipeline' && (
          <div className="grid grid-cols-1 lg:grid-cols-4 gap-6 animate-in fade-in">
              {/* Sidebar List of Pipelines */}
              <div className="lg:col-span-1 space-y-4">
                  <div className="bg-white rounded-xl border border-beige-300 p-4 shadow-sm h-full">
                      <div className="flex justify-between items-center mb-4">
                          <h3 className="font-bold text-gray-800">My Pipelines</h3>
                          <button onClick={() => setIsAddingPipeline(true)} className="text-brand-orange hover:bg-orange-50 p-1 rounded"><Plus size={18}/></button>
                      </div>
                      
                      {isAddingPipeline && (
                          <div className="mb-3 flex gap-1">
                              <input 
                                autoFocus
                                value={newPipelineName}
                                onChange={e => setNewPipelineName(e.target.value)}
                                placeholder="Name..."
                                className="w-full text-sm border p-1 rounded"
                              />
                              <button onClick={handleAddPipeline} className="bg-brand-orange text-white px-2 rounded text-xs">OK</button>
                              <button onClick={() => setIsAddingPipeline(false)} className="text-gray-500 px-1"><X size={14}/></button>
                          </div>
                      )}

                      <div className="space-y-1">
                          {projectPipelines.map(p => (
                              <button
                                  key={p.id}
                                  onClick={() => setActivePipelineId(p.id)}
                                  className={`w-full text-left px-3 py-2 rounded text-sm font-medium flex justify-between items-center transition-colors
                                      ${activePipelineId === p.id ? 'bg-brand-orange text-white' : 'hover:bg-gray-100 text-gray-700'}
                                  `}
                              >
                                  {p.name}
                                  {activePipelineId === p.id && <ChevronRight size={14}/>}
                              </button>
                          ))}
                      </div>
                  </div>
              </div>

              {/* Editor for Selected Pipeline */}
              <div className="lg:col-span-3">
                  {activePipeline && (
                      <div className="bg-[#fcfbf9] rounded-xl border border-beige-300 p-6 shadow-sm">
                          <div className="flex justify-between items-center mb-6 pb-4 border-b border-gray-200">
                                <div>
                                    <label className="text-xs text-gray-500 font-bold uppercase tracking-wider">Editing Pipeline</label>
                                    <h2 className="text-2xl font-bold text-gray-800">{activePipeline.name}</h2>
                                </div>
                                <button onClick={() => handleDeletePipeline(activePipeline.id)} className="text-red-500 hover:bg-red-50 px-3 py-1.5 rounded text-sm font-medium flex items-center gap-2">
                                    <Trash2 size={16}/> Delete Pipeline
                                </button>
                          </div>

                          <div className="space-y-4">
                              <div className="flex justify-between items-center">
                                  <h3 className="font-bold text-gray-700">Stages Configuration</h3>
                                  <button onClick={() => addStageToPipeline(activePipeline.id)} className="text-brand-orange text-sm font-medium flex items-center gap-1 hover:underline">
                                      <Plus size={14}/> Add New Stage
                                  </button>
                              </div>

                              <div className="space-y-3">
                                  {activePipeline.stages.map((stage, idx) => (
                                      <div key={stage.id} className="flex flex-col md:flex-row items-center gap-4 bg-white p-4 rounded-lg border border-gray-200 shadow-sm hover:border-brand-orange/30">
                                          {/* Index */}
                                          <div className="flex items-center gap-2 md:w-8 shrink-0">
                                              <span className="bg-gray-100 text-gray-500 text-xs font-mono w-6 h-6 flex items-center justify-center rounded-full">
                                                  {idx + 1}
                                              </span>
                                          </div>
                                          
                                          {/* Label Input */}
                                          <div className="flex-1 w-full min-w-[120px]">
                                              <label className="block text-[10px] uppercase font-bold text-gray-400 mb-1">Stage Name</label>
                                              <input 
                                                  value={stage.label}
                                                  onChange={(e) => updateStageLabel(activePipeline.id, stage.id, e.target.value)}
                                                  className="w-full bg-transparent border-b border-gray-200 focus:border-brand-orange text-sm font-bold text-gray-800 pb-1 focus:outline-none"
                                                  placeholder="e.g. Production"
                                              />
                                          </div>
                                          
                                          {/* Color Picker */}
                                          <div className="w-full md:w-auto shrink-0">
                                              <label className="block text-[10px] uppercase font-bold text-gray-400 mb-1">Color</label>
                                              <div className="flex gap-1.5 flex-wrap w-32">
                                                  {AVAILABLE_COLORS.map(c => (
                                                      <button
                                                          key={c.name}
                                                          title={c.name}
                                                          type="button"
                                                          onClick={() => updateStageColor(activePipeline.id, stage.id, c.value)}
                                                          className={`w-5 h-5 rounded-full transition-all border-2 
                                                              ${c.value} 
                                                              ${stage.color === c.value ? 'border-gray-600 scale-110 shadow-sm' : 'border-transparent opacity-70 hover:opacity-100'}
                                                          `}
                                                      ></button>
                                                  ))}
                                              </div>
                                          </div>

                                          {/* Delete Button - Made Explicit and Clear */}
                                          <div className="w-full md:w-auto flex justify-end md:block shrink-0">
                                              <label className="block text-[10px] uppercase font-bold text-transparent mb-1 md:block hidden">.</label>
                                              <button 
                                                  type="button"
                                                  onClick={() => removeStageFromPipeline(activePipeline.id, stage.id)}
                                                  className="bg-red-50 text-red-600 hover:bg-red-600 hover:text-white px-3 py-2 rounded-lg transition-colors flex items-center gap-2 text-xs font-bold border border-red-100 hover:border-red-600"
                                                  title="Delete Stage"
                                              >
                                                  <Trash2 size={14}/> Remove
                                              </button>
                                          </div>
                                      </div>
                                  ))}
                              </div>
                          </div>
                      </div>
                  )}
              </div>
          </div>
      )}

      {/* --- TEAM SETTINGS --- */}
      {activeTab === 'team' && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 animate-in fade-in">
               {/* Team List */}
               <div className="lg:col-span-1">
                   <div className="bg-white rounded-xl border border-beige-300 p-4 shadow-sm h-full">
                       <div className="flex justify-between items-center mb-4">
                          <h3 className="font-bold text-gray-800">Installation Teams</h3>
                          <button onClick={() => setIsAddingTeam(true)} className="text-brand-orange hover:bg-orange-50 p-1 rounded"><Plus size={18}/></button>
                       </div>

                       {isAddingTeam && (
                          <div className="mb-3 flex gap-1">
                              <input 
                                autoFocus
                                value={newTeamName}
                                onChange={e => setNewTeamName(e.target.value)}
                                placeholder="Team Name..."
                                className="w-full text-sm border p-1 rounded"
                              />
                              <button onClick={handleCreateTeam} className="bg-brand-orange text-white px-2 rounded text-xs">OK</button>
                              <button onClick={() => setIsAddingTeam(false)} className="text-gray-500 px-1"><X size={14}/></button>
                          </div>
                       )}

                       <div className="space-y-2">
                           {teams.map(team => (
                               <button 
                                  key={team.id}
                                  onClick={() => setEditingTeam(team)}
                                  className={`w-full p-3 rounded-lg border text-left transition-all ${editingTeam?.id === team.id ? 'bg-brand-orange text-white border-brand-orange shadow-md' : 'bg-white border-gray-100 hover:border-brand-orange/50 text-gray-700'}`}
                               >
                                   <div className="font-bold text-sm">{team.name}</div>
                                   <div className={`text-xs mt-1 ${editingTeam?.id === team.id ? 'text-white/80' : 'text-gray-500'}`}>{team.memberIds.length} members</div>
                               </button>
                           ))}
                           {teams.length === 0 && <p className="text-gray-400 text-sm italic p-2">No teams created.</p>}
                       </div>
                   </div>
               </div>

               {/* Team Editor */}
               <div className="lg:col-span-2">
                   {editingTeam ? (
                       <div className="bg-[#fcfbf9] rounded-xl border border-beige-300 p-6 shadow-sm h-full">
                            <div className="flex justify-between items-center mb-6 border-b border-gray-200 pb-4">
                                <div>
                                    <label className="text-xs text-gray-500 font-bold uppercase">Managing Team</label>
                                    <h2 className="text-2xl font-bold text-gray-800">{editingTeam.name}</h2>
                                </div>
                                <button 
                                    type="button"
                                    onClick={() => handleDeleteTeam(editingTeam.id)} 
                                    className="bg-red-50 text-red-600 hover:bg-red-600 hover:text-white px-3 py-2 rounded-lg text-sm font-bold flex items-center gap-2 border border-red-100 transition-colors"
                                >
                                    <Trash2 size={16}/> Delete Team
                                </button>
                            </div>

                            <h3 className="font-bold text-gray-700 mb-3">Assign Members (Partners)</h3>
                            {availableUsers.length === 0 ? (
                                <div className="p-4 bg-yellow-50 text-yellow-700 rounded-lg text-sm border border-yellow-200">
                                    No partners found. Go to <strong>Profile & Partners</strong> to create partner accounts first.
                                </div>
                            ) : (
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                                    {availableUsers.map(user => {
                                        const isAssigned = editingTeam.memberIds.includes(user.id);
                                        return (
                                            <div 
                                                key={user.id}
                                                onClick={() => toggleMemberInTeam(editingTeam.id, user.id)}
                                                className={`p-3 rounded-lg border cursor-pointer flex items-center gap-3 transition-all
                                                    ${isAssigned ? 'bg-green-50 border-green-500' : 'bg-white border-gray-200 hover:border-gray-300'}
                                                `}
                                            >
                                                <div className={`w-5 h-5 rounded-full border flex items-center justify-center ${isAssigned ? 'bg-green-500 border-green-500 text-white' : 'bg-white border-gray-300'}`}>
                                                    {isAssigned && <Check size={12}/>}
                                                </div>
                                                <div>
                                                    <div className="font-bold text-sm text-gray-800">{user.full_name || 'Unnamed'}</div>
                                                    <div className="text-xs text-gray-500">{user.email}</div>
                                                </div>
                                            </div>
                                        );
                                    })}
                                </div>
                            )}
                       </div>
                   ) : (
                       <div className="h-full flex items-center justify-center bg-gray-50 rounded-xl border border-dashed border-gray-300 text-gray-400 text-sm">
                           Select a team to edit members
                       </div>
                   )}
               </div>
          </div>
      )}

    </div>
  );
};
