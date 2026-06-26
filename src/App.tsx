import { Routes, Route } from 'react-router-dom'
import { Toaster } from 'sonner'
import { SideNav } from '@/components/pole-app/SideNav'
import { BottomNav } from '@/components/pole-app/BottomNav'
import HomePage from '@/pages/HomePage'
import DashboardPage from '@/pages/DashboardPage'
import StacksListPage from '@/pages/StacksListPage'
import StackCreatePage from '@/pages/StackCreatePage'
import StackDetailPage from '@/pages/StackDetailPage'
import DispatchCreatePage from '@/pages/DispatchCreatePage'
import ReturnCreatePage from '@/pages/ReturnCreatePage'
import MapPage from '@/pages/MapPage'

function App() {
  return (
    <div className="flex min-h-screen bg-background">
      <SideNav />
      <main className="flex-1 pb-20 md:pb-0">
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/dashboard" element={<DashboardPage />} />
          <Route path="/map" element={<MapPage />} />
          <Route path="/stacks" element={<StacksListPage />} />
          <Route path="/stacks/new" element={<StackCreatePage />} />
          <Route path="/stacks/:stackId" element={<StackDetailPage />} />
          <Route path="/dispatch/new" element={<DispatchCreatePage />} />
          <Route path="/returns/new" element={<ReturnCreatePage />} />
        </Routes>
      </main>
      <BottomNav />
      <Toaster position="top-center" richColors />
    </div>
  )
}

export default App
