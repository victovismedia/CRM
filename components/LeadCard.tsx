
import React, { useState, useRef, useEffect } from 'react';
import { Lead, LeadStatus, Priority } from '../types';
import { MoreVertical, Phone, Mail, ChevronDown, Check } from 'lucide-react';
import { supabase } from '../services/supabaseClient';

interface LeadCardProps {
  lead: Lead;
  onClick?: (lead: Lead) => void;
  onUpdate?: (updatedLead: Lead) => void;
}

export const LeadCard: React.FC<LeadCardProps> = ({ lead, onClick, onUpdate }) => {
  const [showStatusMenu, setShowStatusMenu] = useState(false);
  const [showPriorityMenu, setShowPriorityMenu] = useState(false);
  const statusRef = useRef<HTMLDivElement>(null);
  const priorityRef = useRef<HTMLDivElement>(null);

  const statusOptions: LeadStatus[] = ['New', 'Connected', 'Qualified', 'Quoted', 'Converted', 'Lost', 'Disqualified'];
  const priorityOptions: Priority[] = ['Low', 'Medium', 'High'];

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (statusRef.current && !statusRef.current.contains(event.target as Node)) {
        setShowStatusMenu(false);
      }
      if (priorityRef.current && !priorityRef.current.contains(event.target as Node)) {
        setShowPriorityMenu(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const getStatusColor = (status: string) => {
    if (!status) return 'bg-brand-blue';
    switch(status) {
      case 'New': return 'bg-brand-blue';
      case 'Connected': return 'bg-brand-yellow';
      case 'Qualified': return 'bg-brand-purple';
      case 'Quoted': return 'bg-brand-cyan';
      case 'Converted': return 'bg-brand-green';
      case 'Lost': return 'bg-gray-500';
      case 'Disqualified': return 'bg-brand-red';
      default: 
        if (status.startsWith('S')) return 'bg-brand-blue';
        return 'bg-gray-400';
    }
  };

  const getPriorityColor = (p: string) => {
    switch(p) {
      case 'High': return 'bg-red-600';
      case 'Medium': return 'bg-brand-blue';
      case 'Low': return 'bg-gray-400';
      default: return 'bg-brand-blue';
    }
  };

  const updateLeadStatus = async (e: React.MouseEvent, newStatus: LeadStatus) => {
    e.stopPropagation();
    setShowStatusMenu(false);
    const updatedLead = { ...lead, status: newStatus };
    if (onUpdate) onUpdate(updatedLead);
    await supabase.from('leads').update({ status: newStatus }).eq('id', lead.id);
  };

  const updateLeadPriority = async (e: React.MouseEvent, newPriority: Priority) => {
    e.stopPropagation();
    setShowPriorityMenu(false);
    const updatedLead = { ...lead, priority: newPriority };
    if (onUpdate) onUpdate(updatedLead);
    await supabase.from('leads').update({ priority: newPriority }).eq('id', lead.id);
  };

  return (
    <div 
      onClick={() => onClick?.(lead)} 
      className="bg-[#F2EEE4] p-5 rounded-2xl shadow-sm border border-beige-300 hover:shadow-md transition-all group relative cursor-pointer"
    >
      {/* Header Row */}
      <div className="flex justify-between items-start mb-3">
        <h3 className="font-bold text-gray-800 text-xl group-hover:text-brand-orange transition-colors truncate pr-2 leading-tight">
          {lead.name}
        </h3>
        <button className="text-gray-400 hover:text-gray-600" onClick={(e) => e.stopPropagation()}>
          <MoreVertical size={18} />
        </button>
      </div>

      {/* Badges Row */}
      <div className="flex flex-wrap gap-2 mb-3">
        {/* Status Dropdown */}
        <div className="relative" ref={statusRef}>
          <button 
            onClick={(e) => { e.stopPropagation(); setShowStatusMenu(!showStatusMenu); setShowPriorityMenu(false); }}
            className={`px-3 py-1 rounded-lg text-[10px] font-bold text-white flex items-center gap-1 shadow-sm transition-transform active:scale-95 ${getStatusColor(lead.status)}`}
          >
            {lead.status || 'New'} <ChevronDown size={12} className={`transition-transform ${showStatusMenu ? 'rotate-180' : ''}`} />
          </button>
          
          {showStatusMenu && (
            <div className="absolute top-full left-0 mt-1 w-32 bg-white rounded-xl shadow-xl border border-beige-300 z-50 py-1 overflow-hidden animate-in fade-in slide-in-from-top-1">
              {statusOptions.map((opt) => (
                <button
                  key={opt}
                  onClick={(e) => updateLeadStatus(e, opt)}
                  className={`w-full text-left px-3 py-2 text-[10px] font-bold flex items-center justify-between hover:bg-beige-100 ${lead.status === opt ? 'text-brand-orange' : 'text-gray-600'}`}
                >
                  {opt}
                  {lead.status === opt && <Check size={10} />}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Priority Dropdown */}
        <div className="relative" ref={priorityRef}>
          <button 
            onClick={(e) => { e.stopPropagation(); setShowPriorityMenu(!showPriorityMenu); setShowStatusMenu(false); }}
            className={`px-3 py-1 rounded-lg text-[10px] font-bold text-white flex items-center gap-1 shadow-sm transition-transform active:scale-95 ${getPriorityColor(lead.priority)}`}
          >
            {lead.priority || 'Medium'} <ChevronDown size={12} className={`transition-transform ${showPriorityMenu ? 'rotate-180' : ''}`} />
          </button>

          {showPriorityMenu && (
            <div className="absolute top-full left-0 mt-1 w-32 bg-white rounded-xl shadow-xl border border-beige-300 z-50 py-1 overflow-hidden animate-in fade-in slide-in-from-top-1">
              {priorityOptions.map((opt) => (
                <button
                  key={opt}
                  onClick={(e) => updateLeadPriority(e, opt)}
                  className={`w-full text-left px-3 py-2 text-[10px] font-bold flex items-center justify-between hover:bg-beige-100 ${lead.priority === opt ? 'text-brand-orange' : 'text-gray-600'}`}
                >
                  {opt}
                  {lead.priority === opt && <Check size={10} />}
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Meta Pills */}
      <div className="flex flex-wrap gap-2 mb-4">
        <div className="bg-[#E8E1D5] border border-beige-400 px-3 py-1 rounded-full text-[10px] text-gray-700 font-bold">
          Last contacted: {lead.lastContacted}
        </div>
        <div className="bg-[#E8E1D5] border border-beige-400 px-3 py-1 rounded-full text-[10px] text-gray-700 font-bold">
          {lead.age}
        </div>
      </div>

      {/* Contact Info */}
      <div className="space-y-2.5 text-xs text-gray-500 mb-5">
        {lead.phone && (
          <div className="flex items-center gap-2">
            <Phone size={14} className="text-gray-600" />
            <span className="font-semibold text-gray-700">{lead.phone}</span>
          </div>
        )}
        {lead.email && (
          <div className="flex items-center gap-2">
            <Mail size={14} className="text-gray-600" />
            <span className="font-semibold text-gray-700 truncate max-w-[200px]">{lead.email}</span>
          </div>
        )}
      </div>

      {/* Bottom Footer */}
      <div className="flex justify-between items-center pt-3 border-t border-beige-300/50">
        <div className="text-[11px] font-semibold text-gray-500">
          Source: <span className="text-gray-600">{lead.source || 'Manual'}</span>
        </div>
        
        {/* Indicator Dots - Tied to callAttempts */}
        <div className="flex items-center gap-1">
          {[1, 2, 3, 4, 5].map(num => (
             <div 
               key={num} 
               className={`w-2.5 h-2.5 rounded-full ${num <= (lead.callAttempts || 0) ? 'bg-brand-blue' : 'bg-brand-yellow'}`}
             />
          ))}
        </div>
      </div>
    </div>
  );
};
