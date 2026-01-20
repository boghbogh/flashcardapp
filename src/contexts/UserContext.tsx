import React, { createContext, useContext, useState, ReactNode } from 'react';

export type UserMode = 'admin' | 'demo';

interface UserContextType {
  userMode: UserMode;
  setUserMode: (mode: UserMode) => void;
  isDemo: boolean;
}

const UserContext = createContext<UserContextType | undefined>(undefined);

export function UserProvider({ children }: { children: ReactNode }) {
  const [userMode, setUserMode] = useState<UserMode>('admin');

  return (
    <UserContext.Provider value={{ 
      userMode, 
      setUserMode,
      isDemo: userMode === 'demo'
    }}>
      {children}
    </UserContext.Provider>
  );
}

export function useUser(): UserContextType {
  const context = useContext(UserContext);
  if (!context) {
    throw new Error('useUser must be used within a UserProvider');
  }
  return context;
}
