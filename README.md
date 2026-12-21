# StockFlow

> **Inventory & Order Management System** built with **ASP.NET Core Web API**, **Clean Architecture**, and **Modular Monolith** principles.

[![.NET](https://img.shields.io/badge/.NET-10-512BD4?logo=dotnet&logoColor=white)](https://dotnet.microsoft.com/)
[![ASP.NET Core](https://img.shields.io/badge/ASP.NET%20Core-Web%20API-512BD4?logo=dotnet&logoColor=white)](https://learn.microsoft.com/aspnet/core/)
[![Entity Framework Core](https://img.shields.io/badge/EF%20Core-10-512BD4?logo=dotnet&logoColor=white)](https://learn.microsoft.com/ef/core/)
[![MySQL](https://img.shields.io/badge/MySQL-Database-4479A1?logo=mysql&logoColor=white)](https://www.mysql.com/)
[![Docker](https://img.shields.io/badge/Docker-Containerized-2496ED?logo=docker&logoColor=white)](https://www.docker.com/)
[![GitHub Actions](https://img.shields.io/badge/CI-GitHub%20Actions-2088FF?logo=githubactions&logoColor=white)](https://github.com/features/actions)

StockFlow is a personal backend engineering project designed to model a realistic **retail inventory and order management platform**. The project focuses on business logic, relational database design, API architecture, security, testing, observability, integrations, and deployment rather than CRUD alone.

> **Project status:** In development. Features marked as planned are part of the roadmap and may not be implemented yet.

## Data Engineering Portfolio Track

This repository also contains a production-style local data platform built on top of the retail domain. It demonstrates ETL/ELT, Bronze/Silver/Gold layers, Parquet, DuckDB analytics marts, data-quality gates, orchestration, contracts, tests, and CI:

- [StockFlow Data Platform](data-platform/README.md)

---

## Table of Contents

- [1. Overview](#1-overview)
- [2. Problem & Target Users](#2-problem--target-users)
- [3. Core Capabilities](#3-core-capabilities)
- [4. Technology Stack](#4-technology-stack)
- [5. Architecture](#5-architecture)
- [6. Project Structure](#6-project-structure)
- [7. Business Modules](#7-business-modules)
- [8. Main Business Flows](#8-main-business-flows)
- [9. Database Design](#9-database-design)
- [10. API Design](#10-api-design)
- [11. Security](#11-security)
- [12. Error Handling & Observability](#12-error-handling--observability)
- [13. Concurrency & Data Integrity](#13-concurrency--data-integrity)
- [14. Testing Strategy](#14-testing-strategy)
- [15. Docker & Deployment](#15-docker--deployment)
- [16. Development Workflow](#16-development-workflow)
- [17. Roadmap](#17-roadmap)
- [18. Getting Started](#18-getting-started)
- [19. Documentation](#19-documentation)
- [20. Engineering Goals](#20-engineering-goals)

---

## 1. Overview

StockFlow is a backend system for small and medium-sized retail businesses that need to manage:

- Products and categories
- Suppliers and procurement
- Inventory and stock movements
- Customers and addresses
- Orders and order items
- Payments
- Operational and business reports

The system is intentionally designed as a **modular monolith**. All business capabilities live in one deployable application, while internal boundaries are kept explicit so individual modules can evolve independently.

The project uses **Clean Architecture** to separate business rules from delivery mechanisms, persistence, and third-party services.

### Project Objectives

StockFlow is being built to practice and demonstrate:

- Object-oriented programming in C#
- ASP.NET Core Web API development
- RESTful API design
- Relational database modeling
- Entity Framework Core
- Dependency Injection and Dependency Inversion
- Authentication and authorization
- Transactional business workflows
- Concurrency control
- Unit and integration testing
- Structured logging and centralized error handling
- Docker-based development and deployment
- CI/CD fundamentals
- Third-party API integration

---

## 2. Problem & Target Users

### Problem

A small retail business may need a single system to answer questions such as:

- What products are currently available?
- Which supplier provides a specific product?
- How much stock is available versus reserved?
- Which customer placed an order?
- What is the current order status?
- Has the order been paid?
- Why did the stock quantity change?
- Which products are selling the most?
- Which products are below the reorder threshold?

StockFlow models these workflows in a consistent domain model instead of treating each operation as an isolated CRUD action.

### Target Users

| Role | Responsibilities |
|---|---|
| **Admin** | Manage users, products, suppliers, inventory, orders, and reports |
| **Staff** | Process orders, update inventory, and handle operational tasks |
| **Customer** | Browse products, create orders, manage addresses, and view order history |

---

## 3. Core Capabilities

### Catalog Management

- Product CRUD
- Category management
- SKU management
- Selling price and cost price
- Product activation/deactivation
- Supplier-product relationships

### Inventory Management

- Current stock tracking
- Reserved stock tracking
- Stock adjustment
- Stock movement history
- Reorder-level monitoring
- Inventory audit trail

### Sales Management

- Customer management
- Customer addresses
- Order creation
- Order items
- Order status workflow
- Order cancellation
- Historical price snapshots

### Procurement

- Supplier management
- Purchase orders
- Purchase order items
- Receiving stock
- Procurement history

### Payment

- Payment records
- Payment status tracking
- Transaction references
- Planned third-party payment integration

### Reporting

Planned reports include:

- Revenue by day/month
- Order statistics
- Top-selling products
- Low-stock products
- Inventory movement history

---

## 4. Technology Stack

| Area | Technology |
|---|---|
| Language | **C#** |
| Runtime | **.NET 10** |
| Web Framework | **ASP.NET Core Web API** |
| API Style | **RESTful HTTP API** |
| ORM | **Entity Framework Core** |
| Database | **MySQL (Pomelo.EntityFrameworkCore.MySql)** |
| Authentication | **ASP.NET Core Identity + JWT** |
| Validation | **FluentValidation** |
| Logging | **Serilog** |
| API Documentation | **Swagger / OpenAPI** |
| Unit Testing | **xUnit** |
| Integration Testing | **ASP.NET Core integration testing** |
| Containerization | **Docker / Docker Compose** |
| CI/CD | **GitHub Actions** |
| Cache / distributed data | **Redis** *(planned)* |
| Background jobs | **Hangfire** *(planned)* |
| Payment | **VNPay / MoMo / Stripe** *(planned)* |
| File storage | **Cloudinary / Azure Blob Storage** *(planned)* |
| Email | **SMTP / transactional email provider** *(planned)* |

---

## 5. Architecture

StockFlow follows two complementary architectural decisions:

### Architectural Style

**Modular Monolith**

The entire application is deployed as one backend service, but its business capabilities are divided into explicit modules such as Catalog, Sales, Inventory, Procurement, and Payment.

### Application Architecture

**Clean Architecture**

The codebase is organized into four main layers:

```text
┌─────────────────────────────────────────────────────────┐
│                        API                              │
│ Controllers • Middleware • Swagger • HTTP              │
└──────────────────────────┬──────────────────────────────┘
                           │
                           ▼
┌─────────────────────────────────────────────────────────┐
│                    APPLICATION                          │
│ Use Cases • DTOs • Validators • Interfaces              │
└──────────────────────────┬──────────────────────────────┘
                           │
                           ▼
┌─────────────────────────────────────────────────────────┐
│                       DOMAIN                             │
│ Entities • Value Objects • Enums • Business Rules       │
└─────────────────────────────────────────────────────────┘
                           ▲
                           │ implementations
┌──────────────────────────┴──────────────────────────────┐
│                   INFRASTRUCTURE                        │
│ EF Core • MySQL • Identity • Payment • Email           │
│ Storage • Redis • External service integrations         │
└─────────────────────────────────────────────────────────┘
```

### Dependency Rule

Dependencies are directed toward the application core:

```text
API ───────────────► Application ───────────────► Domain
 │                       ▲
 │                       │
 └──────► Infrastructure ┘
```

Infrastructure implements interfaces required by the application/domain rather than forcing the business layer to depend on concrete technologies.

### Why This Architecture?

**1. Separation of concerns**  
HTTP handling, business rules, persistence, and external integrations have separate responsibilities.

**2. Testability**  
Business logic can be tested without requiring every test to start a real HTTP server or external payment provider.

**3. Maintainability**  
A new database provider or third-party integration can be introduced without rewriting the domain model.

**4. Business-oriented structure**  
Modules represent actual retail capabilities instead of becoming one large collection of unrelated CRUD classes.

**5. Evolution without premature complexity**  
The system can remain a single deployable application while preserving boundaries that could support future extraction if a real scaling requirement appears.

---

## 6. Project Structure

StockFlow uses a **Clean Architecture + Modular Monolith** structure. The repository is organized into four application layers and two test projects.

```text
StockFlow/
│
├── src/
│   │
│   ├── StockFlow.API/
│   │   ├── Controllers/
│   │   ├── Middleware/
│   │   ├── Extensions/
│   │   ├── OpenApi/
│   │   ├── Models/
│   │   ├── Program.cs
│   │   ├── appsettings.json
│   │   └── appsettings.Development.json
│   │
│   ├── StockFlow.Application/
│   │   ├── Features/
│   │   │   ├── Auth/
│   │   │   ├── Categories/
│   │   │   ├── Products/
│   │   │   ├── Suppliers/
│   │   │   ├── Customers/
│   │   │   ├── Orders/
│   │   │   ├── Inventory/
│   │   │   ├── Payments/
│   │   │   ├── PurchaseOrders/
│   │   │   └── Reports/
│   │   │
│   │   ├── Abstractions/
│   │   │   ├── Persistence/
│   │   │   ├── Identity/
│   │   │   └── ExternalServices/
│   │   │
│   │   ├── Common/
│   │   │   ├── Models/
│   │   │   └── Exceptions/
│   │   │
│   │   ├── Mappings/
│   │   │   └── MappingProfile.cs
│   │   └── StockFlow.Application.csproj
│   │
│   ├── StockFlow.Domain/
│   │   ├── Entities/
│   │   ├── Enums/
│   │   ├── ValueObjects/
│   │   ├── Exceptions/
│   │   ├── Common/
│   │   └── StockFlow.Domain.csproj
│   │
│   └── StockFlow.Infrastructure/
│       ├── Persistence/
│       │   ├── Configurations/
│       │   ├── Migrations/
│       │   ├── Seed/
│       │   └── StockFlowDbContext.cs
│       ├── Repositories/
│       ├── Identity/
│       ├── Integrations/
│       │   ├── Payments/
│       │   ├── Email/
│       │   └── Storage/
│       ├── DependencyInjection.cs
│       └── StockFlow.Infrastructure.csproj
│
├── tests/
│   ├── StockFlow.UnitTests/
│   │   ├── Domain/
│   │   ├── Application/
│   │   └── StockFlow.UnitTests.csproj
│   │
│   └── StockFlow.IntegrationTests/
│       ├── Auth/
│       ├── Products/
│       ├── Orders/
│       ├── Inventory/
│       ├── CustomWebApplicationFactory.cs
│       └── StockFlow.IntegrationTests.csproj
│
├── docs/
│   ├── architecture/
│   │   ├── architecture.md
│   │   ├── dependency-diagram.md
│   │   └── order-workflow.md
│   ├── database/
│   │   ├── erd.md
│   │   └── database-design.md
│   └── api/
│       └── api-overview.md
│
├── .github/
│   └── workflows/
│       ├── ci.yml
│       └── cd.yml
│
├── .editorconfig
├── .gitignore
├── .env.example
├── Directory.Build.props
├── Directory.Packages.props
├── Dockerfile
├── docker-compose.yml
├── StockFlow.sln
└── README.md
```

### Layer Responsibilities

| Project | Responsibility |
|---|---|
| **StockFlow.Domain** | Core business entities, value objects, enums, and domain rules |
| **StockFlow.Application** | Use cases, feature logic, DTOs, validators, and abstractions |
| **StockFlow.Infrastructure** | EF Core, SQL Server, repositories, Identity, and external integrations |
| **StockFlow.API** | HTTP endpoints, controllers, middleware, Swagger/OpenAPI, and API composition |
| **StockFlow.UnitTests** | Domain and application logic tests |
| **StockFlow.IntegrationTests** | End-to-end API pipeline and infrastructure integration tests |

### Dependency Direction

```text
StockFlow.API
       │
       ├──────────────► StockFlow.Application
       │                        │
       │                        ▼
       └──────────────► StockFlow.Infrastructure
                                │
                                ├──────────────► StockFlow.Application
                                │
                                └──────────────► StockFlow.Domain
                                         
StockFlow.Application ───────────────────► StockFlow.Domain

StockFlow.Domain
       └── no dependency on outer layers
```

The dependency rule is intentional: **Domain remains independent**, Application depends only on Domain, and Infrastructure implements the abstractions required by Application.

### Feature Organization

Application features are organized by business capability rather than by one global collection of services and DTOs. For example:

```text
Features/
└── Orders/
    ├── DTOs/
    │   ├── CreateOrderRequest.cs
    │   ├── OrderItemRequest.cs
    │   └── OrderResponse.cs
    │
    ├── Validators/
    │   └── CreateOrderValidator.cs
    │
    └── Services/
        ├── IOrderService.cs
        └── OrderService.cs
```

This keeps the code related to one business capability close together and makes the monolith easier to evolve without introducing unnecessary infrastructure.

---

## 7. Business Modules

StockFlow is divided into business-oriented modules.

### Identity

Responsible for:

```text
Users
Roles
UserRoles
Authentication
Authorization
```

### Catalog

Responsible for:

```text
Categories
Products
Suppliers
SupplierProducts
```

### Sales

Responsible for:

```text
Customers
CustomerAddresses
Orders
OrderItems
Payments
```

### Inventory

Responsible for:

```text
Inventories
InventoryTransactions
Stock reservation
Stock adjustment
```

### Procurement

Responsible for:

```text
PurchaseOrders
PurchaseOrderItems
Stock receiving
```

---

## 8. Main Business Flows

### 8.1 Create Order

```text
Customer
   │
   │ POST /api/orders
   ▼
OrderController
   │
   ▼
CreateOrder Use Case
   │
   ├── Validate request
   ├── Load customer
   ├── Load products
   ├── Check available stock
   ├── Calculate order totals
   ├── Create Order
   ├── Create OrderItems
   ├── Reserve inventory
   └── Persist changes
   │
   ▼
Database Transaction
   │
   ▼
201 Created
```

### 8.2 Order Status Workflow

```text
Pending
   │
   ▼
Confirmed
   │
   ▼
Processing
   │
   ▼
Shipped
   │
   ▼
Completed
```

Cancellation is allowed only in valid states according to the business rules.

### 8.3 Purchase & Receiving

```text
Supplier
   ▲
   │
Purchase Order
   │
   ▼
PurchaseOrderItems
   │
   ▼
Receive Stock
   │
   ▼
Inventory
   │
   ▼
InventoryTransaction (+)
```

### 8.4 Payment Flow

```text
Order Created
      │
      ▼
Payment Pending
      │
      ├───────────────┐
      ▼               ▼
   Success          Failure
      │               │
      ▼               ▼
Payment = Paid    Payment = Failed
      │
      ▼
Order continues
```

Third-party payment providers are intended to be integrated through an application-level abstraction so the domain is not coupled directly to a specific provider SDK.

### 8.5 Inventory Movement

All stock changes are represented as explicit transactions:

```text
IMPORT          +100
SALE              -2
RETURN            +1
ADJUSTMENT_IN     +5
ADJUSTMENT_OUT    -3
```

This creates an auditable history rather than storing only a single current quantity.

---

## 9. Database Design

### Core Entities

```text
Users
Roles
UserRoles
Customers
CustomerAddresses
Categories
Products
Suppliers
SupplierProducts
Inventories
Orders
OrderItems
Payments
PurchaseOrders
PurchaseOrderItems
InventoryTransactions
```

### Relationship Overview

```text
Category 1 ─────── N Product

Supplier N ─────── N Product
             │
             └── SupplierProducts

Customer 1 ─────── N Order
Customer 1 ─────── N CustomerAddress

Order 1 ────────── N OrderItem ────────── 1 Product

Order 1 ────────── 0..1 Payment

Supplier 1 ─────── N PurchaseOrder
PurchaseOrder 1 ─ N PurchaseOrderItem ── 1 Product

Product 1 ──────── 1 Inventory
Product 1 ──────── N InventoryTransaction
```

### Important Design Decisions

#### Historical prices are stored on transaction rows

`OrderItems.UnitPrice` records the selling price at order time, while `PurchaseOrderItems.UnitCost` records the purchase cost at procurement time.

This preserves historical business data even when the current product price changes later.

#### Order addresses are snapshotted

Orders keep the recipient information used at the time of purchase. A future change to the customer's profile should not rewrite historical order information.

#### Inventory has an audit trail

`Inventories` stores the current state, while `InventoryTransactions` records why that state changed.

#### Soft deactivation
Products and other business records can be deactivated using status/active flags rather than being physically deleted when historical references must remain valid.

#### Primary Key Strategy & Naming Conventions
- Database uses **snake_case** for tables and columns (e.g., `user_roles`, `order_items`) by leveraging `UseSnakeCaseNamingConvention()`.
- Master data and catalog entities (e.g., `Categories`, `Products`, `Customers`) use `int` for their Primary Key to optimize indexing and storage.
- Transactional and rapidly growing entities (e.g., `Orders`, `Payments`, `InventoryTransactions`, `PurchaseOrders`) use `long` (bigint) for their Primary Key to ensure long-term scalability.

### Entity Relationship Diagram

```mermaid
erDiagram
    USERS ||--o{ USER_ROLES : has
    ROLES ||--o{ USER_ROLES : assigned_to

    USERS ||--o| CUSTOMERS : owns
    CUSTOMERS ||--o{ CUSTOMER_ADDRESSES : has

    CATEGORIES ||--o{ PRODUCTS : contains

    SUPPLIERS ||--o{ SUPPLIER_PRODUCTS : supplies
    PRODUCTS ||--o{ SUPPLIER_PRODUCTS : sourced_from

    PRODUCTS ||--|| INVENTORIES : has

    CUSTOMERS ||--o{ ORDERS : creates
    ORDERS ||--|{ ORDER_ITEMS : contains
    PRODUCTS ||--o{ ORDER_ITEMS : included_in

    ORDERS ||--o| PAYMENTS : paid_by

    SUPPLIERS ||--o{ PURCHASE_ORDERS : receives
    PURCHASE_ORDERS ||--|{ PURCHASE_ORDER_ITEMS : contains
    PRODUCTS ||--o{ PURCHASE_ORDER_ITEMS : purchased_as

    PRODUCTS ||--o{ INVENTORY_TRANSACTIONS : affects
    ORDERS ||--o{ INVENTORY_TRANSACTIONS : generates
    PURCHASE_ORDERS ||--o{ INVENTORY_TRANSACTIONS : generates
    USERS ||--o{ INVENTORY_TRANSACTIONS : creates
```

---

## 10. API Design

StockFlow follows REST-oriented naming and standard HTTP semantics.

### Authentication

```http
POST /api/auth/register
POST /api/auth/login
POST /api/auth/refresh
POST /api/auth/logout
```

### Products

```http
GET    /api/products
GET    /api/products/{id}
POST   /api/products
PUT    /api/products/{id}
DELETE /api/products/{id}
```

### Orders

```http
POST /api/orders
GET  /api/orders
GET  /api/orders/{id}
POST /api/orders/{id}/cancel
PUT  /api/orders/{id}/status
```

### Inventory

```http
GET  /api/inventory
GET  /api/inventory/{productId}
POST /api/inventory/adjust
GET  /api/inventory/transactions
```

### Reporting

```http
GET /api/reports/revenue
GET /api/reports/top-products
GET /api/reports/orders
```

### Pagination Example

```http
GET /api/products?page=1&pageSize=20&sort=price_desc
```

Example response:

```json
{
  "items": [],
  "page": 1,
  "pageSize": 20,
  "totalItems": 154,
  "totalPages": 8
}
```

### HTTP Status Conventions

| Status | Usage |
|---|---|
| `200 OK` | Successful read/update operation |
| `201 Created` | Resource created successfully |
| `204 No Content` | Successful operation without response body |
| `400 Bad Request` | Invalid request / validation failure |
| `401 Unauthorized` | Authentication required or invalid |
| `403 Forbidden` | Authenticated but not permitted |
| `404 Not Found` | Resource does not exist |
| `409 Conflict` | Business/data conflict, including concurrency conflicts |
| `500 Internal Server Error` | Unexpected server failure |

Swagger / OpenAPI is used as the primary interactive API documentation surface.

---

## 11. Security

Security is treated as an application concern rather than as an afterthought.

### Authentication

Planned authentication flow:

```text
Register
   ↓
Password hashing
   ↓
Login
   ↓
Access Token + Refresh Token
   ↓
Authenticated API requests
```

### Authorization

Role-based access is planned around:

```text
Admin
Staff
Customer
```

Sensitive endpoints should enforce authorization at the API boundary.

### Input Validation

The API validates incoming DTOs before executing business operations.

Typical validation concerns include:

- Required fields
- String length
- Numeric ranges
- Valid identifiers
- Quantity greater than zero
- Invalid state transitions

### Secret Management

Secrets must not be committed to source control.

Examples:

```text
Connection strings
JWT signing keys
Payment provider credentials
Cloud storage credentials
SMTP credentials
```

Use environment variables or a secure secret store for deployment environments.

---

## 12. Error Handling & Observability

### Global Exception Handling

The API uses centralized exception handling so controllers do not need repetitive `try/catch` blocks.

A structured error response is preferred:

```json
{
  "status": 400,
  "message": "Product does not exist",
  "errors": []
}
```

### Structured Logging

Serilog is planned for structured logs such as:

```text
INFO     Order ORD-001 created by user 123
INFO     Payment transaction VN123456 succeeded
WARNING  Product 50 is below reorder level
ERROR    Payment processing failed
```

The goal is to make production failures diagnosable without exposing sensitive internal details to API consumers.

---

## 13. Concurrency & Data Integrity

Inventory is one of the most important concurrency scenarios in StockFlow.

### Example

Initial stock:

```text
Stock = 1
```

Two customers submit purchases at approximately the same time:

```text
Customer A → Buy 1
Customer B → Buy 1
```

The system must prevent both requests from successfully consuming the same unit of stock.

The implementation is intended to explore:

- Database transactions
- Optimistic concurrency
- Concurrency tokens / row versioning
- Atomic inventory updates
- Conflict handling
- Idempotency for external operations where applicable

The target is not merely to make the happy path work, but to preserve **inventory invariants under concurrent requests**.

---

## 14. Testing Strategy

Testing is divided into two complementary levels.

### Unit Tests

Business rules and application logic are tested in isolation.

Examples:

```text
CreateOrder_WhenStockIsInsufficient_ShouldFail
Order_CannotMoveFromCompletedToPending
CancelOrder_ShouldRestoreReservedStock
CalculateOrderTotal_ShouldReturnExpectedAmount
```

### Integration Tests

Integration tests verify the behavior of the real application pipeline:

```text
HTTP Request
     ↓
Controller
     ↓
Application
     ↓
EF Core
     ↓
Database
```

Examples:

```text
POST /api/products
POST /api/orders
POST /api/auth/login
PUT /api/orders/{id}/status
```

The project aims to prioritize tests around critical business logic rather than maximizing a coverage percentage for its own sake.

---

## 15. Docker & Deployment

The target deployment model is containerized.

```text
┌────────────────────┐
│   Client / Browser │
└─────────┬──────────┘
          │
          ▼
┌────────────────────┐
│ StockFlow API      │
│ Docker Container   │
└─────────┬──────────┘
          │
          ▼
┌────────────────────┐
│ SQL Server / DB    │
└────────────────────┘
```

For local development, Docker Compose can provide the required infrastructure consistently across machines.

### CI/CD Target

```text
git push
   ↓
GitHub Actions
   ↓
Restore dependencies
   ↓
Build
   ↓
Run tests
   ↓
Build Docker image
   ↓
Deploy
```

Potential hosting targets include Azure, Railway, or Render depending on the final deployment requirements and database support.

---

## 16. Development Workflow

The project follows a feature-oriented Git workflow.

```text
main
  │
  ├── feature/products
  ├── feature/orders
  ├── feature/inventory
  └── feature/auth
```

Typical development cycle:

```text
git checkout -b feature/<feature-name>
        ↓
Implement
        ↓
Run unit tests
        ↓
Run integration tests
        ↓
Build
        ↓
Commit
        ↓
Pull Request
        ↓
CI
        ↓
Merge
```

### Commit examples

```text
feat: add product management
feat: implement order creation workflow
fix: prevent duplicate stock deduction
refactor: simplify order repository
 test: add inventory concurrency tests
 docs: update database diagram
```

---

## 17. Roadmap


## 18. Getting Started

### Prerequisites

Install:

- .NET 10 SDK
- Node.js (v20+ LTS) & npm
- MySQL (v8.0+ or MariaDB)
- Git
- Visual Studio / VS Code / JetBrains Rider
- Docker Desktop *(optional)*

### Clone Repository

```bash
git clone <your-repository-url>
cd stock-flow
```

---

### Environment & Secrets Setup (Cấu hình Môi trường & Bảo mật)
#### 1. Cấu hình Frontend (React / Vite)

1. Di chuyển vào thư mục `frontend`:
   ```bash
   cd frontend
   ```
2. Tạo file `.env` từ file mẫu `.env.example`:
   ```bash
   cp .env.example .env
   ```
   *File `.env` đã được cấu hình sẵn `VITE_API_URL=http://localhost:5075/api`. Nếu muốn test Google Sign-In, bạn có thể điền `VITE_GOOGLE_CLIENT_ID` của mình vào đây.*
3. Cài đặt packages và khởi chạy Frontend:
   ```bash
   npm install
   npm run dev
   ```
   *Ứng dụng giao diện sẽ chạy tại `http://localhost:5173`.*

---

#### 2. Cấu hình Backend (ASP.NET Core Web API)

Mỗi developer có thể chọn **1 trong 2 cách** để cấu hình key/mật khẩu trên máy local của mình:

##### Cách A: Dùng .NET User Secrets (Khuyên dùng - Bảo mật tuyệt đối)

```bash
cd backend/src/StockFlow.API

# 1. Cấu hình chuỗi kết nối MySQL trên máy bạn
dotnet user-secrets set "ConnectionStrings:DefaultConnection" "Server=localhost;Port=3306;Database=StockFlowDb;Uid=root;Pwd=mat_khau_mysql_cua_ban;"

# 2. Cấu hình khóa bí mật JWT (tối thiểu 32 ký tự)
dotnet user-secrets set "Jwt:SecretKey" "mat_khau_jwt_super_secret_cua_ban_123456789_!@#"

# 3.  Cấu hình Google Client ID nếu muốn test tính năng Google Login
dotnet user-secrets set "Authentication:Google:ClientId" "your-client-id.apps.googleusercontent.com"
```

Xem lại danh sách secret đã lưu:
```bash
dotnet user-secrets list
```

##### Cách B: Dùng file `appsettings.Local.json` (Dành cho dev thích cấu hình bằng file JSON)
Hệ thống đã hỗ trợ nạp cấu hình từ file `appsettings.Local.json` (file này đã được `.gitignore` bảo vệ, **không bao giờ bị đẩy lên GitHub**):

1. Di chuyển vào thư mục `backend/src/StockFlow.API`:
   ```bash
   cd backend/src/StockFlow.API
   ```
2. Sao chép file mẫu `appsettings.Local.example.json` thành `appsettings.Local.json`:
   ```bash
   cp appsettings.Local.example.json appsettings.Local.json
   ```
3. Mở file `appsettings.Local.json` và điền thông tin thật của bạn (mật khẩu MySQL, JWT Secret, Google Client ID...). Khi khởi chạy, ASP.NET Core sẽ tự động nạp các giá trị này đè lên `appsettings.json`.

---

### Khởi chạy Backend & Migration Database

1. Apply EF Core Migrations để tự động tạo cơ sở dữ liệu:
   ```bash
   cd backend/src/StockFlow.API
   dotnet ef database update --project ../StockFlow.Infrastructure
   ```
2. Khởi chạy API server:
   ```bash
   dotnet run
   ```
   *Swagger UI sẽ khả dụng tại: `http://localhost:5075/swagger`.*

### Chạy Tests (Kiểm thử hệ thống)

```bash
# Chạy toàn bộ 173 test cases Backend (Unit Tests & Integration Tests)
dotnet test backend/

# Chạy test Frontend (Vitest)
npm --prefix frontend test
```

---

## 19. Documentation

Project documentation is organized under `docs/`.

```text
docs/
├── architecture/
│   ├── architecture-overview.md
│   ├── request-flow.md
│   └── module-boundaries.md
│
└── database/
    ├── erd.md
    ├── schema-notes.md
    └── business-rules.md
```

Recommended supporting artifacts:

- ERD
- Architecture diagram
- Sequence diagrams for critical workflows
- Swagger/OpenAPI
- Postman collection
- Database migration history
- Deployment documentation

---

## 20. Engineering Goals

StockFlow is intentionally more than a CRUD application.

The project uses a realistic progression:

```text
C# / OOP
   ↓
ASP.NET Core
   ↓
REST API
   ↓
Relational Database
   ↓
EF Core
   ↓
Clean Architecture
   ↓
Business Workflows
   ↓
Authentication / Authorization
   ↓
Transactions / Concurrency
   ↓
Testing
   ↓
Observability
   ↓
Docker
   ↓
CI/CD
   ↓
Cloud Deployment
```

The main engineering principle is:

> **Start with a simple, understandable monolith. Add complexity only when the business or engineering problem justifies it.**

This keeps the project realistic without turning it into an exercise in unnecessary infrastructure.

---

## License

This project is primarily a personal learning and portfolio project. Add a specific license here if the repository will be distributed publicly.

---

## Author

**Quang Bùi**  
Computer Science Student · Backend / Software Engineering Practice
