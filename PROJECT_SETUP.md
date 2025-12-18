# Project Setup Guide

## Quick Start

### 1. Install Dependencies

```bash
# Install root dependencies (concurrently for running both servers)
npm install

# Install all project dependencies
npm run install-all
```

### 2. Database Setup

1. Create PostgreSQL database:
```sql
CREATE DATABASE prop_hedge_finance;
```

2. The database tables will be automatically created when you start the server (see `server/src/index.ts`).

### 3. Environment Configuration

1. Copy environment example files:
```bash
cp server/.env.example server/.env
cp client/.env.example client/.env
```

2. Edit `server/.env`:
```env
PORT=5000
NODE_ENV=development
DATABASE_URL=postgresql://user:password@localhost:5432/prop_hedge_finance
JWT_SECRET=your-super-secret-jwt-key-change-in-production-min-32-chars
CORS_ORIGIN=http://localhost:3000
```

3. Edit `client/.env` (optional):
```env
REACT_APP_API_URL=http://localhost:5000/api
```

### 4. Run Development Servers

```bash
# Run both server and client concurrently
npm run dev

# Or run separately:
npm run dev:server  # Backend on port 5000
npm run dev:client  # Frontend on port 3000
```

## Project Structure

```
prop-hedge-finance-bank-1/
├── server/                    # Backend API (Node.js + Express + TypeScript)
│   ├── src/
│   │   ├── routes/            # API endpoints
│   │   ├── repositories/      # Data access layer (Repository Pattern)
│   │   ├── middleware/        # Authentication & authorization
│   │   └── config/            # Database & app configuration
│   ├── dist/                  # Compiled JavaScript (generated)
│   ├── package.json
│   ├── tsconfig.json
│   └── nodemon.json
├── client/                    # Frontend (React + TypeScript)
│   ├── src/
│   │   ├── pages/             # Page components
│   │   ├── components/        # Reusable components
│   │   ├── services/         # API service layer
│   │   └── context/           # React context providers
│   └── package.json
├── package.json               # Root package.json with workspace scripts
├── .gitignore
└── README.md
```

## Available Scripts

### Root Level
- `npm run install-all` - Install dependencies for all workspaces
- `npm run dev` - Run both server and client in development mode
- `npm run build` - Build both server and client for production
- `npm start` - Start production server

### Server Scripts
- `npm run dev` - Start development server with hot reload
- `npm run build` - Compile TypeScript to JavaScript
- `npm start` - Start production server
- `npm run type-check` - Check TypeScript without compiling

### Client Scripts
- `npm start` - Start development server
- `npm run build` - Build for production

## Database Schema

The system includes the following main tables:

- **users** - User accounts
- **challenges** - Trading challenges
- **trades** - Trading transactions
- **cards** - Payment cards (credit/debit/prepaid)
- **banks** - Bank accounts
- **card_transactions** - Card payment transactions
- **bank_transactions** - Bank transfer transactions
- **remittances** - Money transfer requests
- **payout_requests** - Payout requests
- **banking_systems** - Banking system integrations
- **cloud_payment_gateways** - Payment gateway configurations
- **pricing_structure** - Remittance pricing rules

## Architecture

### Repository Pattern
The project uses the Repository Pattern for data access:
- `cards.repository.ts` - Card data operations
- `banks.repository.ts` - Bank account operations
- `transactions.repository.ts` - Transaction operations

This provides:
- Separation of concerns
- Easier testing
- Code reusability
- Consistent data access

### API Routes
- `/api/auth` - Authentication
- `/api/cards` - Card management
- `/api/banks` - Bank account management
- `/api/remittances` - Money transfers
- `/api/payouts` - Payout requests
- `/api/challenges` - Trading challenges
- `/api/trades` - Trading operations
- `/api/users` - User management

## Development Tips

1. **Hot Reload**: Both server and client support hot reload in development mode
2. **TypeScript**: All code is type-safe with TypeScript
3. **Database Migrations**: Tables are auto-created on server start
4. **Environment Variables**: Never commit `.env` files (they're in `.gitignore`)

## Production Deployment

1. Build the project:
```bash
npm run build
```

2. Set production environment variables in `server/.env`

3. Start the server:
```bash
npm start
```

4. Serve the client build (using nginx, Apache, or similar)

## Troubleshooting

### Database Connection Issues
- Check PostgreSQL is running
- Verify DATABASE_URL in `server/.env`
- Ensure database exists

### Port Already in Use
- Change PORT in `server/.env`
- Kill process using the port: `lsof -ti:5000 | xargs kill`

### TypeScript Errors
- Run `npm run type-check` in server directory
- Ensure all dependencies are installed

## License

MIT

