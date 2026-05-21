import React, { useEffect, useState, useCallback } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import LeadModal from '../components/LeadModal';
import NoteForm from '../components/NoteForm';
import NoteItem from '../components/NoteItem';
import './LeadDetailPage.css';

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

export default function LeadDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const [lead, setLead] = useState(null);
  const [notes, setNotes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showEdit, setShowEdit] = useState(false);

  const fetchLead = useCallback(async () => {
    try {
      const { data } = await api.get(`/leads/${id}`);
      setLead(data.lead);
      setNotes(data.lead.notes || []);
    } catch (err) {
      toast.error('Lead not found');
      navigate('/leads');
    } finally {
      setLoading(false);
    }
  }, [id, navigate]);

  useEffect(() => {
    fetchLead();
  }, [fetchLead]);

  const handleStatusChange = async (status) => {
    try {
      const { data } = await api.patch(`/leads/${id}`, { status });
      setLead(data.lead);
      toast.success('Status updated');
    } catch {
      toast.error('Failed to update status');
    }
  };

  const handleNoteAdded = (note) => {
    setNotes((prev) => [note, ...prev]);
  };

  const handleNoteDeleted = (noteId) => {
    setNotes((prev) => prev.filter((n) => n._id !== noteId));
  };

  const handleNoteUpdated = (updated) => {
    setNotes((prev) => prev.map((n) => (n._id === updated._id ? updated : n)));
  };

  if (loading) return <div className="page-loading">Loading lead…</div>;
  if (!lead) return null;

  const statusCfg = STATUS_CONFIG[lead.status];

  return (
    <div className="lead-detail">
      {/* Breadcrumb */}
      <div className="breadcrumb">
        <Link to="/leads" className="breadcrumb__link">Leads</Link>
        <span className="breadcrumb__sep">›</span>
        <span>{lead.name}</span>
      </div>

      <div className="lead-detail__header">
        <div>
          <h2 className="page-title">{lead.name}</h2>
          <p className="lead-detail__email">{lead.email}</p>
        </div>
        <div className="lead-detail__actions">
          <button className="btn btn--ghost" onClick={() => setShowEdit(true)}>
            ✏️ Edit
          </button>
        </div>
      </div>

      <div className="lead-detail__grid">
        {/* Info card */}
        <div className="card">
          <h3 className="card__title">Lead Information</h3>
          <div className="info-grid">
            <InfoRow label="Status">
              <select
                className="status-select"
                value={lead.status}
                onChange={(e) => handleStatusChange(e.target.value)}
                style={{ color: statusCfg?.color, background: statusCfg?.bg }}
              >
                {Object.entries(STATUS_CONFIG).map(([k, v]) => (
                  <option key={k} value={k}>{v.label}</option>
                ))}
              </select>
            </InfoRow>
            <InfoRow label="Source">{SOURCE_LABELS[lead.source] || lead.source}</InfoRow>
            <InfoRow label="Priority">
              <span className={`priority-tag priority-tag--${lead.priority}`}>
                {lead.priority}
              </span>
            </InfoRow>
            {lead.company && <InfoRow label="Company">{lead.company}</InfoRow>}
            {lead.phone && <InfoRow label="Phone">{lead.phone}</InfoRow>}
            {lead.followUpDate && (
              <InfoRow label="Follow-up">
                {new Date(lead.followUpDate).toLocaleDateString()}
              </InfoRow>
            )}
            {lead.assignedTo && (
              <InfoRow label="Assigned To">{lead.assignedTo.name}</InfoRow>
            )}
            <InfoRow label="Created">
              {new Date(lead.createdAt).toLocaleString()}
            </InfoRow>
            {lead.tags?.length > 0 && (
              <InfoRow label="Tags">
                <div className="tags">
                  {lead.tags.map((t) => (
                    <span key={t} className="tag">{t}</span>
                  ))}
                </div>
              </InfoRow>
            )}
          </div>

          {lead.message && (
            <div className="lead-message">
              <p className="lead-message__label">Initial Message</p>
              <p className="lead-message__text">{lead.message}</p>
            </div>
          )}
        </div>

        {/* Notes */}
        <div className="notes-section">
          <div className="card">
            <h3 className="card__title">Add Note / Follow-up</h3>
            <NoteForm leadId={id} onNoteAdded={handleNoteAdded} />
          </div>

          <div className="card">
            <h3 className="card__title">
              Notes ({notes.length})
            </h3>
            {notes.length === 0 ? (
              <p className="empty-text">No notes yet. Add one above.</p>
            ) : (
              <div className="notes-list">
                {notes.map((note) => (
                  <NoteItem
                    key={note._id}
                    note={note}
                    currentUser={user}
                    onDeleted={handleNoteDeleted}
                    onUpdated={handleNoteUpdated}
                  />
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {showEdit && (
        <LeadModal
          lead={lead}
          onClose={() => setShowEdit(false)}
          onSaved={(updated) => {
            setLead(updated);
            setShowEdit(false);
          }}
        />
      )}
    </div>
  );
}

function InfoRow({ label, children }) {
  return (
    <div className="info-row">
      <span className="info-row__label">{label}</span>
      <span className="info-row__value">{children}</span>
    </div>
  );
}
