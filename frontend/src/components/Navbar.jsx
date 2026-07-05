import { Link, useNavigate } from "react-router-dom";
import { useState } from "react";
import { ShoppingBag, Menu, User, LogOut, LayoutDashboard, Search, ChevronRight } from "lucide-react";
import { useCart } from "@/context/CartContext";
import { useAuth } from "@/context/AuthContext";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger, DropdownMenuSeparator,
} from "@/components/ui/dropdown-menu";
import {
  Sheet, SheetContent, SheetTrigger,
} from "@/components/ui/sheet";
import { SUBCATEGORIES } from "@/lib/categories";

const CATS = [
  { label: "Femme", slug: "femmes" },
  { label: "Homme", slug: "hommes" },
  { label: "Enfants", slug: "enfants" },
  { label: "Accessoires", slug: "accessoires" },
];

const splitSubs = (subs) => ({
  mains: subs.filter((s) => !/ans$/i.test(s)),
  sizes: subs.filter((s) => /ans$/i.test(s)),
});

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
            <SheetContent side="left" className="w-72 overflow-y-auto">
              <nav className="mt-10 flex flex-col gap-1">
                {CATS.map((c) => {
                  const { mains, sizes } = splitSubs(SUBCATEGORIES[c.slug] || []);
                  return (
                    <div key={c.slug} className="border-b border-border/50 py-3">
                      <Link to={`/boutique/${c.slug}`} onClick={() => setMobileOpen(false)}
                        data-testid={`mobile-nav-${c.slug}`}
                        className="text-2xl font-display font-medium">
                        {c.label}
                      </Link>
                      <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1">
                        {mains.map((s) => (
                          <Link key={s} to={`/boutique/${c.slug}?sous=${encodeURIComponent(s)}`}
                            onClick={() => setMobileOpen(false)}
                            data-testid={`mobile-sub-${c.slug}-${s}`}
                            className="text-sm text-muted-foreground hover:text-primary">
                            {s}
                          </Link>
                        ))}
                      </div>
                      {sizes.length > 0 && (
                        <details className="mt-2 group/details">
                          <summary className="flex items-center gap-1 cursor-pointer text-sm font-medium text-primary list-none">
                            Taille (6-14 ans)
                            <ChevronRight className="h-4 w-4 transition-transform group-open/details:rotate-90" />
                          </summary>
                          <div className="mt-2 flex flex-wrap gap-2 pl-1">
                            {sizes.map((s) => (
                              <Link key={s} to={`/boutique/${c.slug}?sous=${encodeURIComponent(s)}`}
                                onClick={() => setMobileOpen(false)}
                                data-testid={`mobile-sub-${c.slug}-${s}`}
                                className="px-3 py-1 rounded-full border border-border text-xs hover:border-primary hover:text-primary">
                                {s}
                              </Link>
                            ))}
                          </div>
                        </details>
                      )}
                    </div>
                  );
                })}
              </nav>
            </SheetContent>
          </Sheet>

          <Link to="/" data-testid="logo-link" className="flex items-center gap-2.5">
            <img src="https://customer-assets.emergentagent.com/job_apparel-central-58/artifacts/wbm9z0zw_Screenshot_20260705_105949_TikTok.jpg"
              alt="DH Collection" className="h-11 w-11 rounded-full object-cover ring-1 ring-primary/40" />
            <span className="font-display text-2xl font-bold tracking-wide text-primary hidden sm:inline">DH COLLECTION</span>
          </Link>

          <nav className="hidden lg:flex items-center gap-7">
            {CATS.map((c) => {
              const { mains, sizes } = splitSubs(SUBCATEGORIES[c.slug] || []);
              const hasMenu = mains.length > 0 || sizes.length > 0;
              return (
                <div key={c.slug} className="relative group">
                  <Link to={`/boutique/${c.slug}`} data-testid={`nav-${c.slug}`}
                    className="text-sm font-medium uppercase tracking-widest hover:text-primary transition-colors py-6 inline-block">
                    {c.label}
                  </Link>
                  {hasMenu && (
                    <div className="absolute left-1/2 -translate-x-1/2 top-full pt-1 opacity-0 invisible translate-y-1 group-hover:opacity-100 group-hover:visible group-hover:translate-y-0 transition-all duration-200 z-50">
                      <div className="bg-popover border border-border rounded-xl shadow-2xl p-2 min-w-48"
                        data-testid={`nav-dropdown-${c.slug}`}>
                        {mains.map((s) => (
                          <Link key={s} to={`/boutique/${c.slug}?sous=${encodeURIComponent(s)}`}
                            data-testid={`nav-sub-${c.slug}-${s}`}
                            className="block px-3 py-2 rounded-lg text-sm font-medium hover:bg-muted hover:text-primary transition-colors">
                            {s}
                          </Link>
                        ))}
                        {sizes.length > 0 && (
                          <div className="relative group/size">
                            <button data-testid={`nav-taille-${c.slug}`}
                              className="w-full flex items-center justify-between px-3 py-2 rounded-lg text-sm font-medium hover:bg-muted hover:text-primary transition-colors">
                              Taille <ChevronRight className="h-4 w-4" />
                            </button>
                            <div className="absolute left-full top-0 pl-1 opacity-0 invisible group-hover/size:opacity-100 group-hover/size:visible transition-all duration-200">
                              <div className="bg-popover border border-border rounded-xl shadow-2xl p-2 min-w-32">
                                {sizes.map((s) => (
                                  <Link key={s} to={`/boutique/${c.slug}?sous=${encodeURIComponent(s)}`}
                                    data-testid={`nav-sub-${c.slug}-${s}`}
                                    className="block px-3 py-2 rounded-lg text-sm font-medium hover:bg-muted hover:text-primary transition-colors whitespace-nowrap">
                                    {s}
                                  </Link>
                                ))}
                              </div>
                            </div>
                          </div>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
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
