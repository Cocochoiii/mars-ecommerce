import mongoose, { Document, Schema, Model } from 'mongoose';

export interface IProductVariant {
  _id?: mongoose.Types.ObjectId;
  sku: string;
  name: string;
  price: number;
  compareAtPrice?: number;
  quantity: number;
  attributes: Map<string, string>;
  images: string[];
  isActive: boolean;
}

export interface IProductReview {
  _id?: mongoose.Types.ObjectId;
  user: mongoose.Types.ObjectId;
  rating: number;
  title?: string;
  comment: string;
  isVerifiedPurchase: boolean;
  helpfulVotes: number;
  createdAt: Date;
  updatedAt: Date;
}

export interface IProduct extends Document {
  _id: mongoose.Types.ObjectId;
  name: string;
  slug: string;
  description: string;
  shortDescription?: string;
  sku: string;
  price: number;
  compareAtPrice?: number;
  costPrice?: number;
  quantity: number;
  lowStockThreshold: number;
  category: mongoose.Types.ObjectId;
  subcategory?: mongoose.Types.ObjectId;
  brand?: string;
  vendor?: mongoose.Types.ObjectId;
  tags: string[];
  images: string[];
  thumbnail?: string;
  variants: IProductVariant[];
  attributes: Map<string, string>;
  specifications: Map<string, string>;
  reviews: IProductReview[];
  averageRating: number;
  totalReviews: number;
  totalSold: number;
  viewCount: number;
  isActive: boolean;
  isFeatured: boolean;
  isDigital: boolean;
  weight?: number;
  dimensions?: {
    length: number;
    width: number;
    height: number;
  };
  seoTitle?: string;
  seoDescription?: string;
  createdAt: Date;
  updatedAt: Date;

  calculateAverageRating(): number;
  isInStock(): boolean;
  getEffectivePrice(): number;
}

interface IProductModel extends Model<IProduct> {
  findBySlug(slug: string): Promise<IProduct | null>;
  searchProducts(query: string, filters?: Record<string, unknown>, options?: { limit?: number; skip?: number }): Promise<IProduct[]>;
}

const variantSchema = new Schema<IProductVariant>({
  sku: { type: String, required: true, trim: true },
  name: { type: String, required: true, trim: true },
  price: { type: Number, required: true, min: 0 },
  compareAtPrice: { type: Number, min: 0 },
  quantity: { type: Number, required: true, min: 0, default: 0 },
  attributes: { type: Map, of: String, default: new Map() },
  images: [{ type: String }],
  isActive: { type: Boolean, default: true },
});

const reviewSchema = new Schema<IProductReview>(
  {
    user: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    rating: { type: Number, required: true, min: 1, max: 5 },
    title: { type: String, trim: true, maxlength: 100 },
    comment: { type: String, required: true, trim: true, maxlength: 2000 },
    isVerifiedPurchase: { type: Boolean, default: false },
    helpfulVotes: { type: Number, default: 0 },
  },
  { timestamps: true }
);

const productSchema = new Schema<IProduct, IProductModel>(
  {
    name: {
      type: String,
      required: [true, 'Product name is required'],
      trim: true,
      maxlength: [200, 'Product name cannot exceed 200 characters'],
    },
    slug: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },
    description: {
      type: String,
      required: [true, 'Product description is required'],
      maxlength: [10000, 'Description cannot exceed 10000 characters'],
    },
    shortDescription: {
      type: String,
      maxlength: [500, 'Short description cannot exceed 500 characters'],
    },
    sku: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      uppercase: true,
    },
    price: {
      type: Number,
      required: [true, 'Price is required'],
      min: [0, 'Price cannot be negative'],
    },
    compareAtPrice: { type: Number, min: 0 },
    costPrice: { type: Number, min: 0, select: false },
    quantity: { type: Number, required: true, min: 0, default: 0 },
    lowStockThreshold: { type: Number, default: 10, min: 0 },
    category: { type: Schema.Types.ObjectId, ref: 'Category', required: true },
    subcategory: { type: Schema.Types.ObjectId, ref: 'Category' },
    brand: { type: String, trim: true },
    vendor: { type: Schema.Types.ObjectId, ref: 'User' },
    tags: [{ type: String, trim: true, lowercase: true }],
    images: [{ type: String }],
    thumbnail: { type: String },
    variants: [variantSchema],
    attributes: { type: Map, of: String, default: new Map() },
    specifications: { type: Map, of: String, default: new Map() },
    reviews: [reviewSchema],
    averageRating: { type: Number, default: 0, min: 0, max: 5 },
    totalReviews: { type: Number, default: 0 },
    totalSold: { type: Number, default: 0 },
    viewCount: { type: Number, default: 0 },
    isActive: { type: Boolean, default: true },
    isFeatured: { type: Boolean, default: false },
    isDigital: { type: Boolean, default: false },
    weight: { type: Number, min: 0 },
    dimensions: {
      length: { type: Number, min: 0 },
      width: { type: Number, min: 0 },
      height: { type: Number, min: 0 },
    },
    seoTitle: { type: String, maxlength: 70 },
    seoDescription: { type: String, maxlength: 160 },
  },
  {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  }
);

productSchema.index({ slug: 1 });
productSchema.index({ sku: 1 });
productSchema.index({ name: 'text', description: 'text', tags: 'text' });
productSchema.index({ category: 1, subcategory: 1 });
productSchema.index({ price: 1 });
productSchema.index({ averageRating: -1 });
productSchema.index({ totalSold: -1 });
productSchema.index({ createdAt: -1 });
productSchema.index({ isActive: 1, isFeatured: 1 });
productSchema.index({ vendor: 1 });
productSchema.index({ brand: 1 });
productSchema.index({ tags: 1 });

productSchema.virtual('discountPercentage').get(function (this: IProduct) {
  if (this.compareAtPrice && this.compareAtPrice > this.price) {
    return Math.round(((this.compareAtPrice - this.price) / this.compareAtPrice) * 100);
  }
  return 0;
});

productSchema.virtual('stockStatus').get(function (this: IProduct) {
  if (this.quantity === 0) return 'out_of_stock';
  if (this.quantity <= this.lowStockThreshold) return 'low_stock';
  return 'in_stock';
});

productSchema.pre('save', function (next) {
  if (this.isModified('name') && !this.slug) {
    this.slug = this.name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)/g, '');
  }
  next();
});

productSchema.pre('save', function (next) {
  if (this.reviews && this.reviews.length > 0) {
    const totalRating = this.reviews.reduce((sum, review) => sum + review.rating, 0);
    this.averageRating = Math.round((totalRating / this.reviews.length) * 10) / 10;
    this.totalReviews = this.reviews.length;
  }
  next();
});

productSchema.methods.calculateAverageRating = function (): number {
  if (this.reviews.length === 0) return 0;
  const sum = this.reviews.reduce((acc: number, review: IProductReview) => acc + review.rating, 0);
  return Math.round((sum / this.reviews.length) * 10) / 10;
};

productSchema.methods.isInStock = function (): boolean {
  return this.quantity > 0;
};

productSchema.methods.getEffectivePrice = function (): number {
  return this.price;
};

productSchema.statics.findBySlug = async function (slug: string): Promise<IProduct | null> {
  return this.findOne({ slug, isActive: true }).populate('category subcategory vendor');
};

productSchema.statics.searchProducts = async function (
  query: string,
  filters: Record<string, unknown> = {},
  options: { limit?: number; skip?: number } = {}
): Promise<IProduct[]> {
  const searchQuery: Record<string, unknown> = {
    $text: { $search: query },
    isActive: true,
    ...filters,
  };

  let queryBuilder = this.find(searchQuery, { score: { $meta: 'textScore' } })
    .sort({ score: { $meta: 'textScore' } })
    .populate('category');

  if (options.skip) queryBuilder = queryBuilder.skip(options.skip);
  if (options.limit) queryBuilder = queryBuilder.limit(options.limit);

  return queryBuilder.exec();
};

const Product = mongoose.model<IProduct, IProductModel>('Product', productSchema);

export default Product;
