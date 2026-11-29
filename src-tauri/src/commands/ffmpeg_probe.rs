use std::path::Path;
use std::process::Command;

pub fn escape_ffmpeg_filter_path(path: &str) -> String {
    path.replace('\\', "/").replace(':', "\\:").replace('\'', "\\'")
}

pub fn build_ass_burnin_filter(ass_path: &str, fonts_dir: Option<&str>) -> String {
    let escaped_ass = escape_ffmpeg_filter_path(ass_path);
    if let Some(dir) = fonts_dir {
        let trimmed = dir.trim();
        if !trimmed.is_empty() {
            let escaped_dir = escape_ffmpeg_filter_path(trimmed);
            return format!("ass='{}':fontsdir='{}'", escaped_ass, escaped_dir);
        }
    }
    format!("ass='{}'", escaped_ass)
}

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

/// Locate FFmpeg binary on PATH or sidecar
pub fn find_ffmpeg() -> Option<String> {
    // 1. Try "ffmpeg" directly on PATH
    let mut probe_cmd = Command::new("ffmpeg");
    hide_console_window(&mut probe_cmd);
    if let Ok(output) = probe_cmd.arg("-version").output() {
        if output.status.success() {
            return Some("ffmpeg".to_string());
        }
    }

    // 2. Try common Windows paths
    let common_paths = [
        "ffmpeg.exe",
        "bin/ffmpeg.exe",
        "C:\\ffmpeg\\bin\\ffmpeg.exe",
        "C:\\Program Files\\ffmpeg\\bin\\ffmpeg.exe",
    ];

    for p in &common_paths {
        if Path::new(p).exists() {
            return Some(p.to_string());
        }
    }

    None
}

/// Probes if a specific video encoder can successfully encode on this machine
pub fn probe_single_encoder(ffmpeg_bin: &str, encoder: &str, format: &str) -> bool {
    let mut cmd = Command::new(ffmpeg_bin);
    hide_console_window(&mut cmd);
    cmd.args([
        "-hide_banner",
        "-loglevel",
        "error",
        "-f",
        "lavfi",
        "-i",
        "color=c=black:s=320x240:d=0.04",
        "-c:v",
        encoder,
    ]);

    if format == "yuva420p" {
        cmd.args(["-pix_fmt", "yuva420p"]);
    } else if format == "yuva444p10le" {
        cmd.args(["-pix_fmt", "yuva444p10le", "-profile:v", "4444"]);
    }

    cmd.args(["-f", "null", "-"]);

    match cmd.output() {
        Ok(out) => out.status.success(),
        Err(_) => false,
    }
}
