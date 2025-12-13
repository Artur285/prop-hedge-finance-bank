# Prop Trading Challenge Platform

A comprehensive platform for managing proprietary trading challenges where traders can prove their skills and get funded accounts.

## Features

- 🔐 User Authentication (Registration, Login, JWT)
- 📊 Challenge Management (Create, Track, Evaluate)
- 💹 Trading Dashboard with real-time metrics
- 📈 Performance Tracking and Analytics
- 🏆 Leaderboard System
- 👨‍💼 Admin Panel
- 📱 Responsive Modern UI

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

Create a `.env` file in the `server` directory:
```
PORT=5000
JWT_SECRET=your-secret-key-here-change-in-production
DATABASE_URL=postgresql://user:password@localhost:5432/propchallenges
NODE_ENV=development
```

Create a `.env` file in the `client` directory (optional):
```
REACT_APP_API_URL=http://localhost:5000/api
```

3. Start the development servers:
```bash
npm run dev
```

This will start both the backend server (port 5000) and frontend client (port 3000).

## Project Structure

```
prop-challenge-platform/
├── server/          # Backend API
│   ├── src/
│   │   ├── routes/  # API routes
│   │   ├── models/  # Database models
│   │   ├── middleware/ # Auth middleware
│   │   └── config/  # Configuration
├── client/          # Frontend React app
│   ├── src/
│   │   ├── components/
│   │   ├── pages/
│   │   ├── services/
│   │   └── utils/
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

## License

MIT


