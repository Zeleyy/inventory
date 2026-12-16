ALTER TABLE products ADD COLUMN barcode TEXT;

WITH bases AS (
    SELECT product_id, '200' || printf('%09d', product_id) AS b
    FROM products
),
sums AS (
    SELECT
        product_id,
        b,
        (
            CAST(substr(b, 1, 1) AS INTEGER) * 1 +
            CAST(substr(b, 2, 1) AS INTEGER) * 3 +
            CAST(substr(b, 3, 1) AS INTEGER) * 1 +
            CAST(substr(b, 4, 1) AS INTEGER) * 3 +
            CAST(substr(b, 5, 1) AS INTEGER) * 1 +
            CAST(substr(b, 6, 1) AS INTEGER) * 3 +
            CAST(substr(b, 7, 1) AS INTEGER) * 1 +
            CAST(substr(b, 8, 1) AS INTEGER) * 3 +
            CAST(substr(b, 9, 1) AS INTEGER) * 1 +
            CAST(substr(b, 10, 1) AS INTEGER) * 3 +
            CAST(substr(b, 11, 1) AS INTEGER) * 1 +
            CAST(substr(b, 12, 1) AS INTEGER) * 3
        ) AS s
    FROM bases
)
UPDATE products
SET barcode = (
    SELECT b || CAST((10 - (s % 10)) % 10 AS TEXT)
    FROM sums
    WHERE sums.product_id = products.product_id
);

CREATE UNIQUE INDEX idx_products_barcode ON products(barcode);

CREATE TRIGGER trg_products_generate_barcode
AFTER INSERT ON products
FOR EACH ROW
WHEN NEW.barcode IS NULL OR trim(NEW.barcode) = ''
BEGIN
    UPDATE products
    SET barcode = (
        WITH base AS (
            SELECT '200' || printf('%09d', NEW.product_id) AS b
        ),
        calc AS (
            SELECT
                b,
                (
                    CAST(substr(b, 1, 1) AS INTEGER) * 1 +
                    CAST(substr(b, 2, 1) AS INTEGER) * 3 +
                    CAST(substr(b, 3, 1) AS INTEGER) * 1 +
                    CAST(substr(b, 4, 1) AS INTEGER) * 3 +
                    CAST(substr(b, 5, 1) AS INTEGER) * 1 +
                    CAST(substr(b, 6, 1) AS INTEGER) * 3 +
                    CAST(substr(b, 7, 1) AS INTEGER) * 1 +
                    CAST(substr(b, 8, 1) AS INTEGER) * 3 +
                    CAST(substr(b, 9, 1) AS INTEGER) * 1 +
                    CAST(substr(b, 10, 1) AS INTEGER) * 3 +
                    CAST(substr(b, 11, 1) AS INTEGER) * 1 +
                    CAST(substr(b, 12, 1) AS INTEGER) * 3
                ) AS s
            FROM base
        )
        SELECT b || CAST((10 - (s % 10)) % 10 AS TEXT)
        FROM calc
    )
    WHERE product_id = NEW.product_id;
END;

CREATE TRIGGER trg_products_barcode_not_null_update
BEFORE UPDATE OF barcode ON products
FOR EACH ROW
WHEN NEW.barcode IS NULL OR trim(NEW.barcode) = ''
BEGIN
    SELECT RAISE(ABORT, 'NOT NULL constraint failed: products.barcode');
END;
