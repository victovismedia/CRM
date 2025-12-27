
import React, { useState, useEffect } from 'react';
import { LandingPage } from './components/LandingPage';
import { LoginPage } from './components/LoginPage';
import { Dashboard } from './components/Dashboard';
import { supabase } from './services/supabaseClient';

function App() {
  const [currentPage, setCurrentPage] = useState<'landing' | 'login' | 'dashboard'>('landing');
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [isLoading, setIsLoading] = useState(true);

  // Initial session check
  useEffect(() => {
    const initialize = async () => {
      const { data: { session } } = await supabase.auth.getSession();
      if (session) {
        setIsAuthenticated(true);
        setCurrentPage('dashboard');
      }
      setIsLoading(false);
    };
    initialize();

    // Listener for auth changes
    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, session) => {
      if (session) {
        setIsAuthenticated(true);
        setCurrentPage('dashboard');
      } else {
        setIsAuthenticated(false);
        // Only redirect to landing if they were actually in the dashboard
        if (currentPage === 'dashboard') {
          setCurrentPage('landing');
        }
      }
    });

    return () => subscription.unsubscribe();
  }, [currentPage]);

  const handleLoginSuccess = () => {
    setIsAuthenticated(true);
    setCurrentPage('dashboard');
  };

  const handleLogout = async () => {
    await supabase.auth.signOut();
    setIsAuthenticated(false);
    setCurrentPage('landing');
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-beige-200 flex items-center justify-center">
        <div className="animate-pulse flex flex-col items-center gap-4">
            <div className="w-16 h-16 bg-brand-orange/20 rounded-full border-4 border-brand-orange border-t-transparent animate-spin"></div>
            <div className="h-4 w-40 bg-beige-400 rounded"></div>
        </div>
      </div>
    );
  }

  return (
    <>
      {!isAuthenticated && currentPage === 'landing' && (
        <LandingPage onLoginClick={() => setCurrentPage('login')} />
      )}

      {!isAuthenticated && currentPage === 'login' && (
        <LoginPage 
          onLoginSuccess={handleLoginSuccess} 
          onBack={() => setCurrentPage('landing')}
        />
      )}

      {isAuthenticated && (
        <Dashboard onLogout={handleLogout} />
      )}
    </>
  );
}

export default App;
