import { z } from 'zod';
import { ValidationError } from '../utils/errors';

export const emailSchema = z.string().email('Invalid email format');

export const passwordSchema = z
  .string()
  .min(8, 'Password must be at least 8 characters')
  .regex(/[A-Z]/, 'Password must contain at least one uppercase letter')
  .regex(/[a-z]/, 'Password must contain at least one lowercase letter')
  .regex(/[0-9]/, 'Password must contain at least one number');

export const phoneSchema = z.string().regex(/^\+?[1-9]\d{1,14}$/, 'Invalid phone number');

export const registerInputSchema = z.object({
  email: emailSchema,
  password: passwordSchema,
  firstName: z.string().min(1, 'First name is required').max(50),
  lastName: z.string().min(1, 'Last name is required').max(50),
  phone: phoneSchema.optional(),
});

export const loginInputSchema = z.object({
  email: emailSchema,
  password: z.string().min(1, 'Password is required'),
});

export const updateProfileInputSchema = z.object({
  firstName: z.string().min(1).max(50).optional(),
  lastName: z.string().min(1).max(50).optional(),
  phone: phoneSchema.optional().nullable(),
  avatar: z.string().url('Invalid avatar URL').optional().nullable(),
});

export const addressInputSchema = z.object({
  type: z.enum(['shipping', 'billing']),
  isDefault: z.boolean().optional(),
  street: z.string().min(1, 'Street is required'),
  city: z.string().min(1, 'City is required'),
  state: z.string().min(1, 'State is required'),
  country: z.string().min(1, 'Country is required'),
  postalCode: z.string().min(1, 'Postal code is required'),
});

export const productInputSchema = z.object({
  name: z.string().min(1, 'Name is required').max(200),
  description: z.string().min(1, 'Description is required').max(10000),
  shortDescription: z.string().max(500).optional(),
  sku: z.string().min(1, 'SKU is required'),
  price: z.number().min(0, 'Price cannot be negative'),
  compareAtPrice: z.number().min(0).optional(),
  quantity: z.number().int().min(0).default(0),
  category: z.string().min(1, 'Category is required'),
  subcategory: z.string().optional(),
  brand: z.string().optional(),
  tags: z.array(z.string()).optional(),
  images: z.array(z.string().url()).optional(),
  isActive: z.boolean().optional(),
  isFeatured: z.boolean().optional(),
});

export const updateProductInputSchema = productInputSchema.partial();

export const categoryInputSchema = z.object({
  name: z.string().min(1, 'Name is required').max(100),
  description: z.string().max(1000).optional(),
  image: z.string().url().optional(),
  parent: z.string().optional().nullable(),
  order: z.number().int().min(0).optional(),
  isActive: z.boolean().optional(),
  isFeatured: z.boolean().optional(),
});

export const cartItemInputSchema = z.object({
  productId: z.string().min(1, 'Product ID is required'),
  variantId: z.string().optional(),
  quantity: z.number().int().min(1, 'Quantity must be at least 1'),
});

export const updateCartItemInputSchema = z.object({
  productId: z.string().min(1, 'Product ID is required'),
  variantId: z.string().optional(),
  quantity: z.number().int().min(0),
});

export const shippingAddressInputSchema = z.object({
  firstName: z.string().min(1, 'First name is required'),
  lastName: z.string().min(1, 'Last name is required'),
  street: z.string().min(1, 'Street is required'),
  city: z.string().min(1, 'City is required'),
  state: z.string().min(1, 'State is required'),
  country: z.string().min(1, 'Country is required'),
  postalCode: z.string().min(1, 'Postal code is required'),
  phone: phoneSchema.optional(),
});

export const orderInputSchema = z.object({
  shippingAddress: shippingAddressInputSchema,
  billingAddress: shippingAddressInputSchema.optional(),
  paymentMethod: z.enum(['credit_card', 'paypal', 'stripe', 'cod']),
  couponCode: z.string().optional(),
  notes: z.string().max(500).optional(),
});

export const reviewInputSchema = z.object({
  productId: z.string().min(1, 'Product ID is required'),
  rating: z.number().int().min(1).max(5),
  title: z.string().max(100).optional(),
  comment: z.string().min(1, 'Comment is required').max(2000),
});

export const paginationInputSchema = z.object({
  page: z.number().int().min(1).default(1),
  limit: z.number().int().min(1).max(100).default(20),
  sortBy: z.string().optional(),
  sortOrder: z.enum(['asc', 'desc']).optional(),
});

export const productFilterSchema = z.object({
  category: z.string().optional(),
  subcategory: z.string().optional(),
  brand: z.string().optional(),
  minPrice: z.number().min(0).optional(),
  maxPrice: z.number().min(0).optional(),
  inStock: z.boolean().optional(),
  isFeatured: z.boolean().optional(),
  tags: z.array(z.string()).optional(),
  search: z.string().optional(),
});

export function validate<T>(schema: z.ZodSchema<T>, data: unknown): T {
  const result = schema.safeParse(data);

  if (!result.success) {
    const errors: Record<string, string> = {};
    result.error.errors.forEach((err) => {
      const path = err.path.join('.');
      errors[path] = err.message;
    });
    throw new ValidationError(errors);
  }

  return result.data;
}

export function validatePartial<T>(schema: z.ZodSchema<T>, data: unknown): Partial<T> {
  return validate(schema.partial() as z.ZodSchema<Partial<T>>, data);
}

export default {
  validate,
  validatePartial,
  registerInputSchema,
  loginInputSchema,
  updateProfileInputSchema,
  addressInputSchema,
  productInputSchema,
  updateProductInputSchema,
  categoryInputSchema,
  cartItemInputSchema,
  updateCartItemInputSchema,
  orderInputSchema,
  reviewInputSchema,
  paginationInputSchema,
  productFilterSchema,
};
