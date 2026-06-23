import { ReactNode, useState, useEffect } from "react";
import { useLocation } from "wouter";
import { SidebarProvider, useSidebar, Sidebar, SidebarContent, SidebarHeader, SidebarFooter, SidebarMenu, SidebarMenuItem, SidebarMenuButton, SidebarTrigger } from "@/components/ui/sidebar";
import { Link } from "wouter";
import { LayoutDashboard, CalendarDays, Timer, FileText, BarChart3, Map, Settings, ChevronRight } from "lucide-react";
import { useGetMe, getGetMeQueryKey } from "@/api-client";
import { cn } from "@/lib/utils";
import { NAV_ITEMS } from "@/lib/constants";
import { Header } from "./Header";

// Icon map for navigation
const ICON_MAP: Record<string, React.ComponentType<{ className?: string }>> = {
  "LayoutDashboard": LayoutDashboard,
  "CalendarDays": CalendarDays,
  "Timer": Timer,
  "FileText": FileText,
  "BarChart3": BarChart3,
  "Map": Map,
  "Settings": Settings,
};


interface AppLayoutProps {
  children: ReactNode;
}

function AppSidebar() {
  const [location] = useLocation();
  const { state } = useSidebar();
  const { data: user } = useGetMe({ query: { queryKey: getGetMeQueryKey() } });
  const isCollapsed = state === "collapsed";

  return (
    <Sidebar className="border-r border-border/50">
      {/* Logo Section */}
      <SidebarHeader className="border-b border-border/30 bg-background/50 p-0">
        <div className="flex items-center justify-between px-4 py-3">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-primary to-primary/70 flex items-center justify-center shrink-0 shadow-sm">
              <LayoutDashboard className="w-5 h-5 text-primary-foreground" />
            </div>
            {!isCollapsed && (
              <div>
                <h1 className="font-black text-base tracking-tight text-foreground">StudyMate</h1>
                <p className="text-[10px] text-muted-foreground font-medium">{user?.planMonth ?? "This Month"}</p>
              </div>
            )}
          </div>
          <SidebarTrigger className="h-7 w-7 md:hidden rounded-lg hover:bg-accent transition-colors" />
        </div>
      </SidebarHeader>

      {/* Navigation */}
      <SidebarContent className="px-2 py-4">
        <SidebarMenu className="space-y-1">
          {NAV_ITEMS.map((item) => {
            const active = location === item.path;
            const Icon = ICON_MAP[item.icon];
            return (
              <SidebarMenuItem key={item.path}>
                <SidebarMenuButton 
                  asChild 
                  isActive={active} 
                  className={cn(
                    "h-10 px-3 rounded-lg font-medium transition-all duration-200 relative group",
                    active 
                      ? "bg-primary/10 text-primary before:absolute before:left-0 before:top-0 before:bottom-0 before:w-1 before:rounded-r-lg before:bg-primary" 
                      : "text-muted-foreground hover:text-foreground hover:bg-accent/50"
                  )}
                >
                  <Link href={item.path} className="flex items-center gap-3 w-full">
                    {Icon && <Icon className={cn(
                      "w-5 h-5 shrink-0 transition-all duration-200",
                      active ? "text-primary" : "text-muted-foreground group-hover:text-foreground"
                    )} />}
                    <span className="text-sm">{item.name}</span>
                    {active && !isCollapsed && (
                      <ChevronRight className="w-4 h-4 ml-auto opacity-60" />
                    )}
                  </Link>
                </SidebarMenuButton>
              </SidebarMenuItem>
            );
          })}
        </SidebarMenu>
      </SidebarContent>

      {/* User Profile Footer */}
      <SidebarFooter className="border-t border-border/30 bg-background/50 p-2">
        {user && (
          <div className="flex items-center gap-3 px-3 py-2.5 rounded-lg bg-gradient-to-r from-primary/5 to-transparent border border-primary/10 hover:from-primary/10 transition-all duration-200 cursor-default">
            <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-primary to-primary/70 flex items-center justify-center text-primary-foreground font-bold text-[12px] uppercase shrink-0 shadow-sm">
              {(user.name ?? "S").charAt(0)}
            </div>
            {!isCollapsed && (
              <div className="flex-1 min-w-0">
                <p className="text-sm font-semibold text-foreground truncate">{user.name}</p>
                <p className="text-[10px] text-muted-foreground truncate font-medium capitalize">
                  {(user.profileType ?? "student").replace(/_/g, " ")}
                </p>
              </div>
            )}
          </div>
        )}
      </SidebarFooter>
    </Sidebar>
  );
}

export function AppLayout({ children }: AppLayoutProps) {
  const [isMobile, setIsMobile] = useState(false);

  useEffect(() => {
    const checkMobile = () => setIsMobile(window.innerWidth < 768);
    checkMobile();
    window.addEventListener("resize", checkMobile);
    return () => window.removeEventListener("resize", checkMobile);
  }, []);

  return (
    <SidebarProvider>
      <div className="min-h-screen bg-background/95 flex w-full">
        {/* Sidebar */}
        <AppSidebar />

        {/* Main Content Area */}
        <div className="flex-1 flex flex-col min-h-screen">
          {/* Header */}
          <Header />

          {/* Main Content */}
          <main className="flex-1 overflow-y-auto w-full bg-gradient-to-b from-background to-background/50">
            <div className="p-4 md:p-6 lg:p-8 w-full">
              <div className="mx-auto max-w-7xl animate-in fade-in duration-300">
                {children}
              </div>
            </div>
          </main>
        </div>
      </div>
    </SidebarProvider>
  );
}