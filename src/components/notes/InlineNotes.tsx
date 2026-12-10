/**
 * src/components/notes/InlineNotes.tsx
 * ────────────────────────────────────
 * Inline notes panel for module pages. Allows students to create,
 * edit, and delete markdown notes associated with a module.
 * Optionally bookmarks a specific VIZ_FRAME step.
 * Uses Tauri IPC commands for CRUD persistence in SQLite.
 */

import { useState, useEffect, useCallback } from 'react';
import {
  StickyNote,
  Plus,
  Trash2,
  Edit3,
  Save,
  X,
  Bookmark,
  Search,
} from 'lucide-react';
import { invoke } from '@tauri-apps/api/core';
import { useAuthStore } from '../../stores/authStore';

interface Note {
  id: string;
  user_id: string;
  module_id: string;
  bookmark_frame: number | null;
  note_markdown: string;
}

interface InlineNotesProps {
  moduleId: string;
  currentFrame?: number;
}

export default function InlineNotes({
  moduleId,
  currentFrame,
}: InlineNotesProps) {
  const user = useAuthStore((s) => s.user);
  const [notes, setNotes] = useState<Note[]>([]);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editText, setEditText] = useState('');
  const [newNote, setNewNote] = useState('');
  const [showNew, setShowNew] = useState(false);
  const [bookmarkFrame, setBookmarkFrame] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  /** Load notes for this module */
  const loadNotes = useCallback(async () => {
    if (!user) return;
    setIsLoading(true);
    try {
      const result = await invoke<Note[]>('get_notes', {
        userId: user.id,
        moduleId,
      });
      setNotes(result);
    } catch {
      // Silently handle — module may not have notes yet
    } finally {
      setIsLoading(false);
    }
  }, [user, moduleId]);

  useEffect(() => {
    loadNotes();
  }, [loadNotes]);

  /** Save a new note */
  const handleSave = useCallback(async () => {
    if (!user || !newNote.trim()) return;
    try {
      const note = await invoke<Note>('save_note', {
        userId: user.id,
        moduleId,
        noteMarkdown: newNote,
        bookmarkFrame: bookmarkFrame ? currentFrame ?? null : null,
      });
      setNotes((prev) => [note, ...prev]);
      setNewNote('');
      setShowNew(false);
      setBookmarkFrame(false);
    } catch (err) {
      console.error('Failed to save note:', err);
    }
  }, [user, moduleId, newNote, bookmarkFrame, currentFrame]);

  /** Update an existing note */
  const handleUpdate = useCallback(
    async (id: string) => {
      try {
        const updated = await invoke<Note>('update_note', {
          id,
          noteMarkdown: editText,
          bookmarkFrame: null as number | null,
        });
        setNotes((prev) => prev.map((n) => (n.id === id ? updated : n)));
        setEditingId(null);
        setEditText('');
      } catch (err) {
        console.error('Failed to update note:', err);
      }
    },
    [editText],
  );

  /** Delete a note */
  const handleDelete = useCallback(async (id: string) => {
    try {
      await invoke('delete_note', { id });
      setNotes((prev) => prev.filter((n) => n.id !== id));
    } catch (err) {
      console.error('Failed to delete note:', err);
    }
  }, []);

  /** Search notes */
  const handleSearch = useCallback(async () => {
    if (!user || !searchQuery.trim()) {
      loadNotes();
      return;
    }
    try {
      const result = await invoke<Note[]>('search_notes', {
        userId: user.id,
        query: searchQuery,
      });
      setNotes(result.filter((n) => n.module_id === moduleId));
    } catch {
      // Fall back to full list
    }
  }, [user, searchQuery, moduleId, loadNotes]);

  return (
    <div
      style={{
        background: 'var(--bg-secondary)',
        borderRadius: 'var(--radius-md)',
        border: '1px solid var(--border-primary)',
        overflow: 'hidden',
      }}
    >
      {/* Header */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          padding: '12px 16px',
          borderBottom: '1px solid var(--border-primary)',
        }}
      >
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
          }}
        >
          <StickyNote size={18} color="var(--accent-warning)" />
          <span
            style={{
              fontWeight: 600,
              color: 'var(--text-primary)',
              fontSize: '0.9rem',
            }}
          >
            Notes ({notes.length})
          </span>
        </div>
        <button
          onClick={() => setShowNew(!showNew)}
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '4px',
            padding: '4px 10px',
            borderRadius: 'var(--radius-sm)',
            background: 'var(--accent-primary)',
            color: '#fff',
            border: 'none',
            fontSize: '0.78rem',
            fontWeight: 600,
            cursor: 'pointer',
          }}
        >
          <Plus size={14} /> Add
        </button>
      </div>

      {/* Search bar */}
      <div style={{ padding: '8px 16px' }}>
        <div
          style={{
            display: 'flex',
            gap: '6px',
            alignItems: 'center',
          }}
        >
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && handleSearch()}
            placeholder="Search notes..."
            style={{
              flex: 1,
              padding: '6px 10px',
              borderRadius: 'var(--radius-sm)',
              background: 'var(--bg-primary)',
              color: 'var(--text-primary)',
              border: '1px solid var(--border-primary)',
              fontSize: '0.8rem',
              outline: 'none',
            }}
          />
          <button
            onClick={handleSearch}
            style={{
              padding: '6px',
              background: 'none',
              border: 'none',
              color: 'var(--text-secondary)',
              cursor: 'pointer',
            }}
          >
            <Search size={14} />
          </button>
        </div>
      </div>

      {/* New note form */}
      {showNew && (
        <div
          style={{
            padding: '12px 16px',
            borderBottom: '1px solid var(--border-primary)',
            background: 'var(--bg-primary)',
          }}
        >
          <textarea
            value={newNote}
            onChange={(e) => setNewNote(e.target.value)}
            placeholder="Write your note..."
            rows={3}
            style={{
              width: '100%',
              padding: '8px 10px',
              borderRadius: 'var(--radius-sm)',
              background: 'var(--bg-secondary)',
              color: 'var(--text-primary)',
              border: '1px solid var(--border-primary)',
              fontSize: '0.85rem',
              resize: 'vertical',
              outline: 'none',
              fontFamily: 'inherit',
              boxSizing: 'border-box',
            }}
          />
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              marginTop: '8px',
            }}
          >
            <label
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '6px',
                fontSize: '0.78rem',
                color: 'var(--text-secondary)',
                cursor: 'pointer',
              }}
            >
              <input
                type="checkbox"
                checked={bookmarkFrame}
                onChange={(e) => setBookmarkFrame(e.target.checked)}
                style={{ accentColor: 'var(--accent-primary)' }}
              />
              <Bookmark size={12} /> Bookmark frame{' '}
              {currentFrame !== undefined ? `#${currentFrame}` : ''}
            </label>
            <div style={{ display: 'flex', gap: '6px' }}>
              <button
                onClick={() => setShowNew(false)}
                style={{
                  padding: '4px 10px',
                  borderRadius: 'var(--radius-sm)',
                  background: 'var(--bg-tertiary)',
                  color: 'var(--text-secondary)',
                  border: 'none',
                  fontSize: '0.78rem',
                  cursor: 'pointer',
                }}
              >
                Cancel
              </button>
              <button
                onClick={handleSave}
                disabled={!newNote.trim()}
                style={{
                  padding: '4px 10px',
                  borderRadius: 'var(--radius-sm)',
                  background: 'var(--accent-primary)',
                  color: '#fff',
                  border: 'none',
                  fontSize: '0.78rem',
                  fontWeight: 600,
                  cursor: 'pointer',
                }}
              >
                Save
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Notes list */}
      <div
        style={{
          maxHeight: '320px',
          overflowY: 'auto',
          padding: '8px 16px',
        }}
      >
        {isLoading && (
          <p
            style={{
              color: 'var(--text-tertiary)',
              fontSize: '0.82rem',
              textAlign: 'center',
              padding: '12px',
            }}
          >
            Loading...
          </p>
        )}
        {!isLoading && notes.length === 0 && (
          <p
            style={{
              color: 'var(--text-tertiary)',
              fontSize: '0.82rem',
              textAlign: 'center',
              padding: '12px',
            }}
          >
            No notes yet. Click "Add" to create one.
          </p>
        )}
        {notes.map((note) => (
          <div
            key={note.id}
            style={{
              padding: '10px 12px',
              borderRadius: 'var(--radius-sm)',
              border: '1px solid var(--border-primary)',
              marginBottom: '6px',
              background: 'var(--bg-primary)',
            }}
          >
            {editingId === note.id ? (
              <>
                <textarea
                  value={editText}
                  onChange={(e) => setEditText(e.target.value)}
                  rows={3}
                  style={{
                    width: '100%',
                    padding: '6px 8px',
                    borderRadius: 'var(--radius-sm)',
                    background: 'var(--bg-secondary)',
                    color: 'var(--text-primary)',
                    border: '1px solid var(--border-primary)',
                    fontSize: '0.82rem',
                    resize: 'vertical',
                    outline: 'none',
                    fontFamily: 'inherit',
                    boxSizing: 'border-box',
                  }}
                />
                <div
                  style={{
                    display: 'flex',
                    gap: '6px',
                    marginTop: '6px',
                    justifyContent: 'flex-end',
                  }}
                >
                  <button
                    onClick={() => setEditingId(null)}
                    style={{
                      padding: '3px 8px',
                      background: 'none',
                      border: 'none',
                      color: 'var(--text-secondary)',
                      cursor: 'pointer',
                    }}
                  >
                    <X size={14} />
                  </button>
                  <button
                    onClick={() => handleUpdate(note.id)}
                    style={{
                      padding: '3px 8px',
                      background: 'var(--accent-primary)',
                      border: 'none',
                      borderRadius: 'var(--radius-sm)',
                      color: '#fff',
                      cursor: 'pointer',
                    }}
                  >
                    <Save size={14} />
                  </button>
                </div>
              </>
            ) : (
              <>
                <p
                  style={{
                    color: 'var(--text-primary)',
                    fontSize: '0.82rem',
                    lineHeight: 1.5,
                    margin: 0,
                    whiteSpace: 'pre-wrap',
                  }}
                >
                  {note.note_markdown}
                </p>
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    marginTop: '6px',
                  }}
                >
                  {note.bookmark_frame !== null && (
                    <span
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: '4px',
                        fontSize: '0.72rem',
                        color: 'var(--text-secondary)',
                      }}
                    >
                      <Bookmark size={10} /> Frame #{note.bookmark_frame}
                    </span>
                  )}
                  <div
                    style={{
                      display: 'flex',
                      gap: '4px',
                      marginLeft: 'auto',
                    }}
                  >
                    <button
                      onClick={() => {
                        setEditingId(note.id);
                        setEditText(note.note_markdown);
                      }}
                      style={{
                        padding: '2px 6px',
                        background: 'none',
                        border: 'none',
                        color: 'var(--text-tertiary)',
                        cursor: 'pointer',
                      }}
                      title="Edit"
                    >
                      <Edit3 size={12} />
                    </button>
                    <button
                      onClick={() => handleDelete(note.id)}
                      style={{
                        padding: '2px 6px',
                        background: 'none',
                        border: 'none',
                        color: 'var(--text-secondary)',
                        cursor: 'pointer',
                      }}
                      title="Delete"
                    >
                      <Trash2 size={12} />
                    </button>
                  </div>
                </div>
              </>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
