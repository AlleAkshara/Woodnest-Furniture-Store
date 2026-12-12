## Woodnest — Furniture E-Commerce Platform

A modern, Flipkart-inspired furniture e-commerce platform built using React.js, providing a seamless online shopping experience with product discovery, personalised shopping, cart and wishlist management, user authentication, order tracking, and comprehensive administrative functionalities.

## 🔗 GitHub Repository

[https://github.com/AlleAkshara/Woodnest-Furniture-Store](https://github.com/AlleAkshara/Woodnest-Furniture-Store)

## ✨ Features

| **Feature** | **Description** |
|---|---|
| 🛋️ **Product Catalogue** | Explore  furniture products organised across different categories, featuring individual product images and detailed product information. |
| 🔍 **Product Discovery** | Browse furniture through category-based filtering, sorting options, and dedicated product detail pages. |
| 🛒 **Shopping Cart** | Add products, update quantities, remove items, and manage cart selections before checkout. |
| ❤️ **Wishlist Management** | Save favourite products and manage personalised shopping preferences for future purchases. |
| 🔐 **User Authentication** | Provide a unified login and registration experience with email-based role identification for customers and administrators. |
| 👨‍💼 **Admin Dashboard** | Manage product listings, monitor store statistics, and oversee customer orders and return operations through a centralised dashboard. |
| 📦 **Order Management** | View customer orders, monitor order progress, track delivery statuses, and manage return-related updates. |
| 🔔 **New Arrivals Notifications** | Display newly added products through a notification system that refreshes product updates using periodic API polling. |
| 🖼️ **Product Image Integration** | Integrate unique product photography using Unsplash to create a visually engaging product catalogue. |
| 📱 **Responsive Interface** | Deliver a user-friendly, Flipkart-inspired shopping experience with a consistent Burlywood and Beige colour theme. |
| ⚛️ **React Lifecycle Management** | Implement reusable components, custom hooks, Context API, and lifecycle management for maintainable application development. |

## 🛠️ Tech Stack

**Frontend**
- React.js 18
- Vite
- React Router
- JavaScript (ES6+)
- HTML5
- CSS3
- Responsive UI Design

**Backend & API**
- JSON Server
- REST API Integration
- Fetch API

**State Management**
- React Context API
- useState
- useEffect
- useMemo
- useCallback
- Custom React Hooks

**Tools & Libraries**
- Git & GitHub
- Visual Studio Code
- npm
- Unsplash API

## 🎨 Theme & Design

| **UI Element** | **Colour** | **Hex Code** |
|---|---|---|
| Header, Buttons & Footer | Burlywood | `#DEB887` |
| Product Cards | Beige | `#F5F0DC` |

The application follows a clean, modern furniture-shopping design inspired by Flipkart, with consistent colours, organised product cards, and an intuitive navigation experience.

Theme variables are maintained in `src/styles.css` using `--brand*` and `--beige` CSS variables.

## 🚀 Installation & Setup

**1. Clone the repository**

```bash
git clone https://github.com/AlleAkshara/Woodnest-Furniture-Store.git
cd Woodnest-Furniture-Store
```

**2. Install dependencies**

```bash
npm install
```

**3. Start JSON Server**

Open the first terminal:

```bash
npm run server
```

JSON Server runs at:

`http://localhost:3001`

**4. Start the React application**

Open a second terminal:

```bash
npm run dev
```

Vite development server runs at:

`http://localhost:5173`

**5. Access the application**

Open your browser and visit:

`http://localhost:5173`

## 🔐 Login & Role Management

The application provides a single login form for both customers and administrators. User roles are identified based on their email address.

## 🔐 Login & Role Management

The application provides a unified login and registration experience for customers and administrators, with role-based access determined by the user's email address.

| **User Role** | **Login Details** | **Access** |
|---|---|---|
| Admin | Authorised administrator credentials | Administrative Dashboard |
| Customer | Registered customer credentials | Customer Shopping Interface |

**Role Identification**
- Administrators are directed to the Admin Dashboard based on their authorised email domain.
- Other users are directed to the Customer Shopping Interface.
- A single login form is used for both user roles.

## 📂 Project Structure

```text
Woodnest-Furniture-Store/
│
├── public/
│
├── src/
│   ├── store/
│   │   └── StoreContext.jsx
│   │
│   ├── hooks.js
│   ├── pages.jsx
│   ├── AccountPages.jsx
│   ├── AdminDashboard.jsx
│   ├── AuthPages.jsx
│   ├── AuthContext.jsx
│   └── styles.css
│
├── tools/
│   ├── fetch-photos.mjs
│   └── photo-queries.json
│
├── db.json
├── index.html
├── package.json
├── package-lock.json
└── README.md
```

## ⚛️ React Concepts Implemented

- **Component-Based Architecture** – Build reusable and maintainable UI components.
- **React Router** – Implement navigation between application pages.
- **useState** – Manage component-level and application-level state.
- **useEffect** – Handle API requests, side effects, and component lifecycle operations.
- **useMemo** – Optimise calculated values and avoid unnecessary recalculations.
- **useCallback** – Optimise callback functions and prevent unnecessary function recreation.
- **Context API** – Share application data such as products, cart, wishlist, and notifications.
- **Custom Hooks** – Create reusable logic for API calls, polling, debouncing, lifecycle events, and click handling.
- **Mounting & Unmounting** – Handle component lifecycle events and cleanup operations.
- **REST API Integration** – Retrieve and manage application data through API requests.

## 🖼️ Unique Product Photos (Optional)

The project supports fetching unique product images using the Unsplash API.

**1. Create an Unsplash API Key**

Visit [Unsplash Developers](https://unsplash.com/developers), create a free application, and copy the Access Key.

**2. Fetch Product Photos**

Windows PowerShell:

```powershell
$env:UNSPLASH_ACCESS_KEY="your_key"; node tools/fetch-photos.mjs --all
```

Mac / Linux:

```bash
UNSPLASH_ACCESS_KEY=your_key node tools/fetch-photos.mjs --all
```

**3. Restart JSON Server**

```bash
npm run server
```

To customise product images, update the search phrases in:

`tools/photo-queries.json`

## 🎯 Project Objective

Woodnest aims to provide a seamless and user-friendly online furniture shopping experience while demonstrating practical implementation of modern React development concepts.

The project showcases hands-on experience in frontend development, REST API integration, state management, reusable components, authentication, CRUD operations, and dynamic user interface development.
