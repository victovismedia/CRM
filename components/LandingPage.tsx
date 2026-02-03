
import React, { useState, useEffect } from 'react';
import { ArrowRight, BarChart3, Users, Zap, Shield, CheckCircle2 } from 'lucide-react';
import { supabase } from '../services/supabaseClient';

interface LandingPageProps {
  onLoginClick: () => void;
}

export const LandingPage: React.FC<LandingPageProps> = ({ onLoginClick }) => {
  const [crmTitle, setCrmTitle] = useState(''); 
  const [crmSubtitle, setCrmSubtitle] = useState('');

  useEffect(() => {
    const fetchBranding = async () => {
      try {
        const { data } = await supabase
          .from('global_settings')
          .select('crm_title, crm_subtitle')
          .limit(1)
          .single();
          
        if (data) {
          const title = data.crm_title || 'Victovis CRM';
          const subtitle = data.crm_subtitle || 'Cabinetry & Renovation';
          
          setCrmTitle(title);
          setCrmSubtitle(subtitle);
          
          // Update the browser tab title to match the custom CRM title
          document.title = title;
        } else {
          // Fallback if no settings found
          setCrmTitle('Victovis CRM');
          setCrmSubtitle('Cabinetry & Renovation');
        }
      } catch (e) {
        setCrmTitle('Victovis CRM');
        setCrmSubtitle('Cabinetry & Renovation');
      }
    };
    fetchBranding();
  }, []);

  // Show a simple loader until the brand name is resolved from DB
  if (!crmTitle) {
    return (
      <div className="min-h-screen bg-beige-200 flex items-center justify-center">
        <div className="flex flex-col items-center gap-4">
          <div className="w-12 h-12 bg-brand-orange/20 rounded-full border-4 border-brand-orange border-t-transparent animate-spin"></div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-beige-200 font-sans text-gray-800">
      {/* Navigation */}
      <nav className="flex items-center justify-between px-6 lg:px-12 py-6">
        <div className="flex items-center gap-2">
           <div className="bg-brand-orange text-white p-1.5 rounded-lg">
             <BarChart3 size={24} />
           </div>
           <span className="text-xl font-bold tracking-tight text-gray-900">{crmTitle}</span>
        </div>
        
        <div className="hidden md:flex items-center gap-8 text-sm font-medium text-gray-600">
          <a href="#features" className="hover:text-brand-orange transition-colors">Features</a>
          <a href="#testimonials" className="hover:text-brand-orange transition-colors">Success Stories</a>
          <a href="#pricing" className="hover:text-brand-orange transition-colors">Pricing</a>
        </div>

        <button 
          onClick={onLoginClick}
          className="bg-gray-900 hover:bg-gray-800 text-white px-5 py-2.5 rounded-lg text-sm font-medium transition-all shadow-sm hover:shadow-md"
        >
          Login to Dashboard
        </button>
      </nav>

      {/* Hero Section */}
      <section className="px-6 lg:px-12 py-16 lg:py-24 max-w-7xl mx-auto">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
          <div className="space-y-8 animate-in slide-in-from-bottom-8 duration-700">
            <div className="inline-flex items-center gap-2 bg-white/60 border border-beige-300 rounded-full px-4 py-1.5 text-sm font-medium text-gray-600">
              <span className="w-2 h-2 rounded-full bg-brand-green animate-pulse"></span>
              v2.0 Now Live
            </div>
            
            <h1 className="text-5xl lg:text-7xl font-bold text-gray-900 leading-[1.1]">
              Close More Deals, <br />
              <span className="text-brand-orange">Less Chaos.</span>
            </h1>
            
            <p className="text-xl text-gray-600 max-w-lg leading-relaxed">
              The all-in-one CRM designed specifically for {crmSubtitle.toLowerCase()}. Track leads, generate estimates, and manage your pipeline in one beautiful interface.
            </p>
            
            <div className="flex flex-col sm:flex-row gap-4">
              <button 
                onClick={onLoginClick}
                className="bg-brand-orange hover:bg-orange-700 text-white px-8 py-4 rounded-xl text-lg font-semibold transition-all shadow-lg hover:shadow-orange-500/20 flex items-center justify-center gap-2"
              >
                Get Started <ArrowRight size={20} />
              </button>
              <button className="bg-white hover:bg-beige-100 text-gray-800 border border-beige-300 px-8 py-4 rounded-xl text-lg font-semibold transition-all flex items-center justify-center gap-2">
                Watch Demo
              </button>
            </div>
            
            <div className="pt-4 flex items-center gap-4 text-sm text-gray-500">
              <div className="flex -space-x-2">
                {[1,2,3,4].map(i => (
                  <div key={i} className="w-8 h-8 rounded-full border-2 border-beige-200 bg-gray-300 overflow-hidden">
                    <img src={`https://i.pravatar.cc/100?img=${i + 10}`} alt="User" />
                  </div>
                ))}
              </div>
              <p>Trusted by 500+ Contractors</p>
            </div>
          </div>

          <div className="relative animate-in fade-in duration-1000 delay-200">
            {/* Abstract Background Blotches */}
            <div className="absolute -top-12 -right-12 w-64 h-64 bg-brand-orange/20 rounded-full blur-3xl mix-blend-multiply"></div>
            <div className="absolute -bottom-12 -left-12 w-64 h-64 bg-brand-blue/20 rounded-full blur-3xl mix-blend-multiply"></div>
            
            {/* Dashboard Preview Card */}
            <div className="relative bg-[#fcfbf9]/80 backdrop-blur-sm border border-white/50 rounded-2xl shadow-2xl p-4 rotate-2 hover:rotate-0 transition-transform duration-500">
               <div className="bg-[#efebe4] rounded-xl overflow-hidden border border-beige-300">
                  {/* Mock UI Header */}
                  <div className="h-12 border-b border-beige-300 flex items-center px-4 gap-2">
                    <div className="flex gap-1.5">
                      <div className="w-3 h-3 rounded-full bg-red-400"></div>
                      <div className="w-3 h-3 rounded-full bg-yellow-400"></div>
                      <div className="w-3 h-3 rounded-full bg-green-400"></div>
                    </div>
                  </div>
                  {/* Mock UI Body */}
                  <div className="p-6 grid grid-cols-3 gap-4">
                     <div className="col-span-1 space-y-3">
                        <div className="h-24 bg-white rounded-lg shadow-sm"></div>
                        <div className="h-24 bg-white rounded-lg shadow-sm"></div>
                        <div className="h-24 bg-white rounded-lg shadow-sm"></div>
                     </div>
                     <div className="col-span-2 bg-white rounded-lg shadow-sm h-full p-4 space-y-4">
                        <div className="h-4 w-1/3 bg-gray-100 rounded"></div>
                        <div className="h-32 bg-gray-50 rounded"></div>
                        <div className="flex gap-2">
                           <div className="h-8 w-24 bg-brand-orange rounded"></div>
                        </div>
                     </div>
                  </div>
               </div>
               
               {/* Floating Badge */}
               <div className="absolute -bottom-6 -left-6 bg-white p-4 rounded-xl shadow-xl border border-gray-100 flex items-center gap-3 animate-bounce-slow">
                  <div className="bg-green-100 p-2 rounded-full text-green-600">
                    <Users size={20} />
                  </div>
                  <div>
                    <p className="text-xs text-gray-500">New Leads</p>
                    <p className="font-bold text-gray-800">+12 Today</p>
                  </div>
               </div>
            </div>
          </div>
        </div>
      </section>

      {/* Features Grid */}
      <section id="features" className="bg-[#f7f5f0] py-20 px-6 lg:px-12">
        <div className="max-w-7xl mx-auto">
          <div className="text-center mb-16">
            <h2 className="text-3xl font-bold text-gray-900 mb-4">Everything you need to grow</h2>
            <p className="text-gray-600 max-w-2xl mx-auto">Manage your entire customer journey from initial contact to final installation.</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            <div className="bg-white p-8 rounded-2xl shadow-sm border border-beige-200 hover:border-brand-orange/30 transition-colors">
              <div className="w-12 h-12 bg-blue-50 text-brand-blue rounded-xl flex items-center justify-center mb-6">
                <BarChart3 size={24} />
              </div>
              <h3 className="text-xl font-bold text-gray-900 mb-3">Visual Pipeline</h3>
              <p className="text-gray-600 text-sm leading-relaxed">
                Drag and drop leads through stages. Never lose track of a potential client again with our intuitive Kanban board.
              </p>
            </div>

            <div className="bg-white p-8 rounded-2xl shadow-sm border border-beige-200 hover:border-brand-orange/30 transition-colors">
              <div className="w-12 h-12 bg-orange-50 text-brand-orange rounded-xl flex items-center justify-center mb-6">
                <Zap size={24} />
              </div>
              <h3 className="text-xl font-bold text-gray-900 mb-3">Instant Estimator</h3>
              <p className="text-gray-600 text-sm leading-relaxed">
                Generate rough estimates in seconds while on the phone. Impress clients with speed and accuracy.
              </p>
            </div>

            <div className="bg-white p-8 rounded-2xl shadow-sm border border-beige-200 hover:border-brand-orange/30 transition-colors">
              <div className="w-12 h-12 bg-purple-50 text-brand-purple rounded-xl flex items-center justify-center mb-6">
                <Shield size={24} />
              </div>
              <h3 className="text-xl font-bold text-gray-900 mb-3">Secure Data</h3>
              <p className="text-gray-600 text-sm leading-relaxed">
                Your client data is encrypted and backed up automatically. Access your business from anywhere, securely.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-20 px-6 lg:px-12">
        <div className="max-w-5xl mx-auto bg-gray-900 rounded-3xl overflow-hidden relative">
          <div className="absolute top-0 right-0 w-96 h-96 bg-brand-orange/20 rounded-full blur-3xl -translate-y-1/2 translate-x-1/2"></div>
          
          <div className="relative z-10 px-8 py-16 text-center">
            <h2 className="text-3xl lg:text-4xl font-bold text-white mb-6">Ready to streamline your business?</h2>
            <p className="text-gray-400 max-w-xl mx-auto mb-8">Join hundreds of other professionals using {crmTitle}.</p>
            <button 
              onClick={onLoginClick}
              className="bg-brand-orange hover:bg-orange-600 text-white px-8 py-3 rounded-xl font-semibold transition-colors"
            >
              Get Started Now
            </button>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-[#efebe4] py-12 px-6 border-t border-beige-300">
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row justify-between items-center gap-6">
           <div className="flex items-center gap-2">
             <div className="bg-gray-800 text-white p-1 rounded-md">
               <BarChart3 size={16} />
             </div>
             <span className="font-bold text-gray-900">{crmTitle}</span>
           </div>
           <p className="text-sm text-gray-500">© 2025 {crmTitle}. All rights reserved.</p>
           <div className="flex gap-6 text-sm text-gray-600">
             <a href="#" className="hover:text-gray-900">Privacy</a>
             <a href="#" className="hover:text-gray-900">Terms</a>
             <a href="#" className="hover:text-gray-900">Support</a>
           </div>
        </div>
      </footer>
    </div>
  );
};
