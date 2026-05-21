import React, { useState } from 'react';
import toast from 'react-hot-toast';
import api from '../services/api';
import './NoteForm.css';

const NOTE_TYPES = [
  { value: 'general', label: '📝 General' },
  { value: 'call', label: '📞 Call' },
  { value: 'email', label: '✉️ Email' },
  { value: 'meeting', label: '🤝 Meeting' },
  { value: 'follow_up', label: '🔔 Follow-up' },
];

export default function NoteForm({ leadId, onNoteAdded }) {
  const [content, setContent] = useState('');
  const [type, setType] = useState('general');
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!content.trim()) return;
    setSaving(true);
    try {
      const { data } = await api.post('/notes', { lead: leadId, content, type });
      onNoteAdded(data.note);
      setContent('');
      setType('general');
      toast.success('Note added');
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed to add note');
    } finally {
      setSaving(false);
    }
  };

  return (
    <form className="note-form" onSubmit={handleSubmit}>
      <div className="note-form__type-row">
        {NOTE_TYPES.map((t) => (
          <button
            key={t.value}
            type="button"
            className={`note-type-btn ${type === t.value ? 'note-type-btn--active' : ''}`}
            onClick={() => setType(t.value)}
          >
            {t.label}
          </button>
        ))}
      </div>
      <textarea
        className="form-textarea"
        value={content}
        onChange={(e) => setContent(e.target.value)}
        placeholder="Write a note, log a call, or schedule a follow-up…"
        rows={3}
        required
      />
      <div className="note-form__footer">
        <button type="submit" className="btn btn--primary btn--sm" disabled={saving || !content.trim()}>
          {saving ? 'Adding…' : 'Add Note'}
        </button>
      </div>
    </form>
  );
}
