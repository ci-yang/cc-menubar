use std::fs;
use std::path::PathBuf;

use crate::models::stats::StatsCache;

/// Read and parse `~/.claude/stats-cache.json`.
///
/// Returns `Ok(StatsCache)` on success, or `Err(String)` with a descriptive
/// message if the file does not exist or contains invalid JSON (REQ-DATA-004).
pub fn read_stats_cache() -> Result<StatsCache, String> {
    let path = stats_cache_path()?;
    read_stats_cache_from(&path)
}

/// Read and parse a stats-cache.json from a specific path.
/// Useful for testing with custom paths.
pub fn read_stats_cache_from(path: &PathBuf) -> Result<StatsCache, String> {
    let content = fs::read_to_string(path).map_err(|e| {
        format!(
            "Failed to read stats-cache.json at {}: {}",
            path.display(),
            e
        )
    })?;

    serde_json::from_str::<StatsCache>(&content).map_err(|e| {
        format!(
            "Failed to parse stats-cache.json at {}: {}",
            path.display(),
            e
        )
    })
}

/// Resolve the path to `~/.claude/stats-cache.json`.
fn stats_cache_path() -> Result<PathBuf, String> {
    let home = dirs::home_dir().ok_or_else(|| "Cannot determine home directory".to_string())?;
    Ok(home.join(".claude").join("stats-cache.json"))
}

#[cfg(test)]
mod tests {
    use super::*;
    use std::io::Write;
    use tempfile::TempDir;

    #[test]
    fn read_stats_cache_from_valid_file() {
        let tmp = TempDir::new().unwrap();
        let path = tmp.path().join("stats-cache.json");
        let mut f = fs::File::create(&path).unwrap();
        write!(
            f,
            r#"{{
                "version": 2,
                "totalSessions": 10,
                "totalMessages": 100
            }}"#
        )
        .unwrap();

        let result = read_stats_cache_from(&path);
        assert!(result.is_ok());
        let stats = result.unwrap();
        assert_eq!(stats.version, 2);
        assert_eq!(stats.total_sessions, 10);
        assert_eq!(stats.total_messages, 100);
    }

    #[test]
    fn read_stats_cache_from_nonexistent_file() {
        let path = PathBuf::from("/nonexistent/stats-cache.json");
        let result = read_stats_cache_from(&path);
        assert!(result.is_err());
        let err = result.unwrap_err();
        assert!(err.contains("Failed to read"), "unexpected error: {}", err);
    }

    #[test]
    fn read_stats_cache_from_invalid_json() {
        let tmp = TempDir::new().unwrap();
        let path = tmp.path().join("stats-cache.json");
        let mut f = fs::File::create(&path).unwrap();
        write!(f, "not valid json").unwrap();

        let result = read_stats_cache_from(&path);
        assert!(result.is_err());
        let err = result.unwrap_err();
        assert!(err.contains("Failed to parse"), "unexpected error: {}", err);
    }

    #[test]
    fn read_real_fixture_if_available() {
        let path = PathBuf::from("tests/fixtures/stats-cache.json");
        if !path.exists() {
            return; // Skip if fixture not present
        }
        let result = read_stats_cache_from(&path);
        assert!(result.is_ok());
        let stats = result.unwrap();
        assert_eq!(stats.version, 2);
        assert!(stats.total_sessions > 0);
    }
}
