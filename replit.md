# ElefanteRefurb - iPhone Refurbished Store

## Overview

ElefanteRefurb is a full-stack e-commerce application for selling refurbished iPhones. The application features a React frontend with shadcn/ui components, an Express.js backend, and PostgreSQL database integration. It provides functionality for browsing products, managing cart items, processing orders, handling trade-ins, and displaying customer reviews. The application is designed as a modern, responsive e-commerce platform with a focus on user experience and clean design.

## User Preferences

Preferred communication style: Simple, everyday language.

## Development Status

**🎉 DEVELOPMENT ROADMAP COMPLETED** (September 2025)

All major features and mobile optimizations have been successfully implemented and are production-ready:

### ✅ Core E-commerce Features Completed
- **Product Management**: Advanced inventory system with real-time stock tracking
- **Order Processing**: Complete order system with tracking and status management  
- **Search & Analytics**: Enhanced search with autocomplete and admin analytics dashboard
- **User Systems**: Notification system and user preferences management
- **Payment Integration**: Stripe integration configured and functional
- **Product Comparison**: Side-by-side comparison system for up to 3 products

### ✅ Mobile Optimizations Completed  
- **Bottom Navigation**: 5-destination mobile navigation with ≥44px touch targets
- **Swipeable Galleries**: Product image galleries with pagination and scroll-snap
- **Gesture Actions**: Native mobile gestures (swipe-to-cart, swipe-to-wishlist, swipe-to-close)
- **Pull-to-Refresh**: Native pull-to-refresh with TanStack Query cache invalidation
- **Responsive Typography**: Progressive text scaling across all pages (text-2xl sm:text-3xl lg:text-5xl)
- **Mobile-First Spacing**: Optimized padding and margins (py-6 sm:py-8 lg:py-12)
- **Adaptive Grid Layouts**: Single column on mobile, expanding to multi-column on larger screens
- **Header Optimization**: Responsive logo sizing and mobile menu with hamburger navigation
- **All Pages Optimized**: Home, Catalog, Product Detail, Cart, Renting, Enterprise, Trade-in fully responsive

### ✅ Recent Updates (October 2025)
- **Renting/Subscription System**: Complete renting system with 4 subscription plans (monthly, quarterly, yearly, device rental)
- **Enterprise Solutions**: B2B page with contact form for business inquiries and bulk orders
- **Enterprise Quotation System**: Complete B2B quotation management with auto-generated quote numbers (EQ-YYMM####)
- **Analytics Dashboard**: Comprehensive dashboard with accurate metrics segregating paid vs all orders:
  - Total revenue, orders, products, and users
  - Month-over-month growth calculations (revenue and orders)
  - Top-selling products aggregated from real order items
  - Sales by month (last 6 months) with revenue and order counts
  - Products by category and orders by status breakdowns
- **New Database Tables**: Added renting_plans, subscriptions, enterprise_requests, and enterprise_quotes tables
- **Navigation Updates**: Header now includes "Renting" and "Empresas" links for easy access
- **Admin Panel Extensions**: Added multiple management sections:
  - Enterprise Requests: View and manage B2B inquiries with status tracking
  - Enterprise Quotes: Full CRUD operations for quotation management
  - Subscriptions: Monitor active renting subscriptions (placeholder for future implementation)
  - Renting Plans: Activate/deactivate plans and view all plan details
  - Analytics: Comprehensive dashboard with accurate business metrics
- **Dynamic Product Variant Selection** (October 2025):
  - Product detail page now displays variant selectors for condition, storage, and color
  - Users can switch between variants (e.g., Grade A vs B, 128GB vs 256GB, Blue vs Black) dynamically
  - Price and availability update in real-time when selecting different variants
  - Storage sorting handles both GB and TB units correctly (64GB < 128GB < 256GB < 512GB < 1TB)
  - Condition-aware variant filtering prevents mixing prices across quality grades
  - Added `/api/products/model/:model/variants` endpoint for efficient variant fetching
  - Expanded product seed data with 37 variants across all major iPhone models (15 Pro Max, 15, 14, 13, 12, 11, SE, XS, XR)
- **Admin Order Management** (October 2025):
  - Complete order detail dialog showing customer info, shipping address, and ordered products
  - Tracking number management: admins can add/update shipping tracking numbers
  - Order status updates: change status from pending → processing → shipped → delivered
  - Real-time order updates with instant cache invalidation
  - Added PATCH endpoint `/api/admin/orders/:orderId` for order modifications
  - Full admin dashboard with product inventory selection and stock management

### ⚠️ Product Variants Refactoring (In Progress - October 2025)
**Schema Migration Completed:**
- Restructured database: `products` table now stores base product info only (name, model, description, specs, images, category)
- Added `product_variants` table for variant-specific data (storage, color, condition, batteryHealth, price, stockQuantity)
- Prevents duplicate products like "iPhone 15 128GB Black Grade A" as separate entries
- Migrated 33 existing products to new structure (1 base product → multiple variants)

**Current Status:**
- ✅ Database schema refactored successfully
- ✅ Added CRUD endpoints for variants (`/api/admin/products/:productId/variants`)
- ✅ Backend storage methods updated (basic functionality)
- ⚠️ **Incomplete:** Many storage.ts functions temporarily simplified (search/filter/analytics need JOIN implementation)
- ⚠️ **Incomplete:** Admin form still has old schema fields, needs variant management UI
- ⚠️ **Incomplete:** Frontend catalog/detail pages not updated to display variants properly

**What's Needed to Complete:**
1. Implement JOIN queries in storage.ts to restore variant-based filtering/sorting (price, storage, color, condition)
2. Create transactional API endpoint to create product + variants in one call
3. Refactor admin form to manage variant arrays with proper validation
4. Update catalog and product detail pages to work with new variant system

**Technical Debt:**
- Search analytics temporarily disabled due to SQL error
- Low inventory tracking disabled (needs JOIN to product_variants)
- Price-based filters/sorting commented out (needs aggregate functions on variants)

### 🎯 System Status
Core e-commerce features, mobile optimizations, admin tools, renting system, enterprise solutions, and analytics are production-ready. Product variants refactor is partially complete - basic structure works but advanced features need JOIN implementation.

## System Architecture

### Frontend Architecture
- **Framework**: React with TypeScript using Vite as the build tool
- **UI Library**: shadcn/ui components built on Radix UI primitives with Tailwind CSS for styling
- **Routing**: Wouter for client-side routing with pages for home, catalog, product details, trade-in, and cart
- **State Management**: Zustand for cart state management with persistence middleware
- **Data Fetching**: TanStack Query (React Query) for server state management and caching
- **Forms**: React Hook Form with Zod validation for type-safe form handling
- **Styling**: Tailwind CSS with CSS variables for theming and responsive design

### Backend Architecture
- **Framework**: Express.js with TypeScript running on Node.js
- **Database**: PostgreSQL with Drizzle ORM for type-safe database operations
- **API Design**: RESTful API with route handlers for products, trade-ins, orders, and reviews
- **Storage Layer**: Abstracted storage interface allowing for both in-memory development storage and PostgreSQL production storage
- **Development Server**: Vite integration for hot module replacement in development
- **Session Management**: Express sessions with PostgreSQL session store

### Data Storage Solutions
- **Primary Database**: PostgreSQL with connection via Neon Database serverless driver
- **ORM**: Drizzle ORM with schema-first approach and automatic TypeScript type generation
- **Migration System**: Drizzle Kit for database schema migrations
- **Session Storage**: PostgreSQL-backed session storage using connect-pg-simple
- **Development Storage**: In-memory storage implementation for development and testing

### Authentication and Authorization
- **Session-based Authentication**: Express sessions with secure cookie configuration
- **Development Mode**: Simplified authentication flow for development
- **Customer Data**: Email-based customer identification for orders and trade-ins
- **Data Protection**: Secure session handling with proper cookie configuration

### External Dependencies
- **Database Hosting**: Neon Database for PostgreSQL hosting
- **Font Services**: Google Fonts for typography (Inter, DM Sans, Fira Code, Geist Mono, Architects Daughter)
- **Image Hosting**: Unsplash for product and promotional images
- **Development Tools**: Replit-specific plugins for development environment integration
- **Build Tools**: ESBuild for production builds, PostCSS for CSS processing
- **UI Components**: Extensive Radix UI component library for accessible UI primitives
- **Validation**: Zod for runtime type validation and schema definition
- **Date Handling**: date-fns for date manipulation and formatting