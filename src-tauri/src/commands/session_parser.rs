use std::collections::{HashMap, HashSet};
use std::fs;
use std::io::{BufRead, BufReader};
use std::path::{Path, PathBuf};

use chrono::NaiveDate;

use crate::models::session::{SessionRecord, TokenUsage};

/// A parsed assistant message with extracted metadata for aggregation.
#[derive(Debug, Clone)]
pub struct ParsedMessage {
    pub timestamp: u64,
    pub session_id: String,
    pub model: String,
    pub usage: TokenUsage,
    /// Unique message identifier for deduplication across overlapping session files.
    pub uuid: Option<String>,
}

/// Aggregated usage data across all sessions, organized by multiple dimensions.
#[derive(Debug, Clone)]
pub struct SessionAggregates {
    /// All parsed messages (sorted by timestamp).
    pub messages: Vec<ParsedMessage>,
    /// Per-day aggregation: date -> (model -> TokenUsage).
    pub daily: HashMap<String, HashMap<String, TokenUsage>>,
    /// Per-model aggregation: model -> TokenUsage.
    pub by_model: HashMap<String, TokenUsage>,
    /// Per-session: session_id -> message count.
    pub session_counts: HashMap<String, u64>,
}

impl SessionAggregates {
    pub fn empty() -> Self {
        Self {
            messages: Vec::new(),
            daily: HashMap::new(),
            by_model: HashMap::new(),
            session_counts: HashMap::new(),
        }
    }
}

/// Scan `~/.claude/projects/` for all `.jsonl` session files.
///
/// Returns an empty Vec if the directory does not exist (REQ-DATA-001 §6).
pub fn scan_all_sessions() -> Vec<PathBuf> {
    let Some(home) = dirs::home_dir() else {
        return Vec::new();
    };
    let projects_dir = home.join(".claude").join("projects");
    scan_sessions_in(&projects_dir)
}

/// Scan the given directory recursively for `.jsonl` files.
/// Useful for testing with a custom root.
pub fn scan_sessions_in(dir: &Path) -> Vec<PathBuf> {
    if !dir.is_dir() {
        return Vec::new();
    }
    let mut paths = Vec::new();
    collect_jsonl_files(dir, &mut paths);
    paths
}

fn collect_jsonl_files(dir: &Path, out: &mut Vec<PathBuf>) {
    let entries = match fs::read_dir(dir) {
        Ok(e) => e,
        Err(_) => return,
    };
    for entry in entries.flatten() {
        let path = entry.path();
        if path.is_dir() {
            // Skip subagents/ directories — parent session usage already includes
            // sub-agent token consumption; scanning these causes double-counting.
            if path.file_name().and_then(|n| n.to_str()) == Some("subagents") {
                continue;
            }
            collect_jsonl_files(&path, out);
        } else if path.extension().and_then(|e| e.to_str()) == Some("jsonl") {
            out.push(path);
        }
    }
}

/// Parse a single session JSONL file, extracting only assistant messages
/// with token usage metadata.
///
/// Invalid lines are silently skipped (REQ-DATA-001 §5).
pub fn parse_session_file(path: &Path) -> Vec<ParsedMessage> {
    let file = match fs::File::open(path) {
        Ok(f) => f,
        Err(_) => return Vec::new(),
    };
    let reader = BufReader::new(file);
    let mut messages = Vec::new();

    for line in reader.lines() {
        let line = match line {
            Ok(l) => l,
            Err(_) => continue,
        };
        if line.trim().is_empty() {
            continue;
        }
        let record: SessionRecord = match serde_json::from_str(&line) {
            Ok(r) => r,
            Err(_) => continue, // Skip malformed lines
        };
        if record.record_type != "assistant" {
            continue;
        }
        let Some(msg) = record.message else {
            continue;
        };
        let Some(model) = msg.model else {
            continue;
        };
        let Some(usage) = msg.usage else {
            continue;
        };
        let session_id = record.session_id.unwrap_or_default();

        messages.push(ParsedMessage {
            timestamp: record.timestamp,
            session_id,
            model,
            usage,
            uuid: record.uuid,
        });
    }

    messages
}

/// Parse all session files and return raw parsed messages.
pub fn parse_all_sessions(paths: &[PathBuf]) -> Vec<ParsedMessage> {
    let mut all_messages = Vec::new();
    for path in paths {
        all_messages.extend(parse_session_file(path));
    }
    all_messages.sort_by_key(|m| m.timestamp);
    all_messages
}

/// Aggregate parsed messages into per-day, per-model, and per-session dimensions.
///
/// Messages with duplicate UUIDs are deduplicated (first-seen wins).
/// Messages without a UUID are always included (backward compatibility).
pub fn aggregate_usage(messages: &[ParsedMessage]) -> SessionAggregates {
    let mut daily: HashMap<String, HashMap<String, TokenUsage>> = HashMap::new();
    let mut by_model: HashMap<String, TokenUsage> = HashMap::new();
    let mut session_counts: HashMap<String, u64> = HashMap::new();
    let mut seen_uuids: HashSet<String> = HashSet::new();

    for msg in messages {
        // UUID-based deduplication: skip if we've already seen this UUID
        if let Some(ref uuid) = msg.uuid {
            if !seen_uuids.insert(uuid.clone()) {
                continue; // Duplicate — skip
            }
        }
        // Convert timestamp (ms) to date string
        let date_str = timestamp_to_date(msg.timestamp);

        // Per-day per-model aggregation
        let day_entry = daily.entry(date_str).or_default();
        let model_day = day_entry
            .entry(msg.model.clone())
            .or_insert_with(zero_usage);
        accumulate_usage(model_day, &msg.usage);

        // Per-model aggregation
        let model_total = by_model.entry(msg.model.clone()).or_insert_with(zero_usage);
        accumulate_usage(model_total, &msg.usage);

        // Per-session message count
        if !msg.session_id.is_empty() {
            *session_counts.entry(msg.session_id.clone()).or_default() += 1;
        }
    }

    SessionAggregates {
        messages: messages.to_vec(),
        daily,
        by_model,
        session_counts,
    }
}

fn timestamp_to_date(timestamp_ms: u64) -> String {
    let secs = (timestamp_ms / 1000) as i64;
    let dt = chrono::DateTime::from_timestamp(secs, 0);
    match dt {
        Some(dt) => {
            let date: NaiveDate = dt.date_naive();
            date.format("%Y-%m-%d").to_string()
        }
        None => "unknown".to_string(),
    }
}

fn zero_usage() -> TokenUsage {
    TokenUsage {
        input_tokens: 0,
        output_tokens: 0,
        cache_read_input_tokens: 0,
        cache_creation_input_tokens: 0,
    }
}

fn accumulate_usage(acc: &mut TokenUsage, add: &TokenUsage) {
    acc.input_tokens += add.input_tokens;
    acc.output_tokens += add.output_tokens;
    acc.cache_read_input_tokens += add.cache_read_input_tokens;
    acc.cache_creation_input_tokens += add.cache_creation_input_tokens;
}

#[cfg(test)]
mod tests {
    use super::*;
    use std::io::Write;
    use tempfile::TempDir;

    fn write_jsonl(dir: &Path, name: &str, lines: &[&str]) -> PathBuf {
        let path = dir.join(name);
        let mut f = fs::File::create(&path).unwrap();
        for line in lines {
            writeln!(f, "{}", line).unwrap();
        }
        path
    }

    #[test]
    fn scan_sessions_in_nonexistent_dir() {
        let result = scan_sessions_in(Path::new("/nonexistent/path"));
        assert!(result.is_empty());
    }

    #[test]
    fn scan_sessions_finds_jsonl_recursively_but_skips_subagents() {
        let tmp = TempDir::new().unwrap();
        let session_dir = tmp.path().join("project-a").join("session-1");
        let subagents_dir = session_dir.join("subagents");
        fs::create_dir_all(&subagents_dir).unwrap();

        // Top-level and nested session files — should be found
        fs::File::create(session_dir.join("abc.jsonl")).unwrap();
        fs::File::create(tmp.path().join("top.jsonl")).unwrap();
        // Non-jsonl file — should be ignored
        fs::File::create(session_dir.join("readme.md")).unwrap();
        // Sub-agent file — should be EXCLUDED
        fs::File::create(subagents_dir.join("agent-xyz.jsonl")).unwrap();

        let paths = scan_sessions_in(tmp.path());
        assert_eq!(paths.len(), 2);
        assert!(paths.iter().all(|p| p.extension().unwrap() == "jsonl"));
        // Verify none of the returned paths are under subagents/
        assert!(!paths
            .iter()
            .any(|p| p.to_str().unwrap().contains("subagents")));
    }

    #[test]
    fn scan_sessions_skips_subagents_directory() {
        let tmp = TempDir::new().unwrap();
        // Simulate: project/session-abc/main.jsonl (top-level — include)
        //           project/session-abc/subagents/agent-001.jsonl (sub-agent — exclude)
        //           project/session-abc/subagents/agent-002.jsonl (sub-agent — exclude)
        //           project/session-abc/other-dir/extra.jsonl (other nested — include)
        let session = tmp.path().join("project").join("session-abc");
        let subagents = session.join("subagents");
        let other = session.join("other-dir");
        fs::create_dir_all(&subagents).unwrap();
        fs::create_dir_all(&other).unwrap();

        fs::File::create(session.join("main.jsonl")).unwrap();
        fs::File::create(subagents.join("agent-001.jsonl")).unwrap();
        fs::File::create(subagents.join("agent-002.jsonl")).unwrap();
        fs::File::create(other.join("extra.jsonl")).unwrap();

        let paths = scan_sessions_in(tmp.path());
        // Only main.jsonl + extra.jsonl — subagents excluded
        assert_eq!(paths.len(), 2);
        let names: Vec<&str> = paths
            .iter()
            .map(|p| p.file_name().unwrap().to_str().unwrap())
            .collect();
        assert!(names.contains(&"main.jsonl"));
        assert!(names.contains(&"extra.jsonl"));
        assert!(!names.contains(&"agent-001.jsonl"));
        assert!(!names.contains(&"agent-002.jsonl"));
    }

    #[test]
    fn scan_sessions_handles_empty_subagents_directory() {
        let tmp = TempDir::new().unwrap();
        let session = tmp.path().join("project").join("session-def");
        let subagents = session.join("subagents");
        fs::create_dir_all(&subagents).unwrap();

        fs::File::create(session.join("data.jsonl")).unwrap();
        // subagents/ exists but is empty

        let paths = scan_sessions_in(tmp.path());
        assert_eq!(paths.len(), 1);
        assert_eq!(
            paths[0].file_name().unwrap().to_str().unwrap(),
            "data.jsonl"
        );
    }

    #[test]
    fn parse_session_file_extracts_assistant_messages() {
        let tmp = TempDir::new().unwrap();
        let path = write_jsonl(
            tmp.path(),
            "test.jsonl",
            &[
                r#"{"type":"assistant","timestamp":1759331102535,"sessionId":"s1","message":{"model":"claude-opus-4-6","usage":{"input_tokens":10,"output_tokens":20,"cache_read_input_tokens":100,"cache_creation_input_tokens":50}}}"#,
                r#"{"type":"human","timestamp":1759331100000,"sessionId":"s1"}"#,
                r#"{"type":"assistant","timestamp":1759331103000,"sessionId":"s1","message":{"model":"claude-sonnet-4-5","usage":{"input_tokens":5,"output_tokens":15}}}"#,
            ],
        );

        let messages = parse_session_file(&path);
        assert_eq!(messages.len(), 2);
        assert_eq!(messages[0].model, "claude-opus-4-6");
        assert_eq!(messages[0].usage.input_tokens, 10);
        assert_eq!(messages[1].model, "claude-sonnet-4-5");
        assert_eq!(messages[1].usage.cache_read_input_tokens, 0);
    }

    #[test]
    fn parse_session_file_skips_invalid_lines() {
        let tmp = TempDir::new().unwrap();
        let path = write_jsonl(
            tmp.path(),
            "bad.jsonl",
            &[
                "not valid json at all",
                r#"{"type":"assistant","timestamp":1000,"sessionId":"s1","message":{"model":"opus","usage":{"input_tokens":1,"output_tokens":2}}}"#,
                "{incomplete json",
                "",
            ],
        );

        let messages = parse_session_file(&path);
        assert_eq!(messages.len(), 1);
        assert_eq!(messages[0].model, "opus");
    }

    #[test]
    fn parse_session_file_nonexistent_returns_empty() {
        let messages = parse_session_file(Path::new("/no/such/file.jsonl"));
        assert!(messages.is_empty());
    }

    #[test]
    fn parse_session_file_extracts_uuid() {
        let tmp = TempDir::new().unwrap();
        let path = write_jsonl(
            tmp.path(),
            "uuid.jsonl",
            &[
                r#"{"type":"assistant","timestamp":1759331102535,"sessionId":"s1","uuid":"abcd-1234","message":{"model":"claude-opus-4-6","usage":{"input_tokens":10,"output_tokens":20}}}"#,
                r#"{"type":"assistant","timestamp":1759331103000,"sessionId":"s1","message":{"model":"claude-sonnet-4-5","usage":{"input_tokens":5,"output_tokens":15}}}"#,
            ],
        );

        let messages = parse_session_file(&path);
        assert_eq!(messages.len(), 2);
        assert_eq!(messages[0].uuid.as_deref(), Some("abcd-1234"));
        assert!(messages[1].uuid.is_none());
    }

    #[test]
    fn aggregate_usage_groups_by_day_and_model() {
        let messages = vec![
            ParsedMessage {
                timestamp: 1739836800000, // 2025-02-18 00:00:00 UTC
                session_id: "s1".to_string(),
                model: "claude-opus-4-6".to_string(),
                usage: TokenUsage {
                    input_tokens: 100,
                    output_tokens: 200,
                    cache_read_input_tokens: 0,
                    cache_creation_input_tokens: 0,
                },
                uuid: None,
            },
            ParsedMessage {
                timestamp: 1739836800000 + 3600_000, // same day, 1 hour later
                session_id: "s1".to_string(),
                model: "claude-opus-4-6".to_string(),
                usage: TokenUsage {
                    input_tokens: 50,
                    output_tokens: 100,
                    cache_read_input_tokens: 0,
                    cache_creation_input_tokens: 0,
                },
                uuid: None,
            },
            ParsedMessage {
                timestamp: 1739836800000, // same day, different model
                session_id: "s2".to_string(),
                model: "claude-sonnet-4-5".to_string(),
                usage: TokenUsage {
                    input_tokens: 30,
                    output_tokens: 60,
                    cache_read_input_tokens: 0,
                    cache_creation_input_tokens: 0,
                },
                uuid: None,
            },
        ];

        let agg = aggregate_usage(&messages);

        // Per-model: opus should have 150 input, 300 output
        let opus = agg.by_model.get("claude-opus-4-6").unwrap();
        assert_eq!(opus.input_tokens, 150);
        assert_eq!(opus.output_tokens, 300);

        // Per-model: sonnet should have 30 input, 60 output
        let sonnet = agg.by_model.get("claude-sonnet-4-5").unwrap();
        assert_eq!(sonnet.input_tokens, 30);
        assert_eq!(sonnet.output_tokens, 60);

        // Per-session
        assert_eq!(agg.session_counts.get("s1"), Some(&2));
        assert_eq!(agg.session_counts.get("s2"), Some(&1));

        // Daily should have 1 date entry
        assert_eq!(agg.daily.len(), 1);
    }

    #[test]
    fn aggregate_usage_deduplicates_by_uuid() {
        let messages = vec![
            ParsedMessage {
                timestamp: 1739836800000,
                session_id: "s1".to_string(),
                model: "claude-opus-4-6".to_string(),
                usage: TokenUsage {
                    input_tokens: 100,
                    output_tokens: 200,
                    cache_read_input_tokens: 0,
                    cache_creation_input_tokens: 0,
                },
                uuid: Some("uuid-1".to_string()),
            },
            // Duplicate of the first message (same UUID)
            ParsedMessage {
                timestamp: 1739836800000,
                session_id: "s1".to_string(),
                model: "claude-opus-4-6".to_string(),
                usage: TokenUsage {
                    input_tokens: 100,
                    output_tokens: 200,
                    cache_read_input_tokens: 0,
                    cache_creation_input_tokens: 0,
                },
                uuid: Some("uuid-1".to_string()),
            },
            // Different UUID — should be counted
            ParsedMessage {
                timestamp: 1739836801000,
                session_id: "s1".to_string(),
                model: "claude-opus-4-6".to_string(),
                usage: TokenUsage {
                    input_tokens: 50,
                    output_tokens: 100,
                    cache_read_input_tokens: 0,
                    cache_creation_input_tokens: 0,
                },
                uuid: Some("uuid-2".to_string()),
            },
        ];

        let agg = aggregate_usage(&messages);
        let opus = agg.by_model.get("claude-opus-4-6").unwrap();
        // Only uuid-1 (once) + uuid-2 = 150 input, 300 output
        assert_eq!(opus.input_tokens, 150);
        assert_eq!(opus.output_tokens, 300);
    }

    #[test]
    fn aggregate_usage_no_uuid_messages_always_included() {
        let messages = vec![
            ParsedMessage {
                timestamp: 1739836800000,
                session_id: "s1".to_string(),
                model: "claude-opus-4-6".to_string(),
                usage: TokenUsage {
                    input_tokens: 100,
                    output_tokens: 200,
                    cache_read_input_tokens: 0,
                    cache_creation_input_tokens: 0,
                },
                uuid: None, // No UUID — always included
            },
            ParsedMessage {
                timestamp: 1739836801000,
                session_id: "s1".to_string(),
                model: "claude-opus-4-6".to_string(),
                usage: TokenUsage {
                    input_tokens: 100,
                    output_tokens: 200,
                    cache_read_input_tokens: 0,
                    cache_creation_input_tokens: 0,
                },
                uuid: None, // No UUID — always included (even if same data)
            },
        ];

        let agg = aggregate_usage(&messages);
        let opus = agg.by_model.get("claude-opus-4-6").unwrap();
        // Both messages counted: 200 input, 400 output
        assert_eq!(opus.input_tokens, 200);
        assert_eq!(opus.output_tokens, 400);
    }

    #[test]
    fn subagents_excluded_from_full_pipeline() {
        // Integration test: scan → parse → aggregate pipeline excludes sub-agent files.
        // Parent session has 100 input tokens.
        // Sub-agent file has 100 input tokens (which would be double-counted).
        let tmp = TempDir::new().unwrap();
        let session_dir = tmp.path().join("project-x").join("session-1");
        let subagents_dir = session_dir.join("subagents");
        fs::create_dir_all(&subagents_dir).unwrap();

        // Parent session file — should be parsed
        write_jsonl(
            &session_dir,
            "session-1.jsonl",
            &[
                r#"{"type":"assistant","timestamp":1739836800000,"sessionId":"s1","uuid":"msg-1","message":{"model":"claude-opus-4-6","usage":{"input_tokens":100,"output_tokens":200}}}"#,
            ],
        );

        // Sub-agent file — should be EXCLUDED by collect_jsonl_files
        write_jsonl(
            &subagents_dir,
            "agent-abc.jsonl",
            &[
                r#"{"type":"assistant","timestamp":1739836801000,"sessionId":"s1-sub","uuid":"msg-2","isSidechain":true,"parentUuid":"msg-1","message":{"model":"claude-opus-4-6","usage":{"input_tokens":100,"output_tokens":200}}}"#,
            ],
        );

        // Full pipeline: scan → parse → aggregate
        let paths = scan_sessions_in(tmp.path());
        assert_eq!(paths.len(), 1, "should only find parent session file");

        let messages = parse_all_sessions(&paths);
        assert_eq!(messages.len(), 1, "should only parse parent message");

        let agg = aggregate_usage(&messages);
        let opus = agg.by_model.get("claude-opus-4-6").unwrap();
        // Without fix: 200 input (parent + sub-agent). With fix: 100 input (parent only).
        assert_eq!(opus.input_tokens, 100);
        assert_eq!(opus.output_tokens, 200);
    }

    #[test]
    fn aggregate_usage_empty_input() {
        let agg = aggregate_usage(&[]);
        assert!(agg.daily.is_empty());
        assert!(agg.by_model.is_empty());
        assert!(agg.session_counts.is_empty());
    }
}
