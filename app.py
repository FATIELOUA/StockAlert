
from flask import Flask, jsonify, request

from database import (
    get_db_connection,
    add_product,
    update_product,
    delete_product,
    add_sale,
    restock_product
)

app = Flask(__name__)


# GET - Consulter tous les produits
@app.route("/api/products", methods=["GET"])
def get_products():
    connection = get_db_connection()
    cursor = connection.cursor()

    cursor.execute("SELECT * FROM products")
    products = cursor.fetchall()

    connection.close()

    products_list = [dict(product) for product in products]

    return jsonify(products_list)


# POST - Ajouter un produit
@app.route("/api/products", methods=["POST"])
def create_product():
    data = request.get_json()

    if not isinstance(data, dict):
        return jsonify({"error": "Les données sont obligatoires"}), 400

    required_fields = [
        "name", "category", "unit_price",
        "initial_stock", "alert_threshold"
    ]

    for field in required_fields:
        if field not in data:
            return jsonify({"error": f"Champ manquant : {field}"}), 400

    name = str(data["name"]).strip()
    category = str(data["category"]).strip()

    try:
        unit_price = float(data["unit_price"])
        initial_stock = int(data["initial_stock"])
        alert_threshold = int(data["alert_threshold"])
    except (ValueError, TypeError):
        return jsonify({"error": "Valeurs numériques invalides"}), 400

    if not name or not category:
        return jsonify({"error": "Nom et catégorie obligatoires"}), 400

    if unit_price <= 0 or initial_stock < 0 or alert_threshold < 0:
        return jsonify({"error": "Valeurs hors limites"}), 400

    add_product(name, category, unit_price, initial_stock, alert_threshold)

    return jsonify({"message": "Produit ajouté avec succès"}), 201


# PUT - Modifier un produit
@app.route("/api/products/<int:product_id>", methods=["PUT"])
def edit_product(product_id):
    data = request.get_json()

    if not isinstance(data, dict):
        return jsonify({"error": "Les données sont obligatoires"}), 400

    required_fields = [
        "name", "category", "unit_price",
        "initial_stock", "alert_threshold"
    ]

    for field in required_fields:
        if field not in data:
            return jsonify({"error": f"Champ manquant : {field}"}), 400

    name = str(data["name"]).strip()
    category = str(data["category"]).strip()

    try:
        unit_price = float(data["unit_price"])
        initial_stock = int(data["initial_stock"])
        alert_threshold = int(data["alert_threshold"])
    except (ValueError, TypeError):
        return jsonify({"error": "Valeurs numériques invalides"}), 400

    if not name or not category:
        return jsonify({"error": "Nom et catégorie obligatoires"}), 400

    if unit_price <= 0 or initial_stock < 0 or alert_threshold < 0:
        return jsonify({"error": "Valeurs hors limites"}), 400

    updated = update_product(
        product_id, name, category,
        unit_price, initial_stock, alert_threshold
    )

    if not updated:
        return jsonify({"error": "Produit introuvable"}), 404

    return jsonify({"message": "Produit modifié avec succès"}), 200


# DELETE - Supprimer un produit
@app.route("/api/products/<int:product_id>", methods=["DELETE"])
def remove_product(product_id):
    result = delete_product(product_id)

    if result == "has_sales":
        return jsonify({
            "error": "Impossible de supprimer ce produit : il possède un historique de ventes."
        }), 400

    if not result:
        return jsonify({"error": "Produit introuvable"}), 404

    return jsonify({"message": "Produit supprimé avec succès"}), 200


# POST - Enregistrer une vente
@app.route("/api/sales", methods=["POST"])
def create_sale():
    data = request.get_json()

    if not isinstance(data, dict):
        return jsonify({"error": "Les données sont obligatoires"}), 400

    if "product_id" not in data or "quantity" not in data:
        return jsonify({"error": "product_id et quantity sont obligatoires"}), 400

    try:
        product_id = int(data["product_id"])
        quantity = int(data["quantity"])
    except (ValueError, TypeError):
        return jsonify({"error": "Valeurs invalides"}), 400

    result = add_sale(product_id, quantity)

    if result == "not_found":
        return jsonify({"error": "Produit introuvable"}), 404

    if result == "invalid_quantity":
        return jsonify({"error": "La quantité doit être positive"}), 400

    if result == "insufficient_stock":
        return jsonify({"error": "Stock insuffisant"}), 400

    return jsonify({"message": "Vente enregistrée avec succès"}), 201

# GET - Consulter l'historique des ventes
@app.route("/api/sales", methods=["GET"])
def get_sales():
    connection = get_db_connection()
    cursor = connection.cursor()

    cursor.execute("""
        SELECT
            sales.id,
            products.name AS product_name,
            sales.quantity,
            sales.sale_date
        FROM sales
        JOIN products ON sales.product_id = products.id
        ORDER BY sales.sale_date DESC
    """)

    sales = cursor.fetchall()
    connection.close()

    sales_list = [dict(sale) for sale in sales]

    return jsonify(sales_list)
# POST - Réapprovisionner le stock
@app.route("/api/products/<int:product_id>/restock", methods=["POST"])
def restock(product_id):
    data = request.get_json()

    if not isinstance(data, dict) or "quantity" not in data:
        return jsonify({"error": "La quantité est obligatoire"}), 400

    try:
        quantity = int(data["quantity"])
    except (ValueError, TypeError):
        return jsonify({"error": "Quantité invalide"}), 400

    result = restock_product(product_id, quantity)

    if result == "not_found":
        return jsonify({"error": "Produit introuvable"}), 404

    if result == "invalid_quantity":
        return jsonify({"error": "La quantité doit être positive"}), 400

    return jsonify({"message": "Réapprovisionnement effectué avec succès"}), 200

if __name__ == "__main__":
    app.run(debug=True)
