import { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import api, { formatApiErrorDetail } from "@/lib/api";
import { useCart } from "@/context/CartContext";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";
import { CheckCircle2 } from "lucide-react";

export default function Checkout() {
  const { items, total, clearCart } = useCart();
  const navigate = useNavigate();
  const [form, setForm] = useState({ full_name: "", address: "", city: "", zip_code: "", phone: "" });
  const [loading, setLoading] = useState(false);
  const [done, setDone] = useState(false);

  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  const submit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const payload = {
        items: items.map((i) => ({ product_id: i.product_id, name: i.name, price: i.price, qty: i.qty, size: i.size, image_url: i.image_url })),
        shipping: form,
      };
      await api.post("/orders", payload);
      clearCart();
      setDone(true);
    } catch (err) {
      toast.error(formatApiErrorDetail(err.response?.data?.detail));
    } finally {
      setLoading(false);
    }
  };

  if (done) {
    return (
      <div className="max-w-md mx-auto px-5 py-24 text-center" data-testid="order-success">
        <CheckCircle2 className="h-16 w-16 text-primary mx-auto" strokeWidth={1.5} />
        <h1 className="font-display text-4xl font-semibold tracking-tight mt-6">Commande confirmée !</h1>
        <p className="text-muted-foreground mt-3">Merci pour votre achat. Vous recevrez bientôt votre colis.</p>
        <div className="flex gap-3 justify-center mt-8">
          <Button onClick={() => navigate("/mes-commandes")} className="rounded-full px-6">Mes commandes</Button>
          <Button variant="outline" onClick={() => navigate("/boutique")} className="rounded-full px-6 border-2">Continuer</Button>
        </div>
      </div>
    );
  }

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
        <h1 className="font-display text-4xl font-semibold tracking-tight mb-8">Livraison</h1>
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
            {loading ? "Traitement…" : `Confirmer la commande — ${total.toFixed(2)} €`}
          </Button>
          <p className="text-xs text-muted-foreground text-center">Paiement à la livraison (le paiement en ligne pourra être ajouté).</p>
        </form>
      </div>

      <div className="bg-muted rounded-2xl p-6 h-fit">
        <h2 className="font-display text-2xl font-medium mb-5">Récapitulatif</h2>
        <div className="space-y-4">
          {items.map((i) => (
            <div key={i.key} className="flex gap-3">
              <img src={i.image_url} alt={i.name} className="h-16 w-14 object-cover rounded-lg" />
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
