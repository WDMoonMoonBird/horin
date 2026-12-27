//! Meeting-link detection (SPEC.md §4.5): the first Google Meet, Zoom, Teams, Webex or Slack
//! huddle URL in the event's URL, location or notes, also when Outlook Safe Links wrapped it.

/// Finds the first meeting URL, looking at `url`, then `location`, then `notes`.
pub fn detect(url: &str, location: &str, notes: &str) -> Option<String> {
    [url, location, notes]
        .into_iter()
        .find_map(first_meeting_url)
}

/// The first meeting URL in `text`.
fn first_meeting_url(text: &str) -> Option<String> {
    candidates(text).find(|u| match safe_links_target(u) {
        Some(target) => is_meeting(&target),
        None => is_meeting(u),
    })
}

/// URL-looking tokens in `text`, with trailing punctuation trimmed.
fn candidates(text: &str) -> impl Iterator<Item = String> + '_ {
    text.split(|c: char| c.is_whitespace() || matches!(c, '<' | '>' | '"' | '\'' | '(' | ')'))
        .filter_map(|token| {
            let start = ["https://", "http://", "zoommtg://", "msteams:", "slack://"]
                .iter()
                .filter_map(|scheme| token.find(scheme))
                .min()?;
            let url = token[start..].trim_end_matches(['.', ',', ';', ':', '!', '?', ']', '}']);
            Some(url.to_owned())
        })
}

fn host_and_path(url: &str) -> Option<(String, &str)> {
    let rest = url
        .strip_prefix("https://")
        .or_else(|| url.strip_prefix("http://"))?;
    let (host, path) = rest.split_at(rest.find('/').unwrap_or(rest.len()));
    Some((host.to_ascii_lowercase(), path))
}

/// The original URL inside a Microsoft Defender Safe Links wrapper
/// (`https://<region>.safelinks.protection.outlook.com/?url=<encoded>&data=…`).
fn safe_links_target(url: &str) -> Option<String> {
    let (host, path) = host_and_path(url)?;
    if !host.ends_with(".safelinks.protection.outlook.com") {
        return None;
    }
    let (_, query) = path.split_once('?')?;
    query
        .split('&')
        .find_map(|kv| kv.strip_prefix("url="))
        .map(percent_decode)
}

/// Decodes `%XX` escapes once; malformed ones are kept as they are.
fn percent_decode(s: &str) -> String {
    let hex = |b: u8| (b as char).to_digit(16).and_then(|d| u8::try_from(d).ok());
    let mut rest = s.as_bytes();
    let mut out = Vec::with_capacity(rest.len());
    while let [first, tail @ ..] = rest {
        if let (b'%', [hi, lo, after @ ..]) = (first, tail)
            && let (Some(hi), Some(lo)) = (hex(*hi), hex(*lo))
        {
            out.push(hi << 4 | lo);
            rest = after;
        } else {
            out.push(*first);
            rest = tail;
        }
    }
    String::from_utf8_lossy(&out).into_owned()
}

fn is_meeting(url: &str) -> bool {
    if url.starts_with("zoommtg://") {
        return true;
    }
    let Some((host, path)) = host_and_path(url) else {
        return false;
    };
    let host = host.split(':').next().unwrap_or_default();
    let under = |domain: &str| host == domain || host.ends_with(&format!(".{domain}"));
    (host == "meet.google.com" && path.len() > 1)
        || (under("zoom.us") && (path.starts_with("/j/") || path.starts_with("/my/")))
        || (under("zoomgov.com") && path.starts_with("/j/"))
        || (host == "teams.microsoft.com"
            && (path.starts_with("/l/meetup-join/") || path.starts_with("/meet/")))
        || (host == "teams.live.com" && path.starts_with("/meet/"))
        || (under("webex.com") && path.len() > 1)
        || (under("slack.com") && path.contains("huddle"))
}

/// The Zoom app's URL for a `*.zoom.us/j/<id>?pwd=…` link, opened in the app when installed.
pub fn zoom_app_url(url: &str) -> Option<String> {
    let (host, path) = host_and_path(url)?;
    if !(host == "zoom.us" || host.ends_with(".zoom.us")) {
        return None;
    }
    let rest = path.strip_prefix("/j/")?;
    let (id, query) = rest.split_once('?').unwrap_or((rest, ""));
    if id.is_empty() || !id.bytes().all(|b| b.is_ascii_digit()) {
        return None;
    }
    let pwd = query
        .split('&')
        .find_map(|kv| kv.strip_prefix("pwd="))
        .map(|p| format!("&pwd={p}"))
        .unwrap_or_default();
    Some(format!(
        "zoommtg://{host}/join?action=join&confno={id}{pwd}"
    ))
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn detects_providers() {
        for url in [
            "https://meet.google.com/abc-defg-hij",
            "https://us02web.zoom.us/j/123456789?pwd=xyz",
            "https://zoom.us/j/123",
            "zoommtg://zoom.us/join?confno=123",
            "https://teams.microsoft.com/l/meetup-join/19%3ameeting_abc",
            "https://teams.microsoft.com/meet/1234567890123?p=AbCdEf123",
            "https://teams.live.com/meet/1234567890123?p=AbCdEf123",
            "https://acme.webex.com/meet/jdoe",
            "https://app.slack.com/huddle/T123/C456",
        ] {
            assert_eq!(detect(url, "", "").as_deref(), Some(url), "{url}");
        }
    }

    #[test]
    fn ignores_other_links() {
        assert_eq!(
            detect(
                "https://example.com",
                "Room 3",
                "see https://docs.google.com/x"
            ),
            None
        );
        assert_eq!(detect("", "", "https://meet.google.com/"), None);
        assert_eq!(detect("", "", "https://zoom.us/pricing"), None);
        assert_eq!(detect("", "", "https://evilzoom.us/j/1"), None);
    }

    #[test]
    fn detects_safe_links_and_keeps_them_wrapped() {
        for target in [
            "https%3A%2F%2Fteams.microsoft.com%2Fl%2Fmeetup-join%2F19%253ameeting_abc%2F0",
            "https%3a%2f%2fteams.microsoft.com%2fmeet%2f1234567890123%3fp%3dAbCdEf123",
            "https%3A%2F%2Fus02web.zoom.us%2Fj%2F123%3Fpwd%3Dxyz",
            "https%3A%2F%2Fmeet.google.com%2Fabc-defg-hij",
        ] {
            let url = format!(
                "https://nam02.safelinks.protection.outlook.com/?url={target}&data=05%7C02&reserved=0"
            );
            let notes = format!("Join the meeting now<{url}>\nMeeting ID: 123");
            assert_eq!(detect("", "", &notes), Some(url), "{target}");
        }
    }

    #[test]
    fn ignores_safe_links_to_other_pages() {
        for url in [
            "https://nam02.safelinks.protection.outlook.com/?url=https%3A%2F%2Fexample.com%2F&data=x",
            "https://nam02.safelinks.protection.outlook.com/?data=x",
            "https://nam02.safelinks.protection.outlook.com/",
            "https://safelinks.example.com/?url=https%3A%2F%2Fmeet.google.com%2Fabc-defg-hij",
        ] {
            assert_eq!(detect(url, "", ""), None, "{url}");
        }
    }

    #[test]
    fn percent_decodes_once() {
        assert_eq!(percent_decode("a%2Fb%253a%c3%B3"), "a/b%3aó");
        assert_eq!(percent_decode("100%"), "100%");
        assert_eq!(percent_decode("%zz%4"), "%zz%4");
    }

    #[test]
    fn looks_in_order_url_location_notes() {
        let got = detect(
            "https://example.com",
            "Zoom: https://zoom.us/j/1",
            "https://meet.google.com/aaa-bbbb-ccc",
        );
        assert_eq!(got.as_deref(), Some("https://zoom.us/j/1"));
    }

    #[test]
    fn finds_link_inside_text_and_trims_punctuation() {
        let notes = "Join here: <https://meet.google.com/abc-defg-hij>.\nThanks!";
        assert_eq!(
            detect("", "", notes).as_deref(),
            Some("https://meet.google.com/abc-defg-hij")
        );
        assert_eq!(
            detect("", "", "(https://zoom.us/j/42).").as_deref(),
            Some("https://zoom.us/j/42")
        );
    }

    #[test]
    fn zoom_links_rewrite_to_app() {
        assert_eq!(
            zoom_app_url("https://us02web.zoom.us/j/123456789?pwd=abc").as_deref(),
            Some("zoommtg://us02web.zoom.us/join?action=join&confno=123456789&pwd=abc")
        );
        assert_eq!(
            zoom_app_url("https://zoom.us/j/42").as_deref(),
            Some("zoommtg://zoom.us/join?action=join&confno=42")
        );
        assert_eq!(zoom_app_url("https://meet.google.com/a"), None);
        assert_eq!(zoom_app_url("https://zoom.us/j/abc"), None);
    }
}
