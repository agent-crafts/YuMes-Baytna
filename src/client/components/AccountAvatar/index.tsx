import './account-avatar.css';
import { useEffect, useState } from 'react';
import { UserRound } from 'lucide-react';
import { formatUserDisplayName } from '../../utils/format-user-display-name';

export type AccountProfile = {
  name: string;
  displayName?: string | null;
  phone?: string | null;
  email: string;
  image?: string | null;
};

export function Avatar({ user }: { user: AccountProfile }) {
  const [failed, setFailed] = useState(false);

  useEffect(() => setFailed(false), [user.image]);

  const displayName = formatUserDisplayName(user);
  const initials = (displayName.trim() || user.email)
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => Array.from(part)[0])
    .join('')
    .toUpperCase();

  return (
    <span className="account-avatar" aria-hidden="true">
      {user.image && !failed ? (
        <img src={user.image} alt="" referrerPolicy="no-referrer" onError={() => setFailed(true)} />
      ) : initials || <UserRound size={20} />}
    </span>
  );
}


