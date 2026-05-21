import React, { useState } from 'react';
import toast from 'react-hot-toast';
import api from '../services/api';
import './LeadModal.css';

const INITIAL_FORM = {
  name: '',
  email: '',
  phone: '',
  company: '',
  source: 'website',
  status: 'new',
  priority: 'medium',
  message: '',
  followUpDate: '',
  tags: '',
};

export default function LeadModal({ lead, onClose, onSaved }) {
  const isEdit = Boolean(lead);
  const [form, setForm] = useState(
    isEdit
      ? {
          ...lead,
          followUpDate: lead.followUpDate
            ? new Date(lead.followUpDate).toISOString().split('T')[0]
            : '',
          tags: (lead.tags || []).join(', '),
        }
      : INITIAL_FORM
  );
  const [saving, setSaving] = useState(false);

  const handleChange = (e) =>
    setForm((f) => ({ ...f, [e.target.name]: e.target.value }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = {
        ...form,
        tags: form.tags
          ? form.tags.split(',').map((t) => t.trim()).filter(Boolean)
          : [],
      };
      if (!payload.followUpDate) delete payload.followUpDate;

      let data;
      if (isEdit) {
        ({ data } = await api.patch(`/leads/${lead._id}`, payload));
        toast.success('Lead updated');
      } else {
        ({ data } = await api.post('/leads', payload));
        toast.success('Lead created');
      }
      onSaved(data.lead);
    } catch (err) {
      const msg =
        err.response?.data?.errors?.[0]?.msg ||
        err.response?.data?.error ||
        'Failed to save lead';
      toast.error(msg);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="modal-overlay" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className="modal" role="dialog" aria-modal="true" aria-label={isEdit ? 'Edit Lead' : 'Add Lead'}>
        <div className="modal__header">
          <h3 className="modal__title">{isEdit ? 'Edit Lead' : 'Add New Lead'}</h3>
          <button className="modal__close" onClick={onClose} aria-label="Close">✕</button>
        </div>

        <form className="modal__body" onSubmit={handleSubmit}>
          <div className="modal-grid">
            <div className="form-group">
              <label className="form-label">Name *</label>
              <input
                name="name"
                className="form-input"
                value={form.name}
                onChange={handleChange}
                required
                placeholder="John Smith"
              />
            </div>
            <div className="form-group">
              <label className="form-label">Email *</label>
              <input
                name="email"
                type="email"
                className="form-input"
                value={form.email}
                onChange={handleChange}
                required
                placeholder="john@example.com"
              />
            </div>
            <div className="form-group">
              <label className="form-label">Phone</label>
              <input
                name="phone"
                className="form-input"
                value={form.phone}
                onChange={handleChange}
                placeholder="+1 555 000 0000"
              />
            </div>
            <div className="form-group">
              <label className="form-label">Company</label>
              <input
                name="company"
                className="form-input"
                value={form.company}
                onChange={handleChange}
                placeholder="Acme Corp"
              />
            </div>
            <div className="form-group">
              <label className="form-label">Source</label>
              <select name="source" className="form-select" value={form.source} onChange={handleChange}>
                <option value="website">Website</option>
                <option value="referral">Referral</option>
                <option value="social_media">Social Media</option>
                <option value="email_campaign">Email Campaign</option>
                <option value="cold_call">Cold Call</option>
                <option value="other">Other</option>
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">Status</label>
              <select name="status" className="form-select" value={form.status} onChange={handleChange}>
                <option value="new">New</option>
                <option value="contacted">Contacted</option>
                <option value="qualified">Qualified</option>
                <option value="converted">Converted</option>
                <option value="lost">Lost</option>
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">Priority</label>
              <select name="priority" className="form-select" value={form.priority} onChange={handleChange}>
                <option value="low">Low</option>
                <option value="medium">Medium</option>
                <option value="high">High</option>
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">Follow-up Date</label>
              <input
                name="followUpDate"
                type="date"
                className="form-input"
                value={form.followUpDate}
                onChange={handleChange}
              />
            </div>
            <div className="form-group form-group--full">
              <label className="form-label">Tags (comma-separated)</label>
              <input
                name="tags"
                className="form-input"
                value={form.tags}
                onChange={handleChange}
                placeholder="enterprise, hot-lead, q3"
              />
            </div>
            <div className="form-group form-group--full">
              <label className="form-label">Message / Notes</label>
              <textarea
                name="message"
                className="form-textarea"
                value={form.message}
                onChange={handleChange}
                placeholder="Initial message from contact form…"
                rows={3}
              />
            </div>
          </div>

          <div className="modal__footer">
            <button type="button" className="btn btn--ghost" onClick={onClose}>
              Cancel
            </button>
            <button type="submit" className="btn btn--primary" disabled={saving}>
              {saving ? 'Saving…' : isEdit ? 'Save Changes' : 'Create Lead'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
