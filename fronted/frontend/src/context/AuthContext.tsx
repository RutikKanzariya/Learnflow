import { createContext, useContext } from "react";
import type { ReactNode } from "react";

type User = {
  _id: string;
  name: string;
  email: string;
  role: string;
};

type AuthContextType = {
  user: User | null;
  token: string | null;
  login: (token: string, user: User) => void;
  logout: () => void;
};

const demoUser: User = {
  _id: "demo-user",
  name: "Demo Student",
  email: "demo@learnflow.local",
  role: "admin",
};

const AuthContext = createContext<
  AuthContextType | undefined
>(undefined);

export const AuthProvider = ({
  children,
}: {
  children: ReactNode;
}) => {
  const login = () => {};
  const logout = () => {};

  return (
    <AuthContext.Provider
      value={{
        user: demoUser,
        token: "demo-token",
        login,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(
    AuthContext
  );

  if (!context) {
    throw new Error(
      "useAuth must be used inside AuthProvider"
    );
  }

  return context;
};
