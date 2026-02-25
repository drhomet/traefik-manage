import { createAccessControl } from "better-auth/plugins/access";
import { defaultStatements, adminAc, ownerAc, memberAc } from "better-auth/plugins/organization/access";

export const baseStatements = {
    ...defaultStatements,
    organization: ["update", "delete"],
    member: ["create", "update", "delete"],
    playbook: ["create", "read", "update", "delete"],
} as const;

export type Statement = typeof baseStatements;

export const ac = createAccessControl(baseStatements);
type StatementsMap = typeof ac.statements;
type RoleStatements = Partial<{ [K in keyof StatementsMap]: StatementsMap[K][number][] }>;

// Permission type for use in ensurePermission - derived from ac.statements
export type Permission = Partial<{ [K in keyof typeof ac.statements]: (typeof ac.statements)[K][number][] }>;

export const defineRole = (role: RoleStatements) => ac.newRole(role as never);
export const extendRole = (baseRole: RoleStatements, overrides: RoleStatements) =>
    defineRole({ ...baseRole, ...overrides });

export const roles = {
    member: defineRole({
        ...memberAc.statements,
        playbook: ["read"],
    }),
    admin: extendRole({
        ...adminAc.statements,
    }, {
        organization: ["update"],
        member: ["create", "update", "delete"],
        playbook: ["create", "read", "update", "delete"],
    }),
    owner: extendRole({
        ...ownerAc.statements,
    }, {
        organization: ["update", "delete"],
        member: ["create", "update", "delete"],
        playbook: ["create", "read", "update", "delete"],
    }),
} as const;

export const member = roles.member;
export const admin = roles.admin;
export const owner = roles.owner;

export const rbac = {
    ac,
    baseStatements,
    defineRole,
    roles,
} as const;
