import { useState } from "react";
import { Link } from "react-router-dom";
import api, { formatApiErrorDetail } from "@/lib/api";
import { mediaUrl } from "@/lib/api";
import { useCart } from "@/context/CartContext";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";
import { Lock } from "lucide-react";

export default function Checkout() {
  const { items, total } = useCart();
  const [form, setForm] = useState({ full_name: "", address: "", city: "", zip_code: "", phone: "" });
  const [loading, setLoading] = useState(false);

  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  const submit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const payload = {
        items: items.map((i) => ({ product_id: i.product_id, name: i.name, price: i.price, qty: i.qty, size: i.size, image_url: i.image_url })),
        shipping: form,
        origin_url: window.location.origin,
      };
      const { data } = await api.post("/checkout/session", payload);
      window.location.href = data.url; // redirect to Stripe hosted checkout
    } catch (err) {
      toast.error(formatApiErrorDetail(err.response?.data?.detail));
      setLoading(false);
    }
  };

  if (items.length === 0) {
    return (
      <div className="max-w-md mx-auto px-5 py-24 text-center">
        <p className="text-muted-foreground">Votre panier est vide.</p>
        <Link to="/boutique"><Button className="rounded-full mt-4 px-6">Voir la boutique</Button></Link>
      </div>
    );
  }

  return (
    <div className="max-w-[1100px] mx-auto px-5 md:px-8 py-12 grid lg:grid-cols-2 gap-12">
      <div>
        <h1 className="font-display text-4xl font-semibold tracking-tight mb-8">Livraison &amp; paiement</h1>
        <form onSubmit={submit} className="space-y-5" data-testid="checkout-form">
          <div>
            <Label>Nom complet</Label>
            <Input required data-testid="ship-name" value={form.full_name} onChange={set("full_name")} className="mt-1.5 rounded-xl" />
          </div>
          <div>
            <Label>Adresse</Label>
            <Input required data-testid="ship-address" value={form.address} onChange={set("address")} className="mt-1.5 rounded-xl" />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <Label>Ville</Label>
              <Input required data-testid="ship-city" value={form.city} onChange={set("city")} className="mt-1.5 rounded-xl" />
            </div>
            <div>
              <Label>Code postal</Label>
              <Input required data-testid="ship-zip" value={form.zip_code} onChange={set("zip_code")} className="mt-1.5 rounded-xl" />
            </div>
          </div>
          <div>
            <Label>Téléphone</Label>
            <Input required data-testid="ship-phone" value={form.phone} onChange={set("phone")} className="mt-1.5 rounded-xl" />
          </div>
          <Button type="submit" data-testid="place-order-btn" disabled={loading} className="w-full rounded-full py-6 text-base">
            <Lock className="h-4 w-4 mr-2" />
            {loading ? "Redirection vers le paiement…" : `Payer ${total.toFixed(2)} €`}
          </Button>
          <p className="text-xs text-muted-foreground text-center">Paiement sécurisé par Stripe. Vous serez redirigé pour régler par carte.</p>
        </form>
      </div>

      <div className="bg-card border border-border rounded-2xl p-6 h-fit">
        <h2 className="font-display text-2xl font-medium mb-5">Récapitulatif</h2>
        <div className="space-y-4">
          {items.map((i) => (
            <div key={i.key} className="flex gap-3">
              <img src={mediaUrl(i.image_url)} alt={i.name} className="h-16 w-14 object-cover rounded-lg" />
              <div className="flex-1 text-sm">
                <p className="font-medium">{i.name}</p>
                <p className="text-muted-foreground">{i.size ? `${i.size} · ` : ""}Qté {i.qty}</p>
              </div>
              <p className="text-sm font-semibold">{(i.price * i.qty).toFixed(2)} €</p>
            </div>
          ))}
        </div>
        <div className="border-t border-border mt-5 pt-4 flex justify-between font-display text-xl font-medium">
          <span>Total</span><span>{total.toFixed(2)} €</span>
        </div>
      </div>
    </div>
  );
}
