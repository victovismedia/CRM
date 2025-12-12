
import React from 'react';
import { Lead } from '../types';
import { MoreVertical, Phone, Mail, MapPin, DollarSign, Facebook } from 'lucide-react';

interface LeadCardProps {
  lead: Lead;
  onClick?: (lead: Lead) => void;
}

export const LeadCard: React.FC<LeadCardProps> = ({ lead, onClick }) => {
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

  const getPriorityColor = (priority: string) => {
    switch(priority) {
      case 'High': return 'bg-red-600 text-white';
      case 'Medium': return 'bg-brand-blue text-white';
      case 'Low': return 'bg-gray-500 text-white';
      default: return 'bg-gray-400 text-white';
    }
  };

  return (
    <div 
      onClick={() => onClick?.(lead)}
      className="bg-[#fcfbf9] p-4 rounded-lg shadow-sm border border-beige-300 hover:shadow-md transition-all group relative cursor-pointer"
    >
      <div className="flex justify-between items-start mb-3">
        <h3 className="font-semibold text-gray-800 text-lg group-hover:text-brand-orange transition-colors">{lead.name}</h3>
        <button className="text-gray-400 hover:text-gray-600">
          <MoreVertical size={18} />
        </button>
      </div>

      <div className="flex gap-2 mb-3">
        <span className={`px-2.5 py-0.5 rounded-full text-xs font-medium ${getStatusColor(lead.status)}`}>
          {lead.status}
        </span>
        <span className={`px-2.5 py-0.5 rounded-full text-xs font-medium ${getPriorityColor(lead.priority)}`}>
          {lead.priority}
        </span>
      </div>

      <div className="space-y-2 text-sm text-gray-600 mb-4">
        <div className="flex flex-wrap gap-2 mb-2">
            <div className="bg-beige-200/50 px-2 py-1 rounded inline-block text-xs text-gray-700 font-medium">
            Contacted: {lead.lastContacted}
            </div>
            
            <div className="bg-beige-200/50 px-2 py-1 rounded inline-block text-xs text-gray-700 font-medium">
            {lead.age}
            </div>
        </div>

        <div className="flex items-center gap-2 mt-2">
          <Phone size={14} className="text-gray-400" />
          <span className="text-gray-700">{lead.phone || <span className="italic text-gray-400">No phone</span>}</span>
        </div>
        
        <div className="flex items-center gap-2">
          <Mail size={14} className="text-gray-400" />
          <span className="truncate max-w-[180px]" title={lead.email}>{lead.email || <span className="italic text-gray-400">No email</span>}</span>
        </div>

        {lead.location && (
          <div className="flex items-center gap-2">
            <MapPin size={14} className="text-gray-400" />
            <span>{lead.location}</span>
          </div>
        )}
      </div>

      <div className="flex justify-between items-center pt-2 border-t border-gray-100">
        <div className="flex flex-col">
            <span className="text-xs text-gray-500 mb-0.5">Value</span>
             <span className="text-sm font-semibold text-gray-800 flex items-center">
                 {lead.value && lead.value > 0 ? (
                     <>
                        <span className="text-xs text-gray-400 mr-0.5">$</span>
                        {lead.value.toLocaleString()}
                     </>
                 ) : (
                     <span className="text-xs text-gray-400">-</span>
                 )}
             </span>
        </div>
        
        <div className="flex flex-col items-end">
             {lead.source === 'Facebook Lead Ads' ? (
                <div className="flex items-center gap-1 text-[10px] font-semibold text-blue-600 bg-blue-50 px-1.5 py-0.5 rounded border border-blue-100">
                    <Facebook size={10} className="fill-current" /> Facebook
                </div>
             ) : (
                <span className="text-xs text-gray-500 mb-0.5">{lead.source}</span>
             )}
             
             <div className="flex gap-0.5 mt-1">
                {[1, 2, 3, 4, 5].map((star) => (
                    <div 
                    key={star} 
                    className={`w-2 h-2 rounded-full ${star <= lead.rating ? 'bg-brand-yellow' : 'bg-gray-200'}`}
                    />
                ))}
            </div>
        </div>
      </div>
    </div>
  );
};
