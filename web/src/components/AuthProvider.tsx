"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import {
  browserLocalPersistence,
  browserSessionPersistence,
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  sendPasswordResetEmail,
  setPersistence,
  signInWithEmailAndPassword,
  signOut as firebaseSignOut,
  updateProfile as firebaseUpdateProfile,
} from "firebase/auth";
import { getFirebaseAuth, isFirebaseConfigured } from "@/lib/firebase";
import {
  fetchCurrentBackendUser,
  syncFirebaseUser,
  mapBackendUserToProfile,
  updateBackendProfile,
} from "@/lib/healthcare-auth";
import {
  ensureSeededPatientData,
  generateSalt,
  hashPassword,
  loadAccounts,
  loadSession,
  loadUserProfile,
  saveAccounts,
  saveSession,
  updateStoredProfile,
} from "@/lib/store";
import type { UserProfile, UserRole } from "@/types/healthcare";

export interface SignUpInput {
  fullName: string;
  email: string;
  phone: string;
  password: string;
  role: UserRole;
  organizationName?: string;
}

export interface SignInInput {
  email: string;
  password: string;
  role: UserRole;
  rememberMe: boolean;
}

interface AuthContextValue {
  user: UserProfile | null;
  isLoading: boolean;
  authMode: "firebase" | "local-preview";
  signUp: (input: SignUpInput) => Promise<UserProfile>;
  signIn: (input: SignInInput) => Promise<UserProfile>;
  signOut: () => Promise<void>;
  sendPasswordReset: (email: string) => Promise<string>;
  updateProfile: (patch: Partial<UserProfile>) => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}

function mapFirebaseError(code: string): string {
  switch (code) {
    case "auth/email-already-in-use":
      return "An account with this email address already exists.";
    case "auth/invalid-email":
      return "Please enter a valid email address.";
    case "auth/weak-password":
      return "Password is too weak. Use at least 8 characters with uppercase, lowercase, and a number.";
    case "auth/invalid-credential":
    case "auth/wrong-password":
    case "auth/user-not-found":
      return "Incorrect email or password. Please verify your details and try again.";
    case "auth/too-many-requests":
      return "Too many attempts. Please wait a few minutes before trying again.";
    default:
      return "Authentication failed. Please try again.";
  }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<UserProfile | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const authMode: "firebase" | "local-preview" = isFirebaseConfigured
    ? "firebase"
    : "local-preview";

  const authActionInProgress = useRef(false);

  useEffect(() => {
    const firebaseAuth = getFirebaseAuth();

    if (firebaseAuth) {
      let active = true;

      const unsubscribe = onAuthStateChanged(firebaseAuth, async (fbUser) => {
        if (authActionInProgress.current) return;

        if (!fbUser) {
          setUser(null);
          saveSession(null);
          setIsLoading(false);
          return;
        }

        try {
          const stored = loadUserProfile(fbUser.uid);
          const currentSession = loadSession();

          const backendUser = await fetchCurrentBackendUser(fbUser);

          if (!active) return;

          if (backendUser.account_status !== "active") {
            throw new Error(
              "Your account is not active. Please contact Jeevanta support."
            );
          }

          const profile = mapBackendUserToProfile(
            backendUser,
            fbUser,
            stored
          );

          saveSession({
            userId: profile.id,
            role: profile.role,
            rememberMe: currentSession?.rememberMe ?? true,
            provider: "firebase",
          });

          if (profile.role === "patient") {
            ensureSeededPatientData(profile.id, profile.fullName);
          }

          setUser(profile);
        } catch (error) {
          if (!active) return;

          console.error("Backend session verification failed:", error);
          saveSession(null);
          setUser(null);
        } finally {
          if (active) setIsLoading(false);
        }
      });

      return () => {
        active = false;
        unsubscribe();
      };
    }

    let active = true;
    queueMicrotask(() => {
      if (!active) return;
      const session = loadSession();
      if (session) {
        const profile = loadUserProfile(session.userId);
        if (profile) {
          if (profile.role === "patient") {
            ensureSeededPatientData(profile.id, profile.fullName);
          }
          setUser(profile);
        } else {
          saveSession(null);
        }
      }
      setIsLoading(false);
    });

    return () => {
      active = false;
    };
  }, []);

  const signUp = useCallback(async (input: SignUpInput): Promise<UserProfile> => {
    const email = normalizeEmail(input.email);
    const fullName = input.fullName.trim();
    const phone = input.phone.trim();

    const firebaseAuth = getFirebaseAuth();
    if (firebaseAuth) {
      let accountCreated = false;
      authActionInProgress.current = true;
      setIsLoading(true);

      try {
        const credential = await createUserWithEmailAndPassword(
          firebaseAuth,
          email,
          input.password
        );
        accountCreated = true;

        await firebaseUpdateProfile(credential.user, {
          displayName: fullName,
        });

        const backendUser = await syncFirebaseUser(credential.user, {
          requestedRole: input.role,
          fullName,
          phone,
          organizationName: input.organizationName?.trim(),
        });

        if (backendUser.account_status !== "active") {
          throw new Error(
            "Your account is not active. Please contact Jeevanta support."
          );
        }

        if (backendUser.role !== input.role) {
          throw new Error(
            `This account belongs to the ${backendUser.role} portal.`
          );
        }

        const profile = mapBackendUserToProfile(
          backendUser,
          credential.user,
          {
            id: credential.user.uid,
            role: input.role,
            fullName,
            email,
            phone,
            organizationName: input.organizationName?.trim() || undefined,
            createdAt: new Date().toISOString(),
            notificationPrefs: {
              appointments: true,
              labReports: true,
              messages: true,
              emergencyAlerts: true,
            },
          }
        );

        const accounts = loadAccounts().filter(
          (account) => account.profile.id !== profile.id
        );

        saveAccounts([
          ...accounts,
          { profile, passwordSalt: "", passwordHash: "" },
        ]);

        saveSession({
          userId: profile.id,
          role: profile.role,
          rememberMe: true,
          provider: "firebase",
        });

        if (profile.role === "patient") {
          ensureSeededPatientData(profile.id, profile.fullName);
        }

        setUser(profile);
        return profile;
      } catch (err) {
        if (accountCreated && firebaseAuth.currentUser) {
          try {
            await firebaseSignOut(firebaseAuth);
          } catch (cleanupError) {
            console.error("Firebase cleanup failed:", cleanupError);
          }
        }

        saveSession(null);
        setUser(null);

        const code = (err as { code?: string })?.code;
        throw new Error(
          code
            ? mapFirebaseError(code)
            : err instanceof Error
              ? err.message
              : "Account registration failed."
        );
      } finally {
        authActionInProgress.current = false;
        setIsLoading(false);
      }
    }

    const accounts = loadAccounts();
    const duplicate = accounts.find(
      (acc) => normalizeEmail(acc.profile.email) === email
    );
    if (duplicate) {
      throw new Error(
        `An account with this email already exists under the ${duplicate.profile.role} portal.`
      );
    }

    const salt = generateSalt();
    const passwordHash = await hashPassword(input.password, salt);
    const profile: UserProfile = {
      id: `usr-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`,
      role: input.role,
      fullName,
      email,
      phone,
      organizationName: input.organizationName?.trim() || undefined,
      bloodGroup: input.role === "patient" ? "O+" : undefined,
      emergencyContactName: "",
      emergencyContactPhone: "",
      address: "",
      createdAt: new Date().toISOString(),
      notificationPrefs: {
        appointments: true,
        labReports: true,
        messages: true,
        emergencyAlerts: true,
      },
    };
    saveAccounts([
      ...accounts,
      { profile, passwordSalt: salt, passwordHash },
    ]);
    saveSession({
      userId: profile.id,
      role: profile.role,
      rememberMe: true,
      provider: "local-preview",
    });
    if (profile.role === "patient") {
      ensureSeededPatientData(profile.id, profile.fullName);
    }
    setUser(profile);
    return profile;
  }, []);

  const signIn = useCallback(async (input: SignInInput): Promise<UserProfile> => {
    const email = normalizeEmail(input.email);
    const firebaseAuth = getFirebaseAuth();

    if (firebaseAuth) {
      let signInCompleted = false;
      authActionInProgress.current = true;
      setIsLoading(true);

      try {
        await setPersistence(
          firebaseAuth,
          input.rememberMe ? browserLocalPersistence : browserSessionPersistence
        );

        const credential = await signInWithEmailAndPassword(
          firebaseAuth,
          email,
          input.password
        );
        signInCompleted = true;

        const existing = loadUserProfile(credential.user.uid);

        const backendUser = await syncFirebaseUser(credential.user, {
          requestedRole: input.role,
          fullName:
            existing?.fullName ??
            credential.user.displayName ??
            "Jeevanta User",
          phone: existing?.phone ?? credential.user.phoneNumber ?? "",
          organizationName: existing?.organizationName,
        });

        if (backendUser.account_status !== "active") {
          throw new Error(
            "Your account is not active. Please contact Jeevanta support."
          );
        }

        if (backendUser.role !== input.role) {
          throw new Error(
            `This account is registered for the ${backendUser.role} portal. Please switch portals to sign in.`
          );
        }

        const profile = mapBackendUserToProfile(
          backendUser,
          credential.user,
          existing
        );

        const accounts = loadAccounts().filter(
          (account) => account.profile.id !== profile.id
        );

        saveAccounts([
          ...accounts,
          { profile, passwordSalt: "", passwordHash: "" },
        ]);

        saveSession({
          userId: profile.id,
          role: profile.role,
          rememberMe: input.rememberMe,
          provider: "firebase",
        });

        if (profile.role === "patient") {
          ensureSeededPatientData(profile.id, profile.fullName);
        }

        setUser(profile);
        return profile;
      } catch (err) {
        if (signInCompleted && firebaseAuth.currentUser) {
          try {
            await firebaseSignOut(firebaseAuth);
          } catch (cleanupError) {
            console.error("Firebase cleanup failed:", cleanupError);
          }
        }

        saveSession(null);
        setUser(null);

        const code = (err as { code?: string })?.code;
        throw new Error(
          code
            ? mapFirebaseError(code)
            : err instanceof Error
              ? err.message
              : "Sign in failed."
        );
      } finally {
        authActionInProgress.current = false;
        setIsLoading(false);
      }
    }

    const account = loadAccounts().find(
      (acc) => normalizeEmail(acc.profile.email) === email
    );
    if (!account) {
      throw new Error(
        "No account found for this email in local preview storage. Please register first."
      );
    }
    if (account.profile.role !== input.role) {
      throw new Error(
        `This email is registered as a ${account.profile.role} account. Please open the ${account.profile.role} login portal.`
      );
    }
    const candidateHash = await hashPassword(input.password, account.passwordSalt);
    if (candidateHash !== account.passwordHash) {
      throw new Error("Incorrect password. Please check your credentials and try again.");
    }

    saveSession({
      userId: account.profile.id,
      role: account.profile.role,
      rememberMe: input.rememberMe,
      provider: "local-preview",
    });
    if (account.profile.role === "patient") {
      ensureSeededPatientData(account.profile.id, account.profile.fullName);
    }
    setUser(account.profile);
    return account.profile;
  }, []);

  const signOut = useCallback(async () => {
    const firebaseAuth = getFirebaseAuth();
    if (firebaseAuth) {
      await firebaseSignOut(firebaseAuth);
    }
    saveSession(null);
    setUser(null);
  }, []);

  const sendPasswordReset = useCallback(async (emailInput: string): Promise<string> => {
    const email = normalizeEmail(emailInput);
    const firebaseAuth = getFirebaseAuth();
    if (firebaseAuth) {
      try {
        await sendPasswordResetEmail(firebaseAuth, email);
        return "Password reset instructions have been sent via Firebase Authentication.";
      } catch (err) {
        const code = (err as { code?: string })?.code ?? "";
        throw new Error(mapFirebaseError(code));
      }
    }
    return "Local preview mode is active — external reset emails are not sent until Firebase Authentication credentials are configured.";
  }, []);

const updateProfile = useCallback(
  async (patch: Partial<UserProfile>): Promise<void> => {
    const firebaseAuth = getFirebaseAuth();
    const currentUser = user;

    if (!currentUser) {
      throw new Error("Please sign in to update your profile.");
    }

    if (firebaseAuth?.currentUser) {
      await updateBackendProfile(firebaseAuth.currentUser, patch);
    }

    const updated = { ...currentUser, ...patch };

    updateStoredProfile(updated);
    setUser(updated);
  },
  [user],
);

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      isLoading,
      authMode,
      signUp,
      signIn,
      signOut,
      sendPasswordReset,
      updateProfile,
    }),
    [user, isLoading, authMode, signUp, signIn, signOut, sendPasswordReset, updateProfile]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error("useAuth must be used inside AuthProvider.");
  }
  return ctx;
}
