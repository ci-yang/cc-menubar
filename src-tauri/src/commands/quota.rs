use crate::models::responses::QuotaInfo;

/// Read quota information from local sources.
///
/// Investigation (2026-02-20): No local quota files exist in `~/.claude/`.
/// Claude Code on Vertex AI manages quotas via GCP IAM, not local files.
/// This reader returns `available: false` until a P2 opt-in API is implemented.
pub fn read_quota() -> QuotaInfo {
    QuotaInfo {
        available: false,
        session_pct: 0.0,
        session_reset: "—".to_string(),
        week_all_pct: 0.0,
        week_all_reset: "—".to_string(),
        week_sonnet_pct: 0.0,
        week_sonnet_reset: "—".to_string(),
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn read_quota_returns_unavailable() {
        let quota = read_quota();
        assert!(!quota.available);
        assert_eq!(quota.session_pct, 0.0);
        assert_eq!(quota.session_reset, "—");
        assert_eq!(quota.week_all_pct, 0.0);
        assert_eq!(quota.week_sonnet_pct, 0.0);
    }
}
