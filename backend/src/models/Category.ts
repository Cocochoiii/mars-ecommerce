import mongoose, { Document, Schema, Model } from 'mongoose';

export interface ICategory extends Document {
  _id: mongoose.Types.ObjectId;
  name: string;
  slug: string;
  description?: string;
  image?: string;
  parent?: mongoose.Types.ObjectId;
  ancestors: mongoose.Types.ObjectId[];
  level: number;
  order: number;
  isActive: boolean;
  isFeatured: boolean;
  productCount: number;
  seoTitle?: string;
  seoDescription?: string;
  createdAt: Date;
  updatedAt: Date;
}

interface ICategoryModel extends Model<ICategory> {
  findBySlug(slug: string): Promise<ICategory | null>;
  getTree(): Promise<ICategory[]>;
}

const categorySchema = new Schema<ICategory, ICategoryModel>(
  {
    name: {
      type: String,
      required: [true, 'Category name is required'],
      trim: true,
      maxlength: [100, 'Category name cannot exceed 100 characters'],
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
      maxlength: [1000, 'Description cannot exceed 1000 characters'],
    },
    image: String,
    parent: {
      type: Schema.Types.ObjectId,
      ref: 'Category',
      default: null,
    },
    ancestors: [{
      type: Schema.Types.ObjectId,
      ref: 'Category',
    }],
    level: { type: Number, default: 0 },
    order: { type: Number, default: 0 },
    isActive: { type: Boolean, default: true },
    isFeatured: { type: Boolean, default: false },
    productCount: { type: Number, default: 0 },
    seoTitle: { type: String, maxlength: 70 },
    seoDescription: { type: String, maxlength: 160 },
  },
  {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  }
);

categorySchema.index({ slug: 1 });
categorySchema.index({ parent: 1 });
categorySchema.index({ ancestors: 1 });
categorySchema.index({ level: 1, order: 1 });
categorySchema.index({ isActive: 1, isFeatured: 1 });

categorySchema.virtual('children', {
  ref: 'Category',
  localField: '_id',
  foreignField: 'parent',
});

categorySchema.pre('save', function (next) {
  if (this.isModified('name') && !this.slug) {
    this.slug = this.name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)/g, '');
  }
  next();
});

categorySchema.pre('save', async function (next) {
  if (this.isModified('parent')) {
    if (this.parent) {
      const parentCat = await mongoose.model('Category').findById(this.parent);
      if (parentCat) {
        this.ancestors = [...parentCat.ancestors, parentCat._id];
        this.level = parentCat.level + 1;
      }
    } else {
      this.ancestors = [];
      this.level = 0;
    }
  }
  next();
});

categorySchema.statics.findBySlug = async function (slug: string): Promise<ICategory | null> {
  return this.findOne({ slug, isActive: true });
};

categorySchema.statics.getTree = async function (): Promise<ICategory[]> {
  return this.find({ isActive: true, level: 0 })
    .sort({ order: 1 })
    .populate({
      path: 'children',
      match: { isActive: true },
      options: { sort: { order: 1 } },
      populate: {
        path: 'children',
        match: { isActive: true },
        options: { sort: { order: 1 } },
      },
    });
};

const Category = mongoose.model<ICategory, ICategoryModel>('Category', categorySchema);

export default Category;
