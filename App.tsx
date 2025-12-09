
import React, { useState, useEffect } from 'react';
import { LandingPage } from './components/LandingPage';
import { LoginPage } from './components/LoginPage';
import { Dashboard } from './components/Dashboard';
import { supabase } from './services/supabaseClient';

function App() {
  const [currentPage, setCurrentPage] = useState<'landing' | 'login' | 'dashboard'>('landing');
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    // Check for existing session on load
    supabase.auth.getSession().then(({ data: { session } }) => {
      if (session) {
        setIsAuthenticated(true);
        setCurrentPage('dashboard');
      }
      setIsLoading(false);
    });

    // Listen for auth state changes
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      if (session) {
        setIsAuthenticated(true);
        setCurrentPage('dashboard');
      } else {
        setIsAuthenticated(false);
        // Don't automatically force landing if we are just logging out explicitly
      }
    });

    return () => subscription.unsubscribe();
  }, []);

  // Simple router logic
  const navigateTo = (page: 'landing' | 'login' | 'dashboard') => {
    setCurrentPage(page);
  };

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
        <div className="animate-pulse flex flex-col items-center gap-2">
            <div className="w-12 h-12 bg-gray-300 rounded-full"></div>
            <div className="h-4 w-32 bg-gray-300 rounded"></div>
        </div>
      </div>
    );
  }

  return (
    <>
      {/* Landing Page Route */}
      {!isAuthenticated && currentPage === 'landing' && (
        <LandingPage onLoginClick={() => navigateTo('login')} />
      )}

      {/* Login Page Route */}
      {!isAuthenticated && currentPage === 'login' && (
        <LoginPage 
          onLoginSuccess={handleLoginSuccess} 
          onBack={() => navigateTo('landing')}
        />
      )}

      {/* Protected Dashboard Route */}
      {isAuthenticated && currentPage === 'dashboard' && (
        <Dashboard onLogout={handleLogout} />
      )}
    </>
  );
}

export default App;
