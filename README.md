# React + Vite + TypeScript Project

A modern React application built with Vite, TypeScript, TailwindCSS, and Firebase.

## Features

- ⚡️ Vite for fast development and building
- ⚛️ React 18 with TypeScript
- 🎨 TailwindCSS for styling
- 🧩 ShadCN UI components (Button, Card, etc.)
- 🔥 Firebase integration (Auth, Firestore)
- 🚦 React Router for navigation
- 📱 Responsive sidebar layout
- 🔧 Firebase Cloud Functions for backend operations

## Getting Started

### Prerequisites

- Node.js 18+ and npm/pnpm/yarn

### Installation

1. Clone the repository and install dependencies:

\`\`\`bash
npm install
# or
pnpm install
# or
yarn install
\`\`\`

2. Set up Firebase environment variables:

   - Copy `.env.example` to `.env.local`:
     \`\`\`bash
     cp .env.example .env.local
     \`\`\`
   
   - Get your Firebase configuration from the [Firebase Console](https://console.firebase.google.com/):
     - Go to Project Settings > General
     - Scroll down to "Your apps" section
     - Copy the config values
   
   - Fill in your `.env.local` file with actual values:
     \`\`\`env
     VITE_FIREBASE_API_KEY=your_actual_api_key
     VITE_FIREBASE_AUTH_DOMAIN=your_project.firebaseapp.com
     VITE_FIREBASE_PROJECT_ID=your_project_id
     VITE_FIREBASE_STORAGE_BUCKET=your_project.appspot.com
     VITE_FIREBASE_MESSAGING_SENDER_ID=123456789
     VITE_FIREBASE_APP_ID=1:123456789:web:abcdef
     \`\`\`

3. Start the development server:

\`\`\`bash
npm run dev
# or
pnpm dev
# or
yarn dev
\`\`\`

4. Open [http://localhost:5173](http://localhost:5173) in your browser

## Project Structure

\`\`\`
src/
├── components/
│   └── ui/              # ShadCN UI components
├── layouts/
│   └── SidebarLayout.tsx # Main layout with sidebar
├── lib/
│   ├── firebase.ts      # Firebase configuration
│   ├── utils.ts         # Utility functions (cn, etc.)
│   └── cloudFunctions.ts # Firebase Cloud Functions
├── App.tsx              # Root component
├── main.tsx             # Entry point with router
└── index.css            # Global styles with Tailwind
\`\`\`

## Available Scripts

- `npm run dev` - Start development server
- `npm run build` - Build for production
- `npm run preview` - Preview production build
- `npm run lint` - Run ESLint

## Adding New Routes

Edit `src/main.tsx` and add new routes to the router configuration:

\`\`\`tsx
const router = createBrowserRouter([
  {
    path: '/',
    element: <App />,
    children: [
      { index: true, element: <HomePage /> },
      { path: 'your-route', element: <YourPage /> },
    ],
  },
])
\`\`\`

## Using Firebase

Import Firebase services from `src/lib/firebase.ts`:

\`\`\`tsx
import { auth, db } from '@/lib/firebase'
import { signInWithEmailAndPassword } from 'firebase/auth'
import { collection, getDocs } from 'firebase/firestore'

// Use auth and db in your components
\`\`\`

## Firebase Cloud Functions

This project includes Firebase Cloud Functions for backend operations.

### Setup Cloud Functions

1. Install Firebase CLI globally:
   \`\`\`bash
   npm install -g firebase-tools
   \`\`\`

2. Login to Firebase:
   \`\`\`bash
   firebase login
   \`\`\`

3. Initialize Firebase in your project (if not already done):
   \`\`\`bash
   firebase init
   \`\`\`
   - Select "Functions" and "Firestore"
   - Choose your Firebase project
   - Select TypeScript
   - Install dependencies

4. Install function dependencies:
   \`\`\`bash
   cd functions
   npm install
   cd ..
   \`\`\`

### Deploy Cloud Functions

Deploy all functions:
\`\`\`bash
firebase deploy --only functions
\`\`\`

Deploy a specific function:
\`\`\`bash
firebase deploy --only functions:recordTransaction
\`\`\`

### Available Cloud Functions

#### `recordTransaction`

Records a book transaction (sale, sponsored, or free distribution).

**Payload:**
\`\`\`typescript
{
  uid: string          // User ID
  bookId: string       // Book ID
  txnType: 'sold' | 'sponsored' | 'free'
  quantity: number     // Must be > 0
  amount: number       // Transaction amount/score
}
\`\`\`

**Business Rules:**
- `sold`: Deducts inventory, adds transaction, increments sold count and score
- `free`: Deducts inventory, adds transaction, but does NOT increment score
- `sponsored`: Adds transaction, increments sponsored count and score, NO inventory change

**Client Usage:**
\`\`\`tsx
import { recordTransaction } from '@/lib/cloudFunctions'
import { useAuth } from '@/context/AuthContext'

function MyComponent() {
  const { currentUser } = useAuth()
  
  const handleSale = async () => {
    try {
      const result = await recordTransaction({
        uid: currentUser!.uid,
        bookId: 'book-123',
        txnType: 'sold',
        quantity: 2,
        amount: 100
      })
      
      console.log('Success:', result.data)
      // result.data contains: transactionId, inventory, stats
    } catch (error) {
      console.error('Error:', error)
    }
  }
  
  return <button onClick={handleSale}>Record Sale</button>
}
\`\`\`

### Local Testing

Run functions locally with the Firebase emulator:
\`\`\`bash
cd functions
npm run serve
\`\`\`

This will start the Functions emulator at `http://localhost:5001`.

### Firestore Security Rules

Security rules are defined in `firestore.rules` and ensure:
- Users can only access their own data
- Transactions and inventory movements are immutable once created
- All operations require authentication

Deploy security rules:
\`\`\`bash
firebase deploy --only firestore:rules
\`\`\`

## Tech Stack

- [Vite](https://vitejs.dev/) - Build tool
- [React](https://react.dev/) - UI library
- [TypeScript](https://www.typescriptlang.org/) - Type safety
- [TailwindCSS](https://tailwindcss.com/) - Styling
- [React Router](https://reactrouter.com/) - Routing
- [Firebase](https://firebase.google.com/) - Backend services
- [ShadCN UI](https://ui.shadcn.com/) - Component library

## License

MIT
