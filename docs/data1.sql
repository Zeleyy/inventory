PRAGMA foreign_keys = ON;

-- 1. Категории (минимум 3 по ПЗ №1 + разные сегменты для ABC-анализа)
INSERT OR IGNORE INTO categories (category_name, description) VALUES
    ('Электроника', 'Смартфоны, наушники, умные часы и аудиотехника'),
    ('Аксессуары', 'Кабели, чехлы, зарядные устройства и переходники'),
    ('Комплектующие', 'Накопители SSD, оперативная память, блоки питания'),
    ('Периферия', 'Клавиатуры, мыши, веб-камеры и гарнитуры'),
    ('Сетевое оборудование', 'Wi-Fi роутеры, коммутаторы и патч-корды');

-- 2. Поставщики
INSERT OR IGNORE INTO suppliers (company_name, contact_person, phone, email) VALUES
    ('ООО «ТехноПоставка»', 'Смирнов Алексей Викторович', '+7 (495) 111-22-33', 'opt@tehnopostavka.ru'),
    ('АО «Дистрибьютор Плюс»', 'Кузнецова Марина Игоревна', '+7 (495) 222-33-44', 'sales@distplus.ru'),
    ('ИП Волков Д.С.', 'Волков Дмитрий Сергеевич', '+7 (903) 555-66-77', 'volkov.supply@mail.ru'),
    ('ООО «СмартТрейд»', 'Морозова Елена Павловна', '+7 (812) 777-88-99', 'info@smarttrade.ru'),
    ('ООО «КабельОпт»', 'Новиков Игорь Андреевич', '+7 (4852) 44-55-66', 'zakaz@kabelopt.ru');

-- 3. Склады (с площадью и стоимостью хранения для отчёта из ПЗ №2)
INSERT INTO warehouses (warehouse_name, address, area_m2, storage_cost_per_m2)
SELECT 'Центральный распределительный склад', 'г. Ярославль, Промышленное шоссе, д. 12', 850.0, 420.0
WHERE NOT EXISTS (SELECT 1 FROM warehouses WHERE warehouse_name = 'Центральный распределительный склад');

INSERT INTO warehouses (warehouse_name, address, area_m2, storage_cost_per_m2)
SELECT 'Розничный магазин «Центр»', 'г. Ярославль, ул. Свободы, д. 24', 120.0, 1100.0
WHERE NOT EXISTS (SELECT 1 FROM warehouses WHERE warehouse_name = 'Розничный магазин «Центр»');

INSERT INTO warehouses (warehouse_name, address, area_m2, storage_cost_per_m2)
SELECT 'Склад уценки и брака', 'г. Ярославль, ул. Полушкина Роща, д. 9', 90.0, 250.0
WHERE NOT EXISTS (SELECT 1 FROM warehouses WHERE warehouse_name = 'Склад уценки и брака');

-- 4. Клиенты (по разным каналам продаж: retail, wholesale, online)
INSERT OR IGNORE INTO customers (customer_name, contact_person, phone, email, sales_channel) VALUES
    ('ООО «Вектор»', 'Иванов Сергей', '+7 (900) 111-22-33', 'zakaz@vektor.ru', 'wholesale'),
    ('ИП Козлова Е.А.', 'Козлова Елена', '+7 (900) 444-55-66', 'kozlova@mail.ru', 'online'),
    ('ООО «Альфа-Ритейл»', 'Петров Андрей', '+7 (495) 999-00-11', 'supply@alfaretail.ru', 'wholesale'),
    ('Соколов Максим', 'Соколов Максим', '+7 (910) 333-44-55', 'm.sokolov@yandex.ru', 'online'),
    ('Розничный покупатель', NULL, NULL, NULL, 'retail');

-- 5. Товары (10 позиций: группа A, B, C, дефицитные и залежалые для отчётов и прогнозов)
INSERT OR IGNORE INTO products (sku, product_name, category_id, supplier_id, purchase_price, sale_price, unit, min_stock, min_order_qty) VALUES
    (
        'EL-001', 'Беспроводные наушники Pro ANC',
        (SELECT category_id FROM categories WHERE category_name = 'Электроника'),
        (SELECT supplier_id FROM suppliers WHERE company_name = 'ООО «ТехноПоставка»'),
        4500, 7990, 'шт', 15, 10
    ),
    (
        'EL-002', 'Умные часы FitWatch 4',
        (SELECT category_id FROM categories WHERE category_name = 'Электроника'),
        (SELECT supplier_id FROM suppliers WHERE company_name = 'ООО «СмартТрейд»'),
        6200, 10990, 'шт', 10, 5
    ),
    (
        'AC-010', 'Кабель USB-C 2м (100W)',
        (SELECT category_id FROM categories WHERE category_name = 'Аксессуары'),
        (SELECT supplier_id FROM suppliers WHERE company_name = 'ООО «КабельОпт»'),
        180, 490, 'шт', 30, 20
    ),
    (
        'AC-011', 'Зарядное устройство GaN 65W',
        (SELECT category_id FROM categories WHERE category_name = 'Аксессуары'),
        (SELECT supplier_id FROM suppliers WHERE company_name = 'ООО «ТехноПоставка»'),
        1100, 2290, 'шт', 12, 10
    ),
    (
        'CM-020', 'SSD накопитель NVMe 1TB',
        (SELECT category_id FROM categories WHERE category_name = 'Комплектующие'),
        (SELECT supplier_id FROM suppliers WHERE company_name = 'АО «Дистрибьютор Плюс»'),
        4800, 7490, 'шт', 8, 5
    ),
    (
        'CM-021', 'Оперативная память DDR5 16GB',
        (SELECT category_id FROM categories WHERE category_name = 'Комплектующие'),
        (SELECT supplier_id FROM suppliers WHERE company_name = 'АО «Дистрибьютор Плюс»'),
        3900, 5990, 'шт', 10, 5
    ),
    (
        'PR-030', 'Механическая клавиатура RGB',
        (SELECT category_id FROM categories WHERE category_name = 'Периферия'),
        (SELECT supplier_id FROM suppliers WHERE company_name = 'ИП Волков Д.С.'),
        2800, 4990, 'шт', 6, 4
    ),
    (
        'PR-031', 'Беспроводная мышь Ergo',
        (SELECT category_id FROM categories WHERE category_name = 'Периферия'),
        (SELECT supplier_id FROM suppliers WHERE company_name = 'ИП Волков Д.С.'),
        950, 1890, 'шт', 15, 10
    ),
    (
        'NT-040', 'Wi-Fi роутер AX3000',
        (SELECT category_id FROM categories WHERE category_name = 'Сетевое оборудование'),
        (SELECT supplier_id FROM suppliers WHERE company_name = 'ООО «СмартТрейд»'),
        3100, 5290, 'шт', 5, 5
    ),
    (
        'NT-041', 'Патч-корд Cat6 5м (залежалый)',
        (SELECT category_id FROM categories WHERE category_name = 'Сетевое оборудование'),
        (SELECT supplier_id FROM suppliers WHERE company_name = 'ООО «КабельОпт»'),
        150, 390, 'шт', 5, 10
    );
