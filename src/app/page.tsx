'use client';

import React, { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/context/AuthContext';
import OwnerLogin from '@/components/OwnerLogin';

export default function HomePage() {
  const router = useRouter();
  const { authChecked, isOwner } = useAuth();

  useEffect(() => {
    if (authChecked && isOwner) {
      router.replace('/owner');
    }
  }, [authChecked, isOwner, router]);

  if (!authChecked || isOwner) {
    return (
      <div className="min-h-screen bg-[#F8F1E6] flex items-center justify-center p-6 text-sm text-[#4B2E1E] font-sans">
        Loading Owner Portal...
      </div>
    );
  }

  return <OwnerLogin />;
}
