import { useEffect, useState } from "react";
import { useParams, useSearchParams } from "react-router-dom";
import api from "@/lib/api";
import { SUBCATEGORIES } from "@/lib/categories";
import ProductCard from "@/components/ProductCard";
import { Input } from "@/components/ui/input";
import { Search } from "lucide-react";

const CATS = [
  { slug: "", label: "Tout" },
  { slug: "femmes", label: "Femmes" },
  { slug: "hommes", label: "Hommes" },
  { slug: "enfants", label: "Enfants" },
  { slug: "accessoires", label: "Accessoires" },
];
const TITLES = { femmes: "Femmes", hommes: "Hommes", enfants: "Enfants", accessoires: "Accessoires" };

export default function Shop() {
  const { category } = useParams();
  const [searchParams, setSearchParams] = useSearchParams();
  const sub = searchParams.get("sous") || "";
  const [products, setProducts] = useState([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    const params = {};
    if (category) params.category = category;
    if (sub) params.subcategory = sub;
    if (search) params.search = search;
    api.get("/products", { params }).then((r) => setProducts(r.data)).finally(() => setLoading(false));
  }, [category, sub, search]);

  const subOptions = category ? (SUBCATEGORIES[category] || []) : [];

  const selectSub = (value) => {
    const next = new URLSearchParams(searchParams);
    if (value) next.set("sous", value);
    else next.delete("sous");
    setSearchParams(next);
  };

  return (
    <div className="max-w-[1400px] mx-auto px-5 md:px-8 py-12">
      <h1 className="font-display text-5xl sm:text-6xl font-semibold tracking-tight mb-8" data-testid="shop-title">
        {category ? TITLES[category] : "Toute la boutique"}
      </h1>

      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6">
        <nav className="flex flex-wrap gap-2">
          {CATS.map((c) => {
            const active = (category || "") === c.slug;
            return (
              <a key={c.slug} href={`/boutique/${c.slug}`} data-testid={`filter-${c.slug || "all"}`}
                className={`px-5 py-2 rounded-full text-sm font-medium transition-colors ${active ? "bg-primary text-primary-foreground" : "bg-muted hover:bg-muted/70"}`}>
                {c.label}
              </a>
            );
          })}
        </nav>
        <div className="relative w-full md:w-72">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input data-testid="search-input" value={search} onChange={(e) => setSearch(e.target.value)}
            placeholder="Rechercher…" className="pl-9 rounded-full bg-muted border-0" />
        </div>
      </div>

      {subOptions.length > 0 && (
        <div className="flex flex-wrap gap-2 mb-10 border-t border-border pt-5">
          <button onClick={() => selectSub("")} data-testid="subfilter-all"
            className={`px-4 py-1.5 rounded-full text-xs font-medium uppercase tracking-wider transition-colors ${!sub ? "bg-secondary text-secondary-foreground" : "border border-border hover:border-secondary"}`}>
            Tous
          </button>
          {subOptions.map((s) => (
            <button key={s} onClick={() => selectSub(s)} data-testid={`subfilter-${s}`}
              className={`px-4 py-1.5 rounded-full text-xs font-medium uppercase tracking-wider transition-colors ${sub === s ? "bg-secondary text-secondary-foreground" : "border border-border hover:border-secondary"}`}>
              {s}
            </button>
          ))}
        </div>
      )}

      {loading ? (
        <p className="text-muted-foreground py-20 text-center">Chargement…</p>
      ) : products.length === 0 ? (
        <p className="text-muted-foreground py-20 text-center" data-testid="no-products">Aucun produit trouvé.</p>
      ) : (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-6 md:gap-8">
          {products.map((p) => <ProductCard key={p.id} product={p} />)}
        </div>
      )}
    </div>
  );
}
