import React, { useState, useEffect, useRef } from 'react';
import Wheel from '../components/Wheel';
import WinnerModal from '../components/WinnerModal';
import TryAgainModal from '../components/TryAgainModal';
import { sounds } from '../components/SoundManager';
import { api } from '../services/api';
import { Maximize2, Minimize2, Volume2, VolumeX, Shield, LogOut, AlertTriangle, UserCheck, Trophy, X, Gift, Clock, Calendar, Sparkles, RotateCcw } from 'lucide-react';

export default function GamePage({
  campaignId,
  locationId,
  staffEpf = '',
  isPublicStaffMode = false,
  user,
  onExit,
  onNavigateAdmin
}) {
  const [campaign, setCampaign] = useState(null);
  const [theme, setTheme] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [spinError, setSpinError] = useState('');
  const [staffStatus, setStaffStatus] = useState(null);
  const [scheduleStatus, setScheduleStatus] = useState(null);

  const [isSpinning, setIsSpinning] = useState(false);
  const [targetPrizeIndex, setTargetPrizeIndex] = useState(0);
  const [currentWinner, setCurrentWinner] = useState(null);
  const [showWinnerModal, setShowWinnerModal] = useState(false);
  const [showTryAgainModal, setShowTryAgainModal] = useState(false);
  const [showWinnersModal, setShowWinnersModal] = useState(false);
  const [winnersScope, setWinnersScope] = useState('today');
  const [winnersList, setWinnersList] = useState([]);
  const [winnersLoading, setWinnersLoading] = useState(false);
  
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const [remainingMinutes, setRemainingMinutes] = useState(120);

  // Load campaign & theme
  const loadData = async () => {
    try {
      setLoading(true);
      setError(null);
      setSpinError('');

      if (isPublicStaffMode) {
        if (!staffEpf) {
          setError('Staff EPF number is missing from the link. Please open this X-mas Raffle Draw from the Continental Insurance Intranet Portal.');
          return;
        }
        if (!campaignId) {
          setError('No active X-mas Raffle Draw specified.');
          return;
        }
        const pubData = await api.getPublicCampaign(campaignId, staffEpf);
        const campData = pubData.campaign;
        const effectiveTheme = pubData.theme;

        setScheduleStatus(pubData.scheduleStatus);
        setStaffStatus(pubData.staffStatus);

        if (pubData.scheduleStatus && !pubData.scheduleStatus.isOpen) {
          setError(pubData.scheduleStatus.reason);
          setTheme(effectiveTheme);
          return;
        }

        if (pubData.staffStatus && pubData.staffStatus.spinsRemaining <= 0) {
          setSpinError(`Daily spin limit reached! Staff EPF ${pubData.staffStatus.epf} has already used all ${pubData.staffStatus.dailyLimit} daily spins for today. Please try again tomorrow.`);
        }

        setCampaign(campData);
        setTheme(effectiveTheme);
        sounds.configureCustomAudio(
          effectiveTheme.spinAudioUrl,
          effectiveTheme.wonAudioUrl,
          effectiveTheme.loseAudioUrl
        );
        calculateRemainingTime(campData);
        return;
      }

      const [campData, globalThemeData] = await Promise.all([
        api.getCampaign(campaignId),
        api.getTheme()
      ]);
      // Operator Authorization & Active Status Validation
      if (user?.role !== 'admin') {
        if (campData.status !== 'active') {
          setError(`Promotion campaign "${campData.name}" is currently ${campData.status} (not active for customer spins).`);
          return;
        }
        if (Array.isArray(user?.assignedCampaigns) && user.assignedCampaigns.length > 0 && !user.assignedCampaigns.includes(campData.id)) {
          setError('You are not authorized to execute spins for this campaign.');
          return;
        }
      }

      // Automatically apply default theme, overridden only if campaign has custom branding
      const effectiveTheme = {
        ...globalThemeData,
        ...(campData?.theme || {})
      };
      setCampaign(campData);
      setTheme(effectiveTheme);

      sounds.configureCustomAudio(
        effectiveTheme.spinAudioUrl,
        effectiveTheme.wonAudioUrl,
        effectiveTheme.loseAudioUrl
      );

      calculateRemainingTime(campData);
    } catch (err) {
      console.error('Failed to load game data:', err);
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const calculateRemainingTime = (camp) => {
    if (!camp || !camp.startTime) return;
    const start = new Date(camp.startTime).getTime();
    const totalMinutes = camp.durationMinutes || 120;
    const elapsedMinutes = (Date.now() - start) / 60000;
    const left = Math.max(0, Math.round(totalMinutes - elapsedMinutes));
    setRemainingMinutes(left);
  };

  useEffect(() => {
    loadData();
    const timer = setInterval(() => {
      if (campaign) calculateRemainingTime(campaign);
    }, 30000);
    return () => clearInterval(timer);
  }, [campaignId, staffEpf]);

  useEffect(() => {
    const handleFs = () => setIsFullscreen(!!document.fullscreenElement);
    document.addEventListener('fullscreenchange', handleFs);
    return () => document.removeEventListener('fullscreenchange', handleFs);
  }, []);

  // In public intranet link mode, enter fullscreen automatically if allowed,
  // or on the first user tap/click (browsers require a user gesture for Fullscreen API).
  useEffect(() => {
    if (!isPublicStaffMode) return;
    if (!document.fullscreenElement && document.documentElement.requestFullscreen) {
      document.documentElement.requestFullscreen().catch(() => {});
    }
    const enterFullscreenOnFirstInteraction = () => {
      if (!document.fullscreenElement && document.documentElement.requestFullscreen) {
        document.documentElement.requestFullscreen().catch(() => {});
      }
    };
    document.addEventListener('pointerdown', enterFullscreenOnFirstInteraction, { once: true });
    return () => {
      document.removeEventListener('pointerdown', enterFullscreenOnFirstInteraction);
    };
  }, [isPublicStaffMode]);

  const toggleFullscreen = () => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen().catch(err => {
        console.error('Fullscreen request error:', err);
      });
    } else {
      if (document.exitFullscreen) document.exitFullscreen();
    }
  };

  const toggleMute = () => {
    const next = !isMuted;
    setIsMuted(next);
    sounds.setMuted(next);
  };

  const fetchWinners = async (scope = 'today') => {
    if (!campaign?.id) return;
    setWinnersScope(scope);
    setWinnersLoading(true);
    try {
      const data = await api.getCampaignWinners(campaign.id, scope);
      setWinnersList(Array.isArray(data) ? data : []);
    } catch (err) {
      console.error('Failed to load winners:', err);
    } finally {
      setWinnersLoading(false);
    }
  };

  const handleOpenWinners = async (e) => {
    if (e) e.stopPropagation();
    if (!campaign?.id) return;
    setShowWinnersModal(true);
    await fetchWinners('today');
  };

  // Trigger Spin Action - Request outcome FIRST, then animate to exact slot!
  const handleSpinClick = async (e) => {
    if (e) e.stopPropagation();
    if (isSpinning || showWinnerModal || showTryAgainModal || showWinnersModal) return;

    if (isPublicStaffMode && staffStatus && staffStatus.spinsRemaining <= 0) {
      setSpinError(`Daily spin limit reached! Staff EPF ${staffStatus.epf} has already used all ${staffStatus.dailyLimit} daily spins for today. Please try again tomorrow.`);
      return;
    }

    setSpinError('');

    try {
      // 1. Fetch outcome from server FIRST
      const res = await api.spin(campaign.id, {
        locationId: locationId || 'default',
        operatorId: user?.id || 'guest',
        epf: staffEpf || undefined
      });

      const { outcome, campaign: updatedCampaign, staffStatus: updatedStaffStatus } = res;

      // 2. Set winner and target index
      setTargetPrizeIndex(outcome.index);
      setCurrentWinner(outcome);

      // 3. NOW start wheel rotation and sounds!
      setIsSpinning(true);
      sounds.startSpin();

      // 4. Update local campaign & staff status state
      if (updatedCampaign) {
        setCampaign(updatedCampaign);
      }
      if (updatedStaffStatus) {
        setStaffStatus(updatedStaffStatus);
      }
    } catch (err) {
      console.error('Spin failed:', err);
      setSpinError(err.message || 'Error occurred while spinning');
      setIsSpinning(false);
      sounds.stopSpin();
      if (isPublicStaffMode && staffEpf) {
        api.getPublicCampaign(campaignId, staffEpf)
          .then(pub => {
            if (pub.staffStatus) setStaffStatus(pub.staffStatus);
          })
          .catch(() => {});
      }
    }
  };

  // Called when wheel finishes 5s rotation
  const handleWheelStop = () => {
    setIsSpinning(false);
    sounds.stopSpin();

    if (staffStatus && staffStatus.spinsRemaining <= 0) {
      setSpinError(`Daily spin limit reached! Staff EPF ${staffStatus.epf} has used all ${staffStatus.dailyLimit} daily spins for today. Please try again tomorrow.`);
    }

    if (!currentWinner) return;

    if (currentWinner.isPrize) {
      sounds.playWin();
      setShowWinnerModal(true);
    } else {
      sounds.playLose();
      setShowTryAgainModal(true);
    }
  };

  if (loading) {
    return (
      <div className="app-container" style={{ justifyContent: 'center', alignItems: 'center' }}>
        <h2 style={{ fontFamily: 'var(--font-heading)', color: '#FFB800' }}>LOADING CONTINENTAL LUCKY WHEEL...</h2>
      </div>
    );
  }

  if (error || !campaign) {
    const errBg = theme?.backgroundImage || '/assets/stage_continental_xmas.jpg';
    const errLogo = theme?.logoUrl || '/assets/ContinentalLogo.png';
    const code = scheduleStatus?.code;
    const statusTitle = code === 'OUTSIDE_WORKING_HOURS'
      ? 'Outside Raffle Hours'
      : code === 'BEFORE_START_DATE'
        ? 'X-mas Raffle Coming Soon'
        : code === 'AFTER_END_DATE'
          ? 'X-mas Raffle Ended'
          : code === 'WEEKEND_EXCLUDED'
            ? 'Weekday Raffle Hours'
            : code === 'NOT_ACTIVE'
              ? 'Raffle Temporarily Paused'
              : (isPublicStaffMode ? 'Raffle Unavailable' : 'Error');

    return (
      <div
        className="app-container"
        style={{ backgroundImage: `url(${errBg})`, justifyContent: 'space-between', alignItems: 'center' }}
      >
        <div className="stage-vignette-overlay" />

        <header className="game-header">
          {!theme?.hideLogo && (
            <div className="logo-glow-wrapper">
              <img src={errLogo} alt="Continental Insurance" className="brand-logo-img" />
            </div>
          )}
        </header>

        <main style={{ position: 'relative', zIndex: 20, flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '16px', width: '100%' }}>
          <div className="winner-modal-card animate-scale-up" style={{ maxWidth: '520px', padding: '32px 28px' }}>
            <div className="xmas-snow-layer" aria-hidden="true">
              <span>❄️</span><span>✨</span><span>🎄</span><span>❄️</span><span>⭐</span><span>✨</span>
            </div>

            <div style={{ position: 'relative', zIndex: 2 }}>
              <div className="celebration-badge" style={{ marginBottom: '14px' }}>
                <Sparkles size={16} />
                <span>{scheduleStatus?.campaignName || 'CONTINENTAL X-MAS RAFFLE'}</span>
                <Sparkles size={16} />
              </div>

              <div style={{
                width: '68px',
                height: '68px',
                borderRadius: '50%',
                margin: '0 auto 14px auto',
                background: 'radial-gradient(circle, rgba(255, 215, 0, 0.25) 0%, rgba(139, 0, 0, 0.65) 100%)',
                border: '2px solid #FFD700',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                boxShadow: '0 0 24px rgba(255, 215, 0, 0.3)'
              }}>
                <Clock size={32} color="#FFD700" />
              </div>

              <h2 style={{
                fontFamily: 'var(--font-heading)',
                color: '#FFD700',
                fontSize: '1.75rem',
                fontWeight: '800',
                marginBottom: '10px',
                textShadow: '0 2px 10px rgba(0,0,0,0.6)'
              }}>
                {statusTitle}
              </h2>

              <p style={{ color: '#F8FAFC', fontSize: '1.02rem', lineHeight: 1.55, marginBottom: '20px' }}>
                {error || 'Campaign not found'}
              </p>

              {(scheduleStatus?.startDate || scheduleStatus?.endDate || scheduleStatus?.workingHoursFormatted) && (
                <div style={{
                  background: 'rgba(0, 0, 0, 0.35)',
                  border: '1px solid rgba(255, 215, 0, 0.45)',
                  borderRadius: '14px',
                  padding: '14px 16px',
                  marginBottom: '20px',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '8px',
                  fontSize: '0.9rem',
                  textAlign: 'left'
                }}>
                  {(scheduleStatus.startDate || scheduleStatus.endDate) && (
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '10px' }}>
                      <span style={{ display: 'flex', alignItems: 'center', gap: '6px', color: '#CBD5E1' }}>
                        <Calendar size={15} color="#FFD700" /> Raffle Dates:
                      </span>
                      <strong style={{ color: '#FFFFFF' }}>
                        {scheduleStatus.startDate || 'Now'} &ndash; {scheduleStatus.endDate || 'Ongoing'}
                      </strong>
                    </div>
                  )}
                  {scheduleStatus.workingHoursFormatted && (
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '10px' }}>
                      <span style={{ display: 'flex', alignItems: 'center', gap: '6px', color: '#CBD5E1' }}>
                        <Clock size={15} color="#FFD700" /> Raffle Hours:
                      </span>
                      <strong style={{ color: '#FFD700' }}>
                        {scheduleStatus.workingHoursFormatted}
                      </strong>
                    </div>
                  )}
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '10px' }}>
                    <span style={{ color: '#CBD5E1' }}>Active Days:</span>
                    <strong style={{ color: '#10B981' }}>
                      {scheduleStatus.excludeWeekends ? 'Monday – Friday (Weekdays)' : 'Monday – Sunday (All Days)'}
                    </strong>
                  </div>
                </div>
              )}

              <div style={{ display: 'flex', gap: '10px', justifyContent: 'center', flexWrap: 'wrap' }}>
                <button
                  onClick={loadData}
                  className="claim-btn"
                  style={{ maxWidth: '240px', padding: '12px 22px', fontSize: '1rem', gap: '8px' }}
                >
                  <RotateCcw size={18} /> CHECK AGAIN
                </button>
                {!isPublicStaffMode && (
                  <button onClick={onExit} className="admin-btn admin-btn-gold" style={{ padding: '12px 20px' }}>
                    Back to Dashboard
                  </button>
                )}
              </div>
            </div>
          </div>
        </main>

        <div style={{ height: '24px' }} />
      </div>
    );
  }

  const isDailyLimitReached = isPublicStaffMode && staffStatus && staffStatus.spinsRemaining <= 0;

  const bgImage = theme?.backgroundImage || '/assets/stage_continental_xmas.jpg';
  const logoImage = theme?.logoUrl || '/assets/ContinentalLogo.png';
  const centerLogo = theme?.centerLogoUrl || logoImage;
  
  // Sort gifts strictly by slotNumber ascending!
  const prizesList = [...(campaign.gifts || [])].sort((a, b) => (Number(a.slotNumber) || 0) - (Number(b.slotNumber) || 0));

  return (
    <div
      className="app-container"
      style={{ backgroundImage: `url(${bgImage})` }}
      onClick={() => {
        if (!isSpinning && !showWinnerModal && !showTryAgainModal && !showWinnersModal && !isDailyLimitReached) {
          handleSpinClick();
        }
      }}
    >
      <div className="stage-vignette-overlay" />

      {/* Top Header */}
      <header className="game-header">
        {!theme?.hideLogo && (
          <div className="logo-glow-wrapper">
            <img src={logoImage} alt="Continental" className="brand-logo-img" />
          </div>
        )}
        {isPublicStaffMode && staffStatus && (
          <div style={{
            position: 'absolute',
            top: '16px',
            right: '16px',
            zIndex: 20,
            background: 'rgba(0, 23, 61, 0.88)',
            border: `1px solid ${staffStatus.spinsRemaining > 0 ? '#FFB800' : '#EF4444'}`,
            borderRadius: '12px',
            padding: '8px 14px',
            display: 'flex',
            alignItems: 'center',
            gap: '12px',
            color: '#FFFFFF',
            fontSize: '0.85rem',
            boxShadow: '0 6px 20px rgba(0,0,0,0.4)'
          }}>
            <span style={{ display: 'flex', alignItems: 'center', gap: '6px', color: '#00E5FF', fontWeight: '700' }}>
              <UserCheck size={16} /> EPF: {staffStatus.epf}
            </span>
            <span style={{ color: 'rgba(255,255,255,0.3)' }}>|</span>
            <span style={{ fontWeight: '700', color: staffStatus.spinsRemaining > 0 ? '#FFB800' : '#FCA5A5' }}>
              Daily Spins Left: {staffStatus.spinsRemaining} / {staffStatus.dailyLimit}
            </span>
          </div>
        )}
      </header>

      {/* Main Wheel Center Area */}
      <main className="game-center-area">
        <Wheel
          prizes={prizesList}
          selectedIndex={targetPrizeIndex}
          startSpinning={isSpinning}
          onStopSpinning={handleWheelStop}
          wheelBorderColor={theme?.wheelBorderColor}
          segmentStrokeColor={theme?.segmentStrokeColor}
          segmentStrokeWidth={theme?.segmentStrokeWidth}
          enableSeparationLine={theme?.enableSeparationLine}
          wheelArrowColor={theme?.wheelArrowColor}
          wheelArrowGlowColor={theme?.wheelArrowGlowColor}
          centerLogo={centerLogo}
          spinDurationSeconds={Number(campaign?.spinDurationSeconds) || 5}
        />
      </main>

      {/* Bottom Push Button Action Bar (Always 100% visible on screen) */}
      <footer className="spin-action-bar" onClick={(e) => e.stopPropagation()} style={{ flexDirection: 'column', gap: '10px' }}>
        {spinError && !isSpinning && !showWinnerModal && !showTryAgainModal && (
          <div style={{
            background: 'rgba(127, 29, 29, 0.92)',
            border: '1px solid #EF4444',
            color: '#FECACA',
            padding: '10px 18px',
            borderRadius: '10px',
            fontSize: '0.92rem',
            fontWeight: '600',
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
            maxWidth: '90vw',
            textAlign: 'center',
            boxShadow: '0 8px 24px rgba(0,0,0,0.5)'
          }}>
            <AlertTriangle size={18} color="#FCA5A5" style={{ flexShrink: 0 }} />
            <span>{spinError}</span>
          </div>
        )}
        <button
          onClick={handleSpinClick}
          disabled={isSpinning || isDailyLimitReached}
          className="spin-cta-btn"
          style={isDailyLimitReached ? { opacity: 0.5, cursor: 'not-allowed', filter: 'grayscale(0.6)' } : undefined}
        >
          {isSpinning ? 'SPINNING...' : isDailyLimitReached ? 'DAILY LIMIT REACHED' : 'SPIN THE WHEEL'}
        </button>
      </footer>

      {/* Bottom Floating Controls */}
      <div className="controls-floating-panel" onClick={(e) => e.stopPropagation()}>
        <button onClick={handleOpenWinners} className="icon-circle-btn" title="Winner List">
          <Trophy size={20} color="#FFB800" />
        </button>

        <button onClick={toggleMute} className="icon-circle-btn" title={isMuted ? 'Unmute' : 'Mute'}>
          {isMuted ? <VolumeX size={20} /> : <Volume2 size={20} />}
        </button>

        <button onClick={toggleFullscreen} className="icon-circle-btn" title={isFullscreen ? 'Exit Fullscreen' : 'Fullscreen'}>
          {isFullscreen ? <Minimize2 size={20} /> : <Maximize2 size={20} />}
        </button>

        {!isPublicStaffMode && user?.role === 'admin' && (
          <button onClick={onNavigateAdmin} className="icon-circle-btn" title="Admin Panel">
            <Shield size={20} color="#FFB800" />
          </button>
        )}

        {!isPublicStaffMode && (
          <button onClick={onExit} className="icon-circle-btn" title="Exit Game Station">
            <LogOut size={20} color="#FF6B6B" />
          </button>
        )}
      </div>

      {/* Celebratory Winner Modal */}
      <WinnerModal
        isOpen={showWinnerModal}
        onClose={() => setShowWinnerModal(false)}
        prizeName={currentWinner?.selectedGift?.name}
        prizeImage={currentWinner?.selectedGift?.imageUrl}
        slotNumber={currentWinner?.selectedGift?.slotNumber}
      />

      {/* Try Again Modal */}
      <TryAgainModal
        isOpen={showTryAgainModal}
        onClose={() => setShowTryAgainModal(false)}
        title={currentWinner?.selectedGift?.name || "SO CLOSE!"}
      />

      {/* Winners List Modal */}
      {showWinnersModal && (
        <div
          onClick={(e) => {
            e.stopPropagation();
            setShowWinnersModal(false);
          }}
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 100,
            background: 'rgba(0, 10, 30, 0.78)',
            backdropFilter: 'blur(6px)',
            display: 'flex',
            justifyContent: 'center',
            alignItems: 'center',
            padding: '16px'
          }}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            style={{
              width: '100%',
              maxWidth: '620px',
              maxHeight: '80vh',
              background: 'linear-gradient(180deg, #001F4D 0%, #001230 100%)',
              border: '2px solid #FFB800',
              borderRadius: '18px',
              boxShadow: '0 24px 60px rgba(0, 0, 0, 0.65)',
              display: 'flex',
              flexDirection: 'column',
              overflow: 'hidden'
            }}
          >
            <div style={{
              padding: '16px 20px',
              borderBottom: '1px solid rgba(255, 184, 0, 0.25)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between'
            }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                <Trophy size={22} color="#FFB800" />
                <h3 style={{ margin: 0, color: '#FFB800', fontSize: '1.15rem', fontFamily: 'var(--font-heading)' }}>
                  {winnersScope === 'all' ? 'All Winners' : "Today's Winners"} ({winnersList.length})
                </h3>
              </div>
              <button
                onClick={() => setShowWinnersModal(false)}
                style={{
                  background: 'rgba(255,255,255,0.08)',
                  border: '1px solid rgba(255,255,255,0.2)',
                  borderRadius: '8px',
                  color: '#FFFFFF',
                  padding: '6px',
                  cursor: 'pointer',
                  display: 'flex'
                }}
              >
                <X size={18} />
              </button>
            </div>

            <div style={{
              padding: '10px 20px',
              borderBottom: '1px solid rgba(255, 255, 255, 0.08)',
              display: 'flex',
              gap: '8px'
            }}>
              <button
                type="button"
                onClick={() => fetchWinners('today')}
                style={{
                  flex: 1,
                  padding: '8px 12px',
                  borderRadius: '8px',
                  border: winnersScope === 'today' ? '1px solid #FFB800' : '1px solid rgba(255,255,255,0.15)',
                  background: winnersScope === 'today' ? 'rgba(255, 184, 0, 0.2)' : 'rgba(255,255,255,0.04)',
                  color: winnersScope === 'today' ? '#FFB800' : '#CBD5E1',
                  fontWeight: '700',
                  fontSize: '0.85rem',
                  cursor: 'pointer'
                }}
              >
                Today&apos;s Winners
              </button>
              <button
                type="button"
                onClick={() => fetchWinners('all')}
                style={{
                  flex: 1,
                  padding: '8px 12px',
                  borderRadius: '8px',
                  border: winnersScope === 'all' ? '1px solid #FFB800' : '1px solid rgba(255,255,255,0.15)',
                  background: winnersScope === 'all' ? 'rgba(255, 184, 0, 0.2)' : 'rgba(255,255,255,0.04)',
                  color: winnersScope === 'all' ? '#FFB800' : '#CBD5E1',
                  fontWeight: '700',
                  fontSize: '0.85rem',
                  cursor: 'pointer'
                }}
              >
                All Winners
              </button>
            </div>

            <div style={{ padding: '14px 20px', overflowY: 'auto', flex: 1 }}>
              {winnersLoading ? (
                <div style={{ textAlign: 'center', padding: '32px', color: '#FFB800' }}>
                  Loading winners...
                </div>
              ) : winnersList.length === 0 ? (
                <div style={{ textAlign: 'center', padding: '32px', color: '#94A3B8' }}>
                  {winnersScope === 'all' ? 'No gifts won yet.' : 'No gifts won yet today.'}
                </div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                  {winnersList.map((w, idx) => (
                    <div
                      key={w.id || idx}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        gap: '12px',
                        padding: '10px 14px',
                        background: 'rgba(255, 255, 255, 0.05)',
                        border: '1px solid rgba(255, 255, 255, 0.1)',
                        borderRadius: '10px'
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', gap: '12px', minWidth: 0, flex: 1 }}>
                        {w.employeePhoto ? (
                          <img
                            src={w.employeePhoto}
                            alt={w.employeeName || w.epf || 'Winner'}
                            onError={(e) => { e.currentTarget.style.display = 'none'; }}
                            style={{
                              width: '48px',
                              height: '48px',
                              borderRadius: '50%',
                              objectFit: 'cover',
                              border: '2px solid #FFB800',
                              flexShrink: 0,
                              background: '#0F172A'
                            }}
                          />
                        ) : (
                          <div style={{
                            width: '48px',
                            height: '48px',
                            borderRadius: '50%',
                            background: 'rgba(255, 184, 0, 0.15)',
                            border: '2px solid rgba(255, 184, 0, 0.5)',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            color: '#FFB800',
                            fontWeight: '800',
                            fontSize: '0.95rem',
                            flexShrink: 0
                          }}>
                            {(w.employeeName || w.epf || 'W').slice(0, 2).toUpperCase()}
                          </div>
                        )}
                        <div style={{ minWidth: 0 }}>
                          <div style={{ fontWeight: '700', color: '#FFFFFF', fontSize: '0.96rem', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                            {w.employeeName || (w.epf ? `EPF: ${w.epf}` : (w.operatorName || w.locationName || 'Staff'))}
                          </div>
                          <div style={{ fontSize: '0.78rem', color: '#00E5FF', marginTop: '1px' }}>
                            {w.epf ? `EPF: ${w.epf}` : ''}
                            {(w.department || w.branch) ? ` • ${[w.department, w.branch].filter(Boolean).join(' / ')}` : ''}
                          </div>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginTop: '4px' }}>
                            {w.giftImage ? (
                              <img src={w.giftImage} alt="" style={{ width: '20px', height: '20px', objectFit: 'contain', borderRadius: '4px' }} />
                            ) : (
                              <Gift size={14} color="#FFB800" />
                            )}
                            <span style={{ fontWeight: '700', color: '#FFB800', fontSize: '0.85rem' }}>
                              {w.giftName}
                            </span>
                          </div>
                        </div>
                      </div>
                      <div style={{ fontSize: '0.74rem', color: '#94A3B8', textAlign: 'right', flexShrink: 0 }}>
                        {new Date(w.timestamp).toLocaleString()}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
