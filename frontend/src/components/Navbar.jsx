import { Link, useNavigate } from "react-router-dom";
import { useState } from "react";
import { ShoppingBag, Menu, User, LogOut, LayoutDashboard, Search } from "lucide-react";
import { useCart } from "@/context/CartContext";
import { useAuth } from "@/context/AuthContext";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger, DropdownMenuSeparator,
} from "@/components/ui/dropdown-menu";
import {
  Sheet, SheetContent, SheetTrigger,
} from "@/components/ui/sheet";

const CATS = [
  { label: "Femmes", slug: "femmes" },
  { label: "Hommes", slug: "hommes" },
  { label: "Enfants", slug: "enfants" },
  { label: "Accessoires", slug: "accessoires" },
];

export default function Navbar() {
  const { count, setOpen } = useCart();
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleLogout = async () => {
    await logout();
    navigate("/");
  };

  return (
    <header className="sticky top-0 z-40 backdrop-blur-xl bg-background/70 border-b border-border/60">
      <div className="max-w-[1400px] mx-auto px-5 md:px-8 h-20 flex items-center justify-between gap-4">
        <div className="flex items-center gap-8">
          <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
            <SheetTrigger asChild className="lg:hidden">
              <button data-testid="mobile-menu-btn" className="p-1"><Menu className="h-6 w-6" /></button>
            </SheetTrigger>
            <SheetContent side="left" className="w-72">
              <nav className="mt-10 flex flex-col gap-1">
                {CATS.map((c) => (
                  <Link key={c.slug} to={`/boutique/${c.slug}`} onClick={() => setMobileOpen(false)}
                    data-testid={`mobile-nav-${c.slug}`}
                    className="text-2xl font-display font-medium py-3 border-b border-border/50">
                    {c.label}
                  </Link>
                ))}
              </nav>
            </SheetContent>
          </Sheet>

          <Link to="/" data-testid="logo-link" className="flex items-center gap-2.5">
            <img src="https://customer-assets.emergentagent.com/job_apparel-central-58/artifacts/wbm9z0zw_Screenshot_20260705_105949_TikTok.jpg"
              alt="DH Collection" className="h-11 w-11 rounded-full object-cover ring-1 ring-primary/40" />
            <span className="font-display text-2xl font-bold tracking-wide text-primary hidden sm:inline">DH COLLECTION</span>
          </Link>

          <nav className="hidden lg:flex items-center gap-7">
            {CATS.map((c) => (
              <Link key={c.slug} to={`/boutique/${c.slug}`} data-testid={`nav-${c.slug}`}
                className="text-sm font-medium uppercase tracking-widest hover:text-primary transition-colors">
                {c.label}
              </Link>
            ))}
          </nav>
        </div>

        <div className="flex items-center gap-2 md:gap-4">
          <Link to="/boutique" data-testid="nav-search" className="p-2 hover:text-primary transition-colors">
            <Search className="h-5 w-5" />
          </Link>

          {user ? (
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button data-testid="user-menu-btn" className="p-2 hover:text-primary transition-colors">
                  <User className="h-5 w-5" />
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-52">
                <div className="px-2 py-1.5 text-sm font-medium truncate">{user.name}</div>
                <DropdownMenuSeparator />
                <DropdownMenuItem onClick={() => navigate("/mes-commandes")} data-testid="menu-orders">
                  <ShoppingBag className="h-4 w-4 mr-2" /> Mes commandes
                </DropdownMenuItem>
                {user.role === "admin" && (
                  <DropdownMenuItem onClick={() => navigate("/admin")} data-testid="menu-admin">
                    <LayoutDashboard className="h-4 w-4 mr-2" /> Administration
                  </DropdownMenuItem>
                )}
                <DropdownMenuSeparator />
                <DropdownMenuItem onClick={handleLogout} data-testid="menu-logout">
                  <LogOut className="h-4 w-4 mr-2" /> Déconnexion
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          ) : (
            <Link to="/login" data-testid="nav-login" className="p-2 hover:text-primary transition-colors">
              <User className="h-5 w-5" />
            </Link>
          )}

          <button data-testid="open-cart-btn" onClick={() => setOpen(true)}
            className="relative p-2 hover:text-primary transition-colors">
            <ShoppingBag className="h-5 w-5" />
            {count > 0 && (
              <span data-testid="cart-count" className="absolute -top-0.5 -right-0.5 bg-secondary text-secondary-foreground text-[10px] font-bold h-4 min-w-4 px-1 rounded-full flex items-center justify-center">
                {count}
              </span>
            )}
          </button>
        </div>
      </div>
    </header>
  );
}
