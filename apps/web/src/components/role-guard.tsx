import * as React from 'react'
import { useRole, type Role } from '@/hooks/use-role'

interface RoleGuardProps {
  children: React.ReactNode
  requiredRole?: Role
  fallback?: React.ReactNode
  // If true, only explicit exact role match. If false (default), hierarchy applies (Owner > Admin > Member).
  exact?: boolean
}

export function RoleGuard({
  children,
  requiredRole = 'member',
  fallback = null,
  exact = false,
}: RoleGuardProps) {
  const { role, loading } = useRole()

  if (loading) return null // Or a spinner? Null is safer for layout shifts usually.

  if (requiredRole === 'owner') {
    if (role !== 'owner') return fallback
  }

  if (requiredRole === 'admin') {
    if (exact) {
      if (role !== 'admin') return fallback
    } else {
      // Admin or Owner
      if (role !== 'admin' && role !== 'owner') return fallback
    }
  }

  // Member is everyone, so usually passes, unless strict?
  if (requiredRole === 'member') {
    // Everyone who has access is at least a member
    if (!role) return fallback
  }

  return <>{children}</>
}
