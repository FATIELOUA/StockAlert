
from database import create_tables, get_db_connection, db_path

create_tables()

connection = get_db_connection()

cursor = connection.cursor()
cursor.execute("SELECT name FROM sqlite_master WHERE type='table'")

tables = cursor.fetchall()

print("Database path:", db_path)
print("Tables:", [table["name"] for table in tables])

connection.close()