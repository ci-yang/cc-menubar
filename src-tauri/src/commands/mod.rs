use crate::models::pricing::PricingConfig;
use crate::models::stats::StatsCache;

pub mod cost;
pub mod ipc;
pub mod quota;
pub mod quota_oauth;
pub mod session_parser;
pub mod stats;

/// Shared application state, protected by `Mutex` in the Tauri managed state.
///
/// Contains pre-parsed session aggregates, pricing config, and optional stats cache.
pub struct AppState {
    pub aggregates: session_parser::SessionAggregates,
    pub pricing: PricingConfig,
    pub stats_cache: Option<StatsCache>,
}

impl Default for AppState {
    fn default() -> Self {
        Self {
            aggregates: session_parser::SessionAggregates::empty(),
            pricing: PricingConfig::default_config(),
            stats_cache: None,
        }
    }
}

impl AppState {
    /// Create an AppState with default pricing and empty aggregates.
    pub fn new() -> Self {
        Self::default()
    }
}
