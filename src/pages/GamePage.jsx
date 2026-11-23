import React, { useState, useEffect, useRef } from 'react';
import Wheel from '../components/Wheel';
import WinnerModal from '../components/WinnerModal';
import TryAgainModal from '../components/TryAgainModal';
import { sounds } from '../components/SoundManager';
import { api } from '../services/api';
import { Maximize2, Minimize2, Volume2, VolumeX, Shield, LogOut, Sparkles, Clock, MapPin, Package } from 'lucide-react';

export default function GamePage({
  campaignId,
  locationId,
  user,
  onExit,
  onNavigateAdmin
}) {
  const [campaign, setCampaign] = useState(null);
  const [theme, setTheme] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const [isSpinning, setIsSpinning] = useState(false);
  const [targetPrizeIndex, setTargetPrizeIndex] = useState(0);
  const [currentWinner, setCurrentWinner] = useState(null);
  const [showWinnerModal, setShowWinnerModal] = useState(false);
  const [showTryAgainModal, setShowTryAgainModal] = useState(false);
  
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const [remainingMinutes, setRemainingMinutes] = useState(120);

  // Load campaign & theme
  const loadData = async () => {
    try {
      setLoading(true);
      const [campData, themeData] = await Promise.all([
        api.getCampaign(campaignId),
        api.getTheme()
      ]);
      setCampaign(campData);
      setTheme(themeData);

      sounds.configureCustomAudio(
        themeData.spinAudioUrl,
        themeData.wonAudioUrl,
        themeData.loseAudioUrl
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
  }, [campaignId]);

  useEffect(() => {
    const handleFs = () => setIsFullscreen(!!document.fullscreenElement);
    document.addEventListener('fullscreenchange', handleFs);
    return () => document.removeEventListener('fullscreenchange', handleFs);
  }, []);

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

  // Trigger Spin Action - Request outcome FIRST, then animate to exact slot!
  const handleSpinClick = async (e) => {
    if (e) e.stopPropagation();
    if (isSpinning || showWinnerModal || showTryAgainModal) return;

    try {
      // 1. Fetch outcome from server FIRST
      const res = await api.spin(campaign.id, {
        locationId: locationId || 'default',
        operatorId: user?.id || 'guest'
      });

      const { outcome, campaign: updatedCampaign } = res;

      // 2. Set winner and target index
      setTargetPrizeIndex(outcome.index);
      setCurrentWinner(outcome);

      // 3. NOW start wheel rotation and sounds!
      setIsSpinning(true);
      sounds.startSpin();

      // 4. Update local campaign state
      if (updatedCampaign) {
        setCampaign(updatedCampaign);
      }
    } catch (err) {
      console.error('Spin failed:', err);
      alert(err.message || 'Error occurred while spinning');
      setIsSpinning(false);
      sounds.stopSpin();
    }
  };

  // Called when wheel finishes 5s rotation
  const handleWheelStop = () => {
    setIsSpinning(false);
    sounds.stopSpin();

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
        <h2 style={{ fontFamily: 'var(--font-heading)', color: '#FFB800' }}>LOADING ANCHOR LUCKY WHEEL...</h2>
      </div>
    );
  }

  if (error || !campaign) {
    return (
      <div className="app-container" style={{ justifyContent: 'center', alignItems: 'center' }}>
        <h2 style={{ color: '#E61C24' }}>Error: {error || 'Campaign not found'}</h2>
        <button onClick={onExit} className="admin-btn admin-btn-gold" style={{ marginTop: '20px' }}>
          Back to Dashboard
        </button>
      </div>
    );
  }

  const bgImage = theme?.backgroundImage || '/assets/stage_anchor.jpeg';
  const logoImage = theme?.logoUrl || '/assets/AnchorLogo.png';
  const centerLogo = theme?.centerLogoUrl || logoImage;
  
  // Sort gifts strictly by slotNumber ascending!
  const prizesList = [...(campaign.gifts || [])].sort((a, b) => (Number(a.slotNumber) || 0) - (Number(b.slotNumber) || 0));

  return (
    <div
      className="app-container"
      style={{ backgroundImage: `url(${bgImage})` }}
      onClick={() => {
        if (!isSpinning && !showWinnerModal && !showTryAgainModal) {
          handleSpinClick();
        }
      }}
    >
      <div className="stage-vignette-overlay" />

      {/* Top Header */}
      <header className="game-header">
        {!theme?.hideLogo && (
          <div className="logo-glow-wrapper">
            <img src={logoImage} alt="Anchor" className="brand-logo-img" />
          </div>
        )}

        {/* Operator & Live Location Status Bar */}
        <div className="operator-status-bar" onClick={(e) => e.stopPropagation()}>
          <div className="status-badge">
            <span className="status-dot" />
            <span>LIVE CAMPAIGN</span>
          </div>
          <div className="status-divider" />
          <div className="time-pill" style={{ display: 'flex', alignItems: 'center', gap: '5px' }}>
            <MapPin size={14} color="#FFB800" />
            <span>{locationId || 'Main Hub'}</span>
          </div>
          <div className="status-divider" />
          <div className="time-pill" style={{ display: 'flex', alignItems: 'center', gap: '5px' }}>
            <Clock size={14} color="#10B981" />
            <span>{remainingMinutes}m remaining</span>
          </div>
          <div className="status-divider" />
          <div className="time-pill" style={{ display: 'flex', alignItems: 'center', gap: '5px' }}>
            <Package size={14} color="#3B82F6" />
            <span>
              {campaign.gifts.filter(g => g.isPrize).reduce((s, g) => s + (g.remainingInventory || 0), 0)} gifts left
            </span>
          </div>
        </div>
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
        />

        <div className="spin-action-bar" onClick={(e) => e.stopPropagation()}>
          <button
            onClick={handleSpinClick}
            disabled={isSpinning}
            className="spin-cta-btn"
          >
            <Sparkles size={24} />
            {isSpinning ? 'SPINNING...' : 'SPIN TO WIN!'}
          </button>
          <span className="spin-hint-text">Click button or tap anywhere on screen to spin</span>
        </div>
      </main>

      {/* Bottom Floating Controls */}
      <div className="controls-floating-panel" onClick={(e) => e.stopPropagation()}>
        <button onClick={toggleMute} className="icon-circle-btn" title={isMuted ? 'Unmute' : 'Mute'}>
          {isMuted ? <VolumeX size={20} /> : <Volume2 size={20} />}
        </button>

        <button onClick={toggleFullscreen} className="icon-circle-btn" title={isFullscreen ? 'Exit Fullscreen' : 'Fullscreen'}>
          {isFullscreen ? <Minimize2 size={20} /> : <Maximize2 size={20} />}
        </button>

        {user?.role === 'admin' && (
          <button onClick={onNavigateAdmin} className="icon-circle-btn" title="Admin Panel">
            <Shield size={20} color="#FFB800" />
          </button>
        )}

        <button onClick={onExit} className="icon-circle-btn" title="Exit Game Station">
          <LogOut size={20} color="#FF6B6B" />
        </button>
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
    </div>
  );
}
