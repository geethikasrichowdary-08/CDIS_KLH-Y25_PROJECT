import React, { useState } from 'react';
import { Navbar } from './components/Navbar';
import { Footer } from './components/Footer';
import { AuthModal } from './components/AuthModal';
import { VehicleManagerModal } from './components/VehicleManagerModal';

import { WelcomeLanding } from './pages/WelcomeLanding';
import { StationSearch } from './pages/StationSearch';
import { RoutePlanner } from './pages/RoutePlanner';
import { GlobalTariffBoard } from './pages/GlobalTariffBoard';
import { MyBookings } from './pages/MyBookings';
import { AdminDashboard } from './pages/AdminDashboard';
import { ServicePersonDashboard } from './pages/ServicePersonDashboard';

import { useAuth } from './context/AuthContext';

export function App() {
  const { user, role, isAuthenticated } = useAuth();
  const [currentTab, setCurrentTab] = useState('landing');
  const [stationSearchQuery, setStationSearchQuery] = useState('');
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [authModalDefaultRole, setAuthModalDefaultRole] = useState('customer');
  const [vehiclesModalOpen, setVehiclesModalOpen] = useState(false);

  const openAuth = (defaultRole = 'customer') => {
    setAuthModalDefaultRole(defaultRole);
    setAuthModalOpen(true);
  };

  const navigateToStationSearch = (query = '') => {
    setStationSearchQuery(query);
    setCurrentTab('stations');
  };

  return (
    <div className="min-h-screen flex flex-col bg-slate-900 text-slate-100 dark:bg-slate-950 dark:text-slate-100 transition-colors">
      
      {/* Sticky Header */}
      <Navbar
        currentTab={currentTab}
        setCurrentTab={setCurrentTab}
        openAuthModal={openAuth}
        openVehiclesModal={() => setVehiclesModalOpen(true)}
      />

      {/* Main Content Body */}
      <main className="flex-1">
        {currentTab === 'landing' && (
          <WelcomeLanding
            setCurrentTab={setCurrentTab}
            openAuthModal={openAuth}
            onSearchLocation={navigateToStationSearch}
          />
        )}

        {currentTab === 'stations' && (
          <StationSearch
            openAuthModal={openAuth}
            initialSearchTerm={stationSearchQuery}
          />
        )}

        {currentTab === 'route' && (
          <RoutePlanner
            openAuthModal={openAuth}
          />
        )}

        {currentTab === 'tariffs' && (
          <GlobalTariffBoard />
        )}

        {currentTab === 'bookings' && (
          <MyBookings
            openAuthModal={openAuth}
          />
        )}

        {currentTab === 'admin' && (
          <AdminDashboard />
        )}

        {currentTab === 'service' && (
          <ServicePersonDashboard />
        )}
      </main>

      {/* Footer */}
      <Footer setCurrentTab={setCurrentTab} />

      {/* Role-based Auth Modal */}
      <AuthModal
        isOpen={authModalOpen}
        onClose={() => setAuthModalOpen(false)}
        defaultRole={authModalDefaultRole}
      />

      {/* EV Vehicle Garage Modal */}
      <VehicleManagerModal
        isOpen={vehiclesModalOpen}
        onClose={() => setVehiclesModalOpen(false)}
      />

    </div>
  );
}

export default App;
