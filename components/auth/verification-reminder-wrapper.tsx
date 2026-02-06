'use client';

import { useEffect, useState } from 'react';
import { createClient } from '@/lib/supabase/client';
import { EmailVerificationReminder } from './email-verification-reminder';

export function VerificationReminderWrapper() {
  const [user, setUser] = useState<{ id: string; email: string; created_at: string } | null>(null);

  useEffect(() => {
    const checkUser = async () => {
      const supabase = createClient();
      const { data: { user: currentUser } } = await supabase.auth.getUser();
      
      if (currentUser && !currentUser.email_confirmed_at) {
        // Get user creation time from localStorage or use current time as fallback
        const createdAt = localStorage.getItem(`user_created_at_${currentUser.id}`) || 
                         currentUser.created_at || 
                         new Date().toISOString();
        
        setUser({
          id: currentUser.id,
          email: currentUser.email || '',
          created_at: createdAt,
        });
      }
    };
    
    checkUser();
    
    // Check periodically (every hour)
    const interval = setInterval(checkUser, 60 * 60 * 1000);
    return () => clearInterval(interval);
  }, []);

  if (!user) return null;

  return <EmailVerificationReminder userId={user.id} email={user.email} createdAt={user.created_at} />;
}
