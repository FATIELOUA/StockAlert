
import sqlite3
from pathlib import Path
from datetime import date, timedelta
db_path = Path(__file__).resolve().parent / "instance" / "stockalert.db"

def get_db_connection():
    db_path.parent.mkdir(parents=True, exist_ok=True)
    connection = sqlite3.connect(db_path)
    connection.row_factory = sqlite3.Row
    return connection



def create_tables():
    connection = get_db_connection()
    cursor = connection.cursor()

    cursor.execute("""
        CREATE TABLE IF NOT EXISTS products (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            name TEXT NOT NULL,
            category TEXT NOT NULL,
            unit_price REAL NOT NULL CHECK (unit_price > 0),
            initial_stock INTEGER NOT NULL CHECK (initial_stock >= 0),
            current_stock INTEGER NOT NULL CHECK (current_stock >= 0),
            alert_threshold INTEGER NOT NULL CHECK (alert_threshold >= 0)
        )
    """)

    cursor.execute("""
        CREATE TABLE IF NOT EXISTS sales (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            product_id INTEGER NOT NULL,
            quantity INTEGER NOT NULL CHECK (quantity > 0),
            sale_date TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
            FOREIGN KEY (product_id) REFERENCES products(id)
        )
    """)

    connection.commit()
    connection.close()

    
def add_product(name, category, unit_price, initial_stock, alert_threshold):
    connection = get_db_connection()
    cursor = connection.cursor()

    cursor.execute("""
        INSERT INTO products (
            name, category, unit_price,
            initial_stock, current_stock, alert_threshold
        )
        VALUES (?, ?, ?, ?, ?, ?)
    """, (
        name,
        category,
        unit_price,
        initial_stock,
        initial_stock,
        alert_threshold
    ))

    connection.commit()
    connection.close()
def update_product(product_id, name, category, unit_price, initial_stock, alert_threshold):
    connection = get_db_connection()
    cursor = connection.cursor()

    cursor.execute("""
        UPDATE products
        SET name = ?,
            category = ?,
            unit_price = ?,
            initial_stock = ?,
            alert_threshold = ?
        WHERE id = ?
    """, (
        name,
        category,
        unit_price,
        initial_stock,
        alert_threshold,
        product_id
    ))

    connection.commit()

    updated = cursor.rowcount > 0

    connection.close()

    return updated
def delete_product(product_id):
    connection = get_db_connection()
    cursor = connection.cursor()

    cursor.execute(
        "SELECT COUNT(*) FROM sales WHERE product_id = ?",
        (product_id,)
    )

    sales_count = cursor.fetchone()[0]

    if sales_count > 0:
        connection.close()
        return "has_sales"

    cursor.execute(
        "DELETE FROM products WHERE id = ?",
        (product_id,)
    )

    deleted = cursor.rowcount > 0

    connection.commit()
    connection.close()

    return deleted
def add_sale(product_id, quantity):
    connection = get_db_connection()
    cursor = connection.cursor()

    cursor.execute(
        "SELECT current_stock FROM products WHERE id = ?",
        (product_id,)
    )

    product = cursor.fetchone()

    if product is None:
        connection.close()
        return "not_found"

    if quantity <= 0:
        connection.close()
        return "invalid_quantity"

    if quantity > product["current_stock"]:
        connection.close()
        return "insufficient_stock"

    cursor.execute("""
        INSERT INTO sales (product_id, quantity)
        VALUES (?, ?)
    """, (product_id, quantity))

    cursor.execute("""
        UPDATE products
        SET current_stock = current_stock - ?
        WHERE id = ?
    """, (quantity, product_id))

    connection.commit()
    connection.close()

    return "success"
def restock_product(product_id, quantity):
    if quantity <= 0:
        return "invalid_quantity"

    connection = get_db_connection()
    cursor = connection.cursor()

    cursor.execute(
        "SELECT id FROM products WHERE id = ?",
        (product_id,)
    )

    product = cursor.fetchone()

    if product is None:
        connection.close()
        return "not_found"

    cursor.execute("""
        UPDATE products
        SET current_stock = current_stock + ?
        WHERE id = ?
    """, (quantity, product_id))

    connection.commit()
    connection.close()

    return "success"

def get_sales_last_7_days(product_id):
    connection = get_db_connection()
    cursor = connection.cursor()

    cursor.execute("""
        SELECT COALESCE(SUM(quantity), 0)
        FROM sales
        WHERE product_id = ?
        AND date(sale_date) >= date('now', '-6 days')
        AND date(sale_date) <= date('now')
    """, (product_id,))

    total_sales = cursor.fetchone()[0]

    connection.close()

    return total_sales

def get_average_daily_sales(product_id):
    total_sales = get_sales_last_7_days(product_id)
    average = total_sales / 7

    return average

def calculate_stock_autonomy(product_id):
    connection = get_db_connection()
    cursor = connection.cursor()

    cursor.execute(
        "SELECT current_stock FROM products WHERE id = ?",
        (product_id,)
    )

    product = cursor.fetchone()
    connection.close()

    if product is None:
        return "not_found"

    current_stock = product["current_stock"]
    average = get_average_daily_sales(product_id)

    if average == 0:
        return None

    autonomy = current_stock / average

    return autonomy
#la date prévisionnelle de rupture
def calculate_stockout_date(product_id):
    autonomy = calculate_stock_autonomy(product_id)

    if autonomy == "not_found":
        return "not_found"

    if autonomy is None:
        return None

    days_remaining = int(autonomy) if autonomy == int(autonomy) else int(autonomy) + 1

    stockout_date = date.today() + timedelta(days=days_remaining)

    return stockout_date.isoformat()
#niveau d'alerte
def calculate_stock_alert(product_id):
    connection = get_db_connection()
    cursor = connection.cursor()

    cursor.execute("""
        SELECT current_stock, alert_threshold
        FROM products
        WHERE id = ?
    """, (product_id,))

    product = cursor.fetchone()
    connection.close()

    if product is None:
        return "not_found"

    current_stock = product["current_stock"]
    alert_threshold = product["alert_threshold"]

    if current_stock == 0:
        return "Rupture"

    if current_stock <= alert_threshold:
        return "Critique"

    autonomy = calculate_stock_autonomy(product_id)

    if autonomy is None:
        return "Normal"

    if autonomy <= 2:
        return "Critique"

    if autonomy <= 5:
        return "Attention"

    return "Normal"