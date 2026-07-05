import { Link } from "react-router-dom";
import { useCart } from "@/context/CartContext";
import { mediaUrl } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Plus } from "lucide-react";

const CAT_LABEL = { hommes: "Homme", femmes: "Femme", enfants: "Enfants", accessoires: "Accessoires" };

export default function ProductCard({ product }) {
  const { addItem } = useCart();

  return (
    <div className="group" data-testid={`product-card-${product.id}`}>
      <Link to={`/produit/${product.id}`} className="block">
        <div className="relative overflow-hidden rounded-xl bg-white aspect-[3/4] transition-transform duration-300 group-hover:-translate-y-1">
          <img src={mediaUrl(product.image_url)} alt={product.name}
            className="h-full w-full object-contain p-2 transition-transform duration-500 group-hover:scale-105" />
          {product.featured && (
            <span className="absolute top-3 left-3 bg-secondary text-secondary-foreground text-[10px] font-bold uppercase tracking-widest px-3 py-1 rounded-full">
              Coup de cœur
            </span>
          )}
          <button
            onClick={(e) => { e.preventDefault(); addItem(product, product.sizes?.[0] || null); }}
            data-testid={`quick-add-${product.id}`}
            className="absolute bottom-3 right-3 h-10 w-10 rounded-full bg-primary text-primary-foreground flex items-center justify-center opacity-0 translate-y-2 group-hover:opacity-100 group-hover:translate-y-0 transition-all">
            <Plus className="h-5 w-5" />
          </button>
        </div>
      </Link>
      <div className="mt-3 flex items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="text-[11px] uppercase tracking-widest text-muted-foreground">{CAT_LABEL[product.category]}</p>
          <Link to={`/produit/${product.id}`} className="font-medium hover:text-primary transition-colors line-clamp-1">{product.name}</Link>
        </div>
        <p className="font-display font-semibold whitespace-nowrap">{product.price.toFixed(2)} €</p>
      </div>
    </div>
  );
}
