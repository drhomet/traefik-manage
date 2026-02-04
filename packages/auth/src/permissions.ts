import { createAccessControl } from "better-auth/plugins/access";
import { defaultStatements, adminAc, ownerAc, memberAc } from "better-auth/plugins/organization/access";

const statement = {
    ...defaultStatements,
    organization: ["update", "delete"],
    member: ["create", "update", "delete"],
} as const;

export type Statement = typeof statement;

export const ac = createAccessControl(statement);

// Permission type for use in ensurePermission - derived from ac.statements
export type Permission = Partial<{ [K in keyof typeof ac.statements]: (typeof ac.statements)[K][number][] }>;

export const member = ac.newRole({
    ...memberAc.statements,
});

export const admin = ac.newRole({
    ...adminAc.statements,
    organization: ["update"],
    member: ["create", "update", "delete"],
});

export const owner = ac.newRole({
    ...ownerAc.statements,
    organization: ["update", "delete"],
    member: ["create", "update", "delete"],
});
