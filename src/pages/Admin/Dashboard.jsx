import React, { useState, useEffect } from 'react';
import { api } from '../../services/api';
import {
  Trophy,
  Package,
  Clock,
  MapPin,
  TrendingUp,
  AlertCircle,
  CheckCircle,
  RotateCw,
  Gift
} from 'lucide-react';

export default function Dashboard({ onNavigateTab, onSelectCampaign }) {
  const [campaigns, setCampaigns] = useState([]);
  const [selectedCampId, setSelectedCampId] = useState('');
  const [locations, setLocations] = useState([]);
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);

  const loadData = async () => {
    try {
      setLoading(true);
      const [camps, locs, recentLogs] = await Promise.all([
        api.getCampaigns(),
        api.getLocations(),
        api.getLogs({ limit: 10 })
      ]);
      setCampaigns(camps);
      setLocations(locs);
      setLogs(recentLogs);
    } catch (err) {
      console.error('Dashboard load error:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
    const interval = setInterval(loadData, 10000); // 10s auto refresh
    return () => clearInterval(interval);
  }, []);

  const activeCampaign = (selectedCampId ? campaigns.find(c => c.id === selectedCampId) : null)
    || campaigns.find(c => c.status === 'active') 
    || campaigns[0];

  const totalSpins = campaigns.reduce((s, c) => s + (c.totalSpins || 0), 0);
  const totalWins = campaigns.reduce((s, c) => s + (c.totalPrizesWon || 0), 0);

  const allPrizeGifts = campaigns.flatMap(c => (c.gifts || []).filter(g => g.isPrize));
  const totalRemainingInventory = allPrizeGifts.reduce((s, g) => s + (g.remainingInventory || 0), 0);
  const totalInitialInventory = allPrizeGifts.reduce((s, g) => s + (g.totalInventory || 0), 0);

  // Time & strict gap calculations for active campaign
  const now = Date.now();
  const startTime = activeCampaign?.startTime ? new Date(activeCampaign.startTime).getTime() : now;
  const elapsedMinutes = Math.max(0, Math.round((now - startTime) / 60000));
  const totalDurationMinutes = activeCampaign?.durationMinutes || 120;
  const progressPercent = Math.min(100, Math.round((elapsedMinutes / totalDurationMinutes) * 100));

  // Strict Gap Between Gifts Calculation
  const totalPrizeInventory = totalInitialInventory || 1;
  const gapMinutes = totalDurationMinutes / totalPrizeInventory;
  const gapSeconds = Math.round(((totalDurationMinutes * 60) / totalPrizeInventory) * 10) / 10;
  
  const lastWonTime = activeCampaign?.lastPrizeWonTime ? new Date(activeCampaign.lastPrizeWonTime).getTime() : 0;
  const secondsSinceLastWin = lastWonTime > 0 ? Math.round((now - lastWonTime) / 1000) : null;
  const isGapReady = secondsSinceLastWin === null || secondsSinceLastWin >= gapSeconds;
  const nextGiftInSeconds = isGapReady ? 0 : Math.max(0, Math.round(gapSeconds - secondsSinceLastWin));

  const actualPrizesGiven = totalInitialInventory - totalRemainingInventory;
  const maxAllowedPrizesSoFar = Math.min(totalInitialInventory, Math.floor(((now - startTime) / 1000) / gapSeconds));

  return (
    <div>
      {/* Header */}
      <div className="admin-page-header">
        <div>
          <h1 className="admin-page-title">Operations Command Center</h1>
          <p style={{ color: '#94A3B8', fontSize: '0.9rem' }}>
            Real-time multi-location monitoring & adaptive gift distribution status
          </p>
        </div>
        <button onClick={loadData} className="admin-btn admin-btn-primary">
          <RotateCw size={16} /> Refresh Metrics
        </button>
      </div>

      {/* Top 4 KPI Cards */}
      <div className="admin-stat-grid">
        <div className="stat-box">
          <div className="stat-icon-wrap" style={{ background: 'rgba(29, 72, 181, 0.35)', color: '#FFB800' }}>
            <TrendingUp size={28} />
          </div>
          <div>
            <div className="stat-value">{totalSpins}</div>
            <div className="stat-label">Total Location Spins</div>
          </div>
        </div>

        <div className="stat-box">
          <div className="stat-icon-wrap" style={{ background: 'rgba(16, 185, 129, 0.2)', color: '#10B981' }}>
            <Trophy size={28} />
          </div>
          <div>
            <div className="stat-value">{totalWins}</div>
            <div className="stat-label">Prizes Awarded</div>
          </div>
        </div>

        <div className="stat-box">
          <div className="stat-icon-wrap" style={{ background: 'rgba(59, 130, 246, 0.2)', color: '#3B82F6' }}>
            <Package size={28} />
          </div>
          <div>
            <div className="stat-value">{totalRemainingInventory}</div>
            <div className="stat-label">Inventory Remaining (of {totalInitialInventory})</div>
          </div>
        </div>

        <div className="stat-box">
          <div className="stat-icon-wrap" style={{ background: 'rgba(245, 158, 11, 0.2)', color: '#F59E0B' }}>
            <MapPin size={28} />
          </div>
          <div>
            <div className="stat-value">{locations.length}</div>
            <div className="stat-label">Live Active Booths</div>
          </div>
        </div>
      </div>

      {/* Time-Based Distribution Pacing Monitor */}
      <div className="admin-card" style={{ border: '2px solid rgba(255, 184, 0, 0.3)' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px', flexWrap: 'wrap', gap: '10px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <Clock size={22} color="#FFB800" />
            <h3 style={{ fontFamily: 'var(--font-heading)', fontSize: '1.25rem', color: '#FFFFFF' }}>
              TIME-BASED GIFT DISTRIBUTION PACING ENGINE
            </h3>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <span style={{ fontSize: '0.8rem', color: '#94A3B8' }}>Pacing For:</span>
            <select
              value={activeCampaign?.id || ''}
              onChange={(e) => {
                setSelectedCampId(e.target.value);
                if (onSelectCampaign) onSelectCampaign(e.target.value);
              }}
              className="admin-select"
              style={{
                fontSize: '0.8rem',
                padding: '4px 10px',
                borderRadius: '8px',
                background: 'rgba(255, 184, 0, 0.15)',
                border: '1px solid #FFB800',
                color: '#FFB800',
                fontWeight: '700'
              }}
            >
              {campaigns.map(c => (
                <option key={c.id} value={c.id}>
                  {c.name} {c.status === 'active' ? '●' : '(inactive)'}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Progress bar */}
        <div style={{ marginBottom: '16px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.85rem', color: '#CBD5E1', marginBottom: '6px' }}>
            <span>
              Elapsed Time: <strong>{elapsedMinutes} mins</strong> / Configured Total: <strong>{totalDurationMinutes} mins</strong>
            </span>
            <span style={{ fontWeight: '700', color: '#FFB800' }}>{progressPercent}% Complete</span>
          </div>
          <div style={{ width: '100%', height: '12px', background: '#071536', borderRadius: '6px', overflow: 'hidden' }}>
            <div
              style={{
                width: `${progressPercent}%`,
                height: '100%',
                background: 'linear-gradient(90deg, #1D48B5, #FFB800)',
                borderRadius: '6px',
                transition: 'width 0.5s ease'
              }}
            />
          </div>
        </div>

        {/* Pacing Diagnostics Grid */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '16px', background: 'rgba(0, 20, 50, 0.6)', padding: '16px', borderRadius: '12px' }}>
          <div>
            <div style={{ fontSize: '0.75rem', color: '#94A3B8' }}>Strict Interval / Gap Between Gifts</div>
            <div style={{ fontSize: '1.15rem', fontWeight: '700', color: '#FFB800' }}>
              {gapSeconds} seconds <span style={{ fontSize: '0.8rem', color: '#CBD5E1' }}>({gapMinutes.toFixed(2)}m)</span>
            </div>
            <div style={{ fontSize: '0.7rem', color: '#64748B', marginTop: '2px' }}>
              Formula: {totalDurationMinutes}m ÷ {totalPrizeInventory} gifts
            </div>
          </div>
          <div>
            <div style={{ fontSize: '0.75rem', color: '#94A3B8' }}>Current Gap Status</div>
            <div style={{ fontSize: '1.05rem', fontWeight: '700', color: isGapReady ? '#10B981' : '#F59E0B' }}>
              {isGapReady ? '🎲 Gift Satisfied (Random Draw Active)' : `⏳ Cooldown (${nextGiftInSeconds}s left)`}
            </div>
            <div style={{ fontSize: '0.7rem', color: isGapReady ? '#10B981' : '#64748B', marginTop: '2px' }}>
              {isGapReady 
                ? 'Randomly draws each spin; only available gifts win' 
                : (secondsSinceLastWin !== null ? `Last win was ${secondsSinceLastWin}s ago` : 'First prize ready')}
            </div>
          </div>
          <div>
            <div style={{ fontSize: '0.75rem', color: '#94A3B8' }}>Period Protection Quota</div>
            <div style={{ fontSize: '1.05rem', fontWeight: '700', color: '#60A5FA' }}>
              {actualPrizesGiven} / {maxAllowedPrizesSoFar} allowed
            </div>
            <div style={{ fontSize: '0.7rem', color: '#10B981', marginTop: '2px', display: 'flex', alignItems: 'center', gap: '4px' }}>
              <CheckCircle size={12} /> Stock strictly preserved for entire period
            </div>
          </div>
        </div>
      </div>

      {/* Two Column Layout: Multi-Location Status & Live Winner Logs */}
      <div className="dashboard-split-grid">
        {/* Left: Multi-Location Status */}
        <div className="admin-card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
            <h3 style={{ fontFamily: 'var(--font-heading)', fontSize: '1.2rem', color: '#FFFFFF' }}>
              Live Location Booths
            </h3>
            <button onClick={() => onNavigateTab('locations')} className="admin-btn admin-btn-gold" style={{ fontSize: '0.8rem', padding: '6px 12px' }}>
              Manage Booths
            </button>
          </div>

          <table className="admin-table">
            <thead>
              <tr>
                <th>Location / Booth</th>
                <th>Spins</th>
                <th>Prizes Won</th>
                <th>Win Rate</th>
              </tr>
            </thead>
            <tbody>
              {locations.map(loc => {
                const rate = loc.spinCount > 0 ? Math.round((loc.winCount / loc.spinCount) * 100) : 0;
                return (
                  <tr key={loc.id}>
                    <td>
                      <div style={{ fontWeight: '600', color: '#FFFFFF' }}>{loc.name}</div>
                      <div style={{ fontSize: '0.75rem', color: '#94A3B8' }}>{loc.city} ({loc.code})</div>
                    </td>
                    <td>{loc.spinCount || 0}</td>
                    <td style={{ color: '#10B981', fontWeight: '700' }}>{loc.winCount || 0}</td>
                    <td>
                      <span style={{
                        padding: '2px 8px',
                        borderRadius: '4px',
                        background: 'rgba(29, 72, 181, 0.3)',
                        fontSize: '0.8rem',
                        fontWeight: '600'
                      }}>
                        {rate}%
                      </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {/* Right: Live Spin Winner Logs */}
        <div className="admin-card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
            <h3 style={{ fontFamily: 'var(--font-heading)', fontSize: '1.2rem', color: '#FFFFFF' }}>
              Recent Spin Events
            </h3>
            <button onClick={() => onNavigateTab('logs')} className="admin-btn admin-btn-primary" style={{ fontSize: '0.8rem', padding: '6px 12px' }}>
              View All Logs
            </button>
          </div>

          {logs.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '30px', color: '#94A3B8', fontSize: '0.9rem' }}>
              No spins recorded yet. Start customer spins on the wheel station!
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
              {logs.map(log => (
                <div
                  key={log.id}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    background: 'rgba(7, 21, 54, 0.6)',
                    border: '1px solid rgba(255,255,255,0.06)',
                    borderRadius: '10px',
                    padding: '10px 14px'
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                    <div style={{
                      width: '32px',
                      height: '32px',
                      borderRadius: '8px',
                      background: log.isPrize ? 'rgba(255, 184, 0, 0.2)' : 'rgba(148, 163, 184, 0.1)',
                      display: 'flex',
                      justifyContent: 'center',
                      alignItems: 'center',
                      color: log.isPrize ? '#FFB800' : '#94A3B8'
                    }}>
                      {log.isPrize ? <Gift size={18} /> : <Clock size={18} />}
                    </div>
                    <div>
                      <div style={{ fontWeight: '600', fontSize: '0.88rem', color: log.isPrize ? '#FFB800' : '#E2E8F0' }}>
                        {log.giftName}
                      </div>
                      <div style={{ fontSize: '0.75rem', color: '#94A3B8' }}>
                        📍 {log.locationName} • by {log.operatorName}
                      </div>
                    </div>
                  </div>
                  <div style={{ textAlign: 'right' }}>
                    <span style={{
                      fontSize: '0.75rem',
                      padding: '2px 8px',
                      borderRadius: '4px',
                      background: log.isPrize ? 'rgba(16, 185, 129, 0.2)' : 'rgba(148, 163, 184, 0.15)',
                      color: log.isPrize ? '#10B981' : '#94A3B8',
                      fontWeight: '700'
                    }}>
                      {log.isPrize ? 'WON' : 'TRY AGAIN'}
                    </span>
                    <div style={{ fontSize: '0.7rem', color: '#64748B', marginTop: '2px' }}>
                      {new Date(log.timestamp).toLocaleTimeString()}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
