# Old Reddit Enhanced

Prefer the classic Reddit interface? This extension redirects supported Reddit
URLs to old.reddit.com while keeping new-Reddit-only areas on new Reddit.

## Features

- **Automatic Redirect**: Supported Reddit links open in old.reddit.com
- **Simple Popup Controls**: Toggle redirects, pause for a custom number of
  minutes, switch tabs, and open options
- **Keyboard Shortcut**: Press Alt+Shift+R to toggle redirects
- **Context Menu**: Right-click Reddit links to open old Reddit, keep a
  subreddit on new Reddit, or mute a subreddit
- **Smart Allowlist**: New-only features (settings, chat, mod tools) stay on new Reddit
- **Gallery Support**: Galleries and videos redirect to comment pages
- **Lightweight Filtering**: Mute subreddits and title keywords
- **Display Mode**: Choose auto, light, or dark mode
- **Privacy Focused**: No data collection, no tracking, no analytics

## What Gets Redirected

- www.reddit.com
- np.reddit.com (no participation)
- amp.reddit.com
- i.reddit.com (mobile)
- nr.reddit.com / ns.reddit.com (new subdomains)

## What Stays on New Reddit

Some features only work on new Reddit:

- /settings (account settings)
- /chat (Reddit chat)
- /mod (moderator tools)
- /notifications
- /media, /poll, /avatar, /vault
- Share links (/r/subreddit/s/...)

## Open Source

This extension is completely open source. View the code, report issues, or contribute at:
https://github.com/jerdaw/old-reddit-enhanced

## Privacy

This extension collects no personal data, does not use analytics, and does not
send data to any extension-operated server. Core redirects and settings run
locally in your browser. If the optional NSFW subreddit redirect feature is
enabled, the extension may request Reddit's public subreddit metadata directly
from Reddit to check whether a subreddit is marked over 18. See the full privacy
policy on GitHub.

## Permissions Explained

- **declarativeNetRequest**: Required to redirect URLs
- **contextMenus**: For right-click menu options
- **storage**: Saves local settings and counters
- **tabs**: Supports popup actions that switch open Reddit tabs
- **webNavigation**: Updates local redirect counters after old Reddit loads
- **alarms**: Restores redirects after a temporary pause expires
- **Host permissions**: Only for Reddit domains

## Support

Having issues? Please report them on GitHub:
https://github.com/jerdaw/old-reddit-enhanced/issues
