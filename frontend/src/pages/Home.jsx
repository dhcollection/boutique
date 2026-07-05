import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import api from "@/lib/api";
import ProductCard from "@/components/ProductCard";
import { Button } from "@/components/ui/button";

const CATEGORIES = [
  { slug: "femmes", label: "Femmes", img: "https://images.unsplash.com/photo-1584273143981-41c073dfe8f8?crop=entropy&cs=srgb&fm=jpg&ixlib=rb-4.1.0&q=85" },
  { slug: "hommes", label: "Hommes", img: "https://images.unsplash.com/photo-1525451350286-a21d5aef139c?crop=entropy&cs=srgb&fm=jpg&ixlib=rb-4.1.0&q=85" },
  { slug: "enfants", label: "Enfants", img: "https://images.unsplash.com/photo-1557503800-1bdcd9acdc67?crop=entropy&cs=srgb&fm=jpg&ixlib=rb-4.1.0&q=85" },
  { slug: "accessoires", label: "Accessoires", img: "https://images.unsplash.com/photo-1610136649349-0f646f318053?crop=entropy&cs=srgb&fm=jpg&ixlib=rb-4.1.0&q=85" },
];

export default function Home() {
  const [featured, setFeatured] = useState([]);

  useEffect(() => {
    api.get("/products", { params: { featured: true } }).then((r) => setFeatured(r.data.slice(0, 4)));
  }, []);

  return (
    <div>
      {/* Hero */}
      <section className="max-w-[1400px] mx-auto px-5 md:px-8 pt-12 md:pt-20 pb-10">
        <div className="grid lg:grid-cols-2 gap-10 items-center">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.3em] text-primary mb-5">Collection 2026</p>
            <h1 className="font-display text-5xl sm:text-6xl md:text-7xl font-semibold tracking-tighter leading-none">
              L'élégance <span className="text-secondary">colorée</span> pour toute la famille
            </h1>
            <p className="text-base text-muted-foreground mt-6 max-w-md leading-relaxed">
              Femmes, hommes, enfants et accessoires. Des pièces intemporelles et des couleurs qui font sourire.
            </p>
            <div className="flex gap-4 mt-8">
              <Link to="/boutique"><Button data-testid="hero-shop-btn" className="rounded-full px-8 py-6 text-base">Découvrir la boutique</Button></Link>
              <Link to="/boutique/femmes"><Button variant="outline" className="rounded-full px-8 py-6 text-base border-2 border-foreground">Nouveautés</Button></Link>
            </div>
          </div>
          <div className="relative h-[420px] md:h-[560px]">
            <img src="https://images.unsplash.com/photo-1697748403348-260ec3169d87?crop=entropy&cs=srgb&fm=jpg&ixid=M3w4NjA1NTZ8MHwxfHNlYXJjaHwzfHxmYXNoaW9uJTIwbW9kZWwlMjB3aGl0ZSUyMGJhY2tncm91bmR8ZW58MHx8fHwxNzgzMjQ2OTgyfDA&ixlib=rb-4.1.0&q=85"
              alt="Mode" className="absolute right-0 top-0 w-[72%] h-[85%] object-cover rounded-2xl" />
            <img src="https://images.unsplash.com/photo-1636153279424-cb5d1e00f5a2?crop=entropy&cs=srgb&fm=jpg&ixid=M3w4NjA1NTZ8MHwxfHNlYXJjaHwxfHxmYXNoaW9uJTIwbW9kZWwlMjB3aGl0ZSUyMGJhY2tncm91bmR8ZW58MHx8fHwxNzgzMjQ2OTgyfDA&ixlib=rb-4.1.0&q=85"
              alt="Mode" className="absolute left-0 bottom-0 w-[52%] h-[55%] object-cover rounded-2xl border-4 border-background" />
          </div>
        </div>
      </section>

      {/* Marquee ribbon */}
      <section className="bg-primary text-primary-foreground py-4 overflow-hidden">
        <div className="flex whitespace-nowrap animate-marquee">
          {Array(2).fill(0).map((_, k) => (
            <div key={k} className="flex items-center">
              {["Livraison offerte dès 80€", "Retours gratuits 30 jours", "Paiement sécurisé", "Nouvelle collection", "Coton bio"].map((t, i) => (
                <span key={i} className="mx-8 font-display text-xl font-medium">{t} •</span>
              ))}
            </div>
          ))}
        </div>
      </section>

      {/* Categories */}
      <section className="max-w-[1400px] mx-auto px-5 md:px-8 py-20">
        <h2 className="font-display text-4xl sm:text-5xl font-medium tracking-tight mb-10">Explorer par catégorie</h2>
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-5">
          {CATEGORIES.map((c) => (
            <Link key={c.slug} to={`/boutique/${c.slug}`} data-testid={`cat-card-${c.slug}`}
              className="relative group overflow-hidden rounded-2xl aspect-[4/5]">
              <img src={c.img} alt={c.label} className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105" />
              <div className="absolute inset-0 bg-gradient-to-t from-black/50 to-transparent" />
              <div className="absolute bottom-5 left-5 flex items-center gap-2 text-white">
                <span className="font-display text-2xl font-medium">{c.label}</span>
                <ArrowRight className="h-5 w-5 group-hover:translate-x-1 transition-transform" />
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* Featured */}
      {featured.length > 0 && (
        <section className="max-w-[1400px] mx-auto px-5 md:px-8 pb-24">
          <div className="flex items-end justify-between mb-10">
            <h2 className="font-display text-4xl sm:text-5xl font-medium tracking-tight">Coups de cœur</h2>
            <Link to="/boutique" className="text-sm font-medium uppercase tracking-widest hover:text-primary flex items-center gap-1">
              Tout voir <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-6 md:gap-8">
            {featured.map((p) => <ProductCard key={p.id} product={p} />)}
          </div>
        </section>
      )}
    </div>
  );
}
