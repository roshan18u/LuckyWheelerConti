import React, { useState, useEffect } from 'react';
import { api } from '../../services/api';
import {
  Gift,
  Plus,
  Trash2,
  Save,
  RotateCcw,
  Clock,
  Layers,
  Upload,
  AlertTriangle,
  CheckCircle2,
  Image as ImageIcon,
  Play,
  Palette,
  Calendar,
  Link2,
  Copy,
  ExternalLink,
  Check
} from 'lucide-react';

const PRESET_COLORS = [
  '#003882', // Anchor Royal Blue
  '#E30613', // Anchor Red
  '#FFB800', // Anchor Gold
  '#00509E', // Mid Blue
  '#00838F', // Teal
  '#00173D', // Deep Navy
  '#FF6B00', // Orange
  '#002F6C'  // Midnight Blue
];

export default function Campaigns({ onCampaignUpdated, onLaunchCampaign, onSelectCampaignId, initialCampaignId, onNavigateTab }) {
  const [campaigns, setCampaigns] = useState([]);
  const [selectedId, setSelectedId] = useState(initialCampaignId || '');
  const [locations, setLocations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState(false);

  // Form State for current campaign
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [status, setStatus] = useState('active');
  const [durationMinutes, setDurationMinutes] = useState(120);
  const [startTime, setStartTime] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [workingHoursStart, setWorkingHoursStart] = useState('08:30');
  const [workingHoursEnd, setWorkingHoursEnd] = useState('17:00');
  const [dailySpinLimit, setDailySpinLimit] = useState(3);
  const [spinDurationSeconds, setSpinDurationSeconds] = useState(5);
  const [targetParticipants, setTargetParticipants] = useState(0);
  const [excludePreviousWinners, setExcludePreviousWinners] = useState(false);
  const [excludeWeekends, setExcludeWeekends] = useState(false);
  const [dailyStats, setDailyStats] = useState(null);
  const [copiedLink, setCopiedLink] = useState(false);
  const [sampleEpf, setSampleEpf] = useState('12345');
  const [assignedLocations, setAssignedLocations] = useState([]);
  const [gifts, setGifts] = useState([]);

  const loadData = async () => {
    try {
      setLoading(true);
      const [allCamps, allLocs] = await Promise.all([
        api.getCampaigns(),
        api.getLocations()
      ]);
      setCampaigns(allCamps);
      setLocations(allLocs);

      const target = allCamps.find(c => c.id === (initialCampaignId || selectedId)) || allCamps[0];
      if (target) {
        selectCampaign(target, allLocs);
        if (onSelectCampaignId) onSelectCampaignId(target.id);
      }
    } catch (err) {
      console.error('Failed to load campaigns:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  useEffect(() => {
    if (initialCampaignId && initialCampaignId !== selectedId && campaigns.length > 0) {
      const target = campaigns.find(c => c.id === initialCampaignId);
      if (target) selectCampaign(target);
    }
  }, [initialCampaignId]);

  const selectCampaign = (camp, currentLocs = locations) => {
    setSelectedId(camp.id);
    setName(camp.name || '');
    setDescription(camp.description || '');
    setStatus(camp.status || 'active');
    setDurationMinutes(camp.durationMinutes || 120);
    setStartTime(camp.startTime || new Date().toISOString());
    setStartDate(camp.startDate || '');
    setEndDate(camp.endDate || '');
    setWorkingHoursStart(camp.workingHoursStart || '08:30');
    setWorkingHoursEnd(camp.workingHoursEnd || '17:00');
    setDailySpinLimit(Number(camp.dailySpinLimit) > 0 ? Number(camp.dailySpinLimit) : 3);
    setSpinDurationSeconds(Number(camp.spinDurationSeconds) > 0 ? Number(camp.spinDurationSeconds) : 5);
    setTargetParticipants(Number(camp.targetParticipants) || 0);
    setExcludePreviousWinners(Boolean(camp.excludePreviousWinners));
    setExcludeWeekends(Boolean(camp.excludeWeekends));
    setDailyStats(camp.dailyStats || null);
    const validLocs = (camp.assignedLocations || []).filter(id => currentLocs.some(l => l.id === id));
    setAssignedLocations(validLocs);
    // Always sort gifts by slotNumber ascending!
    const sorted = [...(camp.gifts || [])].sort((a, b) => (Number(a.slotNumber) || 0) - (Number(b.slotNumber) || 0));
    setGifts(sorted);
  };

  const handleSelectChange = (id) => {
    const target = campaigns.find(c => c.id === id);
    if (target) {
      selectCampaign(target);
      if (onSelectCampaignId) onSelectCampaignId(target.id);
    }
  };

  const handleCreateNew = async () => {
    setSaving(true);
    try {
      const newCampData = {
        name: `Continental X-mas Promotion ${campaigns.length + 1}`,
        description: 'Continental Insurance staff spin & win promotion',
        status: 'active',
        durationMinutes: 120,
        startTime: new Date().toISOString(),
        startDate: new Date().toISOString().slice(0, 10),
        endDate: '',
        workingHoursStart: '08:30',
        workingHoursEnd: '17:00',
        dailySpinLimit: 3,
        spinDurationSeconds: 5,
        targetParticipants: 0,
        excludePreviousWinners: false,
        excludeWeekends: false,
        assignedLocations: locations.map(l => l.id),
        gifts: [
          {
            id: `gift-${Date.now()}-1`,
            slotNumber: 1,
            name: 'Continental Gift Item 1',
            color: '#003882',
            imageUrl: '',
            totalInventory: 25,
            remainingInventory: 25,
            isPrize: true,
            slices: 1,
            isEnabled: true
          },
          {
            id: `gift-${Date.now()}-2`,
            slotNumber: 2,
            name: 'Better Luck Next Time',
            color: '#00173D',
            imageUrl: '',
            totalInventory: 9999,
            remainingInventory: 9999,
            isPrize: false,
            slices: 1,
            isEnabled: true
          }
        ]
      };
      const created = await api.createCampaign(newCampData);
      setCampaigns(prev => [...prev, created]);
      selectCampaign(created);
      setSaveSuccess(true);
      setTimeout(() => setSaveSuccess(false), 3000);
      if (onCampaignUpdated) onCampaignUpdated();
    } catch (err) {
      alert(`Failed to create campaign: ${err.message}`);
    } finally {
      setSaving(false);
    }
  };

  const handleAddGiftSlot = () => {
    const newSlotNumber = gifts.length + 1;
    const defaultColor = PRESET_COLORS[gifts.length % PRESET_COLORS.length];
    const newGift = {
      id: `gift-${Date.now()}-${Math.round(Math.random() * 1000)}`,
      slotNumber: newSlotNumber,
      name: `Continental Gift Item #${newSlotNumber}`,
      color: defaultColor,
      imageUrl: '',
      totalInventory: 20,
      remainingInventory: 20,
      isPrize: true,
      slices: 1,
      isEnabled: true
    };
    setGifts([...gifts, newGift]);
  };

  const handleUpdateGift = (index, field, value) => {
    const updated = [...gifts];
    updated[index] = { ...updated[index], [field]: value };
    if (field === 'totalInventory') {
      const num = Number(value);
      if (updated[index].remainingInventory > num) {
        updated[index].remainingInventory = num;
      }
    }
    setGifts(updated);
  };

  const handleDeleteGift = (index) => {
    if (gifts.length <= 2) {
      alert('A campaign must have at least 2 wheel slots.');
      return;
    }
    const updated = gifts.filter((_, i) => i !== index);
    const renumbered = updated.map((g, i) => ({ ...g, slotNumber: i + 1 }));
    setGifts(renumbered);
  };

  const handleImageUpload = async (index, file) => {
    if (!file) return;
    try {
      const res = await api.uploadFile(file);
      handleUpdateGift(index, 'imageUrl', res.url);
    } catch (err) {
      alert(`Image upload failed: ${err.message}`);
    }
  };

  const handleSave = async () => {
    setSaving(true);
    setSaveSuccess(false);
    try {
      // Sort gifts by slotNumber before saving!
      const sortedGifts = [...gifts].sort((a, b) => (Number(a.slotNumber) || 0) - (Number(b.slotNumber) || 0));
      const payload = {
        name,
        description,
        status,
        durationMinutes: previewDailyMinutes * previewTotalDays,
        startTime,
        startDate,
        endDate,
        workingHoursStart,
        workingHoursEnd,
        dailySpinLimit: Number(dailySpinLimit) > 0 ? Number(dailySpinLimit) : 3,
        spinDurationSeconds: Number(spinDurationSeconds) > 0 ? Number(spinDurationSeconds) : 5,
        targetParticipants: Number(targetParticipants) || 0,
        excludePreviousWinners: Boolean(excludePreviousWinners),
        excludeWeekends: Boolean(excludeWeekends),
        assignedLocations,
        gifts: sortedGifts
      };
      const updated = await api.updateCampaign(selectedId, payload);
      setCampaigns(prev => prev.map(c => c.id === selectedId ? updated : c));
      setGifts(sortedGifts);
      setSaveSuccess(true);
      setTimeout(() => setSaveSuccess(false), 3000);
      if (onCampaignUpdated) onCampaignUpdated();
    } catch (err) {
      alert(`Save failed: ${err.message}`);
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteCampaign = async () => {
    if (campaigns.length <= 1) {
      alert('You must have at least one active promotion campaign.');
      return;
    }
    if (!confirm(`Are you sure you want to permanently delete campaign "${name}"? This cannot be undone.`)) {
      return;
    }
    try {
      setSaving(true);
      await api.deleteCampaign(selectedId);
      const remaining = campaigns.filter(c => c.id !== selectedId);
      setCampaigns(remaining);
      selectCampaign(remaining[0]);
      if (onCampaignUpdated) onCampaignUpdated();
    } catch (err) {
      alert(`Delete failed: ${err.message}`);
    } finally {
      setSaving(false);
    }
  };

  const handleResetInventory = async () => {
    if (!confirm('Are you sure you want to reset remaining inventory to full and restart the duration timer to now?')) {
      return;
    }
    try {
      const reset = await api.resetCampaignInventory(selectedId);
      selectCampaign(reset);
      alert('Inventory has been fully replenished and the session duration timer restarted to 0 min!');
      if (onCampaignUpdated) onCampaignUpdated();
    } catch (err) {
      alert(`Reset failed: ${err.message}`);
    }
  };

  const handleStartPromotion = async () => {
    try {
      setSaving(true);
      // Save current schedule/gift settings first, then start promotion
      const sortedGifts = [...gifts].sort((a, b) => (Number(a.slotNumber) || 0) - (Number(b.slotNumber) || 0));
      await api.updateCampaign(selectedId, {
        name,
        description,
        status: 'active',
        durationMinutes: previewDailyMinutes * previewTotalDays,
        startTime: startTime || new Date().toISOString(),
        startDate,
        endDate,
        workingHoursStart,
        workingHoursEnd,
        dailySpinLimit: Number(dailySpinLimit) > 0 ? Number(dailySpinLimit) : 3,
        spinDurationSeconds: Number(spinDurationSeconds) > 0 ? Number(spinDurationSeconds) : 5,
        targetParticipants: Number(targetParticipants) || 0,
        excludePreviousWinners: Boolean(excludePreviousWinners),
        excludeWeekends: Boolean(excludeWeekends),
        assignedLocations,
        gifts: sortedGifts
      });
      const started = await api.startCampaign(selectedId);
      setStatus('active');
      setCampaigns(prev => prev.map(c => c.id === selectedId ? started : c));
      setSaveSuccess(true);
      setTimeout(() => setSaveSuccess(false), 3000);
      if (onCampaignUpdated) onCampaignUpdated();
    } catch (err) {
      alert(`Failed to start promotion: ${err.message}`);
    } finally {
      setSaving(false);
    }
  };

  const publicPromotionLink = typeof window !== 'undefined'
    ? `${window.location.origin}/?campaignId=${selectedId}&epf=`
    : `/?campaignId=${selectedId}&epf=`;

  const handleCopyLink = async () => {
    try {
      await navigator.clipboard.writeText(publicPromotionLink);
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 2500);
    } catch (err) {
      alert(`Copy this link: ${publicPromotionLink}`);
    }
  };

  if (loading) {
    return <div style={{ color: '#FFB800', padding: '40px' }}>Loading Campaigns...</div>;
  }

  const activePrizes = gifts.filter(g => g.isPrize);
  const outOfStockCount = activePrizes.filter(g => (g.remainingInventory || 0) <= 0).length;
  const totalPrizeUnits = activePrizes.reduce((sum, g) => sum + (Number(g.totalInventory) || 0), 0);
  const totalRemainingUnits = activePrizes.reduce((sum, g) => sum + (Number(g.remainingInventory) || 0), 0);
  const totalGivenUnits = Math.max(0, totalPrizeUnits - totalRemainingUnits);

  // Daily Working Minutes & Gift Allocation Preview
  const parsedParticipants = Number(targetParticipants) || 0;
  const parsedDailySpins = Number(dailySpinLimit) > 0 ? Number(dailySpinLimit) : 3;
  let previewTotalDays = 1;
  let previewDayIndex = 1;
  if (startDate && endDate) {
    const sD = new Date(`${startDate}T00:00:00`);
    const eD = new Date(`${endDate}T00:00:00`);
    const nowD = new Date();
    const todayD = new Date(nowD.getFullYear(), nowD.getMonth(), nowD.getDate());
    if (excludeWeekends) {
      let weekdays = 0;
      let elapsedWeekdays = 0;
      const cur = new Date(sD.getTime());
      while (cur.getTime() <= eD.getTime()) {
        if (cur.getDay() !== 0 && cur.getDay() !== 6) {
          weekdays += 1;
          if (cur.getTime() <= todayD.getTime()) elapsedWeekdays += 1;
        }
        cur.setDate(cur.getDate() + 1);
      }
      previewTotalDays = Math.max(1, weekdays);
      previewDayIndex = Math.max(1, Math.min(previewTotalDays, elapsedWeekdays || 1));
    } else {
      previewTotalDays = Math.max(1, Math.floor((eD.getTime() - sD.getTime()) / (24 * 60 * 60 * 1000)) + 1);
      const completed = Math.max(0, Math.min(previewTotalDays - 1, Math.floor((todayD.getTime() - sD.getTime()) / (24 * 60 * 60 * 1000))));
      previewDayIndex = Math.max(1, Math.min(previewTotalDays, completed + 1));
    }
  }

  let previewDailyMinutes = 480;
  if (workingHoursStart && workingHoursEnd) {
    const [sh, sm] = workingHoursStart.split(':').map(Number);
    const [eh, em] = workingHoursEnd.split(':').map(Number);
    const sMin = (sh || 0) * 60 + (sm || 0);
    const eMin = (eh || 0) * 60 + (em || 0);
    previewDailyMinutes = eMin >= sMin ? Math.max(1, eMin - sMin) : Math.max(1, (24 * 60 - sMin) + eMin);
  }

  const prizesWonTodayLive = dailyStats?.prizesWonToday || 0;
  const remainingDaysIncludingToday = Math.max(1, previewTotalDays - previewDayIndex + 1);
  const remainingStockAtStartOfToday = totalRemainingUnits + prizesWonTodayLive;
  const previewDailyAllocated = Math.min(
    remainingStockAtStartOfToday,
    Math.ceil(remainingStockAtStartOfToday / remainingDaysIncludingToday)
  );
  const previewDailyRemaining = Math.min(totalRemainingUnits, Math.max(0, previewDailyAllocated - prizesWonTodayLive));

  const previewDailyTargetSpins = parsedParticipants * parsedDailySpins;
  const previewAvgDailyGifts = totalPrizeUnits > 0 ? (totalPrizeUnits / previewTotalDays) : 0;
  const previewBaseWinChance = previewDailyTargetSpins > 0
    ? Math.min(100, (previewAvgDailyGifts / previewDailyTargetSpins) * 100).toFixed(2)
    : '0';

  return (
    <div>
      {/* Page Header */}
      <div className="admin-page-header">
        <div>
          <h1 className="admin-page-title">Promotion Campaigns & Gift Inventory</h1>
          <p style={{ color: '#94A3B8', fontSize: '0.9rem' }}>
            Define Continental raffle campaigns, schedule dates, working hours &amp; gift inventory limits
          </p>
        </div>

        <div style={{ display: 'flex', gap: '10px', alignItems: 'center', flexWrap: 'wrap' }}>
          <button
            onClick={handleStartPromotion}
            disabled={saving}
            className="admin-btn"
            style={{
              background: status === 'active'
                ? 'rgba(16, 185, 129, 0.2)'
                : 'linear-gradient(135deg, #FFB800 0%, #D97706 100%)',
              color: status === 'active' ? '#10B981' : '#00173D',
              border: `1px solid ${status === 'active' ? '#10B981' : '#FFB800'}`,
              fontWeight: '800',
              padding: '8px 16px',
              display: 'flex',
              alignItems: 'center',
              gap: '8px'
            }}
            title="Activate and start this promotion schedule"
          >
            <CheckCircle2 size={16} /> {status === 'active' ? 'Promotion Started (Active)' : 'Start Promotion'}
          </button>
          <button
            onClick={() => onLaunchCampaign && onLaunchCampaign(selectedId, assignedLocations[0] || 'Main Station')}
            className="admin-btn"
            style={{
              background: 'linear-gradient(135deg, #10B981 0%, #059669 100%)',
              color: '#FFFFFF',
              border: '1px solid #10B981',
              boxShadow: '0 4px 14px rgba(16, 185, 129, 0.4)',
              fontWeight: '800',
              padding: '8px 16px',
              display: 'flex',
              alignItems: 'center',
              gap: '8px'
            }}
            title="Execute and spin wheel immediately with this campaign"
          >
            <Play size={16} fill="#FFFFFF" /> Launch & Execute Wheel
          </button>
          <button
            onClick={() => {
              if (onSelectCampaignId) onSelectCampaignId(selectedId);
              if (onNavigateTab) onNavigateTab('theme');
            }}
            className="admin-btn"
            style={{ background: '#002F6C', border: '1px solid #00509E', color: '#FFB800', fontWeight: '700' }}
            title="Configure visuals, stage background, and logos for this campaign"
          >
            <Palette size={16} /> Customize Visuals
          </button>
          <button onClick={handleCreateNew} disabled={saving} className="admin-btn admin-btn-gold">
            <Plus size={16} /> New Campaign
          </button>
          {campaigns.length > 1 && (
            <button onClick={handleDeleteCampaign} disabled={saving} className="admin-btn" style={{ background: '#450A0A', border: '1px solid #DC2626', color: '#FCA5A5' }}>
              <Trash2 size={16} /> Delete Campaign
            </button>
          )}
          <button onClick={handleResetInventory} disabled={saving} className="admin-btn" style={{ background: '#002F6C', border: '1px solid #00509E', color: '#FFFFFF' }}>
            <RotateCcw size={16} /> Reset Inventory
          </button>
          <button onClick={handleSave} disabled={saving} className="admin-btn admin-btn-primary">
            <Save size={16} /> {saving ? 'Saving...' : 'Save Configuration'}
          </button>
        </div>
      </div>

      {saveSuccess && (
        <div style={{
          background: 'rgba(16, 185, 129, 0.2)',
          border: '1px solid #10B981',
          color: '#10B981',
          padding: '12px 18px',
          borderRadius: '10px',
          marginBottom: '20px',
          display: 'flex',
          alignItems: 'center',
          gap: '10px'
        }}>
          <CheckCircle2 size={18} />
          <strong>Campaign settings, gift inventory, and duration saved successfully!</strong>
        </div>
      )}

      {/* Campaign Selector & Core Settings */}
      <div className="admin-card">
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '20px' }}>
          <div>
            <label style={{ display: 'block', fontSize: '0.82rem', color: '#CBD5E1', marginBottom: '6px' }}>
              Select Active Campaign to Configure
            </label>
            <select
              value={selectedId}
              onChange={(e) => handleSelectChange(e.target.value)}
              className="admin-select"
            >
              {campaigns.map(c => (
                <option key={c.id} value={c.id}>{c.name} ({c.status})</option>
              ))}
            </select>
          </div>

          <div>
            <label style={{ display: 'block', fontSize: '0.82rem', color: '#CBD5E1', marginBottom: '6px' }}>
              Campaign Name
            </label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="admin-input"
              placeholder="e.g. Continental X-mas Celebration 2026"
            />
          </div>

          <div>
            <label style={{ display: 'block', fontSize: '0.82rem', color: '#CBD5E1', marginBottom: '6px' }}>
              Campaign Status
            </label>
            <select
              value={status}
              onChange={(e) => setStatus(e.target.value)}
              className="admin-select"
            >
              <option value="active">Active (Available for customer spins)</option>
              <option value="paused">Paused</option>
              <option value="completed">Completed</option>
            </select>
          </div>

          {/* AUTO-CALCULATED DAILY GIFT ALLOCATION & RUNTIME */}
          <div style={{ background: 'rgba(0, 56, 130, 0.25)', border: '1px solid #00509E', borderRadius: '10px', padding: '14px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '0.82rem', color: '#FFB800', fontWeight: '700', marginBottom: '10px' }}>
              <Clock size={16} /> Daily Gift Allocation (Auto from Schedule)
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px', marginBottom: '10px' }}>
              <div style={{ background: 'rgba(0, 20, 50, 0.65)', border: '1px solid rgba(255, 184, 0, 0.25)', borderRadius: '8px', padding: '10px' }}>
                <div style={{ fontSize: '0.72rem', color: '#94A3B8' }}>Daily Gift Count</div>
                <div style={{ fontSize: '1.3rem', fontWeight: '800', color: '#FFB800' }}>
                  {previewDailyAllocated} <span style={{ fontSize: '0.75rem', color: '#CBD5E1', fontWeight: '500' }}>today</span>
                </div>
              </div>
              <div style={{ background: 'rgba(0, 20, 50, 0.65)', border: '1px solid rgba(16, 185, 129, 0.3)', borderRadius: '8px', padding: '10px' }}>
                <div style={{ fontSize: '0.72rem', color: '#94A3B8' }}>Remaining Daily Gifts</div>
                <div style={{ fontSize: '1.3rem', fontWeight: '800', color: previewDailyRemaining > 0 ? '#10B981' : '#EF4444' }}>
                  {previewDailyRemaining} <span style={{ fontSize: '0.75rem', color: '#CBD5E1', fontWeight: '500' }}>left</span>
                </div>
              </div>
            </div>

            <div style={{
              background: 'rgba(0, 20, 50, 0.5)',
              borderRadius: '8px',
              padding: '8px 10px',
              fontSize: '0.75rem',
              color: '#CBD5E1',
              display: 'flex',
              flexDirection: 'column',
              gap: '3px'
            }}>
              <div>
                Daily Runtime: <strong style={{ color: '#00E5FF' }}>{previewDailyMinutes} mins</strong> ({(previewDailyMinutes / 60).toFixed(1)} hrs/day) &bull;{' '}
                <strong style={{ color: '#FFB800' }}>{previewTotalDays}</strong> active day{previewTotalDays > 1 ? 's' : ''}
              </div>
              <div style={{ color: '#10B981' }}>
                ✓ {totalPrizeUnits} total gifts &divide; {previewTotalDays} days = {previewAvgDailyGifts.toFixed(2)}/day (all gifts allocated by end of promotion)
              </div>
            </div>
          </div>
        </div>

        {/* Assigned Locations checkboxes */}
        <div style={{ marginTop: '20px', borderTop: '1px solid rgba(255,255,255,0.08)', paddingTop: '16px' }}>
          <label style={{ display: 'block', fontSize: '0.82rem', color: '#CBD5E1', marginBottom: '8px' }}>
            Available at Multiple Locations Simultaneously:
          </label>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '14px' }}>
            {locations.map(loc => {
              const isChecked = assignedLocations.includes(loc.id);
              return (
                <label
                  key={loc.id}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '8px',
                    background: isChecked ? 'rgba(0, 56, 130, 0.4)' : 'rgba(0, 23, 61, 0.6)',
                    border: `1px solid ${isChecked ? '#FFB800' : 'rgba(255,255,255,0.1)'}`,
                    padding: '8px 14px',
                    borderRadius: '8px',
                    cursor: 'pointer',
                    fontSize: '0.85rem'
                  }}
                >
                  <input
                    type="checkbox"
                    checked={isChecked}
                    onChange={(e) => {
                      if (e.target.checked) {
                        setAssignedLocations([...assignedLocations, loc.id]);
                      } else {
                        setAssignedLocations(assignedLocations.filter(id => id !== loc.id));
                      }
                    }}
                  />
                  <span>📍 {loc.name} ({loc.city})</span>
                </label>
              );
            })}
          </div>
        </div>
      </div>

      {/* Promotion Schedule & Intranet Staff Link */}
      <div className="admin-card" style={{ border: '1px solid rgba(255, 184, 0, 0.35)' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px', flexWrap: 'wrap', gap: '10px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <Calendar size={20} color="#FFB800" />
            <div>
              <h2 style={{ fontSize: '1.05rem', fontWeight: '700', color: '#FFB800', margin: 0 }}>
                X-mas Promotion Schedule & Intranet Public Link
              </h2>
              <p style={{ fontSize: '0.8rem', color: '#94A3B8', margin: '2px 0 0 0' }}>
                Promotion automatically opens &amp; closes between the allocated dates and daily working hours.
              </p>
            </div>
          </div>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(190px, 1fr))', gap: '16px', marginBottom: '20px' }}>
          <div>
            <label style={{ display: 'block', fontSize: '0.8rem', color: '#CBD5E1', marginBottom: '6px' }}>
              Promotion Start Date
            </label>
            <input
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              className="admin-input"
            />
          </div>

          <div>
            <label style={{ display: 'block', fontSize: '0.8rem', color: '#CBD5E1', marginBottom: '6px' }}>
              Promotion End Date
            </label>
            <input
              type="date"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
              className="admin-input"
            />
          </div>

          <div>
            <label style={{ display: 'block', fontSize: '0.8rem', color: '#CBD5E1', marginBottom: '6px' }}>
              Working Hours Start
            </label>
            <input
              type="time"
              value={workingHoursStart}
              onChange={(e) => setWorkingHoursStart(e.target.value)}
              className="admin-input"
            />
          </div>

          <div>
            <label style={{ display: 'block', fontSize: '0.8rem', color: '#CBD5E1', marginBottom: '6px' }}>
              Working Hours End
            </label>
            <input
              type="time"
              value={workingHoursEnd}
              onChange={(e) => setWorkingHoursEnd(e.target.value)}
              className="admin-input"
            />
          </div>

          <div>
            <label style={{ display: 'block', fontSize: '0.8rem', color: '#CBD5E1', marginBottom: '6px' }}>
              Daily Spins Per Staff (EPF)
            </label>
            <input
              type="number"
              min="1"
              max="50"
              value={dailySpinLimit}
              onChange={(e) => setDailySpinLimit(e.target.value)}
              className="admin-input"
              style={{ fontWeight: '700', color: '#FFB800' }}
            />
          </div>

          <div>
            <label style={{ display: 'block', fontSize: '0.8rem', color: '#CBD5E1', marginBottom: '6px' }}>
              Wheel Spin Duration (Seconds)
            </label>
            <input
              type="number"
              min="1"
              max="30"
              value={spinDurationSeconds}
              onChange={(e) => setSpinDurationSeconds(e.target.value)}
              className="admin-input"
              style={{ fontWeight: '700', color: '#00E5FF' }}
            />
          </div>

          <div>
            <label style={{ display: 'block', fontSize: '0.8rem', color: '#CBD5E1', marginBottom: '6px' }}>
              Target Total Participants
            </label>
            <input
              type="number"
              min="0"
              max="100000"
              value={targetParticipants}
              onChange={(e) => setTargetParticipants(e.target.value)}
              className="admin-input"
              placeholder="e.g. 200 (0 = time-gap mode)"
              style={{ fontWeight: '700', color: '#10B981' }}
            />
          </div>

          <div>
            <label style={{ display: 'block', fontSize: '0.8rem', color: '#CBD5E1', marginBottom: '6px' }}>
              Previous Winners Eligibility
            </label>
            <select
              value={excludePreviousWinners ? 'exclude' : 'include'}
              onChange={(e) => setExcludePreviousWinners(e.target.value === 'exclude')}
              className="admin-select"
            >
              <option value="include">Include Winners (Can win again)</option>
              <option value="exclude">Exclude Previous Winners (1 prize per staff)</option>
            </select>
          </div>

          <div>
            <label style={{ display: 'block', fontSize: '0.8rem', color: '#CBD5E1', marginBottom: '6px' }}>
              Weekend Schedule (Sat &amp; Sun)
            </label>
            <select
              value={excludeWeekends ? 'exclude' : 'include'}
              onChange={(e) => setExcludeWeekends(e.target.value === 'exclude')}
              className="admin-select"
            >
              <option value="include">Include Weekends (Mon–Sun)</option>
              <option value="exclude">Exclude Weekends (Mon–Fri only)</option>
            </select>
          </div>
        </div>

        {/* Dynamic Participant Gift Pacing Summary */}
        {parsedParticipants > 0 && (
          <div style={{
            background: 'rgba(16, 185, 129, 0.1)',
            border: '1px solid rgba(16, 185, 129, 0.35)',
            borderRadius: '10px',
            padding: '12px 16px',
            marginBottom: '18px',
            display: 'flex',
            flexWrap: 'wrap',
            gap: '20px',
            alignItems: 'center',
            justifyContent: 'space-between',
            fontSize: '0.84rem'
          }}>
            <div>
              <strong style={{ color: '#10B981' }}>Dynamic Daily Pacing Active:</strong>{' '}
              <span style={{ color: '#E2E8F0' }}>
                {previewTotalDays} day{previewTotalDays > 1 ? 's' : ''} &bull;{' '}
                <strong style={{ color: '#FFB800' }}>{previewDailyTargetSpins}</strong> expected spins/day ({parsedParticipants} staff &times; {parsedDailySpins} spins) &bull;{' '}
                <strong style={{ color: '#00E5FF' }}>{previewAvgDailyGifts.toFixed(2)}</strong> avg gifts/day ({Math.ceil(previewAvgDailyGifts)} allocated/day)
              </span>
            </div>
            <div style={{ color: '#94A3B8' }}>
              Base win chance: <strong style={{ color: '#10B981' }}>{previewBaseWinChance}%</strong>{' '}
              <span style={{ fontSize: '0.75rem' }}>(auto-adjusts each spin as pending spins &amp; remaining daily gifts change)</span>
            </div>
          </div>
        )}

        {/* Public Intranet Link Box */}
        <div style={{
          background: 'rgba(0, 23, 61, 0.75)',
          border: '1px solid rgba(0, 229, 255, 0.25)',
          borderRadius: '10px',
          padding: '14px 16px'
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '8px', color: '#00E5FF', fontWeight: '700', fontSize: '0.88rem' }}>
            <Link2 size={16} />
            <span>Public Intranet Portal Link (Append Staff EPF at the end)</span>
          </div>

          <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap', alignItems: 'center' }}>
            <input
              type="text"
              readOnly
              value={publicPromotionLink}
              onClick={(e) => e.target.select()}
              className="admin-input"
              style={{ flex: 1, minWidth: '260px', fontFamily: 'monospace', fontSize: '0.85rem', color: '#E2E8F0' }}
            />
            <button
              type="button"
              onClick={handleCopyLink}
              className="admin-btn admin-btn-gold"
              style={{ display: 'flex', alignItems: 'center', gap: '6px', flexShrink: 0 }}
            >
              {copiedLink ? <Check size={16} /> : <Copy size={16} />}
              {copiedLink ? 'Copied!' : 'Copy Link'}
            </button>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginTop: '10px', flexWrap: 'wrap' }}>
            <span style={{ fontSize: '0.78rem', color: '#94A3B8' }}>
              In your intranet portal, append the <strong style={{ color: '#00E5FF' }}>Base64-encoded</strong> staff EPF after <code style={{ color: '#FFB800' }}>&amp;epf=</code> (e.g. <code style={{ color: '#CBD5E1' }}>12345</code> → <code style={{ color: '#10B981' }}>{publicPromotionLink}{btoa('12345')}</code>).
            </span>
            <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginLeft: 'auto' }}>
              <input
                type="text"
                value={sampleEpf}
                onChange={(e) => setSampleEpf(e.target.value)}
                placeholder="Test EPF"
                className="admin-input"
                style={{ width: '110px', padding: '5px 8px', fontSize: '0.8rem' }}
              />
              <a
                href={`${publicPromotionLink}${encodeURIComponent(btoa((sampleEpf || '12345').trim()))}`}
                target="_blank"
                rel="noopener noreferrer"
                className="admin-btn"
                style={{
                  background: 'rgba(0, 80, 158, 0.5)',
                  border: '1px solid #00509E',
                  color: '#FFFFFF',
                  padding: '6px 12px',
                  fontSize: '0.8rem',
                  textDecoration: 'none',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '5px'
                }}
              >
                <ExternalLink size={14} /> Test Link
              </a>
            </div>
          </div>
        </div>
      </div>

      {/* Out of Stock Notice Banner */}
      {outOfStockCount > 0 && (
        <div style={{
          background: 'rgba(230, 28, 36, 0.15)',
          border: '1px solid #E61C24',
          borderRadius: '12px',
          padding: '14px 20px',
          marginBottom: '20px',
          display: 'flex',
          alignItems: 'center',
          gap: '12px'
        }}>
          <AlertTriangle size={24} color="#E61C24" />
          <div>
            <div style={{ fontWeight: '700', color: '#FF8A8A', fontSize: '0.95rem' }}>
              {outOfStockCount} Gift Item(s) Currently Out of Stock (0 Inventory)
            </div>
            <div style={{ fontSize: '0.82rem', color: '#CBD5E1' }}>
              Strict Guard Active: Once a gift has 0 inventory left, it will <strong>NEVER be selected</strong> on any wheel spin. Customers will land on remaining gifts or Try Again.
            </div>
          </div>
        </div>
      )}

      {/* Wheel Slots & Gift Inventory Table */}
      <div className="admin-card">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
          <div>
            <h3 style={{ fontFamily: 'var(--font-heading)', fontSize: '1.35rem', color: '#FFFFFF' }}>
              Wheel Slots & Gift Inventory Management
            </h3>
            <p style={{ color: '#94A3B8', fontSize: '0.82rem' }}>
              Assign slot numbers, colors, images, and live inventory quotas for each prize
            </p>
          </div>
          <button onClick={handleAddGiftSlot} className="admin-btn admin-btn-gold">
            <Plus size={16} /> Add Gift Slot
          </button>
        </div>

        <div style={{ overflowX: 'auto' }}>
          <table className="admin-table">
            <thead>
              <tr>
                <th style={{ width: '70px' }}>Slot #</th>
                <th>Gift / Segment Name</th>
                <th style={{ width: '130px' }}>Prize Type</th>
                <th style={{ width: '110px' }}>Total Stock</th>
                <th style={{ width: '130px' }}>Remaining</th>
                <th style={{ width: '90px' }}>Color</th>
                <th style={{ width: '180px' }}>Gift Image</th>
                <th style={{ width: '60px' }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {gifts.map((gift, idx) => {
                const isOutOfStock = gift.isPrize && (gift.remainingInventory || 0) <= 0;
                return (
                  <tr
                    key={gift.id || idx}
                    style={{
                      background: isOutOfStock ? 'rgba(230, 28, 36, 0.08)' : 'transparent'
                    }}
                  >
                    <td>
                      <input
                        type="number"
                        min="1"
                        max="36"
                        value={gift.slotNumber || idx + 1}
                        onChange={(e) => handleUpdateGift(idx, 'slotNumber', Number(e.target.value))}
                        className="admin-input"
                        style={{ width: '60px', textAlign: 'center', fontWeight: '700', color: '#FFB800' }}
                      />
                    </td>

                    <td>
                      <input
                        type="text"
                        value={gift.name}
                        onChange={(e) => handleUpdateGift(idx, 'name', e.target.value)}
                        className="admin-input"
                        placeholder="e.g. Continental Umbrella"
                      />
                    </td>

                    <td>
                      <select
                        value={gift.isPrize ? 'true' : 'false'}
                        onChange={(e) => handleUpdateGift(idx, 'isPrize', e.target.value === 'true')}
                        className="admin-select"
                        style={{
                          color: gift.isPrize ? '#10B981' : '#94A3B8',
                          fontWeight: '600'
                        }}
                      >
                        <option value="true">🎁 Real Prize</option>
                        <option value="false">❌ Try Again</option>
                      </select>
                    </td>

                    <td>
                      <input
                        type="number"
                        min="0"
                        max="99999"
                        disabled={!gift.isPrize}
                        value={gift.isPrize ? gift.totalInventory : 9999}
                        onChange={(e) => handleUpdateGift(idx, 'totalInventory', Number(e.target.value))}
                        className="admin-input"
                        style={{ textAlign: 'center', opacity: gift.isPrize ? 1 : 0.4 }}
                      />
                    </td>

                    <td>
                      {gift.isPrize ? (
                        <div>
                          <input
                            type="number"
                            min="0"
                            max={gift.totalInventory}
                            value={gift.remainingInventory ?? gift.totalInventory}
                            onChange={(e) => handleUpdateGift(idx, 'remainingInventory', Number(e.target.value))}
                            className="admin-input"
                            style={{
                              textAlign: 'center',
                              fontWeight: '700',
                              color: isOutOfStock ? '#EF4444' : '#10B981',
                              borderColor: isOutOfStock ? '#EF4444' : 'rgba(255,255,255,0.15)'
                            }}
                          />
                          {isOutOfStock && (
                            <div style={{ fontSize: '0.68rem', color: '#EF4444', fontWeight: '800', marginTop: '2px', textTransform: 'uppercase' }}>
                              OUT OF STOCK (Blocked)
                            </div>
                          )}
                        </div>
                      ) : (
                        <span style={{ color: '#94A3B8', fontSize: '0.85rem' }}>Unlimited</span>
                      )}
                    </td>

                    <td>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                        <input
                          type="color"
                          value={gift.color || '#003882'}
                          onChange={(e) => handleUpdateGift(idx, 'color', e.target.value)}
                          style={{
                            width: '34px',
                            height: '34px',
                            border: 'none',
                            borderRadius: '6px',
                            cursor: 'pointer',
                            background: 'transparent'
                          }}
                        />
                        <span style={{ fontSize: '0.75rem', color: '#94A3B8' }}>{gift.color}</span>
                      </div>
                    </td>

                    <td>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                        {gift.imageUrl ? (
                          <img
                            src={gift.imageUrl}
                            alt=""
                            style={{
                              width: '36px',
                              height: '36px',
                              borderRadius: '6px',
                              objectFit: 'contain',
                              background: 'rgba(255,255,255,0.05)',
                              border: '1px solid rgba(255,255,255,0.1)'
                            }}
                          />
                        ) : (
                          <div style={{
                            width: '36px',
                            height: '36px',
                            borderRadius: '6px',
                            background: 'rgba(255,255,255,0.05)',
                            display: 'flex',
                            justifyContent: 'center',
                            alignItems: 'center',
                            color: '#64748B'
                          }}>
                            <ImageIcon size={18} />
                          </div>
                        )}

                        <div style={{ display: 'flex', flexDirection: 'column', gap: '4px', flex: 1 }}>
                          <input
                            type="text"
                            value={gift.imageUrl || ''}
                            onChange={(e) => handleUpdateGift(idx, 'imageUrl', e.target.value)}
                            placeholder="Image URL or upload"
                            className="admin-input"
                            style={{ fontSize: '0.75rem', padding: '6px 8px' }}
                          />
                          <label
                            style={{
                              fontSize: '0.72rem',
                              color: '#3B82F6',
                              cursor: 'pointer',
                              display: 'flex',
                              alignItems: 'center',
                              gap: '4px'
                            }}
                          >
                            <Upload size={12} /> Upload Image
                            <input
                              type="file"
                              accept="image/*"
                              style={{ display: 'none' }}
                              onChange={(e) => handleImageUpload(idx, e.target.files[0])}
                            />
                          </label>
                        </div>
                      </div>
                    </td>

                    <td>
                      <button
                        onClick={() => handleDeleteGift(idx)}
                        className="admin-btn admin-btn-danger"
                        style={{ padding: '8px' }}
                        title="Delete Slot"
                      >
                        <Trash2 size={16} />
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
