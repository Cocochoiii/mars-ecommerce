# 🚀 Mars E-Commerce Platform

A full-stack, production-ready e-commerce platform built with React, Node.js, GraphQL, and MongoDB.

[![TypeScript](https://img.shields.io/badge/TypeScript-5.3-blue.svg)](https://www.typescriptlang.org/)
[![React](https://img.shields.io/badge/React-18.2-61DAFB.svg)](https://reactjs.org/)
[![Node.js](https://img.shields.io/badge/Node.js-20-green.svg)](https://nodejs.org/)
[![GraphQL](https://img.shields.io/badge/GraphQL-16-E10098.svg)](https://graphql.org/)
[![MongoDB](https://img.shields.io/badge/MongoDB-7.0-47A248.svg)](https://www.mongodb.com/)
[![Docker](https://img.shields.io/badge/Docker-Ready-2496ED.svg)](https://www.docker.com/)

**11,000+ lines of TypeScript | Full-Stack Solution | Inspired by Taobao/Amazon**

---

## 📋 Table of Contents

- [Overview](#-overview)
- [Features](#-features)
- [Tech Stack](#-tech-stack)
- [Quick Start](#-quick-start)
- [Project Structure](#-project-structure)
- [API Documentation](#-api-documentation)
- [Frontend Guide](#-frontend-guide)
- [Deployment](#-deployment)

---

## 🌟 Overview

Mars is a modern, scalable e-commerce platform with enterprise-grade architecture. It features a React frontend with a GraphQL API backend, complete with real-time updates, advanced caching, and microservices-ready design.

### Key Highlights

| Metric | Details |
|--------|---------|
| **Code Size** | 11,000+ lines of production TypeScript |
| **Frontend** | React 18 + Tailwind CSS + Zustand |
| **Backend** | Node.js + GraphQL + MongoDB |
| **Real-Time** | WebSocket subscriptions |
| **Caching** | Redis + LRU multi-layer cache |
| **Message Queue** | RabbitMQ async processing |
| **Containerization** | Docker one-click deployment |

---

## ✨ Features

### 🛒 E-Commerce Core

| Feature | Description |
|---------|-------------|
| **Product Catalog** | Categories, variants, SKU, inventory management |
| **Shopping Cart** | Persistent cart, quantity management, coupons |
| **Order System** | Multi-step checkout, order tracking, cancellation |
| **User System** | JWT auth, OAuth login, address management |
| **Review System** | Product ratings, verified purchases, helpful votes |
| **Search & Filter** | Full-text search, multi-dimensional filters, sorting |

### 🎨 Frontend Features

| Feature | Description |
|---------|-------------|
| **Responsive Design** | Mobile-first, works on all devices |
| **Modern UI** | Tailwind CSS + Framer Motion animations |
| **State Management** | Zustand for global state |
| **GraphQL Client** | Apollo Client with smart caching |
| **Real-Time Updates** | WebSocket instant notifications |

### ⚙️ Technical Features

| Feature | Description |
|---------|-------------|
| **Circuit Breaker** | Fault tolerance for external services |
| **Rate Limiting** | IP-level API protection |
| **Health Checks** | Kubernetes-ready probes |
| **Retry Pattern** | Exponential backoff retry strategy |
| **DataLoader** | N+1 query prevention |
| **Event-Driven** | Observer pattern for decoupling |

---

## 🛠 Tech Stack

### Frontend
```
React 18        │ UI Framework
TypeScript 5    │ Type Safety
Tailwind CSS    │ Styling
Apollo Client   │ GraphQL Client
Zustand         │ State Management
React Router 6  │ Navigation
Framer Motion   │ Animations
Vite            │ Build Tool
```

### Backend
```
Node.js 20      │ Runtime
Express 4       │ HTTP Server
Apollo Server 4 │ GraphQL Server
MongoDB 7       │ Database
Redis 7         │ Caching & Sessions
RabbitMQ 3.12   │ Message Queue
Socket.IO       │ WebSocket
Winston         │ Logging
```

### DevOps
```
Docker          │ Containerization
Docker Compose  │ Orchestration
Nginx           │ Reverse Proxy
```

---

## 🚀 Quick Start

### Prerequisites
- Node.js 18+ 
- Docker & Docker Compose (recommended)
- OR MongoDB installed locally

### Option 1: Docker Deployment (Recommended)

```bash
# Navigate to project directory
cd mars-ecommerce-platform

# Start all services
docker-compose up -d

# View logs
docker-compose logs -f

# Access URLs:
# - Frontend: http://localhost:3000
# - Backend API: http://localhost:4000
# - GraphQL Playground: http://localhost:4000/graphql
# - RabbitMQ Management: http://localhost:15672 (guest/guest)
```

### Option 2: Local Development

#### Start Backend
```bash
cd backend

# Install dependencies
npm install

# Configure environment
cp .env.example .env
# Edit .env to set your MongoDB connection

# Initialize data (optional)
npm run db:seed

# Start development server
npm run dev

# Backend runs at http://localhost:4000
```

#### Start Frontend
```bash
cd frontend

# Install dependencies
npm install

# Start development server
npm run dev

# Frontend runs at http://localhost:3000
```

### Default Test Accounts

| Role | Email | Password |
|------|-------|----------|
| Admin | admin@mars.com | Admin@123456 |
| Vendor | vendor@mars.com | Vendor@123456 |
| Customer | customer@mars.com | Customer@123456 |

---

## 📁 Project Structure

```
mars-ecommerce-platform/
│
├── docker-compose.yml          # Docker orchestration
├── README.md                   # Project documentation
│
├── frontend/                   # React Frontend (5,300+ lines)
│   ├── Dockerfile
│   ├── nginx.conf
│   ├── package.json
│   ├── vite.config.ts
│   ├── tailwind.config.js
│   └── src/
│       ├── main.tsx            # Entry point
│       ├── App.tsx             # Route configuration
│       ├── index.css           # Global styles
│       │
│       ├── components/         # Component library
│       │   ├── layout/         # Layout components (Header, Footer)
│       │   ├── common/         # Common components (ProductCard, Rating)
│       │   └── cart/           # Cart components
│       │
│       ├── pages/              # Page components
│       │   ├── HomePage.tsx
│       │   ├── ProductsPage.tsx
│       │   ├── ProductDetailPage.tsx
│       │   ├── CategoryPage.tsx
│       │   ├── CartPage.tsx
│       │   ├── CheckoutPage.tsx
│       │   ├── LoginPage.tsx
│       │   ├── RegisterPage.tsx
│       │   ├── ProfilePage.tsx
│       │   ├── OrdersPage.tsx
│       │   └── SearchPage.tsx
│       │
│       ├── services/           # API services
│       │   ├── apollo.ts
│       │   ├── queries.ts
│       │   └── mutations.ts
│       │
│       ├── store/              # State management
│       │   ├── authStore.ts
│       │   └── cartStore.ts
│       │
│       ├── types/              # TypeScript types
│       └── utils/              # Utility functions
│
├── backend/                    # Node.js Backend (6,000+ lines)
│   ├── Dockerfile
│   ├── package.json
│   ├── tsconfig.json
│   ├── .env.example
│   │
│   ├── scripts/
│   │   └── seed.ts             # Database seeder
│   │
│   └── src/
│       ├── app.ts              # Application entry
│       ├── config/             # Configuration files
│       ├── models/             # Data models
│       ├── graphql/            # GraphQL layer
│       ├── middleware/         # Middleware
│       ├── services/           # Business services
│       ├── patterns/           # Design patterns
│       ├── queues/             # Message queues
│       ├── events/             # Event system
│       └── utils/              # Utilities
│
└── docker/
    └── mongo-init.js           # MongoDB initialization
```

---

## 📡 API Documentation

### GraphQL Endpoint
```
URL: http://localhost:4000/graphql
Method: POST
Content-Type: application/json
```

### Common Query Examples

#### Get Products
```graphql
query Products($filter: ProductFilterInput, $pagination: PaginationInput) {
  products(filter: $filter, pagination: $pagination) {
    edges {
      id
      name
      slug
      price
      images
      averageRating
      stockStatus
      category { name }
    }
    pageInfo {
      totalCount
      hasNextPage
    }
  }
}
```

#### User Registration
```graphql
mutation Register($input: RegisterInput!) {
  register(input: $input) {
    user {
      id
      email
      fullName
    }
    accessToken
  }
}
```

#### Add to Cart
```graphql
mutation AddToCart($input: CartItemInput!) {
  addToCart(input: $input) {
    items { product { name } quantity }
    total
  }
}
```

### REST Endpoints

| Endpoint | Method | Description |
|----------|--------|-------------|
| `/health` | GET | Health check |
| `/health/live` | GET | Liveness probe |
| `/health/ready` | GET | Readiness probe |
| `/api` | GET | API information |

---

## 🎨 Frontend Guide

### Page Routes

| Page | Route | Description |
|------|-------|-------------|
| Home | `/` | Hero banner, featured products, categories |
| Products | `/products` | Filters, sorting, infinite scroll |
| Product Detail | `/products/:slug` | Image carousel, variant selection, reviews |
| Cart | `/cart` | Quantity management, price calculation |
| Checkout | `/checkout` | Address form, payment selection |
| Profile | `/profile` | Profile editing, address management |
| Orders | `/orders` | Order list, status tracking |

### UI Components

```tsx
// Button styles
<button className="btn-primary">Primary Button</button>
<button className="btn-secondary">Secondary Button</button>
<button className="btn-outline">Outline Button</button>

// Input
<input className="input" placeholder="Enter text..." />

// Card
<div className="card p-4">Card content</div>

// Badges
<span className="badge-mars">New</span>
<span className="badge-success">In Stock</span>
<span className="badge-warning">Low Stock</span>
<span className="badge-error">Out of Stock</span>
```

### State Management

```tsx
// Auth state
import { useAuthStore } from '@/store/authStore'
const { user, isAuthenticated, login, logout } = useAuthStore()

// Cart state
import { useCartStore } from '@/store/cartStore'
const { cart, addItem, removeItem, openCart } = useCartStore()
```

---

## 🚢 Deployment

### Docker Production Deployment

```bash
# Build production images
docker-compose build

# Start services
docker-compose up -d

# Check status
docker-compose ps
```

### Manual Deployment

#### Backend
```bash
cd backend
npm run build
NODE_ENV=production npm start
```

#### Frontend
```bash
cd frontend
npm run build
# Deploy dist/ folder to nginx or any static server
```

### Recommended Production Architecture

```
[Load Balancer]
        │
        ├── [Frontend Nginx] (:80/443)
        │
        └── [API Gateway]
                │
                ├── [Backend Instance 1]
                ├── [Backend Instance 2]
                └── [Backend Instance N]
                        │
                        ├── [MongoDB Replica Set]
                        ├── [Redis Cluster]
                        └── [RabbitMQ Cluster]
```

---

## 📊 Performance Optimization

### Backend Optimizations
- **Multi-layer caching**: LRU memory cache + Redis distributed cache
- **DataLoader**: Batch queries to prevent N+1 problems
- **Database indexes**: Optimized query performance
- **Connection pooling**: MongoDB & Redis connection reuse

### Frontend Optimizations
- **Code splitting**: Route-level lazy loading
- **Image optimization**: Lazy loading, responsive images
- **Apollo caching**: Normalized cache strategy
- **Tree shaking**: Minimized bundle size

---

## 📄 License

MIT License - Free to use for personal or commercial projects.

---

<div align="center">
  <p>Built with ❤️ for Mars E-Commerce</p>
  <p><strong>11,000+ lines of code | Complete e-commerce functionality | Production ready</strong></p>
</div>
