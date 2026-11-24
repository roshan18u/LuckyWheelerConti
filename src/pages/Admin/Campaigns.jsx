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
  Palette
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
        name: `New Anchor Promotion Campaign ${campaigns.length + 1}`,
        description: 'Anchor customer spin & win promotion activation',
        status: 'active',
        durationMinutes: 120,
        startTime: new Date().toISOString(),
        assignedLocations: locations.map(l => l.id),
        gifts: [
          {
            id: `gift-${Date.now()}-1`,
            slotNumber: 1,
            name: 'Anchor Full Cream Milk Powder 400g',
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
      name: `Anchor Gift Item #${newSlotNumber}`,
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
        durationMinutes: Number(durationMinutes),
        startTime,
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

  if (loading) {
    return <div style={{ color: '#FFB800', padding: '40px' }}>Loading Campaigns...</div>;
  }

  const activePrizes = gifts.filter(g => g.isPrize);
  const outOfStockCount = activePrizes.filter(g => (g.remainingInventory || 0) <= 0).length;
  const totalPrizeUnits = activePrizes.reduce((sum, g) => sum + (Number(g.totalInventory) || 0), 0);
  const parsedDuration = Number(durationMinutes) || 0;
  const calculatedGapSeconds = totalPrizeUnits > 0 ? ((parsedDuration * 60) / totalPrizeUnits).toFixed(1) : '0';
  const calculatedGapMinutes = totalPrizeUnits > 0 ? (parsedDuration / totalPrizeUnits).toFixed(2) : '0';

  return (
    <div>
      {/* Page Header */}
      <div className="admin-page-header">
        <div>
          <h1 className="admin-page-title">Promotion Campaigns & Gift Inventory</h1>
          <p style={{ color: '#94A3B8', fontSize: '0.9rem' }}>
            Define Anchor campaigns, configure game runtime (minutes), slot numbers & inventory limits
          </p>
        </div>

        <div style={{ display: 'flex', gap: '10px', alignItems: 'center', flexWrap: 'wrap' }}>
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
              placeholder="e.g. Anchor Grand Promotion 2026"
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

          {/* GAME DURATION CONFIGURATION */}
          <div style={{ background: 'rgba(0, 56, 130, 0.25)', border: '1px solid #00509E', borderRadius: '10px', padding: '14px' }}>
            <label style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '0.82rem', color: '#FFB800', fontWeight: '700', marginBottom: '6px' }}>
              <Clock size={16} /> Configure Game Run Duration (Minutes)
            </label>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <input
                type="number"
                min="5"
                max="1440"
                value={durationMinutes}
                onChange={(e) => setDurationMinutes(e.target.value)}
                className="admin-input"
                style={{ fontWeight: '700', fontSize: '1.1rem', color: '#FFB800' }}
              />
              <span style={{ fontSize: '0.9rem', color: '#CBD5E1', flexShrink: 0 }}>Minutes</span>
            </div>

            <div style={{
              marginTop: '10px',
              background: 'rgba(0, 20, 50, 0.6)',
              border: '1px solid rgba(255, 184, 0, 0.2)',
              borderRadius: '8px',
              padding: '10px 12px'
            }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <span style={{ fontSize: '0.78rem', color: '#CBD5E1' }}>Calculated Gift Gap:</span>
                <span style={{ fontSize: '0.92rem', fontWeight: '700', color: '#FFB800' }}>
                  {calculatedGapSeconds}s <span style={{ fontSize: '0.75rem', color: '#94A3B8' }}>({calculatedGapMinutes} min)</span>
                </span>
              </div>
              <div style={{ fontSize: '0.72rem', color: '#94A3B8', marginTop: '4px' }}>
                Formula: {parsedDuration} mins ÷ {totalPrizeUnits} total gifts = {calculatedGapSeconds}s interval.
              </div>
              <div style={{ fontSize: '0.72rem', color: '#10B981', marginTop: '3px', fontWeight: '500' }}>
                ✓ Gap maintained between every win. Out-of-stock items never selected.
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
                        placeholder="e.g. Anchor Full Cream Milk Powder"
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
