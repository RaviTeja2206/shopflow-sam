"""
One-time migration and seed Lambda.
Invoke manually after first SAM deploy:
  aws lambda invoke --function-name shopflow-migration --profile terraform-dev --region ap-south-1 response.json
"""
import asyncio
import os
import uuid

import asyncpg
from passlib.context import CryptContext

pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")

DATABASE_URL = os.environ["DATABASE_URL"].replace(
    "postgresql+asyncpg://", "postgresql://"
)

ADMIN_EMAIL    = os.environ.get("ADMIN_EMAIL", "admin@shopflow.com")
ADMIN_PASSWORD = os.environ.get("ADMIN_PASSWORD", "Admin123ShopFlow")
ADMIN_NAME     = os.environ.get("ADMIN_NAME", "ShopFlow Admin")


CATEGORIES = [
    {"name": "Electronics",   "description": "Latest gadgets and electronic devices"},
    {"name": "Clothing",      "description": "Fashion and apparel for all occasions"},
    {"name": "Sports",        "description": "Sports equipment and fitness gear"},
    {"name": "Books",         "description": "Books, eBooks and educational material"},
    {"name": "Home & Garden", "description": "Everything for your home and garden"},
]

PRODUCTS = [
    {
        "category": "Electronics",
        "name": "MacBook Pro 14-inch",
        "description": "Apple M3 Pro chip, 18GB RAM, 512GB SSD. Perfect for developers and creators.",
        "price": "164999.00",
        "stock_quantity": 10,
        "image_url": "https://images.unsplash.com/photo-1517336714731-489689fd1ca8?w=600&q=80",
    },
    {
        "category": "Electronics",
        "name": "iPhone 15 Pro",
        "description": "Titanium design, A17 Pro chip, 48MP camera system.",
        "price": "134900.00",
        "stock_quantity": 25,
        "image_url": "https://images.unsplash.com/photo-1695048133142-1a20484d2569?w=600&q=80",
    },
    {
        "category": "Electronics",
        "name": "Sony WH-1000XM5",
        "description": "Industry-leading noise cancelling wireless headphones with 30hr battery.",
        "price": "26990.00",
        "stock_quantity": 30,
        "image_url": "https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=600&q=80",
    },
    {
        "category": "Electronics",
        "name": "iPad Air M2",
        "description": "Supercharged by M2 chip, 10.9-inch Liquid Retina display.",
        "price": "59900.00",
        "stock_quantity": 15,
        "image_url": "https://images.unsplash.com/photo-1544244015-0df4b3ffc6b0?w=600&q=80",
    },
    {
        "category": "Electronics",
        "name": "Samsung 4K OLED TV 55 inch",
        "description": "55-inch 4K OLED display with HDR10+ and Dolby Atmos sound.",
        "price": "109990.00",
        "stock_quantity": 8,
        "image_url": "https://images.unsplash.com/photo-1593359677879-a4bb92f4834c?w=600&q=80",
    },
    {
        "category": "Clothing",
        "name": "Nike Air Max 270",
        "description": "Breathable mesh upper with Max Air unit for all-day comfort.",
        "price": "10795.00",
        "stock_quantity": 50,
        "image_url": "https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=600&q=80",
    },
    {
        "category": "Clothing",
        "name": "Levis 501 Original Jeans",
        "description": "The original straight fit jeans. Classic 5-pocket styling.",
        "price": "3999.00",
        "stock_quantity": 40,
        "image_url": "https://images.unsplash.com/photo-1542272604-787c3835535d?w=600&q=80",
    },
    {
        "category": "Clothing",
        "name": "The North Face Puffer Jacket",
        "description": "700-fill goose down insulation. Water-resistant shell.",
        "price": "19999.00",
        "stock_quantity": 20,
        "image_url": "https://images.unsplash.com/photo-1547949003-9792a18a2601?w=600&q=80",
    },
    {
        "category": "Clothing",
        "name": "Adidas Ultraboost 23",
        "description": "Responsive BOOST midsole with Primeknit+ upper for runners.",
        "price": "16999.00",
        "stock_quantity": 35,
        "image_url": "https://images.unsplash.com/photo-1608231387042-66d1773070a5?w=600&q=80",
    },
    {
        "category": "Sports",
        "name": "Yoga Mat Pro",
        "description": "6mm thick non-slip yoga mat with alignment lines. Eco-friendly TPE material.",
        "price": "1299.00",
        "stock_quantity": 60,
        "image_url": "https://images.unsplash.com/photo-1601925228557-f3f0a7c11ecc?w=600&q=80",
    },
    {
        "category": "Sports",
        "name": "Adjustable Dumbbell Set",
        "description": "5-52.5 lbs adjustable dumbbells. Replaces 15 sets of weights.",
        "price": "24999.00",
        "stock_quantity": 15,
        "image_url": "https://images.unsplash.com/photo-1534438327276-14e5300c3a48?w=600&q=80",
    },
    {
        "category": "Sports",
        "name": "Garmin Forerunner 265",
        "description": "GPS running smartwatch with AMOLED display and training readiness.",
        "price": "37990.00",
        "stock_quantity": 12,
        "image_url": "https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=600&q=80",
    },
    {
        "category": "Sports",
        "name": "Wilson Pro Tennis Racket",
        "description": "Carbon fiber frame, 100 sq inch head. Used by professional players.",
        "price": "15999.00",
        "stock_quantity": 20,
        "image_url": "https://images.unsplash.com/photo-1617083934555-ac4e4b8c8e62?w=600&q=80",
    },
    {
        "category": "Books",
        "name": "Clean Code",
        "description": "A Handbook of Agile Software Craftsmanship by Robert C. Martin.",
        "price": "2999.00",
        "stock_quantity": 100,
        "image_url": "https://images.unsplash.com/photo-1544716278-ca5e3f4abd8c?w=600&q=80",
    },
    {
        "category": "Books",
        "name": "Designing Data-Intensive Applications",
        "description": "The big ideas behind reliable, scalable and maintainable systems.",
        "price": "4299.00",
        "stock_quantity": 80,
        "image_url": "https://images.unsplash.com/photo-1589998059171-988d887df646?w=600&q=80",
    },
    {
        "category": "Books",
        "name": "The Pragmatic Programmer",
        "description": "Your journey to mastery — 20th Anniversary Edition.",
        "price": "3499.00",
        "stock_quantity": 75,
        "image_url": "https://images.unsplash.com/photo-1512820790803-83ca734da794?w=600&q=80",
    },
    {
        "category": "Home & Garden",
        "name": "Dyson V15 Detect",
        "description": "Laser detects invisible dust. HEPA filtration. 60 min runtime.",
        "price": "52900.00",
        "stock_quantity": 12,
        "image_url": "https://images.unsplash.com/photo-1558317374-067fb5f30001?w=600&q=80",
    },
    {
        "category": "Home & Garden",
        "name": "Instant Pot Duo 7-in-1",
        "description": "Pressure cooker, slow cooker, rice cooker, steamer and more.",
        "price": "7995.00",
        "stock_quantity": 40,
        "image_url": "https://images.unsplash.com/photo-1585515320310-259814833e62?w=600&q=80",
    },
    {
        "category": "Home & Garden",
        "name": "Philips Hue Starter Kit",
        "description": "4 smart bulbs + bridge. 16 million colors, voice control compatible.",
        "price": "14999.00",
        "stock_quantity": 25,
        "image_url": "https://images.unsplash.com/photo-1558002038-1055907df827?w=600&q=80",
    },
    {
        "category": "Home & Garden",
        "name": "Weber Spirit II Gas Grill",
        "description": "3-burner propane grill. 529 sq inch cooking area.",
        "price": "45999.00",
        "stock_quantity": 8,
        "image_url": "https://images.unsplash.com/photo-1555041469-a586c61ea9bc?w=600&q=80",
    },
]


def slugify(text: str) -> str:
    import re
    text = text.lower().strip()
    text = re.sub(r"[^\w\s-]", "", text)
    text = re.sub(r"[\s_-]+", "-", text)
    return text


async def create_schemas(conn: asyncpg.Connection) -> None:
    print("Creating schemas...")
    for schema in ["users", "products", "orders"]:
        await conn.execute(f"CREATE SCHEMA IF NOT EXISTS {schema}")
        await conn.execute(f"GRANT ALL ON SCHEMA {schema} TO shopflow")
        print(f"  ✅ schema '{schema}' ready")


async def create_tables(conn: asyncpg.Connection) -> None:
    print("Creating tables...")

    # users.users
    await conn.execute("""
        CREATE TABLE IF NOT EXISTS users.users (
            email           VARCHAR(255) NOT NULL UNIQUE,
            hashed_password VARCHAR(255) NOT NULL,
            full_name       VARCHAR(255) NOT NULL,
            is_active       BOOLEAN NOT NULL DEFAULT true,
            is_verified     BOOLEAN NOT NULL DEFAULT false,
            role            VARCHAR(20)  NOT NULL DEFAULT 'user',
            id              UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
            created_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
            updated_at      TIMESTAMPTZ NOT NULL DEFAULT now()
        )
    """)
    await conn.execute("CREATE INDEX IF NOT EXISTS ix_users_users_email ON users.users(email)")
    print("  ✅ users.users")

    # users.refresh_tokens
    await conn.execute("""
        CREATE TABLE IF NOT EXISTS users.refresh_tokens (
            user_id    UUID NOT NULL REFERENCES users.users(id) ON DELETE CASCADE,
            token      TEXT NOT NULL UNIQUE,
            is_revoked BOOLEAN NOT NULL DEFAULT false,
            id         UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
            created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
            updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
        )
    """)
    await conn.execute("CREATE INDEX IF NOT EXISTS ix_users_refresh_tokens_token ON users.refresh_tokens(token)")
    await conn.execute("CREATE INDEX IF NOT EXISTS ix_users_refresh_tokens_user_id ON users.refresh_tokens(user_id)")
    print("  ✅ users.refresh_tokens")

    # products.categories
    await conn.execute("""
        CREATE TABLE IF NOT EXISTS products.categories (
            name        VARCHAR(100) NOT NULL UNIQUE,
            slug        VARCHAR(120) NOT NULL UNIQUE,
            description TEXT,
            id          UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
            created_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
            updated_at  TIMESTAMPTZ NOT NULL DEFAULT now()
        )
    """)
    print("  ✅ products.categories")

    # products.products
    await conn.execute("""
        CREATE TABLE IF NOT EXISTS products.products (
            name           VARCHAR(255) NOT NULL,
            slug           VARCHAR(280) NOT NULL UNIQUE,
            description    TEXT,
            price          NUMERIC(10,2) NOT NULL,
            stock_quantity INTEGER NOT NULL DEFAULT 0,
            is_active      BOOLEAN NOT NULL DEFAULT true,
            image_url      VARCHAR(500),
            category_id    UUID REFERENCES products.categories(id),
            id             UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
            created_at     TIMESTAMPTZ NOT NULL DEFAULT now(),
            updated_at     TIMESTAMPTZ NOT NULL DEFAULT now()
        )
    """)
    print("  ✅ products.products")

    # orders.orderstatus enum — check if exists with correct case first
    enum_exists = await conn.fetchval("""
        SELECT EXISTS (
            SELECT 1 FROM pg_type t
            JOIN pg_namespace n ON n.oid = t.typnamespace
            WHERE n.nspname = 'orders' AND t.typname = 'orderstatus'
        )
    """)

    if enum_exists:
        # Check if enum has correct uppercase values
        enum_values = await conn.fetch("""
            SELECT enumlabel FROM pg_enum e
            JOIN pg_type t ON t.oid = e.enumtypid
            JOIN pg_namespace n ON n.oid = t.typnamespace
            WHERE n.nspname = 'orders' AND t.typname = 'orderstatus'
        """)
        values = [r['enumlabel'] for r in enum_values]
        if 'PENDING' not in values:
            # Wrong case — drop and recreate
            print("  ⚠️  Fixing orderstatus enum case...")
            await conn.execute("DROP TABLE IF EXISTS orders.order_items")
            await conn.execute("DROP TABLE IF EXISTS orders.orders")
            await conn.execute("DROP TYPE orders.orderstatus")
            enum_exists = False

    if not enum_exists:
        await conn.execute("""
            CREATE TYPE orders.orderstatus AS ENUM (
                'PENDING', 'CONFIRMED', 'PROCESSING', 'SHIPPED', 'DELIVERED', 'CANCELLED'
            )
        """)
    print("  ✅ orders.orderstatus enum")

    # orders.orders
    await conn.execute("""
        CREATE TABLE IF NOT EXISTS orders.orders (
            user_id          UUID NOT NULL,
            status           orders.orderstatus NOT NULL DEFAULT 'PENDING',
            total_amount     NUMERIC(12,2) NOT NULL,
            shipping_address TEXT NOT NULL,
            notes            TEXT,
            id               UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
            created_at       TIMESTAMPTZ NOT NULL DEFAULT now(),
            updated_at       TIMESTAMPTZ NOT NULL DEFAULT now()
        )
    """)
    print("  ✅ orders.orders")

    # orders.order_items
    await conn.execute("""
        CREATE TABLE IF NOT EXISTS orders.order_items (
            order_id     UUID NOT NULL REFERENCES orders.orders(id) ON DELETE CASCADE,
            product_id   UUID NOT NULL,
            product_name VARCHAR(255) NOT NULL,
            unit_price   NUMERIC(10,2) NOT NULL,
            quantity     INTEGER NOT NULL,
            id           UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
            created_at   TIMESTAMPTZ NOT NULL DEFAULT now(),
            updated_at   TIMESTAMPTZ NOT NULL DEFAULT now()
        )
    """)
    print("  ✅ orders.order_items")


async def create_admin(conn: asyncpg.Connection) -> None:
    existing = await conn.fetchrow(
        "SELECT id, role FROM users.users WHERE email = $1", ADMIN_EMAIL
    )
    if existing:
        if existing["role"] != "admin":
            await conn.execute(
                "UPDATE users.users SET role = 'admin' WHERE email = $1", ADMIN_EMAIL
            )
            print(f"  ✅ Promoted existing user to admin: {ADMIN_EMAIL}")
        else:
            print(f"  ✅ Admin already exists: {ADMIN_EMAIL}")
        return

    hashed = pwd_context.hash(ADMIN_PASSWORD)
    await conn.execute(
        """
        INSERT INTO users.users
            (id, email, hashed_password, full_name, is_active, is_verified, role)
        VALUES ($1, $2, $3, $4, true, true, 'admin')
        """,
        uuid.uuid4(), ADMIN_EMAIL, hashed, ADMIN_NAME,
    )
    print(f"  ✅ Admin created: {ADMIN_EMAIL}")


async def seed_products(conn: asyncpg.Connection) -> None:
    count = await conn.fetchval("SELECT COUNT(*) FROM products.products")
    if count > 0:
        print(f"  ℹ️  Already seeded ({count} products), skipping")
        return

    category_ids = {}
    for cat in CATEGORIES:
        slug = slugify(cat["name"])
        cat_id = uuid.uuid4()
        await conn.execute(
            """
            INSERT INTO products.categories (id, name, slug, description)
            VALUES ($1, $2, $3, $4) ON CONFLICT (slug) DO NOTHING
            """,
            cat_id, cat["name"], slug, cat["description"],
        )
        row = await conn.fetchrow(
            "SELECT id FROM products.categories WHERE slug = $1", slug
        )
        category_ids[cat["name"]] = row["id"]
        print(f"  ✅ Category: {cat['name']}")

    for prod in PRODUCTS:
        slug = slugify(prod["name"])
        await conn.execute(
            """
            INSERT INTO products.products
                (id, name, slug, description, price, stock_quantity, is_active, image_url, category_id)
            VALUES ($1, $2, $3, $4, $5, $6, true, $7, $8)
            ON CONFLICT (slug) DO NOTHING
            """,
            uuid.uuid4(), prod["name"], slug, prod["description"],
            prod["price"], prod["stock_quantity"],
            prod["image_url"], category_ids.get(prod["category"]),
        )
        print(f"  ✅ Product: {prod['name']}")


async def main():
    print("=== ShopFlow Migration & Seed ===\n")
    conn = await asyncpg.connect(DATABASE_URL)
    try:
        await create_schemas(conn)
        print("\nCreating tables...")
        await create_tables(conn)
        print("\nCreating admin user...")
        await create_admin(conn)
        print("\nSeeding sample data...")
        await seed_products(conn)
        print("\n=== Done! ===")
        return {"status": "success", "message": "Migration and seed completed"}
    except Exception as e:
        print(f"\n❌ Error: {e}")
        raise
    finally:
        await conn.close()


def handler(event, context):
    return asyncio.get_event_loop().run_until_complete(main())


if __name__ == "__main__":
    asyncio.run(main())
