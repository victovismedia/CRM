
import React, { useState, useEffect } from 'react';
import { ArrowLeft, Save, Facebook, Globe, Lock, Eye, EyeOff, CheckCircle2, AlertCircle, Copy, Loader2, ChevronDown, AlertTriangle } from 'lucide-react';
import { supabase } from '../services/supabaseClient';

// Add Facebook SDK types
declare global {
  interface Window {
    FB: any;
    fbAsyncInit: () => void;
  }
}

interface SettingsProps {
  onBack: () => void;
}

// REPLACE THIS WITH YOUR FACEBOOK APP ID FROM developers.facebook.com
const FB_APP_ID = '112233445566778'; 

export const Settings: React.FC<SettingsProps> = ({ onBack }) => {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [showToken, setShowToken] = useState(false);
  const [showManualInput, setShowManualInput] = useState(false);
  const [settingsId, setSettingsId] = useState<string | null>(null);
  
  // Facebook Integration State
  const [fbToken, setFbToken] = useState('');
  const [userPages, setUserPages] = useState<any[]>([]);
  const [sdkLoaded, setSdkLoaded] = useState(false);
  
  // Checks
  const [isHttps, setIsHttps] = useState(true);

  const [message, setMessage] = useState<{ type: 'success' | 'error', text: string } | null>(null);

  const VERIFY_TOKEN = "mtm-crm-lead-verify-token-2025";
  const WEBHOOK_URL = "https://luvkexqvtonddflgvzvr.supabase.co/functions/v1/fb-webhook";

  useEffect(() => {
    // Check Protocol
    if (window.location.protocol !== 'https:') {
      setIsHttps(false);
    }
    fetchSettings();
    initFacebookSDK();
  }, []);

  const fetchSettings = async () => {
    try {
      const { data, error } = await supabase
        .from('app_settings')
        .select('*')
        .limit(1)
        .single();

      if (error && error.code !== 'PGRST116') {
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

  const initFacebookSDK = () => {
    if (window.FB) {
        setSdkLoaded(true);
        return;
    }

    window.fbAsyncInit = function() {
      window.FB.init({
        appId      : FB_APP_ID,
        cookie     : true,
        xfbml      : true,
        version    : 'v19.0'
      });
      setSdkLoaded(true);
    };

    // Load SDK asynchronously
    (function(d, s, id){
       var js, fjs = d.getElementsByTagName(s)[0];
       if (d.getElementById(id)) {return;}
       js = d.createElement(s) as HTMLScriptElement; js.id = id;
       js.src = "https://connect.facebook.net/en_US/sdk.js";
       js.onerror = () => {
          setMessage({ type: 'error', text: 'Failed to load Facebook SDK. Please check your ad blocker.' });
       };
       fjs.parentNode?.insertBefore(js, fjs);
     }(document, 'script', 'facebook-jssdk'));
  };

  const handleFacebookConnect = () => {
    if (!isHttps) {
      alert("Facebook Login REQUIRES a secure connection (HTTPS). Please fix your local dev setup or deploy to Netlify.");
      return;
    }

    if (FB_APP_ID === '112233445566778') {
      setMessage({ type: 'error', text: 'Invalid App ID. Please open code and replace FB_APP_ID with your real Facebook App ID.' });
      return;
    }

    if (!window.FB) {
      setMessage({ type: 'error', text: 'Facebook SDK not loaded. Try refreshing the page.' });
      return;
    }

    window.FB.login((response: any) => {
      if (response.authResponse) {
        console.log('Welcome!  Fetching your information.... ');
        fetchUserPages(response.authResponse.accessToken);
      } else {
        console.log('User cancelled login or did not fully authorize.');
        if (response.status === 'unknown') {
           setMessage({ type: 'error', text: 'Login failed. Ensure you are allowing popups and using HTTPS.' });
        }
      }
    }, { scope: 'pages_show_list,pages_read_engagement,leads_retrieval' });
  };

  const fetchUserPages = (userAccessToken: string) => {
      // Use Graph API to get accounts (pages)
      window.FB.api('/me/accounts', (response: any) => {
          if (response && !response.error) {
              setUserPages(response.data);
              if(response.data.length === 0) {
                  setMessage({ type: 'error', text: 'No Facebook Pages found for this account.'});
              }
          } else {
              console.error(response.error);
              const errMsg = response.error?.message || 'Failed to fetch pages. Check console.';
              setMessage({ type: 'error', text: errMsg });
          }
      });
  };

  const selectPage = (page: any) => {
      setFbToken(page.access_token); // This is the Page Access Token
      setMessage({ type: 'success', text: `Selected page: ${page.name}. Click Save to confirm.`});
      setUserPages([]); // Clear selection list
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

          {/* HTTPS Warning */}
          {!isHttps && (
            <div className="bg-yellow-50 border border-yellow-200 p-4 rounded-lg flex gap-3 items-start text-yellow-800 text-sm">
               <AlertTriangle className="shrink-0 mt-0.5" size={18} />
               <div>
                  <strong>HTTPS Required:</strong> Facebook Login works ONLY on secure connections.
                  <ul className="list-disc pl-4 mt-1 space-y-1 text-xs">
                     <li><strong>Localhost:</strong> Ensure your terminal shows `https://localhost...`. You may need to run `npm install` to install the SSL plugin.</li>
                     <li><strong>Live:</strong> Ensure you are accessing your site via `https://`.</li>
                  </ul>
               </div>
            </div>
          )}
          
          {/* Section: Easy Connect */}
          <div className="bg-blue-50 border border-blue-100 rounded-xl p-6">
              <h3 className="text-blue-900 font-semibold mb-2">One-Click Connection</h3>
              <p className="text-blue-700 text-sm mb-4">
                  Click the button below to log in with Facebook and select the Page you want to sync leads from.
              </p>
              
              {!sdkLoaded ? (
                  <div className="flex items-center gap-2 text-sm text-gray-500">
                      <Loader2 className="animate-spin" size={16} /> Loading Facebook SDK...
                  </div>
              ) : (
                  <button 
                    onClick={handleFacebookConnect}
                    className={`bg-[#1877F2] hover:bg-[#166fe5] text-white px-5 py-2.5 rounded-lg font-bold transition-colors shadow-sm flex items-center gap-2 ${!isHttps ? 'opacity-50 cursor-not-allowed' : ''}`}
                  >
                     <Facebook size={18} fill="currentColor" />
                     {isHttps ? 'Connect Facebook Page' : 'HTTPS Required to Connect'}
                  </button>
              )}

              {/* Page Selection List */}
              {userPages.length > 0 && (
                  <div className="mt-4 bg-white rounded-lg border border-blue-200 overflow-hidden animate-in slide-in-from-top-2">
                      <div className="px-4 py-2 bg-blue-100 text-blue-800 text-xs font-bold uppercase tracking-wide">Select a Page</div>
                      {userPages.map(page => (
                          <button
                            key={page.id}
                            onClick={() => selectPage(page)}
                            className="w-full text-left px-4 py-3 hover:bg-blue-50 border-b border-gray-100 last:border-0 flex justify-between items-center transition-colors text-gray-800"
                          >
                             <span className="font-medium">{page.name}</span>
                             <span className="text-xs text-gray-400">ID: {page.id}</span>
                          </button>
                      ))}
                  </div>
              )}
          </div>

          <div className="flex items-center gap-4 my-2">
            <div className="h-px bg-gray-200 flex-1"></div>
            <span className="text-xs text-gray-400 font-medium">OR MANUALLY ENTER TOKEN</span>
            <div className="h-px bg-gray-200 flex-1"></div>
          </div>

          {/* Section: Manual Token Input */}
          <div>
            <button 
                onClick={() => setShowManualInput(!showManualInput)}
                className="flex items-center gap-2 text-sm font-medium text-gray-600 hover:text-brand-orange mb-2"
            >
                {showManualInput ? <ChevronDown size={16} className="rotate-180"/> : <ChevronDown size={16}/>}
                {showManualInput ? "Hide Manual Token Input" : "Show Manual Token Input (Advanced)"}
            </button>
            
            {showManualInput && (
                <div className="animate-in fade-in slide-in-from-top-2">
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
                        This token allows us to read leads from your page.
                    </p>
                </div>
            )}
            
            {/* Display current status if hidden */}
            {!showManualInput && fbToken && (
                <div className="flex items-center gap-2 text-sm text-green-600 bg-green-50 px-3 py-2 rounded-lg border border-green-100 inline-block">
                    <CheckCircle2 size={16} /> Token is configured and saved.
                </div>
            )}
          </div>

          <hr className="border-beige-200" />

          {/* Webhook Info */}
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
            <div className="mt-4 bg-orange-50 border border-orange-100 rounded-lg p-4">
               <h4 className="text-sm font-bold text-orange-800 mb-1">Important Step</h4>
               <p className="text-xs text-orange-700">
                   After connecting your page, you must go to the <strong>Facebook Developers Portal &gt; Webhooks</strong> and subscribe to the <code>leadgen</code> event for your Page. 
                   Or, easier: Use <strong>Zapier</strong> to send "New Facebook Lead" data to the Callback URL above.
               </p>
            </div>
          </div>

        </div>
      </div>
    </div>
  );
};
