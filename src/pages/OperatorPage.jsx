import React, { useState, useEffect } from 'react';
import { api } from '../services/api';
import { Play, MapPin, Clock, Package, Trophy, Shield, LogOut, AlertCircle, CheckCircle2 } from 'lucide-react';

export default function OperatorPage({ user, onStartGame, onNavigateAdmin, onLogout }) {
  const [profile, setProfile] = useState(user);
  const [campaigns, setCampaigns] = useState([]);
  const [locations, setLocations] = useState([]);
  const [selectedCampaignId, setSelectedCampaignId] = useState('');
  const [selectedLocationId, setSelectedLocationId] = useState('');
  const [loading, setLoading] = useState(true);

  const loadData = async () => {
    try {
      setLoading(true);

      // 1. Fetch fresh user profile to ensure permissions reflect latest database assignments
      let currentProfile = user;
      try {
        const meRes = await api.getMe();
        if (meRes?.user) {
          currentProfile = meRes.user;
          setProfile(meRes.user);
          localStorage.setItem('user', JSON.stringify(meRes.user));
        }
      } catch (authErr) {
        // Fallback to prop user if session endpoint is unavailable
        currentProfile = user;
      }

      // 2. Fetch all campaigns and locations
      const [allCamps, allLocs] = await Promise.all([
        api.getCampaigns(),
        api.getLocations()
      ]);

      // 3. Filter locations allocated to this user (Admins see all)
      let userLocs = allLocs;
      if (currentProfile?.role !== 'admin' && currentProfile?.assignedLocations?.length > 0) {
        userLocs = allLocs.filter(l => currentProfile.assignedLocations.includes(l.id));
      }

      // 4. Filter campaigns:
      // RULE A: Operators can ONLY see ACTIVE campaigns! Completed and paused campaigns are strictly hidden.
      const activeCamps = currentProfile?.role === 'admin'
        ? allCamps
        : allCamps.filter(c => c.status === 'active');

      // RULE B: Strict Allocation:
      // If operator has specific assigned campaigns, ONLY show those assigned campaigns.
      // If operator has "All Active" (empty assignedCampaigns), show active campaigns linked to their locations.
      let userCamps = activeCamps;
      if (currentProfile?.role !== 'admin') {
        const hasDirectCamps = Array.isArray(currentProfile?.assignedCampaigns) && currentProfile.assignedCampaigns.length > 0;
        const hasLocations = Array.isArray(currentProfile?.assignedLocations) && currentProfile.assignedLocations.length > 0;

        if (hasDirectCamps) {
          // STRICT ASSIGNMENT: Show ONLY campaigns matching the user's assignedCampaigns array
          userCamps = activeCamps.filter(c => currentProfile.assignedCampaigns.includes(c.id));
        } else if (hasLocations) {
          // Fallback to active campaigns running at their assigned locations
          userCamps = activeCamps.filter(c =>
            !c.assignedLocations || c.assignedLocations.length === 0 ||
            c.assignedLocations.some(locId => currentProfile.assignedLocations.includes(locId))
          );
        } else {
          userCamps = [];
        }
      }

      setCampaigns(userCamps);
      setLocations(userLocs);

      // Pre-select location
      const initialLocId = userLocs.length > 0 ? userLocs[0].id : '';
      setSelectedLocationId(initialLocId);

      // Pre-select campaign matching this location if possible
      const campsForLoc = initialLocId
        ? userCamps.filter(c => !c.assignedLocations || c.assignedLocations.length === 0 || c.assignedLocations.includes(initialLocId))
        : userCamps;

      const initialCampId = campsForLoc.length > 0 ? campsForLoc[0].id : (userCamps[0]?.id || '');
      setSelectedCampaignId(initialCampId);

    } catch (err) {
      console.error('Failed to load operator portal data:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [user]);

  // Filter campaigns available at the currently selected location
  const availableCampaigns = selectedLocationId
    ? campaigns.filter(c => !c.assignedLocations || c.assignedLocations.length === 0 || c.assignedLocations.includes(selectedLocationId))
    : campaigns;

  const activeCampaign = availableCampaigns.find(c => c.id === selectedCampaignId) || availableCampaigns[0] || campaigns[0];
  const activeLocation = locations.find(l => l.id === selectedLocationId) || locations[0];

  const handleLaunch = () => {
    if (!activeCampaign) {
      alert('No active assigned promotion campaign available.');
      return;
    }
    if (activeCampaign.status !== 'active') {
      alert('This campaign is currently paused or completed.');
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
        backgroundImage: 'url(/assets/stage_continental_xmas.jpg)',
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
          <img src="/assets/ContinentalLogo.png" alt="Continental" style={{ height: '42px', objectFit: 'contain', background: '#FFFFFF', padding: '4px 8px', borderRadius: '6px' }} />
          <div>
            <div style={{ fontSize: '0.8rem', color: '#94A3B8' }}>Logged in as:</div>
            <div style={{ fontWeight: '700', color: '#FFB800', fontSize: '1.05rem' }}>
              {profile?.name || user?.name} {profile?.role === 'admin' ? '(Administrator)' : '(Operator)'}
            </div>
          </div>
        </div>

        <div style={{ display: 'flex', gap: '10px' }}>
          {profile?.role === 'admin' && (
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
          {activeCampaign ? (
            <>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
                <div>
                  <span style={{ fontSize: '0.78rem', color: '#FFB800', textTransform: 'uppercase', letterSpacing: '1px', fontWeight: '700' }}>
                    Assigned Promotion Campaign
                  </span>
                  <h2 style={{ fontFamily: 'var(--font-heading)', fontSize: '1.8rem', color: '#FFFFFF', marginTop: '4px' }}>
                    {activeCampaign.name}
                  </h2>
                </div>
                <span style={{
                  background: activeCampaign.status === 'active' ? '#10B981' : '#F59E0B',
                  color: '#00173D',
                  fontSize: '0.75rem',
                  fontWeight: '800',
                  padding: '4px 12px',
                  borderRadius: '999px',
                  textTransform: 'uppercase'
                }}>
                  {activeCampaign.status}
                </span>
              </div>

              <p style={{ color: '#CBD5E1', fontSize: '0.92rem', marginBottom: '24px', lineHeight: 1.5 }}>
                {activeCampaign.description || 'Exclusive lucky wheel game station for Continental Insurance.'}
              </p>

              {/* Quick Metrics */}
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '14px', marginBottom: '24px' }}>
                <div style={{ background: 'rgba(0, 15, 40, 0.6)', border: '1px solid rgba(255,255,255,0.08)', borderRadius: '12px', padding: '14px' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '6px', color: '#94A3B8', fontSize: '0.8rem', marginBottom: '6px' }}>
                    <Clock size={15} color="#FFB800" />
                    <span>Configured Duration</span>
                  </div>
                  <div style={{ fontFamily: 'var(--font-heading)', fontSize: '1.5rem', fontWeight: '700', color: '#FFFFFF' }}>
                    {activeCampaign.durationMinutes || 120} <span style={{ fontSize: '0.9rem', color: '#94A3B8' }}>mins</span>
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
                    {activeCampaign.totalSpins || 0}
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
            </>
          ) : (
            <div style={{ padding: '40px 20px', textAlign: 'center' }}>
              <AlertCircle size={48} color="#FFB800" style={{ margin: '0 auto 16px' }} />
              <h3 style={{ color: '#FFB800', fontFamily: 'var(--font-heading)', fontSize: '1.4rem', marginBottom: '8px' }}>
                No Active Promotions Available
              </h3>
              <p style={{ color: '#94A3B8', fontSize: '0.9rem', maxWidth: '420px', margin: '0 auto 16px', lineHeight: 1.5 }}>
                There are currently no active promotion campaigns allocated to your operator account for this location.
                Completed and paused campaigns are not visible.
              </p>
              <div style={{ fontSize: '0.82rem', color: '#CBD5E1', background: 'rgba(255,255,255,0.05)', padding: '10px 14px', borderRadius: '8px', display: 'inline-block' }}>
                Please contact the System Administrator to allocate an active campaign.
              </div>
            </div>
          )}
        </div>

        {/* Right Column: Launch Station Controls */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
          <div className="admin-card" style={{ background: 'rgba(0, 23, 61, 0.85)', backdropFilter: 'blur(12px)', border: '2px solid #FFB800' }}>
            <h3 style={{ fontFamily: 'var(--font-heading)', fontSize: '1.4rem', color: '#FFB800', marginBottom: '16px' }}>
              LAUNCH GAME STATION
            </h3>

            {/* Campaign Selection: If operator has multiple allowed active campaigns, show selector. If only 1, show dedicated badge. */}
            {availableCampaigns.length > 1 ? (
              <div style={{ marginBottom: '16px' }}>
                <label style={{ display: 'block', fontSize: '0.8rem', color: '#CBD5E1', marginBottom: '6px' }}>
                  Select Assigned Promotion ({availableCampaigns.length} Active)
                </label>
                <select
                  value={selectedCampaignId}
                  onChange={(e) => setSelectedCampaignId(e.target.value)}
                  className="admin-select"
                >
                  {availableCampaigns.map(c => (
                    <option key={c.id} value={c.id}>🎁 {c.name}</option>
                  ))}
                </select>
              </div>
            ) : availableCampaigns.length === 1 ? (
              <div style={{ marginBottom: '16px' }}>
                <label style={{ display: 'block', fontSize: '0.8rem', color: '#CBD5E1', marginBottom: '6px' }}>
                  Allocated Active Campaign
                </label>
                <div style={{
                  padding: '10px 14px',
                  background: 'rgba(0, 56, 130, 0.4)',
                  border: '1px solid rgba(0, 229, 255, 0.4)',
                  borderRadius: '8px',
                  color: '#FFB800',
                  fontWeight: '700',
                  fontSize: '0.92rem',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: '8px'
                }}>
                  <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                    🎁 {availableCampaigns[0].name}
                  </span>
                  <span style={{ fontSize: '0.7rem', background: '#10B981', color: '#00173D', padding: '2px 8px', borderRadius: '999px', fontWeight: '800', flexShrink: 0 }}>
                    ACTIVE
                  </span>
                </div>
              </div>
            ) : null}

            {/* Location Selection */}
            {locations.length > 1 ? (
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
                      📍 {loc.name} {loc.city ? `(${loc.city})` : ''}
                    </option>
                  ))}
                </select>
              </div>
            ) : locations.length === 1 ? (
              <div style={{ marginBottom: '20px' }}>
                <label style={{ display: 'block', fontSize: '0.8rem', color: '#CBD5E1', marginBottom: '6px' }}>
                  Allocated Location Booth
                </label>
                <div style={{
                  padding: '10px 14px',
                  background: 'rgba(255, 255, 255, 0.05)',
                  border: '1px solid rgba(255, 255, 255, 0.15)',
                  borderRadius: '8px',
                  color: '#FFFFFF',
                  fontWeight: '600',
                  fontSize: '0.92rem'
                }}>
                  📍 {locations[0].name} {locations[0].city ? `(${locations[0].city})` : ''}
                </div>
              </div>
            ) : null}

            <div style={{
              background: activeCampaign ? 'rgba(255, 184, 0, 0.1)' : 'rgba(239, 68, 68, 0.1)',
              border: `1px dashed ${activeCampaign ? '#FFB800' : '#EF4444'}`,
              borderRadius: '10px',
              padding: '12px',
              fontSize: '0.82rem',
              color: '#F1F5F9',
              marginBottom: '20px',
              lineHeight: 1.4
            }}>
              {activeCampaign ? (
                <>
                  ✅ <strong>Ready for Customer Spins:</strong> Wheel opens in fullscreen kiosk mode. Time-based inventory pacing & out-of-stock exclusion are active.
                </>
              ) : (
                <>
                  ⚠️ <strong>No Active Campaign:</strong> No active campaign is authorized for this operator terminal.
                </>
              )}
            </div>

            <button
              onClick={handleLaunch}
              disabled={!activeCampaign}
              className="claim-btn"
              style={{
                width: '100%',
                display: 'flex',
                justifyContent: 'center',
                alignItems: 'center',
                gap: '10px',
                fontSize: '1.3rem',
                padding: '16px 20px',
                opacity: activeCampaign ? 1 : 0.4,
                cursor: activeCampaign ? 'pointer' : 'not-allowed'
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
