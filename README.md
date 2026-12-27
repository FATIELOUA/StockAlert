# StockAlert

**StockAlert** is a web-based inventory management application developed as part of a practical project at Wonderful & Co.

It helps manage products, monitor stock levels, record sales and restocking operations, and identify products at risk of running out of stock.

## Features

- **Product Management:** Add, edit, delete, search, and filter products.
- **Sales Management:** Record sales and automatically update available stock.
- **Stock Restocking:** Increase product quantities and update inventory.
- **Stock Alerts:** Identify products according to four statuses: Normal, Attention, Critical, and Out of Stock.
- **Stock Forecasting:** Calculate average daily sales, estimated stock autonomy, and expected stock-out dates.
- **Dashboard:** Display key inventory indicators and sales history.
- **Inventory Value:** Calculate the total value of the available stock based on unit prices and remaining quantities.

## Technologies

| Technology | Purpose |
|---|---|
| HTML5 | Page structure |
| CSS3 | Interface design |
| JavaScript | Frontend interactions |
| Fetch API | Frontend–Backend communication |
| Python | Backend development |
| Flask | REST API |
| SQLite | Database |

## Project Structure

```text
StockAlert/
├── app.py
├── database.py
├── init_db.py
├── requirements.txt
├── templates/
├── static/
│   ├── css/
│   └── js/
└── TESTS.md
```

## Installation and Setup

**1. Clone the repository**

```bash
git clone <repository-url>
cd StockAlert
```

**2. Create a virtual environment**

```bash
python -m venv .venv
```

**3. Activate the environment (Windows)**

```powershell
.\.venv\Scripts\Activate
```

**4. Install dependencies**

```bash
pip install -r requirements.txt
```

**5. Initialize the database**

```bash
python init_db.py
```

**6. Run the application**

```bash
python app.py
```
## API Overview

The application uses REST API endpoints with the following HTTP methods:

- `GET` – Retrieve products.
- `POST` – Add products, record sales, and restock products.
- `PUT` – Update product information.
- `DELETE` – Delete products.


## Project Information

- **Project Name:** StockAlert
- **Organization:** Wonderful & Co
- **Project Type:** Inventory Management Web Application
- **Database:** SQLite
- **Application:** Local Development