<p align="center">
  <img src="https://img.shields.io/badge/Node.js-18+-339933?style=for-the-badge&logo=node.js&logoColor=white" />
  <img src="https://img.shields.io/badge/Playwright-1.40+-2EAD33?style=for-the-badge&logo=playwright&logoColor=white" />
  <img src="https://img.shields.io/badge/License-MIT-blue?style=for-the-badge" />
</p>

# 🤖 Instagram Automation Tool

> Automated Instagram account management tool — mass unfollow, delete media, and remove highlights with ease. Built with [Playwright](https://playwright.dev/) for reliable browser automation.

## ✨ Features

| Feature | Description |
|---------|-------------|
| **Mass Unfollow** | Automatically unfollow users with configurable limits & random delays |
| **Delete All Media** | Bulk delete posts/photos from your profile sequentially |
| **Delete Highlights** | Remove all story highlights automatically |
| **Combo Operations** | Run multiple operations in sequence (unfollow + delete, etc.) |
| **Interactive Menu** | User-friendly CLI menu to pick operations |
| **2FA Support** | Manual verification/2FA code input with configurable timeout |
| **Smart Delays** | Randomized delays to mimic human behavior & avoid detection |
| **Logging** | Timestamped log files for every session |
| **Test Suite** | Jest unit tests for config validation & bot logic |

## 📁 Project Structure

```
unfollow-tools/
├── src/
│   ├── index.js              # Main entry point
│   ├── instagram-bot.js      # Core bot logic (Playwright automation)
│   ├── config.js             # Configuration loader (dotenv)
│   ├── menu.js               # Interactive CLI menu
│   ├── utils.js              # Logger & utility functions
│   └── diagnose-selectors.js # Selector debugging helper
├── __tests__/
│   ├── config.test.js        # Config validation tests
│   └── instagram-bot.test.js # Bot logic tests
├── .env.example              # Environment template (copy this!)
├── .gitignore
├── jest.config.js
├── package.json
└── README.md
```

## 🚀 Quick Start

### Prerequisites

- **Node.js** >= 18.x
- **npm** or **yarn**

### Installation

```bash
# Clone the repo
git clone https://github.com/el-pablos/unfollow-tools.git
cd unfollow-tools

# Install dependencies
npm install

# Install Playwright browsers
npx playwright install chromium
```

### Configuration

```bash
# Copy the example environment file
cp .env.example .env
```

Edit `.env` with your settings:

```env
# Instagram Credentials
INSTAGRAM_USERNAME=your_username_here
INSTAGRAM_PASSWORD=your_password_here

# Operation Mode: menu | unfollow | delete_media | delete_highlights
# | unfollow_and_delete_media | unfollow_and_delete_highlights
# | delete_media_and_highlights | all_operations
OPERATION_MODE=menu

# Unfollow Settings
MAX_UNFOLLOWS=50
MIN_DELAY_MS=2000
MAX_DELAY_MS=5000

# Delete Media Settings
MAX_POSTS_TO_DELETE=100
DELETE_DELAY_MIN_MS=3000
DELETE_DELAY_MAX_MS=6000

# Delete Highlights Settings
MAX_HIGHLIGHTS_TO_DELETE=50
HIGHLIGHT_DELETE_DELAY_MIN_MS=2000
HIGHLIGHT_DELETE_DELAY_MAX_MS=4000

# Browser Settings
HEADLESS=false

# 2FA/Manual Verification Timeout (ms)
MANUAL_VERIFICATION_TIMEOUT=120000
```

### Usage

```bash
# Run with interactive menu (default)
npm start

# Or run directly
node src/index.js
```

### Running Tests

```bash
npm test
```

## ⚙️ Operation Modes

| Mode | Description |
|------|-------------|
| `menu` | Interactive CLI to choose operation at runtime |
| `unfollow` | Mass unfollow only |
| `delete_media` | Delete all posts only |
| `delete_highlights` | Delete highlights only |
| `unfollow_and_delete_media` | Unfollow + delete posts |
| `unfollow_and_delete_highlights` | Unfollow + delete highlights |
| `delete_media_and_highlights` | Delete posts + highlights |
| `all_operations` | Run everything |

## ⚠️ Disclaimer

This tool is for **educational purposes only**. Use at your own risk. Automating Instagram actions may violate [Instagram's Terms of Service](https://help.instagram.com/581066165581870). The author is not responsible for any account restrictions or bans resulting from the use of this tool.

## 📝 License

[MIT](LICENSE)

---

<p align="center">Made with ☕ by <a href="https://github.com/el-pablos">el-pablos</a></p>
