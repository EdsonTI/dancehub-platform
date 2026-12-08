import { PrismaPg } from '@prisma/adapter-pg';
import { Pool } from 'pg';
import { PrismaClient, SchoolRole } from '../src/generated/prisma/client';
import { createPasswordHash } from '../src/lib/password';

const pool = new Pool({ connectionString: process.env.DATABASE_URL });
const prisma = new PrismaClient({ adapter: new PrismaPg(pool) });

async function main() {
  const existingSuperAdmin = await prisma.user.findUnique({
    where: { email: 'admin@dancehub.com' },
    select: { passwordHash: true },
  });
  const passwordHash = existingSuperAdmin?.passwordHash ?? await createPasswordHash('Admin1234!');

  const superAdmin = await prisma.user.upsert({
    where: { email: 'admin@dancehub.com' },
    update: {
      isSuperAdmin: true,
      ...(existingSuperAdmin?.passwordHash ? {} : { passwordHash }),
    },
    create: {
      email: 'admin@dancehub.com',
      name: 'DanceHub SuperAdmin',
      passwordHash,
      isSuperAdmin: true,
    },
  });

  const school = await prisma.school.upsert({
    where: { slug: 'danza-yuba' },
    update: { status: 'ACTIVE', isPublic: true },
    create: {
      name: 'Danza Yuba',
      slug: 'danza-yuba',
      description: 'Academia de ritmos latinos y baile social en el centro.',
      status: 'ACTIVE',
      isPublic: true,
    },
  });

  await prisma.schoolMember.upsert({
    where: {
      userId_schoolId_role: {
        userId: superAdmin.id,
        schoolId: school.id,
        role: SchoolRole.SCHOOL_ADMIN,
      },
    },
    update: { isActive: true },
    create: {
      userId: superAdmin.id,
      schoolId: school.id,
      role: SchoolRole.SCHOOL_ADMIN,
      isActive: true,
    },
  });

  console.log('Seed completado con éxito:', {
    superAdmin: superAdmin.email,
    school: school.slug,
  });
}

main()
  .catch((error: unknown) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
    await pool.end();
  });