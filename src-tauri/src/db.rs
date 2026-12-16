use tauri_plugin_sql::{Migration, MigrationKind};

pub fn build_sql_plugin<R: tauri::Runtime>()
-> tauri::plugin::TauriPlugin<R, Option<tauri_plugin_sql::PluginConfig>> {
    let migrations = vec![
        Migration {
            version: 1,
            description: "create_initial_tables",
            sql: include_str!("../migrations/001_init.sql"),
            kind: MigrationKind::Up,
        },
        Migration {
            version: 2,
            description: "init_defaults",
            sql: include_str!("../migrations/002_init_defaults.sql"),
            kind: MigrationKind::Up,
        },
        Migration {
            version: 3,
            description: "add_product_barcode",
            sql: include_str!("../migrations/003_add_product_barcode.sql"),
            kind: MigrationKind::Up,
        },
    ];

    tauri_plugin_sql::Builder::default()
        .add_migrations("sqlite:app.db", migrations)
        .build()
}
