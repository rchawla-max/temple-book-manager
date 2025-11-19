import { initializeApp } from 'firebase/app'
import { getFirestore, collection, doc, setDoc } from 'firebase/firestore'

// Firebase configuration (replace with your actual config)
const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
  appId: import.meta.env.VITE_FIREBASE_APP_ID,
}

// Initialize Firebase
const app = initializeApp(firebaseConfig)
const db = getFirestore(app)

// Book data to seed
const books = [
  {
    id: 'bg-english',
    title: 'Bhagavad Gita (English)',
    unitPrice: 300,
    category: 'Scripture',
    language: 'English',
    description: 'The timeless wisdom of the Bhagavad Gita in English translation',
  },
  {
    id: 'bg-hindi',
    title: 'Bhagavad Gita (Hindi)',
    unitPrice: 250,
    category: 'Scripture',
    language: 'Hindi',
    description: 'भगवद गीता का हिंदी संस्करण',
  },
  {
    id: 'krishna-book',
    title: 'Krishna Book',
    unitPrice: 400,
    category: 'Biography',
    language: 'English',
    description: 'The complete pastimes of Lord Krishna',
  },
]

// Seed function
async function seedBooks() {
  try {
    console.log('Starting book seeding...')
    
    for (const book of books) {
      const bookRef = doc(db, 'books', book.id)
      await setDoc(bookRef, {
        ...book,
        createdAt: new Date(),
        updatedAt: new Date(),
      })
      console.log(`✓ Seeded book: ${book.title}`)
    }
    
    console.log('\n✅ Book seeding completed successfully!')
    console.log(`Total books seeded: ${books.length}`)
  } catch (error) {
    console.error('❌ Error seeding books:', error)
    throw error
  }
}

// Run the seed function
seedBooks()
  .then(() => {
    console.log('\nYou can now close this script.')
    process.exit(0)
  })
  .catch((error) => {
    console.error('Fatal error:', error)
    process.exit(1)
  })
