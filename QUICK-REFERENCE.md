# Instagram Automation Tool - Quick Reference Guide

## Quick Start

```bash
# 1. Install dependencies
npm install

# 2. Configure .env file
cp .env.example .env
# Edit .env with your credentials

# 3. Run the tool
npm start

# 4. Run tests
npm test
```

## Menu Options

| # | Operation | Description |
|---|-----------|-------------|
| 1 | Unfollow Users | Unfollow users from following list |
| 2 | Delete All Media | Delete all posts/photos |
| 3 | Delete All Highlights | Delete all story highlights |
| 4 | Unfollow + Delete Media | Both operations |
| 5 | Unfollow + Delete Highlights | Both operations |
| 6 | Delete Media + Highlights | Both operations |
| 7 | All Operations | All three operations |
| 8 | Exit | Cancel and exit |

## Environment Variables Cheat Sheet

```env
# Required
INSTAGRAM_USERNAME=your_username
INSTAGRAM_PASSWORD=your_password

# Operation Mode (default: menu)
OPERATION_MODE=menu

# Unfollow (defaults)
MAX_UNFOLLOWS=50
MIN_DELAY_MS=2000
MAX_DELAY_MS=5000
SCROLL_DELAY_MS=1500

# Delete Media (defaults)
MAX_POSTS_TO_DELETE=100
DELETE_DELAY_MIN_MS=3000
DELETE_DELAY_MAX_MS=6000

# Delete Highlights (defaults)
MAX_HIGHLIGHTS_TO_DELETE=50
HIGHLIGHT_DELETE_DELAY_MIN_MS=2000
HIGHLIGHT_DELETE_DELAY_MAX_MS=4000

# Browser (default: false)
HEADLESS=false

# 2FA Timeout (default: 120000 = 2 minutes)
MANUAL_VERIFICATION_TIMEOUT=120000
```

## Operation Modes

| Mode | What It Does |
|------|--------------|
| `menu` | Show interactive menu |
| `unfollow` | Only unfollow users |
| `delete_media` | Only delete posts |
| `delete_highlights` | Only delete highlights |
| `unfollow_and_delete_media` | Unfollow + Delete posts |
| `unfollow_and_delete_highlights` | Unfollow + Delete highlights |
| `delete_media_and_highlights` | Delete posts + highlights |
| `all_operations` | Do everything |

## Common Commands

```bash
# Run with default settings (menu mode)
npm start

# Run tests
npm test

# Run tests with coverage
npm test -- --coverage

# View log files
ls -la *.log
cat instagram-bot-*.log
```

## Typical Workflow

1. **Start Tool** → `npm start`
2. **Select Operation** → Choose 1-8 from menu
3. **Confirm** → Type `yes` to confirm
4. **Login** → Tool logs in automatically
5. **2FA** → Enter code if prompted
6. **Execute** → Watch progress in terminal
7. **Complete** → Review summary and log file

## Safety Checklist

- [ ] Backup Instagram data first
- [ ] Test on secondary account
- [ ] Start with small limits
- [ ] Review .env configuration
- [ ] Check log files after execution
- [ ] Don't interrupt during execution

## Troubleshooting Quick Fixes

| Problem | Solution |
|---------|----------|
| Login fails | Check username/password in .env |
| 2FA timeout | Increase MANUAL_VERIFICATION_TIMEOUT |
| Too many failures | Increase delay settings |
| Instagram blocks | Wait 24 hours, increase delays |
| Selectors not found | Instagram UI changed, update selectors |
| Tests fail | Run `npm install` again |

## File Locations

```
.env                          # Your credentials (DO NOT COMMIT)
instagram-bot-*.log           # Log files (timestamped)
src/config.js                 # Configuration and selectors
src/instagram-bot.js          # Main bot logic
src/menu.js                   # Menu system
src/utils.js                  # Utilities and logger
```

## Important Selectors (in src/config.js)

```javascript
// If Instagram changes UI, update these:
selectors: {
  // Login
  usernameInput: 'input[name="username"]',
  passwordInput: 'input[name="password"]',
  loginButton: 'button[type="submit"]',
  
  // Unfollow
  followingButton: 'button:has-text("Following")',
  unfollowButton: 'button:has-text("Unfollow")',
  
  // Delete Media
  profilePosts: 'article a[href*="/p/"]',
  postMoreButton: 'button[aria-label="More options"]',
  deleteButton: 'button:has-text("Delete")',
  
  // Delete Highlights
  profileHighlights: 'div[role="button"] canvas',
  highlightMoreButton: 'button[aria-label="More options"]',
  deleteHighlightButton: 'button:has-text("Delete Highlight")',
}
```

## Log File Analysis

```bash
# View latest log
ls -t instagram-bot-*.log | head -1 | xargs cat

# Search for errors
grep ERROR instagram-bot-*.log

# Count operations
grep "Progress:" instagram-bot-*.log | wc -l

# View summary
tail -20 instagram-bot-*.log
```

## Performance Tips

1. **Increase delays** if Instagram blocks you
2. **Decrease limits** for safer operation
3. **Run during off-peak hours** (less detection)
4. **Use non-headless mode** for 2FA
5. **Monitor logs** for issues

## Emergency Stop

- Press `Ctrl+C` in terminal to stop
- Browser will close automatically
- Check log file for last operation
- Safe to restart - operations are not transactional

## Version Info

- **Current Version:** 3.0
- **Node.js Required:** 14+
- **Playwright Version:** Latest
- **Test Coverage:** 35 tests passing

## Support Resources

1. **Log Files** - Check timestamped .log files
2. **Documentation** - See FEATURE-SUMMARY.md
3. **Tests** - Run `npm test` to verify setup
4. **Selectors** - Update in src/config.js if UI changes

## Quick Debugging

```bash
# Check if dependencies installed
npm list playwright

# Verify .env file exists
cat .env

# Test configuration
node -e "import('./src/config.js').then(c => console.log(c.config))"

# Run single test file
npm test -- config.test.js
```

## Best Practices

✅ **DO:**
- Backup data before deletion
- Start with small limits
- Monitor logs
- Use test account first
- Respect rate limits

❌ **DON'T:**
- Set delays too low
- Run multiple instances
- Interrupt during execution
- Share credentials
- Ignore Instagram warnings

