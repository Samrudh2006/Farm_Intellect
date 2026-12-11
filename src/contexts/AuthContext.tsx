import { createContext, useContext, useEffect, useState, ReactNode } from "react";
import { hasSupabaseEnv, supabase } from "@/integrations/supabase/client";
import type { User as SupabaseUser, Session as SupabaseSession } from "@supabase/supabase-js";
import { removeSecureItem } from "@/lib/secure-storage";

interface UserProfile {
  id: string;
  first_name?: string;
  last_name?: string;
  email?: string;
  phone_number?: string;
  state?: string;
  district?: string;
  village?: string;
  profile_picture_url?: string;
  bio?: string;
  language_preference?: string;
  role: 'farmer' | 'merchant' | 'expert' | 'admin';
}

interface AuthContextType {
  user: SupabaseUser | null;
  session: SupabaseSession | null;
  profile: UserProfile | null;
  loading: boolean;
  /** True while the profile row is being fetched for a signed-in user. The route
   *  guard must wait on this rather than treat "no profile yet" as an error. */
  profileLoading: boolean;
  signUpWithAadhaar: (aadhaar: string, passkey: string, metadata: { first_name: string; role: 'farmer' | 'merchant' | 'expert' | 'admin'; phone_number?: string; state?: string; district?: string; village?: string }) => Promise<{ error: Error | null }>;
  signUpWithEmail: (email: string, password: string, metadata: { first_name: string; role: 'farmer' | 'merchant' | 'expert' | 'admin'; phone_number?: string; state?: string; district?: string; village?: string }) => Promise<{ error: Error | null; needsEmailConfirmation?: boolean }>;
  signInWithEmail: (email: string, password: string) => Promise<{ error: Error | null }>;
  signInWithAadhaar: (aadhaar: string, passkey: string) => Promise<{ error: Error | null }>;
  signInWithPhoneOTP: (phone: string, role: string, name?: string) => Promise<{ otp: string; error: Error | null }>;
  verifyPhoneOTP: (phone: string, otp: string) => Promise<{ error: Error | null }>;
  signOut: () => Promise<void>;
  refreshProfile: () => Promise<void>;
}

// Store pending OTPs in memory (simulation)
const pendingOTPs = new Map<string, { otp: string; password: string; expiresAt: number }>();
const BACKEND_NOT_CONFIGURED_ERROR =
  "Backend not configured. Set VITE_SUPABASE_URL and VITE_SUPABASE_PUBLISHABLE_KEY (or VITE_SUPABASE_ANON_KEY) in .env.";

const AuthContext = createContext<AuthContextType | undefined>(undefined);

const aadhaarToEmail = (aadhaar: string) => `aadhaar_${aadhaar.replace(/\s/g, "")}@farmapp.local.io`;
const phoneToEmail = (phone: string) => `phone_${phone.replace(/\D/g, "")}@farmapp.local.io`;

export const AuthProvider = ({ children }: { children: ReactNode }) => {
  const [user, setUser] = useState<SupabaseUser | null>(null);
  const [session, setSession] = useState<SupabaseSession | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [profileLoading, setProfileLoading] = useState(false);

  const fetchProfile = async (userId: string) => {
    setProfileLoading(true);
    try {
      console.debug("[v0] Fetching profile");
      if (!hasSupabaseEnv) {
        return null;
      }

      // Parallel fetch: get profile and role simultaneously. Bounded, because a
      // stalled auth refresh makes these queries hang rather than fail, and a
      // hang used to leave the route guard on its spinner for good.
      const fetchOnce = () => Promise.all([
        supabase.from("profiles").select("*").eq("user_id", userId).single(),
        supabase.from("user_roles").select("role").eq("user_id", userId).single(),
      ]);
      const withTimeout = (p: Promise<unknown>, ms: number) =>
        Promise.race([p, new Promise((_, reject) => setTimeout(() => reject(new Error(`profile fetch timed out after ${ms}ms`)), ms))]);

      let profileResult, roleResult;
      try {
        [profileResult, roleResult] = await withTimeout(fetchOnce(), 8000) as Awaited<ReturnType<typeof fetchOnce>>;
      } catch (firstError) {
        console.warn("[v0] Profile fetch did not settle, retrying once:", firstError);
        [profileResult, roleResult] = await withTimeout(fetchOnce(), 8000) as Awaited<ReturnType<typeof fetchOnce>>;
      }

      const { data: profileData, error: profileError } = profileResult;
      const { data: roleData, error: roleError } = roleResult;

      if (profileError) {
        console.error("[v0] Error fetching profile:", profileError);
        setProfile(null);
        return null;
      }

      // Handle missing role data - log error instead of silently defaulting
      if (roleError) {
        console.warn("[v0] Warning: Role lookup failed, defaulting to farmer");
      }

      if (profileData) {
        console.debug("[v0] Profile loaded successfully");
        
        // Parse location: format is "city, state"
        const locationParts = profileData.location?.split(",").map(s => s.trim()) || [];
        const city = locationParts[0];
        const state = locationParts[1];

        const nextProfile: UserProfile = {
          id: profileData.user_id,
          first_name: profileData.display_name?.split(" ")[0] || undefined,
          last_name: profileData.display_name?.split(" ").slice(1).join(" ") || undefined,
          email: profileData.email || undefined,
          phone_number: profileData.phone || undefined,
          state: state || undefined,
          district: city || undefined,
          village: undefined,
          profile_picture_url: profileData.avatar_url || undefined,
          bio: undefined,
          language_preference: profileData.language_preference || localStorage.getItem("app-language") || "en",
          role: (roleData?.role || "farmer") as 'farmer' | 'merchant' | 'expert' | 'admin',
        };
        setProfile(nextProfile);
        return nextProfile;
      }
      console.warn("[v0] No profile data found");
      setProfile(null);
      return null;
    } catch (err) {
      console.error("[v0] Error fetching profile:", err);
      setProfile(null);
      return null;
    } finally {
      setProfileLoading(false);
    }
  };

  const refreshProfile = async () => {
    if (user) {
      await fetchProfile(user.id);
    }
  };

  useEffect(() => {
    if (!hasSupabaseEnv) {
      setLoading(false);
      return;
    }

    // The first session arrives through onAuthStateChange as INITIAL_SESSION.
    // Reading it with getSession() as well used to leave `loading` true forever
    // on a cold load, because that call waits for the same internal lock the
    // change handler is holding, so a refresh showed a spinner that never
    // resolved. The timer below is a floor: if the auth client never reports a
    // session, the app still leaves the loader instead of hanging.
    let settled = false;
    const finishLoading = () => {
      if (!settled) {
        settled = true;
        setLoading(false);
      }
    };

    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      (_event, session) => {
        console.debug("[v0] Auth state changed:", { event: _event, hasSession: !!session });
        setSession(session);
        setUser(session?.user ?? null);
        // Do not await Supabase queries inside this callback: the client holds an
        // internal lock while it runs, and a query awaited here can wait on that
        // same lock forever. That was the blank screen - no request in flight, no
        // error, the guard on its spinner. The fetch runs after the callback
        // returns, so the lock is already released.
        setTimeout(() => {
          void (async () => {
            try {
              if (session?.user) {
                await fetchProfile(session.user.id);
              } else {
                setProfile(null);
              }
            } finally {
              finishLoading();
            }
          })();
        }, 0);
      }
    );

    const loadingFloor = setTimeout(finishLoading, 4000);

    return () => {
      clearTimeout(loadingFloor);
      subscription.unsubscribe();
    };
  }, []);

  const signUpWithAadhaar = async (
    aadhaar: string,
    passkey: string,
    metadata: { first_name: string; role: 'farmer' | 'merchant' | 'expert' | 'admin'; phone_number?: string; state?: string; district?: string; village?: string }
  ) => {
    if (!hasSupabaseEnv) {
      return { error: new Error("Sign-in is not available: the authentication service is not connected on this deployment.") };
    }

    const email = aadhaarToEmail(aadhaar);

    const { error, data } = await supabase.auth.signUp({
      email,
      password: passkey,
      options: {
        data: {
          ...metadata,
          display_name: metadata.first_name,
          name: metadata.first_name,
          role: metadata.role,
          phone_number: metadata.phone_number,
          state: metadata.state
        },
        emailRedirectTo: window.location.origin,
      },
    });

    if (error) {
      // Enhance error message for better UX
      const enhancedError = new Error(error.message);
      if (error.message?.includes("rate_limit")) {
        enhancedError.message = "Too many signup attempts. Please wait a few minutes and try again.";
      }
      return { error: enhancedError };
    }

    // Profile is auto-created via database trigger
    return { error: null };
  };

  /**
   * Sign-up with a real email address.
   *
   * The Aadhaar path invented an address (aadhaar_<digits>@farmapp.local.io) and
   * relied on email confirmation being off, which no real inbox can satisfy. This
   * path uses the address the person actually typed, so the confirmation link
   * reaches them and the account can be used.
   */
  const signUpWithEmail = async (
    email: string,
    password: string,
    metadata: { first_name: string; role: 'farmer' | 'merchant' | 'expert' | 'admin'; phone_number?: string; state?: string; district?: string; village?: string }
  ) => {
    if (!hasSupabaseEnv) {
      return { error: new Error("Sign-in is not available: the authentication service is not connected on this deployment.") };
    }

    const { data, error } = await supabase.auth.signUp({
      email: email.trim().toLowerCase(),
      password,
      options: {
        data: {
          ...metadata,
          display_name: metadata.first_name,
          name: metadata.first_name,
          role: metadata.role,
          phone_number: metadata.phone_number,
          state: metadata.state,
        },
        emailRedirectTo: window.location.origin,
      },
    });

    if (error) {
      const enhancedError = new Error(error.message);
      if (error.message?.includes("rate_limit")) {
        enhancedError.message = "Too many signup attempts. Please wait a few minutes and try again.";
      }
      return { error: enhancedError };
    }
    // With email confirmation on, signUp returns a user but no session. Saying
    // "you are now logged in" in that case is false, so report which it was.
    return { error: null, needsEmailConfirmation: !data.session };
  };

  const signInWithEmail = async (email: string, password: string) => {
    if (!hasSupabaseEnv) {
      return { error: new Error("Sign-in is not available: the authentication service is not connected on this deployment.") };
    }
    const { error } = await supabase.auth.signInWithPassword({
      email: email.trim().toLowerCase(),
      password,
    });
    return { error: error ? (error as Error) : null };
  };

  const signInWithAadhaar = async (aadhaar: string, passkey: string) => {
    const cleanAadhaar = aadhaar.replace(/\s/g, "");

    if (!hasSupabaseEnv) {
      return { error: new Error("Sign-in is not available: the authentication service is not connected on this deployment.") };
    }

    const email = aadhaarToEmail(aadhaar);
    const { error } = await supabase.auth.signInWithPassword({ email, password: passkey });
    return { error: error ? (error as Error) : null };
  };

  const signInWithPhoneOTP = async (phone: string, role: 'farmer' | 'merchant' | 'expert' | 'admin', name?: string) => {
    const cleanPhone = phone.replace(/\D/g, "");

    if (!hasSupabaseEnv) {
      return { otp: "", error: new Error("Sign-in is not available: the authentication service is not connected on this deployment.") };
    }

    const email = phoneToEmail(cleanPhone);
    const otpArray = new Uint32Array(1);
    crypto.getRandomValues(otpArray);
    const generatedOTP = String(100000 + (otpArray[0] % 900000));
    const tempPassword = `otp_${generatedOTP}_${Date.now()}`;

    // Try to sign up first (new user)
    const { error: signUpError } = await supabase.auth.signUp({
      email,
      password: tempPassword,
      options: {
        data: {
          first_name: name || cleanPhone,
          display_name: name || cleanPhone,
          name: name || cleanPhone,
          role,
          phone_number: `+91${cleanPhone}`
        },
        emailRedirectTo: window.location.origin,
      },
    });

    if (signUpError && !signUpError.message?.includes("already registered")) {
      // If already registered, we'll handle via password update after OTP verify
    }

    pendingOTPs.set(cleanPhone, {
      otp: generatedOTP,
      password: tempPassword,
      expiresAt: Date.now() + 5 * 60 * 1000,
    });

    return { otp: generatedOTP, error: null };
  };

  const verifyPhoneOTP = async (phone: string, otpCode: string) => {
    const cleanPhone = phone.replace(/\D/g, "");

    if (!hasSupabaseEnv) {
      return { error: new Error("Sign-in is not available: the authentication service is not connected on this deployment.") };
    }

    const pending = pendingOTPs.get(cleanPhone);

    if (!pending || pending.otp !== otpCode) {
      return { error: new Error("Invalid OTP. Please try again.") };
    }

    if (Date.now() > pending.expiresAt) {
      pendingOTPs.delete(cleanPhone);
      return { error: new Error("OTP expired. Please request a new one.") };
    }

    const email = phoneToEmail(cleanPhone);
    const { error } = await supabase.auth.signInWithPassword({
      email,
      password: pending.password,
    });

    pendingOTPs.delete(cleanPhone);

    if (error) {
      return { error: error as Error };
    }

    return { error: null };
  };

  const signOut = async () => {
    if (hasSupabaseEnv) {
      await supabase.auth.signOut();
    }
    setSession(null);
    setUser(null);
    setProfile(null);
    removeSecureItem("mock_user_session");
    removeSecureItem("farmer_user");
  };

  return (
    <AuthContext.Provider value={{
      user,
      session,
      profile,
      loading,
      profileLoading,
      signUpWithAadhaar,
      signUpWithEmail,
      signInWithEmail,
      signInWithAadhaar,
      signInWithPhoneOTP,
      verifyPhoneOTP,
      signOut,
      refreshProfile,
    }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) throw new Error("useAuth must be used within AuthProvider");
  return context;
};

export const useAuthSafe = () => {
  const context = useContext(AuthContext);
  return context;
};
