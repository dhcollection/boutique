# PRD — MAISON (Boutique de vêtements)

## Problème initial
"Aide-moi à créer un site de vente de vêtements hommes, femmes et enfants et accessoires."

## Choix utilisateur
- Boutique complète (catalogue + panier + commande)
- Espace admin pour gérer les produits et commandes
- Inscription/connexion classique (email + mot de passe, JWT)
- Style coloré & fun + élégant & minimaliste
- Paiement en ligne : reporté (paiement à la livraison pour l'instant)

## Architecture
- Backend: FastAPI + MongoDB (motor), routes préfixées `/api`
- Auth: JWT via cookie httpOnly (access_token) + fallback Bearer, bcrypt, admin auto-seedé
- Frontend: React 19 + React Router + Tailwind + shadcn/ui, contextes Auth & Cart (localStorage)
- Polices: Clash Display + Satoshi. Thème cobalt/orange sur base blanche.

## Personas
- Client: parcourt, filtre, ajoute au panier, commande, suit ses commandes
- Admin: gère produits (CRUD), suit et met à jour le statut des commandes, voit les stats

## Implémenté (2026-07-05)
- Auth register/login/logout/me + garde de routes (ProtectedRoute, AdminRoute)
- Catalogue produits: liste, filtre par catégorie, recherche
- Page produit + panier + suivi commandes
- Admin: dashboard stats, CRUD produits, gestion statut commandes
- Testé e2e: backend 19/19, frontend OK

## Itération 2 (2026-07-05)
- Rebranding complet "DH Collection" : thème noir & or luxe, logo, police serif (Cormorant Garamond)
- Paiement en ligne Stripe (EUR) : /checkout/session recalcule le prix côté serveur, redirection Stripe Checkout, page /checkout/success avec polling de statut, collection payment_transactions, webhook /api/webhook/stripe
- Upload d'images produit via object storage (Emergent) : endpoint /api/upload (admin), /api/files/{path} public ; l'admin téléverse un fichier avec aperçu
- URLs d'images stockées en chemin relatif + helper mediaUrl (robuste au déploiement)
- Produits de démo supprimés — catalogue vide prêt pour le vrai contenu
- Statuts commande: en_attente_paiement, payee, expediee, livree, annulee

## Backlog (prioritized)
- P2: Emails de confirmation (Resend/SendGrid), wishlist, avis clients
- P2: Pagination catalogue, debounce recherche
- P2: Variantes (couleur/taille) avec stock par variante
- P2: Multi-images par produit (galerie)

## Next tasks
- L'utilisateur ajoute son vrai catalogue via l'admin (avec upload d'images)
- Tester un paiement réel avec la carte test Stripe 4242 4242 4242 4242
