import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from '@/components/ui/breadcrumb'
import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import {
  Sidebar,
  SidebarContent,
  SidebarGroup,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarInset,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarProvider,
  SidebarRail,
} from '@/components/ui/sidebar'
import { useLocation } from 'preact-iso'
import { LogOut, User } from 'lucide-react'
import { useMemo, type ReactNode } from 'react'
import { useRouterContext } from '@/contexts/router-context'
import ThemeSwitcher from '@/components/theme-switcher'
import LanguageSwitcher from '@/components/language-switcher'
import GLOBAL_CONFIG from '@/config'
import { useAuth } from '@/hooks/use-auth'
import { useNavigate } from '@/hooks/use-navigate'
import type { NavRoute } from '@/utils/router'

function filterNavRoutes(items: NavRoute[] | undefined, isAdmin: () => boolean): NavRoute[] {
  if (!items) return []

  return items
    .filter(item => item.auth !== 'admin' || isAdmin())
    .map(item => ({
      ...item,
      children: filterNavRoutes(item.children, isAdmin),
    }))
    .filter(item => !item.children || item.children.length > 0 || item.title)
}

export default function MainLayout({ children }: { children: ReactNode }) {
  const location = useLocation()
  const navigate = useNavigate()
  const { logout, isAdmin } = useAuth()
  const { getBreadcrumbs, navRoute } = useRouterContext()

  const filteredNav = useMemo(() => filterNavRoutes(navRoute.children, isAdmin), [navRoute.children, isAdmin])
  const breadcrumbs = getBreadcrumbs(location.path)
  const shouldShowHomeLink = location.path !== '/home'

  const handleLogout = async () => {
    await logout()
    navigate('/login')
  }

  return (
    <SidebarProvider>
      <Sidebar>
        <SidebarHeader>
          <div className="flex items-center gap-2 px-2 py-2">
            <img src={GLOBAL_CONFIG.LOGO_LIGHT} alt="" className="size-8 rounded" />
            <span className="truncate text-base font-semibold group-data-[collapsible=icon]:hidden">
              {GLOBAL_CONFIG.SYSTEM_NAME_TEXT}
            </span>
          </div>
        </SidebarHeader>
        <SidebarContent>
          <SidebarGroup>
            <SidebarGroupLabel>Workspace</SidebarGroupLabel>
            <SidebarMenu>
              {filteredNav.map(item => {
                const Icon = item.icon
                return (
                  <SidebarMenuItem key={item.path}>
                    <SidebarMenuButton
                      isActive={location.path === item.path}
                      tooltip={item.title}
                      onClick={() => navigate(item.path)}
                    >
                      {Icon ? <Icon /> : null}
                      <span>{item.title}</span>
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                )
              })}
            </SidebarMenu>
          </SidebarGroup>
        </SidebarContent>
        <SidebarRail />
      </Sidebar>

      <SidebarInset>
        <header className="sticky top-0 z-10 flex h-14 items-center justify-between gap-3 border-b bg-background/90 px-4 backdrop-blur md:px-6">
          <Breadcrumb>
            <BreadcrumbList>
              {shouldShowHomeLink ? (
                <BreadcrumbItem>
                  <BreadcrumbLink href="/home">首页</BreadcrumbLink>
                </BreadcrumbItem>
              ) : null}
              {breadcrumbs.map((item, index) => (
                <span key={item.path} className="contents">
                  {shouldShowHomeLink || index > 0 ? (
                    <BreadcrumbSeparator />
                  ) : null}
                  <BreadcrumbItem>
                    {index === breadcrumbs.length - 1 ? (
                      <BreadcrumbPage>{item.title}</BreadcrumbPage>
                    ) : (
                      <BreadcrumbLink href={item.path}>{item.title}</BreadcrumbLink>
                    )}
                  </BreadcrumbItem>
                </span>
              ))}
            </BreadcrumbList>
          </Breadcrumb>

          <div className="flex shrink-0 items-center gap-2">
            <ThemeSwitcher />
            <LanguageSwitcher />
            <DropdownMenu>
              <DropdownMenuTrigger render={<Button variant="outline" size="icon-sm" aria-label="User menu" />}>
                <User className="size-4" />
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                <DropdownMenuItem onClick={handleLogout}>
                  <LogOut className="size-4" />
                  Logout
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </header>
        <div className="mx-auto w-full p-6">{children}</div>
      </SidebarInset>
    </SidebarProvider>
  )
}
