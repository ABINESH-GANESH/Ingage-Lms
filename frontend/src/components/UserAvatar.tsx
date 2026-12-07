import React, { useState, useEffect } from 'react';
import { getAccessibleImageUrl } from '../api/authApi';

export interface UserAvatarProps {
  name?: string | null;
  email?: string | null;
  avatarUrl?: string | null;
  className?: string;
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl' | 'custom';
  alt?: string;
}

export function getUserInitials(name?: string | null, email?: string | null): string {
  if (name && name.trim()) {
    const parts = name.trim().split(/\s+/).filter(Boolean);
    if (parts.length >= 2) {
      return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
    }
    // Single-word name: take the first two letters if available (e.g., "Arun" -> "AR")
    if (parts[0].length >= 2) {
      return parts[0].slice(0, 2).toUpperCase();
    }
    return parts[0][0].toUpperCase();
  }
  if (email && email.trim()) {
    const username = email.split('@')[0].replace(/[^a-zA-Z0-9]/g, '');
    if (username.length >= 2) {
      return username.slice(0, 2).toUpperCase();
    }
    if (username.length === 1) {
      return username.toUpperCase();
    }
  }
  return 'U';
}

export function isPlaceholderAvatar(url?: string | null): boolean {
  if (!url || typeof url !== 'string' || !url.trim()) return true;
  const clean = url.trim().toLowerCase();
  if (clean.includes('profile-avatar.jpg')) return true;
  if (clean.includes('photo-1507003211169-0a1dd7228f2d')) return true;
  if (clean.includes('photo-1534528741775-53994a69daeb')) return true;
  if (clean.includes('api.dicebear.com')) return true;
  return false;
}

const SIZE_MAP = {
  xs: { container: 'w-6 h-6', text: 'text-[10px]' },
  sm: { container: 'w-8 h-8', text: 'text-xs' },
  md: { container: 'w-10 h-10', text: 'text-sm' },
  lg: { container: 'w-16 h-16', text: 'text-xl' },
  xl: { container: 'w-24 h-24', text: 'text-3xl' },
  custom: { container: '', text: '' },
};

export const UserAvatar: React.FC<UserAvatarProps> = ({
  name,
  email,
  avatarUrl,
  className = '',
  size = 'sm',
  alt = 'User Avatar',
}) => {
  const [hasError, setHasError] = useState(false);

  useEffect(() => {
    setHasError(false);
  }, [avatarUrl]);

  const initials = getUserInitials(name, email);
  const isPlaceholder = isPlaceholderAvatar(avatarUrl);
  const resolvedUrl = !isPlaceholder ? getAccessibleImageUrl(avatarUrl) : '';

  const { container: defaultSizeClass, text: defaultTextSize } = SIZE_MAP[size] || SIZE_MAP.sm;
  const containerClasses = className || defaultSizeClass;

  if (resolvedUrl && !hasError) {
    return (
      <img
        src={resolvedUrl}
        alt={alt || name || 'User Avatar'}
        referrerPolicy="no-referrer"
        onError={() => setHasError(true)}
        className={`${containerClasses} rounded-full object-cover shadow-2xs`}
      />
    );
  }

  return (
    <div
      className={`${containerClasses} rounded-full bg-gradient-to-br from-[#D9F99D] via-[#BEF264] to-[#86EFAC] border border-lime-300/80 flex items-center justify-center text-[#14532D] font-bold tracking-tight select-none shadow-2xs shrink-0`}
      title={name || email || 'User Avatar'}
      aria-label={name || email || 'User Avatar'}
    >
      <span className={size === 'custom' ? '' : defaultTextSize}>{initials}</span>
    </div>
  );
};

export default UserAvatar;
