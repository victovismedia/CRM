
import React, { useState, useRef } from 'react';
import { 
  ArrowLeft, Edit2, Phone, MessageSquare, Mail, 
  ChevronDown, ChevronUp, Calendar, Trash2, Save,
  Clock, DollarSign, Image as ImageIcon, FileText, Check, Plus, Copy, X, Upload
} from 'lucide-react';
import { Lead, LeadStatus, Priority, Note, Photo } from '../types';
import { supabase } from '../services/supabaseClient';
import { EstimatorModal } from './EstimatorModal';
import { timeAgo } from '../utils';

interface PipelineDetailProps {
  lead: Lead;
  onBack: () => void;
  onUpdate: (updatedLead: Lead) => void;
  onDelete: (id: string) => void;
}

export const PipelineLeadDetail: React.FC<PipelineDetailProps> = ({ lead, onBack, onUpdate, onDelete }) => {
  const [localLead, setLocalLead] = useState<Lead>(lead);
  const [isEditingName, setIsEditingName] = useState(false);
  const [isEstimatorOpen, setIsEstimatorOpen] = useState(false);
  
  // Inline Edit State for Lead Info
  const [editingField, setEditingField] = useState<string | null>(null);
  const [tempFieldValue, setTempFieldValue] = useState('');

  // Financial Edit State
  const [editingFinancial, setEditingFinancial] = useState<'quoted' | 'job' | null>(null);
  const [tempFinancialValue, setTempFinancialValue] = useState('');

  // File Upload Ref
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Accordion states
  const [sectionsOpen, setSectionsOpen] = useState({
      info: true,
      estimator: true,
      financials: true,
      notes: true,
      photos: true,
      activity: false,
      phonePlaybook: true,
      smsPlaybook: true
  });

  const toggleSection = (key: keyof typeof sectionsOpen) => {
      setSectionsOpen(prev => ({ ...prev, [key]: !prev[key] }));
  };

  // Note State
  const [newNote, setNewNote] = useState('');
  const [savingNote, setSavingNote] = useState(false);

  const statuses: LeadStatus[] = ['New', 'Connected', 'Qualified', 'Quoted', 'Converted', 'Lost', 'Disqualified'];
  const priorities: Priority[] = ['Low', 'Medium', 'High'];

  // --- DATABASE HELPERS ---

  const persistLead = async (updatedLead: Lead) => {
    setLocalLead(updatedLead);
    onUpdate(updatedLead);
    
    const { error } = await supabase
      .from('leads')
      .update({
        name: updatedLead.name,
        status: updatedLead.status,
        priority: updatedLead.priority,
        next_follow_up: updatedLead.nextFollowUp ? new Date(updatedLead.nextFollowUp).toISOString() : null,
        notes_list: updatedLead.notesList,
        photos: updatedLead.photos,
        quoted_value: updatedLead.quotedValue,
        job_value: updatedLead.jobValue,
        phone: updatedLead.phone,
        email: updatedLead.email,
        location: updatedLead.location, // maps to city
        source: updatedLead.source,
        service: updatedLead.service,
        timeline: updatedLead.timeline,
        budget: updatedLead.budget,
        address: updatedLead.address,
        call_attempts: updatedLead.callAttempts // Added persistence for call attempts
      })
      .eq('id', updatedLead.id);

    if (error) {
      console.error('Error saving lead:', error);
      alert('Error saving changes. Please check console.');
    }
  };

  // --- HANDLERS ---

  const handleStatusChange = (newStatus: LeadStatus) => {
      const updated = { ...localLead, status: newStatus };
      persistLead(updated);
  };

  const handlePriorityChange = (newPriority: Priority) => {
      const updated = { ...localLead, priority: newPriority };
      persistLead(updated);
  };

  const handleNameSave = () => {
      persistLead(localLead);
      setIsEditingName(false);
  };

  const handleSetFollowUp = (hoursToAdd: number) => {
    const date = new Date();
    date.setHours(date.getHours() + hoursToAdd);
    const updated = { ...localLead, nextFollowUp: date.toISOString().slice(0, 16) };
    persistLead(updated);
  };

  const handleFollowUpDateChange = (e: React.ChangeEvent<HTMLInputElement>) => {
      const updated = { ...localLead, nextFollowUp: e.target.value };
      setLocalLead(updated); // Just local state until save
  };

  const saveFollowUp = () => {
      persistLead(localLead);
      alert('Follow-up saved!');
  };

  const clearFollowUp = () => {
      if(window.confirm("Clear the next follow-up date?")) {
           const { nextFollowUp, ...rest } = localLead; 
           const cleared = { ...localLead, nextFollowUp: undefined }; 
           persistLead(cleared as Lead);
      }
  };

  const handleCallAttemptClick = (attemptNumber: number) => {
      // Toggle logic: if clicking the current number, it stays same (or could toggle off, but standard is set to X)
      // If clicking a lower number, it reduces.
      
      const newAttempts = attemptNumber;
      let newStatus = localLead.status;

      // Automation: If moving from 0 to 1+ attempts, and status is New, move to Connected
      if ((localLead.callAttempts || 0) === 0 && newAttempts > 0 && localLead.status === 'New') {
          newStatus = 'Connected';
      }

      const updated = { 
          ...localLead, 
          callAttempts: newAttempts,
          status: newStatus
      };
      persistLead(updated);
  };

  const handleDeleteLead = async () => {
      if (window.confirm('Are you sure you want to delete this lead PERMANENTLY?')) {
          await supabase.from('leads').delete().eq('id', localLead.id);
          onDelete(localLead.id);
      }
  };

  // --- INFO EDITING ---
  const startEditing = (field: string, value: string) => {
      setEditingField(field);
      setTempFieldValue(value || '');
  };

  const saveField = () => {
      if (!editingField) return;
      const updated = { ...localLead, [editingField]: tempFieldValue };
      // Special case for location -> maps to 'location' in DB but UI calls it City sometimes
      if (editingField === 'location') updated.location = tempFieldValue;
      
      persistLead(updated);
      setEditingField(null);
  };

  // --- FINANCIAL EDITING ---
  const startEditingFinancial = (type: 'quoted' | 'job') => {
      setEditingFinancial(type);
      const val = type === 'quoted' ? localLead.quotedValue : localLead.jobValue;
      setTempFinancialValue(val ? val.toString() : '');
  };

  const saveFinancial = () => {
      const numVal = parseFloat(tempFinancialValue);
      const valToSave = isNaN(numVal) ? 0 : numVal;
      
      let updated = { ...localLead };
      if (editingFinancial === 'quoted') updated.quotedValue = valToSave;
      if (editingFinancial === 'job') updated.jobValue = valToSave;
      
      persistLead(updated);
      setEditingFinancial(null);
  };

  // --- NOTES ---
  const handleAddNote = async () => {
      if (!newNote.trim()) return;
      setSavingNote(true);
      const note: Note = {
          id: Math.random().toString(),
          text: newNote,
          date: new Date().toISOString(),
          author: 'Admin' // In real app, use user.email
      };
      const updatedNotes = [note, ...(localLead.notesList || [])];
      
      await persistLead({ ...localLead, notesList: updatedNotes });
      setNewNote('');
      setSavingNote(false);
  };

  // --- PHOTOS ---
  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
      if (e.target.files && e.target.files[0]) {
          const file = e.target.files[0];
          
          const reader = new FileReader();
          reader.onload = async (event) => {
             const base64 = event.target?.result as string;
             
             const newPhoto: Photo = {
                 id: Math.random().toString(),
                 name: file.name,
                 url: base64.length < 1000000 ? base64 : 'https://via.placeholder.com/150?text=Large+File', 
                 date: new Date().toISOString(),
                 type: file.type
             };
             
             const updatedPhotos = [newPhoto, ...(localLead.photos || [])];
             await persistLead({ ...localLead, photos: updatedPhotos });
             alert('Photo uploaded successfully!');
          };
          reader.readAsDataURL(file);
      }
  };

  const handleEstimatorResult = (data: any) => {
      const updated = { 
          ...localLead, 
          quotedValue: data.amount,
          notesList: [{ 
              id: Math.random().toString(), 
              text: `Estimator Generated:\n${data.summary}`, 
              date: new Date().toISOString(), 
              author: 'System' 
          }, ...(localLead.notesList || [])] 
      };
      persistLead(updated);
  };

  const copyToClipboard = (text: string) => {
      navigator.clipboard.writeText(text);
      alert('Copied to clipboard');
  };

  const statusColors = {
      'New': 'bg-brand-blue text-white',
      'Connected': 'bg-brand-yellow text-white',
      'Qualified': 'bg-brand-purple text-white',
      'Quoted': 'bg-brand-cyan text-white',
      'Converted': 'bg-brand-green text-white',
      'Lost': 'bg-gray-500 text-white',
      'Disqualified': 'bg-brand-red text-white',
      'S0-New': 'bg-gray-500', 'S1-Procurement': 'bg-gray-500', 'S2-Production': 'bg-gray-500', 'S3-Installation': 'bg-gray-500', 'S4-Closed': 'bg-gray-500'
  };

  const priorityColors = {
      'Low': 'bg-gray-400 text-white',
      'Medium': 'bg-blue-500 text-white',
      'High': 'bg-red-600 text-white'
  };

  return (
    <div className="max-w-5xl mx-auto p-6 animate-in fade-in slide-in-from-bottom-4 pb-32">
      {/* Back Button & Header */}
      <div className="flex items-center gap-4 mb-6">
        <button onClick={onBack} className="p-2 hover:bg-beige-300 rounded-full transition-colors">
            <ArrowLeft size={20} className="text-gray-600"/>
        </button>
        <div className="flex-1">
            <div className="flex items-center gap-3">
                {isEditingName ? (
                    <div className="flex items-center gap-2">
                        <input 
                            value={localLead.name} 
                            onChange={(e) => setLocalLead({...localLead, name: e.target.value})}
                            className="text-3xl font-bold text-gray-800 bg-white border-b-2 border-brand-orange focus:outline-none"
                            autoFocus
                        />
                        <button onClick={handleNameSave} className="bg-green-100 p-1 rounded-full text-green-700 hover:bg-green-200"><Check size={20}/></button>
                    </div>
                ) : (
                    <h1 className="text-3xl font-bold text-gray-800">{localLead.name}</h1>
                )}
                {!isEditingName && (
                    <button onClick={() => setIsEditingName(true)} className="text-gray-400 hover:text-gray-600">
                        <Edit2 size={18} />
                    </button>
                )}
            </div>
            
            <div className="flex gap-3 mt-3">
                <div className="relative">
                    <select 
                        value={localLead.status}
                        onChange={(e) => handleStatusChange(e.target.value as LeadStatus)}
                        className={`appearance-none pl-3 pr-8 py-1 rounded-full text-xs font-bold cursor-pointer transition-colors ${statusColors[localLead.status] || 'bg-gray-500 text-white'}`}
                    >
                        {statuses.map(s => <option key={s} value={s} className="text-gray-800">{s}</option>)}
                    </select>
                    <ChevronDown size={12} className="absolute right-2 top-1/2 -translate-y-1/2 text-white/80 pointer-events-none"/>
                </div>

                <div className="relative">
                    <select 
                        value={localLead.priority}
                        onChange={(e) => handlePriorityChange(e.target.value as Priority)}
                        className={`appearance-none pl-3 pr-8 py-1 rounded-full text-xs font-bold cursor-pointer transition-colors ${priorityColors[localLead.priority]}`}
                    >
                        {priorities.map(p => <option key={p} value={p} className="text-gray-800">{p}</option>)}
                    </select>
                    <ChevronDown size={12} className="absolute right-2 top-1/2 -translate-y-1/2 text-white/80 pointer-events-none"/>
                </div>
            </div>
        </div>
      </div>

      {/* Main Actions Row */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-8">
          <a href={`tel:${localLead.phone}`} className="bg-[#efebe4] hover:bg-[#e5dfd2] border border-beige-300 rounded-xl p-6 flex flex-col items-center justify-center gap-3 transition-all hover:scale-[1.02] group">
              <Phone size={24} className="text-gray-700 group-hover:text-brand-orange"/>
              <span className="font-semibold text-gray-800">Call</span>
          </a>
          <a href={`sms:${localLead.phone}`} className="bg-[#efebe4] hover:bg-[#e5dfd2] border border-beige-300 rounded-xl p-6 flex flex-col items-center justify-center gap-3 transition-all hover:scale-[1.02] group">
              <MessageSquare size={24} className="text-gray-700 group-hover:text-brand-orange"/>
              <span className="font-semibold text-gray-800">Text</span>
          </a>
          <a href={`mailto:${localLead.email}`} className="bg-[#efebe4] hover:bg-[#e5dfd2] border border-beige-300 rounded-xl p-6 flex flex-col items-center justify-center gap-3 transition-all hover:scale-[1.02] group">
              <Mail size={24} className="text-gray-700 group-hover:text-brand-orange"/>
              <span className="font-semibold text-gray-800">Email</span>
          </a>
      </div>

      {/* --- PHONE CALL ATTEMPTS TRACKER --- */}
      <div className="bg-[#fcfbf9] rounded-xl border border-beige-300 p-6 mb-6 shadow-sm">
          <h3 className="text-lg font-bold text-gray-800 mb-4">Phone Call Attempts</h3>
          
          <div className="flex flex-col items-center justify-center py-2">
              <div className="flex items-center gap-3 mb-3">
                  {[1, 2, 3, 4, 5].map((attemptNum) => {
                      const isCompleted = (localLead.callAttempts || 0) >= attemptNum;
                      return (
                          <button 
                            key={attemptNum}
                            onClick={() => handleCallAttemptClick(attemptNum)}
                            className={`w-12 h-12 rounded-full border-2 transition-all flex items-center justify-center shadow-sm hover:scale-110
                                ${isCompleted 
                                    ? 'bg-green-500 border-green-600 text-white' 
                                    : 'bg-yellow-400 border-yellow-500 text-yellow-800 opacity-80 hover:opacity-100'}
                            `}
                          >
                              {isCompleted && <Check size={20} strokeWidth={3} />}
                          </button>
                      );
                  })}
              </div>
              <p className="text-xs text-gray-500 font-medium">
                  {localLead.callAttempts || 0} of 5 attempts completed
              </p>
          </div>
      </div>

      {/* Next Follow-Up Section */}
      <div className="bg-[#fcfbf9] rounded-xl border border-beige-300 p-6 mb-6 shadow-sm">
          <h3 className="text-lg font-bold text-gray-800 mb-4">Next Follow-Up</h3>
          
          <div className="flex flex-wrap items-center gap-3 mb-6">
              <button onClick={() => handleSetFollowUp(1)} className="bg-[#efebe4] hover:bg-beige-300 text-gray-700 px-4 py-2 rounded-lg font-medium text-sm transition-colors">+1hr</button>
              <button onClick={() => handleSetFollowUp(24)} className="bg-[#efebe4] hover:bg-beige-300 text-gray-700 px-4 py-2 rounded-lg font-medium text-sm transition-colors">+1d</button>
              <button onClick={() => handleSetFollowUp(72)} className="bg-[#efebe4] hover:bg-beige-300 text-gray-700 px-4 py-2 rounded-lg font-medium text-sm transition-colors">+3d</button>
              
              <div className="flex items-center gap-2 bg-[#efebe4] px-3 py-2 rounded-lg border border-beige-300">
                   <Calendar size={16} className="text-gray-500"/>
                   <input 
                      type="datetime-local" 
                      value={localLead.nextFollowUp ? new Date(localLead.nextFollowUp).toISOString().slice(0, 16) : ''}
                      onChange={handleFollowUpDateChange}
                      className="bg-transparent border-none text-sm text-gray-700 focus:outline-none"
                   />
              </div>
              <div className="text-xs text-gray-400">
                  {localLead.nextFollowUp ? timeAgo(localLead.nextFollowUp) : ''}
              </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
              <button onClick={saveFollowUp} className="bg-brand-orange hover:bg-orange-700 text-white py-3 rounded-lg font-bold transition-colors shadow-sm flex items-center justify-center gap-2">
                  <Save size={18}/> Save
              </button>
              <button onClick={clearFollowUp} className="bg-brand-red/90 hover:bg-brand-red text-white py-3 rounded-lg font-bold transition-colors shadow-sm flex items-center justify-center gap-2">
                  <Trash2 size={18}/> Delete
              </button>
          </div>
      </div>

      {/* Playbooks */}
      <div className="space-y-4 mb-6">
          {/* PHONE PLAYBOOK */}
          <div className="bg-[#fcfbf9] rounded-xl border border-beige-300 overflow-hidden">
              <button onClick={() => toggleSection('phonePlaybook')} className="w-full flex justify-between items-center p-5 hover:bg-gray-50 transition-colors">
                  <h3 className="font-bold text-gray-800">Phone Call Playbook</h3>
                  {sectionsOpen.phonePlaybook ? <ChevronUp size={20} className="text-gray-500"/> : <ChevronDown size={20} className="text-gray-500"/>}
              </button>
              {sectionsOpen.phonePlaybook && (
                  <div className="p-5 border-t border-beige-300 bg-white text-sm text-gray-700 space-y-4">
                      <div>
                          <p className="font-bold flex items-center gap-2 mb-1 text-brand-orange"><Phone size={14}/> Intro</p>
                          <p className="pl-6 text-gray-600 italic">"Hey {localLead.name}, it's {localLead.user_id ? 'Admin' : 'Mohammed'} from Elite Cabinets. I saw you filled out our form about a project. Does that sound right?"</p>
                      </div>
                      <div>
                          <p className="font-bold flex items-center gap-2 mb-1 text-brand-orange"><MessageSquare size={14}/> Ask a few key questions</p>
                          <div className="pl-6 text-gray-600 italic space-y-1">
                             <p>"Tell me a bit about what you had in mind?"</p>
                             <p>"How soon are you looking to start?"</p>
                             <p>"Do you have a budget in mind?"</p>
                          </div>
                      </div>
                      <div>
                          <p className="font-bold flex items-center gap-2 mb-1 text-brand-orange"><Check size={14}/> Close the call</p>
                          <p className="pl-6 text-gray-600 italic">"Normally how our process works is I do a quick site visit to give you a better idea of pricing, then I can send a detailed quote. It only takes about 30 minutes. When would be a good time for me to come by?"</p>
                      </div>
                      <div className="flex justify-end">
                         <button onClick={() => copyToClipboard("Phone script copied!")} className="flex items-center gap-1 text-xs bg-gray-100 hover:bg-gray-200 px-2 py-1 rounded text-gray-600 border border-gray-300">
                             <Copy size={12}/> Copy Script
                         </button>
                      </div>
                  </div>
              )}
          </div>

          {/* SMS PLAYBOOK */}
          <div className="bg-[#fcfbf9] rounded-xl border border-beige-300 overflow-hidden">
               <button onClick={() => toggleSection('smsPlaybook')} className="w-full flex justify-between items-center p-5 hover:bg-gray-50 transition-colors">
                  <h3 className="font-bold text-gray-800">SMS Playbook</h3>
                  {sectionsOpen.smsPlaybook ? <ChevronUp size={20} className="text-gray-500"/> : <ChevronDown size={20} className="text-gray-500"/>}
              </button>
              {sectionsOpen.smsPlaybook && (
                  <div className="p-5 border-t border-beige-300 bg-white space-y-3">
                       {[
                         { title: '1) Opening', text: `Hey ${localLead.name}, I saw you were looking for a quote! I'm ${localLead.user_id ? 'Admin' : 'Mohammed'} with Elite Cabinets. Do you have 10 minutes for a quick call today?` },
                         { title: '2) Follow-up', text: `Hey ${localLead.name}, we can get your quote prepared quickly, just need a few details. Prefer a quick call or text to go over your project?` },
                         { title: '3) Final check-in', text: `Hi ${localLead.name}, checking back. We're booking up, but I'd still love to help with your project. Want me to hold a quick consultation spot for you?` },
                         { title: '4) Missed-call text', text: `Hey ${localLead.name}, I just tried calling about your project. No worries if now's not good. When's a better time to connect?` },
                         { title: '5) Re-engagement', text: `Hi ${localLead.name}, just following up on your project quote. Happy to revisit options or answer any questions if that helps.` }
                       ].map((script, idx) => (
                           <div key={idx} className="border border-gray-200 rounded-lg p-3 hover:bg-gray-50 transition-colors relative group">
                               <p className="text-xs font-bold text-gray-800 mb-1">{script.title}</p>
                               <p className="text-sm text-gray-600 pr-8">{script.text}</p>
                               <button 
                                  onClick={() => copyToClipboard(script.text)}
                                  className="absolute top-3 right-3 text-gray-400 hover:text-brand-orange p-1 rounded bg-white border border-gray-200 shadow-sm"
                                  title="Copy"
                               >
                                   <Copy size={14}/>
                               </button>
                           </div>
                       ))}
                  </div>
              )}
          </div>
      </div>

      {/* --- LEAD INFORMATION --- */}
      <div className="bg-[#fcfbf9] rounded-xl border border-beige-300 overflow-hidden mb-6">
           <button onClick={() => toggleSection('info')} className="w-full flex justify-between items-center p-5 hover:bg-gray-50 transition-colors">
              <h3 className="font-bold text-gray-800">Lead Information</h3>
              {sectionsOpen.info ? <ChevronUp size={20} className="text-gray-500"/> : <ChevronDown size={20} className="text-gray-500"/>}
          </button>
          
          {sectionsOpen.info && (
              <div className="p-6 border-t border-beige-300 bg-white grid grid-cols-1 md:grid-cols-2 gap-y-4 gap-x-8">
                  {/* Inline Editing Helper */}
                  {[
                      { label: 'Phone', key: 'phone', val: localLead.phone },
                      { label: 'Email', key: 'email', val: localLead.email },
                      { label: 'City', key: 'location', val: localLead.location },
                      { label: 'Source', key: 'source', val: localLead.source || 'Manual' },
                      { label: 'Service', key: 'service', val: localLead.service || 'Full Kitchen Renovation' },
                      { label: 'Timeline', key: 'timeline', val: localLead.timeline || '1-2 months' },
                      { label: 'Budget', key: 'budget', val: localLead.budget ? localLead.budget.toString() : 'No budget provided' },
                      { label: 'Address', key: 'address', val: localLead.address || 'No address provided' }
                  ].map((field) => (
                      <div key={field.key} className="flex items-center justify-between group h-9">
                          <div className="text-sm font-bold text-gray-800 flex-1 flex items-center gap-2">
                             {field.label}: 
                             {editingField === field.key ? (
                                 <div className="flex items-center gap-1 flex-1">
                                    <input 
                                        value={tempFieldValue}
                                        onChange={(e) => setTempFieldValue(e.target.value)}
                                        className="bg-white border border-brand-orange rounded px-2 py-0.5 text-sm font-normal text-gray-700 w-full focus:outline-none"
                                        autoFocus
                                    />
                                    <button onClick={saveField} className="text-green-600 hover:bg-green-50 rounded p-0.5"><Check size={16}/></button>
                                    <button onClick={() => setEditingField(null)} className="text-red-500 hover:bg-red-50 rounded p-0.5"><X size={16}/></button>
                                 </div>
                             ) : (
                                 <span className="font-normal text-gray-600 truncate">{field.val}</span>
                             )}
                          </div>
                          {editingField !== field.key && (
                              <Edit2 
                                  size={14} 
                                  className="text-gray-300 cursor-pointer hover:text-brand-orange opacity-0 group-hover:opacity-100 transition-opacity" 
                                  onClick={() => startEditing(field.key, field.val || '')}
                              />
                          )}
                      </div>
                  ))}

                   <div className="flex items-center justify-between pt-2 mt-2 border-t border-gray-100 col-span-1 md:col-span-2">
                      <div className="text-sm font-bold text-gray-800">Created: <span className="font-normal text-gray-600">{new Date(localLead.createdAt).toLocaleString()}</span></div>
                  </div>
              </div>
          )}
      </div>

      {/* --- ESTIMATOR ASSISTANT --- */}
      <div className="bg-[#fcfbf9] rounded-xl border border-beige-300 overflow-hidden mb-6">
           <div className="p-5 flex justify-between items-center">
               <div>
                  <h3 className="font-bold text-gray-800 flex items-center gap-2">
                      Estimator Assistant 
                      <span className="bg-[#e5dfd2] text-xs px-2 py-0.5 rounded text-gray-700">Beta</span>
                  </h3>
                  <p className="text-xs text-gray-500 mt-1">Generate a quick, rough project estimate you can edit and send to the client.</p>
               </div>
           </div>
           <div className="px-5 pb-5">
               <button 
                  onClick={() => setIsEstimatorOpen(true)}
                  className="w-full bg-[#D95D39] hover:bg-orange-700 text-white font-bold py-3 rounded-lg transition-colors"
               >
                   Launch Estimator
               </button>
           </div>
      </div>

      {/* --- FINANCIAL METRICS --- */}
      <div className="bg-[#fcfbf9] rounded-xl border border-beige-300 overflow-hidden mb-6">
           <div className="p-5">
              <h3 className="font-bold text-gray-800 mb-4">Financial Metrics</h3>
              
              <div className="space-y-4">
                  {/* Quoted Value */}
                  <div>
                      <label className="text-xs font-semibold text-gray-600 block mb-1">Quoted Value</label>
                      {editingFinancial === 'quoted' ? (
                          <div className="flex gap-2">
                               <div className="relative flex-1">
                                   <DollarSign size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500"/>
                                   <input 
                                      type="number" 
                                      value={tempFinancialValue}
                                      onChange={(e) => setTempFinancialValue(e.target.value)}
                                      className="w-full pl-8 pr-3 py-2 bg-[#f3f0e8] border border-brand-orange rounded-lg focus:outline-none text-sm font-medium"
                                      autoFocus
                                   />
                               </div>
                               <button onClick={saveFinancial} className="bg-brand-orange text-white px-3 py-1 rounded-lg text-sm font-bold hover:bg-orange-700">Save</button>
                               <button onClick={() => setEditingFinancial(null)} className="bg-gray-200 text-gray-700 px-3 py-1 rounded-lg text-sm font-bold hover:bg-gray-300">Cancel</button>
                          </div>
                      ) : (
                          <div 
                            className="bg-[#e5dfd2] rounded-lg p-3 text-sm font-medium text-gray-800 cursor-pointer hover:bg-beige-300 transition-colors flex items-center gap-2"
                            onClick={() => startEditingFinancial('quoted')}
                          >
                             {localLead.quotedValue ? `$${localLead.quotedValue.toLocaleString()}` : 'Click to add quoted value'}
                          </div>
                      )}
                  </div>

                  {/* Job Value */}
                  <div>
                      <label className="text-xs font-semibold text-gray-600 block mb-1">Job Value</label>
                      {editingFinancial === 'job' ? (
                           <div className="flex gap-2">
                               <div className="relative flex-1">
                                   <DollarSign size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500"/>
                                   <input 
                                      type="number" 
                                      value={tempFinancialValue}
                                      onChange={(e) => setTempFinancialValue(e.target.value)}
                                      className="w-full pl-8 pr-3 py-2 bg-[#f3f0e8] border border-brand-orange rounded-lg focus:outline-none text-sm font-medium"
                                      autoFocus
                                   />
                               </div>
                               <button onClick={saveFinancial} className="bg-brand-orange text-white px-3 py-1 rounded-lg text-sm font-bold hover:bg-orange-700">Save</button>
                               <button onClick={() => setEditingFinancial(null)} className="bg-gray-200 text-gray-700 px-3 py-1 rounded-lg text-sm font-bold hover:bg-gray-300">Cancel</button>
                          </div>
                      ) : (
                          <div 
                            className="bg-[#e5dfd2] rounded-lg p-3 text-sm font-medium text-gray-800 cursor-pointer hover:bg-beige-300 transition-colors flex items-center gap-2"
                            onClick={() => startEditingFinancial('job')}
                          >
                             {localLead.jobValue ? `$${localLead.jobValue.toLocaleString()}` : 'Click to add job value'}
                          </div>
                      )}
                  </div>
              </div>
           </div>
      </div>

      {/* --- NOTES --- */}
      <div className="bg-[#fcfbf9] rounded-xl border border-beige-300 overflow-hidden mb-6">
           <div className="p-5">
              <h3 className="font-bold text-gray-800 mb-4">Notes</h3>
              <div className="bg-[#e5dfd2]/50 p-4 rounded-lg mb-4">
                  <textarea 
                      placeholder="Add a note..." 
                      value={newNote}
                      onChange={(e) => setNewNote(e.target.value)}
                      className="w-full bg-transparent border-none focus:outline-none text-sm text-gray-800 placeholder-gray-500 resize-none h-20"
                  />
              </div>
              <button 
                onClick={handleAddNote}
                disabled={savingNote}
                className="w-full bg-[#D95D39] hover:bg-orange-700 text-white font-bold py-2.5 rounded-lg transition-colors flex items-center justify-center gap-2 mb-6 disabled:opacity-70"
              >
                  {savingNote ? 'Saving...' : <><Plus size={16}/> Add Note</>}
              </button>

              <div className="space-y-3 max-h-60 overflow-y-auto pr-2">
                  {localLead.notesList && localLead.notesList.map(note => (
                      <div key={note.id} className="bg-[#e5dfd2] p-4 rounded-lg animate-in fade-in slide-in-from-top-1">
                          <p className="text-sm text-gray-800 mb-2 whitespace-pre-wrap">{note.text}</p>
                          <div className="text-xs text-gray-500 flex justify-between">
                              <span>{note.author || 'User'}</span>
                              <span>{new Date(note.date).toLocaleString()}</span>
                          </div>
                      </div>
                  ))}
                  {(!localLead.notesList || localLead.notesList.length === 0) && (
                      <div className="text-center text-gray-400 text-sm py-2">No notes yet.</div>
                  )}
              </div>
           </div>
      </div>

      {/* --- PHOTOS --- */}
      <div className="bg-[#fcfbf9] rounded-xl border border-beige-300 overflow-hidden mb-6">
           <div className="p-5">
              <h3 className="font-bold text-gray-800 mb-4">Photos</h3>
              
              <input 
                  type="file" 
                  ref={fileInputRef} 
                  className="hidden" 
                  accept="image/*"
                  onChange={handleFileSelect}
              />
              
              <div 
                  onClick={() => fileInputRef.current?.click()}
                  className="bg-[#e5dfd2] rounded-lg p-4 text-sm font-medium text-gray-800 flex flex-col items-center justify-center gap-2 cursor-pointer h-32 hover:bg-beige-300 transition-colors border-2 border-dashed border-gray-400/20 mb-4"
              >
                  <Upload size={24} className="text-gray-500"/>
                  <div><span className="font-bold">Choose File</span> or drag and drop</div>
                  <div className="text-xs text-gray-500">JPG, PNG up to 5MB</div>
              </div>

              {localLead.photos && localLead.photos.length > 0 && (
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                      {localLead.photos.map(photo => (
                          <div key={photo.id} className="relative group rounded-lg overflow-hidden border border-gray-200 aspect-square bg-gray-100">
                              <img src={photo.url} alt={photo.name} className="w-full h-full object-cover" />
                              <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-end p-2">
                                  <p className="text-white text-xs truncate w-full">{photo.name}</p>
                              </div>
                          </div>
                      ))}
                  </div>
              )}
           </div>
      </div>

       {/* --- ACTIVITY TIMELINE --- */}
       <div className="bg-[#fcfbf9] rounded-xl border border-beige-300 overflow-hidden mb-6">
           <button onClick={() => toggleSection('activity')} className="w-full flex justify-between items-center p-5 hover:bg-gray-50 transition-colors">
              <h3 className="font-bold text-gray-800">Activity Timeline</h3>
              {sectionsOpen.activity ? <ChevronUp size={20} className="text-gray-500"/> : <ChevronDown size={20} className="text-gray-500"/>}
          </button>
          
          {sectionsOpen.activity && (
              <div className="p-6 border-t border-beige-300 bg-white">
                 <div className="relative border-l-2 border-gray-200 pl-4 space-y-6">
                     <div className="relative">
                         <div className="absolute -left-[21px] top-0 bg-green-500 w-3 h-3 rounded-full border-2 border-white"></div>
                         <p className="text-sm font-bold text-gray-800">Lead Created</p>
                         <p className="text-xs text-gray-500">{new Date(localLead.createdAt).toLocaleString()}</p>
                     </div>
                     {localLead.nextFollowUp && (
                         <div className="relative">
                             <div className="absolute -left-[21px] top-0 bg-brand-orange w-3 h-3 rounded-full border-2 border-white"></div>
                             <p className="text-sm font-bold text-gray-800">Next Follow Up</p>
                             <p className="text-xs text-gray-500">{new Date(localLead.nextFollowUp).toLocaleString()}</p>
                         </div>
                     )}
                 </div>
              </div>
          )}
      </div>

      {/* Delete Button at bottom */}
      <button onClick={handleDeleteLead} className="w-full bg-red-500/90 hover:bg-red-600 text-white font-bold py-3 rounded-xl transition-colors shadow-sm">
          Delete Lead
      </button>

      <EstimatorModal 
          isOpen={isEstimatorOpen} 
          onClose={() => setIsEstimatorOpen(false)} 
          onGenerate={handleEstimatorResult} 
      />

    </div>
  );
};
