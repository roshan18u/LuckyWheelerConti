import React, { useState, useEffect } from 'react';
import { api } from '../../services/api';
import WinnersPosterModal from '../../components/WinnersPosterModal';
import {
  Trophy,
  Package,
  Clock,
  MapPin,
  TrendingUp,
  AlertCircle,
  CheckCircle,
  RotateCw,
  Gift,
  Play
} from 'lucide-react';

export default function Dashboard({
  selectedCampaignId = '',
  onSelectCampaign,
  onLaunchGame,
  onNavigateTab,
  user
}) {
  const isHrUser = user?.role === 'HR_USER';
  const [campaigns, setCampaigns] = useState([]);
  const [locations, setLocations] = useState([]);
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showWinnersPoster, setShowWinnersPoster] = useState(false);

  const loadData = async () => {
    try {
      setLoading(true);
      const [camps, locs, recentLogs] = await Promise.all([
        api.getCampaigns(),
        api.getLocations(),
        api.getLogs({ limit: 12 })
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

  // Synchronized active campaign driven exclusively by the single global campaign selector
  const activeCampaign = (selectedCampaignId ? campaigns.find(c => c.id === selectedCampaignId) : null)
    || campaigns.find(c => c.status === 'active')
    || campaigns[0];

  // Campaign-specific metrics
  const campaignSpins = activeCampaign?.totalSpins || 0;
  const campaignWins = activeCampaign?.totalPrizesWon || 0;

  const prizeGifts = (activeCampaign?.gifts || []).filter(g => g.isPrize);
  const totalRemainingInventory = prizeGifts.reduce((s, g) => s + (g.remainingInventory || 0), 0);
  const totalInitialInventory = prizeGifts.reduce((s, g) => s + (g.totalInventory || 0), 0);

  const allocatedLocations = locations.filter(l =>
    activeCampaign?.assignedLocations && activeCampaign.assignedLocations.includes(l.id)
  );
  const activeBoothsCount = allocatedLocations.length > 0 ? allocatedLocations.length : locations.length;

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

  // Participant-based dynamic pacing metrics (when targetParticipants > 0)
  const targetParticipants = Number(activeCampaign?.targetParticipants) || 0;
  const isParticipantMode = targetParticipants > 0;
  const dailySpinLimit = Number(activeCampaign?.dailySpinLimit) > 0 ? Number(activeCampaign.dailySpinLimit) : 3;
  const dailyTargetSpins = targetParticipants * dailySpinLimit;
  const spinsDoneToday = activeCampaign?.dailyStats?.spinsDoneToday ?? 0;
  const dailyPendingSpins = Math.max(0, dailyTargetSpins - spinsDoneToday);
  const dailyAllocatedGifts = activeCampaign?.dailyStats?.dailyAllocatedGifts ?? 0;
  const prizesWonToday = activeCampaign?.dailyStats?.prizesWonToday ?? 0;
  const dailyRemainingGifts = activeCampaign?.dailyStats?.dailyRemainingGifts ?? 0;
  const currentWinProb = (isParticipantMode && dailyRemainingGifts > 0)
    ? Math.min(100, (dailyRemainingGifts / Math.max(1, dailyPendingSpins)) * 100).toFixed(2)
    : '0.00';
  const participantProgressPercent = dailyTargetSpins > 0
    ? Math.min(100, Math.round((spinsDoneToday / dailyTargetSpins) * 100))
    : 0;

  return (
    <div>
      {/* Header with Quick Action & Refresh */}
      <div className="admin-page-header">
        <div>
          <h1 className="admin-page-title">Operations Command Center</h1>
          <p style={{ color: '#94A3B8', fontSize: '0.9rem', display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap', marginTop: '4px' }}>
            <span>Live telemetry & gift distribution pacing for:</span>
            <span style={{ color: '#FFB800', fontWeight: '700', background: 'rgba(255, 184, 0, 0.15)', padding: '2px 8px', borderRadius: '4px', border: '1px solid rgba(255, 184, 0, 0.3)' }}>
              🎁 {activeCampaign?.name || 'Selected Campaign'}
            </span>
          </p>
        </div>

        <div style={{ display: 'flex', gap: '10px', alignItems: 'center', flexWrap: 'wrap' }}>
          {!isHrUser && onLaunchGame && (
            <button
              onClick={() => onLaunchGame(activeCampaign?.id)}
              className="admin-btn"
              style={{
                background: 'linear-gradient(135deg, #10B981 0%, #059669 100%)',
                color: '#FFFFFF',
                border: '1px solid #10B981',
                boxShadow: '0 4px 12px rgba(16, 185, 129, 0.35)',
                fontWeight: '700',
                padding: '8px 16px',
                display: 'flex',
                alignItems: 'center',
                gap: '6px'
              }}
              title="Launch Wheel Station with currently selected campaign"
            >
              <Play size={16} fill="#FFFFFF" /> Launch Wheel Station
            </button>
          )}
          <button onClick={loadData} className="admin-btn admin-btn-primary">
            <RotateCw size={16} /> Refresh Metrics
          </button>
        </div>
      </div>

      {/* Top 4 KPI Cards - Live Synchronized to Selected Campaign */}
      <div className="admin-stat-grid">
        <div className="stat-box">
          <div className="stat-icon-wrap" style={{ background: 'rgba(29, 72, 181, 0.35)', color: '#FFB800' }}>
            <TrendingUp size={28} />
          </div>
          <div>
            <div className="stat-value">{campaignSpins}</div>
            <div className="stat-label">Total Campaign Spins</div>
          </div>
        </div>

        <div
          className="stat-box"
          onClick={() => setShowWinnersPoster(true)}
          role="button"
          tabIndex={0}
          onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') setShowWinnersPoster(true); }}
          title="Click to view & download winner poster image for email"
          style={{
            cursor: 'pointer',
            border: '1px solid rgba(16, 185, 129, 0.45)',
            transition: 'transform 0.15s ease, border-color 0.15s ease'
          }}
        >
          <div className="stat-icon-wrap" style={{ background: 'rgba(16, 185, 129, 0.2)', color: '#10B981' }}>
            <Trophy size={28} />
          </div>
          <div>
            <div className="stat-value">{campaignWins}</div>
            <div className="stat-label">Prizes Awarded</div>
            <div style={{ fontSize: '0.68rem', color: '#10B981', fontWeight: '700', marginTop: '2px' }}>
              Click to Download Winner Poster →
            </div>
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
            <div className="stat-value">{activeBoothsCount}</div>
            <div className="stat-label">Live Active Booths</div>
          </div>
        </div>
      </div>

      {/* Time-Based Distribution Pacing Monitor (Synchronized with single campaign selector) */}
      <div className="admin-card" style={{ border: '2px solid rgba(255, 184, 0, 0.3)' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px', flexWrap: 'wrap', gap: '10px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <Clock size={22} color="#FFB800" />
            <h3 style={{ fontFamily: 'var(--font-heading)', fontSize: '1.25rem', color: '#FFFFFF' }}>
              TIME-BASED GIFT DISTRIBUTION PACING ENGINE
            </h3>
          </div>

          {/* Synchronized Display Badge - NO duplicate dropdown */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <span style={{ fontSize: '0.8rem', color: '#94A3B8' }}>Pacing For:</span>
            <div style={{
              fontSize: '0.82rem',
              padding: '5px 12px',
              borderRadius: '8px',
              background: 'rgba(0, 56, 130, 0.5)',
              border: '1px solid #FFB800',
              color: '#FFB800',
              fontWeight: '700',
              display: 'inline-flex',
              alignItems: 'center',
              gap: '6px'
            }}>
              <span>🎁 {activeCampaign?.name || 'Selected Campaign'}</span>
              <span style={{
                fontSize: '0.68rem',
                background: activeCampaign?.status === 'active' ? '#10B981' : '#F59E0B',
                color: '#00173D',
                padding: '1px 6px',
                borderRadius: '999px',
                fontWeight: '800',
                textTransform: 'uppercase'
              }}>
                {activeCampaign?.status || 'Active'}
              </span>
            </div>
          </div>
        </div>

        {/* Progress bar */}
        <div style={{ marginBottom: '16px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.85rem', color: '#CBD5E1', marginBottom: '6px' }}>
            {isParticipantMode ? (
              <>
                <span>
                  Today&apos;s Spins: <strong>{spinsDoneToday}</strong> / Target: <strong>{dailyTargetSpins}</strong> ({dailyPendingSpins} pending)
                </span>
                <span style={{ fontWeight: '700', color: '#FFB800' }}>{participantProgressPercent}% Complete</span>
              </>
            ) : (
              <>
                <span>
                  Elapsed Time: <strong>{elapsedMinutes} mins</strong> / Configured Total: <strong>{totalDurationMinutes} mins</strong>
                </span>
                <span style={{ fontWeight: '700', color: '#FFB800' }}>{progressPercent}% Complete</span>
              </>
            )}
          </div>
          <div style={{ width: '100%', height: '12px', background: '#071536', borderRadius: '6px', overflow: 'hidden' }}>
            <div
              style={{
                width: `${isParticipantMode ? participantProgressPercent : progressPercent}%`,
                height: '100%',
                background: 'linear-gradient(90deg, #1D48B5, #FFB800)',
                borderRadius: '6px',
                transition: 'width 0.5s ease'
              }}
            />
          </div>
        </div>

        {/* Pacing Diagnostics Grid */}
        {isParticipantMode ? (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '16px', background: 'rgba(0, 20, 50, 0.6)', padding: '16px', borderRadius: '12px' }}>
            <div>
              <div style={{ fontSize: '0.75rem', color: '#94A3B8' }}>Daily Pending Spins</div>
              <div style={{ fontSize: '1.15rem', fontWeight: '700', color: '#FFB800' }}>
                {dailyPendingSpins} <span style={{ fontSize: '0.8rem', color: '#CBD5E1' }}>of {dailyTargetSpins} left</span>
              </div>
              <div style={{ fontSize: '0.7rem', color: '#64748B', marginTop: '2px' }}>
                {targetParticipants} participants &times; {dailySpinLimit} spins/day
              </div>
            </div>
            <div>
              <div style={{ fontSize: '0.75rem', color: '#94A3B8' }}>Auto-Adjusted Win Chance</div>
              <div style={{ fontSize: '1.05rem', fontWeight: '700', color: dailyRemainingGifts > 0 ? '#10B981' : '#F59E0B' }}>
                {dailyRemainingGifts > 0 ? `🎲 ${currentWinProb}% per spin` : '✅ Daily Gift Quota Satisfied'}
              </div>
              <div style={{ fontSize: '0.7rem', color: dailyRemainingGifts > 0 ? '#10B981' : '#94A3B8', marginTop: '2px' }}>
                {dailyRemainingGifts > 0
                  ? `${dailyRemainingGifts} gifts ÷ ${Math.max(1, dailyPendingSpins)} pending spins (no time cooldown)`
                  : `All ${dailyAllocatedGifts} gifts awarded today`}
              </div>
            </div>
            <div>
              <div style={{ fontSize: '0.75rem', color: '#94A3B8' }}>Today&apos;s Gift Allocation</div>
              <div style={{ fontSize: '1.05rem', fontWeight: '700', color: '#60A5FA' }}>
                {prizesWonToday} / {dailyAllocatedGifts} awarded ({dailyRemainingGifts} left)
              </div>
              <div style={{ fontSize: '0.7rem', color: '#10B981', marginTop: '2px', display: 'flex', alignItems: 'center', gap: '4px' }}>
                <CheckCircle size={12} /> Day {activeCampaign?.dailyStats?.dayIndex || 1} of {activeCampaign?.dailyStats?.totalDays || 1}
              </div>
            </div>
          </div>
        ) : (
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
        )}
      </div>

      {/* Two Column Layout: Multi-Location Status & Live Winner Logs */}
      <div className="dashboard-split-grid">
        {/* Left: Multi-Location Status */}
        <div className="admin-card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
            <div>
              <h3 style={{ fontFamily: 'var(--font-heading)', fontSize: '1.2rem', color: '#FFFFFF' }}>
                Live Location Booths
              </h3>
              <p style={{ fontSize: '0.75rem', color: '#94A3B8', marginTop: '2px' }}>
                Participating retail branches for this campaign
              </p>
            </div>
            {!isHrUser && (
              <button onClick={() => onNavigateTab('locations')} className="admin-btn admin-btn-gold" style={{ fontSize: '0.8rem', padding: '6px 12px' }}>
                Manage Booths
              </button>
            )}
          </div>

          <table className="admin-table">
            <thead>
              <tr>
                <th>Location / Booth</th>
                <th>Campaign Allocation</th>
                <th>Spins</th>
                <th>Prizes Won</th>
                <th>Win Rate</th>
              </tr>
            </thead>
            <tbody>
              {locations.map(loc => {
                const isAssigned = activeCampaign?.assignedLocations && activeCampaign.assignedLocations.includes(loc.id);
                const rate = loc.spinCount > 0 ? Math.round((loc.winCount / loc.spinCount) * 100) : 0;
                return (
                  <tr key={loc.id} style={{ opacity: isAssigned ? 1 : 0.65 }}>
                    <td>
                      <div style={{ fontWeight: '600', color: '#FFFFFF' }}>{loc.name}</div>
                      <div style={{ fontSize: '0.75rem', color: '#94A3B8' }}>{loc.city} ({loc.code})</div>
                    </td>
                    <td>
                      <span style={{
                        padding: '2px 8px',
                        borderRadius: '4px',
                        fontSize: '0.74rem',
                        fontWeight: '700',
                        background: isAssigned ? 'rgba(16, 185, 129, 0.2)' : 'rgba(255, 255, 255, 0.05)',
                        color: isAssigned ? '#10B981' : '#94A3B8',
                        border: `1px solid ${isAssigned ? 'rgba(16, 185, 129, 0.4)' : 'rgba(255, 255, 255, 0.1)'}`
                      }}>
                        {isAssigned ? '📍 Active for Campaign' : 'Not Allocated'}
                      </span>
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
            <div>
              <h3 style={{ fontFamily: 'var(--font-heading)', fontSize: '1.2rem', color: '#FFFFFF' }}>
                Recent Spin Events
              </h3>
              <p style={{ fontSize: '0.75rem', color: '#94A3B8', marginTop: '2px' }}>
                Live nationwide customer spin audit stream
              </p>
            </div>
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
              {logs.map(log => {
                const isForCurrentCamp = log.campaignId === activeCampaign?.id;
                return (
                  <div
                    key={log.id}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      background: isForCurrentCamp ? 'rgba(7, 21, 54, 0.75)' : 'rgba(7, 21, 54, 0.4)',
                      border: isForCurrentCamp ? '1px solid rgba(255, 184, 0, 0.25)' : '1px solid rgba(255,255,255,0.05)',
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
                          📍 {log.locationName} • by {log.operatorName} {log.campaignName && `• 🎁 ${log.campaignName}`}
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
                );
              })}
            </div>
          )}
        </div>
      </div>

      <WinnersPosterModal
        isOpen={showWinnersPoster}
        onClose={() => setShowWinnersPoster(false)}
        campaign={activeCampaign}
      />
    </div>
  );
}
