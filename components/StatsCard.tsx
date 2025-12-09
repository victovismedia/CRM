import React from 'react';
import { StatCardProps } from '../types';
import { TrendingUp, DollarSign } from 'lucide-react';

export const StatsCard: React.FC<StatCardProps> = ({ title, value, subtitle, type }) => {
  const isOpportunity = type === 'opportunity';
  
  return (
    <div className={`
      relative overflow-hidden rounded-lg p-6 text-white shadow-sm transition-transform hover:scale-[1.01]
      ${isOpportunity ? 'bg-brand-blue' : 'bg-brand-green'}
    `}>
      <div className="flex justify-between items-start">
        <div>
          <h3 className="text-sm font-medium opacity-90 mb-1">{title}</h3>
          <div className="text-3xl font-bold mb-1">{value}</div>
          <p className="text-xs opacity-80">{subtitle}</p>
        </div>
        <div className="bg-white/20 p-2 rounded-full">
            {isOpportunity ? <DollarSign size={20} /> : <TrendingUp size={20} />}
        </div>
      </div>
      
      {/* Decorative background circle */}
      <div className="absolute -bottom-4 -right-4 w-24 h-24 bg-white/10 rounded-full blur-xl pointer-events-none"></div>
    </div>
  );
};
