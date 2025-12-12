
import React, { useState, useRef, useEffect } from 'react';
import { 
  ArrowLeft, Edit2, Phone, MessageSquare, Mail, 
  ChevronDown, ChevronUp, Plus, Trash2, Check,
  Calendar, Clock, AlertCircle, Save, X, Image as ImageIcon,
  FileText, Copy
} from 'lucide-react';
import { Lead, Note, Photo, ActivityItem } from '../types';
import { EstimatorModal } from './EstimatorModal';

interface LeadDetailProps {
  lead: Lead;
  onBack: () => void;
  onUpdate: (updatedLead: Lead) => void;
  onDelete: (id: string) => void;
}

export const LeadDetail: React.FC<LeadDetailProps> = ({ lead, onBack, onUpdate, onDelete }) => {
  const [localLead, setLocalLead] = useState<Lead>(lead);
  
  // Sync local state when prop updates (e.g. after successful save)
  useEffect(() => {
    setLocalLead(lead);
  }, [lead]);

  const [editingField, setEditingField] = useState<string | null>(null);
  const [tempValue, setTempValue] = useState<string>('');
  const [noteText, setNoteText] = useState('');
  
  // Financial Edit State
  const [editingMetric, setEditingMetric] = useState<'quoted' | 'job' | null>(null);
  const [metricValue, setMetricValue] = useState<string>('');

  // Estimator State
  const [isEstimatorOpen, setIsEstimatorOpen] = useState(false);

  // File Input Ref
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Accordion states
  const [sections, setSections] = useState({
    callPlaybook: false,
    smsPlaybook: false,
    leadInfo: true,
    activity: true 
  });

  const toggleSection = (key: keyof typeof sections) => {
    setSections(prev => ({ ...prev, [key]: !prev[key] }));
  };

  const handleCopy = (text: string) => {
    navigator.clipboard.writeText(text);
    // Simple feedback could be added here
  };

  // --- Helper: Add Activity ---
  const addActivity = (type: ActivityItem['type'], title: string, description?: string) => {
      const newActivity: ActivityItem = {
          id: Math.random().toString(36).substr(2, 9),
          type,
          title,
          description,
          date: new Date().toISOString()
      };
      
      const updatedLog = [newActivity, ...(localLead.activityLog || [])];
      return updatedLog;
  };

  const getStatusColor = (status: string) => {
    switch(status) {
      case 'New': return 'bg-brand-blue text-white';
      case 'Connected': return 'bg-brand-yellow text-white';
      case 'Qualified': return 'bg-brand-purple text-white';
      case 'Quoted': return 'bg-brand-cyan text-white';
      case 'Converted': return 'bg-brand-green text-white';
      case 'Lost': return 'bg-brand-slate text-white';
      case 'Disqualified': return 'bg-brand-red text-white';
      default: return 'bg-gray-500 text-white';
    }
  };

  // --- Update Wrapper ---
  const updateLocalAndParent = (updatedLead: Lead) => {
      setLocalLead(updatedLead);
      onUpdate(updatedLead);
  };

  const handleEditStart = (field: string, value: any) => {
    setEditingField(field);
    setTempValue(value ? String(value) : '');
  };

  const handleSaveField = (field: keyof Lead) => {
    let updated = { ...localLead, [field]: tempValue };
    
    // Add activity log if changed
    if (localLead[field] !== tempValue) {
        const log = addActivity('info', `${field} updated`, `Changed from "${localLead[field] || 'empty'}" to "${tempValue}"`);
        updated = { ...updated, activityLog: log };
    }

    updateLocalAndParent(updated);
    setEditingField(null);
  };

  const handleAddNote = () => {
    if (!noteText.trim()) return;
    const newNote: Note = {
      id: Math.random().toString(),
      text: noteText,
      date: new Date().toISOString(),
      author: 'You'
    };
    
    const updatedNotes = [newNote, ...(localLead.notesList || [])];
    
    // Add to Activity Log as well to match screenshot
    const log = addActivity('note', 'Note added', noteText);

    const updatedLead = { ...localLead, notesList: updatedNotes, activityLog: log };
    updateLocalAndParent(updatedLead);
    setNoteText('');
  };

  const handleCallAttemptClick = (index: number) => {
     const attempts = index + 1;
     const log = addActivity('call', `Call attempt ${attempts} of 5`, `Marked manually`);
     
     const updated = { 
         ...localLead, 
         callAttempts: attempts,
         activityLog: log
     };
     updateLocalAndParent(updated);
  };

  // --- Quick Actions ---
  const handleCall = () => {
      if (!localLead.phone) return alert("No phone number available");
      window.location.href = `tel:${localLead.phone}`;
      const log = addActivity('call', 'Call Initiated', `Called ${localLead.phone}`);
      updateLocalAndParent({ ...localLead, activityLog: log });
  };

  const handleText = () => {
      if (!localLead.phone) return alert("No phone number available");
      window.location.href = `sms:${localLead.phone}`;
      const log = addActivity('text', 'SMS Initiated', `Texted ${localLead.phone}`);
      updateLocalAndParent({ ...localLead, activityLog: log });
  };

  const handleEmail = () => {
      if (!localLead.email) return alert("No email address available");
      window.location.href = `mailto:${localLead.email}`;
      const log = addActivity('email', 'Email Initiated', `Emailed ${localLead.email}`);
      updateLocalAndParent({ ...localLead, activityLog: log });
  };

  // --- Financial Metrics Editing ---
  const startEditingMetric = (metric: 'quoted' | 'job') => {
      setEditingMetric(metric);
      const val = metric === 'quoted' ? localLead.quotedValue : localLead.jobValue;
      setMetricValue(val ? val.toString() : '');
  };

  const saveMetric = () => {
      const val = parseFloat(metricValue) || 0;
      let updated = { ...localLead };
      let title = '';

      if (editingMetric === 'quoted') {
          updated.quotedValue = val;
          title = 'Quoted Value updated';
      } else {
          updated.jobValue = val;
          title = 'Job Value updated';
      }

      const log = addActivity('financial', title, `Set to $${val.toLocaleString()}`);
      updated.activityLog = log;
      
      // Also update main value if Job Value is set
      if (editingMetric === 'job' && val > 0) {
          updated.value = val;
      }

      updateLocalAndParent(updated);
      setEditingMetric(null);
  };

  // --- Photo Upload ---
  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
      if (e.target.files && e.target.files[0]) {
          const file = e.target.files[0];
          const reader = new FileReader();
          
          reader.onloadend = () => {
              const base64String = reader.result as string;
              const newPhoto: Photo = {
                  id: Math.random().toString(),
                  name: file.name,
                  url: base64String,
                  date: new Date().toISOString(),
                  type: file.type
              };
              
              const updatedPhotos = [newPhoto, ...(localLead.photos || [])];
              const log = addActivity('upload', 'Photo added', file.name);
              
              const updatedLead = { 
                  ...localLead, 
                  photos: updatedPhotos,
                  activityLog: log
              };
              updateLocalAndParent(updatedLead);
          };
          
          reader.readAsDataURL(file);
      }
  };

  // --- Estimator Handler ---
  const handleEstimateGenerated = (data: any) => {
      // 1. Add Note with summary
      const newNote: Note = {
          id: Math.random().toString(),
          text: data.summary,
          date: new Date().toISOString(),
          author: 'Estimator Assistant'
      };
      const updatedNotes = [newNote, ...(localLead.notesList || [])];

      // 2. Update Quoted Value if not set or user wants to overwrite (Assume overwrite for beta)
      // 3. Add Activity
      const log = addActivity('estimate', 'Estimate Generated', `$${data.amount.toLocaleString()} for ${data.details.projectType}`);

      const updatedLead = {
          ...localLead,
          quotedValue: data.amount,
          notesList: updatedNotes,
          activityLog: log
      };
      updateLocalAndParent(updatedLead);
  };


  // --- Helper for Editable Row ---
  const EditableRow = ({ label, field, value }: { label: string, field: keyof Lead, value: any }) => {
    const isEditing = editingField === field;

    return (
      <div className="flex items-center justify-between py-3 border-b border-gray-100 last:border-0 hover:bg-gray-50/50 px-2 rounded transition-colors">
        <span className="font-semibold text-gray-800 w-1/3">{label}:</span>
        <div className="flex items-center flex-1 gap-2">
          {isEditing ? (
            <div className="flex items-center gap-2 flex-1 animate-in fade-in duration-200">
               <input 
                 autoFocus
                 className="flex-1 bg-white border border-brand-orange rounded px-2 py-1 text-sm focus:outline-none focus:ring-1 focus:ring-brand-orange"
                 value={tempValue}
                 onChange={(e) => setTempValue(e.target.value)}
                 onKeyDown={(e) => {
                   if(e.key === 'Enter') handleSaveField(field);
                   if(e.key === 'Escape') setEditingField(null);
                 }}
               />
               <button onClick={() => handleSaveField(field)} className="text-brand-green hover:text-green-700 p-1"><Check size={16}/></button>
               <button onClick={() => setEditingField(null)} className="text-red-500 hover:text-red-700 p-1"><X size={16}/></button>
            </div>
          ) : (
            <>
              <span className="text-gray-600 text-sm flex-1 truncate">{value || <span className="text-gray-400 italic">Not set</span>}</span>
              <button 
                onClick={() => handleEditStart(field as string, value)}
                className="text-gray-400 hover:text-brand-orange transition-colors opacity-0 group-hover:opacity-100 p-1"
              >
                <Edit2 size={14} />
              </button>
            </>
          )}
        </div>
      </div>
    );
  };

  return (
    <div className="max-w-4xl mx-auto p-4 lg:p-8 animate-in slide-in-from-bottom-4 duration-300">
      <EstimatorModal 
          isOpen={isEstimatorOpen} 
          onClose={() => setIsEstimatorOpen(false)} 
          onGenerate={handleEstimateGenerated} 
      />

      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-4">
          <button onClick={onBack} className="p-2 hover:bg-beige-300/50 rounded-full transition-colors text-gray-600">
            <ArrowLeft size={20} />
          </button>
          <div>
             <div className="flex items-center gap-2">
               <h1 className="text-2xl font-bold text-gray-900">{localLead.name}</h1>
               <Edit2 size={16} className="text-gray-400 cursor-pointer hover:text-gray-600" />
             </div>
             <div className="flex gap-2 mt-1">
                <span className={`px-3 py-0.5 rounded-full text-xs font-medium ${getStatusColor(localLead.status)}`}>{localLead.status}</span>
                <span className="bg-brand-blue/10 text-brand-blue px-3 py-0.5 rounded-full text-xs font-medium">{localLead.priority}</span>
             </div>
          </div>
        </div>
        <button className="bg-[#e5dfd2] hover:bg-[#dcd6ca] text-gray-800 px-4 py-2 rounded-lg text-sm font-medium transition-colors flex items-center gap-1">
          Next <ArrowLeft className="rotate-180" size={14}/>
        </button>
      </div>

      {/* Quick Actions */}
      <div className="grid grid-cols-3 gap-4 mb-6">
        <button 
            onClick={handleCall}
            className="flex flex-col items-center justify-center gap-2 bg-[#e5dfd2]/40 hover:bg-[#dcd6ca]/60 border border-beige-300 py-6 rounded-lg transition-colors group"
        >
           <Phone size={24} className="text-gray-600 group-hover:text-gray-800"/>
           <span className="text-sm font-medium text-gray-700">Call</span>
        </button>
        <button 
            onClick={handleText}
            className="flex flex-col items-center justify-center gap-2 bg-[#e5dfd2]/40 hover:bg-[#dcd6ca]/60 border border-beige-300 py-6 rounded-lg transition-colors group"
        >
           <MessageSquare size={24} className="text-gray-600 group-hover:text-gray-800"/>
           <span className="text-sm font-medium text-gray-700">Text</span>
        </button>
        <button 
            onClick={handleEmail}
            className="flex flex-col items-center justify-center gap-2 bg-[#e5dfd2]/40 hover:bg-[#dcd6ca]/60 border border-beige-300 py-6 rounded-lg transition-colors group"
        >
           <Mail size={24} className="text-gray-600 group-hover:text-gray-800"/>
           <span className="text-sm font-medium text-gray-700">Email</span>
        </button>
      </div>

      {/* Phone Call Attempts */}
      <div className="bg-[#fcfbf9] rounded-xl p-6 shadow-sm border border-beige-300 mb-6">
        <h3 className="font-medium text-gray-800 mb-4">Phone Call Attempts</h3>
        <div className="flex flex-col items-center justify-center gap-3">
           <div className="flex gap-4">
              {[1, 2, 3, 4, 5].map((attempt) => {
                 const isCompleted = (localLead.callAttempts || 0) >= attempt;
                 return (
                    <button 
                      key={attempt}
                      onClick={() => handleCallAttemptClick(attempt - 1)}
                      className={`
                        w-10 h-10 rounded-full flex items-center justify-center border-2 transition-all
                        ${isCompleted 
                            ? 'bg-green-500 border-green-500 text-white' 
                            : 'bg-brand-yellow border-brand-yellow text-white hover:opacity-80'
                        }
                      `}
                    >
                      {isCompleted && <Check size={20} />}
                    </button>
                 );
              })}
           </div>
           <span className="text-xs text-gray-500">{localLead.callAttempts || 0} of 5 attempts completed</span>
        </div>
      </div>

      {/* Next Follow Up */}
      <div className="bg-[#fcfbf9] rounded-xl p-6 shadow-sm border border-beige-300 mb-6">
        <h3 className="font-medium text-gray-800 mb-4">Next Follow-Up</h3>
        <div className="flex gap-2 mb-4">
           <button className="px-3 py-1.5 bg-gray-100 hover:bg-gray-200 rounded text-sm font-medium text-gray-700 transition-colors">+ 1hr</button>
           <button className="px-3 py-1.5 bg-gray-100 hover:bg-gray-200 rounded text-sm font-medium text-gray-700 transition-colors">+ 1d</button>
           <button className="px-3 py-1.5 bg-gray-100 hover:bg-gray-200 rounded text-sm font-medium text-gray-700 transition-colors">+ 3d</button>
        </div>
        <div className="flex gap-4 mb-4">
           <div className="relative flex-1">
             <Calendar size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"/>
             <input type="text" placeholder="Pick date" className="w-full pl-10 pr-3 py-2 bg-beige-200/50 border border-beige-400 rounded-md text-sm focus:outline-none focus:ring-1 focus:ring-brand-orange"/>
           </div>
           <div className="relative flex-1">
             <Clock size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"/>
             <input type="text" placeholder="--:-- --" className="w-full pl-10 pr-3 py-2 bg-beige-200/50 border border-beige-400 rounded-md text-sm focus:outline-none focus:ring-1 focus:ring-brand-orange"/>
           </div>
        </div>
        <div className="grid grid-cols-2 gap-4">
          <button className="bg-[#e09a84] hover:bg-[#d68a73] text-white py-2 rounded-md font-medium text-sm transition-colors">Save</button>
          <button className="bg-[#f0a8a8] hover:bg-[#e08a8a] text-white py-2 rounded-md font-medium text-sm transition-colors">Clear</button>
        </div>
      </div>

      {/* Phone Call Playbook */}
       <div className="bg-[#fcfbf9] rounded-lg border border-beige-300 overflow-hidden mb-3">
         <button 
            onClick={() => toggleSection('callPlaybook')}
            className="w-full flex items-center justify-between px-6 py-4 text-left font-medium text-gray-800 hover:bg-gray-50 transition-colors"
         >
           Phone Call Playbook
           {sections.callPlaybook ? <ChevronUp size={16} className="text-gray-400"/> : <ChevronDown size={16} className="text-gray-400"/>}
         </button>
         
         {sections.callPlaybook && (
             <div className="px-6 pb-6 pt-2 bg-[#f9f8f6] border-t border-beige-200">
                <div className="space-y-4 text-sm text-gray-700">
                    <div>
                        <div className="flex items-center gap-2 font-semibold text-gray-900 mb-1">
                            <Phone size={14} className="text-brand-orange"/> Intro
                        </div>
                        <p className="pl-6 mb-2">Hey {localLead.name || 'there'}, it's Mohammed from [Your Company]. I saw you filled out our form about a project. Does that sound right?</p>
                    </div>

                    <div>
                        <div className="flex items-center gap-2 font-semibold text-gray-900 mb-1">
                            <MessageSquare size={14} className="text-gray-600"/> Ask a few key questions
                        </div>
                        <ul className="pl-10 list-disc space-y-1">
                            <li>Tell me a bit about what you had in mind?</li>
                            <li>How soon are you looking to start?</li>
                            <li>Do you have a budget in mind?</li>
                        </ul>
                    </div>

                    <div>
                        <div className="flex items-center gap-2 font-semibold text-gray-900 mb-1">
                            <MessageSquare size={14} className="text-gray-600"/> Close the call
                        </div>
                         <p className="pl-6">Normally how our process works is I do a quick site visit to give you a better idea of pricing, then I can send a detailed quote. It only takes about 30 minutes. When would be a good time for me to come by?</p>
                    </div>

                    <button 
                        onClick={() => handleCopy("Hey " + (localLead.name || 'there') + ", it's Mohammed from [Your Company]...")}
                        className="ml-6 mt-2 flex items-center gap-2 bg-[#e5dfd2] hover:bg-[#dcd6ca] px-3 py-1.5 rounded-md text-xs font-medium transition-colors"
                    >
                        <Copy size={12}/> Copy Script
                    </button>
                </div>
             </div>
         )}
       </div>

      {/* SMS Playbook */}
       <div className="bg-[#fcfbf9] rounded-lg border border-beige-300 overflow-hidden mb-6">
         <button 
            onClick={() => toggleSection('smsPlaybook')}
            className="w-full flex items-center justify-between px-6 py-4 text-left font-medium text-gray-800 hover:bg-gray-50 transition-colors"
         >
           SMS Playbook
           {sections.smsPlaybook ? <ChevronUp size={16} className="text-gray-400"/> : <ChevronDown size={16} className="text-gray-400"/>}
         </button>

          {sections.smsPlaybook && (
             <div className="px-6 pb-6 pt-2 bg-[#f9f8f6] border-t border-beige-200">
                <div className="space-y-3">
                    {[
                        { 
                            label: "1) Opening", 
                            text: `Hey ${localLead.name || 'there'}, I saw you were looking for a quote! I'm Mohammed with [Company Name]. Do you have 10 minutes for a quick call today?` 
                        },
                        { 
                            label: "2) Follow-up", 
                            text: `Hey ${localLead.name || 'there'}, we can get your quote prepared quickly, just need a few details. Prefer a quick call or text to go over your project?` 
                        },
                        { 
                            label: "3) Final check-in", 
                            text: `Hi ${localLead.name || 'there'}, checking back. We're booking up, but I'd still love to help with your project. Want me to hold a quick consultation spot for you?` 
                        },
                        { 
                            label: "4) Missed-call text", 
                            text: `Hey ${localLead.name || 'there'}, I just tried calling about your project. No worries if now's not good. When's a better time to connect?` 
                        },
                        { 
                            label: "5) Re-engagement", 
                            text: `Hi ${localLead.name || 'there'}, just following up on your project quote. Happy to revisit options or answer any questions if that helps.` 
                        }
                    ].map((item, idx) => (
                        <div key={idx} className="bg-white border border-beige-300 rounded-lg p-3 flex justify-between items-center group hover:border-brand-orange/30 transition-colors">
                            <div className="flex-1 pr-4">
                                <div className="text-xs font-bold text-gray-900 mb-1">{item.label}</div>
                                <div className="text-sm text-gray-600">{item.text}</div>
                            </div>
                            <button 
                                onClick={() => handleCopy(item.text)}
                                className="text-gray-400 hover:text-brand-orange p-2 rounded-md hover:bg-orange-50 transition-colors"
                                title="Copy to clipboard"
                            >
                                <Copy size={16}/>
                            </button>
                        </div>
                    ))}
                </div>
             </div>
         )}
       </div>

      {/* Lead Information (Editable) */}
      <div className="bg-[#fcfbf9] rounded-xl border border-beige-300 overflow-hidden mb-6">
        <button 
          onClick={() => toggleSection('leadInfo')}
          className="w-full flex items-center justify-between px-6 py-4 bg-beige-100/30 text-left font-semibold text-gray-800 border-b border-beige-300"
        >
          Lead Information
          {sections.leadInfo ? <ChevronUp size={16} className="text-gray-400"/> : <ChevronDown size={16} className="text-gray-400"/>}
        </button>
        
        {sections.leadInfo && (
          <div className="p-6 group">
             <EditableRow label="Phone" field="phone" value={localLead.phone} />
             <EditableRow label="Email" field="email" value={localLead.email} />
             <EditableRow label="City" field="location" value={localLead.location} />
             <EditableRow label="Source" field="source" value={localLead.source} />
             <EditableRow label="Service" field="service" value={localLead.service} />
             <EditableRow label="Timeline" field="timeline" value={localLead.timeline} />
             <EditableRow label="Budget" field="budget" value={localLead.budget ? `$${localLead.budget}` : ''} />
             <EditableRow label="Address" field="address" value={localLead.address} />
             
             <div className="flex items-center justify-between py-3 px-2">
                <span className="font-semibold text-gray-800 w-1/3">Created:</span>
                <span className="text-gray-500 text-sm flex-1">{new Date(localLead.createdAt).toLocaleString()}</span>
             </div>
          </div>
        )}
      </div>

      {/* Estimator Assistant */}
      <div className="bg-[#fcfbf9] rounded-xl p-6 shadow-sm border border-beige-300 mb-6">
         <div className="flex items-center gap-2 mb-2">
            <h3 className="font-semibold text-gray-800">Estimator Assistant</h3>
            <span className="bg-gray-200 text-gray-600 px-1.5 py-0.5 rounded text-[10px] font-bold uppercase tracking-wide">Beta</span>
         </div>
         <p className="text-xs text-gray-500 mb-4">Generate a quick, rough project estimate you can edit and send to the client.</p>
         <button 
            onClick={() => setIsEstimatorOpen(true)}
            className="w-full bg-brand-orange hover:bg-orange-700 text-white font-medium py-2.5 rounded-lg transition-colors shadow-sm"
         >
           Launch Estimator
         </button>
      </div>

      {/* Financial Metrics */}
      <div className="bg-[#fcfbf9] rounded-xl p-6 shadow-sm border border-beige-300 mb-6">
         <h3 className="font-semibold text-gray-800 mb-4">Financial Metrics</h3>
         
         <div className="space-y-4">
            {/* Quoted Value */}
            <div>
              <label className="text-xs font-semibold text-gray-700 block mb-1.5">Quoted Value</label>
              {editingMetric === 'quoted' ? (
                  <div className="flex gap-2">
                      <div className="relative flex-1">
                          <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500">$</span>
                          <input 
                            autoFocus
                            type="number"
                            value={metricValue}
                            onChange={(e) => setMetricValue(e.target.value)}
                            onKeyDown={(e) => { if(e.key === 'Enter') saveMetric(); }}
                            className="w-full pl-7 pr-3 py-3 rounded-lg border border-brand-orange outline-none bg-white"
                          />
                      </div>
                      <button onClick={saveMetric} className="px-3 py-2 bg-brand-green text-white rounded-lg"><Check size={18}/></button>
                  </div>
              ) : (
                <div 
                    onClick={() => startEditingMetric('quoted')}
                    className="bg-gray-100 hover:bg-gray-200 text-gray-500 hover:text-gray-700 text-sm py-3 px-4 rounded-lg cursor-pointer transition-colors text-center border border-transparent hover:border-gray-300"
                >
                    {localLead.quotedValue ? `$${localLead.quotedValue.toLocaleString()}` : 'Click to add quoted value'}
                </div>
              )}
            </div>
            
            {/* Job Value */}
            <div>
              <label className="text-xs font-semibold text-gray-700 block mb-1.5">Job Value</label>
               {editingMetric === 'job' ? (
                  <div className="flex gap-2">
                      <div className="relative flex-1">
                          <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500">$</span>
                          <input 
                            autoFocus
                            type="number"
                            value={metricValue}
                            onChange={(e) => setMetricValue(e.target.value)}
                            onKeyDown={(e) => { if(e.key === 'Enter') saveMetric(); }}
                            className="w-full pl-7 pr-3 py-3 rounded-lg border border-brand-orange outline-none bg-white"
                          />
                      </div>
                      <button onClick={saveMetric} className="px-3 py-2 bg-brand-green text-white rounded-lg"><Check size={18}/></button>
                  </div>
              ) : (
                <div 
                    onClick={() => startEditingMetric('job')}
                    className="bg-gray-100 hover:bg-gray-200 text-gray-500 hover:text-gray-700 text-sm py-3 px-4 rounded-lg cursor-pointer transition-colors text-center border border-transparent hover:border-gray-300"
                >
                    {localLead.jobValue ? `$${localLead.jobValue.toLocaleString()}` : 'Click to add job value'}
                </div>
              )}
            </div>
         </div>
      </div>

      {/* Notes */}
      <div className="bg-[#fcfbf9] rounded-xl p-6 shadow-sm border border-beige-300 mb-6">
        <h3 className="font-semibold text-gray-800 mb-4">Notes</h3>
        <div className="mb-4">
           <textarea 
             placeholder="Add a note..." 
             rows={3}
             value={noteText}
             onChange={(e) => setNoteText(e.target.value)}
             className="w-full bg-[#f3f0e8] border-none rounded-lg p-3 text-sm text-gray-800 placeholder-gray-500 resize-none focus:ring-2 focus:ring-brand-orange/30"
           />
           <button 
             onClick={handleAddNote}
             className="w-full mt-2 bg-brand-orange hover:bg-orange-700 text-white font-medium py-2 rounded-lg flex items-center justify-center gap-2 transition-colors"
           >
             <Plus size={16}/> Add Note
           </button>
        </div>

        {/* History of Notes */}
        <div className="space-y-2">
           {localLead.notesList && localLead.notesList.map(note => (
             <div key={note.id} className="bg-beige-200/50 p-3 rounded-lg border border-beige-300">
                <p className="text-sm text-gray-800 mb-1">{note.text}</p>
                <div className="text-[10px] text-gray-500 flex justify-between">
                    <span>{new Date(note.date).toLocaleString()}</span>
                    <span className="italic">{note.author}</span>
                </div>
             </div>
           ))}
           {(!localLead.notesList || localLead.notesList.length === 0) && (
             <div className="text-center text-gray-400 text-xs py-2">No notes yet.</div>
           )}
        </div>
      </div>

      {/* Photos */}
      <div className="bg-[#fcfbf9] rounded-xl p-6 shadow-sm border border-beige-300 mb-6">
        <h3 className="font-semibold text-gray-800 mb-4">Photos</h3>
        <input 
            type="file" 
            ref={fileInputRef} 
            onChange={handleFileChange} 
            className="hidden" 
            accept="image/*"
        />
        <div 
            onClick={() => fileInputRef.current?.click()}
            className="bg-[#e5dfd2]/30 border border-beige-300 hover:border-brand-orange/50 rounded-lg p-3 flex items-center gap-3 text-sm text-gray-500 cursor-pointer transition-colors mb-4"
        >
           <button className="bg-[#e5dfd2] hover:bg-[#dcd6ca] text-gray-800 px-3 py-1.5 rounded font-medium text-xs transition-colors">Choose File</button>
           <span>Click to upload photo</span>
        </div>
        
        {/* Photo Grid */}
        {localLead.photos && localLead.photos.length > 0 && (
            <div className="grid grid-cols-3 md:grid-cols-4 gap-3">
                {localLead.photos.map(photo => (
                    <div key={photo.id} className="relative aspect-square rounded-lg overflow-hidden border border-beige-300 group">
                        <img src={photo.url} alt={photo.name} className="w-full h-full object-cover" />
                        <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                            <span className="text-white text-xs px-2 text-center truncate w-full">{photo.name}</span>
                        </div>
                    </div>
                ))}
            </div>
        )}
      </div>

      {/* Activity Timeline */}
      <div className="bg-[#fcfbf9] rounded-xl border border-beige-300 overflow-hidden mb-8">
        <button 
          onClick={() => toggleSection('activity')}
          className="w-full flex items-center justify-between px-6 py-4 text-left font-semibold text-gray-800 hover:bg-gray-50 border-b border-beige-100"
        >
          Activity Timeline
          {sections.activity ? <ChevronUp size={16} className="text-gray-400"/> : <ChevronDown size={16} className="text-gray-400"/>}
        </button>
        
        {sections.activity && (
            <div className="p-4 bg-[#fcfbf9] space-y-3">
                {localLead.activityLog && localLead.activityLog.map((item) => (
                    <div key={item.id} className="bg-[#e5dfd2]/40 rounded-lg p-3 border-l-4 border-[#dcd6ca]">
                        <div className="font-medium text-gray-800 text-sm mb-1">{item.title}</div>
                        {item.description && <div className="text-gray-600 text-sm mb-1.5">{item.description}</div>}
                        <div className="text-[10px] text-gray-400">{new Date(item.date).toLocaleString()}</div>
                    </div>
                ))}
                
                {/* Fallback if empty, showing creation event */}
                {(!localLead.activityLog || localLead.activityLog.length === 0) && (
                    <div className="bg-[#e5dfd2]/40 rounded-lg p-3 border-l-4 border-[#dcd6ca]">
                        <div className="font-medium text-gray-800 text-sm mb-1">Lead Created</div>
                        <div className="text-[10px] text-gray-400">{new Date(localLead.createdAt).toLocaleString()}</div>
                    </div>
                )}
            </div>
        )}
      </div>

      {/* Delete Button */}
      <button 
        onClick={() => {
            if (window.confirm('Are you sure you want to delete this lead? This action cannot be undone.')) {
                onDelete(localLead.id);
            }
        }}
        className="w-full bg-red-50 hover:bg-red-100 text-red-600 font-medium py-3 rounded-lg shadow-sm transition-colors flex items-center justify-center gap-2 mb-8 border border-red-200"
      >
         <Trash2 size={18} />
         Delete Lead
      </button>

    </div>
  );
};
