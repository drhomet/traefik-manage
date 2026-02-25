# RBAC Matrix (Template Baseline)

This template defines RBAC in [`packages/auth/src/permissions.ts`](/Users/hussam/Dev/my_apps/tanstackstart-betterauth-monorepo-template/packages/auth/src/permissions.ts) and enforces it in API handlers through `orgMiddleware` + `ensurePermission`.

## Resources and Actions

| Resource | Actions |
| :-- | :-- |
| `organization` | `update`, `delete` |
| `member` | `create`, `update`, `delete` |
| `playbook` | `create`, `read`, `update`, `delete` |

## Role Defaults

| Role | Organization | Member | Playbook |
| :-- | :-- | :-- | :-- |
| `member` | inherited Better Auth defaults | inherited Better Auth defaults | `read` |
| `admin` | `update` | `create`, `update`, `delete` | `create`, `read`, `update`, `delete` |
| `owner` | `update`, `delete` | `create`, `update`, `delete` | `create`, `read`, `update`, `delete` |

## Server Enforcement Example

```ts
await context.orgHelper.ensurePermission({ playbook: ['create'] })
```

## Route Guard Example (`beforeLoad`)

`/dashboard/playbook/create` prefetches:
1. Active organization (`members.listByActiveOrg`)
2. Permission check (`playbooks.canCreate`)

If permission fails, the route renders "You are not authorized." instead of submitting mutations and failing late.
