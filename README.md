# ShopEZ E-Commerce Application

ShopEZ is a premium, full-stack e-commerce web application featuring a gorgeous storefront for buyers and a robust analytics dashboard for sellers.

---

## ⚡ Instant local run (No dependencies required)
Since Node.js or npm may not be installed on your computer yet, you can run the entire application **immediately** without any terminal setup:
1. Open the root directory of this project in your file explorer.
2. Locate the file called `index.html`.
3. **Double-click `index.html`** to open it directly in your web browser.

This self-contained local preview is fully functional:
- **Buyer Storefront**: Filter by department, search items, view detail screens, add reviews, and checkout.
- **Cart & Discount system**: Apply coupon `WELCOME10` to get a 10% discount on orders.
- **Seller Dashboard**: Switch tabs to manage inventory (add, edit, delete products), change customer order status, and inspect sales trends.
- **Database Persistence**: State is stored in your browser's `localStorage` so it remains intact even if you refresh or close the page.
- **Dark/Light Theme**: Use the top headers switchers to change look.

---

## 🛠️ Full MERN Stack Setup (Optional - Requires Node.js & MongoDB)
If you decide to deploy this to production or run it using a Node/Express backend server:

### 1. Requirements
Ensure you have the following installed:
- [Node.js & npm](https://nodejs.org/)
- [MongoDB Community Server](https://www.mongodb.com/try/download/community) (optional, falls back to a local JSON file database if MongoDB isn't running)

### 2. Installation
Open your terminal in this directory (`/shopez`) and run:
```bash
# Install root, client, and server dependencies
npm run install-all
```

### 3. Start Development Server
Run the concurrent dev command:
```bash
# Runs frontend on port 5173 and backend API server on port 5000
npm run dev
```

---

## 📂 Project Architecture
The project structure consists of:
- [index.html](file:///C:/Users/RIXE/.gemini/antigravity/scratch/shopez/index.html): The instant local browser preview dashboard.
- [/client](file:///C:/Users/RIXE/.gemini/antigravity/scratch/shopez/client/): Modular React.js frontend built with Vite.
  - [App.jsx](file:///C:/Users/RIXE/.gemini/antigravity/scratch/shopez/client/src/App.jsx): Core state switcher.
  - [index.css](file:///C:/Users/RIXE/.gemini/antigravity/scratch/shopez/client/src/index.css): Curated CSS variables, animations and glassmorphic card stylings.
  - [/components](file:///C:/Users/RIXE/.gemini/antigravity/scratch/shopez/client/src/components/): Storefront catalog, product details review panels, checkout forms, and analytics visuals.
- [/server](file:///C:/Users/RIXE/.gemini/antigravity/scratch/shopez/server/): Express.js REST API backend.
  - [server.js](file:///C:/Users/RIXE/.gemini/antigravity/scratch/shopez/server/server.js): Product, review, order, and analytic route handlers.
  - [database.js](file:///C:/Users/RIXE/.gemini/antigravity/scratch/shopez/server/database.js): Mongoose database interface with transparent file-based JSON database fallback.
  - [data-seed.json](file:///C:/Users/RIXE/.gemini/antigravity/scratch/shopez/server/data-seed.json): Default store items seed list.
