import mongoose, { Document, Schema, Model } from 'mongoose';

export interface ICartItem {
  _id?: mongoose.Types.ObjectId;
  product: mongoose.Types.ObjectId;
  variant?: mongoose.Types.ObjectId;
  quantity: number;
  price: number;
  addedAt: Date;
}

export interface ICart extends Document {
  _id: mongoose.Types.ObjectId;
  user?: mongoose.Types.ObjectId;
  sessionId?: string;
  items: ICartItem[];
  couponCode?: string;
  discount: number;
  subtotal: number;
  total: number;
  expiresAt?: Date;
  createdAt: Date;
  updatedAt: Date;

  addItem(productId: mongoose.Types.ObjectId, quantity: number, price: number, variantId?: mongoose.Types.ObjectId): void;
  removeItem(productId: mongoose.Types.ObjectId, variantId?: mongoose.Types.ObjectId): void;
  updateQuantity(productId: mongoose.Types.ObjectId, quantity: number, variantId?: mongoose.Types.ObjectId): void;
  calculateTotals(): void;
  clear(): void;
}

interface ICartModel extends Model<ICart> {
  findByUser(userId: mongoose.Types.ObjectId): Promise<ICart | null>;
  findBySession(sessionId: string): Promise<ICart | null>;
  findOrCreate(userId?: mongoose.Types.ObjectId, sessionId?: string): Promise<ICart>;
  mergeCarts(userId: mongoose.Types.ObjectId, sessionId: string): Promise<ICart | null>;
}

const cartItemSchema = new Schema<ICartItem>({
  product: { type: Schema.Types.ObjectId, ref: 'Product', required: true },
  variant: { type: Schema.Types.ObjectId },
  quantity: { type: Number, required: true, min: 1, default: 1 },
  price: { type: Number, required: true, min: 0 },
  addedAt: { type: Date, default: Date.now },
});

const cartSchema = new Schema<ICart, ICartModel>(
  {
    user: { type: Schema.Types.ObjectId, ref: 'User', sparse: true },
    sessionId: { type: String, sparse: true },
    items: [cartItemSchema],
    couponCode: String,
    discount: { type: Number, default: 0, min: 0 },
    subtotal: { type: Number, default: 0, min: 0 },
    total: { type: Number, default: 0, min: 0 },
    expiresAt: { type: Date },
  },
  {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  }
);

cartSchema.index({ user: 1 }, { sparse: true });
cartSchema.index({ sessionId: 1 }, { sparse: true });
cartSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

cartSchema.virtual('itemCount').get(function (this: ICart) {
  return this.items.reduce((sum, item) => sum + item.quantity, 0);
});

cartSchema.methods.addItem = function (
  productId: mongoose.Types.ObjectId,
  quantity: number,
  price: number,
  variantId?: mongoose.Types.ObjectId
): void {
  const existingIndex = this.items.findIndex(
    (item: ICartItem) =>
      item.product.toString() === productId.toString() &&
      (variantId ? item.variant?.toString() === variantId.toString() : !item.variant)
  );

  if (existingIndex > -1) {
    this.items[existingIndex].quantity += quantity;
  } else {
    this.items.push({
      product: productId,
      variant: variantId,
      quantity,
      price,
      addedAt: new Date(),
    });
  }

  this.calculateTotals();
};

cartSchema.methods.removeItem = function (
  productId: mongoose.Types.ObjectId,
  variantId?: mongoose.Types.ObjectId
): void {
  this.items = this.items.filter(
    (item: ICartItem) =>
      !(
        item.product.toString() === productId.toString() &&
        (variantId ? item.variant?.toString() === variantId.toString() : !item.variant)
      )
  );

  this.calculateTotals();
};

cartSchema.methods.updateQuantity = function (
  productId: mongoose.Types.ObjectId,
  quantity: number,
  variantId?: mongoose.Types.ObjectId
): void {
  const item = this.items.find(
    (i: ICartItem) =>
      i.product.toString() === productId.toString() &&
      (variantId ? i.variant?.toString() === variantId.toString() : !i.variant)
  );

  if (item) {
    if (quantity <= 0) {
      this.removeItem(productId, variantId);
    } else {
      item.quantity = quantity;
      this.calculateTotals();
    }
  }
};

cartSchema.methods.calculateTotals = function (): void {
  this.subtotal = this.items.reduce(
    (sum: number, item: ICartItem) => sum + item.price * item.quantity,
    0
  );
  this.total = this.subtotal - this.discount;
  if (this.total < 0) this.total = 0;
};

cartSchema.methods.clear = function (): void {
  this.items = [];
  this.couponCode = undefined;
  this.discount = 0;
  this.subtotal = 0;
  this.total = 0;
};

cartSchema.statics.findByUser = async function (userId: mongoose.Types.ObjectId): Promise<ICart | null> {
  return this.findOne({ user: userId }).populate('items.product', 'name slug price images quantity');
};

cartSchema.statics.findBySession = async function (sessionId: string): Promise<ICart | null> {
  return this.findOne({ sessionId, user: { $exists: false } }).populate(
    'items.product',
    'name slug price images quantity'
  );
};

cartSchema.statics.findOrCreate = async function (
  userId?: mongoose.Types.ObjectId,
  sessionId?: string
): Promise<ICart> {
  let cart: ICart | null = null;

  if (userId) {
    cart = await this.findOne({ user: userId });
  } else if (sessionId) {
    cart = await this.findOne({ sessionId, user: { $exists: false } });
  }

  if (!cart) {
    cart = new this({
      user: userId,
      sessionId: userId ? undefined : sessionId,
      items: [],
      expiresAt: userId ? undefined : new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
    });
    await cart.save();
  }

  return cart;
};

cartSchema.statics.mergeCarts = async function (
  userId: mongoose.Types.ObjectId,
  sessionId: string
): Promise<ICart | null> {
  const [userCart, sessionCart] = await Promise.all([
    this.findOne({ user: userId }),
    this.findOne({ sessionId, user: { $exists: false } }),
  ]);

  if (!sessionCart) {
    return userCart;
  }

  if (!userCart) {
    sessionCart.user = userId;
    sessionCart.sessionId = undefined;
    sessionCart.expiresAt = undefined;
    await sessionCart.save();
    return sessionCart;
  }

  for (const sessionItem of sessionCart.items) {
    const existingItem = userCart.items.find(
      (item: ICartItem) =>
        item.product.toString() === sessionItem.product.toString() &&
        (sessionItem.variant
          ? item.variant?.toString() === sessionItem.variant.toString()
          : !item.variant)
    );

    if (existingItem) {
      existingItem.quantity += sessionItem.quantity;
    } else {
      userCart.items.push(sessionItem);
    }
  }

  userCart.calculateTotals();
  await userCart.save();
  await sessionCart.deleteOne();

  return userCart;
};

const Cart = mongoose.model<ICart, ICartModel>('Cart', cartSchema);

export default Cart;
