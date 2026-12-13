PRAGMA foreign_keys = ON;

BEGIN TRANSACTION;

-- 1. Категории (6 строк)
INSERT INTO categories (category_name, description) VALUES
    ('Электроника', 'Ноутбуки, смартфоны, периферия и комплектующие'),
    ('Бытовая техника', 'Крупная и мелкая техника для дома и кухни'),
    ('Офисная мебель', 'Кресла, столы, стеллажи и тумбы'),
    ('Канцтовары', 'Бумага, письменные принадлежности и расходники'),
    ('Инструменты', 'Электроинструмент и ручной строительный инструмент'),
    ('Расходные материалы', 'Картриджи, кабели, батарейки и упаковка');

-- 2. Поставщики (5 строк)
INSERT INTO suppliers (company_name, contact_person, phone, email) VALUES
    ('ООО "ТехноПоставка"', 'Иванов Сергей Петрович', '+7 (495) 111-22-33', 'sales@tehnopostavka.ru'),
    ('АО "МебельОпт"', 'Смирнова Елена Викторовна', '+7 (495) 222-33-44', 'info@mebelopt.ru'),
    ('ООО "КанцМир"', 'Кузнецов Алексей Дмитриевич', '+7 (812) 333-44-55', 'order@kancmir.ru'),
    ('ИП Соколов А.В.', 'Соколов Андрей Владимирович', '+7 (903) 444-55-66', 'sokolov.tools@mail.ru'),
    ('ООО "ГлобалТрейд"', 'Морозова Ольга Николаевна', '+7 (495) 555-66-77', 'b2b@globaltrade.ru');

-- 3. Склады (5 строк)
INSERT INTO warehouses (warehouse_name, address, area_m2, storage_cost_per_m2) VALUES
    ('Центральный склад (Москва)', 'г. Москва, Промышленный проезд, д. 12', 1200.0, 650.0),
    ('Северный терминал (СПб)', 'г. Санкт-Петербург, ул. Складская, д. 4', 850.5, 580.0),
    ('Склад Юг (Краснодар)', 'г. Краснодар, Восточный обход, д. 19', 600.0, 450.0),
    ('Региональный хаб (Екатеринбург)', 'г. Екатеринбург, Сибирский тракт, д. 88', 720.0, 500.0),
    ('Малый городской склад', 'г. Москва, ул. Вавилова, д. 5, стр. 2', 180.0, 950.0);

-- 4. Пользователи (5 новых строк; admin с id=0 уже существует)
INSERT INTO users (login, password_hash, full_name, email, telegram_id, is_blocked) VALUES
    ('auditor_ivan', '$argon2id$v=19$m=19456,t=2,p=1$X1z3ZR5Sn5bJGczIMICFXQ$/kjgxXIY9mrJsXikWhhlsXjUm2Hx3ssNR0LUiYIvu2A', 'Петров Иван Сергеевич', 'petrov@company.ru', '@ivan_audit', 0),
    ('mgr_anna', '$argon2id$v=19$m=19456,t=2,p=1$X1z3ZR5Sn5bJGczIMICFXQ$/kjgxXIY9mrJsXikWhhlsXjUm2Hx3ssNR0LUiYIvu2A', 'Волкова Анна Андреевна', 'volkova@company.ru', '@anna_mgr', 0),
    ('mgr_dmitry', '$argon2id$v=19$m=19456,t=2,p=1$X1z3ZR5Sn5bJGczIMICFXQ$/kjgxXIY9mrJsXikWhhlsXjUm2Hx3ssNR0LUiYIvu2A', 'Новиков Дмитрий Олегович', 'novikov@company.ru', '@dmitry_sales', 0),
    ('store_oleg', '$argon2id$v=19$m=19456,t=2,p=1$X1z3ZR5Sn5bJGczIMICFXQ$/kjgxXIY9mrJsXikWhhlsXjUm2Hx3ssNR0LUiYIvu2A', 'Зайцев Олег Павлович', 'zaitsev@company.ru', '@oleg_sklad', 0),
    ('acc_maria', '$argon2id$v=19$m=19456,t=2,p=1$X1z3ZR5Sn5bJGczIMICFXQ$/kjgxXIY9mrJsXikWhhlsXjUm2Hx3ssNR0LUiYIvu2A', 'Лебедева Мария Игоревна', 'lebedeva@company.ru', '@maria_buh', 0);

-- 5. Роли пользователей (5 строк)
INSERT INTO user_roles (user_id, role_id) VALUES
    ((SELECT user_id FROM users WHERE login = 'auditor_ivan'), (SELECT role_id FROM roles WHERE role_name = 'auditor')),
    ((SELECT user_id FROM users WHERE login = 'mgr_anna'), (SELECT role_id FROM roles WHERE role_name = 'manager')),
    ((SELECT user_id FROM users WHERE login = 'mgr_dmitry'), (SELECT role_id FROM roles WHERE role_name = 'manager')),
    ((SELECT user_id FROM users WHERE login = 'store_oleg'), (SELECT role_id FROM roles WHERE role_name = 'storekeeper')),
    ((SELECT user_id FROM users WHERE login = 'acc_maria'), (SELECT role_id FROM roles WHERE role_name = 'accountant'));

-- 6. Товары (7 строк)
INSERT INTO products (sku, product_name, category_id, supplier_id, purchase_price, sale_price, unit, min_stock, min_order_qty) VALUES
    ('EL-1001', 'Ноутбук ProBook 15', (SELECT category_id FROM categories WHERE category_name = 'Электроника'), (SELECT supplier_id FROM suppliers WHERE email = 'sales@tehnopostavka.ru'), 48000.0, 62990.0, 'шт', 5, 2),
    ('EL-1002', 'Монитор 27" IPS 4K', (SELECT category_id FROM categories WHERE category_name = 'Электроника'), (SELECT supplier_id FROM suppliers WHERE email = 'sales@tehnopostavka.ru'), 21000.0, 28500.0, 'шт', 8, 3),
    ('FN-2001', 'Кресло офисное Эрго Плюс', (SELECT category_id FROM categories WHERE category_name = 'Офисная мебель'), (SELECT supplier_id FROM suppliers WHERE email = 'info@mebelopt.ru'), 8500.0, 12900.0, 'шт', 10, 5),
    ('ST-3001', 'Бумага офисная А4 80г/м2 (500 л.)', (SELECT category_id FROM categories WHERE category_name = 'Канцтовары'), (SELECT supplier_id FROM suppliers WHERE email = 'order@kancmir.ru'), 290.0, 420.0, 'пач', 50, 20),
    ('TL-4001', 'Шуруповерт аккумуляторный 18В', (SELECT category_id FROM categories WHERE category_name = 'Инструменты'), (SELECT supplier_id FROM suppliers WHERE email = 'sokolov.tools@mail.ru'), 5400.0, 7800.0, 'шт', 6, 3),
    ('HA-5001', 'Кофемашина автоматическая Barista', (SELECT category_id FROM categories WHERE category_name = 'Бытовая техника'), (SELECT supplier_id FROM suppliers WHERE email = 'b2b@globaltrade.ru'), 26000.0, 35900.0, 'шт', 3, 1),
    ('CN-6001', 'Картридж лазерный универсальный', (SELECT category_id FROM categories WHERE category_name = 'Расходные материалы'), (SELECT supplier_id FROM suppliers WHERE email = 'order@kancmir.ru'), 1100.0, 1750.0, 'шт', 15, 10);

-- 7. Партии товаров (6 строк)
INSERT INTO product_batches (product_id, warehouse_id, batch_number, quantity, expiry_date, purchase_price) VALUES
    ((SELECT product_id FROM products WHERE sku = 'EL-1001'), (SELECT warehouse_id FROM warehouses WHERE warehouse_name = 'Центральный склад (Москва)'), 'BATCH-2026-001', 15, NULL, 48000.0),
    ((SELECT product_id FROM products WHERE sku = 'EL-1002'), (SELECT warehouse_id FROM warehouses WHERE warehouse_name = 'Центральный склад (Москва)'), 'BATCH-2026-002', 20, NULL, 21000.0),
    ((SELECT product_id FROM products WHERE sku = 'FN-2001'), (SELECT warehouse_id FROM warehouses WHERE warehouse_name = 'Северный терминал (СПб)'), 'BATCH-2026-003', 18, NULL, 8500.0),
    ((SELECT product_id FROM products WHERE sku = 'ST-3001'), (SELECT warehouse_id FROM warehouses WHERE warehouse_name = 'Малый городской склад'), 'BATCH-2026-004', 120, 1893456000000, 290.0),
    ((SELECT product_id FROM products WHERE sku = 'TL-4001'), (SELECT warehouse_id FROM warehouses WHERE warehouse_name = 'Региональный хаб (Екатеринбург)'), 'BATCH-2026-005', 12, NULL, 5400.0),
    ((SELECT product_id FROM products WHERE sku = 'CN-6001'), (SELECT warehouse_id FROM warehouses WHERE warehouse_name = 'Склад Юг (Краснодар)'), 'BATCH-2026-006', 35, 1861920000000, 1100.0);

-- 8. Остатки на складах (6 строк)
INSERT INTO stocks (product_id, warehouse_id, quantity) VALUES
    ((SELECT product_id FROM products WHERE sku = 'EL-1001'), (SELECT warehouse_id FROM warehouses WHERE warehouse_name = 'Центральный склад (Москва)'), 15),
    ((SELECT product_id FROM products WHERE sku = 'EL-1002'), (SELECT warehouse_id FROM warehouses WHERE warehouse_name = 'Центральный склад (Москва)'), 20),
    ((SELECT product_id FROM products WHERE sku = 'FN-2001'), (SELECT warehouse_id FROM warehouses WHERE warehouse_name = 'Северный терминал (СПб)'), 18),
    ((SELECT product_id FROM products WHERE sku = 'ST-3001'), (SELECT warehouse_id FROM warehouses WHERE warehouse_name = 'Малый городской склад'), 120),
    ((SELECT product_id FROM products WHERE sku = 'TL-4001'), (SELECT warehouse_id FROM warehouses WHERE warehouse_name = 'Региональный хаб (Екатеринбург)'), 12),
    ((SELECT product_id FROM products WHERE sku = 'CN-6001'), (SELECT warehouse_id FROM warehouses WHERE warehouse_name = 'Склад Юг (Краснодар)'), 35);

-- 9. Документы (6 строк)
INSERT INTO documents (doc_type, status, warehouse_id, supplier_id, total_amount, discount_amount, manager_id, due_date, created_by) VALUES
    ('receipt', 'posted', (SELECT warehouse_id FROM warehouses WHERE warehouse_name = 'Центральный склад (Москва)'), (SELECT supplier_id FROM suppliers WHERE email = 'sales@tehnopostavka.ru'), 720000.0, 0.0, (SELECT user_id FROM users WHERE login = 'mgr_anna'), NULL, (SELECT user_id FROM users WHERE login = 'store_oleg')),
    ('receipt', 'paid', (SELECT warehouse_id FROM warehouses WHERE warehouse_name = 'Северный терминал (СПб)'), (SELECT supplier_id FROM suppliers WHERE email = 'info@mebelopt.ru'), 153000.0, 3000.0, (SELECT user_id FROM users WHERE login = 'mgr_anna'), 1798761600000, (SELECT user_id FROM users WHERE login = 'store_oleg')),
    ('sale', 'paid', (SELECT warehouse_id FROM warehouses WHERE warehouse_name = 'Центральный склад (Москва)'), NULL, 125980.0, 1980.0, (SELECT user_id FROM users WHERE login = 'mgr_dmitry'), 1799366400000, (SELECT user_id FROM users WHERE login = 'mgr_dmitry')),
    ('order', 'draft', (SELECT warehouse_id FROM warehouses WHERE warehouse_name = 'Малый городской склад'), (SELECT supplier_id FROM suppliers WHERE email = 'order@kancmir.ru'), 29000.0, 0.0, (SELECT user_id FROM users WHERE login = 'mgr_anna'), 1800057600000, (SELECT user_id FROM users WHERE login = 'mgr_anna')),
    ('issue', 'posted', (SELECT warehouse_id FROM warehouses WHERE warehouse_name = 'Региональный хаб (Екатеринбург)'), NULL, 15600.0, 0.0, (SELECT user_id FROM users WHERE login = 'mgr_dmitry'), NULL, (SELECT user_id FROM users WHERE login = 'store_oleg')),
    ('return', 'overdue', (SELECT warehouse_id FROM warehouses WHERE warehouse_name = 'Склад Юг (Краснодар)'), (SELECT supplier_id FROM suppliers WHERE email = 'order@kancmir.ru'), 5500.0, 0.0, (SELECT user_id FROM users WHERE login = 'mgr_dmitry'), 1796083200000, (SELECT user_id FROM users WHERE login = 'acc_maria'));

-- 10. Позиции документов (6 строк)
INSERT INTO document_items (document_id, product_id, quantity, price, cost, discount) VALUES
    ((SELECT document_id FROM documents WHERE doc_type = 'receipt' AND total_amount = 720000.0 LIMIT 1), (SELECT product_id FROM products WHERE sku = 'EL-1001'), 15, 48000.0, 48000.0, 0.0),
    ((SELECT document_id FROM documents WHERE doc_type = 'receipt' AND total_amount = 153000.0 LIMIT 1), (SELECT product_id FROM products WHERE sku = 'FN-2001'), 18, 8500.0, 8500.0, 3000.0),
    ((SELECT document_id FROM documents WHERE doc_type = 'sale' AND total_amount = 125980.0 LIMIT 1), (SELECT product_id FROM products WHERE sku = 'EL-1001'), 2, 62990.0, 48000.0, 1980.0),
    ((SELECT document_id FROM documents WHERE doc_type = 'order' AND total_amount = 29000.0 LIMIT 1), (SELECT product_id FROM products WHERE sku = 'ST-3001'), 100, 290.0, 290.0, 0.0),
    ((SELECT document_id FROM documents WHERE doc_type = 'issue' AND total_amount = 15600.0 LIMIT 1), (SELECT product_id FROM products WHERE sku = 'TL-4001'), 2, 7800.0, 5400.0, 0.0),
    ((SELECT document_id FROM documents WHERE doc_type = 'return' AND total_amount = 5500.0 LIMIT 1), (SELECT product_id FROM products WHERE sku = 'CN-6001'), 5, 1100.0, 1100.0, 0.0);

-- 11. Движения товаров (6 строк)
INSERT INTO stock_movements (product_id, warehouse_id, batch_id, operation_type, quantity, document_id, document_number, supplier_id, reason) VALUES
    ((SELECT product_id FROM products WHERE sku = 'EL-1001'), (SELECT warehouse_id FROM warehouses WHERE warehouse_name = 'Центральный склад (Москва)'), (SELECT batch_id FROM product_batches WHERE batch_number = 'BATCH-2026-001'), 'receipt', 15, (SELECT document_id FROM documents WHERE doc_type = 'receipt' AND total_amount = 720000.0 LIMIT 1), 'ПР-0001', (SELECT supplier_id FROM suppliers WHERE email = 'sales@tehnopostavka.ru'), 'Плановая поставка от поставщика'),
    ((SELECT product_id FROM products WHERE sku = 'EL-1002'), (SELECT warehouse_id FROM warehouses WHERE warehouse_name = 'Центральный склад (Москва)'), (SELECT batch_id FROM product_batches WHERE batch_number = 'BATCH-2026-002'), 'receipt', 20, NULL, 'ПР-0002', (SELECT supplier_id FROM suppliers WHERE email = 'sales@tehnopostavka.ru'), 'Пополнение складского запаса'),
    ((SELECT product_id FROM products WHERE sku = 'EL-1001'), (SELECT warehouse_id FROM warehouses WHERE warehouse_name = 'Центральный склад (Москва)'), (SELECT batch_id FROM product_batches WHERE batch_number = 'BATCH-2026-001'), 'issue', 2, (SELECT document_id FROM documents WHERE doc_type = 'sale' AND total_amount = 125980.0 LIMIT 1), 'РН-0014', NULL, 'Отгрузка клиенту по счету'),
    ((SELECT product_id FROM products WHERE sku = 'ST-3001'), (SELECT warehouse_id FROM warehouses WHERE warehouse_name = 'Малый городской склад'), (SELECT batch_id FROM product_batches WHERE batch_number = 'BATCH-2026-004'), 'transfer', 10, NULL, 'ПМ-0003', NULL, 'Перемещение в отдел продаж'),
    ((SELECT product_id FROM products WHERE sku = 'CN-6001'), (SELECT warehouse_id FROM warehouses WHERE warehouse_name = 'Склад Юг (Краснодар)'), (SELECT batch_id FROM product_batches WHERE batch_number = 'BATCH-2026-006'), 'writeoff', 1, NULL, 'СП-0001', NULL, 'Повреждение упаковки при транспортировке'),
    ((SELECT product_id FROM products WHERE sku = 'TL-4001'), (SELECT warehouse_id FROM warehouses WHERE warehouse_name = 'Региональный хаб (Екатеринбург)'), (SELECT batch_id FROM product_batches WHERE batch_number = 'BATCH-2026-005'), 'inventory', 12, NULL, 'ИН-0001', NULL, 'Плановая инвентаризация');

-- 12. Платежи (5 строк)
INSERT INTO payments (document_id, supplier_id, payment_type, amount, status, paid_at) VALUES
    ((SELECT document_id FROM documents WHERE doc_type = 'receipt' AND total_amount = 720000.0 LIMIT 1), (SELECT supplier_id FROM suppliers WHERE email = 'sales@tehnopostavka.ru'), 'outgoing', 720000.0, 'completed', CAST(unixepoch('subsec') * 1000 AS INTEGER)),
    ((SELECT document_id FROM documents WHERE doc_type = 'receipt' AND total_amount = 153000.0 LIMIT 1), (SELECT supplier_id FROM suppliers WHERE email = 'info@mebelopt.ru'), 'outgoing', 150000.0, 'completed', CAST(unixepoch('subsec') * 1000 AS INTEGER)),
    ((SELECT document_id FROM documents WHERE doc_type = 'sale' AND total_amount = 125980.0 LIMIT 1), NULL, 'incoming', 124000.0, 'completed', CAST(unixepoch('subsec') * 1000 AS INTEGER)),
    ((SELECT document_id FROM documents WHERE doc_type = 'order' AND total_amount = 29000.0 LIMIT 1), (SELECT supplier_id FROM suppliers WHERE email = 'order@kancmir.ru'), 'outgoing', 29000.0, 'pending', NULL),
    ((SELECT document_id FROM documents WHERE doc_type = 'return' AND total_amount = 5500.0 LIMIT 1), (SELECT supplier_id FROM suppliers WHERE email = 'order@kancmir.ru'), 'refund', 5500.0, 'failed', NULL);

-- 13. Правила оповещений (5 строк)
INSERT INTO notification_rules (rule_name, event_type, condition_json, scope_type, scope_id, channel, enabled, created_by) VALUES
    ('Критический остаток товаров', 'low_stock', jsonb('{"threshold_type": "min_stock", "operator": "<="}'), 'all', NULL, 'internal', 1, (SELECT user_id FROM users WHERE login = 'admin')),
    ('Истекает срок годности партии', 'expiry_soon', jsonb('{"days_before": 30}'), 'category', (SELECT category_id FROM categories WHERE category_name = 'Канцтовары'), 'email', 1, (SELECT user_id FROM users WHERE login = 'mgr_anna')),
    ('Просрочка оплаты по документу', 'document_overdue', jsonb('{"grace_days": 1}'), 'all', NULL, 'telegram', 1, (SELECT user_id FROM users WHERE login = 'acc_maria')),
    ('Крупное списание со склада', 'large_writeoff', jsonb('{"min_amount": 10000}'), 'warehouse', (SELECT warehouse_id FROM warehouses WHERE warehouse_name = 'Центральный склад (Москва)'), 'telegram', 1, (SELECT user_id FROM users WHERE login = 'auditor_ivan')),
    ('Ошибка импорта прайс-листа', 'import_failed', jsonb('{"notify_on_partial": true}'), 'all', NULL, 'internal', 0, (SELECT user_id FROM users WHERE login = 'admin'));

-- 14. Получатели правил оповещений (5 строк)
INSERT INTO notification_rule_recipients (rule_id, recipient_type, recipient_id) VALUES
    ((SELECT rule_id FROM notification_rules WHERE rule_name = 'Критический остаток товаров'), 'role', (SELECT role_id FROM roles WHERE role_name = 'manager')),
    ((SELECT rule_id FROM notification_rules WHERE rule_name = 'Истекает срок годности партии'), 'user', (SELECT user_id FROM users WHERE login = 'mgr_anna')),
    ((SELECT rule_id FROM notification_rules WHERE rule_name = 'Просрочка оплаты по документу'), 'role', (SELECT role_id FROM roles WHERE role_name = 'accountant')),
    ((SELECT rule_id FROM notification_rules WHERE rule_name = 'Крупное списание со склада'), 'user', (SELECT user_id FROM users WHERE login = 'auditor_ivan')),
    ((SELECT rule_id FROM notification_rules WHERE rule_name = 'Ошибка импорта прайс-листа'), 'role', (SELECT role_id FROM roles WHERE role_name = 'admin'));

-- 15. Уведомления (5 строк)
INSERT INTO notifications (rule_id, type, severity, title, message, entity_type, entity_id, user_id, read_at) VALUES
    ((SELECT rule_id FROM notification_rules WHERE rule_name = 'Критический остаток товаров'), 'low_stock', 'warning', 'Низкий остаток: Кофемашина Barista', 'Остаток на складах ниже минимального порога (3 шт).', 'product', 'HA-5001', (SELECT user_id FROM users WHERE login = 'mgr_anna'), NULL),
    ((SELECT rule_id FROM notification_rules WHERE rule_name = 'Просрочка оплаты по документу'), 'document_overdue', 'critical', 'Просрочен возврат поставщику', 'Документ возврата на сумму 5 500 руб. просрочен.', 'document', '6', (SELECT user_id FROM users WHERE login = 'acc_maria'), NULL),
    ((SELECT rule_id FROM notification_rules WHERE rule_name = 'Крупное списание со склада'), 'large_writeoff', 'info', 'Проведено списание', 'Списана 1 ед. товара CN-6001 на Складе Юг.', 'stock_movement', '5', (SELECT user_id FROM users WHERE login = 'auditor_ivan'), CAST(unixepoch('subsec') * 1000 AS INTEGER)),
    ((SELECT rule_id FROM notification_rules WHERE rule_name = 'Истекает срок годности партии'), 'expiry_soon', 'warning', 'Проверка срока годности', 'Проверьте партию BATCH-2026-006 на Складе Юг.', 'product_batch', 'BATCH-2026-006', (SELECT user_id FROM users WHERE login = 'store_oleg'), NULL),
    (NULL, 'system', 'info', 'Резервное копирование завершено', 'Плановая копия базы данных успешно создана.', 'system', NULL, (SELECT user_id FROM users WHERE login = 'admin'), CAST(unixepoch('subsec') * 1000 AS INTEGER));

-- 16. Доставки уведомлений (5 строк)
INSERT INTO notification_deliveries (notification_id, channel, status, sent_at, error_text) VALUES
    ((SELECT notification_id FROM notifications WHERE title LIKE 'Низкий остаток%' LIMIT 1), 'internal', 'sent', CAST(unixepoch('subsec') * 1000 AS INTEGER), NULL),
    ((SELECT notification_id FROM notifications WHERE title LIKE 'Просрочен возврат%' LIMIT 1), 'telegram', 'sent', CAST(unixepoch('subsec') * 1000 AS INTEGER), NULL),
    ((SELECT notification_id FROM notifications WHERE title LIKE 'Проведено списание%' LIMIT 1), 'telegram', 'failed', NULL, 'Telegram API timeout'),
    ((SELECT notification_id FROM notifications WHERE title LIKE 'Проверка срока годности%' LIMIT 1), 'email', 'pending', NULL, NULL),
    ((SELECT notification_id FROM notifications WHERE title LIKE 'Резервное копирование%' LIMIT 1), 'internal', 'sent', CAST(unixepoch('subsec') * 1000 AS INTEGER), NULL);

-- 17. Сессии импорта (5 строк)
INSERT INTO import_sessions (finished_at, total_rows, added_rows, updated_rows, failed_rows, status) VALUES
    (CAST(unixepoch('subsec') * 1000 AS INTEGER), 150, 140, 8, 2, 'completed'),
    (CAST(unixepoch('subsec') * 1000 AS INTEGER), 50, 50, 0, 0, 'completed'),
    (CAST(unixepoch('subsec') * 1000 AS INTEGER), 80, 0, 0, 80, 'failed'),
    (NULL, 200, 45, 10, 0, 'running'),
    (CAST(unixepoch('subsec') * 1000 AS INTEGER), 30, 28, 1, 1, 'completed');

-- 18. Ошибки импорта (5 строк)
INSERT INTO import_errors (session_id, row_number, error_text, raw_data) VALUES
    ((SELECT session_id FROM import_sessions WHERE total_rows = 150 LIMIT 1), 14, 'Дубликат артикула SKU: EL-1001', 'EL-1001;Ноутбук ProBook 15;48000'),
    ((SELECT session_id FROM import_sessions WHERE total_rows = 150 LIMIT 1), 89, 'Отрицательная закупочная цена', 'EL-9999;Кабель HDMI;-150'),
    ((SELECT session_id FROM import_sessions WHERE total_rows = 80 LIMIT 1), 1, 'Неверная кодировка файла (ожидается UTF-8)', ';;100'),
    ((SELECT session_id FROM import_sessions WHERE total_rows = 80 LIMIT 1), 2, 'Не найдена категория "Автотовары"', 'AU-100;Компрессор;3500'),
    ((SELECT session_id FROM import_sessions WHERE total_rows = 30 LIMIT 1), 27, 'Пустое наименование товара', 'CN-6099;;500');

-- 19. Клиенты (5 строк)
INSERT INTO customers (customer_name, contact_person, phone, email) VALUES
    ('ООО "Альфа-Логистик"', 'Козлов Максим Викторович', '+7 (495) 700-11-22', 'zakupki@alfalogistic.ru'),
    ('ПАО "СтройИнвест"', 'Громова Наталья Сергеевна', '+7 (495) 700-22-33', 'gromova@stroyinvest.ru'),
    ('ИП Белов К.А.', 'Белов Константин Андреевич', '+7 (916) 700-33-44', 'belov.ka@yandex.ru'),
    ('ООО "Ритейл Групп"', 'Федорова Светлана Юрьевна', '+7 (812) 700-44-55', 'supply@retailgroup.spb.ru'),
    ('АО "МедТехСервис"', 'Орлов Павел Геннадьевич', '+7 (343) 700-55-66', 'orlov@medtech-ural.ru');

-- 20. Прогнозы спроса (5 строк)
INSERT INTO demand_forecasts (product_id, method, method_param, calculated_qty, adjusted_qty, correction_factor, is_manual, adjustment_reason, recommended_order_qty, created_by) VALUES
    ((SELECT product_id FROM products WHERE sku = 'EL-1001'), 'moving_average', 3.0, 12.5, 15.0, 1.2, 1, 'Ожидается сезонный рост корпоративных закупок', 5.0, (SELECT user_id FROM users WHERE login = 'mgr_anna')),
    ((SELECT product_id FROM products WHERE sku = 'EL-1002'), 'exponential_smoothing', 0.3, 18.0, NULL, 1.0, 0, NULL, 6.0, (SELECT user_id FROM users WHERE login = 'mgr_anna')),
    ((SELECT product_id FROM products WHERE sku = 'FN-2001'), 'moving_average', 6.0, 22.0, 20.0, 0.91, 1, 'Корректировка с учетом текущих остатков в СПб', 10.0, (SELECT user_id FROM users WHERE login = 'mgr_dmitry')),
    ((SELECT product_id FROM products WHERE sku = 'ST-3001'), 'exponential_smoothing', 0.5, 140.0, NULL, 1.0, 0, NULL, 40.0, (SELECT user_id FROM users WHERE login = 'mgr_dmitry')),
    ((SELECT product_id FROM products WHERE sku = 'HA-5001'), 'moving_average', 3.0, 4.2, 6.0, 1.43, 1, 'Запланирована маркетинговая акция', 4.0, (SELECT user_id FROM users WHERE login = 'admin'));

COMMIT;
