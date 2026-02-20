/// Per-model pricing (USD per 1M tokens).
#[derive(Debug, Clone)]
pub struct ModelPricing {
    pub input: f64,
    pub output: f64,
    pub cache_read: f64,
    pub cache_write: f64,
}

/// Pricing configuration for all known model families.
#[derive(Debug, Clone)]
pub struct PricingConfig {
    pub opus: ModelPricing,
    pub sonnet: ModelPricing,
    pub haiku: ModelPricing,
}

impl PricingConfig {
    /// Returns the default pricing config (Feb 2026 rates).
    pub fn default_config() -> Self {
        Self {
            opus: ModelPricing {
                input: 5.0,
                output: 25.0,
                cache_read: 0.50,
                cache_write: 6.25,
            },
            sonnet: ModelPricing {
                input: 3.0,
                output: 15.0,
                cache_read: 0.30,
                cache_write: 3.75,
            },
            haiku: ModelPricing {
                input: 1.0,
                output: 5.0,
                cache_read: 0.10,
                cache_write: 1.25,
            },
        }
    }

    /// Fuzzy-match a model ID string to its pricing.
    ///
    /// Extracts the model family by scanning for known keywords
    /// ("opus", "sonnet", "haiku") in the model ID.
    /// Returns `None` for unrecognized models.
    pub fn get_pricing(&self, model_id: &str) -> Option<&ModelPricing> {
        let id = model_id.to_lowercase();
        if id.contains("opus") {
            Some(&self.opus)
        } else if id.contains("sonnet") {
            Some(&self.sonnet)
        } else if id.contains("haiku") {
            Some(&self.haiku)
        } else {
            None
        }
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn default_config_opus_pricing() {
        let config = PricingConfig::default_config();
        assert_eq!(config.opus.input, 5.0);
        assert_eq!(config.opus.output, 25.0);
        assert_eq!(config.opus.cache_read, 0.50);
        assert_eq!(config.opus.cache_write, 6.25);
    }

    #[test]
    fn default_config_sonnet_pricing() {
        let config = PricingConfig::default_config();
        assert_eq!(config.sonnet.input, 3.0);
        assert_eq!(config.sonnet.output, 15.0);
        assert_eq!(config.sonnet.cache_read, 0.30);
        assert_eq!(config.sonnet.cache_write, 3.75);
    }

    #[test]
    fn default_config_haiku_pricing() {
        let config = PricingConfig::default_config();
        assert_eq!(config.haiku.input, 1.0);
        assert_eq!(config.haiku.output, 5.0);
        assert_eq!(config.haiku.cache_read, 0.10);
        assert_eq!(config.haiku.cache_write, 1.25);
    }

    #[test]
    fn get_pricing_exact_match() {
        let config = PricingConfig::default_config();

        let opus = config.get_pricing("claude-opus-4-6").unwrap();
        assert_eq!(opus.input, 5.0);

        let sonnet = config.get_pricing("claude-sonnet-4-5-20250929").unwrap();
        assert_eq!(sonnet.input, 3.0);

        let haiku = config.get_pricing("claude-haiku-4-5-20251001").unwrap();
        assert_eq!(haiku.input, 1.0);
    }

    #[test]
    fn get_pricing_fuzzy_match() {
        let config = PricingConfig::default_config();

        // Future model IDs should still match by family keyword
        let opus = config.get_pricing("claude-opus-4-7-20261231").unwrap();
        assert_eq!(opus.output, 25.0);

        let sonnet = config.get_pricing("claude-sonnet-5-0-20260601").unwrap();
        assert_eq!(sonnet.output, 15.0);
    }

    #[test]
    fn get_pricing_sonnet_4_6() {
        let config = PricingConfig::default_config();
        let pricing = config.get_pricing("claude-sonnet-4-6").unwrap();
        assert_eq!(pricing.input, 3.0);
        assert_eq!(pricing.output, 15.0);
        assert_eq!(pricing.cache_read, 0.30);
        assert_eq!(pricing.cache_write, 3.75);
    }

    #[test]
    fn get_pricing_unknown_model() {
        let config = PricingConfig::default_config();
        assert!(config.get_pricing("gpt-4o").is_none());
        assert!(config.get_pricing("unknown-model").is_none());
        assert!(config.get_pricing("").is_none());
    }

    #[test]
    fn get_pricing_case_insensitive() {
        let config = PricingConfig::default_config();
        assert!(config.get_pricing("Claude-OPUS-4-6").is_some());
        assert!(config.get_pricing("CLAUDE-SONNET-4-5").is_some());
        assert!(config.get_pricing("Claude-Haiku-4-5").is_some());
    }
}
