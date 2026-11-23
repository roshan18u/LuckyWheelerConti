import React, { useState, useEffect } from 'react';
import { api } from '../../services/api';
import { Users as UsersIcon, Plus, Trash2, Key, Shield, UserCheck } from 'lucide-react';

export default function Users() {
  const [users, setUsers] = useState([]);
  const [locations, setLocations] = useState([]);
  const [campaigns, setCampaigns] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);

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
      setUsers(u);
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

  const handleCreateUser = async (e) => {
    e.preventDefault();
    try {
      await api.createUser({
        username,
        password,
        name,
        role,
        assignedLocations,
        assignedCampaigns
      });
      setShowModal(false);
      setUsername('');
      setPassword('');
      setName('');
      loadData();
    } catch (err) {
      alert(`Failed to create user: ${err.message}`);
    }
  };

  const handleDelete = async (id) => {
    if (!confirm('Are you sure you want to remove this user account?')) return;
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
          <h1 className="admin-page-title">Users & Operator Staff</h1>
          <p style={{ color: '#94A3B8', fontSize: '0.9rem' }}>
            Configure location operators, access credentials & assign campaign responsibilities
          </p>
        </div>

        <button onClick={() => setShowModal(true)} className="admin-btn admin-btn-gold">
          <Plus size={16} /> Add Staff Account
        </button>
      </div>

      <div className="admin-card">
        <table className="admin-table">
          <thead>
            <tr>
              <th>Staff Member</th>
              <th>Username</th>
              <th>System Role</th>
              <th>Assigned Locations</th>
              <th>Assigned Campaigns</th>
              <th>Actions</th>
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
                    background: u.role === 'admin' ? 'rgba(255, 184, 0, 0.2)' : 'rgba(59, 130, 246, 0.2)',
                    color: u.role === 'admin' ? '#FFB800' : '#60A5FA'
                  }}>
                    {u.role === 'admin' ? '👑 Administrator' : '📍 Location Operator'}
                  </span>
                </td>
                <td>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: '4px' }}>
                    {u.assignedLocations?.map(locId => {
                      const loc = locations.find(l => l.id === locId);
                      return (
                        <span key={locId} style={{ fontSize: '0.75rem', background: 'rgba(255,255,255,0.08)', padding: '2px 8px', borderRadius: '4px' }}>
                          {loc?.name || locId}
                        </span>
                      );
                    })}
                  </div>
                </td>
                <td>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: '4px' }}>
                    {u.assignedCampaigns?.map(campId => {
                      const camp = campaigns.find(c => c.id === campId);
                      return (
                        <span key={campId} style={{ fontSize: '0.75rem', background: 'rgba(29, 72, 181, 0.3)', color: '#FFB800', padding: '2px 8px', borderRadius: '4px' }}>
                          {camp?.name || campId}
                        </span>
                      );
                    })}
                  </div>
                </td>
                <td>
                  {u.role !== 'admin' && (
                    <button
                      onClick={() => handleDelete(u.id)}
                      className="admin-btn admin-btn-danger"
                      style={{ padding: '6px 10px' }}
                      title="Delete User"
                    >
                      <Trash2 size={14} />
                    </button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Add User Modal */}
      {showModal && (
        <div className="modal-backdrop">
          <div className="winner-modal-card animate-scale-up" style={{ maxWidth: '480px', padding: '30px' }}>
            <h3 style={{ fontFamily: 'var(--font-heading)', fontSize: '1.4rem', color: '#FFB800', marginBottom: '16px' }}>
              Add Staff / Operator Account
            </h3>

            <form onSubmit={handleCreateUser} style={{ display: 'flex', flexDirection: 'column', gap: '14px', textAlign: 'left' }}>
              <div>
                <label style={{ display: 'block', fontSize: '0.8rem', color: '#CBD5E1', marginBottom: '4px' }}>Full Name</label>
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
                <label style={{ display: 'block', fontSize: '0.8rem', color: '#CBD5E1', marginBottom: '4px' }}>Login Username</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. operator_kandy"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  className="admin-input"
                />
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.8rem', color: '#CBD5E1', marginBottom: '4px' }}>Password</label>
                <input
                  type="password"
                  required
                  placeholder="Password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="admin-input"
                />
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.8rem', color: '#CBD5E1', marginBottom: '4px' }}>Role</label>
                <select value={role} onChange={(e) => setRole(e.target.value)} className="admin-select">
                  <option value="operator">Location Operator (Runs customer spins at booth)</option>
                  <option value="admin">Administrator (Full system management)</option>
                </select>
              </div>

              <div style={{ display: 'flex', gap: '10px', marginTop: '12px' }}>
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
                  style={{ flex: 1, justifyContent: 'center' }}
                >
                  Create User
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
