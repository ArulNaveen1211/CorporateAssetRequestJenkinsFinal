# Corporate Asset Request System - Frontend

React 18 frontend application for the Corporate Asset Request Management System.

## Features

- **Role-based Dashboards** for Employee, Asset Manager, Department Head, and Admin
- **JWT Authentication** with automatic token handling
- **Asset Request Workflow** with real-time status updates
- **Responsive Design** optimized for desktop and mobile
- **Professional UI** with modern components and styling
- **Form Validations** following business requirements
- **Toast Notifications** for user feedback
- **Protected Routes** with role-based access control

## Quick Setup

### Prerequisites
- Node.js 16+ and npm
- Corporate Asset Request API running at `https://localhost:5001`

### Installation & Run
```bash
npm install
npm start
```

Application will start at `http://localhost:3000`

### Environment Configuration
Create `.env` file:
```
REACT_APP_API_URL=https://localhost:5001/api
```

## Demo Accounts

Login with these accounts to test different roles:

| Role | Email | Password |
|------|-------|----------|
| **Employee** | john.doe@company.com | password123 |
| **Asset Manager** | jane.smith@company.com | password123 |
| **Department Head** | mike.wilson@company.com | password123 |
| **Admin** | admin@company.com | Admin123! |

## Project Structure

```
src/
├── components/          # Reusable components
├── contexts/           # React contexts (Auth, Toast)
├── pages/             # Role-based dashboard pages
│   ├── Employee/      # Employee dashboard and features
│   ├── AssetManager/  # Asset Manager dashboard
│   ├── DepartmentHead/# Department Head dashboard
│   └── Admin/         # Admin dashboard
├── services/          # API service layers
├── styles/            # CSS styling
└── utils/             # Utility functions
```

## Key Features by Role

### 👨‍💼 Employee Features
- Submit asset requests with validation
- Track request status and timeline
- View personal request history
- Profile management

### 🔧 Asset Manager Features
- Review pending requests
- Approve/reject with comments
- Monitor inventory levels
- Asset allocation workflow

### 👨‍💻 Department Head Features
- Review escalated high-priority requests
- Final approval authority
- Strategic oversight and comments

### ⚡ Admin Features
- Complete user management
- System analytics and reporting
- Audit log monitoring
- Role assignment and permissions

## API Integration

The frontend communicates with the backend API through:
- **Axios HTTP client** with interceptors
- **JWT token management** with automatic refresh
- **Error handling** with user-friendly messages
- **Loading states** for better UX

## Styling & UI

- **Modern CSS Grid & Flexbox** layouts
- **Professional color scheme** with status indicators
- **Responsive breakpoints** for mobile compatibility
- **Custom components** with consistent styling
- **Loading states** and error handling
- **Toast notifications** for user feedback

## Available Scripts

- `npm start` - Start development server
- `npm build` - Create production build
- `npm test` - Run test suite
- `npm eject` - Eject from Create React App

## Production Build

```bash
npm run build
```

Builds the app for production to the `build` folder.

## Browser Support

- Chrome (latest)
- Firefox (latest) 
- Safari (latest)
- Edge (latest)

## Development Notes

- **React Hooks** used throughout for state management
- **Context API** for global state (auth, notifications)
- **React Router v6** for navigation and protected routes
- **Functional components** with modern React patterns
- **ESLint** configuration for code quality

This frontend provides a complete, professional user interface for corporate asset management with role-based functionality and modern React development practices.
