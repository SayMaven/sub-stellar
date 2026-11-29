use regex::Regex;
use std::process::Command;
use std::sync::LazyLock;

static VIDEO_ID_RE: LazyLock<Regex> = LazyLock::new(|| {
    Regex::new(
        r"^https?://(?:(?:www|m|music)\.)?(?:youtube\.com/(?:watch\?(?:[^#\s]*&)?v=|shorts/|embed/|v/)|youtu\.be/)([a-zA-Z0-9_-]{11})",
    )
    .expect("Valid YouTube video ID regex")
});

static BRACKET_TAG_RE: LazyLock<Regex> = LazyLock::new(|| {
    Regex::new(r"^(.*?)\s*\[([a-zA-Z0-9_-]{11})_([a-zA-Z0-9]+)\]$")
        .expect("Valid bracketed cache filename regex")
});

static LEGACY_TAG_RE: LazyLock<Regex> = LazyLock::new(|| {
    Regex::new(r"^([a-zA-Z0-9_-]{11})_([a-zA-Z0-9]+)$")
        .expect("Valid legacy cache filename regex")
});

pub fn hide_console_window(cmd: &mut Command) {
    #[cfg(target_os = "windows")]
    {
        use std::os::windows::process::CommandExt;
        const CREATE_NO_WINDOW: u32 = 0x08000000;
        cmd.creation_flags(CREATE_NO_WINDOW);
    }
    #[cfg(not(target_os = "windows"))]
    {
        let _ = cmd;
    }
}

pub fn configure_ytdlp_command(cmd: &mut Command) {
    hide_console_window(cmd);
    cmd.env("PYTHONIOENCODING", "utf-8");
}

pub fn extract_video_id(url: &str) -> Result<String, String> {
    let trimmed = url.trim();
    if let Some(captures) = VIDEO_ID_RE.captures(trimmed) {
        if let Some(id_match) = captures.get(1) {
            return Ok(id_match.as_str().to_string());
        }
    }

    Err("Invalid YouTube URL. Must be in youtube.com/watch?v=, youtu.be/, or youtube.com/shorts/ format.".to_string())
}

/// Sanitizes a video title so it is safe to use as a Windows/POSIX file name prefix.
pub fn sanitize_filename_title(raw_title: &str) -> String {
    let cleaned: String = raw_title
        .chars()
        .map(|c| match c {
            '<' | '>' | ':' | '"' | '/' | '\\' | '|' | '?' | '*' => ' ',
            c if c.is_control() => ' ',
            _ => c,
        })
        .collect();

    let collapsed = cleaned
        .split_whitespace()
        .collect::<Vec<_>>()
        .join(" ")
        .trim_matches(|c: char| c == '.' || c == ' ')
        .to_string();

    if collapsed.is_empty() {
        return "YouTube_Video".to_string();
    }

    collapsed.chars().take(72).collect::<String>().trim().to_string()
}

/// Parses a cached media file stem into `(optional_title, video_id, format_id)`.
pub fn parse_cached_filename_stem(stem: &str) -> (Option<String>, String, String) {
    if let Some(caps) = BRACKET_TAG_RE.captures(stem) {
        let title_part = caps.get(1).map(|m| m.as_str().trim().to_string()).filter(|s| !s.is_empty());
        let vid = caps.get(2).map(|m| m.as_str().to_string()).unwrap_or_default();
        let fmt = caps.get(3).map(|m| m.as_str().to_string()).unwrap_or_default();
        return (title_part, vid, fmt);
    }
    if let Some(caps) = LEGACY_TAG_RE.captures(stem) {
        let vid = caps.get(1).map(|m| m.as_str().to_string()).unwrap_or_default();
        let fmt = caps.get(2).map(|m| m.as_str().to_string()).unwrap_or_default();
        return (None, vid, fmt);
    }
    if let Some(idx) = stem.rfind('_') {
        return (None, stem[..idx].to_string(), stem[idx + 1..].to_string());
    }
    (None, stem.to_string(), String::new())
}
