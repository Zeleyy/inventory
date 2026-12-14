-- 1. Документы за разные периоды (прошлый квартал, прошлый месяц, текущий месяц, текущая неделя)
INSERT INTO documents (
    doc_type, status, doc_date, warehouse_id, supplier_id, customer_id,
    total_amount, discount_amount, manager_id, due_date, created_by
) VALUES
    -- Док 1: Приходная накладная (80 дней назад — прошлый квартал)
    (
        'receipt', 'posted',
        CAST((unixepoch('subsec') - 80 * 86400) * 1000 AS INTEGER),
        (SELECT warehouse_id FROM warehouses WHERE warehouse_name = 'Центральный распределительный склад'),
        (SELECT supplier_id FROM suppliers WHERE company_name = 'ООО «ТехноПоставка»'),
        NULL,
        675000, 0, 0, NULL, 0
    ),
    -- Док 2: Продажа в прошлом месяце (45 дней назад — для сравнения динамики на Dashboard)
    (
        'sale', 'paid',
        CAST((unixepoch('subsec') - 45 * 86400) * 1000 AS INTEGER),
        (SELECT warehouse_id FROM warehouses WHERE warehouse_name = 'Центральный распределительный склад'),
        NULL,
        (SELECT customer_id FROM customers WHERE customer_name = 'ООО «Вектор»'),
        239700, 10000, 0,
        CAST((unixepoch('subsec') - 30 * 86400) * 1000 AS INTEGER),
        0
    ),
    -- Док 3: Крупная продажа в текущем месяце (18 дней назад, > 100 000 ₽ для оповещения large_document)
    (
        'sale', 'paid',
        CAST((unixepoch('subsec') - 18 * 86400) * 1000 AS INTEGER),
        (SELECT warehouse_id FROM warehouses WHERE warehouse_name = 'Центральный распределительный склад'),
        NULL,
        (SELECT customer_id FROM customers WHERE customer_name = 'ООО «Альфа-Ритейл»'),
        399500, 15000, 0,
        CAST((unixepoch('subsec') - 5 * 86400) * 1000 AS INTEGER),
        0
    ),
    -- Док 4: Просроченная продажа (15 дней назад, срок оплаты истёк 5 дней назад -> status = 'overdue')
    (
        'sale', 'overdue',
        CAST((unixepoch('subsec') - 15 * 86400) * 1000 AS INTEGER),
        (SELECT warehouse_id FROM warehouses WHERE warehouse_name = 'Центральный распределительный склад'),
        NULL,
        (SELECT customer_id FROM customers WHERE customer_name = 'ИП Козлова Е.А.'),
        149800, 0, 0,
        CAST((unixepoch('subsec') - 5 * 86400) * 1000 AS INTEGER),
        0
    ),
    -- Док 5: Продажа на этой неделе (3 дня назад)
    (
        'sale', 'posted',
        CAST((unixepoch('subsec') - 3 * 86400) * 1000 AS INTEGER),
        (SELECT warehouse_id FROM warehouses WHERE warehouse_name = 'Центральный распределительный склад'),
        NULL,
        (SELECT customer_id FROM customers WHERE customer_name = 'Соколов Максим'),
        112350, 2500, 0,
        CAST((unixepoch('subsec') + 7 * 86400) * 1000 AS INTEGER),
        0
    ),
    -- Док 6: Розничная продажа вчера (1 день назад)
    (
        'sale', 'paid',
        CAST((unixepoch('subsec') - 1 * 86400) * 1000 AS INTEGER),
        (SELECT warehouse_id FROM warehouses WHERE warehouse_name = 'Розничный магазин «Центр»'),
        NULL,
        (SELECT customer_id FROM customers WHERE customer_name = 'Розничный покупатель'),
        47940, 0, 0, NULL, 0
    ),
    -- Док 7: Возврат от покупателя (6 дней назад)
    (
        'return', 'posted',
        CAST((unixepoch('subsec') - 6 * 86400) * 1000 AS INTEGER),
        (SELECT warehouse_id FROM warehouses WHERE warehouse_name = 'Розничный магазин «Центр»'),
        NULL,
        (SELECT customer_id FROM customers WHERE customer_name = 'Розничный покупатель'),
        15980, 0, 0, NULL, 0
    ),
    -- Док 8: Черновик заказа поставщику (сегодня — можно открыть и провести на DocumentPage)
    (
        'order', 'draft',
        CAST(unixepoch('subsec') * 1000 AS INTEGER),
        (SELECT warehouse_id FROM warehouses WHERE warehouse_name = 'Центральный распределительный склад'),
        (SELECT supplier_id FROM suppliers WHERE company_name = 'ООО «ТехноПоставка»'),
        NULL,
        157000, 0, 0,
        CAST((unixepoch('subsec') + 10 * 86400) * 1000 AS INTEGER),
        0
    );

-- 2. Позиции документов (document_items)
-- К Доку 1 (приход 80 дней назад)
INSERT INTO document_items (document_id, product_id, quantity, price, cost, discount) VALUES
    (
        (SELECT document_id FROM documents WHERE doc_type = 'receipt' AND total_amount = 675000 LIMIT 1),
        (SELECT product_id FROM products WHERE sku = 'EL-001'), 150, 4500, 4500, 0
    );

-- К Доку 2 (продажа 45 дней назад)
INSERT INTO document_items (document_id, product_id, quantity, price, cost, discount) VALUES
    (
        (SELECT document_id FROM documents WHERE doc_type = 'sale' AND total_amount = 239700 LIMIT 1),
        (SELECT product_id FROM products WHERE sku = 'EL-001'), 30, 7990, 4500, 10000
    );

-- К Доку 3 (крупная продажа 18 дней назад)
INSERT INTO document_items (document_id, product_id, quantity, price, cost, discount) VALUES
    (
        (SELECT document_id FROM documents WHERE doc_type = 'sale' AND total_amount = 399500 LIMIT 1),
        (SELECT product_id FROM products WHERE sku = 'EL-001'), 50, 7990, 4500, 15000
    );

-- К Доку 4 (просроченная продажа 15 дней назад)
INSERT INTO document_items (document_id, product_id, quantity, price, cost, discount) VALUES
    (
        (SELECT document_id FROM documents WHERE doc_type = 'sale' AND total_amount = 149800 LIMIT 1),
        (SELECT product_id FROM products WHERE sku = 'CM-020'), 20, 7490, 4800, 0
    );

-- К Доку 5 (продажа 3 дня назад)
INSERT INTO document_items (document_id, product_id, quantity, price, cost, discount) VALUES
    (
        (SELECT document_id FROM documents WHERE doc_type = 'sale' AND total_amount = 112350 LIMIT 1),
        (SELECT product_id FROM products WHERE sku = 'EL-002'), 10, 10990, 6200, 2500
    ),
    (
        (SELECT document_id FROM documents WHERE doc_type = 'sale' AND total_amount = 112350 LIMIT 1),
        (SELECT product_id FROM products WHERE sku = 'AC-010'), 10, 490, 180, 0
    );

-- К Доку 6 (розничная продажа вчера)
INSERT INTO document_items (document_id, product_id, quantity, price, cost, discount) VALUES
    (
        (SELECT document_id FROM documents WHERE doc_type = 'sale' AND total_amount = 47940 LIMIT 1),
        (SELECT product_id FROM products WHERE sku = 'EL-001'), 6, 7990, 4500, 0
    );

-- К Доку 7 (возврат 6 дней назад)
INSERT INTO document_items (document_id, product_id, quantity, price, cost, discount) VALUES
    (
        (SELECT document_id FROM documents WHERE doc_type = 'return' AND total_amount = 15980 LIMIT 1),
        (SELECT product_id FROM products WHERE sku = 'EL-001'), 2, 7990, 4500, 0
    );

-- К Доку 8 (черновик заказа поставщику сегодня)
INSERT INTO document_items (document_id, product_id, quantity, price, cost, discount) VALUES
    (
        (SELECT document_id FROM documents WHERE doc_type = 'order' AND status = 'draft' LIMIT 1),
        (SELECT product_id FROM products WHERE sku = 'EL-001'), 30, 4500, 4500, 0
    ),
    (
        (SELECT document_id FROM documents WHERE doc_type = 'order' AND status = 'draft' LIMIT 1),
        (SELECT product_id FROM products WHERE sku = 'AC-011'), 20, 1100, 1100, 0
    );

-- 3. Платежи по документам (payments)
INSERT INTO payments (document_id, supplier_id, payment_type, amount, status, paid_at) VALUES
    (
        (SELECT document_id FROM documents WHERE doc_type = 'receipt' AND total_amount = 675000 LIMIT 1),
        (SELECT supplier_id FROM suppliers WHERE company_name = 'ООО «ТехноПоставка»'),
        'outgoing', 675000, 'completed',
        CAST((unixepoch('subsec') - 78 * 86400) * 1000 AS INTEGER)
    ),
    (
        (SELECT document_id FROM documents WHERE doc_type = 'sale' AND total_amount = 239700 LIMIT 1),
        NULL,
        'incoming', 229700, 'completed',
        CAST((unixepoch('subsec') - 40 * 86400) * 1000 AS INTEGER)
    ),
    (
        (SELECT document_id FROM documents WHERE doc_type = 'sale' AND total_amount = 399500 LIMIT 1),
        NULL,
        'incoming', 384500, 'completed',
        CAST((unixepoch('subsec') - 12 * 86400) * 1000 AS INTEGER)
    ),
    (
        (SELECT document_id FROM documents WHERE doc_type = 'sale' AND total_amount = 149800 LIMIT 1),
        NULL,
        'incoming', 149800, 'pending',
        NULL
    ),
    (
        (SELECT document_id FROM documents WHERE doc_type = 'return' AND total_amount = 15980 LIMIT 1),
        NULL,
        'refund', 15980, 'completed',
        CAST((unixepoch('subsec') - 6 * 86400) * 1000 AS INTEGER)
    );

-- 4. История расчётов прогноза спроса (demand_forecasts — ПЗ №7)
INSERT INTO demand_forecasts (
    product_id, method, method_param, calculated_qty, adjusted_qty,
    correction_factor, is_manual, adjustment_reason, recommended_order_qty, created_by, created_at
) VALUES
    -- Автоматический расчёт скользящим средним
    (
        (SELECT product_id FROM products WHERE sku = 'EL-001'),
        'moving_average', 3, 26, NULL,
        NULL, 0, NULL, 20, 0,
        CAST((unixepoch('subsec') - 7 * 86400) * 1000 AS INTEGER)
    ),
    -- Ручная корректировка под акцию (коэффициент 1.5)
    (
        (SELECT product_id FROM products WHERE sku = 'EL-001'),
        'exponential_smoothing', 0.3, 24, 36,
        1.5, 1, 'Планируемая акция', 30, 0,
        CAST((unixepoch('subsec') - 1 * 86400) * 1000 AS INTEGER)
    ),
    -- Расчёт по кабелям (остатков достаточно, рекомендация = 0)
    (
        (SELECT product_id FROM products WHERE sku = 'AC-010'),
        'moving_average', 4, 49, NULL,
        NULL, 0, NULL, 20, 0,
        CAST((unixepoch('subsec') - 2 * 86400) * 1000 AS INTEGER)
    );
