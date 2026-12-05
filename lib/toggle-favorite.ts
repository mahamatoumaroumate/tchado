// // toggle favorite
// const key = { userId_productId: { userId, productId } };
// const existing = await prisma.favorite.findUnique({ where: key });

// if (existing) await prisma.favorite.delete({ where: key });
// else await prisma.favorite.create({ data: { userId, productId } });

// // list a user's favorites
// prisma.product.findMany({
//   where: { favorites: { some: { userId } } },
// });

// // product list with a per-user isFavorite flag
// const products = await prisma.product.findMany({
//   where: { status: "ACTIVE" },
//   include: { favorites: { where: { userId }, select: { userId: true } } },
// });
// const withFlag = products.map(({ favorites, ...p }) => ({
//   ...p,
//   isFavorite: favorites.length > 0,
// }));