import React, { useState, useEffect } from 'react';
import { api } from '../../services/api';
import { Users as UsersIcon, Plus, Trash2, Edit2, Shield, MapPin, Gift, CheckSquare, Square } from 'lucide-react';

export default function Users({ currentUser }) {
  const isHrUser = currentUser?.role === 'HR_USER';
  const [users, setUsers] = useState([]);
  const [locations, setLocations] = useState([]);
  const [campaigns, setCampaigns] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editingUserId, setEditingUserId] = useState(null);

  // Form state
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [role, setRole] = useState('operator');
  const [assignedLocations, setAssignedLocations] = useState([]);
  const [assignedCampaigns, setAssignedCampaigns] = useState([]);

  const loadData = async () => {
    try {
      setLoading(true);
      const [u, l, c] = await Promise.all([
        api.getUsers(),
        api.getLocations(),
        api.getCampaigns()
      ]);
      const filteredUsers = isHrUser && currentUser?.id
        ? (u || []).filter(item => item.id === currentUser.id)
        : (u || []);
      setUsers(filteredUsers);
      setLocations(l);
      setCampaigns(c);
    } catch (err) {
      console.error('Failed to load users:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const openAddModal = () => {
    setEditingUserId(null);
    setName('');
    setUsername('');
    setPassword('');
    setRole('operator');
    // Default: assign all active locations to make onboarding easy
    setAssignedLocations(locations.map(l => l.id));
    setAssignedCampaigns(campaigns.map(c => c.id));
    setShowModal(true);
  };

  const openEditModal = (u) => {
    setEditingUserId(u.id);
    setName(u.name || '');
    setUsername(u.username || '');
    setPassword(''); // leave blank if unchanged
    setRole(u.role || 'operator');
    // Sanitize: only include existing valid locations & campaigns
    const validLocIds = (u.assignedLocations || []).filter(id => locations.some(l => l.id === id));
    const validCampIds = (u.assignedCampaigns || []).filter(id => campaigns.some(c => c.id === id));
    setAssignedLocations(validLocIds);
    setAssignedCampaigns(validCampIds);
    setShowModal(true);
  };

  const toggleLocation = (locId) => {
    setAssignedLocations(prev =>
      prev.includes(locId) ? prev.filter(id => id !== locId) : [...prev, locId]
    );
  };

  const toggleAllLocations = () => {
    if (assignedLocations.length === locations.length) {
      setAssignedLocations([]);
    } else {
      setAssignedLocations(locations.map(l => l.id));
    }
  };

  const toggleCampaign = (campId) => {
    setAssignedCampaigns(prev =>
      prev.includes(campId) ? prev.filter(id => id !== campId) : [...prev, campId]
    );
  };

  const toggleAllCampaigns = () => {
    if (assignedCampaigns.length === campaigns.length) {
      setAssignedCampaigns([]);
    } else {
      setAssignedCampaigns(campaigns.map(c => c.id));
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      const payload = {
        name,
        username,
        role,
        assignedLocations,
        assignedCampaigns
      };

      if (password) {
        payload.password = password;
      }

      if (editingUserId) {
        await api.updateUser(editingUserId, payload);
      } else {
        if (!password) {
          alert('Password is required for new accounts');
          return;
        }
        await api.createUser(payload);
      }

      setShowModal(false);
      loadData();
    } catch (err) {
      alert(`Operation failed: ${err.message}`);
    }
  };

  const handleDelete = async (id) => {
    if (!confirm('Are you sure you want to remove this staff account?')) return;
    try {
      await api.deleteUser(id);
      loadData();
    } catch (err) {
      alert(`Delete failed: ${err.message}`);
    }
  };

  if (loading) {
    return <div style={{ color: '#FFB800', padding: '40px' }}>Loading Users...</div>;
  }

  return (
    <div>
      <div className="admin-page-header">
        <div>
          <h1 className="admin-page-title">{isHrUser ? 'My HR User Account' : 'Users & Operator Staff'}</h1>
          <p style={{ color: '#94A3B8', fontSize: '0.9rem' }}>
            {isHrUser
              ? 'View and update your HR User login credentials and profile details'
              : 'Configure location operators, access credentials & allocate booth locations & campaigns'}
          </p>
        </div>

        {!isHrUser && (
          <button onClick={openAddModal} className="admin-btn admin-btn-gold">
            <Plus size={16} /> Add Staff Account
          </button>
        )}
      </div>

      <div className="admin-card">
        <table className="admin-table">
          <thead>
            <tr>
              <th>Staff Member</th>
              <th>Username</th>
              <th>System Role</th>
              <th>Allocated Location(s)</th>
              <th>Assigned Campaign(s)</th>
              <th style={{ textAlign: 'center' }}>Actions</th>
            </tr>
          </thead>
          <tbody>
            {users.map(u => (
              <tr key={u.id}>
                <td>
                  <div style={{ fontWeight: '700', color: '#FFFFFF' }}>{u.name}</div>
                  <div style={{ fontSize: '0.75rem', color: '#94A3B8' }}>ID: {u.id}</div>
                </td>
                <td>
                  <span style={{ fontFamily: 'monospace', color: '#FFB800' }}>{u.username}</span>
                </td>
                <td>
                  <span style={{
                    padding: '3px 10px',
                    borderRadius: '999px',
                    fontSize: '0.75rem',
                    fontWeight: '700',
                    background: u.role === 'admin'
                      ? 'rgba(255, 184, 0, 0.2)'
                      : u.role === 'HR_USER'
                        ? 'rgba(16, 185, 129, 0.2)'
                        : 'rgba(59, 130, 246, 0.2)',
                    color: u.role === 'admin' ? '#FFB800' : u.role === 'HR_USER' ? '#10B981' : '#60A5FA'
                  }}>
                    {u.role === 'admin' ? '👑 Administrator' : u.role === 'HR_USER' ? '🛡️ HR_USER' : '📍 Location Operator'}
                  </span>
                </td>
                <td>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: '4px' }}>
                    {(() => {
                      const validLocs = (u.assignedLocations || [])
                        .map(locId => locations.find(l => l.id === locId))
                        .filter(Boolean);

                      if (validLocs.length === 0) {
                        return (
                          <span style={{ fontSize: '0.75rem', color: u.role === 'admin' ? '#FFB800' : '#EF4444' }}>
                            {u.role === 'admin' ? '👑 All Locations (Admin)' : 'None Allocated'}
                          </span>
                        );
                      }

                      return validLocs.map(loc => (
                        <span key={loc.id} style={{ fontSize: '0.75rem', background: 'rgba(255,255,255,0.08)', padding: '2px 8px', borderRadius: '4px', border: '1px solid rgba(255,255,255,0.1)' }}>
                          📍 {loc.name} {loc.city ? `(${loc.city})` : ''}
                        </span>
                      ));
                    })()}
                  </div>
                </td>
                <td>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: '4px' }}>
                    {(() => {
                      const validCamps = (u.assignedCampaigns || [])
                        .map(campId => campaigns.find(c => c.id === campId))
                        .filter(Boolean);

                      if (validCamps.length === 0) {
                        return (
                          <span style={{ fontSize: '0.75rem', color: '#94A3B8', fontStyle: 'italic' }}>
                            All Active (for assigned locations)
                          </span>
                        );
                      }

                      return validCamps.map(camp => (
                        <span key={camp.id} style={{
                          fontSize: '0.75rem',
                          background: camp.status === 'active' ? 'rgba(29, 72, 181, 0.35)' : 'rgba(239, 68, 68, 0.15)',
                          color: camp.status === 'active' ? '#FFB800' : '#FCA5A5',
                          padding: '2px 8px',
                          borderRadius: '4px',
                          border: `1px solid ${camp.status === 'active' ? 'rgba(255, 184, 0, 0.3)' : 'rgba(239, 68, 68, 0.3)'}`,
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '4px'
                        }}>
                          <span>🎁 {camp.name}</span>
                          <span style={{
                            fontSize: '0.65rem',
                            fontWeight: '700',
                            padding: '1px 5px',
                            borderRadius: '999px',
                            background: camp.status === 'active' ? 'rgba(16, 185, 129, 0.2)' : 'rgba(239, 68, 68, 0.2)',
                            color: camp.status === 'active' ? '#10B981' : '#F87171'
                          }}>
                            {camp.status}
                          </span>
                        </span>
                      ));
                    })()}
                  </div>
                </td>
                <td style={{ textAlign: 'center' }}>
                  <div style={{ display: 'flex', justifyContent: 'center', gap: '8px' }}>
                    <button
                      onClick={() => openEditModal(u)}
                      className="admin-btn admin-btn-primary"
                      style={{ padding: '6px 10px' }}
                      title="Edit Staff Member & Allocated Locations"
                    >
                      <Edit2 size={14} />
                    </button>
                    {!isHrUser && u.role !== 'admin' && (
                      <button
                        onClick={() => handleDelete(u.id)}
                        className="admin-btn admin-btn-danger"
                        style={{ padding: '6px 10px' }}
                        title="Delete User"
                      >
                        <Trash2 size={14} />
                      </button>
                    )}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Add / Edit User Modal */}
      {showModal && (
        <div className="modal-backdrop">
          <div className="winner-modal-card animate-scale-up" style={{ maxWidth: '560px', width: '95vw', padding: '24px 20px', maxHeight: '90vh', overflowY: 'auto' }}>
            <h3 style={{ fontFamily: 'var(--font-heading)', fontSize: '1.35rem', color: '#FFB800', marginBottom: '16px' }}>
              {editingUserId ? 'Edit Staff Account & Allocations' : 'Add Staff / Operator Account'}
            </h3>

            <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '14px', textAlign: 'left' }}>
              <div className="admin-form-two-col">
                <div>
                  <label style={{ display: 'block', fontSize: '0.8rem', color: '#CBD5E1', marginBottom: '4px' }}>Full Name *</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Kasun Perera"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="admin-input"
                  />
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: '0.8rem', color: '#CBD5E1', marginBottom: '4px' }}>Login Username *</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. operator_kandy"
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    className="admin-input"
                  />
                </div>
              </div>

              <div className="admin-form-two-col">
                <div>
                  <label style={{ display: 'block', fontSize: '0.8rem', color: '#CBD5E1', marginBottom: '4px' }}>
                    Password {editingUserId && <span style={{ color: '#94A3B8', fontSize: '0.72rem' }}>(leave blank to keep)</span>}
                  </label>
                  <input
                    type="password"
                    required={!editingUserId}
                    placeholder={editingUserId ? '••••••••' : 'Enter password'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="admin-input"
                  />
                </div>

                {!isHrUser && (
                  <div>
                    <label style={{ display: 'block', fontSize: '0.8rem', color: '#CBD5E1', marginBottom: '4px' }}>Role</label>
                    <select value={role} onChange={(e) => setRole(e.target.value)} className="admin-select">
                      <option value="operator">Location Operator (Runs customer spins at booth)</option>
                      <option value="HR_USER">HR User (Dashboard, Spin Logs &amp; Own Profile)</option>
                      <option value="admin">Administrator (Full system management)</option>
                    </select>
                  </div>
                )}
              </div>

              {/* Allocate Locations & Assign Campaigns (hidden for HR_USER) */}
              {!isHrUser && (
                <>
                  <div style={{
                background: 'rgba(0, 23, 61, 0.6)',
                border: '1px solid rgba(0, 80, 158, 0.4)',
                borderRadius: '8px',
                padding: '12px'
              }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
                  <label style={{ fontSize: '0.85rem', fontWeight: '700', color: '#FFB800', display: 'flex', alignItems: 'center', gap: '6px' }}>
                    <MapPin size={15} /> Allocate Location(s)
                  </label>
                  <button
                    type="button"
                    onClick={toggleAllLocations}
                    style={{ background: 'none', border: 'none', color: '#60A5FA', fontSize: '0.75rem', cursor: 'pointer', textDecoration: 'underline' }}
                  >
                    {assignedLocations.length === locations.length ? 'Deselect All' : 'Select All'}
                  </button>
                </div>

                {locations.length === 0 ? (
                  <div style={{ fontSize: '0.8rem', color: '#94A3B8' }}>No locations available. Create one in Locations tab first.</div>
                ) : (
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px', maxHeight: '140px', overflowY: 'auto' }}>
                    {locations.map(loc => {
                      const isSelected = assignedLocations.includes(loc.id);
                      return (
                        <div
                          key={loc.id}
                          onClick={() => toggleLocation(loc.id)}
                          style={{
                            display: 'flex',
                            alignItems: 'center',
                            gap: '8px',
                            padding: '6px 10px',
                            borderRadius: '6px',
                            background: isSelected ? 'rgba(255, 184, 0, 0.15)' : 'rgba(255, 255, 255, 0.03)',
                            border: `1px solid ${isSelected ? '#FFB800' : 'rgba(255, 255, 255, 0.1)'}`,
                            cursor: 'pointer',
                            transition: 'all 0.2s'
                          }}
                        >
                          <input
                            type="checkbox"
                            checked={isSelected}
                            onChange={() => {}} // handled by div click
                            style={{ accentColor: '#FFB800', cursor: 'pointer' }}
                          />
                          <span style={{ fontSize: '0.8rem', color: isSelected ? '#FFFFFF' : '#CBD5E1', fontWeight: isSelected ? '600' : '400' }}>
                            {loc.name} {loc.city ? `(${loc.city})` : ''}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Assign Campaigns Section */}
              <div style={{
                background: 'rgba(0, 23, 61, 0.6)',
                border: '1px solid rgba(0, 80, 158, 0.4)',
                borderRadius: '8px',
                padding: '12px'
              }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '4px' }}>
                  <label style={{ fontSize: '0.85rem', fontWeight: '700', color: '#FFB800', display: 'flex', alignItems: 'center', gap: '6px' }}>
                    <Gift size={15} /> Assign Allowed Campaign(s)
                  </label>
                  <button
                    type="button"
                    onClick={toggleAllCampaigns}
                    style={{ background: 'none', border: 'none', color: '#60A5FA', fontSize: '0.75rem', cursor: 'pointer', textDecoration: 'underline' }}
                  >
                    {assignedCampaigns.length === campaigns.length ? 'Deselect All' : 'Select All'}
                  </button>
                </div>
                <p style={{ fontSize: '0.74rem', color: '#94A3B8', marginBottom: '8px', lineHeight: 1.3 }}>
                  Select the promotion(s) this operator can execute. Operators can only see and execute active campaigns.
                </p>

                {campaigns.length === 0 ? (
                  <div style={{ fontSize: '0.8rem', color: '#94A3B8' }}>No campaigns found.</div>
                ) : (
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr', gap: '8px', maxHeight: '160px', overflowY: 'auto' }}>
                    {campaigns.map(camp => {
                      const isSelected = assignedCampaigns.includes(camp.id);
                      const campLocNames = (camp.assignedLocations || [])
                        .map(locId => locations.find(l => l.id === locId)?.name)
                        .filter(Boolean);

                      return (
                        <div
                          key={camp.id}
                          onClick={() => toggleCampaign(camp.id)}
                          style={{
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'space-between',
                            gap: '8px',
                            padding: '8px 12px',
                            borderRadius: '6px',
                            background: isSelected ? 'rgba(0, 56, 130, 0.4)' : 'rgba(255, 255, 255, 0.03)',
                            border: `1px solid ${isSelected ? '#00E5FF' : 'rgba(255, 255, 255, 0.1)'}`,
                            cursor: 'pointer',
                            transition: 'all 0.2s'
                          }}
                        >
                          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', minWidth: 0 }}>
                            <input
                              type="checkbox"
                              checked={isSelected}
                              onChange={() => {}}
                              style={{ accentColor: '#00E5FF', cursor: 'pointer', flexShrink: 0 }}
                            />
                            <div style={{ minWidth: 0 }}>
                              <div style={{ fontSize: '0.82rem', color: isSelected ? '#FFFFFF' : '#CBD5E1', fontWeight: isSelected ? '700' : '500', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                                {camp.name}
                              </div>
                              {campLocNames.length > 0 && (
                                <div style={{ fontSize: '0.7rem', color: '#94A3B8', marginTop: '2px' }}>
                                  📍 {campLocNames.join(', ')}
                                </div>
                              )}
                            </div>
                          </div>

                          <span style={{
                            fontSize: '0.68rem',
                            fontWeight: '700',
                            padding: '2px 8px',
                            borderRadius: '999px',
                            background: camp.status === 'active' ? 'rgba(16, 185, 129, 0.2)' : 'rgba(239, 68, 68, 0.2)',
                            color: camp.status === 'active' ? '#10B981' : '#F87171',
                            textTransform: 'uppercase',
                            flexShrink: 0
                          }}>
                            {camp.status}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                )}
                  </div>
                </>
              )}

              <div style={{ display: 'flex', gap: '10px', marginTop: '8px' }}>
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="admin-btn"
                  style={{ flex: 1, justifyContent: 'center', background: 'rgba(255,255,255,0.1)', color: '#CBD5E1' }}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="admin-btn admin-btn-gold"
                  style={{ flex: 1, justifyContent: 'center', fontWeight: '800' }}
                >
                  {editingUserId ? 'Save Changes' : 'Create User'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
