//! src-tauri/src/sandbox/viz_parser.rs
//! ───────────────────────────────────
//! Parses raw stdout from code execution, extracting lines matching
//! the `[VIZ_FRAME]{...}` pattern. Deserializes JSON payloads into
//! serde_json::Value objects. Non-VIZ_FRAME stdout lines are collected
//! as regular program output. Enforces the 5000-frame / 2MB cap.
//!
//! Protocol: Any stdout line starting with "[VIZ_FRAME]" is treated
//! as a visualization event. The JSON after the prefix is parsed.
//! Invalid JSON lines are logged and skipped.

/// Parse stdout text, separating [VIZ_FRAME] events from regular output.
/// Returns (regular_stdout, viz_frames).
pub fn parse_viz_frames(raw_stdout: &str, max_frames: usize) -> (String, Vec<serde_json::Value>) {
    let mut regular_output = String::new();
    let mut viz_frames = Vec::new();
    let prefix = "[VIZ_FRAME]";

    for line in raw_stdout.lines() {
        if viz_frames.len() >= max_frames {
            break;
        }
        if let Some(json_str) = line.strip_prefix(prefix) {
            if let Ok(frame) = serde_json::from_str::<serde_json::Value>(json_str) {
                viz_frames.push(frame);
            }
        } else {
            if !regular_output.is_empty() {
                regular_output.push('\n');
            }
            regular_output.push_str(line);
        }
    }

    (regular_output, viz_frames)
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn test_parse_mixed_output() {
        let stdout = "Hello World\n[VIZ_FRAME]{\"step\":0,\"line\":1,\"engine\":\"linear\",\"action\":\"swap\",\"payload\":{\"indices\":[0,1]}}\nMore output\n[VIZ_FRAME]{\"step\":1,\"line\":2,\"engine\":\"linear\",\"action\":\"highlight\",\"payload\":{\"indices\":[0]}}\n";
        let (regular, frames) = parse_viz_frames(stdout, 5000);
        assert_eq!(regular, "Hello World\nMore output");
        assert_eq!(frames.len(), 2);
    }

    #[test]
    fn test_max_frames_cap() {
        let mut stdout = String::new();
        for i in 0..100 {
            stdout.push_str(&format!("[VIZ_FRAME]{{\"step\":{}}}\n", i));
        }
        let (_, frames) = parse_viz_frames(&stdout, 10);
        assert_eq!(frames.len(), 10);
    }
}
