import { hash } from '@node-rs/argon2';
import { createPrismaClient } from './index.js';

const { DATABASE_URL, SEED_PASSWORD, NODE_ENV } = process.env;
if (NODE_ENV === 'production') throw new Error('Demo accounts must not be seeded in production');
if (!DATABASE_URL || !SEED_PASSWORD) throw new Error('DATABASE_URL and SEED_PASSWORD are required');

const db = createPrismaClient(DATABASE_URL);
const passwordHash = await hash(SEED_PASSWORD);

const accounts = [
  { email: 'buyer@choviet.test', fullName: 'Nguyễn Minh Anh', platformRole: null },
  { email: 'seller@choviet.test', fullName: 'Trần Quốc Bảo', platformRole: null },
  { email: 'admin@choviet.test', fullName: 'Lê Thu Hà', platformRole: 'admin' },
];
for (const account of accounts) {
  await db.user.upsert({
    where: { email: account.email },
    create: { ...account, passwordHash },
    update: { ...account, passwordHash },
  });
}

const seller = await db.user.findUniqueOrThrow({ where: { email: 'seller@choviet.test' } });
await db.shop.upsert({
  where: { slug: 'am-thanh-viet' },
  create: {
    name: 'Âm Thanh Việt',
    slug: 'am-thanh-viet',
    status: 'active',
    members: { create: { userId: seller.id, role: 'owner' } },
  },
  update: {},
});

await db.$disconnect();
