import prisma from '../prisma.js';
import crypto from 'crypto';
import { exec } from 'child_process';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const hashPassword = (password) => crypto.createHash('sha256').update(password).digest('hex');

const initialPrograms = [
  'D.E Temple Renovation',
  'Hyde-111 & 8855 Thailand',
  'WOHAVA',
  'Green Tourism Pakistan',
  'Media Projection IS-EII',
  'SCHOLARSHIP',
  'DIGITAL HUB',
  'AAA Support Services',
  'Paper Miracles',
  'Sunny Miracles',
  'COP-Airport Shop',
  'COP-Book Gandhara Ed...',
  'Sites Community',
  'Delegations',
  'Intl Gandhara Conference',
  'Manager Project',
  'Khanewal',
  'Gandhara Heritage Taskforce',
  'NGLF DPT',
  'NGLF Media Sub-group',
  'NextGen Leaders Forum',
  'Gates Foundation',
  'Atlantic Council',
];

async function migrateLegacyProjectsToPrograms() {
  const orphanProjects = await prisma.project.findMany({
    where: { programId: null },
    include: { tasks: { select: { id: true } } },
  });

  if (orphanProjects.length === 0) return;

  console.log(`[DB Auto-Init] Migrating ${orphanProjects.length} top-level project(s) into Active Programs...`);
  for (const proj of orphanProjects) {
    let program = await prisma.program.findFirst({
      where: { title: proj.title, createdById: proj.createdById },
    });

    if (!program) {
      program = await prisma.program.create({
        data: {
          title: proj.title,
          description: proj.description,
          link: proj.link,
          createdById: proj.createdById,
          createdAt: proj.createdAt,
        },
      });
    }

    if (proj.tasks.length > 0) {
      await prisma.project.update({
        where: { id: proj.id },
        data: { programId: program.id },
      });
    } else {
      await prisma.project.delete({
        where: { id: proj.id },
      });
    }
  }
  console.log('[DB Auto-Init] Legacy project-to-program migration completed.');
}

export async function autoInitDatabase() {
  const dbUrl = process.env.DATABASE_URL;
  if (!dbUrl) {
    console.log('[DB Auto-Init] Notice: DATABASE_URL is not set.');
    return;
  }

  try {
    // Check if tables & new Program column exist
    await prisma.user.count();
    await prisma.program.count();
    await prisma.project.findFirst({ select: { programId: true } });
  } catch (tableErr) {
    console.log('[DB Auto-Init] Database tables not found. Provisioning schema with prisma db push...');
    try {
      await new Promise((resolve, reject) => {
        const backendDir = path.resolve(__dirname, '../../');
        exec('npx prisma db push --skip-generate --accept-data-loss', { cwd: backendDir }, (error, stdout, stderr) => {
          if (error) {
            console.warn('[DB Auto-Init] Schema push output:', stderr || error.message);
            return resolve(); // Don't crash server
          }
          console.log('[DB Auto-Init] Database schema created successfully.');
          resolve();
        });
      });
    } catch (e) {}
  }

  try {
    // Seed primary administrator if not yet present
    const existingAdmin = await prisma.user.findFirst({ where: { role: 'admin' } });
    if (!existingAdmin) {
      const adminName = (process.env.ADMIN_INITIAL_NAME || 'Head of Programs').trim();
      const adminEmail = (process.env.ADMIN_INITIAL_EMAIL || '').trim().toLowerCase();
      const adminPassword = process.env.ADMIN_INITIAL_PASSWORD || '';
      const adminRecoveryKey = (process.env.ADMIN_INITIAL_RECOVERY_KEY || '').trim();

      if (!adminEmail || !adminPassword) {
        console.warn('[DB Auto-Init] Skipping admin seed: set ADMIN_INITIAL_EMAIL and ADMIN_INITIAL_PASSWORD in environment.');
        return;
      }

      const admin = await prisma.user.create({
        data: {
          name: adminName,
          email: adminEmail,
          passwordHash: hashPassword(adminPassword),
          role: 'admin',
        },
      });

      if (adminRecoveryKey) {
        await prisma.adminRecoveryKey.create({
          data: {
            adminId: admin.id,
            keyHash: hashPassword(adminRecoveryKey),
            isUsed: false,
          },
        });
      }

      console.log(`[DB Auto-Init] Initialized primary Administrator: ${admin.email}`);

      for (const title of initialPrograms) {
        await prisma.program.create({
          data: {
            title,
            description: `${title} program tracking and operations.`,
            createdById: admin.id,
          },
        });
      }
      console.log(`[DB Auto-Init] Initialized ${initialPrograms.length} default programs.`);
    }

    await migrateLegacyProjectsToPrograms();
  } catch (seedErr) {
    console.warn('[DB Auto-Init] Notice during admin check:', seedErr.message);
  }
}
