import React, { createContext, useContext, useState, useEffect } from "react";
import authService, { User } from "../services/authService";
import { supabase } from "../lib/supabase";

interface AuthContextType {
  user: User | null;
  loading: boolean;
  error: string | null;
  passwordRecovery: boolean;
  login: (email: string, password: string) => Promise<void>;
  loginWithGoogle: () => Promise<void>;
  register: (email: string, password: string, name: string) => Promise<boolean>;
  logout: () => Promise<void>;
  requestPasswordReset: (email: string) => Promise<void>;
  updatePassword: (password: string) => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [passwordRecovery, setPasswordRecovery] = useState(false);

  useEffect(() => {
    let active = true;
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, session) => {
      if (!active) return;
      setUser(
        session?.user
          ? {
              id: session.user.id,
              $id: session.user.id,
              email: session.user.email ?? "",
              name:
                typeof session.user.user_metadata?.name === "string"
                  ? session.user.user_metadata.name
                  : "",
            }
          : null,
      );
      setPasswordRecovery(event === "PASSWORD_RECOVERY");
      setLoading(false);
      setError(null);
    });

    checkAuth().catch((authError: unknown) => {
      if (!active) return;
      setUser(null);
      setError(
        authError instanceof Error
          ? authError.message
          : "Failed to connect to Supabase",
      );
    }).finally(() => {
      if (active) setLoading(false);
    });

    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, []);

  const checkAuth = async () => {
    try {
      const currentUser = await authService.getCurrentUser();
      setUser(currentUser);
      setError(null);
    } catch (authError) {
      setUser(null);
      throw authError;
    }
  };

  const login = async (email: string, password: string) => {
    await authService.login(email, password);
    await checkAuth();
  };

  const loginWithGoogle = async () => {
    await authService.loginWithGoogle();
  };

  const register = async (email: string, password: string, name: string) => {
    const result = await authService.register(email, password, name);
    if (result.requiresEmailConfirmation) return true;
    await checkAuth();
    return false;
  };

  const logout = async () => {
    await authService.logout();
    setUser(null);
  };

  const requestPasswordReset = async (email: string) => {
    await authService.requestPasswordReset(email);
  };

  const updatePassword = async (password: string) => {
    await authService.updatePassword(password);
    setPasswordRecovery(false);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        error,
        passwordRecovery,
        login,
        loginWithGoogle,
        register,
        logout,
        requestPasswordReset,
        updatePassword,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used within AuthProvider");
  }
  return context;
};
