import { hash } from '@node-rs/argon2';
import sharp from 'sharp';
import { loadConfig } from './config.js';
import { createApp } from './create-app.js';
import { ReviewService, SellerProductService } from './modules/catalog/index.js';
import { Database } from './modules/platform/index.js';
import { type Drawing, drawProduct } from './seed-images.js';

const { SEED_PASSWORD, NODE_ENV } = process.env;
if (NODE_ENV === 'production') throw new Error('Demo accounts must not be seeded in production');
if (!SEED_PASSWORD) throw new Error('SEED_PASSWORD is required');

const app = await createApp(loadConfig(process.env));
await app.init();
const db = app.get(Database).client;
const products = app.get(SellerProductService);
const reviews = app.get(ReviewService);

const passwordHash = await hash(SEED_PASSWORD);
async function account(email: string, fullName: string, platformRole: string | null) {
  const data = { fullName, platformRole, passwordHash };
  return db.user.upsert({ where: { email }, create: { email, ...data }, update: data });
}
await account('buyer@choviet.test', 'Nguyễn Minh Anh', null);
const seller = await account('seller@choviet.test', 'Trần Quốc Bảo', null);
const admin = await account('admin@choviet.test', 'Lê Thu Hà', 'admin');

const categoryTree = [
  [
    'Điện tử',
    'dien-tu',
    [
      ['Tai nghe', 'tai-nghe'],
      ['Loa', 'loa'],
      ['Sạc và cáp', 'sac-va-cap'],
    ],
  ],
  [
    'Nhà cửa',
    'nha-cua',
    [
      ['Bát đĩa', 'bat-dia'],
      ['Bình và lọ', 'binh-va-lo'],
      ['Ấm trà', 'am-tra'],
    ],
  ],
  [
    'Thực phẩm',
    'thuc-pham',
    [
      ['Cà phê', 'ca-phe'],
      ['Trà', 'tra'],
      ['Đồ khô', 'do-kho'],
    ],
  ],
  [
    'Thời trang',
    'thoi-trang',
    [
      ['Áo', 'ao'],
      ['Túi xách', 'tui-xach'],
    ],
  ],
] as const;

async function category(name: string, slug: string, position: number, parentId?: string) {
  const data = { name, position, parentId };
  return db.category.upsert({ where: { slug }, create: { slug, ...data }, update: data });
}
for (const [index, [name, slug, children]] of categoryTree.entries()) {
  const parent = await category(name, slug, index);
  for (const [childIndex, [childName, childSlug]] of children.entries()) {
    await category(childName, childSlug, childIndex, parent.id);
  }
}

interface DemoProduct {
  name: string;
  category: string;
  drawing: Drawing;
  description: string;
  option?: string;
  // [variant, price in dong, stock]
  skus: [string, number, number][];
}

const shops: { name: string; slug: string; products: DemoProduct[] }[] = [
  {
    name: 'Âm Thanh Việt',
    slug: 'am-thanh-viet',
    products: [
      {
        name: 'Tai nghe chụp tai chống ồn Q30, pin 40 giờ',
        category: 'tai-nghe',
        drawing: 'headphones',
        description:
          'Chống ồn chủ động, pin 40 giờ.\nSạc 10 phút nghe thêm 4 giờ.\nBảo hành 12 tháng.',
        option: 'Màu',
        skus: [
          ['Bạc', 459_000, 120],
          ['Đen', 459_000, 96],
          ['Hồng', 479_000, 0],
        ],
      },
      {
        name: 'Tai nghe không dây Buds Pro kèm hộp sạc',
        category: 'tai-nghe',
        drawing: 'earbuds',
        description: 'Nhỏ gọn, chống nước nhẹ khi chạy bộ.\nHộp sạc dùng thêm 24 giờ.',
        option: 'Màu',
        skus: [
          ['Trắng', 329_000, 210],
          ['Đen', 329_000, 188],
        ],
      },
      {
        name: 'Loa Bluetooth mini Go chống nước',
        category: 'loa',
        drawing: 'speaker',
        description: 'Loa cầm tay, pin 12 giờ, ghép đôi hai loa để nghe âm thanh nổi.',
        skus: [['', 590_000, 94]],
      },
      {
        name: 'Sạc dự phòng 20.000mAh sạc nhanh 22,5W',
        category: 'sac-va-cap',
        drawing: 'powerbank',
        description:
          'Sạc đầy điện thoại khoảng 4 lần.\nHai cổng ra, có màn hình báo phần trăm pin.',
        skus: [['', 299_000, 6]],
      },
    ],
  },
  {
    name: 'Gốm Nhà Quê',
    slug: 'gom-nha-que',
    products: [
      {
        name: 'Bộ 4 bát cơm men lam vẽ tay',
        category: 'bat-dia',
        drawing: 'bowl',
        description:
          'Gốm nung nhiệt độ cao, hoa văn vẽ tay nên mỗi chiếc hơi khác nhau.\nDùng được trong lò vi sóng.',
        option: 'Cỡ',
        skus: [
          ['Nhỏ 11cm', 185_000, 40],
          ['Vừa 13cm', 215_000, 35],
        ],
      },
      {
        name: 'Lọ hoa gốm men rạn cao 25cm',
        category: 'binh-va-lo',
        drawing: 'vase',
        description: 'Men rạn màu ngà, miệng nhỏ hợp cắm cành đào, cành mai hoặc hoa khô.',
        skus: [['', 320_000, 18]],
      },
      {
        name: 'Ấm trà gốm tử sa 350ml kèm lõi lọc',
        category: 'am-tra',
        drawing: 'teapot',
        description: 'Ấm giữ nhiệt tốt, lõi lọc inox tháo rời, vừa đủ cho 3 người.',
        option: 'Màu',
        skus: [
          ['Nâu đất', 275_000, 25],
          ['Xanh rêu', 275_000, 12],
        ],
      },
    ],
  },
  {
    name: 'Cà Phê Đắk',
    slug: 'ca-phe-dak',
    products: [
      {
        name: 'Cà phê Robusta Đắk Lắk rang mộc',
        category: 'ca-phe',
        drawing: 'coffee',
        description: 'Robusta rang vừa, không tẩm ướp.\nVị đậm, hậu ngọt, hợp pha phin.',
        option: 'Khối lượng',
        skus: [
          ['250g', 65_000, 150],
          ['500g', 119_000, 90],
          ['1kg', 219_000, 60],
        ],
      },
      {
        name: 'Phin nhôm pha cà phê loại dày',
        category: 'ca-phe',
        drawing: 'phin',
        description: 'Phin nhôm dày, nắp gài chặt, cỡ một người uống.',
        skus: [['', 45_000, 300]],
      },
      {
        name: 'Trà sen Tây Hồ ướp bông hộp 100g',
        category: 'tra',
        drawing: 'tea',
        description: 'Trà xanh ướp hương sen, nước vàng nhạt, hương dịu.\nBảo quản nơi khô mát.',
        skus: [['', 390_000, 22]],
      },
    ],
  },
];

for (const { name, slug, products: items } of shops) {
  const shop = await db.shop.upsert({
    where: { slug },
    create: {
      name,
      slug,
      status: 'active',
      members: { create: { userId: seller.id, role: 'owner' } },
    },
    update: {},
  });
  if (await db.product.findFirst({ where: { shopId: shop.id } })) continue;

  for (const item of items) {
    const { id: categoryId } = await db.category.findUniqueOrThrow({
      where: { slug: item.category },
    });
    const images = await Promise.all(
      [0, 1].map(async (tint) => {
        const png = await sharp(Buffer.from(drawProduct(item.drawing, tint)))
          .png()
          .toBuffer();
        return products.uploadImage(seller.id, shop.id, png);
      }),
    );
    const created = await products.create(seller.id, shop.id, {
      name: item.name,
      categoryId,
      description: item.description,
      imageKeys: images.map((image) => image.key),
      optionNames: item.option ? [item.option] : [],
      skus: item.skus.map(([variant, priceAmount, onHand]) => ({
        optionValues: variant ? [variant] : [],
        priceAmount,
        onHand,
      })),
    });
    await reviews.approve(created.id, 1, { id: admin.id });
  }
}

await app.close();
