import React, { useState, useEffect } from 'react';
import LoginPage from './pages/LoginPage';
import OperatorPage from './pages/OperatorPage';
import GamePage from './pages/GamePage';
import AdminLayout from './pages/Admin/AdminLayout';
import Dashboard from './pages/Admin/Dashboard';
import Campaigns from './pages/Admin/Campaigns';
import Locations from './pages/Admin/Locations';
import Users from './pages/Admin/Users';
import ThemeSettings from './pages/Admin/ThemeSettings';
import AudioSettings from './pages/Admin/AudioSettings';
import SpinLogs from './pages/Admin/SpinLogs';
import { api } from './services/api';

export default function App() {
  const [user, setUser] = useState(null);
  const [currentView, setCurrentView] = useState('login');
  const [adminTab, setAdminTab] = useState('dashboard');
  
  // Campaigns list and active game selection
  const [campaigns, setCampaigns] = useState([]);
  const [activeCampaignId, setActiveCampaignId] = useState('');
  const [activeLocationName, setActiveLocationName] = useState('');

  // Public Intranet Staff Link (?campaignId=...&epf=...)
  const urlParams = new URLSearchParams(window.location.search);
  const publicCampaignParam = urlParams.get('campaignId') || urlParams.get('promo') || urlParams.get('campaign') || '';
  const publicEpfParam = (urlParams.get('epf') || urlParams.get('EPF') || urlParams.get('staffEpf') || '').trim();
  const isPublicStaffLink = Boolean(
    publicCampaignParam || urlParams.has('epf') || urlParams.has('EPF') || urlParams.has('staffEpf')
  );

  const loadCampaigns = async () => {
    try {
      const camps = await api.getCampaigns();
      setCampaigns(camps);
      if (camps.length > 0) {
        setActiveCampaignId(prev => prev || camps[0].id);
      }
    } catch (e) {
      console.error('Failed to load campaigns:', e);
    }
  };

  // Auto-restore session from localStorage
  useEffect(() => {
    const savedUser = localStorage.getItem('user');
    const token = localStorage.getItem('token');
    if (savedUser && token) {
      try {
        const parsed = JSON.parse(savedUser);
        setUser(parsed);
        if (parsed.role === 'admin' || parsed.role === 'HR_USER') {
          setCurrentView('admin');
        } else {
          setCurrentView('operator');
        }
      } catch (e) {
        localStorage.clear();
      }
    }
    loadCampaigns();
  }, []);

  const handleLoginSuccess = (loggedInUser) => {
    setUser(loggedInUser);
    loadCampaigns();
    if (loggedInUser.role === 'admin' || loggedInUser.role === 'HR_USER') {
      setCurrentView('admin');
    } else {
      setCurrentView('operator');
    }
  };

  const handleLogout = () => {
    localStorage.removeItem('user');
    localStorage.removeItem('token');
    setUser(null);
    setCurrentView('login');
  };

  const handleStartGame = (campaignId, locationName) => {
    const targetCampId = campaignId || activeCampaignId || campaigns[0]?.id || 'camp-anchor-fest-2026';
    setActiveCampaignId(targetCampId);
    setActiveLocationName(locationName || 'Direct Terminal');
    setCurrentView('game');
  };

  const handleExitGame = () => {
    if (user?.role === 'admin') {
      setCurrentView('admin');
    } else {
      setCurrentView('operator');
    }
  };

  // 0. Public Intranet Staff Promotion Link (no login required)
  if (isPublicStaffLink) {
    const targetPublicCampaignId = publicCampaignParam || campaigns.find(c => c.status === 'active')?.id || campaigns[0]?.id || '';
    return (
      <GamePage
        campaignId={targetPublicCampaignId}
        locationId="Intranet Portal"
        staffEpf={publicEpfParam}
        isPublicStaffMode={true}
        user={null}
        onExit={() => {}}
        onNavigateAdmin={() => {}}
      />
    );
  }

  // 1. Unauthenticated Login Screen
  if (!user || currentView === 'login') {
    return <LoginPage onLoginSuccess={handleLoginSuccess} />;
  }

  // 2. Full-Screen Interactive Game Station
  if (currentView === 'game') {
    return (
      <GamePage
        campaignId={activeCampaignId || campaigns[0]?.id || 'camp-anchor-fest-2026'}
        locationId={activeLocationName || 'Port City'}
        user={user}
        onExit={handleExitGame}
        onNavigateAdmin={() => setCurrentView('admin')}
      />
    );
  }

  // 3. Operator Portal
  if (currentView === 'operator') {
    return (
      <OperatorPage
        user={user}
        onStartGame={handleStartGame}
        onNavigateAdmin={() => setCurrentView('admin')}
        onLogout={handleLogout}
      />
    );
  }

  // 4. Admin / HR_USER Management Console
  if (currentView === 'admin') {
    const isHrUser = user?.role === 'HR_USER';
    const hrAllowedTabs = ['dashboard', 'users', 'logs'];
    const effectiveTab = (isHrUser && !hrAllowedTabs.includes(adminTab)) ? 'dashboard' : adminTab;

    return (
      <AdminLayout
        activeTab={effectiveTab}
        onSelectTab={(tab) => {
          if (isHrUser && !hrAllowedTabs.includes(tab)) return;
          setAdminTab(tab);
        }}
        campaigns={campaigns}
        selectedCampaignId={activeCampaignId || campaigns[0]?.id || ''}
        onSelectCampaignId={setActiveCampaignId}
        onLaunchGame={isHrUser ? null : (campId) => handleStartGame(campId || activeCampaignId, 'Admin Station')}
        onLogout={handleLogout}
        user={user}
      >
        {effectiveTab === 'dashboard' && (
          <Dashboard
            selectedCampaignId={activeCampaignId || campaigns[0]?.id || ''}
            onSelectCampaign={setActiveCampaignId}
            onLaunchGame={isHrUser ? null : (campId) => handleStartGame(campId || activeCampaignId, 'Admin Station')}
            onNavigateTab={setAdminTab}
            user={user}
          />
        )}
        {!isHrUser && effectiveTab === 'campaigns' && (
          <Campaigns
            initialCampaignId={activeCampaignId || campaigns[0]?.id}
            onSelectCampaignId={setActiveCampaignId}
            onLaunchCampaign={(campId, locName) => handleStartGame(campId, locName || 'Admin Station')}
            onCampaignUpdated={loadCampaigns}
            onNavigateTab={setAdminTab}
          />
        )}
        {!isHrUser && effectiveTab === 'locations' && <Locations />}
        {effectiveTab === 'users' && <Users currentUser={user} />}
        {!isHrUser && effectiveTab === 'theme' && <ThemeSettings initialCampaignId={activeCampaignId} />}
        {!isHrUser && effectiveTab === 'audio' && <AudioSettings />}
        {effectiveTab === 'logs' && <SpinLogs />}
      </AdminLayout>
    );
  }

  return null;
}
