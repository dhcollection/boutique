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
- Catalogue produits: liste, filtre par catégorie (hommes/femmes/enfants/accessoires), recherche
- Page produit avec sélection de taille + ajout au panier
- Panier (Sheet) avec quantités/total, checkout (adresse) → création commande
- Page "Mes commandes"
- Admin: dashboard stats, CRUD produits (dialog), gestion statut commandes
- 8 produits de démonstration seedés
- Testé e2e: backend 15/15, frontend 100%

## Backlog (prioritized)
- P1: Intégration paiement en ligne (Stripe) au checkout
- P1: Upload d'images produit (object storage) au lieu d'URL
- P2: Wishlist / favoris, avis clients
- P2: Pagination catalogue, debounce recherche
- P2: Emails de confirmation de commande (Resend/SendGrid)
- P2: Gestion des variantes (couleur/taille) avec stock par variante

## Next tasks
- Confirmer avec l'utilisateur l'ajout de Stripe et l'upload d'images
- Laisser l'utilisateur ajouter son vrai contenu produit via l'admin
