import React, { useState, useEffect } from 'react';
import { api } from '../services/api';
import { Play, MapPin, Clock, Package, Trophy, Shield, LogOut, RefreshCw, CheckCircle2 } from 'lucide-react';

export default function OperatorPage({ user, onStartGame, onNavigateAdmin, onLogout }) {
  const [campaigns, setCampaigns] = useState([]);
  const [locations, setLocations] = useState([]);
  const [selectedCampaignId, setSelectedCampaignId] = useState('');
  const [selectedLocationId, setSelectedLocationId] = useState('');
  const [loading, setLoading] = useState(true);

  const loadData = async () => {
    try {
      setLoading(true);
      const [allCamps, allLocs] = await Promise.all([
        api.getCampaigns(),
        api.getLocations()
      ]);

      // Filter campaigns assigned to this user (admins see all)
      let userCamps = allCamps;
      if (user?.role !== 'admin') {
        const hasDirectCamps = user?.assignedCampaigns && user.assignedCampaigns.length > 0;
        const hasLocations = user?.assignedLocations && user.assignedLocations.length > 0;

        if (hasDirectCamps || hasLocations) {
          const filtered = allCamps.filter(c => {
            const directlyAssigned = hasDirectCamps && user.assignedCampaigns.includes(c.id);
            const locationAssigned = hasLocations && c.assignedLocations?.some(locId => user.assignedLocations.includes(locId));
            return directlyAssigned || locationAssigned;
          });
          if (filtered.length > 0) userCamps = filtered;
        }
      }

      // Filter locations assigned to this user (admins see all)
      let userLocs = allLocs;
      if (user?.role !== 'admin' && user?.assignedLocations?.length > 0) {
        const filtered = allLocs.filter(l => user.assignedLocations.includes(l.id));
        if (filtered.length > 0) userLocs = filtered;
      }

      setCampaigns(userCamps);
      setLocations(userLocs);

      if (userCamps.length > 0) setSelectedCampaignId(userCamps[0].id);
      if (userLocs.length > 0) setSelectedLocationId(userLocs[0].id);
    } catch (err) {
      console.error('Failed to load operator portal data:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [user]);

  const activeCampaign = campaigns.find(c => c.id === selectedCampaignId) || campaigns[0];
  const activeLocation = locations.find(l => l.id === selectedLocationId) || locations[0];

  const handleLaunch = () => {
    if (!activeCampaign) {
      alert('Please select a promotion campaign.');
      return;
    }
    onStartGame(activeCampaign.id, activeLocation?.name || activeLocation?.id || 'Main Booth');
  };

  if (loading) {
    return (
      <div className="app-container" style={{ justifyContent: 'center', alignItems: 'center' }}>
        <h2 style={{ fontFamily: 'var(--font-heading)', color: '#FFB800' }}>LOADING OPERATOR PORTAL...</h2>
      </div>
    );
  }

  const sortedGifts = [...(activeCampaign?.gifts || [])].sort((a, b) => (Number(a.slotNumber) || 0) - (Number(b.slotNumber) || 0));
  const prizeGifts = sortedGifts.filter(g => g.isPrize);
  const totalPrizeInventory = prizeGifts.reduce((s, g) => s + (g.remainingInventory || 0), 0);
  const totalInitialInventory = prizeGifts.reduce((s, g) => s + (g.totalInventory || 0), 0);

  return (
    <div
      className="app-container"
      style={{
        backgroundImage: 'url(/assets/stage_anchor.jpeg)',
        overflowY: 'auto',
        justifyContent: 'flex-start',
        padding: '30px 20px'
      }}
    >
      <div className="stage-vignette-overlay" />

      {/* Top Navbar */}
      <div style={{
        position: 'relative',
        zIndex: 10,
        width: '100%',
        maxWidth: '1000px',
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: '24px',
        background: 'rgba(0, 23, 61, 0.85)',
        backdropFilter: 'blur(10px)',
        border: '1px solid rgba(0, 229, 255, 0.3)',
        borderRadius: '16px',
        padding: '14px 24px'
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
          <img src="/assets/AnchorLogo.png" alt="Anchor" style={{ height: '42px', objectFit: 'contain' }} />
          <div>
            <div style={{ fontSize: '0.8rem', color: '#94A3B8' }}>Logged in as:</div>
            <div style={{ fontWeight: '700', color: '#FFB800', fontSize: '1.05rem' }}>
              {user?.name} {user?.role === 'admin' ? '(Administrator)' : '(Operator)'}
            </div>
          </div>
        </div>

        <div style={{ display: 'flex', gap: '10px' }}>
          {user?.role === 'admin' && (
            <button
              onClick={onNavigateAdmin}
              className="admin-btn admin-btn-gold"
              style={{ fontSize: '0.85rem', padding: '8px 16px' }}
            >
              <Shield size={16} /> Admin Suite
            </button>
          )}
          <button
            onClick={onLogout}
            className="admin-btn admin-btn-danger"
            style={{ fontSize: '0.85rem', padding: '8px 16px' }}
          >
            <LogOut size={16} /> Logout
          </button>
        </div>
      </div>

      {/* Main Campaign Selection & Launch Dashboard */}
      <div style={{
        position: 'relative',
        zIndex: 10,
        width: '100%',
        maxWidth: '1000px',
        display: 'grid',
        gridTemplateColumns: '1fr 340px',
        gap: '24px'
      }}>
        {/* Left Column: Assigned Campaign Details */}
        <div className="admin-card" style={{ background: 'rgba(0, 23, 61, 0.85)', backdropFilter: 'blur(12px)', border: '1px solid rgba(0, 229, 255, 0.25)' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
            <div>
              <span style={{ fontSize: '0.78rem', color: '#FFB800', textTransform: 'uppercase', letterSpacing: '1px', fontWeight: '700' }}>
                Assigned Promotion Campaign
              </span>
              <h2 style={{ fontFamily: 'var(--font-heading)', fontSize: '1.8rem', color: '#FFFFFF', marginTop: '4px' }}>
                {activeCampaign?.name || 'No Campaign Assigned'}
              </h2>
            </div>
            <span style={{
              background: activeCampaign?.status === 'active' ? '#10B981' : '#F59E0B',
              color: '#00173D',
              fontSize: '0.75rem',
              fontWeight: '800',
              padding: '4px 12px',
              borderRadius: '999px',
              textTransform: 'uppercase'
            }}>
              {activeCampaign?.status || 'Active'}
            </span>
          </div>

          <p style={{ color: '#CBD5E1', fontSize: '0.92rem', marginBottom: '24px', lineHeight: 1.5 }}>
            {activeCampaign?.description || 'Exclusive customer engagement lucky wheel game station for Anchor.'}
          </p>

          {/* Quick Metrics */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '14px', marginBottom: '24px' }}>
            <div style={{ background: 'rgba(0, 15, 40, 0.6)', border: '1px solid rgba(255,255,255,0.08)', borderRadius: '12px', padding: '14px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '6px', color: '#94A3B8', fontSize: '0.8rem', marginBottom: '6px' }}>
                <Clock size={15} color="#FFB800" />
                <span>Configured Duration</span>
              </div>
              <div style={{ fontFamily: 'var(--font-heading)', fontSize: '1.5rem', fontWeight: '700', color: '#FFFFFF' }}>
                {activeCampaign?.durationMinutes || 120} <span style={{ fontSize: '0.9rem', color: '#94A3B8' }}>mins</span>
              </div>
            </div>

            <div style={{ background: 'rgba(0, 15, 40, 0.6)', border: '1px solid rgba(255,255,255,0.08)', borderRadius: '12px', padding: '14px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '6px', color: '#94A3B8', fontSize: '0.8rem', marginBottom: '6px' }}>
                <Package size={15} color="#3B82F6" />
                <span>Prize Inventory</span>
              </div>
              <div style={{ fontFamily: 'var(--font-heading)', fontSize: '1.5rem', fontWeight: '700', color: '#FFB800' }}>
                {totalPrizeInventory} <span style={{ fontSize: '0.9rem', color: '#94A3B8' }}>/ {totalInitialInventory}</span>
              </div>
            </div>

            <div style={{ background: 'rgba(0, 15, 40, 0.6)', border: '1px solid rgba(255,255,255,0.08)', borderRadius: '12px', padding: '14px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '6px', color: '#94A3B8', fontSize: '0.8rem', marginBottom: '6px' }}>
                <Trophy size={15} color="#10B981" />
                <span>Total Spins</span>
              </div>
              <div style={{ fontFamily: 'var(--font-heading)', fontSize: '1.5rem', fontWeight: '700', color: '#FFFFFF' }}>
                {activeCampaign?.totalSpins || 0}
              </div>
            </div>
          </div>

          {/* Slices & Gift Inventory Preview Table */}
          <div style={{ marginBottom: '16px' }}>
            <h4 style={{ fontSize: '0.9rem', color: '#E2E8F0', marginBottom: '10px', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
              Wheel Slots & Available Gifts (Sorted by Slot #):
            </h4>
            <div style={{ maxHeight: '240px', overflowY: 'auto', border: '1px solid rgba(255,255,255,0.08)', borderRadius: '10px' }}>
              <table className="admin-table">
                <thead>
                  <tr>
                    <th>Slot #</th>
                    <th>Gift / Outcome</th>
                    <th>Type</th>
                    <th>Remaining Inventory</th>
                  </tr>
                </thead>
                <tbody>
                  {sortedGifts.map((gift, idx) => (
                    <tr key={gift.id || idx}>
                      <td>
                        <span style={{ fontWeight: '700', color: '#FFB800' }}>#{gift.slotNumber || idx + 1}</span>
                      </td>
                      <td>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                          <span style={{ width: '12px', height: '12px', borderRadius: '50%', background: gift.color || '#003882' }} />
                          <span style={{ fontWeight: '600' }}>{gift.name}</span>
                        </div>
                      </td>
                      <td>
                        <span style={{
                          fontSize: '0.75rem',
                          padding: '2px 8px',
                          borderRadius: '4px',
                          background: gift.isPrize ? 'rgba(16, 185, 129, 0.2)' : 'rgba(148, 163, 184, 0.2)',
                          color: gift.isPrize ? '#10B981' : '#94A3B8',
                          fontWeight: '600'
                        }}>
                          {gift.isPrize ? 'PRIZE GIFT' : 'TRY AGAIN'}
                        </span>
                      </td>
                      <td>
                        {gift.isPrize ? (
                          <span style={{
                            fontWeight: '700',
                            color: gift.remainingInventory > 0 ? '#FFFFFF' : '#EF4444'
                          }}>
                            {gift.remainingInventory > 0 ? `${gift.remainingInventory} left` : 'OUT OF STOCK (0)'}
                          </span>
                        ) : (
                          <span style={{ color: '#94A3B8' }}>Unlimited</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        {/* Right Column: Launch Station Controls */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
          <div className="admin-card" style={{ background: 'rgba(0, 23, 61, 0.85)', backdropFilter: 'blur(12px)', border: '2px solid #FFB800' }}>
            <h3 style={{ fontFamily: 'var(--font-heading)', fontSize: '1.4rem', color: '#FFB800', marginBottom: '16px' }}>
              LAUNCH GAME STATION
            </h3>

            {campaigns.length > 1 && (
              <div style={{ marginBottom: '14px' }}>
                <label style={{ display: 'block', fontSize: '0.8rem', color: '#CBD5E1', marginBottom: '6px' }}>
                  Select Campaign
                </label>
                <select
                  value={selectedCampaignId}
                  onChange={(e) => setSelectedCampaignId(e.target.value)}
                  className="admin-select"
                >
                  {campaigns.map(c => (
                    <option key={c.id} value={c.id}>{c.name}</option>
                  ))}
                </select>
              </div>
            )}

            <div style={{ marginBottom: '20px' }}>
              <label style={{ display: 'block', fontSize: '0.8rem', color: '#CBD5E1', marginBottom: '6px' }}>
                Select Active Location / Booth
              </label>
              <select
                value={selectedLocationId}
                onChange={(e) => setSelectedLocationId(e.target.value)}
                className="admin-select"
              >
                {locations.map(loc => (
                  <option key={loc.id} value={loc.id}>
                    📍 {loc.name} ({loc.city})
                  </option>
                ))}
              </select>
            </div>

            <div style={{
              background: 'rgba(255, 184, 0, 0.1)',
              border: '1px dashed #FFB800',
              borderRadius: '10px',
              padding: '12px',
              fontSize: '0.82rem',
              color: '#F1F5F9',
              marginBottom: '20px',
              lineHeight: 1.4
            }}>
              ✅ <strong>Ready for Customer Spins:</strong> Wheel will open in fullscreen mode. Time-based inventory pacing & out-of-stock guard are active.
            </div>

            <button
              onClick={handleLaunch}
              className="claim-btn"
              style={{
                width: '100%',
                display: 'flex',
                justifyContent: 'center',
                alignItems: 'center',
                gap: '10px',
                fontSize: '1.3rem',
                padding: '16px 20px'
              }}
            >
              <Play size={24} fill="#00173D" />
              START GAME NOW
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
