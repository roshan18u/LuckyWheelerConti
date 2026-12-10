import React, { useState } from 'react';
import {
  LayoutDashboard,
  Gift,
  MapPin,
  Users,
  Palette,
  Volume2,
  FileText,
  Play,
  LogOut,
  ChevronRight,
  Menu,
  X
} from 'lucide-react';

export default function AdminLayout({
  activeTab,
  onSelectTab,
  onLaunchGame,
  onLogout,
  user,
  campaigns = [],
  selectedCampaignId = '',
  onSelectCampaignId,
  children
}) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const isHrUser = user?.role === 'HR_USER';

  const allNavItems = [
    { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { id: 'locations', label: 'Locations & Booths', icon: MapPin },
    { id: 'campaigns', label: 'Promotion Campaigns', icon: Gift },
    { id: 'users', label: isHrUser ? 'My Profile (HR User)' : 'Users & Operators', icon: Users },
    { id: 'theme', label: 'Visuals & Branding', icon: Palette },
    { id: 'audio', label: 'Audio & SFX', icon: Volume2 },
    { id: 'logs', label: 'Spin Logs & Audit', icon: FileText }
  ];

  const navItems = isHrUser
    ? allNavItems.filter(item => ['dashboard', 'users', 'logs'].includes(item.id))
    : allNavItems;

  const handleNavClick = (tabId) => {
    onSelectTab(tabId);
    setMobileMenuOpen(false);
  };

  return (
    <div className="admin-shell">
      {/* Mobile Topbar */}
      <header className="admin-mobile-topbar">
        <button
          onClick={() => setMobileMenuOpen(true)}
          className="mobile-menu-btn"
          title="Open Menu"
        >
          <Menu size={24} />
        </button>

        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <img
            src="/assets/ContinentalLogo.png"
            alt="Continental"
            style={{ height: '30px', objectFit: 'contain', background: '#FFFFFF', padding: '2px 6px', borderRadius: '6px' }}
          />
          <span style={{ fontWeight: '800', color: '#FFB800', fontSize: '0.95rem', fontFamily: 'var(--font-heading)' }}>
            LUCKY WHEELER
          </span>
        </div>

        {!isHrUser && onLaunchGame ? (
          <button
            onClick={() => onLaunchGame(selectedCampaignId)}
            className="mobile-quick-launch-btn"
            title="Launch Wheel Station"
          >
            <Play size={16} fill="#00173D" />
          </button>
        ) : (
          <div style={{ width: '32px' }} />
        )}
      </header>

      {/* Backdrop Overlay for Mobile */}
      <div
        className={`admin-sidebar-backdrop ${mobileMenuOpen ? 'open' : ''}`}
        onClick={() => setMobileMenuOpen(false)}
      />

      {/* Sidebar */}
      <aside className={`admin-sidebar ${mobileMenuOpen ? 'open' : ''}`}>
        <div className="admin-brand-header">
          <img
            src="/assets/ContinentalLogo.png"
            alt="Continental"
            className="admin-logo"
            style={{ background: '#FFFFFF', padding: '4px 8px', borderRadius: '8px' }}
          />
          <div style={{ flex: 1 }}>
            <div style={{ fontWeight: '800', color: '#FFB800', fontSize: '1.05rem', fontFamily: 'var(--font-heading)' }}>
              LUCKY WHEELER
            </div>
            <div style={{ fontSize: '0.75rem', color: '#94A3B8' }}>Continental Admin Console</div>
          </div>

          <button
            onClick={() => setMobileMenuOpen(false)}
            className="sidebar-mobile-close-btn"
            title="Close Menu"
          >
            <X size={20} />
          </button>
        </div>

        {/* Unified Active Campaign Selection */}
        <div style={{ marginBottom: '14px', background: 'rgba(0, 23, 61, 0.6)', border: '1px solid rgba(0, 80, 158, 0.4)', borderRadius: '8px', padding: '10px' }}>
          <label style={{ display: 'block', fontSize: '0.72rem', color: '#FFB800', marginBottom: '6px', textTransform: 'uppercase', letterSpacing: '0.5px', fontWeight: '800' }}>
            Active Promotion Campaign
          </label>
          <select
            value={selectedCampaignId}
            onChange={(e) => onSelectCampaignId && onSelectCampaignId(e.target.value)}
            className="admin-select"
            style={{ width: '100%', fontSize: '0.82rem', padding: '6px 8px', background: '#001E4D', borderColor: 'rgba(255, 184, 0, 0.4)', color: '#FFB800', fontWeight: '700', borderRadius: '6px' }}
          >
            {campaigns && campaigns.length > 0 ? (
              campaigns.map(c => (
                <option key={c.id} value={c.id}>
                  {c.name} {c.status === 'active' ? '●' : `(${c.status})`}
                </option>
              ))
            ) : (
              <option value="">Default Campaign</option>
            )}
          </select>
        </div>

        {/* Quick Launch Station button (hidden for HR_USER) */}
        {!isHrUser && onLaunchGame && (
          <button
            onClick={() => {
              setMobileMenuOpen(false);
              onLaunchGame(selectedCampaignId);
            }}
            className="claim-btn"
            style={{
              marginBottom: '20px',
              fontSize: '0.92rem',
              padding: '10px 14px',
              display: 'flex',
              justifyContent: 'center',
              alignItems: 'center',
              gap: '8px',
              background: 'linear-gradient(135deg, #FFB800 0%, #FF8C00 100%)',
              boxShadow: '0 4px 15px rgba(255, 184, 0, 0.35)'
            }}
            title="Launch the wheel station with the selected campaign"
          >
            <Play size={16} fill="#00173D" />
            Launch Wheel Station
          </button>
        )}

        {/* Navigation Items */}
        <nav style={{ flex: 1 }}>
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <div
                key={item.id}
                onClick={() => handleNavClick(item.id)}
                className={`admin-nav-item ${isActive ? 'active' : ''}`}
              >
                <Icon size={18} />
                <span style={{ flex: 1 }}>{item.label}</span>
                {isActive && <ChevronRight size={16} color="#FFB800" />}
              </div>
            );
          })}
        </nav>

        {/* Bottom User Profile */}
        <div style={{
          paddingTop: '16px',
          borderTop: '1px solid rgba(255,255,255,0.08)',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center'
        }}>
          <div>
            <div style={{ fontWeight: '600', color: '#FFFFFF', fontSize: '0.85rem' }}>{user?.name || 'Administrator'}</div>
            <div style={{ fontSize: '0.72rem', color: '#FFB800' }}>{isHrUser ? 'HR User' : 'Super Admin'}</div>
          </div>
          <button
            onClick={onLogout}
            style={{
              background: 'none',
              border: 'none',
              color: '#FF6B6B',
              cursor: 'pointer',
              padding: '6px'
            }}
            title="Sign out"
          >
            <LogOut size={18} />
          </button>
        </div>
      </aside>

      {/* Main Page Area */}
      <main className="admin-main-content">
        {children}
      </main>
    </div>
  );
}
