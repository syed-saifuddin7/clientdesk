<p align="center">
  <img src="assets/clientdesk-logo.png" alt="ClientDesk Logo" width="220">
</p>
<h3 align="center">
  Customer & Business Management Platform
</h3>
<p align="center">
  <img src="assets/clientdesk-logo.png" alt="ClientDesk Logo" width="220">
</p>

<p align="center">
  A modern CRM and business management platform.
</p>

<p align="center">
  <img src="https://img.shields.io/badge/Next.js-16-black?logo=next.js" />
  <img src="https://img.shields.io/badge/TypeScript-blue?logo=typescript" />
  <img src="https://img.shields.io/badge/Supabase-PostgreSQL-3FCF8E?logo=supabase" />
  <img src="https://img.shields.io/badge/Deployed-Vercel-black?logo=vercel" />
</p>

<p align="center">
  <a href="https://clientdesk.vercel.app/">Live Demo</a>
  ·
  <a href="https://github.com/syed-saifuddin7/clientdesk">GitHub Repository</a>
</p>
A modern CRM and business management application built with Next.js, TypeScript, and Supabase. ClientDesk helps businesses manage customers, products, orders, and business analytics through a clean, responsive dashboard.

**Live Demo:** [https://clientdesk.vercel.app](https://clientdesk1.vercel.app)  
**GitHub Repository:** [https://github.com/syed-saifuddin7/clientdesk](https://github.com/syed-saifuddin7/clientdesk)

---

## Features

### Authentication
- User registration and login
- Secure authentication with Better Auth
- Password reset functionality
- Email integration using Resend

### Customer Management
- Create, view, edit, and manage customers
- Customer status tracking
- Customer details and company information
- Customer summary statistics

### Product Management
- Create and manage products
- Product information and SKU management
- Product pricing and catalogue management

### Order Management
- Create and manage customer orders
- Add multiple products to orders
- Automatic subtotal, discount, tax, and total calculations
- Order status management
- Detailed order information

### Dashboard
- Total customers, products, orders, and revenue
- Order status overview
- Recent orders
- Top customers
- Top-selling products
- Quick navigation to important sections

### Analytics
- Revenue overview
- Monthly revenue charts
- Average order value
- Customer growth analytics
- Active and inactive customer distribution
- Top companies
- Order status distribution
- Product performance analytics

---

## Tech Stack

| Technology | Purpose |
|---|---|
| Next.js 16 | React framework |
| TypeScript | Type safety |
| Tailwind CSS v4 | Styling |
| shadcn/ui | UI components |
| Lucide React | Icons |
| Supabase PostgreSQL | Database |
| Supabase | Backend infrastructure |
| Better Auth | Authentication |
| Resend | Email delivery |
| TanStack Table | Data tables |
| Recharts | Analytics and charts |
| Vercel | Deployment |
| Git & GitHub | Version control |

## Project Structure

```text
clientdesk/
│
├── public/
│
├── src/
│   ├── app/
│   │   ├── api/
│   │   │
│   │   ├── dashboard/
│   │   │   ├── analytics/
│   │   │   ├── customers/
│   │   │   ├── orders/
│   │   │   ├── products/
│   │   │   └── page.tsx
│   │   │
│   │   └── ...
│   │
│   ├── components/
│   ├── lib/
│   └── ...
│
├── .gitignore
├── package.json
├── tsconfig.json
└── README.md
```

---

## Development Roadmap

| Phase | Description | Status |
|---|---|---|
| 1 | Order Management Database Foundation | Completed |
| 2 | Orders API | Completed |
| 3 | Orders UI | Completed |
| 4 | Customer Integration | Completed |
| 5 | Product Integration | Completed |
| 6 | Inventory Automation | Deferred |
| 7 | Payment Management | Deferred |
| 8 | Unified Dashboard & Analytics | Completed |
| 9 | Product Images & Storage | Planned |
| 10 | Advanced Features | Planned |

---

## Deployment

ClientDesk is deployed using Vercel.

Live application: [https://clientdesk.vercel.app](https://clientdesk.vercel.app)

The project is connected to GitHub for source control and deployment updates.

---

## Future Improvements

- Product image uploads and storage
- Automated inventory management
- Payment tracking and management
- CSV import and export
- Advanced search and filtering
- Bulk operations
- Audit logs and notifications
- Advanced business reports

---

## Author

**Syed Saifuddin**

Computer Science and Engineering Student

GitHub: [@syed-saifuddin7](https://github.com/syed-saifuddin7)

---

*ClientDesk — Simplifying customer, product, and order management.*