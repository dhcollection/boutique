import { useNavigate } from "react-router-dom";
import { Minus, Plus, Trash2, ShoppingBag } from "lucide-react";
import { useCart } from "@/context/CartContext";
import { mediaUrl } from "@/lib/api";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";

export default function CartSheet() {
  const { items, open, setOpen, updateQty, removeItem, total } = useCart();
  const navigate = useNavigate();

  const goCheckout = () => {
    setOpen(false);
    navigate("/checkout");
  };

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetContent side="right" className="w-full sm:max-w-md flex flex-col" data-testid="cart-sheet">
        <SheetHeader>
          <SheetTitle className="font-display text-2xl">Votre panier</SheetTitle>
        </SheetHeader>

        {items.length === 0 ? (
          <div className="flex-1 flex flex-col items-center justify-center text-center gap-3 text-muted-foreground">
            <ShoppingBag className="h-12 w-12" strokeWidth={1} />
            <p>Votre panier est vide.</p>
          </div>
        ) : (
          <>
            <div className="flex-1 overflow-y-auto -mx-6 px-6 divide-y divide-border">
              {items.map((i) => (
                <div key={i.key} className="flex gap-4 py-4" data-testid={`cart-item-${i.product_id}`}>
                  <img src={mediaUrl(i.image_url)} alt={i.name} className="h-24 w-20 object-cover rounded-lg bg-muted" />
                  <div className="flex-1 min-w-0">
                    <p className="font-medium truncate">{i.name}</p>
                    {i.size && <p className="text-xs text-muted-foreground">Taille : {i.size}</p>}
                    <p className="text-sm font-semibold mt-1">{i.price.toFixed(2)} €</p>
                    <div className="flex items-center gap-3 mt-2">
                      <button onClick={() => updateQty(i.key, i.qty - 1)} data-testid={`cart-dec-${i.product_id}`} className="p-1 border rounded-full"><Minus className="h-3 w-3" /></button>
                      <span className="text-sm w-5 text-center">{i.qty}</span>
                      <button onClick={() => updateQty(i.key, i.qty + 1)} data-testid={`cart-inc-${i.product_id}`} className="p-1 border rounded-full"><Plus className="h-3 w-3" /></button>
                      <button onClick={() => removeItem(i.key)} data-testid={`cart-remove-${i.product_id}`} className="ml-auto text-muted-foreground hover:text-destructive"><Trash2 className="h-4 w-4" /></button>
                    </div>
                  </div>
                </div>
              ))}
            </div>

            <div className="border-t border-border pt-4 space-y-4">
              <div className="flex justify-between text-lg font-display font-medium">
                <span>Total</span>
                <span data-testid="cart-total">{total.toFixed(2)} €</span>
              </div>
              <Button onClick={goCheckout} data-testid="checkout-btn"
                className="w-full rounded-full py-6 text-base">
                Passer commande
              </Button>
            </div>
          </>
        )}
      </SheetContent>
    </Sheet>
  );
}
