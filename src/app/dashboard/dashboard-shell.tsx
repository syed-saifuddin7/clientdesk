
"use client";

import { useEffect, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import Link from "next/link";
import { useAuthTransition } from "@/components/auth-transition-provider";
import { authClient } from "@/lib/auth-client";

import {
  Avatar,
  AvatarFallback,
  AvatarImage,
} from "@/components/ui/avatar";

import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuGroup,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

import {
  LayoutDashboard,
  Users,
  ChartNoAxesCombined,
  History,
  Settings,
  LogOut,
  ChevronDown,
  Menu,
  X,
  PanelLeftClose,
  PanelLeftOpen,
  BriefcaseBusiness,
  Warehouse,
  Tag,
  Tags,
  Package,
  ShoppingCart, 
} from "lucide-react";

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const { completeTransition } = useAuthTransition();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);

  const [warehouseOpen, setWarehouseOpen] = useState(
    () =>
      pathname.startsWith("/dashboard/brands") ||
      pathname.startsWith("/dashboard/categories") ||
      pathname.startsWith("/dashboard/products")
  );

  const { data: session } = authClient.useSession();
    useEffect(() => {
      if (session?.user) {
      completeTransition();
      }
    }, [session, completeTransition]);
  const menuItems = [
    {
      name: "Overview",
      href: "/dashboard",
      icon: LayoutDashboard,
    },
    {
      name: "Customers",
      href: "/dashboard/customers",
      icon: Users,
    },
    {
      name: "Orders",
      href: "/dashboard/orders",
      icon: ShoppingCart,
    },
    {
      name: "Analytics",
      href: "/dashboard/analytics",
      icon: ChartNoAxesCombined,
    },
    {
      name: "Activity Logs",
      href: "/dashboard/activity-logs",
      icon: History,
    },
  ];

  const warehouseItems = [
    {
      name: "Brands",
      href: "/dashboard/brands",
      icon: Tag,
    },
    {
      name: "Categories",
      href: "/dashboard/categories",
      icon: Tags,
    },
    {
      name: "Products",
      href: "/dashboard/products",
      icon: Package,
    },
  ];

  const accountItems = [
    {
      name: "Settings",
      href: "/dashboard/settings",
      icon: Settings,
    },
  ];

  const getPageTitle = () => {
    if (pathname === "/dashboard") return "Overview";
    if (pathname.startsWith("/dashboard/customers")) return "Customers";
    if (pathname.startsWith("/dashboard/orders")) return "Orders";
    if (pathname.startsWith("/dashboard/analytics")) return "Analytics";
    if (pathname.startsWith("/dashboard/activity-logs")) return "Activity Logs";
    if (pathname.startsWith("/dashboard/brands")) return "Brands";
    if (pathname.startsWith("/dashboard/categories")) return "Categories";
    if (pathname.startsWith("/dashboard/products")) return "Products";
    if (pathname.startsWith("/dashboard/settings")) return "Settings";

    return "Dashboard";
  };

  const handleLogout = async () => {
    const { error } = await authClient.signOut();

    if (error) {
      alert("Logout failed. Please try again.");
      return;
    }

    router.push("/");
  };

  const userName = session?.user?.name || "User";
  const userEmail = session?.user?.email || "";

  const userInitials =
    userName
      .split(" ")
      .map((word) => word[0])
      .join("")
      .slice(0, 2)
      .toUpperCase() || "U";

  const renderNavigation = (items: typeof menuItems) =>
    items.map((item) => {
      const Icon = item.icon;

      const isActive =
        item.href === "/dashboard"
          ? pathname === item.href
          : pathname.startsWith(item.href);

      return (
        <Link
          key={item.href}
          href={item.href}
          title={sidebarCollapsed ? item.name : undefined}
          onClick={() => setMobileMenuOpen(false)}
          className={`group relative flex w-full items-center rounded-lg py-2.5 text-sm font-medium transition-all ${
            sidebarCollapsed
              ? "justify-center px-0"
              : "gap-3 px-3"
          } ${
            isActive
              ? "bg-blue-500/10 text-blue-500 dark:text-blue-400"
              : "text-muted-foreground hover:bg-accent hover:text-accent-foreground"
          }`}
        >
          <Icon
            size={19}
            strokeWidth={2}
            className={`h-[19px] w-[19px] shrink-0 ${
              isActive
                ? "text-blue-500 dark:text-blue-400"
                : "text-muted-foreground group-hover:text-foreground"
            }`}
          />

          {!sidebarCollapsed && (
            <span className="truncate">{item.name}</span>
          )}

          {isActive && !sidebarCollapsed && (
            <span className="absolute right-3 h-1.5 w-1.5 rounded-full bg-blue-500 dark:bg-blue-400" />
          )}
        </Link>
      );
    });

  const renderWarehouseNavigation = () => {
    const isWarehouseActive =
      pathname.startsWith("/dashboard/brands") ||
      pathname.startsWith("/dashboard/categories") ||
      pathname.startsWith("/dashboard/products");

    return (
      <div>
        <button
          type="button"
          title={sidebarCollapsed ? "Warehouse" : undefined}
          onClick={() => {
            if (sidebarCollapsed) {
              setSidebarCollapsed(false);
              setWarehouseOpen(true);
              return;
            }

            setWarehouseOpen((previous) => !previous);
          }}
          className={`group relative flex w-full items-center rounded-lg py-2.5 text-sm font-medium transition-all ${
            sidebarCollapsed
              ? "justify-center px-0"
              : "justify-between gap-3 px-3"
          } ${
            isWarehouseActive
              ? "bg-blue-500/10 text-blue-500 dark:text-blue-400"
              : "text-muted-foreground hover:bg-accent hover:text-accent-foreground"
          }`}
        >
          <span className="flex min-w-0 items-center gap-3">
            <Warehouse
              size={19}
              strokeWidth={2}
              className={`h-[19px] w-[19px] shrink-0 ${
                isWarehouseActive
                  ? "text-blue-500 dark:text-blue-400"
                  : "text-muted-foreground group-hover:text-foreground"
              }`}
            />

            {!sidebarCollapsed && (
              <span className="truncate">Warehouse</span>
            )}
          </span>

          {!sidebarCollapsed && (
            <ChevronDown
              size={16}
              className={`shrink-0 transition-transform duration-200 ${
                warehouseOpen ? "rotate-180" : ""
              }`}
            />
          )}

          {isWarehouseActive && sidebarCollapsed && (
            <span className="absolute right-1 top-2 h-1.5 w-1.5 rounded-full bg-blue-500 dark:bg-blue-400" />
          )}
        </button>

        {!sidebarCollapsed && warehouseOpen && (
          <div className="ml-[22px] mt-1 space-y-1 border-l border-sidebar-border pl-4">
            {warehouseItems.map((item) => {
              const Icon = item.icon;
              const isActive = pathname.startsWith(item.href);

              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setMobileMenuOpen(false)}
                  className={`group relative flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-all ${
                    isActive
                      ? "bg-blue-500/10 text-blue-500 dark:text-blue-400"
                      : "text-muted-foreground hover:bg-accent hover:text-accent-foreground"
                  }`}
                >
                  <Icon
                    size={17}
                    className={`shrink-0 ${
                      isActive
                        ? "text-blue-500 dark:text-blue-400"
                        : "text-muted-foreground group-hover:text-foreground"
                    }`}
                  />

                  <span className="truncate">{item.name}</span>

                  {isActive && (
                    <span className="absolute right-3 h-1.5 w-1.5 rounded-full bg-blue-500 dark:bg-blue-400" />
                  )}
                </Link>
              );
            })}
          </div>
        )}
      </div>
    );
  };

  return (
    <div className="flex min-h-screen bg-background text-foreground">

      {/* Mobile overlay */}
      {mobileMenuOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/50 backdrop-blur-sm lg:hidden"
          onClick={() => setMobileMenuOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-50 flex h-screen w-[260px] shrink-0 flex-col overflow-hidden border-r border-sidebar-border bg-sidebar text-sidebar-foreground transition-[width,transform] duration-300 lg:sticky lg:top-0 lg:translate-x-0 ${
          sidebarCollapsed ? "lg:w-[80px]" : "lg:w-[260px]"
        } ${
          mobileMenuOpen ? "translate-x-0" : "-translate-x-full"
        }`}
      >

        {/* Brand */}
        <div
          className={`flex h-[76px] shrink-0 items-center border-b border-sidebar-border ${
            sidebarCollapsed
              ? "justify-center px-0"
              : "justify-between px-6"
          }`}
        >
          <Link
            href="/dashboard"
            className="flex min-w-0 items-center justify-center gap-3"
          >
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-blue-500">
              <BriefcaseBusiness
                size={19}
                className="shrink-0 text-white"
              />
            </div>

            {!sidebarCollapsed && (
              <span className="whitespace-nowrap text-xl font-bold tracking-tight">
                Client<span className="text-blue-500 dark:text-blue-400">Desk</span>
              </span>
            )}
          </Link>

          <button
            onClick={() => setMobileMenuOpen(false)}
            className="rounded-lg p-2 text-muted-foreground hover:bg-accent lg:hidden"
            aria-label="Close sidebar"
          >
            <X size={20} />
          </button>
        </div>

        {/* Navigation */}
        <div className="min-h-0 flex-1 overflow-y-auto overflow-x-hidden px-3 py-7">

          {!sidebarCollapsed && (
            <p className="mb-3 px-3 text-[11px] font-semibold uppercase tracking-[0.15em] text-muted-foreground">
              Workspace
            </p>
          )}

          <nav className="space-y-1">
            {renderNavigation(menuItems)}
            {renderWarehouseNavigation()}
          </nav>

          <div className="my-7 border-t border-sidebar-border" />

          {!sidebarCollapsed && (
            <p className="mb-3 px-3 text-[11px] font-semibold uppercase tracking-[0.15em] text-muted-foreground">
              Preferences
            </p>
          )}

          <nav className="space-y-1">
            {renderNavigation(accountItems)}
          </nav>

        </div>

        {/* Sidebar footer */}
        <div
          className={`shrink-0 border-t border-sidebar-border ${
            sidebarCollapsed ? "flex justify-center p-3" : "p-4"
          }`}
        >
          {sidebarCollapsed ? (
            <Avatar
              className="h-10 w-10 shrink-0 border border-border"
              title={userName}
            >
              <AvatarImage src={session?.user?.image || undefined} />
              <AvatarFallback className="bg-blue-500/10 text-sm font-semibold text-blue-500 dark:text-blue-400">
                {userInitials}
              </AvatarFallback>
            </Avatar>
          ) : (
            <div className="flex min-w-0 items-center gap-3 rounded-xl bg-muted p-3">
              <Avatar className="h-9 w-9 shrink-0 border border-border">
                <AvatarImage src={session?.user?.image || undefined} />
                <AvatarFallback className="bg-blue-500/10 text-xs font-semibold text-blue-500 dark:text-blue-400">
                  {userInitials}
                </AvatarFallback>
              </Avatar>

              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-medium text-foreground">
                  {userName}
                </p>

                <p className="truncate text-xs text-muted-foreground">
                  {userEmail}
                </p>
              </div>

              <PanelLeftClose
                size={17}
                className="shrink-0 text-muted-foreground"
              />
            </div>
          )}
        </div>
      </aside>

      {/* Main application */}
      <div className="flex min-w-0 flex-1 flex-col">

        {/* Top navigation */}
        <header className="sticky top-0 z-30 flex h-[76px] shrink-0 items-center justify-between border-b border-border bg-background/95 px-5 backdrop-blur-xl sm:px-8">

          <div className="flex min-w-0 items-center gap-3">

            <button
              onClick={() => setMobileMenuOpen(true)}
              className="rounded-lg p-2 text-muted-foreground transition hover:bg-accent hover:text-foreground lg:hidden"
              aria-label="Open sidebar"
            >
              <Menu size={21} />
            </button>

            <button
              onClick={() => setSidebarCollapsed(!sidebarCollapsed)}
              className="hidden rounded-lg p-2 text-muted-foreground transition hover:bg-accent hover:text-foreground lg:flex"
              title={sidebarCollapsed ? "Expand sidebar" : "Collapse sidebar"}
              aria-label={sidebarCollapsed ? "Expand sidebar" : "Collapse sidebar"}
            >
              {sidebarCollapsed ? (
                <PanelLeftOpen size={20} />
              ) : (
                <PanelLeftClose size={20} />
              )}
            </button>

            <div className="min-w-0">
              <h1 className="text-lg font-semibold tracking-tight">
                {getPageTitle()}
              </h1>

              <p className="hidden text-xs text-muted-foreground sm:block">
                Workspace / {getPageTitle()}
              </p>
            </div>

          </div>

          {/* Profile dropdown */}
          <DropdownMenu>
            <DropdownMenuTrigger className="flex shrink-0 items-center gap-2 rounded-xl border border-border bg-muted/50 p-2 transition hover:bg-accent">

              <Avatar className="h-8 w-8 shrink-0">
                <AvatarImage src={session?.user?.image || undefined} />

                <AvatarFallback className="bg-blue-500/10 text-xs font-semibold text-blue-500 dark:text-blue-400">
                  {userInitials}
                </AvatarFallback>
              </Avatar>

              <span className="hidden max-w-[120px] truncate text-sm font-medium sm:block">
                {userName}
              </span>

              <ChevronDown
                size={15}
                className="shrink-0 text-muted-foreground"
              />

            </DropdownMenuTrigger>

            <DropdownMenuContent
              align="end"
              className="w-60 border-border bg-popover text-popover-foreground"
            >
              <DropdownMenuGroup>
                <DropdownMenuLabel className="py-3">
                  <p className="font-semibold">{userName}</p>
                  <p className="mt-1 text-xs font-normal text-muted-foreground">
                    {userEmail}
                  </p>
                </DropdownMenuLabel>
              </DropdownMenuGroup>

              <DropdownMenuSeparator />

              <DropdownMenuItem
                onClick={() => router.push("/dashboard/settings")}
                className="cursor-pointer"
              >
                <Settings className="mr-2 h-4 w-4" />
                Settings
              </DropdownMenuItem>

              <DropdownMenuSeparator />

              <DropdownMenuItem
                onClick={handleLogout}
                className="cursor-pointer text-red-500 focus:text-red-500"
              >
                <LogOut className="mr-2 h-4 w-4" />
                Logout
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>

        </header>

        {/* Page content */}
        <main className="min-w-0 flex-1 bg-background p-5 sm:p-7 lg:p-9">
          {children}
        </main>

      </div>
    </div>
  );
}
