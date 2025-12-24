import { createContext, useContext, useEffect, useState, ReactNode } from 'react';
import { db, BusinessProfile } from '../lib/database';

interface AuthContextType {
  isAuthenticated: boolean;
  businessProfile: BusinessProfile | null;
  loading: boolean;
  isFirstSetup: boolean;
  login: (pin: string) => Promise<boolean>;
  logout: () => void;
  setupBusiness: (data: Omit<BusinessProfile, 'id' | 'created_at' | 'updated_at'> & { pin_code: string }) => Promise<void>;
  updateBusinessProfile: (data: Partial<BusinessProfile>) => Promise<void>;
  changePin: (oldPin: string, newPin: string) => Promise<boolean>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [businessProfile, setBusinessProfile] = useState<BusinessProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [isFirstSetup, setIsFirstSetup] = useState(false);

  useEffect(() => {
    checkBusinessSetup();
  }, []);

  const checkBusinessSetup = async () => {
    try {
      console.log('Checking if electronAPI is available:', !!window.electronAPI);
      if (!window.electronAPI) {
        console.error('electronAPI not found - are you running in Electron?');
        setIsFirstSetup(true);
        setLoading(false);
        return;
      }
      const profile = await db.getBusinessProfile();
      console.log('Business profile:', profile);
      if (profile) {
        setBusinessProfile(profile);
        setIsFirstSetup(false);
      } else {
        setIsFirstSetup(true);
      }
    } catch (error) {
      console.error('Error checking business setup:', error);
      setIsFirstSetup(true);
    } finally {
      setLoading(false);
    }
  };

  const login = async (pin: string): Promise<boolean> => {
    try {
      const isValid = await db.verifyPin(pin);
      if (isValid) {
        setIsAuthenticated(true);
        const profile = await db.getBusinessProfile();
        setBusinessProfile(profile);
      }
      return isValid;
    } catch (error) {
      console.error('Error during login:', error);
      return false;
    }
  };

  const logout = () => {
    setIsAuthenticated(false);
  };

  const setupBusiness = async (data: Omit<BusinessProfile, 'id' | 'created_at' | 'updated_at'> & { pin_code: string }) => {
    try {
      await db.createBusinessProfile(data);
      const profile = await db.getBusinessProfile();
      setBusinessProfile(profile);
      setIsFirstSetup(false);
      setIsAuthenticated(true);
    } catch (error) {
      console.error('Error setting up business:', error);
      throw error;
    }
  };

  const updateBusinessProfile = async (data: Partial<BusinessProfile>) => {
    try {
      await db.updateBusinessProfile(data);
      const updated = await db.getBusinessProfile();
      setBusinessProfile(updated);
    } catch (error) {
      console.error('Error updating business profile:', error);
      throw error;
    }
  };

  const changePin = async (oldPin: string, newPin: string): Promise<boolean> => {
    try {
      return await db.changePin(oldPin, newPin);
    } catch (error) {
      console.error('Error changing PIN:', error);
      return false;
    }
  };

  return (
    <AuthContext.Provider
      value={{
        isAuthenticated,
        businessProfile,
        loading,
        isFirstSetup,
        login,
        logout,
        setupBusiness,
        updateBusinessProfile,
        changePin,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
