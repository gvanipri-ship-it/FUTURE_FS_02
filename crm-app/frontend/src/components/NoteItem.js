import React, { useState } from 'react';
import toast from 'react-hot-toast';
import api from '../services/api';
import './NoteItem.css';

const TYPE_ICONS = {
  general: '📝',
  call: '📞',
  email: '✉️',
  meeting: '🤝',
  follow_up: '🔔',
};

export default function NoteItem({ note, currentUser, onDeleted, onUpdated }) {
  const [editing, setEditing] = useState(false);
  const [content, setContent] = useState(note.content);
  const [saving, setSaving] = useState(false);

  const canEdit =
    currentUser?.role === 'admin' ||
    note.createdBy?._id === currentUser?._id ||
    note.createdBy === currentUser?._id;

  const handleSave = async () => {
    if (!content.trim()) return;
    setSaving(true);
    try {
      const { data } = await api.patch(`/notes/${note._id}`, { content });
      onUpdated(data.note);
      setEditing(false);
      toast.success('Note updated');
    } catch {
      toast.error('Failed to update note');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!window.confirm('Delete this note?')) return;
    try {
      await api.delete(`/notes/${note._id}`);
      onDeleted(note._id);
      toast.success('Note deleted');
    } catch {
      toast.error('Failed to delete note');
    }
  };

  return (
    <div className="note-item">
      <div className="note-item__header">
        <div className="note-item__meta">
          <span className="note-item__icon">{TYPE_ICONS[note.type] || '📝'}</span>
          <span className="note-item__author">{note.createdBy?.name || 'Unknown'}</span>
          <span className="note-item__date">
            {new Date(note.createdAt).toLocaleString()}
          </span>
        </div>
        {canEdit && (
          <div className="note-item__actions">
            <button
              className="note-action-btn"
              onClick={() => {
                setEditing(!editing);
                setContent(note.content);
              }}
              title="Edit"
            >
              ✏️
            </button>
            <button
              className="note-action-btn note-action-btn--danger"
              onClick={handleDelete}
              title="Delete"
            >
              🗑️
            </button>
          </div>
        )}
      </div>

      {editing ? (
        <div className="note-item__edit">
          <textarea
            className="form-textarea"
            value={content}
            onChange={(e) => setContent(e.target.value)}
            rows={3}
          />
          <div className="note-item__edit-actions">
            <button
              className="btn btn--ghost btn--sm"
              onClick={() => setEditing(false)}
            >
              Cancel
            </button>
            <button
              className="btn btn--primary btn--sm"
              onClick={handleSave}
              disabled={saving}
            >
              {saving ? 'Saving…' : 'Save'}
            </button>
          </div>
        </div>
      ) : (
        <p className="note-item__content">{note.content}</p>
      )}
    </div>
  );
}
