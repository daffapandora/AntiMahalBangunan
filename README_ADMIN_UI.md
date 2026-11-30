# BuildingStore POS - Admin Dashboard UI

## Overview
A comprehensive, enterprise-grade Admin Dashboard for building material store management. Built with Next.js 14, TypeScript, Shadcn UI, and Recharts.

## Features Implemented

### ✅ Complete Admin Layout
- **Collapsible Sidebar Navigation**
  - Dashboard, Inventory, Transactions, Reports, Users, Settings
  - Mobile-responsive with hamburger menu
  - Active route highlighting with orange accent
  - User profile dropdown with logout
  
- **Top Bar**
  - Breadcrumb navigation
  - Store status indicators (Open/Closed, Online/Offline)
  - Responsive design

### ✅ Dashboard Overview Page (`/admin`)
**Key Features:**
- **4 KPI Cards:**
  - Today's Revenue (with % change vs yesterday)
  - Total Transactions (with trend indicators)
  - Low Stock Alerts (critical count)
  - Active Cashiers (currently on shift)

- **Interactive Revenue Chart:**
  - Tabs to switch between: Daily, Weekly, Monthly views
  - Recharts BarChart with proper formatting
  - Tooltip with currency formatting
  - Responsive design

- **Recent Transactions Panel:**
  - Last 4 transactions with customer name
  - Payment method badges (Cash/Transfer)
  - Cashier name and timestamp
  - Transaction amount highlight

- **Top Selling Products Panel:**
  - Top 5 products (last 7 days)
  - Trend indicators (up/down arrows)
  - Stock level badges
  - Revenue per product
  - Numbered ranking

- **Low Stock Alerts Section:**
  - Critical items displayed prominently
  - Visual progress bars
  - Stock vs Min Stock comparison
  - Red alert design for urgency

### ✅ Inventory Management Page (`/admin/inventory`)
**Key Features:**
- **Advanced Data Table (TanStack Table):**
  - Sortable columns (Product Name, Stock Level)
  - Global search functionality
  - Pagination with page controls
  - Image placeholder column
  - SKU display under product name
  - Category badges
  
- **Smart Stock Indicators:**
  - Color-coded status (Green: OK, Red: Low Stock)
  - Progress bars showing stock level vs minimum
  - "Low Stock" badges for critical items
  - Icons (CheckCircle/AlertTriangle)

- **Price & Margin Display:**
  - Buy Price
  - Sell Price
  - Profit Margin (Rp and %)
  - Formatted currency (IDR)

- **Action Buttons:**
  - Edit button (blue)
  - Delete button (red)
  - Hover states

- **4 Stats Cards:**
  - Total Products (with category count)
  - Low Stock Items (critical count)
  - Total Inventory Value (at buy price)
  - Categories (total count)

## Design System

### Color Palette
- **Primary:** Orange (#ea580c) - Construction theme
- **Background:** Slate (50, 100, 900)
- **Success:** Green (#22c55e)
- **Warning:** Orange (#f97316)
- **Danger:** Red (#ef4444)
- **Info:** Blue (#3b82f6)

### Typography
- **Headings:** Bold, Slate-900
- **Body:** Regular, Slate-600/700
- **Numbers:** Bold for emphasis

### Components Used
- Shadcn UI (Radix UI primitives)
- Lucide React icons
- Recharts for data visualization
- TanStack Table for advanced tables
- Tailwind CSS for styling

## Data Structure (Dummy Data)

### Products
- ID, Name, SKU, Category
- Base Unit (Sak, Kg, M³, etc.)
- Stock Level & Min Stock
- Buy Price & Sell Price
- Multiple Unit Conversions

### Transactions
- Transaction ID
- Customer Name
- Amount, Items Count
- Cashier Name
- Payment Method (Cash/Transfer)
- Timestamp

## Technical Stack
```json
{
  "framework": "Next.js 16.0.10 (App Router)",
  "language": "TypeScript",
  "styling": "Tailwind CSS",
  "ui": "Shadcn UI (Radix)",
  "icons": "Lucide React",
  "charts": "Recharts",
  "tables": "@tanstack/react-table",
  "utilities": "clsx, tailwind-merge, class-variance-authority"
}
```

## Routes
- `/admin` - Main Dashboard
- `/admin/inventory` - Inventory Management
- `/admin/transactions` - (Placeholder in sidebar)
- `/admin/reports` - (Placeholder in sidebar)
- `/admin/users` - (Placeholder in sidebar)
- `/admin/settings` - (Placeholder in sidebar)

## Running the Project
```bash
# Install dependencies
npm install

# Run development server
npm run dev

# Access the admin dashboard
http://localhost:3000/admin
```

## Login Credentials
- Username and password must be set during setup.
- Do not store plaintext credentials in repository documentation.

## Next Steps (Not Implemented Yet)
- [ ] Add Product Modal (with Unit Conversion form)
- [ ] Stock Opname (Adjustment) feature
- [ ] Transaction History page
- [ ] Cashier Shift Management
- [ ] Reports & Analytics page
- [ ] User Management page
- [ ] Settings page
- [ ] Real API integration (currently using dummy data)
- [ ] Image upload for products
- [ ] Invoice printing
- [ ] Barcode scanner integration

## Screenshots
Access http://localhost:3000/admin after logging in to see:
1. Clean, data-dense dashboard
2. Professional construction-themed color scheme
3. Responsive layout (works on mobile/tablet/desktop)
4. High-contrast, easy-to-read interface

## Notes
- All data is currently dummy data for demonstration
- Database schema already exists in Prisma
- Authentication system is already integrated
- Ready for API endpoint integration
- Fully responsive design
