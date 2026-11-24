import React, { useState, useEffect } from 'react';
import { api } from '../../services/api';
import { MapPin, Plus, Trash2, RotateCcw, CheckCircle2 } from 'lucide-react';

export default function Locations() {
  const [locations, setLocations] = useState([]);
  const [campaigns, setCampaigns] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showAddModal, setShowAddModal] = useState(false);

  // New location form
  const [name, setName] = useState('');
  const [code, setCode] = useState('');
  const [city, setCity] = useState('');
  const [assignedCampaignId, setAssignedCampaignId] = useState('');

  const loadData = async () => {
    try {
      setLoading(true);
      const [locs, camps] = await Promise.all([
        api.getLocations(),
        api.getCampaigns()
      ]);
      setLocations(locs);
      setCampaigns(camps);
      if (camps.length > 0 && !assignedCampaignId) {
        setAssignedCampaignId(camps[0].id);
      }
    } catch (err) {
      console.error('Failed to load locations:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleAddLocation = async (e) => {
    e.preventDefault();
    try {
      await api.createLocation({
        name,
        code,
        city,
        assignedCampaignId
      });
      setName('');
      setCode('');
      setCity('');
      setShowAddModal(false);
      loadData();
    } catch (err) {
      alert(`Failed to add location: ${err.message}`);
    }
  };

  const handleDelete = async (id) => {
    if (!confirm('Are you sure you want to remove this location?')) return;
    try {
      await api.deleteLocation(id);
      loadData();
    } catch (err) {
      alert(`Delete failed: ${err.message}`);
    }
  };

  const handleReset = async (id) => {
    if (!confirm('Reset spin counts for this location booth to 0?')) return;
    try {
      await api.resetLocation(id);
      loadData();
    } catch (err) {
      alert(`Reset failed: ${err.message}`);
    }
  };

  if (loading) {
    return <div style={{ color: '#FFB800', padding: '40px' }}>Loading Locations...</div>;
  }

  return (
    <div>
      <div className="admin-page-header">
        <div>
          <h1 className="admin-page-title">Locations & Booth Terminals</h1>
          <p style={{ color: '#94A3B8', fontSize: '0.9rem' }}>
            Manage multiple event branches running concurrent wheel spin sessions nationwide
          </p>
        </div>

        <button onClick={() => setShowAddModal(true)} className="admin-btn admin-btn-gold">
          <Plus size={16} /> Add Location Booth
        </button>
      </div>

      {/* Locations Table */}
      <div className="admin-card">
        <table className="admin-table">
          <thead>
            <tr>
              <th>Booth Name</th>
              <th>Code / Terminal ID</th>
              <th>City</th>
              <th>Assigned Promotion Campaign(s)</th>
              <th>Spins Recorded</th>
              <th>Prizes Won</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {locations.map(loc => {
              const locCamps = campaigns.filter(c => c.assignedLocations?.includes(loc.id));
              return (
                <tr key={loc.id}>
                  <td>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                      <MapPin size={16} color="#FFB800" />
                      <span style={{ fontWeight: '700', color: '#FFFFFF' }}>{loc.name}</span>
                    </div>
                  </td>
                  <td>
                    <span style={{
                      fontFamily: 'monospace',
                      background: 'rgba(255,255,255,0.08)',
                      padding: '2px 8px',
                      borderRadius: '4px',
                      color: '#E2E8F0'
                    }}>
                      {loc.code || loc.id}
                    </span>
                  </td>
                  <td>{loc.city || '-'}</td>
                  <td>
                    {locCamps.length === 0 ? (
                      <span style={{ color: '#94A3B8', fontSize: '0.78rem', fontStyle: 'italic' }}>
                        All Active
                      </span>
                    ) : (
                      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '4px' }}>
                        {locCamps.map(c => (
                          <span key={c.id} style={{
                            fontSize: '0.75rem',
                            background: c.status === 'active' ? 'rgba(0, 56, 130, 0.4)' : 'rgba(239, 68, 68, 0.15)',
                            color: c.status === 'active' ? '#FFB800' : '#FCA5A5',
                            padding: '2px 8px',
                            borderRadius: '4px',
                            border: `1px solid ${c.status === 'active' ? 'rgba(255, 184, 0, 0.3)' : 'rgba(239, 68, 68, 0.3)'}`
                          }}>
                            🎁 {c.name} {c.status !== 'active' && `(${c.status})`}
                          </span>
                        ))}
                      </div>
                    )}
                  </td>
                  <td>{loc.spinCount || 0}</td>
                  <td style={{ color: '#10B981', fontWeight: '700' }}>{loc.winCount || 0}</td>
                  <td>
                    <div style={{ display: 'flex', gap: '8px' }}>
                      <button
                        onClick={() => handleReset(loc.id)}
                        className="admin-btn"
                        style={{ padding: '6px 10px', fontSize: '0.78rem', background: 'rgba(255,255,255,0.08)', color: '#CBD5E1' }}
                        title="Reset spin count"
                      >
                        <RotateCcw size={14} /> Reset
                      </button>
                      <button
                        onClick={() => handleDelete(loc.id)}
                        className="admin-btn admin-btn-danger"
                        style={{ padding: '6px 10px' }}
                        title="Delete location"
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Add Location Modal */}
      {showAddModal && (
        <div className="modal-backdrop">
          <div className="winner-modal-card animate-scale-up" style={{ maxWidth: '440px', width: '95vw', padding: '24px 20px' }}>
            <h3 style={{ fontFamily: 'var(--font-heading)', fontSize: '1.4rem', color: '#FFB800', marginBottom: '16px' }}>
              Add New Location Booth
            </h3>

            <form onSubmit={handleAddLocation} style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
              <div>
                <label style={{ display: 'block', fontSize: '0.8rem', color: '#CBD5E1', marginBottom: '4px', textAlign: 'left' }}>
                  Booth Name
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. One Galle Face Mall Booth 1"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="admin-input"
                />
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.8rem', color: '#CBD5E1', marginBottom: '4px', textAlign: 'left' }}>
                  Terminal Code
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. OGF-01"
                  value={code}
                  onChange={(e) => setCode(e.target.value)}
                  className="admin-input"
                />
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.8rem', color: '#CBD5E1', marginBottom: '4px', textAlign: 'left' }}>
                  City / Region
                </label>
                <input
                  type="text"
                  placeholder="e.g. Colombo"
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  className="admin-input"
                />
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.8rem', color: '#CBD5E1', marginBottom: '4px', textAlign: 'left' }}>
                  Assigned Promotion Campaign
                </label>
                <select
                  value={assignedCampaignId}
                  onChange={(e) => setAssignedCampaignId(e.target.value)}
                  className="admin-select"
                >
                  {campaigns.map(c => (
                    <option key={c.id} value={c.id}>{c.name}</option>
                  ))}
                </select>
              </div>

              <div style={{ display: 'flex', gap: '10px', marginTop: '10px' }}>
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="admin-btn"
                  style={{ flex: 1, justifyContent: 'center', background: 'rgba(255,255,255,0.1)', color: '#CBD5E1' }}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="admin-btn admin-btn-gold"
                  style={{ flex: 1, justifyContent: 'center' }}
                >
                  Create Location
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
