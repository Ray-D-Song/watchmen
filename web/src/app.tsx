import { lazy, LocationProvider } from 'preact-iso'
import { FolderOpen, Home, Users } from 'lucide-react'
import { RouterProvider } from './contexts/router-context'
import { defineRouter } from './utils/router'
import { FeedbackProvider } from './contexts/feedback-context'
import GlobalErrorBoundary from './components/global-error-boundary'
import AdminSwitcher from './components/admin-switcher'

const Login = lazy(() => import('./pages/login'))
const User = lazy(() => import('./pages/admin/user'))
const Project = lazy(() => import('./pages/project/list'))
const ProjectDetail = lazy(() => import('./pages/project/detail'))
const Forbidden = lazy(() => import('./pages/403'))
const NotFound = lazy(() => import('./pages/404'))
const AdminDashboard = lazy(() => import('./pages/admin/dashboard'))
const MemberDashboard = lazy(() => import('./pages/member/dashboard'))

const { AppRoutes, getBreadcrumbs, getMetaByPath, navRoute } = defineRouter([
  {
    path: '/home',
    component: AdminSwitcher(AdminDashboard, MemberDashboard),
    meta: {
      title: '首页',
      icon: Home,
    },
  },
  {
    path: '/admin/user',
    component: User,
    meta: {
      title: '用户管理',
      icon: Users,
      auth: 'admin',
    },
  },
  {
    path: '/project',
    component: Project,
    meta: {
      title: '项目管理',
      icon: FolderOpen,
    },
  },
  {
    path: '/project/detail',
    component: ProjectDetail,
    meta: {
      title: '项目详情',
      showInSidebar: false,
    },
  },
], [
  {
    path: '/login',
    component: Login,
  },
  {
    path: '/403',
    component: Forbidden,
  },
  {
    path: '/404',
    component: NotFound,
  },
  {
    default: true,
    component: NotFound,
  },
])

export default function App() {
  return (
    <GlobalErrorBoundary>
      <LocationProvider>
        <FeedbackProvider>
          <RouterProvider value={{ getBreadcrumbs, getMetaByPath, navRoute }}>
            <AppRoutes />
          </RouterProvider>
        </FeedbackProvider>
      </LocationProvider>
    </GlobalErrorBoundary>
  )
}
