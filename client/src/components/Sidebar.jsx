import { Search, LogOut, X } from 'lucide-react';
import UserList from './UserList.jsx';

function getInitials(name) {
  const parts = (name || '').trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return '?';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export default function Sidebar({
  currentUser,
  users,
  selectedUserId,
  searchQuery,
  onSearchChange,
  loadingUsers,
  usersError,
  onSelectUser,
  onRetryUsers,
  onEditProfile,
  onLogout,
  loggingOut,
}) {
  const currentName = currentUser?.fullName || 'Account';
  const currentAvatar = currentUser?.profilePicture || '';

  return (
    <aside
      aria-label="Users sidebar"
      className="flex h-full w-full flex-col border-r border-gray-200 bg-white md:w-80 lg:w-96 shrink-0"
    >
      {/* Current user profile trigger & logout button */}
      <div className="flex h-16 shrink-0 items-center justify-between gap-2 border-b border-gray-200 px-3">
        <button
          type="button"
          onClick={onEditProfile}
          aria-label="Edit profile"
          className="flex min-w-0 flex-1 items-center gap-3 rounded-lg p-1.5 text-left hover:bg-gray-50 transition-colors"
        >
          {currentAvatar ? (
            <img
              src={currentAvatar}
              alt={currentName}
              referrerPolicy="no-referrer"
              className="h-9 w-9 rounded-full object-cover border border-gray-200 shrink-0"
            />
          ) : (
            <div className="flex h-9 w-9 items-center justify-center rounded-full bg-emerald-100 text-xs font-semibold text-emerald-800 shrink-0">
              {getInitials(currentName)}
            </div>
          )}
          <div className="min-w-0">
            <p className="truncate text-sm font-semibold text-gray-900">
              {currentName}
            </p>
            <p className="truncate text-xs text-gray-500">
              {currentUser?.email || ''}
            </p>
          </div>
        </button>

        <button
          type="button"
          onClick={onLogout}
          disabled={loggingOut}
          aria-label="Log out"
          className="inline-flex items-center gap-1.5 rounded-lg border border-gray-200 bg-white px-2.5 py-1.5 text-xs font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-60 transition-colors shrink-0"
        >
          <LogOut className="h-3.5 w-3.5" />
          <span>{loggingOut ? 'Logging out...' : 'Logout'}</span>
        </button>
      </div>

      {/* Search bar */}
      <div className="border-b border-gray-200 p-3">
        <div className="relative">
          <Search
            aria-hidden="true"
            className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400"
          />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Search users..."
            aria-label="Search users"
            className="w-full rounded-lg border border-gray-200 bg-gray-50 py-2 pl-9 pr-8 text-sm text-gray-900 placeholder:text-gray-400 focus:border-emerald-600 focus:bg-white focus:outline-none"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => onSearchChange('')}
              aria-label="Clear search"
              className="absolute right-2 top-1/2 -translate-y-1/2 rounded p-1 text-gray-400 hover:text-gray-700"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* Registered users list */}
      <div className="chat-scroll flex-1 overflow-y-auto">
        <UserList
          users={users}
          currentUserId={currentUser?._id}
          selectedUserId={selectedUserId}
          searchQuery={searchQuery}
          loading={loadingUsers}
          error={usersError}
          onSelectUser={onSelectUser}
          onRetry={onRetryUsers}
        />
      </div>
    </aside>
  );
}
