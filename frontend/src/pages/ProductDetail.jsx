import { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import api from "@/lib/api";
import { mediaUrl } from "@/lib/api";
import { useCart } from "@/context/CartContext";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import { Truck, RefreshCw, ShieldCheck } from "lucide-react";

export default function ProductDetail() {
  const { id } = useParams();
  const { addItem } = useCart();
  const [product, setProduct] = useState(null);
  const [size, setSize] = useState(null);

  useEffect(() => {
    api.get(`/products/${id}`).then((r) => {
      setProduct(r.data);
      if (r.data.sizes?.length) setSize(r.data.sizes[0]);
    });
  }, [id]);

  if (!product) return <div className="min-h-[60vh] flex items-center justify-center text-muted-foreground">Chargement…</div>;

  const handleAdd = () => {
    if (product.sizes?.length && !size) return toast.error("Veuillez choisir une taille");
    addItem(product, size);
  };

  return (
    <div className="max-w-[1400px] mx-auto px-5 md:px-8 py-12">
      <div className="grid lg:grid-cols-2 gap-10 lg:gap-16">
        <div className="rounded-2xl overflow-hidden bg-white aspect-[4/5] lg:sticky lg:top-24 self-start">
          <img src={mediaUrl(product.image_url)} alt={product.name} className="h-full w-full object-contain p-4" data-testid="product-image" />
        </div>

        <div className="max-w-lg">
          <p className="text-xs font-bold uppercase tracking-[0.3em] text-primary">{product.category}</p>
          <h1 className="font-display text-4xl sm:text-5xl font-semibold tracking-tighter mt-3" data-testid="product-name">{product.name}</h1>
          <p className="font-display text-3xl font-medium mt-4" data-testid="product-price">{product.price.toFixed(2)} €</p>
          <p className="text-muted-foreground leading-relaxed mt-6">{product.description}</p>

          {product.sizes?.length > 0 && (
            <div className="mt-8">
              <p className="text-xs font-bold uppercase tracking-widest mb-3">Taille</p>
              <div className="flex flex-wrap gap-2">
                {product.sizes.map((s) => (
                  <button key={s} onClick={() => setSize(s)} data-testid={`size-${s}`}
                    className={`min-w-12 px-4 py-2 rounded-full border-2 text-sm font-medium transition-colors ${size === s ? "border-foreground bg-foreground text-background" : "border-border hover:border-foreground"}`}>
                    {s}
                  </button>
                ))}
              </div>
            </div>
          )}

          <div className="mt-8 flex gap-3">
            <Button onClick={handleAdd} data-testid="add-to-cart-btn" disabled={product.stock <= 0}
              className="flex-1 rounded-full py-6 text-base">
              {product.stock > 0 ? "Ajouter au panier" : "Rupture de stock"}
            </Button>
          </div>

          <div className="mt-10 grid grid-cols-3 gap-4 text-center text-xs text-muted-foreground border-t border-border pt-6">
            <div className="flex flex-col items-center gap-1"><Truck className="h-5 w-5" /> Livraison rapide</div>
            <div className="flex flex-col items-center gap-1"><RefreshCw className="h-5 w-5" /> Retours 30j</div>
            <div className="flex flex-col items-center gap-1"><ShieldCheck className="h-5 w-5" /> Paiement sûr</div>
          </div>
        </div>
      </div>
    </div>
  );
}
