# Prop Trading Challenge Platform

A comprehensive platform for managing proprietary trading challenges where traders can prove their skills and get funded accounts, with integrated banking and payment card systems.

## Features

### Core Features
- 🔐 User Authentication (Registration, Login, JWT)
- 📊 Challenge Management (Create, Track, Evaluate)
- 💹 Trading Dashboard with real-time metrics
- 📈 Performance Tracking and Analytics
- 🏆 Leaderboard System
- 👨‍💼 Admin Panel
- 📱 Responsive Modern UI

### Banking & Payment Features
- 💳 **Card Management** - Add, manage credit/debit/prepaid cards
- 🏦 **Bank Account Management** - Link multiple bank accounts
- 💸 **Remittances** - Send money transfers with multi-currency support
- 💰 **Payouts** - Request payouts via cards or bank transfers
- 🔄 **Transaction Tracking** - Complete transaction history
- ☁️ **Cloud Payment Gateway** - Integration with payment processors
- 🏛️ **Banking Systems** - Support for multiple banking providers

## Tech Stack

### Frontend
- React 18 with TypeScript
- Tailwind CSS for styling
- React Router for navigation
- Axios for API calls

### Backend
- Node.js with Express
- TypeScript
- PostgreSQL database
- JWT authentication
- bcrypt for password hashing
- Repository Pattern for data access
- Card & Bank transaction management
- Multi-currency remittance system

## Getting Started

### Prerequisites
- Node.js (v18 or higher)
- PostgreSQL (or use SQLite for development)
- npm or yarn

### Installation

1. Install all dependencies:
```bash
npm run install-all
```

2. Set up environment variables:

Copy the example environment files:
```bash
cp server/.env.example server/.env
cp client/.env.example client/.env
```

Edit `server/.env` with your configuration:
```env
PORT=5000
JWT_SECRET=your-super-secret-jwt-key-change-in-production-min-32-chars
DATABASE_URL=postgresql://user:password@localhost:5432/prop_hedge_finance
NODE_ENV=development
CORS_ORIGIN=http://localhost:3000
```

Edit `client/.env` (optional):
```env
REACT_APP_API_URL=http://localhost:5000/api
```

3. Start the development servers:
```bash
npm run dev
```

This will start both the backend server (port 5000) and frontend client (port 3000).

## Project Structure

```
prop-hedge-finance-bank-1/
├── server/                    # Backend API
│   ├── src/
│   │   ├── routes/            # API routes
│   │   │   ├── auth.ts
│   │   │   ├── cards.ts       # Card management
│   │   │   ├── banks.ts       # Bank account management
│   │   │   ├── remittances.ts # Money transfers
│   │   │   ├── payouts.ts     # Payout requests
│   │   │   └── ...
│   │   ├── repositories/      # Data access layer
│   │   │   ├── cards.repository.ts
│   │   │   ├── banks.repository.ts
│   │   │   └── transactions.repository.ts
│   │   ├── middleware/        # Auth middleware
│   │   └── config/            # Configuration
│   ├── package.json
│   └── tsconfig.json
├── client/                    # Frontend React app
│   ├── src/
│   │   ├── components/
│   │   ├── pages/
│   │   │   ├── Cards.tsx      # Card management UI
│   │   │   ├── Remittances.tsx # Money transfer UI
│   │   │   └── ...
│   │   ├── services/
│   │   └── utils/
│   └── package.json
├── package.json               # Root package.json
└── README.md
```

## API Endpoints

### Authentication
- `POST /api/auth/register` - Register new user
- `POST /api/auth/login` - Login user
- `GET /api/auth/me` - Get current user

### Challenges
- `GET /api/challenges` - Get all active challenges
- `GET /api/challenges/:id` - Get challenge details
- `POST /api/challenges` - Create challenge (admin only)
- `PUT /api/challenges/:id` - Update challenge (admin only)
- `POST /api/challenges/:id/join` - Join a challenge
- `GET /api/challenges/user/my-challenges` - Get user's challenges

### Trading
- `GET /api/trades` - Get user trades (query params: challenge_id, status)
- `POST /api/trades` - Create new trade
- `PUT /api/trades/:id/close` - Close a trade
- `GET /api/trades/portfolio/:challenge_id` - Get portfolio stats

### Users
- `GET /api/users/profile` - Get user profile
- `GET /api/users/leaderboard` - Get leaderboard
- `GET /api/challenges/user/my-challenges` - Get user's challenges

### Cards
- `GET /api/cards` - Get user's cards
- `GET /api/cards/:id` - Get card details
- `POST /api/cards` - Add new card
- `PUT /api/cards/:id` - Update card
- `DELETE /api/cards/:id` - Deactivate card
- `GET /api/cards/:id/transactions` - Get card transactions
- `POST /api/cards/:id/pay` - Process card payment

### Banks
- `GET /api/banks` - Get user's bank accounts
- `GET /api/banks/:id` - Get bank account details
- `POST /api/banks` - Add new bank account
- `PUT /api/banks/:id` - Update bank account
- `DELETE /api/banks/:id` - Deactivate bank account
- `GET /api/banks/:id/transactions` - Get bank transactions
- `POST /api/banks/:id/transfer` - Process bank transfer
- `GET /api/banks/systems/list` - Get available banking systems

### Remittances
- `GET /api/remittances` - Get user's remittances
- `POST /api/remittances` - Create remittance (supports card_id/bank_id)
- `GET /api/remittances/pricing` - Get pricing structure
- `POST /api/remittances/calculate` - Calculate remittance cost
- `PUT /api/remittances/:id/status` - Update remittance status (admin)

### Payouts
- `GET /api/payouts` - Get user's payout requests
- `POST /api/payouts/request` - Create payout request (supports card_id/bank_id)
- `PUT /api/payouts/:id/status` - Update payout status (admin)

## License

MIT


