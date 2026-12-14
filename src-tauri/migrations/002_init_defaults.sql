INSERT OR IGNORE INTO warehouses (warehouse_id, warehouse_name, address, area_m2, storage_cost_per_m2)
VALUES (1, 'Основной склад', 'Главный терминал', 500, 350);

INSERT OR IGNORE INTO categories (category_id, category_name, description)
VALUES (1, 'Общая категория', 'Базовая категория товаров по умолчанию');

INSERT OR IGNORE INTO notification_rules (
    rule_id, rule_name, event_type, condition_json, scope_type, scope_id, channel, enabled, created_by
) VALUES
    (
        1,
        'Низкий остаток товара',
        'low_stock',
        jsonb('{"operator":"<","field":"stock","target":"min_stock"}'),
        'all',
        NULL,
        'internal',
        1,
        0
    ),
    (
        2,
        'Отрицательный остаток',
        'negative_stock',
        jsonb('{"operator":"<","field":"stock","value":0}'),
        'all',
        NULL,
        'internal',
        1,
        0
    ),
    (
        3,
        'Скоро истекает срок годности (7 дней)',
        'expiring_soon',
        jsonb('{"operator":"<=","days":7}'),
        'all',
        NULL,
        'internal',
        1,
        0
    ),
    (
        4,
        'Товар просрочен',
        'expired',
        jsonb('{"operator":"<=","days":0}'),
        'all',
        NULL,
        'internal',
        1,
        0
    ),
    (
        5,
        'Крупная продажа или возврат (> 100 000 руб.)',
        'large_document',
        jsonb('{"operator":">","field":"total_amount","value":100000}'),
        'all',
        NULL,
        'internal',
        1,
        0
    ),
    (
        6,
        'Просроченный документ / заказ',
        'overdue_document',
        jsonb('{"operator":"=","field":"status","value":"overdue"}'),
        'all',
        NULL,
        'internal',
        1,
        0
    );

INSERT OR IGNORE INTO notification_rule_recipients (rule_id, recipient_type, recipient_id) VALUES
    (1, 'role', 2), -- low_stock -> manager
    (1, 'role', 3), -- low_stock -> storekeeper
    (2, 'role', 0), -- negative_stock -> admin
    (2, 'role', 3), -- negative_stock -> storekeeper
    (3, 'role', 3), -- expiring_soon -> storekeeper
    (4, 'role', 0), -- expired -> admin
    (4, 'role', 3), -- expired -> storekeeper
    (5, 'role', 0), -- large_document -> admin
    (5, 'role', 4), -- large_document -> accountant
    (6, 'role', 2), -- overdue_document -> manager
    (6, 'role', 4); -- overdue_document -> accountant

ALTER TABLE customers ADD COLUMN sales_channel TEXT NOT NULL DEFAULT 'retail' CHECK (sales_channel IN ('retail', 'wholesale', 'online'));
ALTER TABLE documents ADD COLUMN customer_id INTEGER REFERENCES customers(customer_id) ON DELETE SET NULL;
