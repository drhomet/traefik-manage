import { auth } from '../packages/auth/src/server'
import { db } from '../packages/db/src/client'
import {
  member as memberTable,
  session as sessionTable,
  account as accountTable,
  invitation as invitationTable,
  verification as verificationTable,
  space as spaceTable,
  user as userTable,
} from '../packages/db/src/schema/auth'

const PASSWORD = 'password123'

// ─── 55 Users ───────────────────────────────────────────────────────────────────
const USERS = [
  // 0 - Test admin
  { name: 'Admin Al-Rashid', email: 'admin@example.com' },
  // 1-9
  { name: 'Sarah Chen', email: 'sarah.chen@example.com' },
  { name: 'James Wilson', email: 'james.wilson@example.com' },
  { name: 'Fatima Al-Zahra', email: 'fatima.alzahra@example.com' },
  { name: 'Michael O\'Brien', email: 'michael.obrien@example.com' },
  { name: 'Priya Sharma', email: 'priya.sharma@example.com' },
  { name: 'David Kim', email: 'david.kim@example.com' },
  { name: 'Amira Hassan', email: 'amira.hassan@example.com' },
  { name: 'Carlos Rodriguez', email: 'carlos.rodriguez@example.com' },
  { name: 'Emily Thompson', email: 'emily.thompson@example.com' },
  // 10-19
  { name: 'Omar Farooq', email: 'omar.farooq@example.com' },
  { name: 'Lisa Nakamura', email: 'lisa.nakamura@example.com' },
  { name: 'Ahmed Ibrahim', email: 'ahmed.ibrahim@example.com' },
  { name: 'Jessica Martinez', email: 'jessica.martinez@example.com' },
  { name: 'Ryan Patel', email: 'ryan.patel@example.com' },
  { name: 'Nina Petrov', email: 'nina.petrov@example.com' },
  { name: 'Thomas Anderson', email: 'thomas.anderson@example.com' },
  { name: 'Yuki Tanaka', email: 'yuki.tanaka@example.com' },
  { name: 'Daniel Clark', email: 'daniel.clark@example.com' },
  { name: 'Aisha Mohammed', email: 'aisha.mohammed@example.com' },
  // 20-29
  { name: 'Kevin Li', email: 'kevin.li@example.com' },
  { name: 'Rebecca Jones', email: 'rebecca.jones@example.com' },
  { name: 'Hassan Malik', email: 'hassan.malik@example.com' },
  { name: 'Maria Santos', email: 'maria.santos@example.com' },
  { name: 'Chris Taylor', email: 'chris.taylor@example.com' },
  { name: 'Zara Khan', email: 'zara.khan@example.com' },
  { name: 'Andrew Park', email: 'andrew.park@example.com' },
  { name: 'Sofia Hernandez', email: 'sofia.hernandez@example.com' },
  { name: 'Mohammed Ali', email: 'mohammed.ali@example.com' },
  { name: 'Olivia Brown', email: 'olivia.brown@example.com' },
  // 30-39
  { name: 'Raj Krishnamurthy', email: 'raj.krishnamurthy@example.com' },
  { name: 'Hannah Schmidt', email: 'hannah.schmidt@example.com' },
  { name: 'Ibrahim Youssef', email: 'ibrahim.youssef@example.com' },
  { name: 'Alex Turner', email: 'alex.turner@example.com' },
  { name: 'Wei Zhang', email: 'wei.zhang@example.com' },
  { name: 'Rachel Green', email: 'rachel.green@example.com' },
  { name: 'Tariq Aziz', email: 'tariq.aziz@example.com' },
  { name: 'Samantha Cooper', email: 'samantha.cooper@example.com' },
  { name: 'Jae-Won Cho', email: 'jaewon.cho@example.com' },
  { name: 'Diana Popescu', email: 'diana.popescu@example.com' },
  // 40-49
  { name: 'Nathan Wright', email: 'nathan.wright@example.com' },
  { name: 'Leila Mansouri', email: 'leila.mansouri@example.com' },
  { name: 'Patrick Murphy', email: 'patrick.murphy@example.com' },
  { name: 'Mei-Ling Wu', email: 'meiling.wu@example.com' },
  { name: 'Jordan Hayes', email: 'jordan.hayes@example.com' },
  { name: 'Anastasia Volkov', email: 'anastasia.volkov@example.com' },
  { name: 'Marcus Johnson', email: 'marcus.johnson@example.com' },
  { name: 'Nour El-Din', email: 'nour.eldin@example.com' },
  { name: 'Stephanie Lee', email: 'stephanie.lee@example.com' },
  { name: 'Ravi Gupta', email: 'ravi.gupta@example.com' },
  // 50-54
  { name: 'Katherine Adams', email: 'katherine.adams@example.com' },
  { name: 'Juan Garcia', email: 'juan.garcia@example.com' },
  { name: 'Yoko Yamamoto', email: 'yoko.yamamoto@example.com' },
  { name: 'Benjamin Foster', email: 'benjamin.foster@example.com' },
  { name: 'Layla Abboud', email: 'layla.abboud@example.com' },
]

// ─── 6 Organizations ───────────────────────────────────────────────────────────
// ownerIndex = user who creates the org (auto-added as "owner" by Better Auth)
// admins/members = additional members added via Drizzle
const ORGS = [
  {
    name: 'Acme University Quiz Club',
    slug: 'acme-university',
    ownerIndex: 0,
    admins: [1, 5, 9],
    members: [2, 3, 4, 6, 7, 8, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23, 24],
  },
  {
    name: 'Tech Trivia Masters',
    slug: 'tech-trivia',
    ownerIndex: 6, // David Kim (also in Acme)
    admins: [14, 20], // Ryan, Kevin (also in Acme)
    members: [25, 26, 27, 28, 29, 30, 31, 32, 33, 34, 35, 36],
  },
  {
    name: 'MedSchool Prep',
    slug: 'medschool-prep',
    ownerIndex: 5, // Priya Sharma (also in Acme)
    admins: [11, 30], // Lisa (Acme), Raj (Tech Trivia)
    members: [37, 38, 39, 40, 41, 42, 43, 44, 45],
  },
  {
    name: 'History Buffs Society',
    slug: 'history-buffs',
    ownerIndex: 16, // Thomas Anderson (also in Acme)
    admins: [27], // Sofia (also in Tech Trivia)
    members: [46, 47, 48, 49, 50, 51],
  },
  {
    name: 'Science Olympiad Prep',
    slug: 'science-olympiad',
    ownerIndex: 34, // Wei Zhang (also in Tech Trivia)
    admins: [9, 38], // Emily (Acme), Jae-Won (MedSchool)
    members: [29, 33, 41, 46, 52, 53, 54],
  },
  {
    name: 'Legal Eagles Quiz',
    slug: 'legal-eagles',
    ownerIndex: 42, // Patrick Murphy (also in MedSchool)
    admins: [48], // Stephanie (also in History Buffs)
    members: [50, 51, 53, 54],
  },
]

// ─── Helpers ────────────────────────────────────────────────────────────────────

async function clean() {
  console.log('Cleaning existing data...')
  await db.delete(invitationTable)
  await db.delete(memberTable)
  await db.delete(sessionTable)
  await db.delete(accountTable)
  await db.delete(verificationTable)
  await db.delete(spaceTable)
  await db.delete(userTable)
  console.log('All tables cleared.\n')
}

async function seed() {
  const shouldClean = process.argv.includes('--clean')

  if (shouldClean) {
    await clean()
  }

  // ── 1. Create Users ──────────────────────────────────────────────────────────
  console.log(`Creating ${USERS.length} users...`)
  const createdUsers: { id: string; name: string; email: string }[] = []

  for (let i = 0; i < USERS.length; i++) {
    const u = USERS[i]
    try {
      if (i === 0) {
        // First user is super admin — use createUser to set role directly
        const result = await auth.api.createUser({
          body: { name: u.name, email: u.email, password: PASSWORD, role: 'admin' },
        })
        createdUsers.push({ id: result.user.id, name: u.name, email: u.email })
      } else {
        const result = await auth.api.signUpEmail({
          body: { name: u.name, email: u.email, password: PASSWORD },
        })
        createdUsers.push({ id: result.user.id, name: u.name, email: u.email })
      }
      process.stdout.write(`\r  Users: ${i + 1}/${USERS.length}`)
    } catch (err) {
      console.error(`\n  Failed to create user ${u.email}:`, err)
      process.exit(1)
    }
  }
  console.log(' done')
  console.log(`  Super admin: ${createdUsers[0].email}`)

  // ── 2. Create Organizations ──────────────────────────────────────────────────
  console.log(`\nCreating ${ORGS.length} organizations...`)
  const createdOrgs: { id: string; name: string; slug: string }[] = []

  for (const org of ORGS) {
    try {
      const result = await auth.api.createOrganization({
        body: {
          name: org.name,
          slug: org.slug,
          userId: createdUsers[org.ownerIndex].id,
        },
      })
      createdOrgs.push({ id: result!.id, name: org.name, slug: org.slug })
      console.log(`  + ${org.name} (owner: ${createdUsers[org.ownerIndex].name})`)
    } catch (err) {
      console.error(`  Failed to create org ${org.name}:`, err)
      process.exit(1)
    }
  }

  // ── 3. Create Memberships ────────────────────────────────────────────────────
  console.log('\nAssigning memberships...')
  const memberRecords: {
    organizationId: string
    userId: string
    role: string
    createdAt: Date
  }[] = []

  for (let i = 0; i < ORGS.length; i++) {
    const org = ORGS[i]
    const orgId = createdOrgs[i].id

    for (const userIdx of org.admins) {
      memberRecords.push({
        organizationId: orgId,
        userId: createdUsers[userIdx].id,
        role: 'admin',
        createdAt: new Date(),
      })
    }

    for (const userIdx of org.members) {
      memberRecords.push({
        organizationId: orgId,
        userId: createdUsers[userIdx].id,
        role: 'member',
        createdAt: new Date(),
      })
    }
  }

  if (memberRecords.length > 0) {
    await db.insert(memberTable).values(memberRecords)
  }

  // ── Summary ──────────────────────────────────────────────────────────────────
  const ownerCount = ORGS.length
  const totalMemberships = memberRecords.length + ownerCount

  console.log(`  ${memberRecords.length} memberships added (+ ${ownerCount} owners auto-created)`)

  // Cross-membership stats
  const userOrgCount = new Map<number, number>()
  for (const org of ORGS) {
    const allMembers = [org.ownerIndex, ...org.admins, ...org.members]
    for (const idx of allMembers) {
      userOrgCount.set(idx, (userOrgCount.get(idx) || 0) + 1)
    }
  }
  const multiOrgUsers = [...userOrgCount.entries()].filter(([, count]) => count > 1)

  console.log('\n┌────────────────────────────────────────────────────┐')
  console.log('│                  Seed Complete                     │')
  console.log('├────────────────────────────────────────────────────┤')
  console.log(`│  Users:              ${String(createdUsers.length).padEnd(29)}│`)
  console.log(`│  Organizations:      ${String(createdOrgs.length).padEnd(29)}│`)
  console.log(`│  Total memberships:  ${String(totalMemberships).padEnd(29)}│`)
  console.log(`│  Multi-org users:    ${String(multiOrgUsers.length).padEnd(29)}│`)
  console.log('├────────────────────────────────────────────────────┤')
  console.log('│  Test Login:                                      │')
  console.log('│    Email:    hussam@example.com                    │')
  console.log(`│    Password: ${PASSWORD.padEnd(38)}│`)
  console.log('│                                                    │')
  console.log(`│  All users share password: ${PASSWORD.padEnd(23)}│`)
  console.log('└────────────────────────────────────────────────────┘')
}

seed()
  .then(() => {
    process.exit(0)
  })
  .catch((err) => {
    console.error('Seed failed:', err)
    process.exit(1)
  })
