
import React, { useState, useEffect } from 'react';
import { ArrowLeft, Save, Facebook, Globe, Lock, Eye, EyeOff, CheckCircle2, AlertCircle, Copy, Loader2 } from 'lucide-react';
import { supabase } from '../services/supabaseClient';

interface SettingsProps {
  onBack: () => void;
}

export const Settings: React.FC<SettingsProps> = ({ onBack }) => {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [showToken, setShowToken] = useState(false);
  const [settingsId, setSettingsId] = useState<string | null>(null);
  
  // Form State
  const [fbToken, setFbToken] = useState('');
  const [message, setMessage] = useState<{ type: 'success' | 'error', text: string } | null>(null);

  // This is your Verify Token from the edge function code
  const VERIFY_TOKEN = "mtm-crm-lead-verify-token-2025";
  const WEBHOOK_URL = "https://luvkexqvtonddflgvzvr.supabase.co/functions/v1/fb-webhook";

  useEffect(() => {
    fetchSettings();
  }, []);

  const fetchSettings = async () => {
    try {
      const { data, error } = await supabase
        .from('app_settings')
        .select('*')
        .limit(1)
        .single();

      if (error && error.code !== 'PGRST116') { // Ignore 'no rows' error
        console.error('Error fetching settings:', error);
      }

      if (data) {
        setSettingsId(data.id);
        setFbToken(data.fb_page_access_token || '');
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async () => {
    setSaving(true);
    setMessage(null);

    try {
      const payload = {
        fb_page_access_token: fbToken,
        updated_at: new Date().toISOString()
      };

      let error;

      if (settingsId) {
        const res = await supabase
          .from('app_settings')
          .update(payload)
          .eq('id', settingsId);
        error = res.error;
      } else {
        const res = await supabase
          .from('app_settings')
          .insert([payload]);
        error = res.error;
      }

      if (error) throw error;

      setMessage({ type: 'success', text: 'Settings saved successfully' });
      // Refresh to ensure ID is set if it was an insert
      fetchSettings();
    } catch (err: any) {
      setMessage({ type: 'error', text: 'Failed to save settings: ' + err.message });
    } finally {
      setSaving(false);
    }
  };

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
    alert("Copied to clipboard!");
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
           <h1 className="text-3xl font-bold text-gray-800">Settings & Integrations</h1>
           <p className="text-gray-500 mt-1">Manage external connections and API keys.</p>
        </div>
        <button 
          onClick={handleSave}
          disabled={saving || loading}
          className="bg-brand-orange hover:bg-orange-700 text-white px-6 py-2.5 rounded-lg font-medium shadow-sm transition-colors flex items-center gap-2 disabled:opacity-70"
        >
          {saving ? <Loader2 className="animate-spin" size={18} /> : <Save size={18} />}
          Save Changes
        </button>
      </div>

      {message && (
        <div className={`p-4 rounded-lg border mb-6 flex items-center gap-2 ${message.type === 'success' ? 'bg-green-50 border-green-200 text-green-700' : 'bg-red-50 border-red-200 text-red-700'}`}>
          {message.type === 'success' ? <CheckCircle2 size={18} /> : <AlertCircle size={18} />}
          {message.text}
        </div>
      )}

      {/* Facebook Integration Card */}
      <div className="bg-[#fcfbf9] rounded-xl border border-beige-300 overflow-hidden mb-8 shadow-sm">
        <div className="bg-[#f3f0e8] px-6 py-4 border-b border-beige-300 flex items-center gap-3">
          <div className="bg-[#1877F2] text-white p-1.5 rounded">
            <Facebook size={20} fill="currentColor" />
          </div>
          <div>
            <h2 className="font-semibold text-gray-900">Facebook Leads Integration</h2>
            <p className="text-xs text-gray-500">Connect your Facebook Lead Forms directly to the dashboard</p>
          </div>
        </div>

        <div className="p-6 space-y-6">
          
          {/* Step 1: The Token */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Page Access Token
            </label>
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                <Lock size={16} className="text-gray-400" />
              </div>
              <input
                type={showToken ? "text" : "password"}
                value={fbToken}
                onChange={(e) => setFbToken(e.target.value)}
                placeholder="EAA..."
                className="w-full pl-10 pr-12 py-3 bg-white border border-beige-400 rounded-lg text-gray-800 focus:outline-none focus:ring-2 focus:ring-brand-orange/50 transition-all font-mono text-sm"
              />
              <button 
                type="button"
                onClick={() => setShowToken(!showToken)}
                className="absolute inset-y-0 right-0 pr-3 flex items-center text-gray-400 hover:text-gray-600"
              >
                {showToken ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
            </div>
            <p className="text-xs text-gray-500 mt-2">
              Paste your <strong>Long-Lived Page Access Token</strong> here. This allows the system to fetch lead details when a form is submitted.
            </p>
          </div>

          <hr className="border-beige-200" />

          {/* Step 2: Webhook Info */}
          <div>
            <h3 className="text-sm font-semibold text-gray-800 mb-4 flex items-center gap-2">
              <Globe size={16} className="text-gray-500" />
              Webhook Configuration
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
               <div>
                  <label className="block text-xs font-medium text-gray-500 mb-1">Callback URL</label>
                  <div className="flex gap-2">
                    <code className="flex-1 bg-beige-200/50 border border-beige-300 rounded px-3 py-2 text-xs text-gray-700 break-all">
                        {WEBHOOK_URL}
                    </code>
                    <button onClick={() => copyToClipboard(WEBHOOK_URL)} className="p-2 bg-white border border-beige-300 rounded hover:bg-gray-50 text-gray-500">
                        <Copy size={14} />
                    </button>
                  </div>
               </div>
               <div>
                  <label className="block text-xs font-medium text-gray-500 mb-1">Verify Token</label>
                  <div className="flex gap-2">
                    <code className="flex-1 bg-beige-200/50 border border-beige-300 rounded px-3 py-2 text-xs text-gray-700">
                        {VERIFY_TOKEN}
                    </code>
                    <button onClick={() => copyToClipboard(VERIFY_TOKEN)} className="p-2 bg-white border border-beige-300 rounded hover:bg-gray-50 text-gray-500">
                        <Copy size={14} />
                    </button>
                  </div>
               </div>
            </div>
            <div className="mt-4 bg-blue-50 border border-blue-100 rounded-lg p-4">
               <h4 className="text-sm font-bold text-blue-800 mb-1">Alternative: Use Zapier / Make</h4>
               <p className="text-xs text-blue-700">
                   If the native integration is too complex, you can use <strong>Zapier</strong> or <strong>Make.com</strong>. 
                   Create a Zap that triggers on "New Lead" in Facebook and sends a "POST" request to the 
                   <span className="font-mono bg-blue-100 px-1 mx-1 rounded">Callback URL</span> above.
               </p>
            </div>
          </div>

        </div>
      </div>
    </div>
  );
};
