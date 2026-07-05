import { useEffect, useRef, useState } from "react";
import { useNavigate, useSearchParams, Link } from "react-router-dom";
import api from "@/lib/api";
import { useCart } from "@/context/CartContext";
import { Button } from "@/components/ui/button";
import { CheckCircle2, XCircle, Loader2 } from "lucide-react";

export default function CheckoutSuccess() {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const { clearCart } = useCart();
  const sessionId = params.get("session_id");
  const [state, setState] = useState("polling"); // polling | success | error | timeout
  const attempts = useRef(0);
  const cleared = useRef(false);

  useEffect(() => {
    if (!sessionId) { setState("error"); return; }

    const poll = async () => {
      if (attempts.current >= 6) { setState("timeout"); return; }
      attempts.current += 1;
      try {
        const { data } = await api.get(`/checkout/status/${sessionId}`);
        if (data.payment_status === "paid") {
          if (!cleared.current) { clearCart(); cleared.current = true; }
          setState("success");
          return;
        }
        if (data.status === "expired") { setState("error"); return; }
        setTimeout(poll, 2000);
      } catch {
        setTimeout(poll, 2000);
      }
    };
    poll();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sessionId]);

  return (
    <div className="max-w-md mx-auto px-5 py-24 text-center" data-testid="checkout-success-page">
      {state === "polling" && (
        <>
          <Loader2 className="h-14 w-14 text-primary mx-auto animate-spin" />
          <h1 className="font-display text-3xl font-semibold tracking-tight mt-6">Vérification du paiement…</h1>
          <p className="text-muted-foreground mt-3">Merci de patienter quelques secondes.</p>
        </>
      )}
      {state === "success" && (
        <div data-testid="order-success">
          <CheckCircle2 className="h-16 w-16 text-primary mx-auto" strokeWidth={1.5} />
          <h1 className="font-display text-4xl font-semibold tracking-tight mt-6">Paiement confirmé !</h1>
          <p className="text-muted-foreground mt-3">Merci pour votre achat chez DH Collection. Votre commande est en préparation.</p>
          <div className="flex gap-3 justify-center mt-8">
            <Button onClick={() => navigate("/mes-commandes")} className="rounded-full px-6">Mes commandes</Button>
            <Button variant="outline" onClick={() => navigate("/boutique")} className="rounded-full px-6 border">Continuer mes achats</Button>
          </div>
        </div>
      )}
      {(state === "error" || state === "timeout") && (
        <>
          <XCircle className="h-16 w-16 text-destructive mx-auto" strokeWidth={1.5} />
          <h1 className="font-display text-3xl font-semibold tracking-tight mt-6">
            {state === "timeout" ? "Paiement en cours de traitement" : "Paiement non finalisé"}
          </h1>
          <p className="text-muted-foreground mt-3">
            {state === "timeout"
              ? "Le statut n'a pas pu être confirmé immédiatement. Consultez vos commandes dans un instant."
              : "Le paiement a été annulé ou a échoué. Vous pouvez réessayer."}
          </p>
          <div className="flex gap-3 justify-center mt-8">
            <Link to="/checkout"><Button className="rounded-full px-6">Réessayer</Button></Link>
            <Link to="/mes-commandes"><Button variant="outline" className="rounded-full px-6 border">Mes commandes</Button></Link>
          </div>
        </>
      )}
    </div>
  );
}
