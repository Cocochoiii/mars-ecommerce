import DataLoader from 'dataloader';
import User, { IUser } from '../models/User';
import Product, { IProduct } from '../models/Product';
import Category, { ICategory } from '../models/Category';
import Order, { IOrder } from '../models/Order';
import { Types } from 'mongoose';

type LoaderResult<T> = T | null;

const batchUsers = async (ids: readonly string[]): Promise<LoaderResult<IUser>[]> => {
  const users = await User.find({ _id: { $in: ids } });
  const userMap = new Map(users.map((user) => [user._id.toString(), user]));
  return ids.map((id) => userMap.get(id) || null);
};

const batchProducts = async (ids: readonly string[]): Promise<LoaderResult<IProduct>[]> => {
  const products = await Product.find({ _id: { $in: ids } })
    .populate('category')
    .populate('subcategory')
    .populate('vendor');
  const productMap = new Map(products.map((product) => [product._id.toString(), product]));
  return ids.map((id) => productMap.get(id) || null);
};

const batchProductsBySlug = async (slugs: readonly string[]): Promise<LoaderResult<IProduct>[]> => {
  const products = await Product.find({ slug: { $in: slugs } })
    .populate('category')
    .populate('subcategory')
    .populate('vendor');
  const productMap = new Map(products.map((product) => [product.slug, product]));
  return slugs.map((slug) => productMap.get(slug) || null);
};

const batchCategories = async (ids: readonly string[]): Promise<LoaderResult<ICategory>[]> => {
  const categories = await Category.find({ _id: { $in: ids } });
  const categoryMap = new Map(categories.map((category) => [category._id.toString(), category]));
  return ids.map((id) => categoryMap.get(id) || null);
};

const batchCategoriesBySlug = async (slugs: readonly string[]): Promise<LoaderResult<ICategory>[]> => {
  const categories = await Category.find({ slug: { $in: slugs } });
  const categoryMap = new Map(categories.map((category) => [category.slug, category]));
  return slugs.map((slug) => categoryMap.get(slug) || null);
};

const batchOrders = async (ids: readonly string[]): Promise<LoaderResult<IOrder>[]> => {
  const orders = await Order.find({ _id: { $in: ids } })
    .populate('user')
    .populate('items.product');
  const orderMap = new Map(orders.map((order) => [order._id.toString(), order]));
  return ids.map((id) => orderMap.get(id) || null);
};

const batchOrdersByNumber = async (orderNumbers: readonly string[]): Promise<LoaderResult<IOrder>[]> => {
  const orders = await Order.find({ orderNumber: { $in: orderNumbers } })
    .populate('user')
    .populate('items.product');
  const orderMap = new Map(orders.map((order) => [order.orderNumber, order]));
  return orderNumbers.map((num) => orderMap.get(num) || null);
};

const batchChildCategories = async (parentIds: readonly string[]): Promise<ICategory[][]> => {
  const allChildren = await Category.find({
    parent: { $in: parentIds.map((id) => new Types.ObjectId(id)) },
    isActive: true,
  }).sort({ order: 1 });

  const childrenMap = new Map<string, ICategory[]>();
  parentIds.forEach((id) => childrenMap.set(id, []));

  allChildren.forEach((child) => {
    const parentId = child.parent?.toString();
    if (parentId && childrenMap.has(parentId)) {
      childrenMap.get(parentId)!.push(child);
    }
  });

  return parentIds.map((id) => childrenMap.get(id) || []);
};

const batchProductsByCategory = async (categoryIds: readonly string[]): Promise<IProduct[][]> => {
  const allProducts = await Product.find({
    category: { $in: categoryIds.map((id) => new Types.ObjectId(id)) },
    isActive: true,
  })
    .sort({ createdAt: -1 })
    .limit(100);

  const productsMap = new Map<string, IProduct[]>();
  categoryIds.forEach((id) => productsMap.set(id, []));

  allProducts.forEach((product) => {
    const categoryId = product.category?.toString();
    if (categoryId && productsMap.has(categoryId)) {
      productsMap.get(categoryId)!.push(product);
    }
  });

  return categoryIds.map((id) => productsMap.get(id) || []);
};

const batchProductReviewCounts = async (productIds: readonly string[]): Promise<number[]> => {
  const products = await Product.find({ _id: { $in: productIds } }, { totalReviews: 1 });
  const countMap = new Map(products.map((p) => [p._id.toString(), p.totalReviews]));
  return productIds.map((id) => countMap.get(id) || 0);
};

const batchUserOrderCounts = async (userIds: readonly string[]): Promise<number[]> => {
  const counts = await Order.aggregate([
    { $match: { user: { $in: userIds.map((id) => new Types.ObjectId(id)) } } },
    { $group: { _id: '$user', count: { $sum: 1 } } },
  ]);
  const countMap = new Map(counts.map((c) => [c._id.toString(), c.count]));
  return userIds.map((id) => countMap.get(id) || 0);
};

export interface DataLoaders {
  userLoader: DataLoader<string, IUser | null>;
  productLoader: DataLoader<string, IProduct | null>;
  productBySlugLoader: DataLoader<string, IProduct | null>;
  categoryLoader: DataLoader<string, ICategory | null>;
  categoryBySlugLoader: DataLoader<string, ICategory | null>;
  orderLoader: DataLoader<string, IOrder | null>;
  orderByNumberLoader: DataLoader<string, IOrder | null>;
  childCategoriesLoader: DataLoader<string, ICategory[]>;
  productsByCategoryLoader: DataLoader<string, IProduct[]>;
  productReviewCountLoader: DataLoader<string, number>;
  userOrderCountLoader: DataLoader<string, number>;
}

export const createDataLoaders = (): DataLoaders => ({
  userLoader: new DataLoader(batchUsers, { cacheKeyFn: (key) => key.toString() }),
  productLoader: new DataLoader(batchProducts, { cacheKeyFn: (key) => key.toString() }),
  productBySlugLoader: new DataLoader(batchProductsBySlug),
  categoryLoader: new DataLoader(batchCategories, { cacheKeyFn: (key) => key.toString() }),
  categoryBySlugLoader: new DataLoader(batchCategoriesBySlug),
  orderLoader: new DataLoader(batchOrders, { cacheKeyFn: (key) => key.toString() }),
  orderByNumberLoader: new DataLoader(batchOrdersByNumber),
  childCategoriesLoader: new DataLoader(batchChildCategories, { cacheKeyFn: (key) => key.toString() }),
  productsByCategoryLoader: new DataLoader(batchProductsByCategory, { cacheKeyFn: (key) => key.toString() }),
  productReviewCountLoader: new DataLoader(batchProductReviewCounts, { cacheKeyFn: (key) => key.toString() }),
  userOrderCountLoader: new DataLoader(batchUserOrderCounts, { cacheKeyFn: (key) => key.toString() }),
});

let globalLoaders: DataLoaders | null = null;

export const getGlobalLoaders = (): DataLoaders => {
  if (!globalLoaders) {
    globalLoaders = createDataLoaders();
  }
  return globalLoaders;
};

export const clearGlobalLoaders = (): void => {
  globalLoaders = null;
};

export default createDataLoaders;
