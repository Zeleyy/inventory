# README — Структура базы данных

## Справочники

### `categories` — Категории товаров

| Поле            | Тип                      | Описание           |
| --------------- | ------------------------ | ------------------ |
| `category_id`   | INTEGER PK AUTOINCREMENT | ID категории       |
| `category_name` | TEXT NOT NULL UNIQUE     | Название категории |
| `description`   | TEXT                     | Описание           |

### `suppliers` — Поставщики

| Поле             | Тип                                     | Описание           |
| ---------------- | --------------------------------------- | ------------------ |
| `supplier_id`    | INTEGER PK AUTOINCREMENT                | ID поставщика      |
| `company_name`   | TEXT NOT NULL                           | Название компании  |
| `contact_person` | TEXT                                    | Контактное лицо    |
| `phone`          | TEXT                                    | Телефон            |
| `email`          | TEXT UNIQUE                             | Email              |
| `created_at`     | INTEGER NOT NULL DEFAULT (unixepoch ms) | Дата создания (мс) |

### `warehouses` — Склады

| Поле                  | Тип                      | Описание                 |
| --------------------- | ------------------------ | ------------------------ |
| `warehouse_id`        | INTEGER PK AUTOINCREMENT | ID склада                |
| `warehouse_name`      | TEXT NOT NULL            | Название склада          |
| `address`             | TEXT                     | Адрес                    |
| `area_m2`             | REAL CHECK (>= 0)        | Площадь, м²              |
| `storage_cost_per_m2` | REAL CHECK (>= 0)        | Стоимость хранения за м² |

### `roles` — Роли

| Поле        | Тип                      | Описание      |
| ----------- | ------------------------ | ------------- |
| `role_id`   | INTEGER PK AUTOINCREMENT | ID роли       |
| `role_name` | TEXT NOT NULL UNIQUE     | Название роли |

Предзаполнено: `0 admin`, `1 auditor`, `2 manager`, `3 storekeeper`, `4 accountant`.

### `customers` — Клиенты

| Поле             | Тип                      | Описание         |
| ---------------- | ------------------------ | ---------------- |
| `customer_id`    | INTEGER PK AUTOINCREMENT | ID клиента       |
| `customer_name`  | TEXT NOT NULL            | Название клиента |
| `contact_person` | TEXT                     | Контактное лицо  |
| `phone`          | TEXT                     | Телефон          |
| `email`          | TEXT UNIQUE              | Email            |

---

## Пользователи и доступ

### `users` — Пользователи

| Поле            | Тип                                     | Описание              |
| --------------- | --------------------------------------- | --------------------- |
| `user_id`       | INTEGER PK AUTOINCREMENT                | ID пользователя       |
| `login`         | TEXT NOT NULL UNIQUE                    | Логин                 |
| `password_hash` | TEXT NOT NULL                           | Хэш пароля (Argon2id) |
| `full_name`     | TEXT                                    | ФИО                   |
| `email`         | TEXT UNIQUE                             | Email                 |
| `telegram_id`   | TEXT                                    | Telegram ID           |
| `is_blocked`    | INTEGER NOT NULL DEFAULT 0 CHECK (0/1)  | Заблокирован          |
| `created_at`    | INTEGER NOT NULL DEFAULT (unixepoch ms) | Дата создания (мс)    |

Предзаполнено: `user_id=0, login="admin"`.

### `user_roles` — Роли пользователей

| Поле      | Тип                                            | Описание        |
| --------- | ---------------------------------------------- | --------------- |
| `user_id` | INTEGER NOT NULL FK → users ON DELETE CASCADE  | ID пользователя |
| `role_id` | INTEGER NOT NULL FK → roles ON DELETE RESTRICT | ID роли         |
| —         | PRIMARY KEY (user_id, role_id)                 | Составной ключ  |

---

## Товары и склад

### `products` — Товары

| Поле             | Тип                                        | Описание           |
| ---------------- | ------------------------------------------ | ------------------ |
| `product_id`     | INTEGER PK AUTOINCREMENT                   | ID товара          |
| `sku`            | TEXT NOT NULL UNIQUE                       | Артикул            |
| `product_name`   | TEXT NOT NULL                              | Название           |
| `category_id`    | INTEGER FK → categories ON DELETE RESTRICT | Категория          |
| `supplier_id`    | INTEGER FK → suppliers ON DELETE SET NULL  | Поставщик          |
| `purchase_price` | REAL NOT NULL CHECK (>= 0)                 | Закупочная цена    |
| `sale_price`     | REAL NOT NULL CHECK (>= 0)                 | Цена продажи       |
| `unit`           | TEXT NOT NULL DEFAULT 'шт'                 | Единица измерения  |
| `min_stock`      | REAL NOT NULL DEFAULT 0 CHECK (>= 0)       | Мин. остаток       |
| `min_order_qty`  | REAL NOT NULL DEFAULT 1 CHECK (> 0)        | Мин. партия заказа |
| `created_at`     | INTEGER NOT NULL DEFAULT (unixepoch ms)    | Дата создания (мс) |

Индексы: `idx_products_name`, `idx_products_category`.

### `product_batches` — Партии товаров

| Поле             | Тип                                                 | Описание           |
| ---------------- | --------------------------------------------------- | ------------------ |
| `batch_id`       | INTEGER PK AUTOINCREMENT                            | ID партии          |
| `product_id`     | INTEGER NOT NULL FK → products ON DELETE CASCADE    | Товар              |
| `warehouse_id`   | INTEGER NOT NULL FK → warehouses ON DELETE RESTRICT | Склад              |
| `batch_number`   | TEXT                                                | Номер партии       |
| `quantity`       | REAL NOT NULL CHECK (>= 0)                          | Количество         |
| `expiry_date`    | INTEGER                                             | Срок годности (мс) |
| `purchase_price` | REAL CHECK (>= 0)                                   | Закупочная цена    |

Индекс: `idx_batches_expiry`.

### `stocks` — Остатки на складах

| Поле           | Тип                                                | Описание          |
| -------------- | -------------------------------------------------- | ----------------- |
| `stock_id`     | INTEGER PK AUTOINCREMENT                           | ID остатка        |
| `product_id`   | INTEGER NOT NULL FK → products ON DELETE CASCADE   | Товар             |
| `warehouse_id` | INTEGER NOT NULL FK → warehouses ON DELETE CASCADE | Склад             |
| `quantity`     | REAL NOT NULL DEFAULT 0 CHECK (>= 0)               | Количество        |
| —              | UNIQUE (product_id, warehouse_id)                  | Уникальность пары |

### `stock_movements` — Движения товаров

| Поле                | Тип                                                                       | Описание           |
| ------------------- | ------------------------------------------------------------------------- | ------------------ |
| `stock_movement_id` | INTEGER PK AUTOINCREMENT                                                  | ID движения        |
| `product_id`        | INTEGER NOT NULL FK → products ON DELETE RESTRICT                         | Товар              |
| `warehouse_id`      | INTEGER NOT NULL FK → warehouses ON DELETE RESTRICT                       | Склад              |
| `batch_id`          | INTEGER FK → product_batches ON DELETE SET NULL                           | Партия             |
| `operation_type`    | TEXT NOT NULL CHECK (`receipt`/`issue`/`transfer`/`writeoff`/`inventory`) | Тип операции       |
| `quantity`          | REAL NOT NULL CHECK (> 0)                                                 | Количество         |
| `movement_date`     | INTEGER NOT NULL DEFAULT (unixepoch ms)                                   | Дата движения (мс) |
| `document_id`       | INTEGER                                                                   | ID документа       |
| `document_number`   | TEXT                                                                      | Номер документа    |
| `supplier_id`       | INTEGER FK → suppliers ON DELETE SET NULL                                 | Поставщик          |
| `reason`            | TEXT                                                                      | Причина            |

Индексы: `idx_movements_product_date`, `idx_movements_warehouse_date`.

---

## Документы и платежи

### `documents` — Документы

| Поле              | Тип                                                                                 | Описание            |
| ----------------- | ----------------------------------------------------------------------------------- | ------------------- |
| `document_id`     | INTEGER PK AUTOINCREMENT                                                            | ID документа        |
| `doc_type`        | TEXT NOT NULL CHECK (`receipt`/`issue`/`sale`/`return`/`order`)                     | Тип документа       |
| `status`          | TEXT NOT NULL DEFAULT 'draft' CHECK (`draft`/`posted`/`paid`/`overdue`/`cancelled`) | Статус              |
| `doc_date`        | INTEGER NOT NULL DEFAULT (unixepoch ms)                                             | Дата документа (мс) |
| `warehouse_id`    | INTEGER FK → warehouses ON DELETE RESTRICT                                          | Склад               |
| `supplier_id`     | INTEGER FK → suppliers ON DELETE SET NULL                                           | Поставщик           |
| `total_amount`    | REAL NOT NULL DEFAULT 0 CHECK (>= 0)                                                | Сумма               |
| `discount_amount` | REAL NOT NULL DEFAULT 0 CHECK (>= 0)                                                | Скидка              |
| `manager_id`      | INTEGER FK → users ON DELETE SET NULL                                               | Менеджер            |
| `due_date`        | INTEGER                                                                             | Срок оплаты (мс)    |
| `created_by`      | INTEGER NOT NULL FK → users ON DELETE RESTRICT                                      | Автор               |

Индексы: `idx_documents_date_type`, `idx_documents_status`.

### `document_items` — Позиции документов

| Поле               | Тип                                                           | Описание       |
| ------------------ | ------------------------------------------------------------- | -------------- |
| `document_item_id` | INTEGER PK AUTOINCREMENT                                      | ID позиции     |
| `document_id`      | INTEGER NOT NULL FK → documents ON DELETE CASCADE             | Документ       |
| `product_id`       | INTEGER NOT NULL FK → products ON DELETE RESTRICT             | Товар          |
| `quantity`         | REAL NOT NULL CHECK (> 0)                                     | Количество     |
| `price`            | REAL NOT NULL CHECK (>= 0)                                    | Цена           |
| `cost`             | REAL CHECK (>= 0)                                             | Себестоимость  |
| `discount`         | REAL NOT NULL DEFAULT 0 CHECK (>= 0)                          | Скидка         |
| `total`            | REAL GENERATED ALWAYS AS (quantity * price - discount) STORED | Итоговая сумма |

### `payments` — Платежи

| Поле           | Тип                                                                    | Описание         |
| -------------- | ---------------------------------------------------------------------- | ---------------- |
| `payment_id`   | INTEGER PK AUTOINCREMENT                                               | ID платежа       |
| `document_id`  | INTEGER FK → documents ON DELETE SET NULL                              | Документ         |
| `supplier_id`  | INTEGER FK → suppliers ON DELETE SET NULL                              | Поставщик        |
| `payment_type` | TEXT NOT NULL CHECK (`incoming`/`outgoing`/`refund`)                   | Тип платежа      |
| `amount`       | REAL NOT NULL CHECK (>= 0)                                             | Сумма            |
| `status`       | TEXT NOT NULL DEFAULT 'pending' CHECK (`pending`/`completed`/`failed`) | Статус           |
| `paid_at`      | INTEGER                                                                | Дата оплаты (мс) |

---

## Оповещения

### `notification_rules` — Правила оповещений

| Поле             | Тип                                                 | Описание           |
| ---------------- | --------------------------------------------------- | ------------------ |
| `rule_id`        | INTEGER PK AUTOINCREMENT                            | ID правила         |
| `rule_name`      | TEXT NOT NULL                                       | Название правила   |
| `event_type`     | TEXT NOT NULL                                       | Тип события        |
| `condition_json` | BLOB CHECK (json_valid)                             | Условие (JSON)     |
| `scope_type`     | TEXT CHECK (`all`/`category`/`warehouse`/`product`) | Область действия   |
| `scope_id`       | INTEGER                                             | ID области         |
| `channel`        | TEXT NOT NULL CHECK (`internal`/`email`/`telegram`) | Канал              |
| `enabled`        | INTEGER NOT NULL DEFAULT 1 CHECK (0/1)              | Включено           |
| `created_by`     | INTEGER NOT NULL FK → users                         | Автор              |
| `created_at`     | INTEGER NOT NULL DEFAULT (unixepoch ms)             | Дата создания (мс) |

### `notification_rule_recipients` — Получатели правил

| Поле             | Тип                                                        | Описание       |
| ---------------- | ---------------------------------------------------------- | -------------- |
| `rule_id`        | INTEGER NOT NULL FK → notification_rules ON DELETE CASCADE | Правило        |
| `recipient_type` | TEXT NOT NULL CHECK (`user`/`role`)                        | Тип получателя |
| `recipient_id`   | INTEGER NOT NULL                                           | ID получателя  |
| —                | PRIMARY KEY (rule_id, recipient_type, recipient_id)        | Составной ключ |

### `notifications` — Уведомления

| Поле              | Тип                                                | Описание            |
| ----------------- | -------------------------------------------------- | ------------------- |
| `notification_id` | INTEGER PK AUTOINCREMENT                           | ID уведомления      |
| `rule_id`         | INTEGER FK → notification_rules ON DELETE SET NULL | Правило             |
| `type`            | TEXT NOT NULL                                      | Тип                 |
| `severity`        | TEXT CHECK (`info`/`warning`/`critical`)           | Важность            |
| `title`           | TEXT NOT NULL                                      | Заголовок           |
| `message`         | TEXT                                               | Сообщение           |
| `entity_type`     | TEXT                                               | Тип сущности        |
| `entity_id`       | TEXT                                               | ID сущности         |
| `user_id`         | INTEGER FK → users ON DELETE CASCADE               | Получатель          |
| `created_at`      | INTEGER NOT NULL DEFAULT (unixepoch ms)            | Дата создания (мс)  |
| `read_at`         | INTEGER                                            | Дата прочтения (мс) |

Индекс: `idx_notifications_user_unread`.

### `notification_deliveries` — Доставки уведомлений

| Поле              | Тип                                                               | Описание           |
| ----------------- | ----------------------------------------------------------------- | ------------------ |
| `delivery_id`     | INTEGER PK AUTOINCREMENT                                          | ID доставки        |
| `notification_id` | INTEGER NOT NULL FK → notifications ON DELETE CASCADE             | Уведомление        |
| `channel`         | TEXT NOT NULL                                                     | Канал              |
| `status`          | TEXT NOT NULL DEFAULT 'pending' CHECK (`pending`/`sent`/`failed`) | Статус             |
| `sent_at`         | INTEGER                                                           | Дата отправки (мс) |
| `error_text`      | TEXT                                                              | Текст ошибки       |

---

## Аудит и импорт

### `audit_log` — Журнал аудита

| Поле              | Тип                                                      | Описание               |
| ----------------- | -------------------------------------------------------- | ---------------------- |
| `log_id`          | INTEGER PK AUTOINCREMENT                                 | ID записи              |
| `timestamp`       | INTEGER NOT NULL DEFAULT (unixepoch ms)                  | Время (мс)             |
| `event_type`      | TEXT NOT NULL                                            | Тип события            |
| `user_id`         | TEXT                                                     | ID пользователя        |
| `user_ip`         | TEXT                                                     | IP пользователя        |
| `workstation_id`  | TEXT                                                     | ID рабочей станции     |
| `entity_type`     | TEXT                                                     | Тип сущности           |
| `entity_id`       | TEXT                                                     | ID сущности            |
| `action`          | TEXT CHECK (`create`/`update`/`delete`/`view`/`approve`) | Действие               |
| `old_values`      | BLOB CHECK (json_valid)                                  | Старые значения (JSON) |
| `new_values`      | BLOB CHECK (json_valid)                                  | Новые значения (JSON)  |
| `additional_info` | BLOB CHECK (json_valid)                                  | Доп. информация (JSON) |

Индексы: `idx_audit_timestamp`, `idx_audit_user_time`, `idx_audit_entity`, `idx_audit_event`.

### `import_sessions` — Сессии импорта

| Поле           | Тип                                                                    | Описание        |
| -------------- | ---------------------------------------------------------------------- | --------------- |
| `session_id`   | INTEGER PK AUTOINCREMENT                                               | ID сессии       |
| `started_at`   | INTEGER NOT NULL DEFAULT (unixepoch ms)                                | Начало (мс)     |
| `finished_at`  | INTEGER                                                                | Окончание (мс)  |
| `total_rows`   | INTEGER                                                                | Всего строк     |
| `added_rows`   | INTEGER                                                                | Добавлено строк |
| `updated_rows` | INTEGER                                                                | Обновлено строк |
| `failed_rows`  | INTEGER                                                                | Ошибок          |
| `status`       | TEXT NOT NULL DEFAULT 'running' CHECK (`running`/`completed`/`failed`) | Статус          |

### `import_errors` — Ошибки импорта

| Поле         | Тип                                                     | Описание        |
| ------------ | ------------------------------------------------------- | --------------- |
| `error_id`   | INTEGER PK AUTOINCREMENT                                | ID ошибки       |
| `session_id` | INTEGER NOT NULL FK → import_sessions ON DELETE CASCADE | Сессия          |
| `row_number` | INTEGER                                                 | Номер строки    |
| `error_text` | TEXT NOT NULL                                           | Текст ошибки    |
| `raw_data`   | TEXT                                                    | Исходные данные |

---

## Прогнозирование

### `demand_forecasts` — Прогнозы спроса

| Поле                    | Тип                                                            | Описание                     |
| ----------------------- | -------------------------------------------------------------- | ---------------------------- |
| `forecast_id`           | INTEGER PK AUTOINCREMENT                                       | ID прогноза                  |
| `product_id`            | INTEGER NOT NULL FK → products ON DELETE CASCADE               | Товар                        |
| `method`                | TEXT NOT NULL CHECK (`moving_average`/`exponential_smoothing`) | Метод                        |
| `method_param`          | REAL NOT NULL                                                  | Параметр метода              |
| `calculated_qty`        | REAL NOT NULL CHECK (>= 0)                                     | Расчётное количество         |
| `adjusted_qty`          | REAL CHECK (>= 0)                                              | Скорректированное количество |
| `correction_factor`     | REAL                                                           | Коэффициент коррекции        |
| `is_manual`             | INTEGER NOT NULL DEFAULT 0 CHECK (0/1)                         | Ручная корректировка         |
| `adjustment_reason`     | TEXT                                                           | Причина корректировки        |
| `recommended_order_qty` | REAL NOT NULL CHECK (>= 0)                                     | Рекомендуемый заказ          |
| `created_by`            | INTEGER FK → users ON DELETE SET NULL                          | Автор                        |
| `created_at`            | INTEGER NOT NULL DEFAULT (unixepoch ms)                        | Дата создания (мс)           |

# Схема бд

![Схема базы данных](docs/diagram.png)
