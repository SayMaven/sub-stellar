use std::process::Command;

pub fn parse_ffmpeg_progress_line(
    line: &str,
    state: &mut (u64, u64, f32),
) -> bool {
    let trimmed = line.trim();
    if let Some((key, val)) = trimmed.split_once('=') {
        match key.trim() {
            "frame" => {
                if let Ok(v) = val.trim().parse::<u64>() {
                    state.0 = v;
                }
            }
            "fps" => {
                if let Ok(v) = val.trim().parse::<f32>() {
                    state.2 = v;
                }
            }
            "out_time_us" => {
                if let Ok(v) = val.trim().parse::<u64>() {
                    state.1 = v;
                }
            }
            "out_time_ms" => {
                if let Ok(v) = val.trim().parse::<u64>() {
                    // FFmpeg out_time_ms is historically microseconds in -progress pipe:1
                    state.1 = v;
                }
            }
            "progress" => {
                return true;
            }
            _ => {}
        }
    }
    false
}

pub fn configure_burnin_encoder_args(cmd: &mut Command, encoder: &str) {
    match encoder {
        "h264_nvenc" => {
            cmd.args([
                "-c:v",
                "h264_nvenc",
                "-pix_fmt",
                "yuv420p",
                "-preset",
                "p2",
                "-tune",
                "hq",
                "-rc",
                "vbr",
                "-cq",
                "22",
                "-b:v",
                "0",
            ]);
        }
        "h264_qsv" => {
            cmd.args(["-c:v", "h264_qsv", "-pix_fmt", "yuv420p", "-global_quality", "22"]);
        }
        "h264_amf" => {
            cmd.args(["-c:v", "h264_amf", "-pix_fmt", "yuv420p", "-quality", "speed"]);
        }
        _ => {
            cmd.args(["-c:v", "libx264", "-pix_fmt", "yuv420p", "-preset", "veryfast", "-crf", "22"]);
        }
    }
}
