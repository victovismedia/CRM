
import React from 'react';
import { Lead } from '../types';
import { MoreVertical, Phone, MapPin, Calendar, Check } from 'lucide-react';
import { supabase } from '../services/supabaseClient';

interface LeadCardProps {
  lead: Lead;
  onClick?: (lead: Lead) => void;
  onUpdate?: (updatedLead: Lead) => void;
}

export const LeadCard: React.FC<LeadCardProps> = ({ lead, onClick, onUpdate }) => {
  const getStatusColor = (status: string) => {
    switch(status) {
      // Old Statuses
      case 'New': return 'bg-brand-blue text-white';
      case 'Connected': return 'bg-brand-yellow text-white';
      case 'Qualified': return 'bg-brand-purple text-white';
      case 'Quoted': return 'bg-brand-cyan text-white';
      case 'Converted': return 'bg-brand-green text-white';
      case 'Lost': return 'bg-gray-500 text-white';
      case 'Disqualified': return 'bg-brand-red text-white';
      
      // New Project Stages
      case 'S0-New': return 'bg-gray-500 text-white';
      case 'S1-Procurement': return 'bg-yellow-600 text-white';
      case 'S2-Production': return 'bg-blue-600 text-white';
      case 'S3-Installation': return 'bg-purple-600 text-white';
      case 'S4-Closed': return 'bg-green-600 text-white';
      
      default: return 'bg-gray-500 text-white';
    }
  };

  const handleAttemptClick = async (e: React.MouseEvent, attemptNum: number) => {
    e.stopPropagation(); // Prevent opening the detail view
    
    // Optimistic Update
    const newAttempts = attemptNum;
    let newStatus = lead.status;

    // Automation: If moving from 0 to 1+ attempts, and status is New, move to Connected
    if ((lead.callAttempts || 0) === 0 && newAttempts > 0 && lead.status === 'New') {
        newStatus = 'Connected';
    }

    const updatedLead = { 
        ...lead, 
        callAttempts: newAttempts,
        status: newStatus 
    };

    if (onUpdate) onUpdate(updatedLead);

    // DB Update
    await supabase.from('leads').update({ 
        call_attempts: newAttempts,
        status: newStatus
    }).eq('id', lead.id);
  };

  return (
    <div 
      onClick={() => onClick?.(lead)}
      className="bg-[#fcfbf9] p-4 rounded-lg shadow-sm border border-beige-300 hover:shadow-md transition-all group relative cursor-pointer"
    >
      <div className="flex justify-between items-start mb-3">
        <h3 className="font-semibold text-gray-800 text-lg group-hover:text-brand-orange transition-colors truncate pr-2">{lead.name}</h3>
        <button className="text-gray-400 hover:text-gray-600">
          <MoreVertical size={18} />
        </button>
      </div>

      <div className="flex gap-2 mb-3">
        <span className={`px-2.5 py-0.5 rounded-full text-xs font-medium ${getStatusColor(lead.status)}`}>
          {lead.status.replace('S0-', '').replace('S1-', '').replace('S2-', '').replace('S3-', '').replace('S4-', '')}
        </span>
        {lead.installationDate && (
           <span className="flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium bg-purple-100 text-purple-700">
             <Calendar size={10} /> {new Date(lead.installationDate).toLocaleDateString(undefined, {month:'numeric', day:'numeric'})}
           </span>
        )}
      </div>

      <div className="space-y-2 text-sm text-gray-600 mb-4">
        <div className="flex flex-wrap gap-2 mb-2">
            <div className="bg-beige-200/50 px-2 py-1 rounded inline-block text-xs text-gray-700 font-medium">
             {lead.age}
            </div>
        </div>

        {lead.phone && (
          <div className="flex items-center gap-2 mt-2">
            <Phone size={14} className="text-gray-400" />
            <span className="text-gray-700">{lead.phone}</span>
          </div>
        )}
        
        {lead.location && (
          <div className="flex items-center gap-2">
            <MapPin size={14} className="text-gray-400" />
            <span>{lead.location}</span>
          </div>
        )}
      </div>

      <div className="flex justify-between items-end pt-2 border-t border-gray-100">
        <div className="flex flex-col">
            <span className="text-xs text-gray-500 mb-0.5">Source: {lead.source || 'Manual'}</span>
            {/* Value (Optional, if you want it)
             <span className="text-sm font-semibold text-gray-800">
                 {lead.value && lead.value > 0 ? `$${lead.value.toLocaleString()}` : '-'}
             </span>
            */}
        </div>
        
        {/* Phone Call Attempts Dots */}
        <div className="flex items-center gap-1.5">
            {[1, 2, 3, 4, 5].map((num) => {
                const isCompleted = (lead.callAttempts || 0) >= num;
                return (
                    <button
                        key={num}
                        onClick={(e) => handleAttemptClick(e, num)}
                        className={`w-4 h-4 rounded-full transition-all border
                            ${isCompleted 
                                ? 'bg-green-500 border-green-600 hover:bg-green-600' 
                                : 'bg-gray-200 border-gray-300 hover:bg-gray-300'}
                        `}
                        title={`Set attempts to ${num}`}
                    />
                );
            })}
        </div>
      </div>
    </div>
  );
};
