import React, { useEffect, useState, useCallback } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import LeadModal from '../components/LeadModal';
import './LeadsPage.css';

const STATUS_CONFIG = {
  new: { label: 'New', color: '#3b82f6', bg: '#eff6ff' },
  contacted: { label: 'Contacted', color: '#f59e0b', bg: '#fffbeb' },
  qualified: { label: 'Qualified', color: '#8b5cf6', bg: '#f5f3ff' },
  converted: { label: 'Converted', color: '#10b981', bg: '#ecfdf5' },
  lost: { label: 'Lost', color: '#ef4444', bg: '#fef2f2' },
};

const PRIORITY_CONFIG = {
  low: { label: 'Low', color: '#6b7280' },
  medium: { label: 'Medium', color: '#f59e0b' },
  high: { label: 'High', color: '#ef4444' },
};

const SOURCE_LABELS = {
  website: 'Website',
  referral: 'Referral',
  social_media: 'Social Media',
  email_campaign: 'Email Campaign',
  cold_call: 'Cold Call',
  other: 'Other',
};

export default function LeadsPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [leads, setLeads] = useState([]);
  const [pagination, setPagination] = useState({ total: 0, page: 1, pages: 1 });
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [filters, setFilters] = useState({
    status: '',
    source: '',
    priority: '',
    search: '',
  });
  const [page, setPage] = useState(1);

  const fetchLeads = useCallback(async () => {
    setLoading(true);
    try {
      const params = { page, limit: 15, ...filters };
      // Remove empty params
      Object.keys(params).forEach((k) => !params[k] && delete params[k]);
      const { data } = await api.get('/leads', { params });
      setLeads(data.leads);
      setPagination(data.pagination);
    } catch (err) {
      toast.error('Failed to load leads');
    } finally {
      setLoading(false);
    }
  }, [page, filters]);

  useEffect(() => {
    fetchLeads();
  }, [fetchLeads]);

  const handleFilterChange = (e) => {
    setFilters((f) => ({ ...f, [e.target.name]: e.target.value }));
    setPage(1);
  };

  const handleDelete = async (id, name) => {
    if (!window.confirm(`Delete lead "${name}"? This cannot be undone.`)) return;
    try {
      await api.delete(`/leads/${id}`);
      toast.success('Lead deleted');
      fetchLeads();
    } catch (err) {
      toast.error(err.response?.data?.error || 'Delete failed');
    }
  };

  const handleStatusChange = async (id, status) => {
    try {
      await api.patch(`/leads/${id}`, { status });
      setLeads((prev) =>
        prev.map((l) => (l._id === id ? { ...l, status } : l))
      );
      toast.success('Status updated');
    } catch (err) {
      toast.error('Failed to update status');
    }
  };

  return (
    <div className="leads-page">
      <div className="page-header">
        <h2 className="page-title">Leads</h2>
        <button className="btn btn--primary" onClick={() => setShowModal(true)}>
          + Add Lead
        </button>
      </div>

      {/* Filters */}
      <div className="filters-bar">
        <input
          type="search"
          name="search"
          className="form-input filters-bar__search"
          placeholder="Search name, email, company…"
          value={filters.search}
          onChange={handleFilterChange}
        />
        <select
          name="status"
          className="form-select"
          value={filters.status}
          onChange={handleFilterChange}
        >
          <option value="">All Statuses</option>
          {Object.entries(STATUS_CONFIG).map(([k, v]) => (
            <option key={k} value={k}>{v.label}</option>
          ))}
        </select>
        <select
          name="source"
          className="form-select"
          value={filters.source}
          onChange={handleFilterChange}
        >
          <option value="">All Sources</option>
          {Object.entries(SOURCE_LABELS).map(([k, v]) => (
            <option key={k} value={k}>{v}</option>
          ))}
        </select>
        <select
          name="priority"
          className="form-select"
          value={filters.priority}
          onChange={handleFilterChange}
        >
          <option value="">All Priorities</option>
          {Object.entries(PRIORITY_CONFIG).map(([k, v]) => (
            <option key={k} value={k}>{v.label}</option>
          ))}
        </select>
      </div>

      {/* Table */}
      <div className="card">
        {loading ? (
          <div className="page-loading">Loading leads…</div>
        ) : leads.length === 0 ? (
          <div className="empty-state">
            <p>No leads found.</p>
            <button className="btn btn--primary" onClick={() => setShowModal(true)}>
              Add your first lead
            </button>
          </div>
        ) : (
          <>
            <div className="table-wrap">
              <table className="table">
                <thead>
                  <tr>
                    <th>Name</th>
                    <th>Email</th>
                    <th>Company</th>
                    <th>Source</th>
                    <th>Priority</th>
                    <th>Status</th>
                    <th>Follow-up</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {leads.map((lead) => {
                    const statusCfg = STATUS_CONFIG[lead.status];
                    const priorityCfg = PRIORITY_CONFIG[lead.priority];
                    return (
                      <tr key={lead._id}>
                        <td>
                          <Link to={`/leads/${lead._id}`} className="table-link">
                            {lead.name}
                          </Link>
                        </td>
                        <td className="text-muted">{lead.email}</td>
                        <td className="text-muted">{lead.company || '—'}</td>
                        <td>{SOURCE_LABELS[lead.source] || lead.source}</td>
                        <td>
                          <span
                            className="priority-dot"
                            style={{ color: priorityCfg?.color }}
                          >
                            ● {priorityCfg?.label}
                          </span>
                        </td>
                        <td>
                          <select
                            className="status-select"
                            value={lead.status}
                            onChange={(e) =>
                              handleStatusChange(lead._id, e.target.value)
                            }
                            style={{
                              color: statusCfg?.color,
                              background: statusCfg?.bg,
                            }}
                          >
                            {Object.entries(STATUS_CONFIG).map(([k, v]) => (
                              <option key={k} value={k}>{v.label}</option>
                            ))}
                          </select>
                        </td>
                        <td className="text-muted">
                          {lead.followUpDate
                            ? new Date(lead.followUpDate).toLocaleDateString()
                            : '—'}
                        </td>
                        <td>
                          <div className="action-btns">
                            <button
                              className="btn btn--ghost btn--sm"
                              onClick={() => navigate(`/leads/${lead._id}`)}
                            >
                              View
                            </button>
                            {user?.role === 'admin' && (
                              <button
                                className="btn btn--danger btn--sm"
                                onClick={() => handleDelete(lead._id, lead.name)}
                              >
                                Del
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Pagination */}
            {pagination.pages > 1 && (
              <div className="pagination">
                <button
                  className="btn btn--ghost btn--sm"
                  disabled={page === 1}
                  onClick={() => setPage((p) => p - 1)}
                >
                  ← Prev
                </button>
                <span className="pagination__info">
                  Page {page} of {pagination.pages} ({pagination.total} leads)
                </span>
                <button
                  className="btn btn--ghost btn--sm"
                  disabled={page === pagination.pages}
                  onClick={() => setPage((p) => p + 1)}
                >
                  Next →
                </button>
              </div>
            )}
          </>
        )}
      </div>

      {showModal && (
        <LeadModal
          onClose={() => setShowModal(false)}
          onSaved={() => {
            setShowModal(false);
            fetchLeads();
          }}
        />
      )}
    </div>
  );
}
