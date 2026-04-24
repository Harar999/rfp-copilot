"use client";

import { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { supabase } from '@/lib/supabase/client';
import type { UserProfile, Organization } from '@/lib/supabase/types';

// Define the context type
interface SupabaseContextType {
  userProfile: UserProfile | null;
  organization: Organization | null;
  isLoading: boolean;
  refreshUserProfile: () => Promise<void>;
  refreshOrganization: () => Promise<void>;
}

// Create the context with default values
const SupabaseContext = createContext<SupabaseContextType>({
  userProfile: null,
  organization: null,
  isLoading: true,
  refreshUserProfile: async () => {},
  refreshOrganization: async () => {},
});

// Hook to use the Supabase context
export const useSupabase = () => useContext(SupabaseContext);

// Provider component to wrap the app
export function SupabaseProvider({
  children,
  userId,
}: {
  children: ReactNode;
  userId?: string | null;
}) {
  const [userProfile, setUserProfile] = useState<UserProfile | null>(null);
  const [organization, setOrganization] = useState<Organization | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  // Function to fetch user profile from Supabase
  const refreshUserProfile = async () => {
    if (!userId) {
      setUserProfile(null);
      setIsLoading(false);
      return;
    }

    try {
      const { data, error } = await supabase
        .from('user_profiles')
        .select('*')
        .eq('id', userId)
        .single();

      if (error) {
        console.error('Error fetching user profile:', error);
        setUserProfile(null);
      } else {
        setUserProfile(data);
      }
    } catch (error) {
      console.error('Error in refreshUserProfile:', error);
      setUserProfile(null);
    } finally {
      setIsLoading(false);
    }
  };

  // Function to fetch organization details from Supabase
  const refreshOrganization = async () => {
    if (!userProfile?.organization_id) {
      setOrganization(null);
      return;
    }

    try {
      const { data, error } = await supabase
        .from('organizations')
        .select('*')
        .eq('id', userProfile.organization_id)
        .single();

      if (error) {
        console.error('Error fetching organization:', error);
        setOrganization(null);
      } else {
        setOrganization(data);
      }
    } catch (error) {
      console.error('Error in refreshOrganization:', error);
      setOrganization(null);
    }
  };

  // Load user profile when userId changes
  useEffect(() => {
    refreshUserProfile();
  }, [userId]);

  // Load organization when userProfile changes
  useEffect(() => {
    if (userProfile?.organization_id) {
      refreshOrganization();
    }
  }, [userProfile?.organization_id]);

  const value = {
    userProfile,
    organization,
    isLoading,
    refreshUserProfile,
    refreshOrganization,
  };

  return (
    <SupabaseContext.Provider value={value}>
      {children}
    </SupabaseContext.Provider>
  );
}
