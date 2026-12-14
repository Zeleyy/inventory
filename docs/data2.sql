-- 1. Текущие остатки на складах (stocks)
INSERT INTO stocks (product_id, warehouse_id, quantity) VALUES
    ((SELECT product_id FROM products WHERE sku = 'EL-001'), (SELECT warehouse_id FROM warehouses WHERE warehouse_name = 'Центральный распределительный склад'), 5),
    ((SELECT product_id FROM products WHERE sku = 'EL-001'), (SELECT warehouse_id FROM warehouses WHERE warehouse_name = 'Розничный магазин «Центр»'), 2),
    ((SELECT product_id FROM products WHERE sku = 'EL-002'), (SELECT warehouse_id FROM warehouses WHERE warehouse_name = 'Центральный распределительный склад'), 18),
    ((SELECT product_id FROM products WHERE sku = 'AC-010'), (SELECT warehouse_id FROM warehouses WHERE warehouse_name = 'Центральный распределительный склад'), 45),
    ((SELECT product_id FROM products WHERE sku = 'AC-010'), (SELECT warehouse_id FROM warehouses WHERE warehouse_name = 'Розничный магазин «Центр»'), 0),
    ((SELECT product_id FROM products WHERE sku = 'AC-011'), (SELECT warehouse_id FROM warehouses WHERE warehouse_name = 'Центральный распределительный склад'), 8),
    ((SELECT product_id FROM products WHERE sku = 'CM-020'), (SELECT warehouse_id FROM warehouses WHERE warehouse_name = 'Центральный распределительный склад'), 24),
    ((SELECT product_id FROM products WHERE sku = 'CM-021'), (SELECT warehouse_id FROM warehouses WHERE warehouse_name = 'Центральный распределительный склад'), 30),
    ((SELECT product_id FROM products WHERE sku = 'PR-030'), (SELECT warehouse_id FROM warehouses WHERE warehouse_name = 'Центральный распределительный склад'), 14),
    ((SELECT product_id FROM products WHERE sku = 'PR-031'), (SELECT warehouse_id FROM warehouses WHERE warehouse_name = 'Розничный магазин «Центр»'), 22),
    ((SELECT product_id FROM products WHERE sku = 'NT-040'), (SELECT warehouse_id FROM warehouses WHERE warehouse_name = 'Центральный распределительный склад'), 11),
    ((SELECT product_id FROM products WHERE sku = 'NT-041'), (SELECT warehouse_id FROM warehouses WHERE warehouse_name = 'Центральный распределительный склад'), 180)
ON CONFLICT(product_id, warehouse_id) DO UPDATE SET quantity = excluded.quantity;

-- 2. Партии товаров с разными сроками годности (для отчёта и триггеров ПЗ №4)
-- 1 день = 86 400 000 мс
INSERT INTO product_batches (product_id, warehouse_id, batch_number, quantity, expiry_date, purchase_price) VALUES
    -- Просроченная партия (-2 дня от текущего момента)
    (
        (SELECT product_id FROM products WHERE sku = 'AC-011'),
        (SELECT warehouse_id FROM warehouses WHERE warehouse_name = 'Центральный распределительный склад'),
        'BATCH-2026-01', 3,
        CAST((unixepoch('subsec') - 2 * 86400) * 1000 AS INTEGER), 1100
    ),
    -- Скоро истекает (+4 дня от текущего момента — попадёт под правило <= 7 дней)
    (
        (SELECT product_id FROM products WHERE sku = 'EL-002'),
        (SELECT warehouse_id FROM warehouses WHERE warehouse_name = 'Центральный распределительный склад'),
        'BATCH-2026-02', 6,
        CAST((unixepoch('subsec') + 4 * 86400) * 1000 AS INTEGER), 6200
    ),
    -- Истекает через 20 дней (попадёт в отчёт "ближайшие 30 дней" по ПЗ №2)
    (
        (SELECT product_id FROM products WHERE sku = 'PR-031'),
        (SELECT warehouse_id FROM warehouses WHERE warehouse_name = 'Розничный магазин «Центр»'),
        'BATCH-2026-03', 10,
        CAST((unixepoch('subsec') + 20 * 86400) * 1000 AS INTEGER), 950
    ),
    -- Долгосрочная партия (+180 дней)
    (
        (SELECT product_id FROM products WHERE sku = 'EL-001'),
        (SELECT warehouse_id FROM warehouses WHERE warehouse_name = 'Центральный распределительный склад'),
        'BATCH-2026-04', 5,
        CAST((unixepoch('subsec') + 180 * 86400) * 1000 AS INTEGER), 4500
    );

-- 3. История движений товаров (stock_movements) за 12 недель (1 неделя = 604 800 сек)
-- Приходы от поставщиков (receipt)
INSERT INTO stock_movements (product_id, warehouse_id, operation_type, quantity, movement_date, document_number, supplier_id, reason) VALUES
    (
        (SELECT product_id FROM products WHERE sku = 'EL-001'),
        (SELECT warehouse_id FROM warehouses WHERE warehouse_name = 'Центральный распределительный склад'),
        'receipt', 150,
        CAST((unixepoch('subsec') - 84 * 86400) * 1000 AS INTEGER),
        'ПН-0001',
        (SELECT supplier_id FROM suppliers WHERE company_name = 'ООО «ТехноПоставка»'),
        'Плановая поставка на склад'
    ),
    (
        (SELECT product_id FROM products WHERE sku = 'AC-010'),
        (SELECT warehouse_id FROM warehouses WHERE warehouse_name = 'Центральный распределительный склад'),
        'receipt', 500,
        CAST((unixepoch('subsec') - 80 * 86400) * 1000 AS INTEGER),
        'ПН-0002',
        (SELECT supplier_id FROM suppliers WHERE company_name = 'ООО «КабельОпт»'),
        'Закупка расходников'
    ),
    (
        (SELECT product_id FROM products WHERE sku = 'CM-020'),
        (SELECT warehouse_id FROM warehouses WHERE warehouse_name = 'Центральный распределительный склад'),
        'receipt', 80,
        CAST((unixepoch('subsec') - 45 * 86400) * 1000 AS INTEGER),
        'ПН-0003',
        (SELECT supplier_id FROM suppliers WHERE company_name = 'АО «Дистрибьютор Плюс»'),
        'Пополнение комплектующих'
    ),
    (
        (SELECT product_id FROM products WHERE sku = 'NT-041'),
        (SELECT warehouse_id FROM warehouses WHERE warehouse_name = 'Центральный распределительный склад'),
        'receipt', 185,
        CAST((unixepoch('subsec') - 90 * 86400) * 1000 AS INTEGER),
        'ПН-0004',
        (SELECT supplier_id FROM suppliers WHERE company_name = 'ООО «КабельОпт»'),
        'Крупная партия по акции'
    );

-- Еженедельные продажи / отгрузки (issue) за последние 10 недель для EL-001 (рост спроса: 10..32 шт/нед)
INSERT INTO stock_movements (product_id, warehouse_id, operation_type, quantity, movement_date, document_number, reason) VALUES
    ((SELECT product_id FROM products WHERE sku = 'EL-001'), (SELECT warehouse_id FROM warehouses WHERE warehouse_name = 'Центральный распределительный склад'), 'issue', 10, CAST((unixepoch('subsec') - 68 * 86400) * 1000 AS INTEGER), 'РН-0101', 'Продажа клиентам'),
    ((SELECT product_id FROM products WHERE sku = 'EL-001'), (SELECT warehouse_id FROM warehouses WHERE warehouse_name = 'Центральный распределительный склад'), 'issue', 12, CAST((unixepoch('subsec') - 61 * 86400) * 1000 AS INTEGER), 'РН-0102', 'Продажа клиентам'),
    ((SELECT product_id FROM products WHERE sku = 'EL-001'), (SELECT warehouse_id FROM warehouses WHERE warehouse_name = 'Центральный распределительный склад'), 'issue', 11, CAST((unixepoch('subsec') - 54 * 86400) * 1000 AS INTEGER), 'РН-0103', 'Продажа клиентам'),
    ((SELECT product_id FROM products WHERE sku = 'EL-001'), (SELECT warehouse_id FROM warehouses WHERE warehouse_name = 'Центральный распределительный склад'), 'issue', 15, CAST((unixepoch('subsec') - 47 * 86400) * 1000 AS INTEGER), 'РН-0104', 'Продажа клиентам'),
    ((SELECT product_id FROM products WHERE sku = 'EL-001'), (SELECT warehouse_id FROM warehouses WHERE warehouse_name = 'Центральный распределительный склад'), 'issue', 14, CAST((unixepoch('subsec') - 40 * 86400) * 1000 AS INTEGER), 'РН-0105', 'Продажа клиентам'),
    ((SELECT product_id FROM products WHERE sku = 'EL-001'), (SELECT warehouse_id FROM warehouses WHERE warehouse_name = 'Центральный распределительный склад'), 'issue', 18, CAST((unixepoch('subsec') - 33 * 86400) * 1000 AS INTEGER), 'РН-0106', 'Продажа клиентам'),
    ((SELECT product_id FROM products WHERE sku = 'EL-001'), (SELECT warehouse_id FROM warehouses WHERE warehouse_name = 'Центральный распределительный склад'), 'issue', 20, CAST((unixepoch('subsec') - 26 * 86400) * 1000 AS INTEGER), 'РН-0107', 'Продажа клиентам'),
    ((SELECT product_id FROM products WHERE sku = 'EL-001'), (SELECT warehouse_id FROM warehouses WHERE warehouse_name = 'Центральный распределительный склад'), 'issue', 22, CAST((unixepoch('subsec') - 19 * 86400) * 1000 AS INTEGER), 'РН-0108', 'Продажа клиентам'),
    ((SELECT product_id FROM products WHERE sku = 'EL-001'), (SELECT warehouse_id FROM warehouses WHERE warehouse_name = 'Центральный распределительный склад'), 'issue', 25, CAST((unixepoch('subsec') - 12 * 86400) * 1000 AS INTEGER), 'РН-0109', 'Продажа клиентам'),
    ((SELECT product_id FROM products WHERE sku = 'EL-001'), (SELECT warehouse_id FROM warehouses WHERE warehouse_name = 'Центральный распределительный склад'), 'issue', 30, CAST((unixepoch('subsec') - 4 * 86400) * 1000 AS INTEGER), 'РН-0110', 'Продажа клиентам');

-- Еженедельные продажи для AC-010 (стабильный спрос: 35..50 шт/нед)
INSERT INTO stock_movements (product_id, warehouse_id, operation_type, quantity, movement_date, document_number, reason) VALUES
    ((SELECT product_id FROM products WHERE sku = 'AC-010'), (SELECT warehouse_id FROM warehouses WHERE warehouse_name = 'Центральный распределительный склад'), 'issue', 40, CAST((unixepoch('subsec') - 55 * 86400) * 1000 AS INTEGER), 'РН-0201', 'Оптовая отгрузка'),
    ((SELECT product_id FROM products WHERE sku = 'AC-010'), (SELECT warehouse_id FROM warehouses WHERE warehouse_name = 'Центральный распределительный склад'), 'issue', 42, CAST((unixepoch('subsec') - 48 * 86400) * 1000 AS INTEGER), 'РН-0202', 'Оптовая отгрузка'),
    ((SELECT product_id FROM products WHERE sku = 'AC-010'), (SELECT warehouse_id FROM warehouses WHERE warehouse_name = 'Центральный распределительный склад'), 'issue', 38, CAST((unixepoch('subsec') - 41 * 86400) * 1000 AS INTEGER), 'РН-0203', 'Оптовая отгрузка'),
    ((SELECT product_id FROM products WHERE sku = 'AC-010'), (SELECT warehouse_id FROM warehouses WHERE warehouse_name = 'Центральный распределительный склад'), 'issue', 45, CAST((unixepoch('subsec') - 34 * 86400) * 1000 AS INTEGER), 'РН-0204', 'Оптовая отгрузка'),
    ((SELECT product_id FROM products WHERE sku = 'AC-010'), (SELECT warehouse_id FROM warehouses WHERE warehouse_name = 'Центральный распределительный склад'), 'issue', 44, CAST((unixepoch('subsec') - 27 * 86400) * 1000 AS INTEGER), 'РН-0205', 'Оптовая отгрузка'),
    ((SELECT product_id FROM products WHERE sku = 'AC-010'), (SELECT warehouse_id FROM warehouses WHERE warehouse_name = 'Центральный распределительный склад'), 'issue', 48, CAST((unixepoch('subsec') - 20 * 86400) * 1000 AS INTEGER), 'РН-0206', 'Оптовая отгрузка'),
    ((SELECT product_id FROM products WHERE sku = 'AC-010'), (SELECT warehouse_id FROM warehouses WHERE warehouse_name = 'Центральный распределительный склад'), 'issue', 46, CAST((unixepoch('subsec') - 13 * 86400) * 1000 AS INTEGER), 'РН-0207', 'Оптовая отгрузка'),
    ((SELECT product_id FROM products WHERE sku = 'AC-010'), (SELECT warehouse_id FROM warehouses WHERE warehouse_name = 'Центральный распределительный склад'), 'issue', 50, CAST((unixepoch('subsec') - 5 * 86400) * 1000 AS INTEGER), 'РН-0208', 'Оптовая отгрузка'),
    ((SELECT product_id FROM products WHERE sku = 'AC-010'), (SELECT warehouse_id FROM warehouses WHERE warehouse_name = 'Центральный распределительный склад'), 'issue', 52, CAST((unixepoch('subsec') - 1 * 86400) * 1000 AS INTEGER), 'РН-0209', 'Оптовая отгрузка');

-- Движения по остальным товарам + перемещения и списания (для разнообразия на MovementsPage)
INSERT INTO stock_movements (product_id, warehouse_id, operation_type, quantity, movement_date, document_number, reason) VALUES
    ((SELECT product_id FROM products WHERE sku = 'EL-002'), (SELECT warehouse_id FROM warehouses WHERE warehouse_name = 'Центральный распределительный склад'), 'issue', 8, CAST((unixepoch('subsec') - 18 * 86400) * 1000 AS INTEGER), 'РН-0301', 'Онлайн-заказы'),
    ((SELECT product_id FROM products WHERE sku = 'EL-002'), (SELECT warehouse_id FROM warehouses WHERE warehouse_name = 'Центральный распределительный склад'), 'issue', 11, CAST((unixepoch('subsec') - 3 * 86400) * 1000 AS INTEGER), 'РН-0302', 'Онлайн-заказы'),
    ((SELECT product_id FROM products WHERE sku = 'CM-020'), (SELECT warehouse_id FROM warehouses WHERE warehouse_name = 'Центральный распределительный склад'), 'issue', 14, CAST((unixepoch('subsec') - 22 * 86400) * 1000 AS INTEGER), 'РН-0303', 'Оптовая продажа'),
    ((SELECT product_id FROM products WHERE sku = 'CM-020'), (SELECT warehouse_id FROM warehouses WHERE warehouse_name = 'Центральный распределительный склад'), 'issue', 19, CAST((unixepoch('subsec') - 6 * 86400) * 1000 AS INTEGER), 'РН-0304', 'Оптовая продажа'),
    ((SELECT product_id FROM products WHERE sku = 'PR-030'), (SELECT warehouse_id FROM warehouses WHERE warehouse_name = 'Центральный распределительный склад'), 'issue', 9, CAST((unixepoch('subsec') - 10 * 86400) * 1000 AS INTEGER), 'РН-0305', 'Продажа в розницу'),
    ((SELECT product_id FROM products WHERE sku = 'NT-041'), (SELECT warehouse_id FROM warehouses WHERE warehouse_name = 'Центральный распределительный склад'), 'issue', 5, CAST((unixepoch('subsec') - 75 * 86400) * 1000 AS INTEGER), 'РН-0306', 'Единичная продажа'),
    -- Перемещение в розничный магазин (transfer)
    ((SELECT product_id FROM products WHERE sku = 'EL-001'), (SELECT warehouse_id FROM warehouses WHERE warehouse_name = 'Розничный магазин «Центр»'), 'transfer', 2, CAST((unixepoch('subsec') - 2 * 86400) * 1000 AS INTEGER), 'ПР-0012', 'Перемещение на витрину'),
    -- Списание брака (writeoff)
    ((SELECT product_id FROM products WHERE sku = 'AC-011'), (SELECT warehouse_id FROM warehouses WHERE warehouse_name = 'Склад уценки и брака'), 'writeoff', 2, CAST((unixepoch('subsec') - 7 * 86400) * 1000 AS INTEGER), 'АС-0004', 'Повреждение упаковки при приёмке');
