
import React, { useState, useEffect } from 'react';
import { ArrowLeft, Save, Globe, CheckCircle2, AlertCircle, Copy, Loader2, Database } from 'lucide-react';
import { supabase } from '../services/supabaseClient';

interface SettingsProps {
  onBack: () => void;
}

export const Settings: React.FC<SettingsProps> = ({ onBack }) => {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<{ type: 'success' | 'error', text: string } | null>(null);

  const WEBHOOK_URL = "https://luvkexqvtonddflgvzvr.supabase.co/functions/v1/fb-webhook";

  useEffect(() => {
    // Check general settings if needed in future
    setLoading(false);
  }, []);

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
    setMessage({ type: 'success', text: "Copied to clipboard!" });
    setTimeout(() => setMessage(null), 3000);
  };

  return (
    <div className="max-w-4xl mx-auto p-8 animate-in fade-in duration-300">
      <div className="flex items-center gap-2 mb-8">
        <button onClick={onBack} className="flex items-center text-sm font-medium text-gray-600 hover:text-gray-900 transition-colors">
          <ArrowLeft size={16} className="mr-1" />
          Back to Dashboard
        </button>
      </div>

      <div className="flex justify-between items-center mb-8">
        <div>
           <h1 className="text-3xl font-bold text-gray-800">Settings</h1>
           <p className="text-gray-500 mt-1">Manage system configurations.</p>
        </div>
      </div>

      {message && (
        <div className={`p-4 rounded-lg border mb-6 flex items-center gap-2 ${message.type === 'success' ? 'bg-green-50 border-green-200 text-green-700' : 'bg-red-50 border-red-200 text-red-700'}`}>
          {message.type === 'success' ? <CheckCircle2 size={18} /> : <AlertCircle size={18} />}
          {message.text}
        </div>
      )}

      {/* General Settings Card */}
      <div className="bg-[#fcfbf9] rounded-xl border border-beige-300 overflow-hidden mb-8 shadow-sm">
        <div className="bg-[#f3f0e8] px-6 py-4 border-b border-beige-300 flex items-center gap-3">
          <div className="bg-gray-800 text-white p-1.5 rounded">
            <Database size={20} />
          </div>
          <div>
            <h2 className="font-semibold text-gray-900">System Information</h2>
            <p className="text-xs text-gray-500">Technical details for API connections</p>
          </div>
        </div>

        <div className="p-6 space-y-6">
          {/* Webhook Info */}
          <div>
            <h3 className="text-sm font-semibold text-gray-800 mb-4 flex items-center gap-2">
              <Globe size={16} className="text-gray-500" />
              API Endpoints
            </h3>
            <div className="grid grid-cols-1 gap-4">
               <div>
                  <label className="block text-xs font-medium text-gray-500 mb-1">Webhook URL</label>
                  <div className="flex gap-2">
                    <code className="flex-1 bg-white border border-beige-300 rounded px-3 py-2 text-xs text-gray-700 break-all shadow-sm">
                        {WEBHOOK_URL}
                    </code>
                    <button onClick={() => copyToClipboard(WEBHOOK_URL)} className="p-2 bg-white border border-beige-300 rounded hover:bg-gray-50 text-gray-500">
                        <Copy size={14} />
                    </button>
                  </div>
               </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
