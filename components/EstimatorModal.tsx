
import React, { useState } from 'react';
import { X } from 'lucide-react';

interface EstimatorModalProps {
  isOpen: boolean;
  onClose: () => void;
  onGenerate: (estimateData: any) => void;
}

export const EstimatorModal: React.FC<EstimatorModalProps> = ({ isOpen, onClose, onGenerate }) => {
  const [formData, setFormData] = useState({
    projectType: '',
    size: '',
    finishLevel: '',
    location: '',
    notes: ''
  });

  if (!isOpen) return null;

  const projectTypes = [
    'Bathroom Renovation',
    'Kitchen Remodel',
    'Basement Finishing',
    'Home Addition',
    'Interior Painting',
    'Flooring',
    'Other / Custom'
  ];

  const finishLevels = [
    'Budget',
    'Standard',
    'High-End',
    'Luxury'
  ];

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleGenerate = () => {
    // Simple calculation logic for demo purposes
    const size = parseFloat(formData.size) || 0;
    let baseCost = 0;
    let costPerSqFt = 0;

    switch (formData.projectType) {
      case 'Bathroom Renovation': baseCost = 5000; costPerSqFt = 200; break;
      case 'Kitchen Remodel': baseCost = 10000; costPerSqFt = 250; break;
      case 'Basement Finishing': baseCost = 2000; costPerSqFt = 60; break;
      case 'Home Addition': baseCost = 20000; costPerSqFt = 300; break;
      case 'Interior Painting': baseCost = 500; costPerSqFt = 5; break;
      case 'Flooring': baseCost = 1000; costPerSqFt = 12; break;
      default: baseCost = 1000; costPerSqFt = 50;
    }

    let multiplier = 1;
    switch (formData.finishLevel) {
      case 'Budget': multiplier = 0.8; break;
      case 'Standard': multiplier = 1.0; break;
      case 'High-End': multiplier = 1.6; break;
      case 'Luxury': multiplier = 2.5; break;
    }

    const estimatedTotal = (baseCost + (size * costPerSqFt)) * multiplier;
    
    const summary = `
Estimate for ${formData.projectType}
Size: ${formData.size} sq ft
Finish: ${formData.finishLevel}
Location: ${formData.location || 'N/A'}

Estimated Range: $${Math.floor(estimatedTotal * 0.9).toLocaleString()} - $${Math.ceil(estimatedTotal * 1.1).toLocaleString()}
Details: ${formData.notes || 'None'}
    `.trim();

    onGenerate({
        summary,
        amount: Math.round(estimatedTotal),
        details: formData
    });
    onClose();
    // Reset form
    setFormData({ projectType: '', size: '', finishLevel: '', location: '', notes: '' });
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4">
      <div className="bg-[#fcfbf9] rounded-xl shadow-2xl w-full max-w-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-200 flex flex-col max-h-[90vh]">
        <div className="flex justify-between items-start px-6 py-5 border-b border-beige-300">
          <div>
            <div className="flex items-center gap-2 mb-1">
                <h2 className="text-xl font-bold text-gray-800">Estimator Assistant</h2>
                <span className="bg-[#e5dfd2] text-gray-700 px-2 py-0.5 rounded text-xs font-semibold">Beta</span>
            </div>
            <p className="text-sm text-gray-500">Generate a quick, rough project estimate you can edit and send to the client.</p>
          </div>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600 transition-colors">
            <X size={20} />
          </button>
        </div>

        <div className="p-6 overflow-y-auto space-y-5 flex-1">
            {/* Project Type */}
            <div>
                <label className="block text-sm font-bold text-gray-800 mb-2">Project Type <span className="text-red-500">*</span></label>
                <div className="relative">
                    <select 
                        name="projectType"
                        value={formData.projectType}
                        onChange={handleChange}
                        className="w-full bg-[#e5dfd2]/30 border border-brand-orange/40 rounded-lg px-4 py-3 text-gray-800 appearance-none focus:outline-none focus:ring-2 focus:ring-brand-orange/20 cursor-pointer hover:bg-[#e5dfd2]/50 transition-colors"
                    >
                        <option value="" disabled>Select project type</option>
                        {projectTypes.map(t => <option key={t} value={t}>{t}</option>)}
                    </select>
                    <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center px-4 text-gray-500">
                        <svg className="fill-current h-4 w-4" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20"><path d="M9.293 12.95l.707.707L15.657 8l-1.414-1.414L10 10.828 5.757 6.586 4.343 8z"/></svg>
                    </div>
                </div>
            </div>

            {/* Approx Size */}
            <div>
                <label className="block text-sm font-bold text-gray-800 mb-2">Approximate Size (sq ft) <span className="text-red-500">*</span></label>
                <input 
                    type="number" 
                    name="size"
                    value={formData.size}
                    onChange={handleChange}
                    placeholder="e.g., 500"
                    className="w-full bg-[#f3f0e8] border border-beige-300 rounded-lg px-4 py-3 text-gray-800 focus:outline-none focus:ring-2 focus:ring-brand-orange/20"
                />
            </div>

            {/* Finish Level */}
            <div>
                <label className="block text-sm font-bold text-gray-800 mb-2">Finish Level <span className="text-red-500">*</span></label>
                <div className="relative">
                    <select 
                        name="finishLevel"
                        value={formData.finishLevel}
                        onChange={handleChange}
                        className="w-full bg-[#f3f0e8] border border-beige-300 rounded-lg px-4 py-3 text-gray-800 appearance-none focus:outline-none focus:ring-2 focus:ring-brand-orange/20 cursor-pointer"
                    >
                        <option value="" disabled>Select finish level</option>
                        {finishLevels.map(l => <option key={l} value={l}>{l}</option>)}
                    </select>
                    <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center px-4 text-gray-500">
                        <svg className="fill-current h-4 w-4" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20"><path d="M9.293 12.95l.707.707L15.657 8l-1.414-1.414L10 10.828 5.757 6.586 4.343 8z"/></svg>
                    </div>
                </div>
            </div>

            {/* Location */}
            <div>
                <label className="block text-sm font-bold text-gray-800 mb-2">Location / City (optional)</label>
                <input 
                    type="text" 
                    name="location"
                    value={formData.location}
                    onChange={handleChange}
                    placeholder="e.g., Toronto, ON or Los Angeles, CA"
                    className="w-full bg-[#f3f0e8] border border-beige-300 rounded-lg px-4 py-3 text-gray-800 focus:outline-none focus:ring-2 focus:ring-brand-orange/20"
                />
                <p className="text-xs text-gray-500 mt-2">Helps determine currency (CAD by default, USD for U.S. locations)</p>
            </div>

            {/* Notes */}
            <div>
                <label className="block text-sm font-bold text-gray-800 mb-2">Notes / Special Details (optional)</label>
                <textarea 
                    name="notes"
                    value={formData.notes}
                    onChange={handleChange}
                    placeholder="Any specific requirements or details..."
                    rows={3}
                    className="w-full bg-[#f3f0e8] border border-beige-300 rounded-lg px-4 py-3 text-gray-800 focus:outline-none focus:ring-2 focus:ring-brand-orange/20 resize-none"
                />
            </div>
        </div>

        <div className="p-6 border-t border-beige-300 bg-[#fcfbf9] flex justify-end gap-3">
             <button
              onClick={onClose}
              className="px-6 py-2.5 text-sm font-medium text-gray-700 bg-gray-100 rounded-lg hover:bg-gray-200 transition-colors border border-gray-200"
            >
              Cancel
            </button>
            <button
              onClick={handleGenerate}
              disabled={!formData.projectType || !formData.size || !formData.finishLevel}
              className="px-6 py-2.5 text-sm font-bold text-white bg-brand-orange rounded-lg hover:bg-orange-700 transition-colors shadow-sm disabled:opacity-50 disabled:cursor-not-allowed"
            >
              Generate Estimate
            </button>
        </div>
      </div>
    </div>
  );
};
