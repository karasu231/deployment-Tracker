// @refresh reset
import { createContext, useState, useEffect, useCallback } from "react";
import { useGetMe, useLogin, useLogout } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";

export interface StaffUser {
  id: number;
  name: string;
  role: string;
}

export interface AuthContextValue {
  user: StaffUser | null;
  isLoading: boolean;
  login: (name: string, pin: string) => Promise<void>;
  logout: () => Promise<void>;
}

export const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const queryClient = useQueryClient();
  const [user, setUser] = useState<StaffUser | null>(null);

  const { data: meData, isLoading, isError } = useGetMe({
    query: { retry: false, queryKey: ["auth-me"] },
  });

  useEffect(() => {
    if (meData) setUser(meData as StaffUser);
    if (isError) setUser(null);
  }, [meData, isError]);

  const loginMutation = useLogin();
  const logoutMutation = useLogout();

  const login = useCallback(
    async (name: string, pin: string) => {
      const result = await new Promise<StaffUser>((resolve, reject) => {
        loginMutation.mutate(
          { data: { name, pin } },
          {
            onSuccess: (data) => resolve(data as StaffUser),
            onError: (err) => reject(err),
          }
        );
      });
      setUser(result);
      queryClient.invalidateQueries();
    },
    [loginMutation, queryClient]
  );

  const logout = useCallback(async () => {
    await new Promise<void>((resolve) => {
      logoutMutation.mutate(undefined, {
        onSuccess: () => resolve(),
        onError: () => resolve(),
      });
    });
    setUser(null);
    queryClient.clear();
  }, [logoutMutation, queryClient]);

  return (
    <AuthContext.Provider value={{ user, isLoading, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
}
