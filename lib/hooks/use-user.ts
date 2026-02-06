// ============================================
// ScoutOne - User Hook
// ============================================

import { useState, useEffect } from 'react';
import { UserProfile } from '@/types';

export function useUser() {
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    loadProfile();
  }, []);

  const loadProfile = async () => {
    try {
      setLoading(true);
      setError(null);
      const response = await fetch('/api/profile');
      const result = await response.json();
      
      if (result.success) {
        setProfile(result.data);
      } else {
        setError(result.error || 'Failed to load profile');
      }
    } catch (err) {
      setError('Failed to load profile');
      console.error('Error loading profile:', err);
    } finally {
      setLoading(false);
    }
  };

  const refreshProfile = () => {
    return loadProfile();
  };

  return {
    profile,
    loading,
    error,
    refreshProfile,
  };
}
