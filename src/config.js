import dotenv from 'dotenv';

// Load environment variables
dotenv.config();

/**
 * Configuration object for Instagram automation
 */
export const config = {
  // Instagram credentials
  instagram: {
    username: process.env.INSTAGRAM_USERNAME || '',
    password: process.env.INSTAGRAM_PASSWORD || '',
  },

  // Operation mode
  operation: {
    mode: process.env.OPERATION_MODE || 'menu', // menu, unfollow, delete_media, delete_highlights, or combinations
  },

  // Automation settings
  automation: {
    // Unfollow settings
    maxUnfollows: parseInt(process.env.MAX_UNFOLLOWS) || 50,
    minDelayMs: parseInt(process.env.MIN_DELAY_MS) || 2000,
    maxDelayMs: parseInt(process.env.MAX_DELAY_MS) || 5000,
    scrollDelayMs: parseInt(process.env.SCROLL_DELAY_MS) || 1500,

    // Delete media settings
    maxPostsToDelete: parseInt(process.env.MAX_POSTS_TO_DELETE) || 100,
    deleteDelayMinMs: parseInt(process.env.DELETE_DELAY_MIN_MS) || 3000,
    deleteDelayMaxMs: parseInt(process.env.DELETE_DELAY_MAX_MS) || 6000,

    // Delete highlights settings
    maxHighlightsToDelete: parseInt(process.env.MAX_HIGHLIGHTS_TO_DELETE) || 50,
    highlightDeleteDelayMinMs: parseInt(process.env.HIGHLIGHT_DELETE_DELAY_MIN_MS) || 2000,
    highlightDeleteDelayMaxMs: parseInt(process.env.HIGHLIGHT_DELETE_DELAY_MAX_MS) || 4000,

    // Browser settings
    headless: process.env.HEADLESS === 'true',
    manualVerificationTimeout: parseInt(process.env.MANUAL_VERIFICATION_TIMEOUT) || 120000, // 2 minutes default
  },

  // Instagram selectors (may need updates if Instagram changes their UI)
  selectors: {
    usernameInput: 'input[name="username"]',
    passwordInput: 'input[name="password"]',
    loginButton: 'button[type="submit"]',
    followingLink: 'a[href*="/following"]',
    followingButton: 'button:has-text("Following")',
    unfollowButton: 'button:has-text("Unfollow")',
    dialogUnfollowButton: '//div[@role="dialog"]//button[contains(text(), "Unfollow")]',
    followingDialog: 'div[role="dialog"]',
    followingListContainer: 'div[role="dialog"] div[style*="flex-direction: column"]',

    // Delete media selectors
    profilePosts: 'article a[href*="/p/"]',
    postMoreButton: 'button[aria-label="More options"]',
    deleteButton: 'button:has-text("Delete")',
    confirmDeleteButton: 'button:has-text("Delete"):not([aria-label])', // Confirmation button

    // Highlight selectors
    profileHighlights: 'div[role="button"] canvas', // Highlight circles on profile
    highlightContainer: 'ul li[style*="padding"]', // Individual highlight items
    highlightMoreButton: 'button[aria-label="More options"], svg[aria-label="More options"]',
    deleteHighlightButton: 'button:has-text("Delete Highlight")',
    confirmDeleteHighlightButton: 'button:has-text("Delete")',
  },

  // URLs
  urls: {
    login: 'https://www.instagram.com/',
    base: 'https://www.instagram.com',
  },

  // Timeouts
  timeouts: {
    navigation: 30000,
    element: 10000,
    dialog: 5000,
  },
};

/**
 * Validates the configuration
 * @throws {Error} if configuration is invalid
 */
export function validateConfig() {
  const errors = [];

  if (!config.instagram.username) {
    errors.push('INSTAGRAM_USERNAME is required');
  }

  if (!config.instagram.password) {
    errors.push('INSTAGRAM_PASSWORD is required');
  }

  // Validate operation mode
  const validModes = [
    'menu', 'unfollow', 'delete_media', 'delete_highlights',
    'unfollow_and_delete_media', 'unfollow_and_delete_highlights',
    'delete_media_and_highlights', 'all_operations'
  ];
  if (!validModes.includes(config.operation.mode)) {
    errors.push(`OPERATION_MODE must be one of: ${validModes.join(', ')}`);
  }

  // Validate unfollow settings
  if (config.automation.maxUnfollows <= 0) {
    errors.push('MAX_UNFOLLOWS must be greater than 0');
  }

  if (config.automation.minDelayMs < 0) {
    errors.push('MIN_DELAY_MS must be non-negative');
  }

  if (config.automation.maxDelayMs < config.automation.minDelayMs) {
    errors.push('MAX_DELAY_MS must be greater than or equal to MIN_DELAY_MS');
  }

  // Validate delete media settings
  if (config.automation.maxPostsToDelete <= 0) {
    errors.push('MAX_POSTS_TO_DELETE must be greater than 0');
  }

  if (config.automation.deleteDelayMinMs < 0) {
    errors.push('DELETE_DELAY_MIN_MS must be non-negative');
  }

  if (config.automation.deleteDelayMaxMs < config.automation.deleteDelayMinMs) {
    errors.push('DELETE_DELAY_MAX_MS must be greater than or equal to DELETE_DELAY_MIN_MS');
  }

  // Validate delete highlights settings
  if (config.automation.maxHighlightsToDelete <= 0) {
    errors.push('MAX_HIGHLIGHTS_TO_DELETE must be greater than 0');
  }

  if (config.automation.highlightDeleteDelayMinMs < 0) {
    errors.push('HIGHLIGHT_DELETE_DELAY_MIN_MS must be non-negative');
  }

  if (config.automation.highlightDeleteDelayMaxMs < config.automation.highlightDeleteDelayMinMs) {
    errors.push('HIGHLIGHT_DELETE_DELAY_MAX_MS must be greater than or equal to HIGHLIGHT_DELETE_DELAY_MIN_MS');
  }

  if (errors.length > 0) {
    throw new Error(`Configuration validation failed:\n${errors.join('\n')}`);
  }

  return true;
}

