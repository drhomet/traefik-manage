# Role-Based Access Control (RBAC) Matrix

This document outlines the permissions configured for the Organization system.

| Capability                 | Resource                | Action                       | Member | Admin | Owner |
| :------------------------- | :---------------------- | :--------------------------- | :----: | :---: | :---: |
| **View Organization**      | `organization`          | N/A (read)                   |   ✅   |  ✅   |  ✅   |
| **Update Organization**    | `organization`          | `update`                     |   ❌   |  ✅   |  ✅   |
| **Delete Organization**    | `organization`          | `delete`                     |   ❌   |  ❌   |  ✅   |
| **View Members**           | `member`                | N/A (read)                   |   ✅   |  ✅   |  ✅   |
| **Invite Members**         | `member` / `invitation` | `create`                     |   ❌   |  ✅   |  ✅   |
| **Update Roles**           | `member`                | `update`                     |   ❌   |  ✅   |  ✅   |
| **Remove Members**         | `member`                | `delete`                     |   ❌   |  ✅   |  ✅   |
| **Manage Access Controls** | `ac`                    | `create`, `update`, `delete` |   ❌   |  ✅   |  ✅   |

## Implementation Details for Developers

Permissions are defined in `packages/auth/src/permissions.ts` using `better-auth`'s Access Control system.

We inherit default permissions using the spread operator to ensure stability:

```typescript
const admin = ac.newRole({
  ...adminAc.statements, // Inherits defaults
  // Custom overrides here
})
```

### Checking Permissions

**Server-Side:**

```typescript
// RPC Middleware
ctx.orgHelper.ensureRole(['admin', 'owner'])

// OR manual check
const canDelete = await auth.api.hasPermission({
  headers,
  body: {
    permission: { organization: ['delete'] },
  },
})
```

**Client-Side:**

```typescript
const { data: canManage } = authClient.usePermission({
  organization: ['update'],
})
```
