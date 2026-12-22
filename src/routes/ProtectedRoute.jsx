import React from 'react';
import RoleRoute from './RoleRoute';

export default function ProtectedRoute({
  children,
  allowedRoles = [],
  blockedRoles = [],
  requireOwner = null,
}) {
  return (
    <RoleRoute
      allowedRoles={allowedRoles}
      blockedRoles={blockedRoles}
      requireOwner={requireOwner}
    >
      {children}
    </RoleRoute>
  );
}
