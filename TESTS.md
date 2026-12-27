# TESTS.md – Projet StockAlert

## 1. Présentation

Ce document présente les tests fonctionnels et techniques réalisés sur l'application StockAlert.

L'objectif est de vérifier le bon fonctionnement des différentes fonctionnalités, la validation des données, la gestion des erreurs et la fiabilité des calculs liés à la gestion du stock.

**Environnement de test :**
- Langage Backend : Python
- Framework : Flask
- Base de données : SQLite
- Frontend : HTML, CSS et JavaScript
- Communication : API REST avec Fetch
- Outils de test : Navigateur Web, Postman et PowerShell

---

## 2. Tests de gestion des produits

### Test 1 : Affichage de la liste des produits
- **Objectif :** Vérifier la récupération et l'affichage des produits enregistrés.
- **Méthode :** GET `/api/products`
- **Résultat attendu :** L'API retourne la liste des produits avec leurs informations.
- **Résultat obtenu :** Les produits sont récupérés et affichés correctement.
- **Statut :** Réussi.

### Test 2 : Ajout d'un produit
- **Objectif :** Vérifier l'enregistrement d'un nouveau produit.
- **Données utilisées :** Jus Orange, catégorie Boissons, prix 8 DH, stock initial 50, seuil 10.
- **Méthode :** POST `/api/products`
- **Résultat attendu :** Le produit est ajouté à la base de données et apparaît dans la liste.
- **Résultat obtenu :** Le produit a été ajouté correctement.
- **Statut :** Réussi.

### Test 3 : Validation du nom du produit
- **Objectif :** Vérifier qu'un produit ne peut pas être ajouté sans nom.
- **Données utilisées :** Nom vide.
- **Résultat attendu :** L'application refuse l'ajout et affiche un message d'erreur.
- **Résultat obtenu :** L'ajout a été refusé.
- **Statut :** Réussi.

### Test 4 : Modification d'un produit
- **Objectif :** Vérifier la modification des informations d'un produit.
- **Données utilisées :** Modification du nom « Jus Orange » en « Jus Orange Test ».
- **Méthode :** PUT `/api/products/{id}`
- **Résultat attendu :** Les nouvelles informations sont enregistrées.
- **Résultat obtenu :** La modification a été effectuée correctement.
- **Statut :** Réussi.

### Test 5 : Suppression d'un produit
- **Objectif :** Vérifier la suppression d'un produit.
- **Méthode :** DELETE `/api/products/{id}`
- **Résultat attendu :** Le produit est supprimé après confirmation.
- **Résultat obtenu :** Le produit de test a été supprimé correctement.
- **Statut :** Réussi.

---

## 3. Tests de gestion des ventes

### Test 6 : Enregistrement d'une vente
- **Objectif :** Vérifier l'enregistrement d'une vente et la diminution du stock.
- **Données utilisées :** Vente de 2 unités de Cafe Premium.
- **Méthode :** POST `/api/sales`
- **Résultat attendu :** La vente est enregistrée et le stock diminue de 2 unités.
- **Résultat obtenu :** Le stock est passé de 98 à 96 unités.
- **Statut :** Réussi.

### Test 7 : Vente supérieure au stock disponible
- **Objectif :** Vérifier qu'une vente ne peut pas dépasser la quantité disponible.
- **Données utilisées :** Tentative de vente de 1 000 unités.
- **Résultat attendu :** L'opération est refusée et le stock reste inchangé.
- **Résultat obtenu :** La vente a été refusée et le stock est resté à 96 unités.
- **Statut :** Réussi.

### Test 8 : Consultation de l'historique des ventes
- **Objectif :** Vérifier l'enregistrement et l'affichage des ventes.
- **Résultat attendu :** Les ventes apparaissent dans l'historique avec les informations correspondantes.
- **Résultat obtenu :** La vente de 2 unités apparaît correctement dans l'historique.
- **Statut :** Réussi.

---

## 4. Tests de réapprovisionnement

### Test 9 : Réapprovisionnement d'un produit
- **Objectif :** Vérifier l'augmentation du stock après un réapprovisionnement.
- **Données utilisées :** Ajout de 10 unités de Cafe Premium.
- **Méthode :** POST `/api/products/{id}/restock`
- **Résultat attendu :** Le stock augmente de 10 unités.
- **Résultat obtenu :** Le stock est passé de 96 à 106 unités.
- **Statut :** Réussi.

### Test 10 : Réapprovisionnement et historique des ventes
- **Objectif :** Vérifier que le réapprovisionnement n'est pas enregistré comme une vente.
- **Résultat attendu :** Le stock augmente sans ajouter une nouvelle vente à l'historique.
- **Résultat obtenu :** Le réapprovisionnement n'a pas été comptabilisé comme une vente.
- **Statut :** Réussi.

---

## 5. Tests de recherche et de filtrage

### Test 11 : Recherche d'un produit
- **Objectif :** Vérifier la recherche d'un produit par son nom.
- **Données utilisées :** Cafe Premium.
- **Résultat attendu :** Seul le produit correspondant à la recherche est affiché.
- **Résultat obtenu :** La recherche fonctionne correctement.
- **Statut :** Réussi.

### Test 12 : Filtrage par état du stock
- **Objectif :** Vérifier le filtrage des produits selon leur statut.
- **Résultat attendu :** La liste affiche uniquement les produits correspondant au filtre sélectionné.
- **Résultat obtenu :** Le filtrage fonctionne correctement.
- **Statut :** Réussi.

---

## 6. Vérification des calculs et des alertes

Les calculs et les indicateurs du Dashboard ont été vérifiés à partir des données des produits et de l'historique des ventes.

Les éléments contrôlés sont :

- Nombre total de produits.
- Nombre de produits critiques.
- Nombre de produits en rupture.
- Moyenne des ventes sur les 7 derniers jours.
- Autonomie estimée du stock en jours.
- Date prévisionnelle de rupture.
- Classification des produits : Normal, Attention, Critique et Rupture.
- Valeur totale du stock à partir du prix unitaire et de la quantité disponible.

**Résultat :** Les calculs et les indicateurs ont été vérifiés dans l'application.

**Statut :** Vérifié.

---

## 7. Vérification des données et de l'API

- Vérification de la réponse JSON de l'API `/api/products`.
- Vérification des identifiants des produits.
- Vérification des quantités disponibles.
- Vérification des seuils d'alerte.
- Vérification des prix unitaires (`unit_price`).
- Vérification des données calculées par le Backend, notamment `sales_per_day`, `autonomy_days` et `status`.

**Résultat :** Les données nécessaires à l'affichage et aux calculs sont correctement retournées par l'API.

**Statut :** Vérifié.

---

## 8. Bilan des tests

Les tests réalisés ont permis de vérifier les principales fonctionnalités de StockAlert :

- Gestion et modification des produits.
- Enregistrement des ventes.
- Contrôle des quantités disponibles.
- Réapprovisionnement du stock.
- Consultation de l'historique.
- Recherche et filtrage.
- Vérification des calculs et des alertes.
- Communication entre le Frontend, le Backend et la base de données SQLite.

Les fonctionnalités principales testées répondent aux résultats attendus.

## 9. Tests complémentaires avant livraison

Les vérifications suivantes restent à effectuer ou à documenter avec leurs résultats :

- Test de l'affichage sur différents formats d'écran (Desktop, Tablet et Mobile).
- Vérification de la conservation des données après redémarrage de l'application.
- Vérification des différents cas limites de validation.
- Vérification finale de la sécurité de l'application.

Ces tests complémentaires permettront de confirmer la stabilité globale de l'application avant sa livraison.
