import mongoose, { Document, Schema, Model } from 'mongoose';

export interface IOrderItem {
  product: mongoose.Types.ObjectId;
  variant?: mongoose.Types.ObjectId;
  name: string;
  sku: string;
  price: number;
  quantity: number;
  total: number;
  image?: string;
}

export interface IShippingAddress {
  firstName: string;
  lastName: string;
  street: string;
  city: string;
  state: string;
  country: string;
  postalCode: string;
  phone?: string;
}

export interface IPaymentInfo {
  method: 'credit_card' | 'paypal' | 'stripe' | 'cod';
  transactionId?: string;
  status: 'pending' | 'paid' | 'failed' | 'refunded';
  paidAt?: Date;
  amount: number;
}

export interface IOrderTimeline {
  status: string;
  timestamp: Date;
  note?: string;
  updatedBy?: mongoose.Types.ObjectId;
}

export interface IOrder extends Document {
  _id: mongoose.Types.ObjectId;
  orderNumber: string;
  user: mongoose.Types.ObjectId;
  items: IOrderItem[];
  shippingAddress: IShippingAddress;
  billingAddress?: IShippingAddress;
  payment: IPaymentInfo;
  subtotal: number;
  shippingCost: number;
  tax: number;
  discount: number;
  total: number;
  couponCode?: string;
  status: 'pending' | 'confirmed' | 'processing' | 'shipped' | 'delivered' | 'cancelled' | 'refunded';
  timeline: IOrderTimeline[];
  trackingNumber?: string;
  carrier?: string;
  estimatedDelivery?: Date;
  deliveredAt?: Date;
  notes?: string;
  createdAt: Date;
  updatedAt: Date;

  addTimelineEntry(status: string, note?: string, updatedBy?: mongoose.Types.ObjectId): void;
}

interface IOrderModel extends Model<IOrder> {
  generateOrderNumber(): Promise<string>;
  findByOrderNumber(orderNumber: string): Promise<IOrder | null>;
}

const orderItemSchema = new Schema<IOrderItem>({
  product: { type: Schema.Types.ObjectId, ref: 'Product', required: true },
  variant: { type: Schema.Types.ObjectId },
  name: { type: String, required: true },
  sku: { type: String, required: true },
  price: { type: Number, required: true, min: 0 },
  quantity: { type: Number, required: true, min: 1 },
  total: { type: Number, required: true, min: 0 },
  image: String,
});

const shippingAddressSchema = new Schema<IShippingAddress>({
  firstName: { type: String, required: true, trim: true },
  lastName: { type: String, required: true, trim: true },
  street: { type: String, required: true, trim: true },
  city: { type: String, required: true, trim: true },
  state: { type: String, required: true, trim: true },
  country: { type: String, required: true, trim: true },
  postalCode: { type: String, required: true, trim: true },
  phone: { type: String, trim: true },
});

const paymentInfoSchema = new Schema<IPaymentInfo>({
  method: {
    type: String,
    enum: ['credit_card', 'paypal', 'stripe', 'cod'],
    required: true,
  },
  transactionId: String,
  status: {
    type: String,
    enum: ['pending', 'paid', 'failed', 'refunded'],
    default: 'pending',
  },
  paidAt: Date,
  amount: { type: Number, required: true, min: 0 },
});

const timelineSchema = new Schema<IOrderTimeline>({
  status: { type: String, required: true },
  timestamp: { type: Date, default: Date.now },
  note: String,
  updatedBy: { type: Schema.Types.ObjectId, ref: 'User' },
});

const orderSchema = new Schema<IOrder, IOrderModel>(
  {
    orderNumber: {
      type: String,
      required: true,
      unique: true,
    },
    user: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    items: {
      type: [orderItemSchema],
      required: true,
      validate: {
        validator: (items: IOrderItem[]) => items.length > 0,
        message: 'Order must have at least one item',
      },
    },
    shippingAddress: {
      type: shippingAddressSchema,
      required: true,
    },
    billingAddress: shippingAddressSchema,
    payment: {
      type: paymentInfoSchema,
      required: true,
    },
    subtotal: { type: Number, required: true, min: 0 },
    shippingCost: { type: Number, default: 0, min: 0 },
    tax: { type: Number, default: 0, min: 0 },
    discount: { type: Number, default: 0, min: 0 },
    total: { type: Number, required: true, min: 0 },
    couponCode: String,
    status: {
      type: String,
      enum: ['pending', 'confirmed', 'processing', 'shipped', 'delivered', 'cancelled', 'refunded'],
      default: 'pending',
    },
    timeline: [timelineSchema],
    trackingNumber: String,
    carrier: String,
    estimatedDelivery: Date,
    deliveredAt: Date,
    notes: String,
  },
  {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  }
);

orderSchema.index({ orderNumber: 1 });
orderSchema.index({ user: 1, createdAt: -1 });
orderSchema.index({ status: 1 });
orderSchema.index({ 'payment.status': 1 });
orderSchema.index({ createdAt: -1 });

orderSchema.pre('save', function (next) {
  if (this.isNew) {
    this.timeline.push({
      status: 'pending',
      timestamp: new Date(),
      note: 'Order created',
    });
  }
  next();
});

orderSchema.methods.addTimelineEntry = function (
  status: string,
  note?: string,
  updatedBy?: mongoose.Types.ObjectId
): void {
  this.timeline.push({
    status,
    timestamp: new Date(),
    note,
    updatedBy,
  });
};

orderSchema.statics.generateOrderNumber = async function (): Promise<string> {
  const date = new Date();
  const year = date.getFullYear().toString().slice(-2);
  const month = (date.getMonth() + 1).toString().padStart(2, '0');
  const day = date.getDate().toString().padStart(2, '0');

  const count = await this.countDocuments({
    createdAt: {
      $gte: new Date(date.getFullYear(), date.getMonth(), date.getDate()),
      $lt: new Date(date.getFullYear(), date.getMonth(), date.getDate() + 1),
    },
  });

  const sequence = (count + 1).toString().padStart(4, '0');
  return `ORD-${year}${month}${day}-${sequence}`;
};

orderSchema.statics.findByOrderNumber = async function (orderNumber: string): Promise<IOrder | null> {
  return this.findOne({ orderNumber })
    .populate('user', 'firstName lastName email')
    .populate('items.product', 'name slug images');
};

const Order = mongoose.model<IOrder, IOrderModel>('Order', orderSchema);

export default Order;
