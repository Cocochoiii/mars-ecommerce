import { Types } from 'mongoose';
import { GraphQLError } from 'graphql';
import User, { IUser } from '../models/User';
import Product, { IProduct } from '../models/Product';
import Category, { ICategory } from '../models/Category';
import Order, { IOrder } from '../models/Order';
import Cart, { ICart } from '../models/Cart';
import { generateAccessToken, generateRefreshToken, verifyRefreshToken } from '../middleware/auth';
import { cacheService } from '../services/CacheService';
import { eventEmitter } from '../patterns/Observer';
import { validate, registerInputSchema, loginInputSchema, updateProfileInputSchema } from '../services/ValidationService';
import { logger } from '../utils/logger';
import type { DataLoaders } from '../services/DataLoaderService';

interface Context {
  user?: IUser;
  loaders: DataLoaders;
  sessionId?: string;
}

interface PaginationInput {
  page?: number;
  limit?: number;
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
}

const paginate = <T>(items: T[], pageInfo: { page: number; limit: number; total: number }) => {
  const totalPages = Math.ceil(pageInfo.total / pageInfo.limit);
  return {
    edges: items,
    pageInfo: {
      hasNextPage: pageInfo.page < totalPages,
      hasPreviousPage: pageInfo.page > 1,
      totalPages,
      totalCount: pageInfo.total,
      currentPage: pageInfo.page,
    },
  };
};

const requireAuth = (user?: IUser): IUser => {
  if (!user) {
    throw new GraphQLError('Authentication required', {
      extensions: { code: 'UNAUTHENTICATED' },
    });
  }
  return user;
};

const requireAdmin = (user?: IUser): IUser => {
  const authUser = requireAuth(user);
  if (authUser.role !== 'admin') {
    throw new GraphQLError('Admin access required', {
      extensions: { code: 'FORBIDDEN' },
    });
  }
  return authUser;
};

const requireAdminOrVendor = (user?: IUser): IUser => {
  const authUser = requireAuth(user);
  if (!['admin', 'vendor'].includes(authUser.role)) {
    throw new GraphQLError('Admin or vendor access required', {
      extensions: { code: 'FORBIDDEN' },
    });
  }
  return authUser;
};

export const resolvers = {
  DateTime: {
    __parseValue(value: unknown): Date {
      return new Date(value as string | number);
    },
    __serialize(value: unknown): string {
      return (value as Date).toISOString();
    },
    __parseLiteral(ast: { kind: string; value: string }): Date | null {
      if (ast.kind === 'StringValue') {
        return new Date(ast.value);
      }
      return null;
    },
  },

  JSON: {
    __parseValue(value: unknown): unknown {
      return value;
    },
    __serialize(value: unknown): unknown {
      return value;
    },
    __parseLiteral(ast: unknown): unknown {
      return ast;
    },
  },

  Query: {
    me: async (_: unknown, __: unknown, { user }: Context) => {
      if (!user) return null;
      return User.findById(user._id);
    },

    user: async (_: unknown, { id }: { id: string }, { user, loaders }: Context) => {
      requireAdmin(user);
      return loaders.userLoader.load(id);
    },

    users: async (
      _: unknown,
      { pagination, role }: { pagination?: PaginationInput; role?: string },
      { user }: Context
    ) => {
      requireAdmin(user);
      const page = pagination?.page || 1;
      const limit = pagination?.limit || 20;
      const skip = (page - 1) * limit;

      const filter: Record<string, unknown> = {};
      if (role) filter.role = role;

      const [users, total] = await Promise.all([
        User.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit),
        User.countDocuments(filter),
      ]);

      return paginate(users, { page, limit, total });
    },

    product: async (
      _: unknown,
      { id, slug }: { id?: string; slug?: string },
      { loaders }: Context
    ) => {
      if (id) {
        return loaders.productLoader.load(id);
      }
      if (slug) {
        return loaders.productBySlugLoader.load(slug);
      }
      throw new GraphQLError('Product ID or slug required');
    },

    products: async (
      _: unknown,
      { filter, pagination }: { filter?: Record<string, unknown>; pagination?: PaginationInput }
    ) => {
      const page = pagination?.page || 1;
      const limit = pagination?.limit || 20;
      const skip = (page - 1) * limit;

      const query: Record<string, unknown> = { isActive: true };

      if (filter?.category) query.category = new Types.ObjectId(filter.category as string);
      if (filter?.subcategory) query.subcategory = new Types.ObjectId(filter.subcategory as string);
      if (filter?.brand) query.brand = filter.brand;
      if (filter?.inStock) query.quantity = { $gt: 0 };
      if (filter?.isFeatured) query.isFeatured = true;
      if (filter?.tags) query.tags = { $in: filter.tags };
      if (filter?.minPrice || filter?.maxPrice) {
        query.price = {};
        if (filter.minPrice) (query.price as Record<string, number>).$gte = filter.minPrice as number;
        if (filter.maxPrice) (query.price as Record<string, number>).$lte = filter.maxPrice as number;
      }

      const sortBy = pagination?.sortBy || 'createdAt';
      const sortOrder = pagination?.sortOrder === 'asc' ? 1 : -1;

      const [products, total] = await Promise.all([
        Product.find(query)
          .sort({ [sortBy]: sortOrder })
          .skip(skip)
          .limit(limit)
          .populate('category subcategory vendor'),
        Product.countDocuments(query),
      ]);

      return paginate(products, { page, limit, total });
    },

    featuredProducts: async (_: unknown, { limit }: { limit: number }) => {
      const cacheKey = `products:featured:${limit}`;
      return cacheService.getOrSet(
        cacheKey,
        async () => {
          return Product.find({ isActive: true, isFeatured: true })
            .sort({ createdAt: -1 })
            .limit(limit)
            .populate('category');
        },
        { ttl: 300 }
      );
    },

    relatedProducts: async (
      _: unknown,
      { productId, limit }: { productId: string; limit: number }
    ) => {
      const product = await Product.findById(productId);
      if (!product) return [];

      return Product.find({
        _id: { $ne: productId },
        category: product.category,
        isActive: true,
      })
        .sort({ averageRating: -1 })
        .limit(limit)
        .populate('category');
    },

    searchProducts: async (
      _: unknown,
      { query, pagination }: { query: string; pagination?: PaginationInput }
    ) => {
      const page = pagination?.page || 1;
      const limit = pagination?.limit || 20;
      const skip = (page - 1) * limit;

      const searchQuery = {
        $text: { $search: query },
        isActive: true,
      };

      const [products, total] = await Promise.all([
        Product.find(searchQuery, { score: { $meta: 'textScore' } })
          .sort({ score: { $meta: 'textScore' } })
          .skip(skip)
          .limit(limit)
          .populate('category'),
        Product.countDocuments(searchQuery),
      ]);

      return paginate(products, { page, limit, total });
    },

    category: async (
      _: unknown,
      { id, slug }: { id?: string; slug?: string },
      { loaders }: Context
    ) => {
      if (id) return loaders.categoryLoader.load(id);
      if (slug) return loaders.categoryBySlugLoader.load(slug);
      throw new GraphQLError('Category ID or slug required');
    },

    categories: async (
      _: unknown,
      { parentId, pagination }: { parentId?: string; pagination?: PaginationInput }
    ) => {
      const page = pagination?.page || 1;
      const limit = pagination?.limit || 20;
      const skip = (page - 1) * limit;

      const query: Record<string, unknown> = { isActive: true };
      if (parentId) {
        query.parent = new Types.ObjectId(parentId);
      } else {
        query.level = 0;
      }

      const [categories, total] = await Promise.all([
        Category.find(query).sort({ order: 1 }).skip(skip).limit(limit),
        Category.countDocuments(query),
      ]);

      return paginate(categories, { page, limit, total });
    },

    categoryTree: async () => {
      const cacheKey = 'categories:tree';
      return cacheService.getOrSet(
        cacheKey,
        async () => Category.getTree(),
        { ttl: 600 }
      );
    },

    order: async (
      _: unknown,
      { id, orderNumber }: { id?: string; orderNumber?: string },
      { user, loaders }: Context
    ) => {
      requireAuth(user);

      let order: IOrder | null = null;
      if (id) {
        order = await loaders.orderLoader.load(id);
      } else if (orderNumber) {
        order = await loaders.orderByNumberLoader.load(orderNumber);
      }

      if (!order) return null;

      if (user!.role !== 'admin' && order.user.toString() !== user!._id.toString()) {
        throw new GraphQLError('Not authorized to view this order', {
          extensions: { code: 'FORBIDDEN' },
        });
      }

      return order;
    },

    orders: async (
      _: unknown,
      { status, pagination }: { status?: string; pagination?: PaginationInput },
      { user }: Context
    ) => {
      requireAdmin(user);
      const page = pagination?.page || 1;
      const limit = pagination?.limit || 20;
      const skip = (page - 1) * limit;

      const query: Record<string, unknown> = {};
      if (status) query.status = status;

      const [orders, total] = await Promise.all([
        Order.find(query)
          .sort({ createdAt: -1 })
          .skip(skip)
          .limit(limit)
          .populate('user items.product'),
        Order.countDocuments(query),
      ]);

      return paginate(orders, { page, limit, total });
    },

    myOrders: async (
      _: unknown,
      { status, pagination }: { status?: string; pagination?: PaginationInput },
      { user }: Context
    ) => {
      requireAuth(user);
      const page = pagination?.page || 1;
      const limit = pagination?.limit || 20;
      const skip = (page - 1) * limit;

      const query: Record<string, unknown> = { user: user!._id };
      if (status) query.status = status;

      const [orders, total] = await Promise.all([
        Order.find(query)
          .sort({ createdAt: -1 })
          .skip(skip)
          .limit(limit)
          .populate('items.product'),
        Order.countDocuments(query),
      ]);

      return paginate(orders, { page, limit, total });
    },

    cart: async (_: unknown, __: unknown, { user, sessionId }: Context) => {
      if (user) {
        return Cart.findOrCreate(user._id);
      }
      if (sessionId) {
        return Cart.findOrCreate(undefined, sessionId);
      }
      return null;
    },

    dashboardStats: async (_: unknown, __: unknown, { user }: Context) => {
      requireAdmin(user);

      const cacheKey = 'admin:dashboard:stats';
      return cacheService.getOrSet(
        cacheKey,
        async () => {
          const [
            totalUsers,
            totalProducts,
            totalOrders,
            revenueResult,
            pendingOrders,
            lowStockProducts,
            recentOrders,
          ] = await Promise.all([
            User.countDocuments(),
            Product.countDocuments({ isActive: true }),
            Order.countDocuments(),
            Order.aggregate([
              { $match: { 'payment.status': 'paid' } },
              { $group: { _id: null, total: { $sum: '$total' } } },
            ]),
            Order.countDocuments({ status: 'pending' }),
            Product.countDocuments({ quantity: { $lte: 10 }, isActive: true }),
            Order.find().sort({ createdAt: -1 }).limit(5).populate('user'),
          ]);

          return {
            totalUsers,
            totalProducts,
            totalOrders,
            totalRevenue: revenueResult[0]?.total || 0,
            pendingOrders,
            lowStockProducts,
            recentOrders,
          };
        },
        { ttl: 60 }
      );
    },
  },

  Mutation: {
    register: async (_: unknown, { input }: { input: unknown }) => {
      const data = validate(registerInputSchema, input);

      const existingUser = await User.findByEmail(data.email);
      if (existingUser) {
        throw new GraphQLError('Email already registered', {
          extensions: { code: 'CONFLICT' },
        });
      }

      const user = await User.create(data);
      const accessToken = generateAccessToken(user);
      const refreshToken = generateRefreshToken(user);

      user.refreshTokens = [refreshToken];
      await user.save();

      eventEmitter.emit('user.registered', { id: user._id, email: user.email }, 'auth');

      return { user, accessToken, refreshToken };
    },

    login: async (_: unknown, { input }: { input: unknown }) => {
      const data = validate(loginInputSchema, input);

      const user = await User.findByEmail(data.email).select('+password');
      if (!user) {
        throw new GraphQLError('Invalid credentials', {
          extensions: { code: 'UNAUTHORIZED' },
        });
      }

      if (user.isLocked()) {
        throw new GraphQLError('Account is temporarily locked. Please try again later.', {
          extensions: { code: 'FORBIDDEN' },
        });
      }

      const isValid = await user.comparePassword(data.password);
      if (!isValid) {
        await user.incrementLoginAttempts();
        throw new GraphQLError('Invalid credentials', {
          extensions: { code: 'UNAUTHORIZED' },
        });
      }

      await user.resetLoginAttempts();

      const accessToken = generateAccessToken(user);
      const refreshToken = generateRefreshToken(user);

      user.refreshTokens = user.refreshTokens || [];
      user.refreshTokens.push(refreshToken);
      if (user.refreshTokens.length > 5) {
        user.refreshTokens = user.refreshTokens.slice(-5);
      }
      await user.save();

      eventEmitter.emit('user.logged_in', { id: user._id }, 'auth');

      return { user, accessToken, refreshToken };
    },

    refreshToken: async (_: unknown, { refreshToken }: { refreshToken: string }) => {
      const decoded = verifyRefreshToken(refreshToken);
      const user = await User.findById(decoded.userId).select('+refreshTokens');

      if (!user || !user.refreshTokens?.includes(refreshToken)) {
        throw new GraphQLError('Invalid refresh token', {
          extensions: { code: 'UNAUTHORIZED' },
        });
      }

      const newAccessToken = generateAccessToken(user);
      const newRefreshToken = generateRefreshToken(user);

      user.refreshTokens = user.refreshTokens.filter((t: string) => t !== refreshToken);
      user.refreshTokens.push(newRefreshToken);
      await user.save();

      return { accessToken: newAccessToken, refreshToken: newRefreshToken };
    },

    logout: async (_: unknown, __: unknown, { user }: Context) => {
      if (user) {
        await User.findByIdAndUpdate(user._id, { $set: { refreshTokens: [] } });
      }
      return true;
    },

    changePassword: async (
      _: unknown,
      { currentPassword, newPassword }: { currentPassword: string; newPassword: string },
      { user }: Context
    ) => {
      const authUser = requireAuth(user);
      const userWithPassword = await User.findById(authUser._id).select('+password');

      if (!userWithPassword) {
        throw new GraphQLError('User not found');
      }

      const isValid = await userWithPassword.comparePassword(currentPassword);
      if (!isValid) {
        throw new GraphQLError('Current password is incorrect', {
          extensions: { code: 'UNAUTHORIZED' },
        });
      }

      userWithPassword.password = newPassword;
      userWithPassword.refreshTokens = [];
      await userWithPassword.save();

      eventEmitter.emit('user.password_changed', { id: authUser._id }, 'auth');

      return true;
    },

    updateProfile: async (_: unknown, { input }: { input: unknown }, { user }: Context) => {
      const authUser = requireAuth(user);
      const data = validate(updateProfileInputSchema, input);

      const updated = await User.findByIdAndUpdate(authUser._id, { $set: data }, { new: true });

      if (!updated) {
        throw new GraphQLError('User not found');
      }

      await cacheService.invalidateUser(authUser._id.toString());
      eventEmitter.emit('user.updated', { id: authUser._id }, 'user');

      return updated;
    },

    addAddress: async (_: unknown, { input }: { input: unknown }, { user }: Context) => {
      const authUser = requireAuth(user);

      const address = input as { isDefault?: boolean };
      if (address.isDefault) {
        await User.updateOne(
          { _id: authUser._id },
          { $set: { 'addresses.$[].isDefault': false } }
        );
      }

      const updated = await User.findByIdAndUpdate(
        authUser._id,
        { $push: { addresses: input } },
        { new: true }
      );

      return updated;
    },

    updateAddress: async (
      _: unknown,
      { addressId, input }: { addressId: string; input: unknown },
      { user }: Context
    ) => {
      const authUser = requireAuth(user);
      const address = input as { isDefault?: boolean };

      if (address.isDefault) {
        await User.updateOne(
          { _id: authUser._id },
          { $set: { 'addresses.$[].isDefault': false } }
        );
      }

      const updateFields: Record<string, unknown> = {};
      Object.entries(input as Record<string, unknown>).forEach(([key, value]) => {
        updateFields[`addresses.$.${key}`] = value;
      });

      const updated = await User.findOneAndUpdate(
        { _id: authUser._id, 'addresses._id': addressId },
        { $set: updateFields },
        { new: true }
      );

      return updated;
    },

    deleteAddress: async (
      _: unknown,
      { addressId }: { addressId: string },
      { user }: Context
    ) => {
      const authUser = requireAuth(user);

      const updated = await User.findByIdAndUpdate(
        authUser._id,
        { $pull: { addresses: { _id: addressId } } },
        { new: true }
      );

      return updated;
    },

    createProduct: async (_: unknown, { input }: { input: unknown }, { user }: Context) => {
      const authUser = requireAdminOrVendor(user);

      const productData = input as Record<string, unknown>;
      if (authUser.role === 'vendor') {
        productData.vendor = authUser._id;
      }

      const product = await Product.create(productData);
      await cacheService.invalidateProduct(product._id.toString());

      eventEmitter.emit('product.created', { id: product._id }, 'product');

      return product.populate('category subcategory vendor');
    },

    updateProduct: async (
      _: unknown,
      { id, input }: { id: string; input: unknown },
      { user }: Context
    ) => {
      const authUser = requireAdminOrVendor(user);

      const product = await Product.findById(id);
      if (!product) {
        throw new GraphQLError('Product not found', { extensions: { code: 'NOT_FOUND' } });
      }

      if (authUser.role === 'vendor' && product.vendor?.toString() !== authUser._id.toString()) {
        throw new GraphQLError('Not authorized to update this product', {
          extensions: { code: 'FORBIDDEN' },
        });
      }

      const updated = await Product.findByIdAndUpdate(id, { $set: input }, { new: true }).populate(
        'category subcategory vendor'
      );

      await cacheService.invalidateProduct(id);
      eventEmitter.emit('product.updated', { id }, 'product');

      return updated;
    },

    deleteProduct: async (_: unknown, { id }: { id: string }, { user }: Context) => {
      const authUser = requireAdminOrVendor(user);

      const product = await Product.findById(id);
      if (!product) {
        throw new GraphQLError('Product not found', { extensions: { code: 'NOT_FOUND' } });
      }

      if (authUser.role === 'vendor' && product.vendor?.toString() !== authUser._id.toString()) {
        throw new GraphQLError('Not authorized to delete this product', {
          extensions: { code: 'FORBIDDEN' },
        });
      }

      await Product.findByIdAndDelete(id);
      await cacheService.invalidateProduct(id);

      eventEmitter.emit('product.deleted', { id }, 'product');

      return true;
    },

    addReview: async (_: unknown, { input }: { input: unknown }, { user }: Context) => {
      const authUser = requireAuth(user);
      const reviewInput = input as { productId: string; rating: number; title?: string; comment: string };

      const product = await Product.findById(reviewInput.productId);
      if (!product) {
        throw new GraphQLError('Product not found', { extensions: { code: 'NOT_FOUND' } });
      }

      const existingReview = product.reviews.find(
        (r) => r.user.toString() === authUser._id.toString()
      );
      if (existingReview) {
        throw new GraphQLError('You have already reviewed this product', {
          extensions: { code: 'CONFLICT' },
        });
      }

      const hasOrdered = await Order.exists({
        user: authUser._id,
        'items.product': reviewInput.productId,
        status: 'delivered',
      });

      product.reviews.push({
        user: authUser._id,
        rating: reviewInput.rating,
        title: reviewInput.title,
        comment: reviewInput.comment,
        isVerifiedPurchase: !!hasOrdered,
        helpfulVotes: 0,
        createdAt: new Date(),
        updatedAt: new Date(),
      });

      await product.save();
      await cacheService.invalidateProduct(reviewInput.productId);

      eventEmitter.emit('product.review_added', { productId: reviewInput.productId }, 'product');

      return product.populate('category subcategory vendor reviews.user');
    },

    createCategory: async (_: unknown, { input }: { input: unknown }, { user }: Context) => {
      requireAdmin(user);

      const category = await Category.create(input);
      await cacheService.deletePattern('categories:*');

      return category;
    },

    updateCategory: async (
      _: unknown,
      { id, input }: { id: string; input: unknown },
      { user }: Context
    ) => {
      requireAdmin(user);

      const updated = await Category.findByIdAndUpdate(id, { $set: input }, { new: true });
      if (!updated) {
        throw new GraphQLError('Category not found', { extensions: { code: 'NOT_FOUND' } });
      }

      await cacheService.invalidateCategory(id);

      return updated;
    },

    deleteCategory: async (_: unknown, { id }: { id: string }, { user }: Context) => {
      requireAdmin(user);

      const hasProducts = await Product.exists({ category: id });
      if (hasProducts) {
        throw new GraphQLError('Cannot delete category with products', {
          extensions: { code: 'CONFLICT' },
        });
      }

      const hasChildren = await Category.exists({ parent: id });
      if (hasChildren) {
        throw new GraphQLError('Cannot delete category with subcategories', {
          extensions: { code: 'CONFLICT' },
        });
      }

      await Category.findByIdAndDelete(id);
      await cacheService.invalidateCategory(id);

      return true;
    },

    addToCart: async (_: unknown, { input }: { input: unknown }, { user, sessionId }: Context) => {
      const cartInput = input as { productId: string; variantId?: string; quantity: number };
      const product = await Product.findById(cartInput.productId);
      if (!product || !product.isActive) {
        throw new GraphQLError('Product not found', { extensions: { code: 'NOT_FOUND' } });
      }

      if (product.quantity < cartInput.quantity) {
        throw new GraphQLError('Not enough stock', { extensions: { code: 'BAD_USER_INPUT' } });
      }

      const cart = await Cart.findOrCreate(user?._id, sessionId);

      cart.addItem(
        new Types.ObjectId(cartInput.productId),
        cartInput.quantity,
        product.price,
        cartInput.variantId ? new Types.ObjectId(cartInput.variantId) : undefined
      );

      await cart.save();
      await cacheService.invalidateCart(user?._id.toString(), sessionId);

      eventEmitter.emit('cart.item_added', { productId: cartInput.productId }, 'cart');

      return cart.populate('items.product');
    },

    updateCartItem: async (_: unknown, { input }: { input: unknown }, { user, sessionId }: Context) => {
      const cartInput = input as { productId: string; variantId?: string; quantity: number };
      const cart = await Cart.findOrCreate(user?._id, sessionId);

      cart.updateQuantity(
        new Types.ObjectId(cartInput.productId),
        cartInput.quantity,
        cartInput.variantId ? new Types.ObjectId(cartInput.variantId) : undefined
      );

      await cart.save();
      await cacheService.invalidateCart(user?._id.toString(), sessionId);

      return cart.populate('items.product');
    },

    removeFromCart: async (
      _: unknown,
      { productId, variantId }: { productId: string; variantId?: string },
      { user, sessionId }: Context
    ) => {
      const cart = await Cart.findOrCreate(user?._id, sessionId);

      cart.removeItem(
        new Types.ObjectId(productId),
        variantId ? new Types.ObjectId(variantId) : undefined
      );

      await cart.save();
      await cacheService.invalidateCart(user?._id.toString(), sessionId);

      eventEmitter.emit('cart.item_removed', { productId }, 'cart');

      return cart.populate('items.product');
    },

    clearCart: async (_: unknown, __: unknown, { user, sessionId }: Context) => {
      const cart = await Cart.findOrCreate(user?._id, sessionId);

      cart.clear();
      await cart.save();
      await cacheService.invalidateCart(user?._id.toString(), sessionId);

      eventEmitter.emit('cart.cleared', {}, 'cart');

      return cart;
    },

    applyCoupon: async (_: unknown, { code }: { code: string }, { user, sessionId }: Context) => {
      const cart = await Cart.findOrCreate(user?._id, sessionId);

      cart.couponCode = code;
      cart.discount = cart.subtotal * 0.1;
      cart.calculateTotals();
      await cart.save();

      return cart.populate('items.product');
    },

    removeCoupon: async (_: unknown, __: unknown, { user, sessionId }: Context) => {
      const cart = await Cart.findOrCreate(user?._id, sessionId);

      cart.couponCode = undefined;
      cart.discount = 0;
      cart.calculateTotals();
      await cart.save();

      return cart.populate('items.product');
    },

    createOrder: async (_: unknown, { input }: { input: unknown }, { user, sessionId }: Context) => {
      const authUser = requireAuth(user);
      const orderInput = input as {
        shippingAddress: Record<string, unknown>;
        billingAddress?: Record<string, unknown>;
        paymentMethod: string;
        couponCode?: string;
        notes?: string;
      };

      const cart = await Cart.findByUser(authUser._id);
      if (!cart || cart.items.length === 0) {
        throw new GraphQLError('Cart is empty', { extensions: { code: 'BAD_USER_INPUT' } });
      }

      for (const item of cart.items) {
        const product = await Product.findById(item.product);
        if (!product || product.quantity < item.quantity) {
          throw new GraphQLError(`Product ${product?.name || 'Unknown'} is out of stock`, {
            extensions: { code: 'BAD_USER_INPUT' },
          });
        }
      }

      const orderNumber = await Order.generateOrderNumber();

      const orderItems = cart.items.map((item) => ({
        product: item.product,
        variant: item.variant,
        name: (item.product as unknown as IProduct).name || 'Product',
        sku: (item.product as unknown as IProduct).sku || 'SKU',
        price: item.price,
        quantity: item.quantity,
        total: item.price * item.quantity,
      }));

      const order = await Order.create({
        orderNumber,
        user: authUser._id,
        items: orderItems,
        shippingAddress: orderInput.shippingAddress,
        billingAddress: orderInput.billingAddress,
        payment: {
          method: orderInput.paymentMethod,
          status: 'pending',
          amount: cart.total,
        },
        subtotal: cart.subtotal,
        discount: cart.discount,
        total: cart.total,
        couponCode: cart.couponCode,
        notes: orderInput.notes,
      });

      for (const item of cart.items) {
        await Product.findByIdAndUpdate(item.product, {
          $inc: { quantity: -item.quantity, totalSold: item.quantity },
        });
      }

      cart.clear();
      await cart.save();

      await cacheService.invalidateCart(authUser._id.toString(), sessionId);

      eventEmitter.emit('order.created', { id: order._id, orderNumber }, 'order');

      return order.populate('user items.product');
    },

    updateOrderStatus: async (
      _: unknown,
      { id, input }: { id: string; input: unknown },
      { user }: Context
    ) => {
      const authUser = requireAdmin(user);
      const statusInput = input as {
        status: string;
        note?: string;
        trackingNumber?: string;
        carrier?: string;
        estimatedDelivery?: string;
      };

      const order = await Order.findById(id);
      if (!order) {
        throw new GraphQLError('Order not found', { extensions: { code: 'NOT_FOUND' } });
      }

      order.status = statusInput.status as IOrder['status'];
      if (statusInput.trackingNumber) order.trackingNumber = statusInput.trackingNumber;
      if (statusInput.carrier) order.carrier = statusInput.carrier;
      if (statusInput.estimatedDelivery) order.estimatedDelivery = new Date(statusInput.estimatedDelivery);
      if (statusInput.status === 'delivered') order.deliveredAt = new Date();

      order.addTimelineEntry(statusInput.status, statusInput.note, authUser._id);
      await order.save();

      eventEmitter.emit(`order.${statusInput.status}`, { id: order._id }, 'order');

      return order.populate('user items.product');
    },

    cancelOrder: async (
      _: unknown,
      { id, reason }: { id: string; reason?: string },
      { user }: Context
    ) => {
      const authUser = requireAuth(user);

      const order = await Order.findById(id);
      if (!order) {
        throw new GraphQLError('Order not found', { extensions: { code: 'NOT_FOUND' } });
      }

      if (authUser.role !== 'admin' && order.user.toString() !== authUser._id.toString()) {
        throw new GraphQLError('Not authorized', { extensions: { code: 'FORBIDDEN' } });
      }

      if (!['pending', 'confirmed'].includes(order.status)) {
        throw new GraphQLError('Order cannot be cancelled', { extensions: { code: 'BAD_USER_INPUT' } });
      }

      order.status = 'cancelled';
      order.addTimelineEntry('cancelled', reason || 'Order cancelled by user', authUser._id);

      for (const item of order.items) {
        await Product.findByIdAndUpdate(item.product, {
          $inc: { quantity: item.quantity, totalSold: -item.quantity },
        });
      }

      await order.save();

      eventEmitter.emit('order.cancelled', { id: order._id }, 'order');

      return order.populate('user items.product');
    },

    addToWishlist: async (_: unknown, { productId }: { productId: string }, { user }: Context) => {
      const authUser = requireAuth(user);

      const product = await Product.findById(productId);
      if (!product) {
        throw new GraphQLError('Product not found', { extensions: { code: 'NOT_FOUND' } });
      }

      const updated = await User.findByIdAndUpdate(
        authUser._id,
        { $addToSet: { wishlist: productId } },
        { new: true }
      ).populate('wishlist');

      return updated;
    },

    removeFromWishlist: async (_: unknown, { productId }: { productId: string }, { user }: Context) => {
      const authUser = requireAuth(user);

      const updated = await User.findByIdAndUpdate(
        authUser._id,
        { $pull: { wishlist: productId } },
        { new: true }
      ).populate('wishlist');

      return updated;
    },
  },

  User: {
    fullName: (parent: IUser) => parent.fullName(),
    orderCount: async (parent: IUser, _: unknown, { loaders }: Context) => {
      return loaders.userOrderCountLoader.load(parent._id.toString());
    },
    wishlist: async (parent: IUser, _: unknown, { loaders }: Context) => {
      if (!parent.wishlist?.length) return [];
      return Promise.all(parent.wishlist.map((id) => loaders.productLoader.load(id.toString())));
    },
  },

  Product: {
    category: async (parent: IProduct, _: unknown, { loaders }: Context) => {
      if (!parent.category) return null;
      if (typeof parent.category === 'object' && '_id' in parent.category) return parent.category;
      return loaders.categoryLoader.load(parent.category.toString());
    },
    subcategory: async (parent: IProduct, _: unknown, { loaders }: Context) => {
      if (!parent.subcategory) return null;
      if (typeof parent.subcategory === 'object' && '_id' in parent.subcategory) return parent.subcategory;
      return loaders.categoryLoader.load(parent.subcategory.toString());
    },
    vendor: async (parent: IProduct, _: unknown, { loaders }: Context) => {
      if (!parent.vendor) return null;
      if (typeof parent.vendor === 'object' && '_id' in parent.vendor) return parent.vendor;
      return loaders.userLoader.load(parent.vendor.toString());
    },
    stockStatus: (parent: IProduct) => {
      if (parent.quantity === 0) return 'out_of_stock';
      if (parent.quantity <= parent.lowStockThreshold) return 'low_stock';
      return 'in_stock';
    },
    discountPercentage: (parent: IProduct) => {
      if (parent.compareAtPrice && parent.compareAtPrice > parent.price) {
        return Math.round(((parent.compareAtPrice - parent.price) / parent.compareAtPrice) * 100);
      }
      return 0;
    },
  },

  Category: {
    parent: async (parent: ICategory, _: unknown, { loaders }: Context) => {
      if (!parent.parent) return null;
      return loaders.categoryLoader.load(parent.parent.toString());
    },
    children: async (parent: ICategory, _: unknown, { loaders }: Context) => {
      return loaders.childCategoriesLoader.load(parent._id.toString());
    },
    ancestors: async (parent: ICategory, _: unknown, { loaders }: Context) => {
      if (!parent.ancestors?.length) return [];
      return Promise.all(parent.ancestors.map((id) => loaders.categoryLoader.load(id.toString())));
    },
  },

  Order: {
    user: async (parent: IOrder, _: unknown, { loaders }: Context) => {
      if (typeof parent.user === 'object' && '_id' in parent.user) return parent.user;
      return loaders.userLoader.load(parent.user.toString());
    },
  },

  OrderItem: {
    product: async (parent: { product: Types.ObjectId | IProduct }, _: unknown, { loaders }: Context) => {
      if (typeof parent.product === 'object' && '_id' in parent.product) return parent.product;
      return loaders.productLoader.load(parent.product.toString());
    },
  },

  CartItem: {
    product: async (parent: { product: Types.ObjectId | IProduct }, _: unknown, { loaders }: Context) => {
      if (typeof parent.product === 'object' && '_id' in parent.product) return parent.product;
      return loaders.productLoader.load(parent.product.toString());
    },
    total: (parent: { price: number; quantity: number }) => parent.price * parent.quantity,
  },

  Review: {
    user: async (parent: { user: Types.ObjectId | IUser }, _: unknown, { loaders }: Context) => {
      if (typeof parent.user === 'object' && '_id' in parent.user) return parent.user;
      return loaders.userLoader.load(parent.user.toString());
    },
  },
};

export default resolvers;
