import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import type { Session, User } from '@supabase/supabase-js';
import { isSupabaseConfigured, supabase } from '@src/services/supabase';

export type AuthResult = { ok: true } | { ok: false; message: string };

interface AuthContextValue {
  /** False until the stored session has been read, so gating cannot flicker. */
  isReady: boolean;
  session: Session | null;
  user: User | null;
  isSignedIn: boolean;
  /** Whether auth is available at all in this build. */
  isConfigured: boolean;
  signIn: (email: string, password: string) => Promise<AuthResult>;
  signUp: (email: string, password: string) => Promise<AuthResult>;
  signOut: () => Promise<void>;
  resetPassword: (email: string) => Promise<AuthResult>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

/**
 * Turn a Supabase auth error into something worth showing a user.
 *
 * The raw messages are developer-facing ("Invalid login credentials", "AuthApi
 * Error"), and a couple of them are actively misleading: a wrong password and
 * an unknown email produce the same string on purpose, so the copy must not
 * imply the account exists.
 */
function friendlyAuthError(message: string): string {
  const m = message.toLowerCase();
  if (m.includes('invalid login credentials')) {
    return 'That email and password do not match.';
  }
  if (m.includes('email not confirmed')) {
    return 'Check your inbox and confirm your email first.';
  }
  if (m.includes('user already registered') || m.includes('already been registered')) {
    return 'There is already an account with that email. Try signing in.';
  }
  if (m.includes('password') && m.includes('at least')) {
    return message;
  }
  if (m.includes('rate limit') || m.includes('too many')) {
    return 'Too many attempts. Wait a moment and try again.';
  }
  if (m.includes('network') || m.includes('fetch')) {
    return 'No connection. Check your network and try again.';
  }
  return message;
}

const UNCONFIGURED: AuthResult = {
  ok: false,
  message: 'Accounts are not available in this build.',
};

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [isReady, setIsReady] = useState(!isSupabaseConfigured);

  useEffect(() => {
    if (!supabase) return;

    let cancelled = false;

    // Read the persisted session first so a returning user is not briefly shown
    // as signed out, then subscribe for changes.
    supabase.auth
      .getSession()
      .then(({ data }) => {
        if (!cancelled) setSession(data.session);
      })
      .catch(() => {
        /* treated as signed out */
      })
      .finally(() => {
        if (!cancelled) setIsReady(true);
      });

    const { data: sub } = supabase.auth.onAuthStateChange((_event, next) => {
      setSession(next);
    });

    return () => {
      cancelled = true;
      sub.subscription.unsubscribe();
    };
  }, []);

  const signIn = useCallback(async (email: string, password: string): Promise<AuthResult> => {
    if (!supabase) return UNCONFIGURED;
    const { error } = await supabase.auth.signInWithPassword({
      email: email.trim(),
      password,
    });
    return error ? { ok: false, message: friendlyAuthError(error.message) } : { ok: true };
  }, []);

  const signUp = useCallback(async (email: string, password: string): Promise<AuthResult> => {
    if (!supabase) return UNCONFIGURED;
    const { error } = await supabase.auth.signUp({ email: email.trim(), password });
    return error ? { ok: false, message: friendlyAuthError(error.message) } : { ok: true };
  }, []);

  const signOut = useCallback(async (): Promise<void> => {
    if (!supabase) return;
    try {
      await supabase.auth.signOut();
    } catch {
      // The local session is cleared by the client regardless; a failed network
      // round-trip must not leave the user stuck signed in.
    }
  }, []);

  const resetPassword = useCallback(async (email: string): Promise<AuthResult> => {
    if (!supabase) return UNCONFIGURED;
    const { error } = await supabase.auth.resetPasswordForEmail(email.trim());
    return error ? { ok: false, message: friendlyAuthError(error.message) } : { ok: true };
  }, []);

  const value = useMemo(
    (): AuthContextValue => ({
      isReady,
      session,
      user: session?.user ?? null,
      isSignedIn: session !== null,
      isConfigured: isSupabaseConfigured,
      signIn,
      signUp,
      signOut,
      resetPassword,
    }),
    [isReady, session, signIn, signUp, signOut, resetPassword]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
