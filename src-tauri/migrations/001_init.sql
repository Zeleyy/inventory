PRAGMA foreign_keys = ON;

-- ============================================================
-- 1. СПРАВОЧНИКИ
-- ============================================================

CREATE TABLE categories (
    category_id INTEGER PRIMARY KEY AUTOINCREMENT,
    category_name TEXT NOT NULL UNIQUE,
    description TEXT
) STRICT;

CREATE TABLE suppliers (
    supplier_id INTEGER PRIMARY KEY AUTOINCREMENT,
    company_name TEXT NOT NULL,
    contact_person TEXT,
    phone TEXT,
    email TEXT UNIQUE,
    created_at INTEGER NOT NULL DEFAULT (CAST(unixepoch ('subsec') * 1000 AS INTEGER))
) STRICT;

CREATE TABLE warehouses (
    warehouse_id INTEGER PRIMARY KEY AUTOINCREMENT,
    warehouse_name TEXT NOT NULL,
    address TEXT,
    area_m2 REAL CHECK (area_m2 >= 0),
    storage_cost_per_m2 REAL CHECK (storage_cost_per_m2 >= 0)
) STRICT;

CREATE TABLE roles (
    role_id INTEGER PRIMARY KEY AUTOINCREMENT,
    role_name TEXT NOT NULL UNIQUE
) STRICT;

INSERT INTO roles (role_id, role_name) VALUES
    (0, 'admin'),
    (1, 'auditor'),
    (2, 'manager'),
    (3, 'storekeeper'),
    (4, 'accountant');

CREATE TABLE users (
    user_id INTEGER PRIMARY KEY AUTOINCREMENT,
    login TEXT NOT NULL UNIQUE,
    password_hash TEXT NOT NULL,
    full_name TEXT,
    email TEXT UNIQUE,
    telegram_id TEXT,
    is_blocked INTEGER NOT NULL DEFAULT 0 CHECK (is_blocked IN (0, 1)),
    created_at INTEGER NOT NULL DEFAULT (CAST(unixepoch ('subsec') * 1000 AS INTEGER))
) STRICT;

INSERT INTO users (user_id, login, password_hash) VALUES
    (0, "admin", "$argon2id$v=19$m=19456,t=2,p=1$X1z3ZR5Sn5bJGczIMICFXQ$/kjgxXIY9mrJsXikWhhlsXjUm2Hx3ssNR0LUiYIvu2A");

CREATE TABLE user_roles (
    user_id INTEGER NOT NULL REFERENCES users(user_id) ON DELETE CASCADE,
    role_id INTEGER NOT NULL REFERENCES roles(role_id) ON DELETE RESTRICT,
    PRIMARY KEY (user_id, role_id)
) STRICT;

INSERT INTO user_roles (user_id, role_id) VALUES
    (0, 0);

-- ============================================================
-- 2. ТОВАРЫ И ОСТАТКИ
-- ============================================================

CREATE TABLE products (
    product_id INTEGER PRIMARY KEY AUTOINCREMENT,
    sku TEXT NOT NULL UNIQUE,
    product_name TEXT NOT NULL,
    category_id INTEGER REFERENCES categories(category_id) ON DELETE RESTRICT,
    supplier_id INTEGER REFERENCES suppliers(supplier_id) ON DELETE SET NULL,
    purchase_price REAL NOT NULL CHECK (purchase_price >= 0),
    sale_price REAL NOT NULL CHECK (sale_price >= 0),
    unit TEXT NOT NULL DEFAULT 'шт',
    min_stock REAL NOT NULL DEFAULT 0 CHECK (min_stock >= 0),
    min_order_qty REAL NOT NULL DEFAULT 1 CHECK (min_order_qty > 0),
    created_at INTEGER NOT NULL DEFAULT (CAST(unixepoch ('subsec') * 1000 AS INTEGER))
) STRICT;

CREATE INDEX idx_products_name ON products(product_name);
CREATE INDEX idx_products_category ON products(category_id);

CREATE TABLE product_batches (
    batch_id INTEGER PRIMARY KEY AUTOINCREMENT,
    product_id INTEGER NOT NULL REFERENCES products(product_id) ON DELETE CASCADE,
    warehouse_id INTEGER NOT NULL REFERENCES warehouses(warehouse_id) ON DELETE RESTRICT,
    batch_number TEXT,
    quantity REAL NOT NULL CHECK (quantity >= 0),
    expiry_date INTEGER,
    purchase_price REAL CHECK (purchase_price >= 0)
) STRICT;

CREATE INDEX idx_batches_expiry ON product_batches(expiry_date);

CREATE TABLE stocks (
    stock_id INTEGER PRIMARY KEY AUTOINCREMENT,
    product_id INTEGER NOT NULL REFERENCES products(product_id) ON DELETE CASCADE,
    warehouse_id INTEGER NOT NULL REFERENCES warehouses(warehouse_id) ON DELETE CASCADE,
    quantity REAL NOT NULL DEFAULT 0 CHECK (quantity >= 0),
    UNIQUE(product_id, warehouse_id)
) STRICT;

CREATE TABLE stock_movements (
    stock_movement_id INTEGER PRIMARY KEY AUTOINCREMENT,
    product_id INTEGER NOT NULL REFERENCES products(product_id) ON DELETE RESTRICT,
    warehouse_id INTEGER NOT NULL REFERENCES warehouses(warehouse_id) ON DELETE RESTRICT,
    batch_id INTEGER REFERENCES product_batches(batch_id) ON DELETE SET NULL,
    operation_type TEXT NOT NULL CHECK (operation_type IN ('receipt', 'issue', 'transfer', 'writeoff', 'inventory')),
    quantity REAL NOT NULL CHECK (quantity > 0),
    movement_date INTEGER NOT NULL DEFAULT (CAST(unixepoch ('subsec') * 1000 AS INTEGER)),
    document_id INTEGER,
    document_number TEXT,
    supplier_id INTEGER REFERENCES suppliers(supplier_id) ON DELETE SET NULL,
    reason TEXT
) STRICT;

CREATE INDEX idx_movements_product_date ON stock_movements(product_id, movement_date);
CREATE INDEX idx_movements_warehouse_date ON stock_movements(warehouse_id, movement_date);

-- ============================================================
-- 3. ДОКУМЕНТЫ И ФИНАНСЫ
-- ============================================================

CREATE TABLE documents (
    document_id INTEGER PRIMARY KEY AUTOINCREMENT,
    doc_type TEXT NOT NULL CHECK (doc_type IN ('receipt', 'issue', 'sale', 'return', 'order')),
    status TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'posted', 'paid', 'overdue', 'cancelled')),
    doc_date INTEGER NOT NULL DEFAULT (CAST(unixepoch ('subsec') * 1000 AS INTEGER)),
    warehouse_id INTEGER REFERENCES warehouses(warehouse_id) ON DELETE RESTRICT,
    supplier_id INTEGER REFERENCES suppliers(supplier_id) ON DELETE SET NULL,
    total_amount REAL NOT NULL DEFAULT 0 CHECK (total_amount >= 0),
    discount_amount REAL NOT NULL DEFAULT 0 CHECK (discount_amount >= 0),
    manager_id INTEGER REFERENCES users(user_id) ON DELETE SET NULL,
    due_date INTEGER,
    created_by INTEGER NOT NULL REFERENCES users(user_id) ON DELETE RESTRICT
) STRICT;

CREATE INDEX idx_documents_date_type ON documents(doc_date, doc_type);
CREATE INDEX idx_documents_status ON documents(status);

CREATE TABLE document_items (
    document_item_id INTEGER PRIMARY KEY AUTOINCREMENT,
    document_id INTEGER NOT NULL REFERENCES documents(document_id) ON DELETE CASCADE,
    product_id INTEGER NOT NULL REFERENCES products(product_id) ON DELETE RESTRICT,
    quantity REAL NOT NULL CHECK (quantity > 0),
    price REAL NOT NULL CHECK (price >= 0),
    cost REAL CHECK (cost >= 0),
    discount REAL NOT NULL DEFAULT 0 CHECK (discount >= 0),
    total REAL GENERATED ALWAYS AS (quantity * price - discount) STORED
) STRICT;

CREATE TABLE payments (
    payment_id INTEGER PRIMARY KEY AUTOINCREMENT,
    document_id INTEGER REFERENCES documents(document_id) ON DELETE SET NULL,
    supplier_id INTEGER REFERENCES suppliers(supplier_id) ON DELETE SET NULL,
    payment_type TEXT NOT NULL CHECK (payment_type IN ('incoming', 'outgoing', 'refund')),
    amount REAL NOT NULL CHECK (amount >= 0),
    status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'completed', 'failed')),
    paid_at INTEGER
) STRICT;

-- ============================================================
-- 4. ОПОВЕЩЕНИЯ
-- ============================================================

CREATE TABLE notification_rules (
    rule_id INTEGER PRIMARY KEY AUTOINCREMENT,
    rule_name TEXT NOT NULL,
    event_type TEXT NOT NULL,
    condition_json BLOB CHECK (json_valid(condition_json, 6)),
    scope_type TEXT CHECK (scope_type IN ('all', 'category', 'warehouse', 'product')),
    scope_id INTEGER,
    channel TEXT NOT NULL CHECK (channel IN ('internal', 'email', 'telegram')),
    enabled INTEGER NOT NULL DEFAULT 1 CHECK (enabled IN (0, 1)),
    created_by INTEGER NOT NULL REFERENCES users(user_id),
    created_at INTEGER NOT NULL DEFAULT (CAST(unixepoch ('subsec') * 1000 AS INTEGER))
) STRICT;

CREATE TABLE notification_rule_recipients (
    rule_id INTEGER NOT NULL REFERENCES notification_rules(rule_id) ON DELETE CASCADE,
    recipient_type TEXT NOT NULL CHECK (recipient_type IN ('user', 'role')),
    recipient_id INTEGER NOT NULL,
    PRIMARY KEY (rule_id, recipient_type, recipient_id)
) STRICT;

CREATE TABLE notifications (
    notification_id INTEGER PRIMARY KEY AUTOINCREMENT,
    rule_id INTEGER REFERENCES notification_rules(rule_id) ON DELETE SET NULL,
    type TEXT NOT NULL,
    severity TEXT CHECK (severity IN ('info', 'warning', 'critical')),
    title TEXT NOT NULL,
    message TEXT,
    entity_type TEXT,
    entity_id TEXT,
    user_id INTEGER REFERENCES users(user_id) ON DELETE CASCADE,
    created_at INTEGER NOT NULL DEFAULT (CAST(unixepoch ('subsec') * 1000 AS INTEGER)),
    read_at INTEGER
) STRICT;

CREATE INDEX idx_notifications_user_unread ON notifications(user_id, read_at, created_at);

CREATE TABLE notification_deliveries (
    delivery_id INTEGER PRIMARY KEY AUTOINCREMENT,
    notification_id INTEGER NOT NULL REFERENCES notifications(notification_id) ON DELETE CASCADE,
    channel TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'sent', 'failed')),
    sent_at INTEGER,
    error_text TEXT
) STRICT;

-- ============================================================
-- 5. АУДИТ (ЛОГИРОВАНИЕ)
-- ============================================================

CREATE TABLE audit_log (
    log_id INTEGER PRIMARY KEY AUTOINCREMENT,
    timestamp INTEGER NOT NULL DEFAULT (CAST(unixepoch ('subsec') * 1000 AS INTEGER)),
    event_type TEXT NOT NULL,
    user_id TEXT,
    user_ip TEXT,
    workstation_id TEXT,
    entity_type TEXT,
    entity_id TEXT,
    action TEXT CHECK (action IN ('create', 'update', 'delete', 'view', 'approve')),
    old_values BLOB CHECK (json_valid(old_values, 6)),
    new_values BLOB CHECK (json_valid(new_values, 6)),
    additional_info BLOB CHECK (json_valid(additional_info, 6))
) STRICT;

CREATE INDEX idx_audit_timestamp ON audit_log(timestamp);
CREATE INDEX idx_audit_user_time ON audit_log(user_id, timestamp);
CREATE INDEX idx_audit_entity ON audit_log(entity_type, entity_id, timestamp);
CREATE INDEX idx_audit_event ON audit_log(event_type, timestamp);

-- ============================================================
-- 6. СЛУЖЕБНЫЕ ТАБЛИЦЫ ДЛЯ ИМПОРТА
-- ============================================================

CREATE TABLE import_sessions (
    session_id INTEGER PRIMARY KEY AUTOINCREMENT,
    started_at INTEGER NOT NULL DEFAULT (CAST(unixepoch ('subsec') * 1000 AS INTEGER)),
    finished_at INTEGER,
    total_rows INTEGER,
    added_rows INTEGER,
    updated_rows INTEGER,
    failed_rows INTEGER,
    status TEXT NOT NULL DEFAULT 'running' CHECK (status IN ('running', 'completed', 'failed'))
) STRICT;

CREATE TABLE import_errors (
    error_id INTEGER PRIMARY KEY AUTOINCREMENT,
    session_id INTEGER NOT NULL REFERENCES import_sessions(session_id) ON DELETE CASCADE,
    row_number INTEGER,
    error_text TEXT NOT NULL,
    raw_data TEXT
) STRICT;

CREATE TABLE customers (
    customer_id INTEGER PRIMARY KEY AUTOINCREMENT,
    customer_name TEXT NOT NULL,
    contact_person TEXT,
    phone TEXT,
    email TEXT UNIQUE
) STRICT;

CREATE TABLE demand_forecasts (
    forecast_id INTEGER PRIMARY KEY AUTOINCREMENT,
    product_id INTEGER NOT NULL REFERENCES products(product_id) ON DELETE CASCADE,
    method TEXT NOT NULL CHECK (method IN ('moving_average', 'exponential_smoothing')),
    method_param REAL NOT NULL,
    calculated_qty REAL NOT NULL CHECK (calculated_qty >= 0),
    adjusted_qty REAL CHECK (adjusted_qty >= 0),
    correction_factor REAL,
    is_manual INTEGER NOT NULL DEFAULT 0 CHECK (is_manual IN (0, 1)),
    adjustment_reason TEXT,
    recommended_order_qty REAL NOT NULL CHECK (recommended_order_qty >= 0),
    created_by INTEGER REFERENCES users(user_id) ON DELETE SET NULL,
    created_at INTEGER NOT NULL DEFAULT (CAST(unixepoch ('subsec') * 1000 AS INTEGER))
) STRICT;
