import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { IonToast } from '@ionic/react';
import { ApiError } from '../services/apiClient';
import { areAuthScreensEnabled, isGuestAuthUser } from '../core';
import { isBackendEnabled } from '../services/apiClient';
import {
  createGuestSession,
  deleteAccountAuth,
  fetchAuthMe,
  logoutAuth,
  lookupPhone,
  requestWhatsAppOtp,
  verifyWhatsAppOtp,
  type AuthMode,
  type LookupPhoneResponse,
  type RequestOtpResponse,
} from '../services/authApi';
import {
  clearAuthSession,
  loadAuthSession,
  saveAuthSession,
  type AuthSession,
  type AuthUser,
} from '../services/authSession';
import { getOrCreateDeviceId } from '../services/deviceId';

type AuthContextValue = {
  user: AuthUser | null;
  token: string | null;
  loading: boolean;
  isAuthenticated: boolean;
  /** Device guest (no WhatsApp) — still has a token for Convert when auth screens are off. */
  isGuest: boolean;
  lookupPhone: (phone: string) => Promise<LookupPhoneResponse>;
  requestOtp: (options: {
    phone: string;
    mode: AuthMode;
    name?: string;
  }) => Promise<RequestOtpResponse>;
  verifyOtp: (options: { phone: string; code: string }) => Promise<AuthUser>;
  logout: () => Promise<void>;
  deleteAccount: () => Promise<void>;
  refreshMe: () => Promise<void>;
};

const AuthContext = createContext<AuthContextValue | null>(null);

function isInvalidSessionError(err: unknown): boolean {
  return err instanceof ApiError && (err.status === 401 || err.status === 403);
}

export const AuthProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [session, setSession] = useState<AuthSession | null>(null);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState<{ open: boolean; message: string }>({
    open: false,
    message: '',
  });

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      const stored = await loadAuthSession();
      if (cancelled) return;

      const bootstrapGuest = async () => {
        if (areAuthScreensEnabled() || !isBackendEnabled()) {
          if (!cancelled) setSession(null);
          return;
        }
        try {
          const deviceId = await getOrCreateDeviceId();
          const result = await createGuestSession(deviceId);
          const next: AuthSession = {
            token: result.token,
            expiresAt: result.expiresAt,
            user: result.user,
          };
          await saveAuthSession(next);
          if (!cancelled) setSession(next);
        } catch (err) {
          console.warn('[Auth] guest bootstrap failed', err);
          if (!cancelled) setSession(null);
        }
      };

      if (!stored) {
        await bootstrapGuest();
        if (!cancelled) setLoading(false);
        return;
      }

      // Keep the local session while we verify — never blank the UI on offline.
      setSession(stored);

      try {
        const me = await fetchAuthMe(stored.token);
        const next: AuthSession = { ...stored, user: me.user };
        await saveAuthSession(next);
        if (!cancelled) setSession(next);
      } catch (err) {
        if (isInvalidSessionError(err)) {
          await clearAuthSession();
          if (!cancelled) {
            setToast({
              open: true,
              message: areAuthScreensEnabled()
                ? 'Session expired — please sign in again'
                : 'Session expired — continuing as Guest',
            });
          }
          await bootstrapGuest();
        } else if (!cancelled) {
          // Offline / server error — stay signed in with cached user
          setToast({
            open: true,
            message:
              err instanceof ApiError && err.status === 0
                ? 'No network — using offline session'
                : 'Could not reach server — using offline session',
          });
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const lookupPhoneNumber = useCallback(async (phone: string) => {
    return lookupPhone(phone);
  }, []);

  const requestOtp = useCallback(
    async (options: { phone: string; mode: AuthMode; name?: string }) => {
      const deviceId = await getOrCreateDeviceId();
      return requestWhatsAppOtp({
        phone: options.phone,
        mode: options.mode,
        name: options.name,
        deviceId,
      });
    },
    []
  );

  const verifyOtp = useCallback(
    async (options: { phone: string; code: string }) => {
      const deviceId = await getOrCreateDeviceId();
      const result = await verifyWhatsAppOtp({
        phone: options.phone,
        code: options.code,
        deviceId,
      });
      const next: AuthSession = {
        token: result.token,
        expiresAt: result.expiresAt,
        user: result.user,
      };
      await saveAuthSession(next);
      setSession(next);
      return result.user;
    },
    []
  );

  const logout = useCallback(async () => {
    if (session?.token) {
      await logoutAuth(session.token);
    }
    await clearAuthSession();
    setSession(null);
    // Auth screens off → immediately mint a fresh guest so Home still works.
    if (!areAuthScreensEnabled() && isBackendEnabled()) {
      try {
        const deviceId = await getOrCreateDeviceId();
        const result = await createGuestSession(deviceId);
        const next: AuthSession = {
          token: result.token,
          expiresAt: result.expiresAt,
          user: result.user,
        };
        await saveAuthSession(next);
        setSession(next);
      } catch (err) {
        console.warn('[Auth] guest re-bootstrap after logout failed', err);
      }
    }
  }, [session?.token]);

  const deleteAccount = useCallback(async () => {
    if (!session?.token) {
      throw new ApiError('Sign in again to delete this account', 401);
    }
    await deleteAccountAuth(session.token);
    await clearAuthSession();
    setSession(null);
    if (!areAuthScreensEnabled() && isBackendEnabled()) {
      try {
        const deviceId = await getOrCreateDeviceId();
        const result = await createGuestSession(deviceId);
        const next: AuthSession = {
          token: result.token,
          expiresAt: result.expiresAt,
          user: result.user,
        };
        await saveAuthSession(next);
        setSession(next);
      } catch (err) {
        console.warn('[Auth] guest re-bootstrap after delete failed', err);
      }
    }
  }, [session?.token]);

  const refreshMe = useCallback(async () => {
    if (!session?.token) return;
    try {
      const me = await fetchAuthMe(session.token);
      const next: AuthSession = { ...session, user: me.user };
      await saveAuthSession(next);
      setSession(next);
    } catch (err) {
      if (isInvalidSessionError(err)) {
        await clearAuthSession();
        setSession(null);
        setToast({
          open: true,
          message: 'Session expired — please sign in again',
        });
        return;
      }
      setToast({
        open: true,
        message:
          err instanceof ApiError && err.status === 0
            ? 'No network — using offline session'
            : 'Could not reach server — using offline session',
      });
    }
  }, [session]);

  const value = useMemo<AuthContextValue>(
    () => ({
      user: session?.user ?? null,
      token: session?.token ?? null,
      loading,
      isAuthenticated: Boolean(session?.token && session?.user),
      isGuest: isGuestAuthUser(session?.user ?? null),
      lookupPhone: lookupPhoneNumber,
      requestOtp,
      verifyOtp,
      logout,
      deleteAccount,
      refreshMe,
    }),
    [session, loading, lookupPhoneNumber, requestOtp, verifyOtp, logout, deleteAccount, refreshMe]
  );

  return (
    <AuthContext.Provider value={value}>
      {children}
      <IonToast
        className="eh-toast"
        isOpen={toast.open}
        message={toast.message}
        duration={3200}
        position="bottom"
        onDidDismiss={() => setToast((t) => ({ ...t, open: false }))}
      />
    </AuthContext.Provider>
  );
};

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used within AuthProvider');
  }
  return ctx;
}
