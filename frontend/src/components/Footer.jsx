import { Link } from "react-router-dom";
import { Instagram, Facebook, Twitter } from "lucide-react";

export default function Footer() {
  return (
    <footer className="bg-foreground text-background mt-24">
      <div className="max-w-[1400px] mx-auto px-5 md:px-8 py-16 grid grid-cols-2 md:grid-cols-4 gap-10">
        <div className="col-span-2 md:col-span-1">
          <p className="font-display text-3xl font-bold tracking-tighter">MAISON<span className="text-secondary">.</span></p>
          <p className="text-sm text-background/60 mt-4 max-w-xs">La mode pour toute la famille. Élégance, qualité et couleur.</p>
        </div>
        <div>
          <p className="text-xs uppercase tracking-widest text-background/50 mb-4">Boutique</p>
          <ul className="space-y-2 text-sm">
            <li><Link to="/boutique/femmes" className="hover:text-secondary">Femmes</Link></li>
            <li><Link to="/boutique/hommes" className="hover:text-secondary">Hommes</Link></li>
            <li><Link to="/boutique/enfants" className="hover:text-secondary">Enfants</Link></li>
            <li><Link to="/boutique/accessoires" className="hover:text-secondary">Accessoires</Link></li>
          </ul>
        </div>
        <div>
          <p className="text-xs uppercase tracking-widest text-background/50 mb-4">Aide</p>
          <ul className="space-y-2 text-sm text-background/80">
            <li>Livraison &amp; retours</li>
            <li>Guide des tailles</li>
            <li>Nous contacter</li>
          </ul>
        </div>
        <div>
          <p className="text-xs uppercase tracking-widest text-background/50 mb-4">Suivez-nous</p>
          <div className="flex gap-4">
            <Instagram className="h-5 w-5 hover:text-secondary cursor-pointer" />
            <Facebook className="h-5 w-5 hover:text-secondary cursor-pointer" />
            <Twitter className="h-5 w-5 hover:text-secondary cursor-pointer" />
          </div>
        </div>
      </div>
      <div className="border-t border-background/10 py-6 text-center text-xs text-background/50">
        © 2026 MAISON. Tous droits réservés.
      </div>
    </footer>
  );
}
