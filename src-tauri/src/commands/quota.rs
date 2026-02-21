use crate::models::responses::QuotaInfo;

/// Read quota information from local sources.
///
/// Returns `available: false` with empty quotas when networking is off
/// or no API key is configured.
pub fn read_quota() -> QuotaInfo {
    QuotaInfo {
        available: false,
        quotas: vec![],
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn read_quota_returns_unavailable() {
        let quota = read_quota();
        assert!(!quota.available);
        assert!(quota.quotas.is_empty());
    }
}
