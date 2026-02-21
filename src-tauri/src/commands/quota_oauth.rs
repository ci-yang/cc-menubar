use crate::models::responses::{QuotaInfo, QuotaSlot};
use serde::Deserialize;

const USAGE_URL: &str = "https://api.anthropic.com/api/oauth/usage";
const KEYRING_SERVICE: &str = "Claude Code-credentials";

/// Quota window from the OAuth usage endpoint.
#[derive(Debug, Deserialize)]
struct QuotaWindow {
    utilization: f64,
    resets_at: String,
}

/// Response from GET /api/oauth/usage.
#[derive(Debug, Deserialize)]
struct UsageResponse {
    five_hour: Option<QuotaWindow>,
    seven_day: Option<QuotaWindow>,
    seven_day_sonnet: Option<QuotaWindow>,
    seven_day_opus: Option<QuotaWindow>,
}

/// Read the Claude Code OAuth access token from macOS Keychain via `security` CLI.
///
/// We use the system `security` command instead of the `keyring` crate because
/// Claude Code's Keychain entry has an ACL that only allows its own binary
/// (and system tools) to read it.
fn read_oauth_token() -> Result<String, String> {
    let user = whoami::username();

    let output = std::process::Command::new("security")
        .args([
            "find-generic-password",
            "-s",
            KEYRING_SERVICE,
            "-a",
            &user,
            "-w",
        ])
        .output()
        .map_err(|e| format!("Failed to run security command: {e}"))?;

    if !output.status.success() {
        let stderr = String::from_utf8_lossy(&output.stderr);
        return Err(format!(
            "Cannot read Claude Code credentials from Keychain: {stderr}"
        ));
    }

    let creds_json = String::from_utf8(output.stdout)
        .map_err(|e| format!("Invalid UTF-8 in Keychain data: {e}"))?;
    let creds_json = creds_json.trim();

    let creds: serde_json::Value =
        serde_json::from_str(creds_json).map_err(|e| format!("Invalid credentials JSON: {e}"))?;

    creds
        .pointer("/claudeAiOauth/accessToken")
        .and_then(|v| v.as_str())
        .map(|s| s.to_string())
        .ok_or_else(|| "No accessToken in Claude Code credentials".to_string())
}

/// Fetch subscription usage from the Anthropic OAuth endpoint.
pub fn fetch_usage() -> Result<QuotaInfo, String> {
    let token = read_oauth_token()?;

    let response = ureq::get(USAGE_URL)
        .header("Authorization", &format!("Bearer {token}"))
        .header("anthropic-beta", "oauth-2025-04-20")
        .call()
        .map_err(|e| format!("Usage API error: {e}"))?;

    let usage: UsageResponse = response
        .into_body()
        .read_json()
        .map_err(|e| format!("Failed to parse usage response: {e}"))?;

    let mut quotas = Vec::new();

    if let Some(w) = &usage.five_hour {
        quotas.push(QuotaSlot {
            label: "Session (5h)".to_string(),
            pct: w.utilization.clamp(0.0, 100.0),
            reset: format_reset(&w.resets_at),
        });
    }

    if let Some(w) = &usage.seven_day {
        quotas.push(QuotaSlot {
            label: "Weekly (all)".to_string(),
            pct: w.utilization.clamp(0.0, 100.0),
            reset: format_reset(&w.resets_at),
        });
    }

    if let Some(w) = &usage.seven_day_sonnet {
        quotas.push(QuotaSlot {
            label: "Weekly (Sonnet)".to_string(),
            pct: w.utilization.clamp(0.0, 100.0),
            reset: format_reset(&w.resets_at),
        });
    }

    if let Some(w) = &usage.seven_day_opus {
        quotas.push(QuotaSlot {
            label: "Weekly (Opus)".to_string(),
            pct: w.utilization.clamp(0.0, 100.0),
            reset: format_reset(&w.resets_at),
        });
    }

    Ok(QuotaInfo {
        available: !quotas.is_empty(),
        quotas,
    })
}

/// Format an ISO 8601 reset timestamp to a human-readable local time.
fn format_reset(iso: &str) -> String {
    let Ok(dt) = chrono::DateTime::parse_from_rfc3339(iso) else {
        return "—".to_string();
    };
    let local = dt.with_timezone(&chrono::Local);
    local.format("%m/%d %H:%M").to_string()
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn format_reset_valid_iso() {
        let result = format_reset("2026-02-27T02:00:00+00:00");
        // Should produce a local time string like "02/27 10:00" (depends on timezone)
        assert!(result.contains('/'));
        assert!(result.contains(':'));
    }

    #[test]
    fn format_reset_invalid_returns_dash() {
        assert_eq!(format_reset("not-a-date"), "—");
    }

    #[test]
    fn deserialize_usage_response() {
        let json = r#"{
            "five_hour": { "utilization": 8.0, "resets_at": "2026-02-22T00:00:00+08:00" },
            "seven_day": { "utilization": 25.0, "resets_at": "2026-02-27T02:00:00+00:00" },
            "seven_day_sonnet": { "utilization": 27.0, "resets_at": "2026-02-25T03:00:00+00:00" },
            "seven_day_opus": null
        }"#;
        let usage: UsageResponse = serde_json::from_str(json).unwrap();
        assert_eq!(usage.five_hour.as_ref().unwrap().utilization, 8.0);
        assert_eq!(usage.seven_day.as_ref().unwrap().utilization, 25.0);
        assert_eq!(usage.seven_day_sonnet.as_ref().unwrap().utilization, 27.0);
        assert!(usage.seven_day_opus.is_none());
    }

    #[test]
    fn deserialize_builds_correct_slots() {
        let json = r#"{
            "five_hour": { "utilization": 8.0, "resets_at": "2026-02-22T00:00:00+08:00" },
            "seven_day": { "utilization": 25.0, "resets_at": "2026-02-27T02:00:00+00:00" },
            "seven_day_sonnet": null,
            "seven_day_opus": null
        }"#;
        let usage: UsageResponse = serde_json::from_str(json).unwrap();

        let mut quotas = Vec::new();
        if let Some(w) = &usage.five_hour {
            quotas.push(QuotaSlot {
                label: "Session (5h)".to_string(),
                pct: w.utilization,
                reset: format_reset(&w.resets_at),
            });
        }
        if let Some(w) = &usage.seven_day {
            quotas.push(QuotaSlot {
                label: "Weekly (all)".to_string(),
                pct: w.utilization,
                reset: format_reset(&w.resets_at),
            });
        }

        assert_eq!(quotas.len(), 2);
        assert_eq!(quotas[0].label, "Session (5h)");
        assert_eq!(quotas[0].pct, 8.0);
        assert_eq!(quotas[1].label, "Weekly (all)");
        assert_eq!(quotas[1].pct, 25.0);
    }
}
