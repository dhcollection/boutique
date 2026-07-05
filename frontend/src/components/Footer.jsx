import { Link } from "react-router-dom";
import { Instagram, Facebook, Twitter } from "lucide-react";

export default function Footer() {
  return (
    <footer className="bg-card text-foreground border-t border-border mt-24">
      <div className="max-w-[1400px] mx-auto px-5 md:px-8 py-16 grid grid-cols-2 md:grid-cols-4 gap-10">
        <div className="col-span-2 md:col-span-1">
          <p className="font-display text-3xl font-bold tracking-wide text-primary">DH COLLECTION</p>
          <p className="text-sm text-muted-foreground mt-4 max-w-xs">L'élégance pour toute la famille. Qualité, raffinement et style intemporel.</p>
        </div>
        <div>
          <p className="text-xs uppercase tracking-widest text-muted-foreground mb-4">Boutique</p>
          <ul className="space-y-2 text-sm">
            <li><Link to="/boutique/femmes" className="hover:text-primary">Femmes</Link></li>
            <li><Link to="/boutique/hommes" className="hover:text-primary">Hommes</Link></li>
            <li><Link to="/boutique/enfants" className="hover:text-primary">Enfants</Link></li>
            <li><Link to="/boutique/accessoires" className="hover:text-primary">Accessoires</Link></li>
          </ul>
        </div>
        <div>
          <p className="text-xs uppercase tracking-widest text-muted-foreground mb-4">Aide</p>
          <ul className="space-y-2 text-sm text-muted-foreground">
            <li>Livraison &amp; retours</li>
            <li>Guide des tailles</li>
            <li>Nous contacter</li>
          </ul>
        </div>
        <div>
          <p className="text-xs uppercase tracking-widest text-muted-foreground mb-4">Suivez-nous</p>
          <div className="flex gap-4">
            <Instagram className="h-5 w-5 hover:text-primary cursor-pointer" />
            <Facebook className="h-5 w-5 hover:text-primary cursor-pointer" />
            <Twitter className="h-5 w-5 hover:text-primary cursor-pointer" />
          </div>
        </div>
      </div>
      <div className="border-t border-border py-6 text-center text-xs text-muted-foreground">
        © 2026 DH Collection. Tous droits réservés.
      </div>
    </footer>
  );
}
