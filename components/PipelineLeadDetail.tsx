
import React, { useState, useRef } from 'react';
import { 
  ArrowLeft, Edit2, Phone, MessageSquare, Mail, 
  ChevronDown, ChevronUp, Calendar, Trash2, Save,
  Clock, DollarSign, Image as ImageIcon, FileText, Check, Plus, Copy, X, Upload, Loader2,
  Activity, TrendingUp, Package, Camera, Layout, Wand2, Calculator, Info, BookOpen
} from 'lucide-react';
import { Lead, LeadStatus, Priority, Note, Photo, ActivityItem } from '../types';
import { supabase } from '../services/supabaseClient';
import { EstimatorModal } from './EstimatorModal';
import { timeAgo } from '../utils';
import { Toast, ToastType } from './Toast';
import { ConfirmModal } from './ConfirmModal';

interface PipelineDetailProps {
  lead: Lead;
  onBack: () => void;
  onUpdate: (updatedLead: Lead) => void;
  onDelete: (id: string) => void;
  t: any;
}

export const PipelineLeadDetail: React.FC<PipelineDetailProps> = ({ lead, onBack, onUpdate, onDelete, t }) => {
  const [localLead, setLocalLead] = useState<Lead>(lead);
  const [isEditingName, setIsEditingName] = useState(false);
  const [isEstimatorOpen, setIsEstimatorOpen] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  
  const crmTitle = localStorage.getItem('crm_title') || 'Victovis CRM';
  const crmSubtitle = localStorage.getItem('crm_subtitle') || 'Cabinetry & Renovation';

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
  }>({
    isOpen: false,
    title: '',
    message: '',
    onConfirm: () => {}
  });

  const showToast = (message: string, type: ToastType = 'success') => {
    setToast({ message, type, isVisible: true });
  };

  const [editingField, setEditingField] = useState<string | null>(null);
  const [tempFieldValue, setTempFieldValue] = useState('');
  const [newNote, setNewNote] = useState('');
  const [savingNote, setSavingNote] = useState(false);

  const [sectionsOpen, setSectionsOpen] = useState({
      info: true,
      financials: true,
      playbook: false,
      notes: true,
      photos: true,
      activity: false
  });

  const toggleSection = (key: keyof typeof sectionsOpen) => {
      setSectionsOpen(prev => ({ ...prev, [key]: !prev[key] }));
  };

  const fileInputRef = useRef<HTMLInputElement>(null);

  const statuses: LeadStatus[] = ['New', 'Connected', 'Qualified', 'Quoted', 'Converted', 'Lost', 'Disqualified'];
  const priorities: Priority[] = ['Low', 'Medium', 'High'];

  const isValidDate = (d: any) => d instanceof Date && !isNaN(d.getTime());

  const persistLead = async (updatedLead: Lead, silent = false) => {
    setIsSaving(true);
    setLocalLead(updatedLead);
    onUpdate(updatedLead);
    
    try {
      let followUpISO = null;
      if (updatedLead.nextFollowUp) {
          const d = new Date(updatedLead.nextFollowUp);
          if (isValidDate(d)) followUpISO = d.toISOString();
      }

      const { error } = await supabase
        .from('leads')
        .update({
          name: updatedLead.name,
          status: updatedLead.status,
          priority: updatedLead.priority,
          next_follow_up: followUpISO,
          notes_list: updatedLead.notesList,
          photos: updatedLead.photos,
          quoted_value: updatedLead.quotedValue,
          job_value: updatedLead.jobValue,
          phone: updatedLead.phone,
          email: updatedLead.email,
          location: updatedLead.location,
          source: updatedLead.source,
          service: updatedLead.service,
          timeline: updatedLead.timeline,
          budget: updatedLead.budget,
          address: updatedLead.address,
          call_attempts: updatedLead.callAttempts 
        })
        .eq('id', updatedLead.id);

      if (error) throw error;
      if (!silent) showToast("Saved!", "success");
    } catch (err) {
      console.error('Error saving lead:', err);
    } finally {
      setIsSaving(false);
    }
  };

  const handleStatusChange = (newStatus: LeadStatus) => {
      const updated = { ...localLead, status: newStatus };
      persistLead(updated, true);
  };

  const handlePriorityChange = (newPriority: Priority) => {
      const updated = { ...localLead, priority: newPriority };
      persistLead(updated, true);
  };

  const handleCallClick = () => {
      const currentAttempts = localLead.callAttempts || 0;
      const updated = { ...localLead, callAttempts: currentAttempts + 1 };
      persistLead(updated, true);
      // Initiate phone call
      window.location.href = `tel:${localLead.phone}`;
  };

  const startEditing = (field: string, value: any) => {
      setEditingField(field);
      setTempFieldValue(value === null || value === undefined ? '' : String(value));
  };

  const saveField = async () => {
      if (!editingField) return;
      let finalValue: any = tempFieldValue;
      if (['budget', 'quotedValue', 'jobValue'].includes(editingField)) {
          finalValue = parseFloat(tempFieldValue) || 0;
      }
      const updated = { ...localLead, [editingField]: finalValue };
      await persistLead(updated, false);
      setEditingField(null);
  };

  const handleAddNote = async () => {
      if (!newNote.trim()) return;
      setSavingNote(true);
      const note: Note = {
          id: Math.random().toString(),
          text: newNote,
          date: new Date().toISOString(),
          author: 'User'
      };
      const currentNotes = localLead.notesList || [];
      const updatedNotes = [note, ...currentNotes];
      await persistLead({ ...localLead, notesList: updatedNotes }, true);
      setNewNote('');
      setSavingNote(false);
  };

  const getFollowUpValue = () => {
      if (!localLead.nextFollowUp) return '';
      const d = new Date(localLead.nextFollowUp);
      if (!isValidDate(d)) return '';
      try {
          return d.toISOString().slice(0, 16);
      } catch (e) {
          return '';
      }
  };

  const handleEstimateGenerated = (data: any) => {
      const updated = { ...localLead, quotedValue: data.amount };
      persistLead(updated);
      showToast("Estimate saved to Quoted Value!", "success");
  };

  const statusColors: any = {
      'New': 'bg-brand-blue text-white',
      'Connected': 'bg-brand-yellow text-white',
      'Qualified': 'bg-brand-purple text-white',
      'Quoted': 'bg-brand-cyan text-white',
      'Converted': 'bg-brand-green text-white',
      'Lost': 'bg-gray-500 text-white',
      'Disqualified': 'bg-brand-red text-white'
  };

  const priorityColors: any = {
      'Low': 'bg-gray-400 text-white',
      'Medium': 'bg-blue-500 text-white',
      'High': 'bg-red-600 text-white'
  };

  // Fixed: Made children optional to prevent TypeScript errors in JSX usage
  const AccordionSection = ({ 
    id, 
    title, 
    icon, 
    isOpen, 
    children 
  }: { 
    id: keyof typeof sectionsOpen, 
    title: string, 
    icon: React.ReactNode, 
    isOpen: boolean, 
    children?: React.ReactNode 
  }) => (
    <div className="bg-[#fcfbf9] rounded-2xl border border-beige-300 overflow-hidden mb-5 shadow-sm">
        <button 
          onClick={() => toggleSection(id)} 
          className="w-full flex justify-between items-center p-5 hover:bg-beige-50 transition-colors"
        >
            <h3 className="font-bold text-gray-800 flex items-center gap-2">
              {icon}
              {title}
            </h3>
            {isOpen ? <ChevronUp size={20} className="text-gray-400"/> : <ChevronDown size={20} className="text-gray-400"/>}
        </button>
        {isOpen && (
            <div className="p-6 border-t border-beige-300 bg-white animate-in slide-in-from-top-2 duration-300">
                {children}
            </div>
        )}
    </div>
  );

  return (
    <div className="max-w-5xl mx-auto p-6 lg:p-10 animate-in fade-in slide-in-from-bottom-4 pb-32">
      <div className="flex items-center gap-6 mb-8">
        <button onClick={onBack} className="p-2.5 hover:bg-beige-300 rounded-full transition-colors text-gray-500 hover:text-gray-800">
            <ArrowLeft size={24}/>
        </button>
        <div className="flex-1">
            <div className="flex items-center gap-3">
                {isEditingName ? (
                    <div className="flex items-center gap-2">
                        <input 
                            value={localLead.name} 
                            onChange={(e) => setLocalLead({...localLead, name: e.target.value})}
                            className="text-4xl font-bold text-gray-900 bg-white border-b-4 border-brand-orange focus:outline-none rounded-t-lg px-2"
                            autoFocus
                        />
                        <button onClick={() => { persistLead(localLead); setIsEditingName(false); }} className="bg-green-100 p-2 rounded-xl text-green-700 hover:bg-green-200"><Check size={24}/></button>
                    </div>
                ) : (
                    <h1 className="text-4xl font-bold text-gray-900 leading-tight">{localLead.name}</h1>
                )}
                {!isEditingName && (
                    <button onClick={() => setIsEditingName(true)} className="text-gray-300 hover:text-gray-600 transition-colors">
                        <Edit2 size={20} />
                    </button>
                )}
                <button 
                  onClick={() => setIsEstimatorOpen(true)}
                  className="ml-4 bg-orange-100 text-brand-orange px-3 py-1.5 rounded-xl text-xs font-bold hover:bg-brand-orange hover:text-white transition-all flex items-center gap-2"
                >
                  <Wand2 size={14} /> Assist. Estimation
                </button>
                {isSaving && <Loader2 className="animate-spin text-brand-orange ml-2" size={20} />}
            </div>
            
            <div className="flex gap-3 mt-4">
                <div className="relative">
                    <select 
                        value={localLead.status}
                        onChange={(e) => handleStatusChange(e.target.value as LeadStatus)}
                        className={`appearance-none pl-4 pr-10 py-1.5 rounded-xl text-xs font-bold cursor-pointer transition-all shadow-sm ${statusColors[localLead.status] || 'bg-gray-500 text-white'}`}
                    >
                        {statuses.map(s => <option key={s} value={s} className="text-gray-800">{s}</option>)}
                    </select>
                    <ChevronDown size={14} className="absolute right-3 top-1/2 -translate-y-1/2 text-white/80 pointer-events-none"/>
                </div>

                <div className="relative">
                    <select 
                        value={localLead.priority}
                        onChange={(e) => handlePriorityChange(e.target.value as Priority)}
                        className={`appearance-none pl-4 pr-10 py-1.5 rounded-xl text-xs font-bold cursor-pointer transition-all shadow-sm ${priorityColors[localLead.priority]}`}
                    >
                        {priorities.map(p => <option key={p} value={p} className="text-gray-800">{p}</option>)}
                    </select>
                    <ChevronDown size={14} className="absolute right-3 top-1/2 -translate-y-1/2 text-white/80 pointer-events-none"/>
                </div>
            </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-5 mb-8">
          <div className="bg-white hover:bg-[#fcfbf9] border border-beige-300 rounded-2xl p-6 flex flex-col items-center justify-center gap-3 transition-all hover:shadow-lg group shadow-sm relative">
              <button 
                onClick={handleCallClick}
                className="flex flex-col items-center gap-3 w-full outline-none focus:ring-2 focus:ring-brand-blue/20 rounded-xl"
              >
                <div className="bg-blue-50 p-4 rounded-full text-brand-blue group-hover:scale-110 transition-transform"><Phone size={28} /></div>
                <span className="font-bold text-gray-800 text-lg">Appeler</span>
              </button>
              <div className="flex gap-1.5 mt-2">
                  {[1, 2, 3, 4, 5].map(num => (
                      <div 
                        key={num} 
                        className={`w-3 h-3 rounded-full transition-all ${num <= (localLead.callAttempts || 0) ? 'bg-brand-blue' : 'bg-gray-200'}`} 
                        title={num <= (localLead.callAttempts || 0) ? `Tentative ${num} effectuée` : ''}
                      />
                  ))}
              </div>
              <div className="text-[10px] text-gray-400 font-bold uppercase mt-1 tracking-widest">Tentatives de contact</div>
          </div>
          <a href={`sms:${localLead.phone}`} className="bg-white hover:bg-[#fcfbf9] border border-beige-300 rounded-2xl p-7 flex flex-col items-center justify-center gap-3 transition-all hover:shadow-lg group shadow-sm">
              <div className="bg-purple-50 p-4 rounded-full text-brand-purple group-hover:scale-110 transition-transform"><MessageSquare size={28} /></div>
              <span className="font-bold text-gray-800 text-lg">SMS</span>
          </a>
          <a href={`mailto:${localLead.email}`} className="bg-white hover:bg-[#fcfbf9] border border-beige-300 rounded-2xl p-7 flex flex-col items-center justify-center gap-3 transition-all hover:shadow-lg group shadow-sm">
              <div className="bg-orange-50 p-4 rounded-full text-brand-orange group-hover:scale-110 transition-transform"><Mail size={28} /></div>
              <span className="font-bold text-gray-800 text-lg">Email</span>
          </a>
      </div>

      <div className="bg-[#fcfbf9] rounded-2xl border border-beige-300 p-8 mb-8 shadow-sm">
          <h3 className="text-xl font-bold text-gray-800 mb-6 flex items-center gap-2"><Clock size={22} className="text-brand-orange" /> {t.next_follow_up}</h3>
          <div className="flex flex-col md:flex-row items-center gap-4">
              <div className="flex items-center gap-3 bg-white px-5 py-4 rounded-2xl border border-beige-300 w-full md:flex-1 shadow-inner">
                   <Calendar size={20} className="text-gray-400"/>
                   <input 
                      type="datetime-local" 
                      value={getFollowUpValue()}
                      onChange={(e) => setLocalLead({...localLead, nextFollowUp: e.target.value})}
                      className="bg-transparent border-none text-base text-gray-800 focus:outline-none font-bold flex-1"
                   />
              </div>
              <div className="flex gap-3 w-full md:w-auto">
                  <button onClick={() => persistLead(localLead)} className="flex-1 md:px-10 bg-brand-orange text-white py-4 rounded-2xl font-bold shadow-lg shadow-orange-500/20 hover:bg-orange-700 transition-all">Enregistrer</button>
                  <button onClick={() => { const updated = {...localLead, nextFollowUp: ''}; setLocalLead(updated); persistLead(updated); }} className="px-6 bg-beige-200 text-gray-600 py-4 rounded-2xl font-bold hover:bg-beige-300 transition-all">Effacer</button>
              </div>
          </div>
      </div>

      <div className="space-y-5">
          <AccordionSection id="info" title={t.lead_info} icon={<FileText size={20} className="text-brand-orange" />} isOpen={sectionsOpen.info}>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-y-4 gap-x-10">
                  {[
                      { label: t.phone, key: 'phone', val: localLead.phone },
                      { label: t.email, key: 'email', val: localLead.email },
                      { label: t.city, key: 'location', val: localLead.location },
                      { label: t.source, key: 'source', val: localLead.source || 'Manual' },
                      { label: t.service, key: 'service', val: localLead.service },
                      { label: t.timeline, key: 'timeline', val: localLead.timeline },
                      { label: t.budget, key: 'budget', val: localLead.budget },
                      { label: t.address, key: 'address', val: localLead.address }
                  ].map((field) => (
                      <div key={field.key} className="relative group">
                        {editingField === field.key ? (
                            <div className="py-2 flex items-center gap-2">
                                <input value={tempFieldValue} onChange={(e) => setTempFieldValue(e.target.value)} className="bg-beige-50 border-2 border-brand-orange rounded-xl px-4 py-2.5 text-sm font-bold text-gray-800 w-full focus:outline-none" autoFocus />
                                <button onClick={saveField} className="bg-brand-orange text-white p-2.5 rounded-xl"><Check size={20}/></button>
                                <button onClick={() => setEditingField(null)} className="bg-gray-100 text-gray-500 p-2.5 rounded-xl"><X size={20}/></button>
                            </div>
                        ) : (
                            <div onClick={() => startEditing(field.key, field.val)} className="flex items-center justify-between p-4 rounded-2xl hover:bg-beige-50 cursor-pointer transition-colors border border-transparent hover:border-beige-200">
                                <div>
                                    <span className="text-[10px] font-bold text-gray-400 uppercase tracking-widest block mb-1">{field.label}</span>
                                    <span className={`text-base font-bold ${!field.val ? 'text-gray-300 italic' : 'text-gray-800'}`}>{field.val || 'N/A'}</span>
                                </div>
                                <Edit2 size={16} className="text-brand-orange opacity-60 hover:opacity-100 transition-opacity" />
                            </div>
                        )}
                      </div>
                  ))}
              </div>
          </AccordionSection>

          <AccordionSection id="playbook" title="Playbook Vente & Scripts" icon={<BookOpen size={20} className="text-brand-purple" />} isOpen={sectionsOpen.playbook}>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="bg-purple-50 p-5 rounded-2xl border border-purple-100">
                      <h4 className="font-bold text-purple-900 mb-3 flex items-center gap-2"><Phone size={16}/> Script d'Appel</h4>
                      <div className="text-sm text-purple-800/80 italic leading-relaxed mb-4">
                        "Bonjour {localLead.name}, je vous contacte suite à votre demande pour {localLead.service || 'votre projet'}. Nous sommes spécialisés dans {crmSubtitle}... Avez-vous 2 minutes pour discuter de vos délais ?"
                      </div>
                      <button onClick={() => { navigator.clipboard.writeText(`Bonjour ${localLead.name}, je vous contacte suite à votre demande pour ${localLead.service || 'votre projet'}.`); showToast("Copié !", "success"); }} className="bg-white text-purple-700 px-4 py-2 rounded-xl text-xs font-bold shadow-sm hover:shadow-md transition-all flex items-center gap-2">
                        <Copy size={14}/> Copier Script
                      </button>
                  </div>
                  <div className="bg-orange-50 p-5 rounded-2xl border border-orange-100">
                      <h4 className="font-bold text-orange-900 mb-3 flex items-center gap-2"><MessageSquare size={16}/> Script SMS</h4>
                      <div className="text-sm text-orange-800/80 italic leading-relaxed mb-4">
                        "Bonjour {localLead.name}, c'est l'équipe de {crmTitle}. J'ai essayé de vous joindre pour votre projet. Quand seriez-vous disponible pour un court appel ?"
                      </div>
                      <button onClick={() => { navigator.clipboard.writeText(`Bonjour ${localLead.name}, c'est l'équipe de ${crmTitle}. J'ai essayé de vous joindre pour votre projet.`); showToast("Copié !", "success"); }} className="bg-white text-orange-700 px-4 py-2 rounded-xl text-xs font-bold shadow-sm hover:shadow-md transition-all flex items-center gap-2">
                        <Copy size={14}/> Copier SMS
                      </button>
                  </div>
              </div>
          </AccordionSection>

          <AccordionSection id="financials" title="Finance & Opportunité" icon={<TrendingUp size={20} className="text-brand-green" />} isOpen={sectionsOpen.financials}>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  {[
                      { label: 'Valeur Devis (Quoted)', key: 'quotedValue', val: localLead.quotedValue },
                      { label: 'Valeur Projet (Job)', key: 'jobValue', val: localLead.jobValue }
                  ].map(field => (
                    <div key={field.key} className="bg-beige-50 rounded-2xl p-5 border border-beige-200">
                        {editingField === field.key ? (
                            <div className="flex items-center gap-2">
                                <div className="relative flex-1">
                                    <DollarSign size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
                                    <input type="number" value={tempFieldValue} onChange={e => setTempFieldValue(e.target.value)} className="w-full bg-white border-2 border-brand-orange rounded-xl pl-9 pr-4 py-3 font-bold text-gray-800 outline-none" autoFocus />
                                </div>
                                <button onClick={saveField} className="bg-brand-orange text-white p-3 rounded-xl"><Check size={20}/></button>
                            </div>
                        ) : (
                            <div onClick={() => startEditing(field.key, field.val)} className="flex justify-between items-center cursor-pointer group">
                                <div>
                                    <div className="text-[10px] font-bold text-gray-400 uppercase tracking-widest mb-1">{field.label}</div>
                                    <div className="text-2xl font-bold text-gray-900">${(field.val || 0).toLocaleString()}</div>
                                </div>
                                <div className="p-3 bg-white rounded-xl text-brand-orange border border-beige-300 opacity-60 group-hover:opacity-100 transition-opacity"><Edit2 size={18}/></div>
                            </div>
                        )}
                    </div>
                  ))}
              </div>
          </AccordionSection>

          <AccordionSection id="notes" title={t.notes} icon={<MessageSquare size={20} className="text-brand-blue" />} isOpen={sectionsOpen.notes}>
              <div className="space-y-5">
                  <div className="bg-beige-50 p-5 rounded-2xl border border-beige-200">
                      <textarea 
                        placeholder="Écrire une nouvelle note..." 
                        value={newNote} 
                        onChange={(e) => setNewNote(e.target.value)} 
                        className="w-full bg-transparent border-none focus:outline-none text-base text-gray-800 font-bold resize-none min-h-[100px]" 
                      />
                      <div className="flex justify-end mt-3">
                          <button 
                            onClick={handleAddNote} 
                            disabled={savingNote || !newNote.trim()}
                            className="bg-brand-orange text-white px-8 py-2.5 rounded-xl font-bold shadow-md hover:bg-orange-700 transition-all disabled:opacity-50"
                          >
                              {savingNote ? <Loader2 className="animate-spin" size={18}/> : "Publier"}
                          </button>
                      </div>
                  </div>
                  <div className="space-y-4">
                      {localLead.notesList && localLead.notesList.map(note => (
                          <div key={note.id} className="bg-white p-5 rounded-2xl border border-beige-200 shadow-sm relative group">
                              <p className="text-base text-gray-800 font-bold whitespace-pre-wrap leading-relaxed">{note.text}</p>
                              <div className="flex items-center gap-3 mt-4 text-[11px] text-gray-400 font-bold border-t border-beige-50 pt-3">
                                  <Clock size={12} /> {note.date ? new Date(note.date).toLocaleString() : 'N/A'} • {note.author || 'User'}
                              </div>
                          </div>
                      ))}
                      {(!localLead.notesList || localLead.notesList.length === 0) && (
                          <div className="text-center py-10 text-gray-400 font-medium italic">Aucune note pour le moment.</div>
                      )}
                  </div>
              </div>
          </AccordionSection>

          <AccordionSection id="photos" title="Photos & Documents" icon={<Camera size={20} className="text-brand-purple" />} isOpen={sectionsOpen.photos}>
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4">
                  <button onClick={() => fileInputRef.current?.click()} className="aspect-square bg-beige-50 border-2 border-dashed border-beige-300 rounded-2xl flex flex-col items-center justify-center gap-2 text-gray-400 hover:border-brand-orange hover:text-brand-orange transition-all group">
                      <div className="p-3 bg-white rounded-full group-hover:scale-110 transition-transform"><Plus size={24}/></div>
                      <span className="text-xs font-bold uppercase tracking-widest">Ajouter</span>
                  </button>
                  {localLead.photos && localLead.photos.map(photo => (
                      <div key={photo.id} className="aspect-square bg-gray-100 rounded-2xl overflow-hidden relative group">
                          <img src={photo.url} alt={photo.name} className="w-full h-full object-cover" />
                          <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-3">
                              <button className="p-2 bg-white rounded-lg text-gray-800"><Copy size={16}/></button>
                              <button className="p-2 bg-red-500 rounded-lg text-white"><Trash2 size={16}/></button>
                          </div>
                      </div>
                  ))}
              </div>
              <input type="file" ref={fileInputRef} className="hidden" accept="image/*" multiple />
          </AccordionSection>

          <AccordionSection id="activity" title="Journal d'Activité" icon={<Activity size={20} className="text-gray-500" />} isOpen={sectionsOpen.activity}>
              <div className="relative pl-8 space-y-8 before:absolute before:left-[11px] before:top-2 before:bottom-2 before:w-0.5 before:bg-beige-200">
                  {localLead.activityLog && localLead.activityLog.map((item: ActivityItem) => (
                      <div key={item.id} className="relative">
                          <div className={`absolute -left-[31px] p-1.5 rounded-full border-2 border-white shadow-sm
                              ${item.type === 'status' ? 'bg-brand-blue' : 
                                item.type === 'call' ? 'bg-brand-orange' : 
                                item.type === 'email' ? 'bg-brand-purple' : 'bg-gray-400'} text-white
                          `}>
                              {item.type === 'status' ? <Layout size={12}/> : 
                               item.type === 'call' ? <Phone size={12}/> : 
                               item.type === 'email' ? <Mail size={12}/> : <Check size={12}/>}
                          </div>
                          <div className="font-bold text-gray-800 text-sm">{item.title}</div>
                          {item.description && <div className="text-xs text-gray-500 mt-1">{item.description}</div>}
                          <div className="text-[10px] text-gray-400 mt-1 font-bold">{timeAgo(item.date)}</div>
                      </div>
                  ))}
                  {(!localLead.activityLog || localLead.activityLog.length === 0) && (
                      <div className="text-center py-5 text-gray-400 italic">L'historique est vide.</div>
                  )}
              </div>
          </AccordionSection>
      </div>

      <div className="mt-12 flex justify-center">
          <button 
            onClick={() => {
                setConfirmModal({
                    isOpen: true,
                    title: 'Supprimer ce Lead ?',
                    message: 'Cette action est irréversible. Toutes les notes et fichiers associés seront perdus.',
                    onConfirm: async () => {
                        await supabase.from('leads').delete().eq('id', localLead.id);
                        onDelete(localLead.id);
                        onBack();
                    }
                });
            }} 
            className="flex items-center gap-2 text-red-400 hover:text-red-600 font-bold transition-colors py-4 px-8 rounded-2xl hover:bg-red-50"
          >
              <Trash2 size={20}/>
              {t.delete} Définitivement
          </button>
      </div>

      <EstimatorModal 
          isOpen={isEstimatorOpen} 
          onClose={() => setIsEstimatorOpen(false)} 
          onGenerate={handleEstimateGenerated} 
      />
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
      <Toast isVisible={toast.isVisible} message={toast.message} type={toast.type} onClose={() => setToast({...toast, isVisible: false})} />
    </div>
  );
};
