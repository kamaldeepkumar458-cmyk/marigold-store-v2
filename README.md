# Marigold: E-Commerce Platform (Full-Stack Capstone, Project 3)

An online store where customers browse products, manage a cart and wishlist, check out with a test payment and track orders, while an admin manages products, categories, stock and order status.

## Tech stack
| Layer | Technology |
|---|---|
| Frontend | React 18 (Vite), React Router, Axios, CSS3 (responsive, Amazon/Flipkart-style layout) |
| Backend | Node.js, Express.js REST API |
| Database | MongoDB with Mongoose |
| Auth | JWT access token, bcrypt password hashing (bcryptjs) |

## Features (as per handbook)
- **Auth and profiles:** register, login, logout, protected routes, customer profile, saved addresses, role-protected admin area
- **Catalogue:** listing, category pages, search, filters (price, in stock), sorting, pagination, stock status
- **Product details:** image gallery, description, price, variants (size / colour / etc.), stock availability
- **Cart and wishlist:** add / update / remove, quantity controls, subtotal, cart saved in the database per user
- **Checkout:** choose or add address, order summary, shipping and tax, stock validated before the order
- **Payment simulation:** clearly labelled test payment (success and failure paths). No card data is collected.
- **Orders:** history, details, status tracking (Placed, Confirmed, Shipped, Delivered, Cancelled), customer cancel
- **Admin:** product CRUD, category CRUD, stock, order management and status updates, sales/order dashboard

Roles: **Admin**, **Customer**. Permissions are enforced in backend middleware, not just by hiding buttons.

## Setup (3 commands)
Requirements: Node 18+ and MongoDB running locally (or a MongoDB Atlas URI in `server/.env`).

Open a terminal in the project folder (the one that contains `package.json`, `client` and `server`) and run:

```bash
npm install        # installs root, server and client packages
npm run seed       # creates demo users, categories and products
npm run dev        # starts API (port 5000) and website (port 5173) together
```

Open http://localhost:5173

`server/.env` is already filled with local defaults. Change `JWT_SECRET` before deploying and never commit `.env`.

### Environment variables
`server/.env`: `PORT`, `MONGO_URI`, `JWT_SECRET`, `JWT_EXPIRES_IN`, `CLIENT_URL`
`client/.env` (production only): `VITE_API_URL` (the deployed API URL ending in `/api`)

Never commit `.env` files.

## Demo credentials
| Role | Email | Password |
|---|---|---|
| Admin | admin@marigold.test | Admin@123 |
| Customer | customer@marigold.test | Customer@123 |

## Database models
- **User**: name, email (unique), passwordHash, role, phone
- **Address**: user, fullName, phone, line1, line2, city, state, pincode
- **Category**: name, slug
- **Product**: name, description, price, mrp (optional, for discount display), images[], category (ref), stock, variants[{name, options[]}], status
- **Cart**: user (unique), items[{product, quantity, variants, variantKey}]
- **Wishlist**: user (unique), products[]
- **Order**: orderNumber, user, items snapshot, addressSnapshot, itemsTotal, shipping, tax, total, paymentStatus, orderStatus, statusHistory

## API endpoints
| Method | Endpoint | Access |
|---|---|---|
| POST | /api/auth/register, /api/auth/login | Public |
| GET / PUT | /api/auth/me | Logged in |
| GET | /api/products (search, category, sort, minPrice, maxPrice, inStock, page) | Public |
| GET | /api/products/:id | Public |
| GET | /api/products/admin/all | Admin |
| POST / PUT / DELETE | /api/products, /api/products/:id | Admin |
| GET | /api/categories | Public |
| POST / PUT / DELETE | /api/categories, /api/categories/:id | Admin |
| GET / POST | /api/cart | Logged in |
| PUT / DELETE | /api/cart/:itemId | Logged in |
| GET | /api/wishlist | Logged in |
| POST / DELETE | /api/wishlist/:productId | Logged in |
| GET / POST | /api/addresses | Logged in |
| PUT / DELETE | /api/addresses/:id | Owner |
| POST | /api/orders (checkout) | Logged in |
| GET | /api/orders/my | Logged in |
| GET | /api/orders/:id | Owner or Admin |
| PUT | /api/orders/:id/cancel | Owner |
| GET | /api/orders/admin/all | Admin |
| PUT | /api/orders/:id/status | Admin |
| GET | /api/admin/stats | Admin |

## Deployment
Frontend on Vercel or Netlify (set `VITE_API_URL`), backend on Render or Railway, database on MongoDB Atlas. Set `CLIENT_URL` on the backend to the frontend URL.

## Notes
Seed product photos come from loremflickr.com and are keyword-matched, so they are only approximate. Replace the image URLs from Admin > Products.
