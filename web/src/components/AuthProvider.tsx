"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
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
  updateProfile: (patch: Partial<UserProfile>) => void;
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

  useEffect(() => {
    const firebaseAuth = getFirebaseAuth();
    if (firebaseAuth) {
      const unsubscribe = onAuthStateChanged(firebaseAuth, (fbUser) => {
        if (!fbUser) {
          setUser(null);
          saveSession(null);
          setIsLoading(false);
          return;
        }
        const stored = loadUserProfile(fbUser.uid);
        const currentSession = loadSession();
        const role: UserRole = stored?.role ?? currentSession?.role ?? "patient";
        const profile: UserProfile = stored ?? {
          id: fbUser.uid,
          role,
          fullName: fbUser.displayName ?? "Jeevanta User",
          email: fbUser.email ?? "",
          phone: fbUser.phoneNumber ?? "",
          createdAt: new Date().toISOString(),
          notificationPrefs: {
            appointments: true,
            labReports: true,
            messages: true,
            emergencyAlerts: true,
          },
        };
        if (profile.role === "patient") {
          ensureSeededPatientData(profile.id, profile.fullName);
        }
        setUser(profile);
        setIsLoading(false);
      });
      return () => unsubscribe();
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
      try {
        const credential = await createUserWithEmailAndPassword(
          firebaseAuth,
          email,
          input.password
        );
        await firebaseUpdateProfile(credential.user, { displayName: fullName });
        const profile: UserProfile = {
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
        };
        const accounts = loadAccounts().filter((a) => a.profile.id !== profile.id);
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
        const code = (err as { code?: string })?.code ?? "";
        throw new Error(mapFirebaseError(code));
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
        const existing = loadUserProfile(credential.user.uid);
        if (existing && existing.role !== input.role) {
          await firebaseSignOut(firebaseAuth);
          throw new Error(
            `This account is registered for the ${existing.role} portal. Please switch portals to sign in.`
          );
        }
        const profile: UserProfile = existing ?? {
          id: credential.user.uid,
          role: input.role,
          fullName: credential.user.displayName ?? "Jeevanta User",
          email: credential.user.email ?? email,
          phone: credential.user.phoneNumber ?? "",
          createdAt: new Date().toISOString(),
          notificationPrefs: {
            appointments: true,
            labReports: true,
            messages: true,
            emergencyAlerts: true,
          },
        };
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
        if (err instanceof Error && err.message.includes("registered for the")) {
          throw err;
        }
        const code = (err as { code?: string })?.code ?? "";
        throw new Error(mapFirebaseError(code));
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

  const updateProfile = useCallback((patch: Partial<UserProfile>) => {
    setUser((prev) => {
      if (!prev) return prev;
      const updated = { ...prev, ...patch };
      updateStoredProfile(updated);
      return updated;
    });
  }, []);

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
