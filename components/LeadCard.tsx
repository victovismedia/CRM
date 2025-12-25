
import React from 'react';
import { Lead } from '../types';
import { MoreVertical, Phone, MapPin, Calendar, Check } from 'lucide-react';
import { supabase } from '../services/supabaseClient';

interface LeadCardProps {
  lead: Lead;
  onClick?: (lead: Lead) => void;
  onUpdate?: (updatedLead: Lead) => void;
}

const PROJECT_STAGES = [
    { id: 'S0 New', index: 0 },
    { id: 'S1 Appro', index: 1 },
    { id: 'S2 Prod', index: 2 },
    { id: 'S3 Install', index: 3 },
    { id: 'S4 Closed', index: 4 }
];

export const LeadCard: React.FC<LeadCardProps> = ({ lead, onClick, onUpdate }) => {
  const getStatusColor = (status: string) => {
    if (!status) return 'bg-gray-400 text-white';
    switch(status) {
      case 'New': return 'bg-brand-blue text-white';
      case 'Connected': return 'bg-brand-yellow text-white';
      case 'Qualified': return 'bg-brand-purple text-white';
      case 'Quoted': return 'bg-brand-cyan text-white';
      case 'Converted': return 'bg-brand-green text-white';
      case 'Lost': return 'bg-gray-500 text-white';
      case 'Disqualified': return 'bg-brand-red text-white';
      default: 
        if (status.startsWith('S')) return 'bg-brand-blue text-white';
        return 'bg-gray-400 text-white';
    }
  };

  const isProject = lead.status?.startsWith('S');
  const currentStageIndex = isProject ? PROJECT_STAGES.findIndex(s => s.id === lead.status) : -1;

  const handleAttemptClick = async (e: React.MouseEvent, attemptNum: number) => {
    e.stopPropagation(); 
    if (isProject) return;
    const newAttempts = attemptNum;
    let newStatus = lead.status || 'S0 New';
    const updatedLead = { ...lead, callAttempts: newAttempts, status: newStatus };
    if (onUpdate) onUpdate(updatedLead);
    await supabase.from('leads').update({ call_attempts: newAttempts, status: newStatus }).eq('id', lead.id);
  };

  return (
    <div onClick={() => onClick?.(lead)} className="bg-white p-4 rounded-xl shadow-sm border border-beige-300 hover:shadow-md transition-all group relative cursor-pointer">
      <div className="flex justify-between items-start mb-2">
        <h3 className="font-bold text-gray-800 text-lg group-hover:text-brand-orange transition-colors truncate pr-2 leading-tight">{lead.name}</h3>
        <button className="text-gray-400 hover:text-gray-600 -mt-1 -mr-1"><MoreVertical size={18} /></button>
      </div>

      <div className="flex flex-wrap gap-2 mb-4">
        <span className={`px-3 py-1 rounded text-[10px] font-bold uppercase tracking-wider ${getStatusColor(lead.status)} shadow-sm`}>
          {lead.status || 'Lead'}
        </span>
        <div className="bg-beige-200 px-3 py-1 rounded text-[10px] text-gray-600 font-bold uppercase tracking-wider shadow-sm">
            {lead.age}
        </div>
      </div>

      <div className="space-y-2.5 text-xs text-gray-600 mb-4">
        {lead.phone && (
            <div className="flex items-center gap-2">
                <Phone size={14} className="text-gray-400 shrink-0" />
                <span className="text-gray-800 font-semibold">{lead.phone}</span>
            </div>
        )}
        {lead.location && (
            <div className="flex items-center gap-2">
                <MapPin size={14} className="text-gray-400 shrink-0" />
                <span className="text-gray-700 font-semibold">{lead.location}</span>
            </div>
        )}
      </div>

      <div className="flex justify-between items-center pt-3 border-t border-gray-100">
        <div className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">
            SOURCE: <span className="text-gray-500">{lead.source || 'MANUAL'}</span>
        </div>
        <div className="flex items-center gap-1">
            {[1, 2, 3, 4, 5].map((num) => {
                const stepIndex = num - 1;
                const isCompletedOrActive = isProject ? currentStageIndex >= stepIndex : (lead.callAttempts || 0) >= num;
                return (
                    <div 
                        key={num} 
                        onClick={(e) => handleAttemptClick(e, num)} 
                        className={`w-2.5 h-2.5 rounded-full transition-all ${isCompletedOrActive ? 'bg-brand-blue' : 'bg-gray-200'}`} 
                        title={isProject ? `Milestone ${stepIndex}` : `Call Attempt ${num}`} 
                    />
                );
            })}
        </div>
      </div>
    </div>
  );
};
