# Corporate Asset Request System - Backend API

ASP.NET Core 8.0 Web API with Entity Framework Core and MySQL.

## Features

- JWT Authentication & Authorization
- Role-based access control (Employee, AssetManager, DepartmentHead, Admin)
- Asset request management workflow
- Inventory management system
- Email notifications via SMTP
- Comprehensive audit logging
- Password reset functionality
- Swagger API documentation

## Quick Setup

### Prerequisites
- .NET 8.0 SDK
- MySQL Server

### Setup Steps
1. Update connection string in `appsettings.json`
2. Configure email settings in `appsettings.json`
3. Run: `dotnet restore`
4. Run: `dotnet run`
5. Access Swagger at: `https://localhost:5001`

### Demo Accounts
- **Admin**: admin@company.com / Admin123!
- **Asset Manager**: jane.smith@company.com / password123  
- **Department Head**: mike.wilson@company.com / password123
- **Employee**: john.doe@company.com / password123

## API Endpoints

### Authentication
- `POST /api/auth/login` - User login
- `GET /api/auth/me` - Get current user
- `POST /api/auth/register` - Register user (Admin only)

### Asset Requests
- `POST /api/assetrequest` - Create request (Employee)
- `GET /api/assetrequest/my-requests` - Get user requests
- `GET /api/assetrequest/pending` - Get pending requests
- `PUT /api/assetrequest/{id}/approve-reject` - Approve/reject

### Inventory
- `GET /api/inventory` - Get inventory
- `PUT /api/inventory/{assetType}` - Update inventory

### Admin
- `GET /api/admin/users` - Get users
- `PUT /api/admin/users/{id}/role` - Update role
- `GET /api/admin/analytics/*` - Analytics endpoints

## Configuration

Update `appsettings.json`:
```json
{
  "ConnectionStrings": {
    "DefaultConnection": "Server=localhost;Database=CorporateAssetRequestDB;User=root;Password=yourpassword;"
  },
  "EmailSettings": {
    "Host": "smtp.gmail.com",
    "Port": 587,
    "Username": "your-email@gmail.com",
    "Password": "your-app-password"
  }
}
```

Database is created automatically on first run with sample data.
Frontend should connect to: `https://localhost:5001/api`
