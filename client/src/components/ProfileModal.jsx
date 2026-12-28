import { useState, useEffect } from 'react';
import { X } from 'lucide-react';

function getInitials(name) {
  const parts = (name || '').trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return '?';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export default function ProfileModal({ isOpen, user, onClose, onSave }) {
  const [fullName, setFullName] = useState('');
  const [profilePicture, setProfilePicture] = useState('');
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (isOpen && user) {
      setFullName(user.fullName || '');
      setProfilePicture(user.profilePicture || '');
      setFormError('');
    }
  }, [isOpen, user]);

  useEffect(() => {
    if (!isOpen) return undefined;
    function onKeyDown(e) {
      if (e.key === 'Escape') onClose();
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen || !user) return null;

  async function handleSubmit(e) {
    e.preventDefault();
    setFormError('');

    const trimmedName = fullName.trim();
    const trimmedPicture = profilePicture.trim();

    if (trimmedName.length < 2) {
      setFormError('Full name must be at least 2 characters.');
      return;
    }

    if (trimmedPicture) {
      try {
        const parsed = new URL(trimmedPicture);
        if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
          setFormError('Profile picture URL must start with http:// or https://.');
          return;
        }
      } catch {
        setFormError('Please enter a valid profile picture URL.');
        return;
      }
    }

    setSaving(true);
    try {
      await onSave({
        fullName: trimmedName,
        profilePicture: trimmedPicture,
      });
      onClose();
    } catch (error) {
      setFormError(error.message || 'Failed to update profile.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/30 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="profile-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-sm rounded-xl border border-gray-200 bg-white">
        <div className="flex items-center justify-between border-b border-gray-200 px-5 py-3.5">
          <h2 id="profile-modal-title" className="text-sm font-semibold text-gray-900">
            Edit profile
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close profile dialog"
            className="rounded-lg p-1.5 text-gray-500 hover:bg-gray-100 hover:text-gray-800"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 p-5">
          <div className="flex items-center gap-3">
            {profilePicture.trim() ? (
              <img
                src={profilePicture.trim()}
                alt={fullName || user.fullName}
                referrerPolicy="no-referrer"
                className="h-12 w-12 rounded-full object-cover border border-gray-200 shrink-0"
              />
            ) : (
              <div className="flex h-12 w-12 items-center justify-center rounded-full bg-emerald-100 text-sm font-semibold text-emerald-800 shrink-0">
                {getInitials(fullName || user.fullName)}
              </div>
            )}
            <div className="min-w-0">
              <p className="truncate text-sm font-medium text-gray-900">
                {fullName || user.fullName}
              </p>
              <p className="truncate text-xs text-gray-500">{user.email}</p>
            </div>
          </div>

          {formError && (
            <div
              role="alert"
              className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700"
            >
              {formError}
            </div>
          )}

          <div>
            <label
              htmlFor="profile-fullname"
              className="block text-sm font-medium text-gray-700 mb-1"
            >
              Full name
            </label>
            <input
              id="profile-fullname"
              type="text"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm text-gray-900 focus:border-emerald-600 focus:outline-none"
            />
          </div>

          <div>
            <label
              htmlFor="profile-picture"
              className="block text-sm font-medium text-gray-700 mb-1"
            >
              Profile picture URL
            </label>
            <input
              id="profile-picture"
              type="url"
              placeholder="https://example.com/photo.jpg"
              value={profilePicture}
              onChange={(e) => setProfilePicture(e.target.value)}
              className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm text-gray-900 placeholder:text-gray-400 focus:border-emerald-600 focus:outline-none"
            />
            <p className="mt-1 text-xs text-gray-400">
              Optional. Leave blank to show initials.
            </p>
          </div>

          <div className="flex items-center justify-end gap-2 pt-1">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-gray-300 bg-white px-3.5 py-2 text-xs font-medium text-gray-700 hover:bg-gray-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="rounded-lg bg-emerald-600 px-3.5 py-2 text-xs font-medium text-white hover:bg-emerald-700 disabled:opacity-60"
            >
              {saving ? 'Saving...' : 'Save'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
