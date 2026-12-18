import React, { useState, useEffect } from 'react';
import { api } from '../../services/api';
import { FileText, Download, RotateCcw, Filter, Gift, Clock } from 'lucide-react';

function getTodayStr() {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export default function SpinLogs() {
  const [logs, setLogs] = useState([]);
  const [campaigns, setCampaigns] = useState([]);
  const [locations, setLocations] = useState([]);
  const [loading, setLoading] = useState(true);

  // Filters (default to Today)
  const [campaignFilter, setCampaignFilter] = useState('');
  const [locationFilter, setLocationFilter] = useState('');
  const [dateFilter, setDateFilter] = useState(getTodayStr);

  const loadData = async () => {
    try {
      setLoading(true);
      const [logsData, camps, locs] = await Promise.all([
        api.getLogs({
          campaignId: campaignFilter || undefined,
          locationId: locationFilter || undefined,
          date: dateFilter || undefined,
          limit: 'all'
        }),
        api.getCampaigns(),
        api.getLocations()
      ]);
      setLogs(logsData);
      setCampaigns(camps);
      setLocations(locs);
    } catch (err) {
      console.error('Failed to load logs:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [campaignFilter, locationFilter, dateFilter]);

  const escapeCsv = (val) => `"${String(val ?? '').replace(/"/g, '""')}"`;

  const handleExportCSV = () => {
    if (!logs || logs.length === 0) {
      alert('No logs to export.');
      return;
    }

    const headers = ['Timestamp', 'Campaign', 'Location', 'Staff EPF', 'Operator', 'Gift Outcome', 'Is Prize', 'Slot #', 'Remaining After'];
    const rows = logs.map(l => [
      escapeCsv(new Date(l.timestamp).toLocaleString()),
      escapeCsv(l.campaignName || l.campaignId),
      escapeCsv(l.locationName || l.locationId),
      escapeCsv(l.epf || '-'),
      escapeCsv(l.operatorName || l.operatorId),
      escapeCsv(l.giftName),
      escapeCsv(l.isPrize ? 'YES' : 'NO'),
      escapeCsv(l.slotNumber),
      escapeCsv(l.remainingAfter ?? '-')
    ]);

    const csvString = '\uFEFF' + [headers.map(escapeCsv).join(','), ...rows.map(r => r.join(','))].join('\r\n');
    const blob = new Blob([csvString], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `continental_spin_audit_logs_${Date.now()}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  return (
    <div>
      <div className="admin-page-header">
        <div>
          <h1 className="admin-page-title">Spin Logs & Prize Audit Trail</h1>
          <p style={{ color: '#94A3B8', fontSize: '0.9rem' }}>
            Comprehensive log of every customer spin, location booth, operator, and prize deduction
          </p>
        </div>

        <div style={{ display: 'flex', gap: '10px' }}>
          <button onClick={loadData} className="admin-btn admin-btn-primary">
            <RotateCcw size={16} /> Refresh
          </button>
          <button onClick={handleExportCSV} className="admin-btn admin-btn-gold">
            <Download size={16} /> Export to CSV
          </button>
        </div>
      </div>

      {/* Filter Bar */}
      <div className="admin-card" style={{ padding: '16px 20px', marginBottom: '20px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '16px', flexWrap: 'wrap' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', color: '#CBD5E1', fontSize: '0.85rem' }}>
            <Filter size={16} color="#FFB800" />
            <span>Filter By:</span>
          </div>

          <div style={{ minWidth: '220px' }}>
            <select
              value={campaignFilter}
              onChange={(e) => setCampaignFilter(e.target.value)}
              className="admin-select"
              style={{ fontSize: '0.85rem', padding: '6px 12px' }}
            >
              <option value="">All Campaigns</option>
              {campaigns.map(c => (
                <option key={c.id} value={c.id}>{c.name}</option>
              ))}
            </select>
          </div>

          <div style={{ minWidth: '220px' }}>
            <select
              value={locationFilter}
              onChange={(e) => setLocationFilter(e.target.value)}
              className="admin-select"
              style={{ fontSize: '0.85rem', padding: '6px 12px' }}
            >
              <option value="">All Locations / Booths</option>
              <option value="intranet">Intranet Portal (Online Staff)</option>
              {locations.map(l => (
                <option key={l.id} value={l.id}>{l.name}{l.city ? ` (${l.city})` : ''}</option>
              ))}
            </select>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <input
              type="date"
              value={dateFilter}
              onChange={(e) => setDateFilter(e.target.value)}
              className="admin-input"
              style={{ fontSize: '0.85rem', padding: '6px 12px', width: 'auto' }}
              title="Filter logs by date"
            />
            <button
              type="button"
              onClick={() => {
                const now = new Date();
                const y = now.getFullYear();
                const m = String(now.getMonth() + 1).padStart(2, '0');
                const d = String(now.getDate()).padStart(2, '0');
                setDateFilter(`${y}-${m}-${d}`);
              }}
              className="admin-btn"
              style={{ fontSize: '0.8rem', padding: '6px 10px', background: 'rgba(0, 80, 158, 0.45)', border: '1px solid #00509E', color: '#FFFFFF' }}
            >
              Today
            </button>
            {dateFilter && (
              <button
                type="button"
                onClick={() => setDateFilter('')}
                className="admin-btn"
                style={{ fontSize: '0.8rem', padding: '6px 10px', background: 'rgba(255,255,255,0.08)', color: '#CBD5E1' }}
              >
                All Dates
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Logs Table */}
      <div className="admin-card">
        {loading ? (
          <div style={{ color: '#FFB800', padding: '30px', textAlign: 'center' }}>Loading Spin Logs...</div>
        ) : logs.length === 0 ? (
          <div style={{ padding: '40px', textAlign: 'center', color: '#94A3B8' }}>
            <p style={{ marginBottom: '12px' }}>No spin records found for selected filters.</p>
            {(campaignFilter || locationFilter || dateFilter) && (
              <button
                type="button"
                onClick={() => {
                  setCampaignFilter('');
                  setLocationFilter('');
                  setDateFilter('');
                }}
                className="admin-btn admin-btn-primary"
                style={{ fontSize: '0.85rem' }}
              >
                Clear All Filters
              </button>
            )}
          </div>
        ) : (
          <table className="admin-table">
            <thead>
              <tr>
                <th>Timestamp</th>
                <th>Location / Booth</th>
                <th>Staff EPF</th>
                <th>Operator</th>
                <th>Outcome / Gift</th>
                <th>Slot #</th>
                <th>Prize Status</th>
                <th>Remaining Inventory</th>
              </tr>
            </thead>
            <tbody>
              {logs.map(log => (
                <tr key={log.id}>
                  <td style={{ fontSize: '0.8rem', color: '#94A3B8' }}>
                    {new Date(log.timestamp).toLocaleString()}
                  </td>
                  <td>
                    <div style={{ fontWeight: '600', color: '#FFFFFF' }}>{log.locationName || log.locationId}</div>
                  </td>
                  <td>
                    <span style={{ color: log.epf ? '#00E5FF' : '#64748B', fontWeight: log.epf ? '700' : '400' }}>
                      {log.epf || '-'}
                    </span>
                  </td>
                  <td>
                    <span style={{ color: '#CBD5E1' }}>{log.operatorName || log.operatorId}</span>
                  </td>
                  <td>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                      {log.giftImage ? (
                        <img src={log.giftImage} alt="" style={{ width: '24px', height: '24px', objectFit: 'contain' }} />
                      ) : (
                        <Gift size={16} color={log.isPrize ? '#FFB800' : '#64748B'} />
                      )}
                      <span style={{ fontWeight: '600', color: log.isPrize ? '#FFB800' : '#E2E8F0' }}>
                        {log.giftName}
                      </span>
                    </div>
                  </td>
                  <td>
                    <span style={{ fontWeight: '700', color: '#FFB800' }}>#{log.slotNumber}</span>
                  </td>
                  <td>
                    <span style={{
                      padding: '2px 8px',
                      borderRadius: '4px',
                      fontSize: '0.75rem',
                      fontWeight: '700',
                      background: log.isPrize ? 'rgba(16, 185, 129, 0.2)' : 'rgba(148, 163, 184, 0.15)',
                      color: log.isPrize ? '#10B981' : '#94A3B8'
                    }}>
                      {log.isPrize ? 'WON' : 'TRY AGAIN'}
                    </span>
                  </td>
                  <td>
                    {log.isPrize ? (
                      <span style={{ fontWeight: '600', color: '#E2E8F0' }}>
                        {log.remainingAfter ?? '-'} units left
                      </span>
                    ) : (
                      <span style={{ color: '#64748B' }}>-</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
