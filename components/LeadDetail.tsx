
import React, { useState, useEffect } from 'react';
import { 
  ArrowLeft, Edit2, Phone, MessageSquare, Mail, 
  ChevronDown, ChevronUp, Plus, Trash2, Check,
  Calendar, Clock, Save, X, FileText, Copy, 
  Hammer, Truck, Package, ClipboardList, CreditCard, Loader2,
  MapPin, ShoppingBag, UserCheck, Image as ImageIcon
} from 'lucide-react';
import { Lead, Note, Photo, ActivityItem, Material, DocumentItem } from '../types';
import { supabase } from '../services/supabaseClient';

interface LeadDetailProps {
  lead: Lead;
  onBack: () => void;
  onUpdate: (updatedLead: Lead) => void;
  onDelete: (id: string) => void;
  teamOptions?: string[];
  t: any;
}

const PROJECT_STAGES = [
    { id: 'S0 New', label: 'S0 New', index: 0 },
    { id: 'S1 Appro', label: 'S1 Appro', index: 1 },
    { id: 'S2 Prod', label: 'S2 Prod', index: 2 },
    { id: 'S3 Install', label: 'S3 Install', index: 3 },
    { id: 'S4 Closed', label: 'S4 Closed', index: 4 }
];

export const LeadDetail: React.FC<LeadDetailProps> = ({ lead, onBack, onUpdate, onDelete, teamOptions = [], t }) => {
  const [localLead, setLocalLead] = useState<Lead>(lead);
  const [activeTab, setActiveTab] = useState<'resume' | 'preprod' | 'prod' | 'install' | 'docs'>('resume');
  const [tempInstallTeam, setTempInstallTeam] = useState(lead.installationTeam || '');
  const [isTeamSaved, setIsTeamSaved] = useState(true);
  const [isSavingTeam, setIsSavingTeam] = useState(false);
  const [newDocName, setNewDocName] = useState('');
  const [newDocType, setNewDocType] = useState('Contract');
  const [isAddingDoc, setIsAddingDoc] = useState(false);
  const [newMaterial, setNewMaterial] = useState<Partial<Material>>({ name: '', supplier: '', cost: 0, status: 'Pending' });

  useEffect(() => { 
      setLocalLead(lead);
      setTempInstallTeam(lead.installationTeam || '');
      setIsTeamSaved(true);
  }, [lead]);

  const isValidDate = (d: any) => d instanceof Date && !isNaN(d.getTime());

  const formatToISO = (dateStr: string | undefined) => {
      if (!dateStr) return null;
      const d = new Date(dateStr);
      return isValidDate(d) ? d.toISOString() : null;
  };

  const formatDateForInput = (dateStr: string | undefined, length: number) => {
      if (!dateStr) return '';
      const d = new Date(dateStr);
      if (!isValidDate(d)) return '';
      try {
        return d.toISOString().slice(0, length);
      } catch (e) {
        return '';
      }
  };

  const syncToDB = async (updated: Lead) => {
      const payload: any = {
          materials: updated.materials,
          status: updated.status,
          documents: updated.documents,
          installation_date: formatToISO(updated.installationDate),
          visit_date: formatToISO(updated.visitDate),
          project_start: formatToISO(updated.projectStart),
          project_end: formatToISO(updated.projectEnd),
          installation_team: updated.installationTeam,
          service: updated.service,
          location: updated.location
      };
      await supabase.from('leads').update(payload).eq('id', updated.id);
  };

  const updateLocalAndParent = (updatedLead: Lead) => {
      setLocalLead(updatedLead);
      onUpdate(updatedLead);
      syncToDB(updatedLead);
  };

  const handleStageClick = (stageId: string) => {
      updateLocalAndParent({ ...localLead, status: stageId });
  };

  const handleSaveTeam = async () => {
      setIsSavingTeam(true);
      try {
          const valueToSave = tempInstallTeam.trim() === '' ? null : tempInstallTeam;
          let newStatus = localLead.status;
          if (localLead.installationDate && valueToSave && !localLead.status.includes('S3') && !localLead.status.includes('S4')) {
             newStatus = 'S3 Install';
          }
          const updatedLead = { ...localLead, installationTeam: valueToSave || undefined, status: newStatus };
          await supabase.from('leads').update({ installation_team: valueToSave, status: newStatus }).eq('id', localLead.id);
          setLocalLead(updatedLead);
          onUpdate(updatedLead);
          setIsTeamSaved(true);
      } catch (err: any) {
          console.error("Error saving team:", err);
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
     updateLocalAndParent({ ...localLead, materials: [...(localLead.materials || []), mat] });
     setNewMaterial({ name: '', supplier: '', cost: 0, status: 'Pending' });
  };

  const handleDeleteMaterial = (id: string) => {
      updateLocalAndParent({ ...localLead, materials: (localLead.materials || []).filter(m => m.id !== id) });
  };

  const handleAddDocument = () => {
      if(!newDocName) return;
      const doc: DocumentItem = { id: Math.random().toString(), name: newDocName, type: newDocType as any, date: new Date().toISOString(), size: '1.2 MB' };
      updateLocalAndParent({ ...localLead, documents: [...(localLead.documents || []), doc] });
      setNewDocName('');
      setIsAddingDoc(false);
  };

  const handleDeleteDocument = (id: string) => {
      updateLocalAndParent({ ...localLead, documents: (localLead.documents || []).filter(d => d.id !== id) });
  };

  const TabButton = ({ id, label, icon }: { id: typeof activeTab, label: string, icon: React.ReactNode }) => (
      <button 
        onClick={() => setActiveTab(id)} 
        className={`flex items-center gap-2 px-6 py-4 text-sm font-bold border-b-2 transition-all whitespace-nowrap
          ${activeTab === id 
            ? 'border-brand-orange text-brand-orange bg-orange-50/50' 
            : 'border-transparent text-gray-500 hover:text-gray-800 hover:bg-gray-50'}`}
      >
        {icon} 
        {label}
      </button>
  );

  // Milestone Progress Calculation
  const currentStage = PROJECT_STAGES.find(s => s.id === localLead.status);
  const currentIndex = currentStage ? currentStage.index : -1;

  return (
    <div className="max-w-6xl mx-auto p-4 lg:p-8 animate-in slide-in-from-bottom-4 duration-300 pb-32">
      {/* Page Header */}
      <div className="bg-[#fcfbf9] border border-beige-300 rounded-2xl p-6 mb-6 flex flex-col md:flex-row justify-between items-start md:items-center gap-4 shadow-sm">
          <div className="flex items-center gap-4">
              <button onClick={onBack} className="p-2 hover:bg-beige-200 rounded-full text-gray-400 hover:text-gray-700 transition-colors">
                  <ArrowLeft size={24}/>
              </button>
              <div>
                  <h1 className="text-2xl font-bold text-gray-900 leading-tight">{localLead.name}</h1>
                  <p className="text-sm text-gray-500 font-bold flex items-center gap-2 mt-0.5">
                      <Calendar size={14} /> 
                      {localLead.createdAt ? new Date(localLead.createdAt).toLocaleDateString() : 'N/A'} • {localLead.source}
                  </p>
              </div>
          </div>
          <div className="bg-white border border-beige-300 rounded-xl px-5 py-3 shadow-sm">
              <div className="text-[10px] text-gray-400 uppercase font-bold tracking-widest mb-1">{t.budget}</div>
              <div className="font-mono font-bold text-xl text-gray-900">${localLead.value?.toLocaleString() || '0'}</div>
          </div>
      </div>

      {/* Tabs Navigation */}
      <div className="bg-white border border-beige-300 rounded-xl overflow-hidden flex overflow-x-auto mb-6 shadow-sm no-scrollbar">
          <TabButton id="resume" label="Résumé" icon={<ClipboardList size={18}/>} />
          <TabButton id="preprod" label="Pré-Prod" icon={<FileText size={18}/>} />
          <TabButton id="prod" label="Production" icon={<Hammer size={18}/>} />
          <TabButton id="install" label="Installation" icon={<Truck size={18}/>} />
          <TabButton id="docs" label="Documents" icon={<Package size={18}/>} />
      </div>

      {/* Tab Content */}
      <div className="animate-in fade-in duration-300">
          {activeTab === 'resume' && (
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                  <div className="bg-[#fcfbf9] rounded-2xl p-6 border border-beige-300 shadow-sm">
                      <h3 className="font-bold text-gray-800 mb-6 flex items-center gap-2 border-b border-beige-200 pb-3">
                          <Phone size={18} className="text-brand-orange"/> {t.lead_info}
                      </h3>
                      <div className="space-y-6">
                          <div>
                              <label className="text-[10px] text-gray-400 font-bold uppercase tracking-widest mb-1 block">{t.phone}</label>
                              <div className="font-bold text-gray-800 text-lg">{localLead.phone || '-'}</div>
                          </div>
                          <div>
                              <label className="text-[10px] text-gray-400 font-bold uppercase tracking-widest mb-1 block">{t.email}</label>
                              <div className="font-bold text-gray-800 break-all">{localLead.email || '-'}</div>
                          </div>
                          <div>
                              <label className="text-[10px] text-gray-400 font-bold uppercase tracking-widest mb-1 block">{t.address}</label>
                              <div className="font-bold text-gray-800 flex items-start gap-2">
                                  <MapPin size={16} className="text-gray-400 shrink-0 mt-1" />
                                  {localLead.location || '-'}
                              </div>
                          </div>
                      </div>
                  </div>
                  <div className="lg:col-span-2 bg-[#fcfbf9] rounded-2xl p-6 border border-beige-300 shadow-sm">
                      <h3 className="font-bold text-gray-800 mb-8 flex items-center gap-2 border-b border-beige-200 pb-3">
                          <Hammer size={18} className="text-brand-orange"/> Jalons du Projet
                      </h3>
                      <div className="relative pt-4 pb-8 flex justify-between items-center px-4">
                           {/* Background Line */}
                           <div className="absolute top-1/2 left-10 right-10 h-1 bg-beige-300 -translate-y-[22px] z-0 rounded-full">
                               {/* Filled Progress Line */}
                               <div 
                                  className="h-full bg-brand-green transition-all duration-500 rounded-full"
                                  style={{ width: `${(currentIndex / (PROJECT_STAGES.length - 1)) * 100}%` }}
                               ></div>
                           </div>

                           {PROJECT_STAGES.map((stage) => {
                               const isReached = stage.index <= currentIndex;
                               return (
                                   <button 
                                      key={stage.id} 
                                      onClick={() => handleStageClick(stage.id)} 
                                      className="flex flex-col items-center gap-3 relative z-10 group"
                                   >
                                       <div className={`w-12 h-12 rounded-full flex items-center justify-center text-sm font-bold border-4 transition-all duration-300
                                          ${isReached 
                                            ? 'bg-brand-green border-brand-green text-white shadow-lg shadow-green-500/20' 
                                            : 'bg-white text-gray-400 border-beige-300 group-hover:border-brand-green/30'}`}
                                       >
                                           {isReached ? <Check size={20} strokeWidth={3} /> : stage.index}
                                       </div>
                                       <span className={`text-xs font-bold transition-colors duration-300 ${isReached ? 'text-brand-green' : 'text-gray-500'}`}>
                                           {stage.label}
                                       </span>
                                   </button>
                               );
                           })}
                      </div>
                  </div>
              </div>
          )}

          {activeTab === 'preprod' && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="bg-[#fcfbf9] rounded-2xl p-6 border border-beige-300 shadow-sm">
                      <h3 className="font-bold text-gray-800 mb-6 flex items-center gap-2 border-b border-beige-200 pb-3">
                          <Calendar size={18} className="text-brand-blue"/> Planification & Visites
                      </h3>
                      <div className="space-y-6">
                          <div>
                              <label className="text-[10px] text-gray-400 font-bold uppercase tracking-widest mb-1 block">Date de la Visite</label>
                              <input 
                                  type="datetime-local" 
                                  value={formatDateForInput(localLead.visitDate, 16)}
                                  onChange={e => updateLocalAndParent({...localLead, visitDate: e.target.value})}
                                  className="w-full bg-white border border-beige-300 rounded-xl px-4 py-3 font-bold text-gray-800 focus:outline-none focus:ring-2 focus:ring-brand-blue/20"
                              />
                          </div>
                          <div className="grid grid-cols-2 gap-4">
                              <div>
                                  <label className="text-[10px] text-gray-400 font-bold uppercase tracking-widest mb-1 block">Début Projet</label>
                                  <input 
                                      type="date" 
                                      value={formatDateForInput(localLead.projectStart, 10)}
                                      onChange={e => updateLocalAndParent({...localLead, projectStart: e.target.value})}
                                      className="w-full bg-white border border-beige-300 rounded-xl px-4 py-3 font-bold text-gray-800 focus:outline-none focus:ring-2 focus:ring-brand-blue/20"
                                  />
                              </div>
                              <div>
                                  <label className="text-[10px] text-gray-400 font-bold uppercase tracking-widest mb-1 block">Fin Estimée</label>
                                  <input 
                                      type="date" 
                                      value={formatDateForInput(localLead.projectEnd, 10)}
                                      onChange={e => updateLocalAndParent({...localLead, projectEnd: e.target.value})}
                                      className="w-full bg-white border border-beige-300 rounded-xl px-4 py-3 font-bold text-gray-800 focus:outline-none focus:ring-2 focus:ring-brand-blue/20"
                                  />
                              </div>
                          </div>
                      </div>
                  </div>
                  <div className="bg-[#fcfbf9] rounded-2xl p-6 border border-beige-300 shadow-sm">
                      <h3 className="font-bold text-gray-800 mb-6 flex items-center gap-2 border-b border-beige-200 pb-3">
                          <Package size={18} className="text-brand-blue"/> Spécifications
                      </h3>
                      <div className="space-y-6">
                          <div>
                              <label className="text-[10px] text-gray-400 font-bold uppercase tracking-widest mb-1 block">Type de Service / Produit</label>
                              <input 
                                  placeholder="ex: Cuisine sur mesure, Placard..."
                                  value={localLead.service || ''}
                                  onChange={e => updateLocalAndParent({...localLead, service: e.target.value})}
                                  className="w-full bg-white border border-beige-300 rounded-xl px-4 py-3 font-bold text-gray-800 focus:outline-none focus:ring-2 focus:ring-brand-blue/20"
                              />
                          </div>
                          <div>
                              <label className="text-[10px] text-gray-400 font-bold uppercase tracking-widest mb-1 block">Adresse du Chantier</label>
                              <textarea 
                                  rows={3}
                                  placeholder="Adresse complète..."
                                  value={localLead.location || ''}
                                  onChange={e => updateLocalAndParent({...localLead, location: e.target.value})}
                                  className="w-full bg-white border border-beige-300 rounded-xl px-4 py-3 font-bold text-gray-800 focus:outline-none focus:ring-2 focus:ring-brand-blue/20 resize-none"
                              />
                          </div>
                      </div>
                  </div>
              </div>
          )}

          {activeTab === 'prod' && (
              <div className="space-y-6">
                  <div className="bg-[#fcfbf9] rounded-2xl p-6 border border-beige-300 shadow-sm">
                      <div className="flex justify-between items-center mb-6 border-b border-beige-200 pb-4">
                          <h3 className="font-bold text-gray-800 flex items-center gap-2">
                              <ShoppingBag size={18} className="text-brand-purple"/> Matériaux & Fournitures
                          </h3>
                      </div>
                      
                      <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-8 bg-white p-4 rounded-xl border border-beige-200">
                          <div>
                              <label className="text-[10px] font-bold text-gray-400 uppercase tracking-widest mb-1 block">Nom</label>
                              <input 
                                  value={newMaterial.name || ''} 
                                  onChange={e => setNewMaterial({...newMaterial, name: e.target.value})}
                                  className="w-full border border-beige-300 rounded-lg p-2 text-sm font-bold bg-gray-50 focus:bg-white transition-all"
                              />
                          </div>
                          <div>
                              <label className="text-[10px] font-bold text-gray-400 uppercase tracking-widest mb-1 block">Fournisseur</label>
                              <input 
                                  value={newMaterial.supplier || ''} 
                                  onChange={e => setNewMaterial({...newMaterial, supplier: e.target.value})}
                                  className="w-full border border-beige-300 rounded-lg p-2 text-sm font-bold bg-gray-50 focus:bg-white transition-all"
                              />
                          </div>
                          <div>
                              <label className="text-[10px] font-bold text-gray-400 uppercase tracking-widest mb-1 block">Coût</label>
                              <input 
                                  type="number"
                                  value={newMaterial.cost || ''} 
                                  onChange={e => setNewMaterial({...newMaterial, cost: Number(e.target.value)})}
                                  className="w-full border border-beige-300 rounded-lg p-2 text-sm font-bold bg-gray-50 focus:bg-white transition-all"
                              />
                          </div>
                          <div className="flex items-end">
                              <button 
                                  onClick={handleAddMaterial}
                                  className="w-full bg-brand-orange text-white font-bold py-2 rounded-lg text-sm shadow-sm hover:bg-orange-700 transition-all flex items-center justify-center gap-2"
                              >
                                  <Plus size={16}/> Ajouter
                              </button>
                          </div>
                      </div>

                      <div className="overflow-x-auto">
                          <table className="w-full text-left">
                              <thead className="bg-gray-50 text-gray-500 font-bold border-b border-beige-200">
                                  <tr>
                                      <th className="px-4 py-3 text-xs uppercase tracking-widest">Matériel</th>
                                      <th className="px-4 py-3 text-xs uppercase tracking-widest">Fournisseur</th>
                                      <th className="px-4 py-3 text-xs uppercase tracking-widest">Coût</th>
                                      <th className="px-4 py-3 text-xs uppercase tracking-widest">Statut</th>
                                      <th className="px-4 py-3 text-right"></th>
                                  </tr>
                              </thead>
                              <tbody className="divide-y divide-gray-50">
                                  {(localLead.materials || []).length > 0 ? (localLead.materials || []).map(mat => (
                                      <tr key={mat.id} className="hover:bg-beige-50 transition-colors">
                                          <td className="px-4 py-4 font-bold text-gray-800">{mat.name}</td>
                                          <td className="px-4 py-4 text-gray-600 font-medium">{mat.supplier}</td>
                                          <td className="px-4 py-4 font-mono font-bold text-gray-900">${mat.cost?.toLocaleString()}</td>
                                          <td className="px-4 py-4">
                                              <span className={`px-2 py-1 rounded text-[10px] font-bold uppercase tracking-wider
                                                  ${mat.status === 'Received' ? 'bg-green-100 text-green-700' : 
                                                    mat.status === 'Ordered' ? 'bg-blue-100 text-blue-700' : 'bg-yellow-100 text-yellow-700'}
                                              `}>
                                                  {mat.status}
                                              </span>
                                          </td>
                                          <td className="px-4 py-4 text-right">
                                              <button onClick={() => handleDeleteMaterial(mat.id)} className="text-gray-300 hover:text-red-500 transition-colors">
                                                  <Trash2 size={16}/>
                                              </button>
                                          </td>
                                      </tr>
                                  )) : (
                                      <tr>
                                          <td colSpan={5} className="px-4 py-12 text-center text-gray-400 italic font-medium">Aucun matériel listé pour ce projet.</td>
                                      </tr>
                                  )}
                              </tbody>
                          </table>
                      </div>
                  </div>
              </div>
          )}

          {activeTab === 'install' && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="bg-[#fcfbf9] rounded-2xl p-6 border border-beige-300 shadow-sm">
                      <h3 className="font-bold text-gray-800 mb-6 flex items-center gap-2 border-b border-beige-200 pb-3">
                          <Truck size={18} className="text-brand-orange"/> Planification de la Pose
                      </h3>
                      <div className="space-y-6">
                          <div>
                              <label className="text-[10px] text-gray-400 font-bold uppercase tracking-widest mb-1 block">Date d'Installation</label>
                              <input 
                                  type="date" 
                                  value={formatDateForInput(localLead.installationDate, 10)}
                                  onChange={e => updateLocalAndParent({...localLead, installationDate: e.target.value})}
                                  className="w-full bg-white border border-beige-300 rounded-xl px-4 py-3 font-bold text-gray-800 focus:outline-none focus:ring-2 focus:ring-brand-orange/20"
                              />
                          </div>
                          <div>
                              <label className="text-[10px] text-gray-400 font-bold uppercase tracking-widest mb-1 block">Équipe Assignée</label>
                              <div className="flex gap-2">
                                  <div className="relative flex-1">
                                      <select 
                                          value={tempInstallTeam}
                                          onChange={e => { setTempInstallTeam(e.target.value); setIsTeamSaved(false); }}
                                          className="w-full bg-white border border-beige-300 rounded-xl px-4 py-3 font-bold text-gray-800 focus:outline-none focus:ring-2 focus:ring-brand-orange/20 appearance-none"
                                      >
                                          <option value="">Sélectionner une équipe...</option>
                                          {teamOptions.map(name => (
                                              <option key={name} value={name}>{name}</option>
                                          ))}
                                      </select>
                                      <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center px-4 text-gray-400">
                                          <ChevronDown size={18} />
                                      </div>
                                  </div>
                                  <button 
                                    onClick={handleSaveTeam}
                                    disabled={isTeamSaved || isSavingTeam}
                                    className={`px-4 rounded-xl font-bold flex items-center justify-center transition-all
                                        ${isTeamSaved ? 'bg-gray-100 text-gray-400' : 'bg-brand-orange text-white hover:bg-orange-700 shadow-sm'}`}
                                  >
                                      {isSavingTeam ? <Loader2 size={18} className="animate-spin"/> : <Check size={20}/>}
                                  </button>
                              </div>
                          </div>
                      </div>
                  </div>
                  <div className="bg-[#fcfbf9] rounded-2xl p-6 border border-beige-300 shadow-sm flex flex-col items-center justify-center text-center">
                       <div className="bg-orange-50 p-4 rounded-full text-brand-orange mb-4">
                           <UserCheck size={32} />
                       </div>
                       <h4 className="font-bold text-gray-800 mb-1">Prêt pour l'installation ?</h4>
                       <p className="text-sm text-gray-500 max-w-[240px] mb-6">Une fois l'équipe et la date fixées, le projet passera automatiquement à l'étape "Installation".</p>
                       <div className={`px-4 py-2 rounded-full text-xs font-bold uppercase tracking-widest
                            ${localLead.status === 'S3 Install' ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-400'}`}>
                           {localLead.status === 'S3 Install' ? 'En cours de pose' : 'En attente de planification'}
                       </div>
                  </div>
              </div>
          )}

          {activeTab === 'docs' && (
               <div className="bg-[#fcfbf9] rounded-2xl p-6 border border-beige-300 shadow-sm">
                   <div className="flex justify-between items-center mb-8 border-b border-beige-200 pb-4">
                       <h3 className="font-bold text-gray-800 flex items-center gap-2">
                           <Package size={18} className="text-brand-orange"/> {t.projects} Documents
                       </h3>
                       <button 
                          onClick={() => setIsAddingDoc(true)} 
                          className="bg-brand-orange text-white px-4 py-2 rounded-xl text-sm font-bold hover:bg-orange-700 transition-all shadow-sm flex items-center gap-2"
                       >
                          <Plus size={16}/> {t.edit}
                       </button>
                   </div>

                   {isAddingDoc && (
                       <div className="mb-8 bg-white p-6 rounded-2xl border border-brand-orange/20 shadow-md animate-in zoom-in-95 flex flex-col md:flex-row gap-4">
                           <div className="flex-1">
                               <label className="text-[10px] font-bold text-gray-400 uppercase tracking-widest mb-1 block">Nom du Document</label>
                               <input 
                                  placeholder="ex: Contrat de vente, Plan technique..." 
                                  value={newDocName} 
                                  onChange={e => setNewDocName(e.target.value)} 
                                  className="w-full border border-beige-300 p-2.5 rounded-xl text-sm bg-gray-50 text-gray-900 font-bold focus:bg-white" 
                               />
                           </div>
                           <div className="md:w-48">
                               <label className="text-[10px] font-bold text-gray-400 uppercase tracking-widest mb-1 block">Type</label>
                               <select 
                                  value={newDocType} 
                                  onChange={e => setNewDocType(e.target.value)} 
                                  className="w-full border border-beige-300 p-2.5 rounded-xl text-sm bg-gray-50 text-gray-900 font-bold focus:bg-white appearance-none"
                               >
                                   <option value="Contract">Contract</option>
                                   <option value="Plan">Plan</option>
                                   <option value="Image">Image</option>
                                   <option value="PDF">PDF</option>
                                   <option value="Other">Other</option>
                               </select>
                           </div>
                           <div className="flex items-end gap-2">
                               <button onClick={handleAddDocument} className="flex-1 md:flex-none bg-green-600 text-white px-6 py-2.5 rounded-xl text-sm font-bold hover:bg-green-700 transition-all shadow-sm">{t.save}</button>
                               <button onClick={() => setIsAddingDoc(false)} className="flex-1 md:flex-none bg-gray-100 text-gray-500 px-4 py-2.5 rounded-xl text-sm font-bold hover:bg-gray-200">{t.cancel}</button>
                           </div>
                       </div>
                   )}

                   <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                       {(localLead.documents || []).length > 0 ? (localLead.documents || []).map(doc => (
                           <div key={doc.id} className="bg-white p-4 rounded-xl border border-beige-200 flex items-center justify-between group hover:border-brand-orange/30 transition-all shadow-sm">
                               <div className="flex items-center gap-3">
                                   <div className="bg-beige-100 p-2.5 rounded-lg text-gray-500">
                                       {doc.type === 'Image' ? <ImageIcon size={20}/> : <FileText size={20}/>}
                                   </div>
                                   <div>
                                       <div className="text-sm font-bold text-gray-800 truncate max-w-[140px]">{doc.name}</div>
                                       <div className="text-[10px] font-bold text-gray-400 uppercase">{doc.type} • {doc.size || '1.2 MB'}</div>
                                   </div>
                               </div>
                               <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                                   <button className="p-2 text-gray-400 hover:text-brand-orange transition-colors">
                                       <Copy size={16}/>
                                   </button>
                                   <button onClick={() => handleDeleteDocument(doc.id)} className="p-2 text-gray-400 hover:text-red-500 transition-colors">
                                       <Trash2 size={16}/>
                                   </button>
                               </div>
                           </div>
                       )) : (
                           <div className="col-span-full py-16 text-center text-gray-400 italic font-medium flex flex-col items-center">
                               <Package size={48} className="text-beige-300 mb-4"/>
                               Aucun document importé.
                           </div>
                       )}
                   </div>
               </div>
          )}
      </div>
    </div>
  );
};
