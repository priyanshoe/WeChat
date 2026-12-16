import { Users, RefreshCw } from 'lucide-react';

function getInitials(name) {
  const parts = (name || '').trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return '?';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export default function UserList({
  users,
  selectedUserId,
  searchQuery,
  loading,
  error,
  onSelectUser,
  onRetry,
}) {
  if (loading) {
    return (
      <div className="space-y-2 p-3" aria-label="Loading users">
        {[1, 2, 3, 4].map((row) => (
          <div
            key={row}
            className="flex items-center gap-3 rounded-lg p-2.5 animate-pulse"
          >
            <div className="h-10 w-10 rounded-full bg-gray-200 shrink-0" />
            <div className="flex-1 space-y-1.5">
              <div className="h-3.5 w-1/2 rounded bg-gray-200" />
              <div className="h-3 w-3/4 rounded bg-gray-100" />
            </div>
          </div>
        ))}
      </div>
    );
  }

  if (error) {
    return (
      <div className="p-6 text-center">
        <p className="text-sm text-red-600">{error}</p>
        <button
          type="button"
          onClick={onRetry}
          className="mt-3 inline-flex items-center gap-1.5 rounded-lg border border-gray-300 bg-white px-3 py-1.5 text-xs font-medium text-gray-700 hover:bg-gray-50"
        >
          <RefreshCw className="h-3.5 w-3.5" />
          <span>Retry</span>
        </button>
      </div>
    );
  }

  if (users.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center px-6 py-12 text-center">
        <div className="flex h-10 w-10 items-center justify-center rounded-full bg-gray-100 text-gray-400">
          <Users className="h-5 w-5" />
        </div>
        <p className="mt-3 text-sm font-medium text-gray-800">
          {searchQuery ? 'No matching users' : 'No registered users'}
        </p>
        <p className="mt-1 text-xs text-gray-500">
          {searchQuery
            ? `No user matched "${searchQuery}".`
            : 'Other registered users will appear here once they sign up.'}
        </p>
      </div>
    );
  }

  return (
    <nav aria-label="Registered users" className="divide-y divide-gray-100">
      {users.map((contact) => {
        const contactId = contact._id || contact.id;
        const displayName = contact.fullName || contact.name || 'Unnamed User';
        const secondaryText = contact.email || contact.username || '';
        const avatarUrl =
          contact.profilePicture || contact.avatar || contact.profile?.avatar || '';
        const isOnline = Boolean(contact.profile?.isOnline ?? contact.isOnline);
        const isSelected = selectedUserId === contactId;

        return (
          <button
            key={contactId}
            type="button"
            onClick={() => onSelectUser(contact)}
            aria-current={isSelected ? 'true' : undefined}
            className={`flex w-full items-center gap-3 px-4 py-3 text-left transition-colors ${
              isSelected ? 'bg-emerald-50' : 'bg-white hover:bg-gray-50'
            }`}
          >
            <div className="relative shrink-0">
              {avatarUrl ? (
                <img
                  src={avatarUrl}
                  alt={displayName}
                  className="h-10 w-10 rounded-full object-cover border border-gray-200"
                />
              ) : (
                <div className="flex h-10 w-10 items-center justify-center rounded-full bg-gray-100 text-xs font-semibold text-gray-700 border border-gray-200">
                  {getInitials(displayName)}
                </div>
              )}
              <span
                title={isOnline ? 'Online' : 'Offline'}
                aria-label={isOnline ? 'Online' : 'Offline'}
                className={`absolute bottom-0 right-0 h-2.5 w-2.5 rounded-full ring-2 ${
                  isSelected ? 'ring-emerald-50' : 'ring-white'
                } ${isOnline ? 'bg-emerald-500' : 'bg-gray-300'}`}
              />
            </div>

            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-medium text-gray-900">
                {displayName}
              </p>
              {secondaryText && (
                <p className="truncate text-xs text-gray-500">{secondaryText}</p>
              )}
            </div>
          </button>
        );
      })}
    </nav>
  );
}
