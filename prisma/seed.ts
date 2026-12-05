import "dotenv/config";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../src/generated/prisma/client";

const adapter = new PrismaPg({ connectionString: process.env.DATABASE_URL! });
const prisma = new PrismaClient({ adapter });

/* ------------------------------------------------------------------ */
/* Images: change this one function to use another image source        */
/* (each call gets a unique `lock` so every picture is different)      */
/* ------------------------------------------------------------------ */
let imageCounter = 0;
const img = (_keyword: string) =>
  `https://picsum.photos/seed/tchado-${++imageCounter}/800/800`;

type SeedProduct = {
  name: string;
  slug: string;
  description: string;
  price: number; // XAF
  stock: number;
  isFeatured?: boolean;
  keyword: string; // used to pick matching photos
};

type SeedCategory = {
  name: string;
  slug: string;
  description: string;
  sortOrder: number;
  products: SeedProduct[];
};

const data: SeedCategory[] = [
  {
    name: "Électronique",
    slug: "electronique",
    description: "Smartphones, ordinateurs, audio et accessoires.",
    sortOrder: 1,
    products: [
      {
        name: "Smartphone Android 128 Go",
        slug: "smartphone-android-128go",
        description: "Écran 6,6 pouces, 128 Go de stockage, double SIM et batterie longue durée.",
        price: 120000,
        stock: 25,
        isFeatured: true,
        keyword: "smartphone",
      },
      {
        name: "Casque Bluetooth sans fil",
        slug: "casque-bluetooth-sans-fil",
        description: "Casque pliable avec réduction de bruit et 30 heures d'autonomie.",
        price: 35000,
        stock: 40,
        keyword: "headphones",
      },
      {
        name: "Ordinateur portable 15,6\"",
        slug: "ordinateur-portable-15",
        description: "Processeur rapide, 8 Go de RAM, SSD 256 Go. Idéal pour le travail et les études.",
        price: 350000,
        stock: 10,
        isFeatured: true,
        keyword: "laptop",
      },
      {
        name: "Montre connectée sport",
        slug: "montre-connectee-sport",
        description: "Suivi d'activité, fréquence cardiaque, notifications et résistance à l'eau.",
        price: 28000,
        stock: 30,
        keyword: "smartwatch",
      },
      {
        name: "Enceinte portable étanche",
        slug: "enceinte-portable-etanche",
        description: "Son puissant, étanche IPX7, 12 heures d'autonomie.",
        price: 22000,
        stock: 35,
        keyword: "speaker",
      },
      {
        name: "Batterie externe 20 000 mAh",
        slug: "batterie-externe-20000mah",
        description: "Charge rapide, deux ports USB et un port USB-C.",
        price: 15000,
        stock: 60,
        keyword: "powerbank",
      },
    ],
  },
  {
    name: "Mode",
    slug: "mode",
    description: "Vêtements, chaussures et accessoires pour toute la famille.",
    sortOrder: 2,
    products: [
      {
        name: "Boubou brodé pour homme",
        slug: "boubou-brode-homme",
        description: "Boubou traditionnel brodé à la main, coton léger et confortable.",
        price: 45000,
        stock: 20,
        isFeatured: true,
        keyword: "fashion",
      },
      {
        name: "Robe en tissu wax",
        slug: "robe-tissu-wax",
        description: "Robe élégante en wax aux motifs colorés, coupe ajustée.",
        price: 25000,
        stock: 30,
        keyword: "dress",
      },
      {
        name: "Baskets de ville",
        slug: "baskets-de-ville",
        description: "Baskets confortables à semelle souple, pour tous les jours.",
        price: 30000,
        stock: 45,
        keyword: "sneakers",
      },
      {
        name: "Sac à main en cuir",
        slug: "sac-a-main-cuir",
        description: "Sac à main spacieux avec plusieurs compartiments et bandoulière amovible.",
        price: 38000,
        stock: 18,
        keyword: "handbag",
      },
      {
        name: "Montre classique pour homme",
        slug: "montre-classique-homme",
        description: "Montre analogique, bracelet en acier inoxydable, résistante à l'eau.",
        price: 32000,
        stock: 22,
        keyword: "wristwatch",
      },
      {
        name: "Lunettes de soleil",
        slug: "lunettes-de-soleil",
        description: "Verres polarisés avec protection UV400 et monture légère.",
        price: 12000,
        stock: 50,
        keyword: "sunglasses",
      },
    ],
  },
  {
    name: "Maison & Cuisine",
    slug: "maison",
    description: "Équipements et accessoires pour la maison et la cuisine.",
    sortOrder: 3,
    products: [
      {
        name: "Mixeur blender 1,5 L",
        slug: "mixeur-blender-1-5l",
        description: "Blender 600 W avec bol en verre, idéal pour jus et sauces.",
        price: 27000,
        stock: 28,
        keyword: "blender",
      },
      {
        name: "Set de casseroles antiadhésives",
        slug: "set-casseroles-antiadhesives",
        description: "Ensemble de 6 pièces avec couvercles en verre, compatible tous feux.",
        price: 55000,
        stock: 15,
        isFeatured: true,
        keyword: "cookware",
      },
      {
        name: "Ventilateur sur pied",
        slug: "ventilateur-sur-pied",
        description: "Ventilateur oscillant, 3 vitesses, hauteur réglable. Parfait pour la chaleur.",
        price: 24000,
        stock: 33,
        keyword: "fan",
      },
      {
        name: "Bouilloire électrique 1,8 L",
        slug: "bouilloire-electrique-1-8l",
        description: "Chauffe rapide, arrêt automatique et base rotative à 360°.",
        price: 14000,
        stock: 42,
        keyword: "kettle",
      },
      {
        name: "Parure de lit 2 places",
        slug: "parure-de-lit-2-places",
        description: "Housse de couette et taies d'oreiller en coton doux et respirant.",
        price: 40000,
        stock: 20,
        keyword: "bedding",
      },
      {
        name: "Lampe LED rechargeable",
        slug: "lampe-led-rechargeable",
        description: "Lampe de table rechargeable USB avec 3 niveaux de luminosité.",
        price: 9000,
        stock: 70,
        keyword: "lamp",
      },
    ],
  },
  {
    name: "Beauté & Soins",
    slug: "beaute",
    description: "Cosmétiques, parfums et produits de soin.",
    sortOrder: 4,
    products: [
      {
        name: "Beurre de karité naturel",
        slug: "beurre-de-karite-naturel",
        description: "Beurre de karité pur, hydratant pour la peau et les cheveux.",
        price: 6000,
        stock: 80,
        isFeatured: true,
        keyword: "cosmetics",
      },
      {
        name: "Parfum pour femme 100 ml",
        slug: "parfum-femme-100ml",
        description: "Eau de parfum aux notes florales et fruitées, longue tenue.",
        price: 29000,
        stock: 26,
        keyword: "perfume",
      },
      {
        name: "Coffret de maquillage",
        slug: "coffret-maquillage",
        description: "Palette de fards, rouge à lèvres et mascara dans un coffret pratique.",
        price: 18000,
        stock: 34,
        keyword: "makeup",
      },
      {
        name: "Sèche-cheveux professionnel",
        slug: "seche-cheveux-professionnel",
        description: "2000 W, technologie ionique, 3 températures et diffuseur inclus.",
        price: 21000,
        stock: 24,
        keyword: "hairdryer",
      },
      {
        name: "Crème visage hydratante",
        slug: "creme-visage-hydratante",
        description: "Soin quotidien enrichi en vitamine E, convient à tous les types de peau.",
        price: 8500,
        stock: 55,
        keyword: "skincare",
      },
      {
        name: "Tondeuse barbe rechargeable",
        slug: "tondeuse-barbe-rechargeable",
        description: "Tondeuse sans fil avec lames en acier et 5 sabots de précision.",
        price: 13000,
        stock: 38,
        keyword: "trimmer",
      },
    ],
  },
];

async function main() {
  console.log("Deleting existing products and categories…");

  // Order matters: Category -> Product is onDelete: Restrict, so products go first.
  // ProductImage + Favorite cascade; OrderItem.productId is set to NULL (order history is kept).
  await prisma.$transaction([
    prisma.product.deleteMany(),
    prisma.category.deleteMany(),
  ]);

  console.log("Creating categories and products…");

  let productCount = 0;

  for (const category of data) {
    await prisma.category.create({
      data: {
        name: category.name,
        slug: category.slug,
        description: category.description,
        imageUrl: img(category.products[0].keyword),
        isActive: true,
        sortOrder: category.sortOrder,
        products: {
          create: category.products.map((p) => ({
            name: p.name,
            slug: p.slug,
            description: p.description,
            price: p.price,
            currency: "XAF",
            stock: p.stock,
            status: "ACTIVE" as const,
            isFeatured: p.isFeatured ?? false,
            imageUrl: img(p.keyword), // main image
            images: {
              create: [
                { url: img(p.keyword), alt: `${p.name} - vue 1`, sortOrder: 0 },
                { url: img(p.keyword), alt: `${p.name} - vue 2`, sortOrder: 1 },
                { url: img(p.keyword), alt: `${p.name} - vue 3`, sortOrder: 2 },
              ],
            },
          })),
        },
      },
    });
    productCount += category.products.length;
  }

  console.log(`Done: ${data.length} categories, ${productCount} products.`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });