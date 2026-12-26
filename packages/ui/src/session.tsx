'use client';

import type { User } from '@choviet/contracts';
import { type ReactNode, createContext, useContext, useEffect, useState } from 'react';
import { ApiError, api } from './api';

interface SessionState {
  status: 'loading' | 'ready' | 'error';
  user: User | null;
  setUser: (user: User | null) => void;
}

const SessionContext = createContext<SessionState | null>(null);

export function SessionProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [status, setStatus] = useState<SessionState['status']>('loading');

  useEffect(() => {
    api<User>('/v1/auth/me')
      .then((me) => {
        setUser(me);
        setStatus('ready');
      })
      .catch((error: unknown) => {
        const signedOut = error instanceof ApiError && error.code === 'UNAUTHENTICATED';
        setStatus(signedOut ? 'ready' : 'error');
      });
  }, []);

  return <SessionContext value={{ status, user, setUser }}>{children}</SessionContext>;
}

export function useSession(): SessionState {
  const session = useContext(SessionContext);
  if (!session) throw new Error('useSession must be used inside SessionProvider');
  return session;
}
