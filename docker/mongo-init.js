// MongoDB Initialization Script
// This runs when the container first starts

db = db.getSiblingDB('ecommerce_platform');

// Create collections with validation
db.createCollection('users', {
  validator: {
    $jsonSchema: {
      bsonType: 'object',
      required: ['email', 'firstName', 'lastName'],
      properties: {
        email: {
          bsonType: 'string',
          description: 'Email must be a string and is required'
        }
      }
    }
  }
});

db.createCollection('products');
db.createCollection('categories');
db.createCollection('orders');
db.createCollection('carts');

// Create indexes
db.users.createIndex({ email: 1 }, { unique: true });
db.users.createIndex({ googleId: 1 }, { sparse: true });
db.users.createIndex({ role: 1 });
db.users.createIndex({ createdAt: -1 });

db.products.createIndex({ slug: 1 }, { unique: true });
db.products.createIndex({ sku: 1 }, { unique: true });
db.products.createIndex({ category: 1, subcategory: 1 });
db.products.createIndex({ price: 1 });
db.products.createIndex({ averageRating: -1 });
db.products.createIndex({ totalSold: -1 });
db.products.createIndex({ createdAt: -1 });
db.products.createIndex({ name: 'text', description: 'text', tags: 'text' });

db.categories.createIndex({ slug: 1 }, { unique: true });
db.categories.createIndex({ parent: 1 });
db.categories.createIndex({ level: 1 });
db.categories.createIndex({ order: 1 });

db.orders.createIndex({ user: 1 });
db.orders.createIndex({ orderNumber: 1 }, { unique: true });
db.orders.createIndex({ status: 1 });
db.orders.createIndex({ createdAt: -1 });

db.carts.createIndex({ user: 1 }, { sparse: true });
db.carts.createIndex({ sessionId: 1 }, { sparse: true });
db.carts.createIndex({ updatedAt: 1 }, { expireAfterSeconds: 604800 }); // 7 days TTL

print('Database initialized successfully!');
