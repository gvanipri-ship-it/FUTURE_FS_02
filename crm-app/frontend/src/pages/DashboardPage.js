import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../services/api';
import './DashboardPage.css';

const STATUS_CONFIG = {
  new: { label: 'New', color: '#3b82f6', bg: '#eff6ff' },
  contacted: { label: 'Contacted', color: '#f59e0b', bg: '#fffbeb' },
  qualified: { label: 'Qualified', color: '#8b5cf6', bg: '#f5f3ff' },
  converted: { label: 'Converted', color: '#10b981', bg: '#ecfdf5' },
  lost: { label: 'Lost', color: '#ef4444', bg: '#fef2f2' },
};

const SOURCE_LABELS = {
  website: 'Website',
  referral: 'Referral',
  social_media: 'Social Media',
  email_campaign: 'Email Campaign',
  cold_call: 'Cold Call',
  other: 'Other',
};

export default function DashboardPage() {
  const [stats, setStats] = useState(null);
  const [recentLeads, setRecentLeads] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [statsRes, leadsRes] = await Promise.all([
          api.get('/leads/stats'),
          api.get('/leads?limit=5&sortBy=createdAt&sortOrder=desc'),
        ]);
        setStats(statsRes.data.stats);
        setRecentLeads(leadsRes.data.leads);
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, []);

  if (loading) return <div className="page-loading">Loading dashboard…</div>;

  return (
    <div className="dashboard">
      <div className="page-header">
        <h2 className="page-title">Dashboard</h2>
        <Link to="/leads/new" className="btn btn--primary">
          + Add Lead
        </Link>
      </div>

      {/* Summary cards */}
      <div className="stats-grid">
        <div className="stat-card">
          <div className="stat-card__value">{stats?.total ?? 0}</div>
          <div className="stat-card__label">Total Leads</div>
        </div>
        <div className="stat-card stat-card--blue">
          <div className="stat-card__value">{stats?.byStatus?.new ?? 0}</div>
          <div className="stat-card__label">New</div>
        </div>
        <div className="stat-card stat-card--green">
          <div className="stat-card__value">{stats?.byStatus?.converted ?? 0}</div>
          <div className="stat-card__label">Converted</div>
        </div>
        <div className="stat-card stat-card--purple">
          <div className="stat-card__value">{stats?.newThisWeek ?? 0}</div>
          <div className="stat-card__label">This Week</div>
        </div>
      </div>

      <div className="dashboard-grid">
        {/* Status breakdown */}
        <div className="card">
          <h3 className="card__title">Leads by Status</h3>
          <div className="status-list">
            {Object.entries(STATUS_CONFIG).map(([key, cfg]) => (
              <div key={key} className="status-row">
                <div className="status-row__info">
                  <span
                    className="status-badge"
                    style={{ color: cfg.color, background: cfg.bg }}
                  >
                    {cfg.label}
                  </span>
                </div>
                <div className="status-row__bar-wrap">
                  <div
                    className="status-row__bar"
                    style={{
                      width: stats?.total
                        ? `${((stats.byStatus?.[key] ?? 0) / stats.total) * 100}%`
                        : '0%',
                      background: cfg.color,
                    }}
                  />
                </div>
                <span className="status-row__count">
                  {stats?.byStatus?.[key] ?? 0}
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* Source breakdown */}
        <div className="card">
          <h3 className="card__title">Leads by Source</h3>
          <div className="source-list">
            {Object.entries(SOURCE_LABELS).map(([key, label]) => (
              <div key={key} className="source-row">
                <span className="source-row__label">{label}</span>
                <span className="source-row__count">
                  {stats?.bySource?.[key] ?? 0}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Recent leads */}
      <div className="card">
        <div className="card__header">
          <h3 className="card__title">Recent Leads</h3>
          <Link to="/leads" className="card__link">View all →</Link>
        </div>
        {recentLeads.length === 0 ? (
          <p className="empty-text">No leads yet. <Link to="/leads">Add your first lead.</Link></p>
        ) : (
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Email</th>
                  <th>Source</th>
                  <th>Status</th>
                  <th>Date</th>
                </tr>
              </thead>
              <tbody>
                {recentLeads.map((lead) => {
                  const cfg = STATUS_CONFIG[lead.status];
                  return (
                    <tr key={lead._id}>
                      <td>
                        <Link to={`/leads/${lead._id}`} className="table-link">
                          {lead.name}
                        </Link>
                      </td>
                      <td className="text-muted">{lead.email}</td>
                      <td>{SOURCE_LABELS[lead.source] || lead.source}</td>
                      <td>
                        <span
                          className="status-badge"
                          style={{ color: cfg?.color, background: cfg?.bg }}
                        >
                          {cfg?.label || lead.status}
                        </span>
                      </td>
                      <td className="text-muted">
                        {new Date(lead.createdAt).toLocaleDateString()}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
