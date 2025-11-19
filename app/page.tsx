import { SidebarLayout } from '../src/layouts/SidebarLayout'

// This is a preview compatibility page
// The actual Vite app runs from src/main.tsx with React Router
export default function Page() {
  return (
    <SidebarLayout>
      <div>
        <h1 className="text-3xl font-bold">Home Page</h1>
        <p className="mt-4 text-muted-foreground">
          This is the Vite + React + TypeScript project preview.
        </p>
        <p className="mt-2 text-sm text-muted-foreground">
          To run locally: npm install, set up .env.local with Firebase config, then npm run dev
        </p>
      </div>
    </SidebarLayout>
  )
}
