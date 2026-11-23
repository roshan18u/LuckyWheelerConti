import React from 'react';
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
  ChevronRight
} from 'lucide-react';

export default function AdminLayout({
  activeTab,
  onSelectTab,
  onLaunchGame,
  onLogout,
  user,
  children
}) {
  const navItems = [
    { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { id: 'campaigns', label: 'Promotion Campaigns', icon: Gift },
    { id: 'locations', label: 'Locations & Booths', icon: MapPin },
    { id: 'users', label: 'Users & Operators', icon: Users },
    { id: 'theme', label: 'Visuals & Branding', icon: Palette },
    { id: 'audio', label: 'Audio & SFX', icon: Volume2 },
    { id: 'logs', label: 'Spin Logs & Audit', icon: FileText }
  ];

  return (
    <div className="admin-shell">
      {/* Sidebar */}
      <aside className="admin-sidebar">
        <div className="admin-brand-header">
          <img
            src="/assets/AnchorLogo.png"
            alt="Anchor"
            className="admin-logo"
            style={{ filter: 'drop-shadow(0 0 10px rgba(0, 229, 255, 0.6))' }}
          />
          <div>
            <div style={{ fontWeight: '800', color: '#FFB800', fontSize: '1.05rem', fontFamily: 'var(--font-heading)' }}>
              LUCKY WHEELER
            </div>
            <div style={{ fontSize: '0.75rem', color: '#94A3B8' }}>Anchor Admin Console</div>
          </div>
        </div>

        {/* Quick Launch Station button */}
        <button
          onClick={onLaunchGame}
          className="claim-btn"
          style={{
            marginBottom: '20px',
            fontSize: '0.95rem',
            padding: '10px 14px',
            display: 'flex',
            justifyContent: 'center',
            alignItems: 'center',
            gap: '8px'
          }}
        >
          <Play size={16} fill="#00173D" />
          Launch Wheel Station
        </button>

        {/* Navigation Items */}
        <nav style={{ flex: 1 }}>
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <div
                key={item.id}
                onClick={() => onSelectTab(item.id)}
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
            <div style={{ fontSize: '0.72rem', color: '#FFB800' }}>Super Admin</div>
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
