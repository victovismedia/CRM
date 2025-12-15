
import React, { useState, useRef, useEffect } from 'react';
import { 
  ArrowLeft, Edit2, Phone, MessageSquare, Mail, 
  ChevronDown, ChevronUp, Plus, Trash2, Check,
  Calendar, Clock, Save, X, FileText, Copy, 
  Hammer, Truck, Package, ClipboardList, CreditCard, Loader2
} from 'lucide-react';
import { Lead, Note, Photo, ActivityItem, Material, DocumentItem } from '../types';
import { supabase } from '../services/supabaseClient';

interface LeadDetailProps {
  lead: Lead;
  onBack: () => void;
  onUpdate: (updatedLead: Lead) => void;
  onDelete: (id: string) => void;
  // Dynamic Props
  teamOptions?: string[];
}

const PROJECT_STAGES = [
    { id: 'S0-New', label: 'S0 New', index: 0 },
    { id: 'S1-Procurement', label: 'S1 Appro', index: 1 },
    { id: 'S2-Production', label: 'S2 Prod', index: 2 },
    { id: 'S3-Installation', label: 'S3 Install', index: 3 },
    { id: 'S4-Closed', label: 'S4 Closed', index: 4 }
];

export const LeadDetail: React.FC<LeadDetailProps> = ({ lead, onBack, onUpdate, onDelete, teamOptions = [] }) => {
  const [localLead, setLocalLead] = useState<Lead>(lead);
  const [activeTab, setActiveTab] = useState<'resume' | 'preprod' | 'prod' | 'install' | 'docs'>('resume');
  
  // Installation Team Temp State
  const [tempInstallTeam, setTempInstallTeam] = useState(lead.installationTeam || '');
  const [isTeamSaved, setIsTeamSaved] = useState(true);
  const [isSavingTeam, setIsSavingTeam] = useState(false);

  // New Document State
  const [newDocName, setNewDocName] = useState('');
  const [newDocType, setNewDocType] = useState('Contract');
  const [isAddingDoc, setIsAddingDoc] = useState(false);

  useEffect(() => { 
      setLocalLead(lead);
      setTempInstallTeam(lead.installationTeam || '');
      setIsTeamSaved(true);
  }, [lead]);

  // General Edit State
  const [newMaterial, setNewMaterial] = useState<Partial<Material>>({ name: '', supplier: '', cost: 0, status: 'Pending' });

  // DB Sync Helper
  const syncToDB = async (updated: Lead) => {
      // Create a shallow copy and format specific fields for DB
      const { id, materials, installationDate, installationTeam, visitDate, documents, status } = updated;
      
      const payload: any = {
          materials,
          status,
          documents,
          installation_date: installationDate ? new Date(installationDate).toISOString() : null,
          visit_date: visitDate ? new Date(visitDate).toISOString() : null,
          installation_team: installationTeam
      };

      await supabase.from('leads').update(payload).eq('id', id);
  };

  const updateLocalAndParent = (updatedLead: Lead) => {
      setLocalLead(updatedLead);
      onUpdate(updatedLead);
      syncToDB(updatedLead);
  };

  // Handlers
  const handleStageClick = (stageId: string) => {
      // Allow manual override of stage
      updateLocalAndParent({ ...localLead, status: stageId });
  };

  const handleSaveTeam = async () => {
      setIsSavingTeam(true);
      try {
          // 1. Prepare data
          // Ensure we send null if string is empty
          const valueToSave = tempInstallTeam.trim() === '' ? null : tempInstallTeam;

          // Check if we should auto-advance status
          let newStatus = localLead.status;
          if (localLead.installationDate && valueToSave && !localLead.status.includes('S3') && !localLead.status.includes('S4')) {
             newStatus = 'S3-Installation';
          }

          const updatedLead = { 
              ...localLead, 
              installationTeam: valueToSave || undefined,
              status: newStatus
          };
          
          // 2. Database Update
          const { error } = await supabase
              .from('leads')
              .update({ 
                  installation_team: valueToSave,
                  status: newStatus 
               })
              .eq('id', localLead.id);
          
          if (error) throw error;
          
          // 3. Update local state
          setLocalLead(updatedLead);
          onUpdate(updatedLead);
          setIsTeamSaved(true);
          
      } catch (err: any) {
          console.error("Error saving team:", err);
          alert('Failed to save team assignment. Please check your connection.');
      } finally {
          setIsSavingTeam(false);
      }
  };

  const handleAddMaterial = () => {
     if (!newMaterial.name) return;
     const mat: Material = {
         id: Math.random().toString(),
         name: newMaterial.name,
         supplier: newMaterial.supplier || 'Unknown',
         cost: Number(newMaterial.cost) || 0,
         status: (newMaterial.status as any) || 'Pending',
         dateOrdered: new Date().toISOString()
     };
     const updatedMaterials = [...(localLead.materials || []), mat];
     updateLocalAndParent({ ...localLead, materials: updatedMaterials });
     setNewMaterial({ name: '', supplier: '', cost: 0, status: 'Pending' });
  };

  const handleAddDocument = () => {
      if(!newDocName) return;
      const doc: DocumentItem = {
          id: Math.random().toString(),
          name: newDocName,
          type: newDocType as any,
          date: new Date().toISOString(),
          size: '1.2 MB' // Mock size
      };
      const updatedDocs = [...(localLead.documents || []), doc];
      updateLocalAndParent({ ...localLead, documents: updatedDocs });
      setNewDocName('');
      setIsAddingDoc(false);
  };

  const handleDeleteDoc = (docId: string) => {
      const updatedDocs = (localLead.documents || []).filter(d => d.id !== docId);
      updateLocalAndParent({ ...localLead, documents: updatedDocs });
  };

  // Helper Tabs
  const TabButton = ({ id, label, icon }: { id: typeof activeTab, label: string, icon: React.ReactNode }) => (
      <button 
        onClick={() => setActiveTab(id)}
        className={`flex items-center gap-2 px-4 py-3 text-sm font-medium border-b-2 transition-colors
            ${activeTab === id ? 'border-brand-orange text-brand-orange bg-orange-50/50' : 'border-transparent text-gray-500 hover:text-gray-800 hover:bg-gray-50'}
        `}
      >
          {icon} {label}
      </button>
  );

  const getStatusBadge = (status: string) => {
       const colors: any = {
           'S0-New': 'bg-gray-100 text-gray-700',
           'S1-Procurement': 'bg-yellow-100 text-yellow-800',
           'S2-Production': 'bg-blue-100 text-blue-800',
           'S3-Installation': 'bg-purple-100 text-purple-800',
           'S4-Closed': 'bg-green-100 text-green-800'
       };
       return (
           <span className={`px-3 py-1 rounded-full text-xs font-bold ${colors[status] || 'bg-gray-100'}`}>
               {status}
           </span>
       );
  };

  return (
    <div className="max-w-6xl mx-auto p-4 lg:p-8 animate-in slide-in-from-bottom-4 duration-300">
      
      {/* Header Project Info */}
      <div className="bg-[#fcfbf9] border border-beige-300 rounded-xl p-6 mb-6 flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
          <div>
              <div className="flex items-center gap-3 mb-1">
                  <button onClick={onBack} className="text-gray-400 hover:text-gray-700"><ArrowLeft size={20}/></button>
                  <h1 className="text-2xl font-bold text-gray-900">{localLead.name}</h1>
                  {getStatusBadge(localLead.status)}
              </div>
              <p className="text-sm text-gray-500 pl-8">Created on {new Date(localLead.createdAt).toLocaleDateString()} • {localLead.source}</p>
          </div>
          
          <div className="flex gap-4 text-right">
              <div>
                  <div className="text-xs text-gray-500 uppercase font-bold">Budget</div>
                  <div className="font-mono font-bold text-lg">${localLead.value?.toLocaleString() || '0'}</div>
              </div>
          </div>
      </div>

      {/* Tabs Navigation */}
      <div className="bg-white border-b border-beige-300 flex overflow-x-auto mb-6">
          <TabButton id="resume" label="Summary" icon={<ClipboardList size={16}/>} />
          <TabButton id="preprod" label="Pre-Prod" icon={<FileText size={16}/>} />
          <TabButton id="prod" label="Production" icon={<Hammer size={16}/>} />
          <TabButton id="install" label="Installation" icon={<Truck size={16}/>} />
          <TabButton id="docs" label="Documents" icon={<Package size={16}/>} />
      </div>

      {/* --- CONTENT: SUMMARY --- */}
      {activeTab === 'resume' && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              {/* Left Col: Contact Info */}
              <div className="bg-[#fcfbf9] rounded-xl p-6 border border-beige-300">
                  <h3 className="font-bold text-gray-800 mb-4 flex items-center gap-2"><Phone size={16}/> Contact Details</h3>
                  <div className="space-y-4">
                      <div>
                          <label className="text-xs text-gray-500 block">Phone</label>
                          <div className="font-medium text-gray-800">{localLead.phone || '-'}</div>
                      </div>
                      <div>
                          <label className="text-xs text-gray-500 block">Email</label>
                          <div className="font-medium text-gray-800 truncate" title={localLead.email}>{localLead.email || '-'}</div>
                      </div>
                      <div>
                          <label className="text-xs text-gray-500 block">Address</label>
                          <div className="font-medium text-gray-800">{localLead.location || '-'}</div>
                      </div>
                      <div className="pt-4 flex gap-2">
                           <a href={`tel:${localLead.phone}`} className="flex-1 bg-white border border-gray-300 py-2 rounded text-center text-sm font-medium hover:bg-gray-50 text-gray-800">Call</a>
                           <a href={`mailto:${localLead.email}`} className="flex-1 bg-white border border-gray-300 py-2 rounded text-center text-sm font-medium hover:bg-gray-50 text-gray-800">Email</a>
                      </div>
                  </div>
              </div>

              {/* Middle Col: Project Timeline */}
              <div className="lg:col-span-2 bg-[#fcfbf9] rounded-xl p-6 border border-beige-300">
                  <h3 className="font-bold text-gray-800 mb-4 flex items-center gap-2"><Calendar size={16}/> Project Milestones</h3>
                  
                  <div className="relative pt-2 pb-4">
                      <div className="absolute left-0 top-1/2 w-full h-1 bg-gray-200 -translate-y-1/2 z-0"></div>
                      <div className="relative z-10 flex justify-between">
                          {PROJECT_STAGES.map((stage) => {
                              // Determine current stage index based on lead status string
                              // This assumes status format matches PROJECT_STAGES IDs
                              const currentStageIndex = PROJECT_STAGES.findIndex(s => s.id === localLead.status);
                              const isActive = localLead.status === stage.id;
                              const isCompleted = currentStageIndex > stage.index;
                              
                              return (
                                  <button 
                                      key={stage.id} 
                                      onClick={() => handleStageClick(stage.id)}
                                      className="flex flex-col items-center gap-2 bg-[#fcfbf9] px-2 group cursor-pointer transition-transform hover:scale-105"
                                  >
                                      <div className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold border-2 transition-all
                                          ${isActive ? 'bg-brand-orange border-brand-orange text-white shadow-md scale-110' : 
                                            isCompleted ? 'bg-green-500 border-green-500 text-white' : 'bg-white border-gray-300 text-gray-400 group-hover:border-brand-orange/50'}
                                      `}>
                                          {isCompleted ? <Check size={14}/> : stage.index}
                                      </div>
                                      <span className={`text-xs font-medium transition-colors ${isActive ? 'text-brand-orange' : 'text-gray-500 group-hover:text-gray-700'}`}>{stage.label}</span>
                                  </button>
                              );
                          })}
                      </div>
                      <p className="text-center text-xs text-gray-400 mt-4 italic">Click a stage to manually update status</p>
                  </div>

                  <div className="mt-8 grid grid-cols-2 gap-4">
                      <div className="p-4 bg-blue-50 rounded-lg border border-blue-100">
                          <div className="text-xs text-blue-600 font-bold uppercase">Next Action</div>
                          <div className="font-medium text-gray-800 mt-1">
                              {localLead.status === 'S0-New' ? 'Schedule Measurement' : 
                               localLead.status === 'S1-Procurement' ? 'Order Materials' :
                               localLead.status === 'S2-Production' ? 'Monitor Production' :
                               localLead.status === 'S3-Installation' ? 'Manage Installation' : 'Project Closed'}
                          </div>
                      </div>
                      <div className="p-4 bg-orange-50 rounded-lg border border-orange-100">
                          <div className="text-xs text-orange-600 font-bold uppercase">Deadlines</div>
                          <div className="font-medium text-gray-800 mt-1">
                             {localLead.installationDate ? `Install: ${new Date(localLead.installationDate).toLocaleDateString()}` : 'No install date set'}
                          </div>
                      </div>
                  </div>
              </div>
          </div>
      )}

      {/* --- CONTENT: PRE-PRODUCTION --- */}
      {activeTab === 'preprod' && (
           <div className="bg-[#fcfbf9] rounded-xl p-6 border border-beige-300">
              <h3 className="font-bold text-gray-800 mb-6 flex items-center gap-2"><FileText size={20}/> Pre-Production & Planning</h3>
              
              <div className="space-y-6">
                  {/* Step 1: Initial Contact */}
                  <div className="flex gap-4 items-start">
                       <div className="mt-1 bg-green-100 text-green-700 p-1.5 rounded-full"><Check size={14}/></div>
                       <div className="flex-1 bg-white p-4 rounded-lg border border-gray-200">
                           <h4 className="font-semibold text-gray-800">1. Initial Contact</h4>
                           <p className="text-sm text-gray-500 mt-1">
                               Lead created on {new Date(localLead.createdAt).toLocaleDateString()}.
                           </p>
                       </div>
                  </div>

                  {/* Step 2: Measurements */}
                  <div className="flex gap-4 items-start">
                       <div className={`mt-1 p-1.5 rounded-full ${localLead.visitDate ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-400'}`}>
                           {localLead.visitDate ? <Check size={14}/> : <div className="w-3.5 h-3.5 bg-gray-300 rounded-full"></div>}
                       </div>
                       <div className="flex-1 bg-white p-4 rounded-lg border border-gray-200">
                           <h4 className="font-semibold text-gray-800">2. Technical Measurement Visit</h4>
                           <div className="mt-3">
                               <label className="block text-xs font-bold text-gray-500 mb-1">Visit Date</label>
                               <input 
                                  type="date" 
                                  value={localLead.visitDate ? localLead.visitDate.split('T')[0] : ''} 
                                  onChange={(e) => updateLocalAndParent({ ...localLead, visitDate: e.target.value })}
                                  className="w-full md:w-64 bg-white border border-gray-300 rounded p-2 text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-brand-blue/30" 
                               />
                           </div>
                       </div>
                  </div>

                  {/* Step 3: Quote */}
                  <div className="flex gap-4 items-start">
                       <div className="mt-1 bg-gray-100 text-gray-400 p-1.5 rounded-full"><div className="w-3.5 h-3.5 bg-gray-300 rounded-full"></div></div>
                       <div className="flex-1 bg-white p-4 rounded-lg border border-gray-200">
                           <h4 className="font-semibold text-gray-800">3. Quote & Validation</h4>
                           <p className="text-sm text-gray-500 mt-1">Create a quote document in the Documents tab.</p>
                       </div>
                  </div>
              </div>
           </div>
      )}

      {/* --- CONTENT: PRODUCTION (Materials) --- */}
      {activeTab === 'prod' && (
          <div className="space-y-6">
              <div className="bg-[#fcfbf9] rounded-xl p-6 border border-beige-300">
                  <h3 className="font-bold text-gray-800 mb-4">1. Procurement & Materials</h3>
                  
                  <table className="w-full text-sm text-left">
                      <thead className="bg-gray-100 text-gray-600 font-semibold">
                          <tr>
                              <th className="p-3 rounded-l-lg">Material / Item</th>
                              <th className="p-3">Supplier</th>
                              <th className="p-3">Cost Est.</th>
                              <th className="p-3">Status</th>
                              <th className="p-3 rounded-r-lg">Action</th>
                          </tr>
                      </thead>
                      <tbody className="divide-y divide-gray-100">
                          {localLead.materials && localLead.materials.map(mat => (
                              <tr key={mat.id}>
                                  <td className="p-3 font-medium text-gray-900">{mat.name}</td>
                                  <td className="p-3 text-gray-600">{mat.supplier}</td>
                                  <td className="p-3 text-gray-900">${mat.cost}</td>
                                  <td className="p-3">
                                      <span className={`px-2 py-0.5 rounded text-xs font-medium 
                                          ${mat.status === 'Received' ? 'bg-green-100 text-green-700' : 
                                            mat.status === 'Ordered' ? 'bg-blue-100 text-blue-700' : 'bg-yellow-100 text-yellow-700'}`}>
                                          {mat.status}
                                      </span>
                                  </td>
                                  <td className="p-3">
                                      <button className="text-gray-400 hover:text-red-500"><Trash2 size={14}/></button>
                                  </td>
                              </tr>
                          ))}
                          {/* Add Row */}
                          <tr className="bg-gray-50">
                              <td className="p-3"><input placeholder="New Item..." className="bg-white border border-gray-300 text-gray-900 p-2 rounded w-full" value={newMaterial.name} onChange={e => setNewMaterial({...newMaterial, name: e.target.value})} /></td>
                              <td className="p-3"><input placeholder="Supplier..." className="bg-white border border-gray-300 text-gray-900 p-2 rounded w-full" value={newMaterial.supplier} onChange={e => setNewMaterial({...newMaterial, supplier: e.target.value})} /></td>
                              <td className="p-3"><input type="number" placeholder="0" className="bg-white border border-gray-300 text-gray-900 p-2 rounded w-20" value={newMaterial.cost} onChange={e => setNewMaterial({...newMaterial, cost: Number(e.target.value)})} /></td>
                              <td className="p-3">
                                  <select className="bg-white border border-gray-300 text-gray-900 p-2 rounded" value={newMaterial.status} onChange={e => setNewMaterial({...newMaterial, status: e.target.value as any})}>
                                      <option>Pending</option>
                                      <option>Ordered</option>
                                      <option>Received</option>
                                  </select>
                              </td>
                              <td className="p-3"><button onClick={handleAddMaterial} className="bg-brand-orange text-white p-2 rounded hover:bg-orange-700"><Plus size={16}/></button></td>
                          </tr>
                      </tbody>
                  </table>
              </div>
          </div>
      )}

      {/* --- CONTENT: INSTALLATION --- */}
      {activeTab === 'install' && (
          <div className="bg-[#fcfbf9] rounded-xl p-6 border border-beige-300 text-center py-12">
               <Truck size={48} className="mx-auto text-gray-300 mb-4"/>
               <h3 className="text-lg font-bold text-gray-800">Installation Scheduling</h3>
               <p className="text-gray-500 mb-6">Assign a team and pick a date for the installation.</p>
               
               <div className="max-w-md mx-auto bg-white p-6 rounded-lg border border-gray-200 text-left shadow-sm">
                   <div className="mb-4">
                       <label className="block text-xs font-bold text-gray-500 mb-1">Installation Date</label>
                       <input 
                            type="date" 
                            value={localLead.installationDate ? localLead.installationDate.split('T')[0] : ''}
                            onChange={(e) => updateLocalAndParent({ ...localLead, installationDate: e.target.value })}
                            className="w-full bg-white border border-gray-300 rounded p-3 text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-brand-blue/30" 
                        />
                   </div>
                   <div className="mb-6">
                       <label className="block text-xs font-bold text-gray-500 mb-1">Assigned Team</label>
                       <div className="flex gap-2">
                            <select 
                                    value={tempInstallTeam}
                                    onChange={(e) => {
                                        setTempInstallTeam(e.target.value);
                                        setIsTeamSaved(false);
                                    }}
                                    className={`flex-1 bg-white border rounded p-3 text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-brand-blue/30 transition-colors
                                        ${isTeamSaved ? 'border-gray-300' : 'border-brand-orange'}
                                    `}
                            >
                                <option value="">Select Team...</option>
                                {teamOptions.map((team, i) => (
                                    <option key={i} value={team}>{team}</option>
                                ))}
                                {teamOptions.length === 0 && <option value="" disabled>No teams created in Settings</option>}
                            </select>
                            <button 
                                onClick={handleSaveTeam}
                                disabled={isTeamSaved || isSavingTeam}
                                className={`px-4 rounded font-bold text-sm transition-colors shadow-sm flex items-center justify-center min-w-[80px]
                                    ${isTeamSaved ? 'bg-gray-200 text-gray-400 cursor-default' : 'bg-brand-orange text-white hover:bg-orange-700'}
                                `}
                            >
                                {isSavingTeam ? <Loader2 className="animate-spin" size={16}/> : (isTeamSaved ? 'Saved' : 'Save')}
                            </button>
                       </div>
                       <p className="text-xs text-gray-400 mt-2 italic">
                          Saving a team and date will automatically update project status to <strong>Installation</strong> if not already set.
                       </p>
                   </div>
               </div>
          </div>
      )}

      {/* --- CONTENT: DOCUMENTS --- */}
      {activeTab === 'docs' && (
           <div className="bg-[#fcfbf9] rounded-xl p-6 border border-beige-300">
               <div className="flex justify-between items-center mb-6">
                   <h3 className="font-bold text-gray-800 flex items-center gap-2"><Package size={20}/> Project Documents</h3>
                   <button onClick={() => setIsAddingDoc(true)} className="bg-brand-orange text-white px-3 py-1.5 rounded text-sm font-medium hover:bg-orange-700 transition-colors">
                       + Add Document
                   </button>
               </div>

               {/* Add Doc Form */}
               {isAddingDoc && (
                   <div className="mb-6 bg-white p-4 rounded-lg border border-orange-100 shadow-sm animate-in fade-in slide-in-from-top-2">
                       <h4 className="text-sm font-bold text-gray-700 mb-2">New Document Record</h4>
                       <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                           <input 
                              placeholder="Document Name (e.g. Final Quote)" 
                              value={newDocName}
                              onChange={e => setNewDocName(e.target.value)}
                              className="border border-gray-300 p-2 rounded text-sm w-full bg-white text-gray-900"
                           />
                           <select 
                              value={newDocType}
                              onChange={e => setNewDocType(e.target.value)}
                              className="border border-gray-300 p-2 rounded text-sm w-full bg-white text-gray-900"
                           >
                               <option>Contract</option>
                               <option>PDF</option>
                               <option>Plan</option>
                               <option>Image</option>
                               <option>Other</option>
                           </select>
                           <div className="flex gap-2">
                               <button onClick={handleAddDocument} className="bg-green-600 text-white px-4 rounded text-sm font-medium hover:bg-green-700 flex-1">Save</button>
                               <button onClick={() => setIsAddingDoc(false)} className="bg-gray-200 text-gray-700 px-4 rounded text-sm font-medium hover:bg-gray-300">Cancel</button>
                           </div>
                       </div>
                   </div>
               )}

               <div className="space-y-2">
                   {localLead.documents && localLead.documents.length > 0 ? (
                       localLead.documents.map(doc => (
                           <div key={doc.id} className="flex justify-between items-center bg-white p-3 rounded-lg border border-gray-200 hover:shadow-sm transition-shadow">
                               <div className="flex items-center gap-3">
                                   <div className={`p-2 rounded ${doc.type === 'Contract' ? 'bg-blue-100 text-blue-600' : 'bg-gray-100 text-gray-500'}`}>
                                       <FileText size={20}/>
                                   </div>
                                   <div>
                                       <div className="font-medium text-gray-800 text-sm">{doc.name}</div>
                                       <div className="text-xs text-gray-400">{doc.type} • {new Date(doc.date).toLocaleDateString()} • {doc.size}</div>
                                   </div>
                               </div>
                               <div className="flex gap-2">
                                   <button className="text-gray-400 hover:text-blue-600 p-1"><Copy size={16}/></button>
                                   <button onClick={() => handleDeleteDoc(doc.id)} className="text-gray-400 hover:text-red-600 p-1"><Trash2 size={16}/></button>
                               </div>
                           </div>
                       ))
                   ) : (
                       <div className="text-center py-8 text-gray-400 text-sm border-2 border-dashed border-gray-200 rounded-lg">
                           No documents uploaded yet.
                       </div>
                   )}
               </div>
           </div>
      )}

    </div>
  );
};
