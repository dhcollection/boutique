import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import api from "@/lib/api";
import { mediaUrl } from "@/lib/api";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

const STATUS = {
  en_attente_paiement: { label: "Paiement en attente", cls: "bg-muted text-muted-foreground" },
  payee: { label: "Payée", cls: "bg-primary text-primary-foreground" },
  expediee: { label: "Expédiée", cls: "bg-secondary text-secondary-foreground" },
  livree: { label: "Livrée", cls: "bg-green-600 text-white" },
  annulee: { label: "Annulée", cls: "bg-destructive text-destructive-foreground" },
};

export default function Orders() {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get("/orders").then((r) => setOrders(r.data)).finally(() => setLoading(false));
  }, []);

  return (
    <div className="max-w-3xl mx-auto px-5 md:px-8 py-12">
      <h1 className="font-display text-4xl sm:text-5xl font-semibold tracking-tight mb-8">Mes commandes</h1>
      {loading ? (
        <p className="text-muted-foreground">Chargement…</p>
      ) : orders.length === 0 ? (
        <div className="text-center py-16">
          <p className="text-muted-foreground mb-4">Vous n'avez pas encore de commande.</p>
          <Link to="/boutique"><Button className="rounded-full px-6">Commencer mes achats</Button></Link>
        </div>
      ) : (
        <div className="space-y-5">
          {orders.map((o) => {
            const st = STATUS[o.status] || STATUS.en_attente_paiement;
            return (
              <div key={o.id} className="border border-border rounded-2xl p-5" data-testid={`order-${o.id}`}>
                <div className="flex items-center justify-between mb-4">
                  <div>
                    <p className="text-xs text-muted-foreground">Commande</p>
                    <p className="font-mono text-sm">#{o.id.slice(-8)}</p>
                  </div>
                  <Badge className={st.cls}>{st.label}</Badge>
                </div>
                <div className="space-y-2">
                  {o.items.map((i, idx) => (
                    <div key={idx} className="flex items-center gap-3 text-sm">
                      <img src={mediaUrl(i.image_url)} alt={i.name} className="h-12 w-10 object-cover rounded" />
                      <span className="flex-1">{i.name} {i.size ? `(${i.size})` : ""} × {i.qty}</span>
                      <span className="font-medium">{(i.price * i.qty).toFixed(2)} €</span>
                    </div>
                  ))}
                </div>
                <div className="border-t border-border mt-4 pt-3 flex justify-between font-medium">
                  <span>Total</span><span>{o.total.toFixed(2)} €</span>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
