import { chromium } from 'playwright';
import { config } from './config.js';
import { Logger, randomSleep, sleep, retryWithBackoff } from './utils.js';

/**
 * Instagram Unfollow Bot
 */
export class InstagramBot {
  constructor(customConfig = {}) {
    this.config = { ...config, ...customConfig };
    this.logger = new Logger('[Instagram Bot]');
    this.browser = null;
    this.page = null;
    this.unfollowCount = 0;
    this.deleteCount = 0;
    this.highlightDeleteCount = 0;
  }

  /**
   * Initializes the browser and page
   */
  async initialize() {
    this.logger.info('Initializing browser...');
    this.browser = await chromium.launch({
      headless: this.config.automation.headless,
      channel: 'chrome',
    });
    
    this.page = await this.browser.newPage();
    this.page.setDefaultTimeout(this.config.timeouts.element);
    
    this.logger.success('Browser initialized successfully');
  }

  /**
   * Logs into Instagram
   */
  async login() {
    try {
      this.logger.info('');
      this.logger.info('═══════════════════════════════════════════════════════════');
      this.logger.info('  🔐 STEP 1: LOGGING IN TO INSTAGRAM');
      this.logger.info('═══════════════════════════════════════════════════════════');

      this.logger.info(`Navigating to: ${this.config.urls.login}`);
      await this.page.goto(this.config.urls.login, {
        waitUntil: 'domcontentloaded',
        timeout: this.config.timeouts.navigation,
      });

      // Wait for page to be fully loaded
      await this.page.waitForLoadState('networkidle', { timeout: 15000 }).catch(() => {
        this.logger.warn('Network did not become idle, continuing anyway...');
      });

      await randomSleep(2000, 3000);

      this.logger.info('Filling in credentials...');
      this.logger.info(`Username: ${this.config.instagram.username}`);

      // Wait for and fill username
      await this.page.waitForSelector(this.config.selectors.usernameInput, {
        timeout: this.config.timeouts.element,
        state: 'visible',
      });

      await this.page.fill(this.config.selectors.usernameInput, this.config.instagram.username);
      await randomSleep(500, 1000);

      // Fill password
      await this.page.fill(this.config.selectors.passwordInput, this.config.instagram.password);
      this.logger.info('✓ Credentials filled');
      await randomSleep(500, 1000);

      // Click login button
      this.logger.info('Clicking login button...');
      await this.page.click(this.config.selectors.loginButton);
      this.logger.info('✓ Login button clicked');

      // Wait for navigation after login - use a more flexible approach
      this.logger.info('Waiting for page to load after login...');

      // Wait for either navigation or network idle (whichever comes first)
      await Promise.race([
        this.page.waitForNavigation({ timeout: 15000 }).catch(() => {
          this.logger.info('Navigation timeout (this is normal for verification pages)');
        }),
        this.page.waitForLoadState('networkidle', { timeout: 15000 }).catch(() => {
          this.logger.info('Network idle timeout (this is normal for verification pages)');
        }),
        sleep(8000), // Fallback: wait at least 8 seconds
      ]);

      this.logger.info('Initial wait complete, giving page extra time to settle...');
      await randomSleep(3000, 4000);

      this.logger.info('');
      this.logger.info('═══════════════════════════════════════════════════════════');
      this.logger.info('  🔍 STEP 2: VERIFYING LOGIN & HANDLING 2FA');
      this.logger.info('═══════════════════════════════════════════════════════════');

      // Handle post-login screens and verify login
      await this.handlePostLoginScreens();

      this.logger.info('');
      this.logger.success('═══════════════════════════════════════════════════════════');
      this.logger.success('  ✓ LOGIN SUCCESSFUL');
      this.logger.success('═══════════════════════════════════════════════════════════');
      this.logger.info('');
    } catch (error) {
      this.logger.error('Login failed with error:', error);
      await this.logPageState();
      throw error;
    }
  }

  /**
   * Logs detailed page state for debugging
   */
  async logPageState() {
    try {
      const url = this.page.url();
      this.logger.info(`Current URL: ${url}`);

      // Use Promise.race to handle navigation errors
      const title = await Promise.race([
        this.page.title(),
        sleep(2000).then(() => 'Unable to get title (navigation in progress)')
      ]).catch(() => 'Unable to get title');

      this.logger.info(`Page Title: ${title}`);

      // Get all visible text on the page (first 500 chars)
      const bodyText = await this.page.locator('body').textContent().catch(() => '');
      const truncatedText = bodyText.substring(0, 500).replace(/\s+/g, ' ').trim();
      this.logger.info(`Page Text (first 500 chars): ${truncatedText}`);

      // Check for common elements
      const buttonTexts = await this.page.locator('button').allTextContents().catch(() => []);
      this.logger.info(`Buttons found: ${buttonTexts.slice(0, 10).join(', ')}`);

      // Check for links
      const linkCount = await this.page.locator('a').count().catch(() => 0);
      this.logger.info(`Links found: ${linkCount}`);

      // Check for forms
      const formCount = await this.page.locator('form').count().catch(() => 0);
      this.logger.info(`Forms found: ${formCount}`);

    } catch (e) {
      this.logger.warn('Could not log page state: ' + e.message);
    }
  }

  /**
   * Detects if Instagram is showing a verification code page (2FA, WhatsApp, SMS, Email)
   */
  async detectVerificationPage() {
    try {
      const url = this.page.url();
      this.logger.info(`[detectVerificationPage] Checking URL: ${url}`);

      // Check URL patterns for verification pages
      const verificationUrlPatterns = [
        '/auth_platform/codeentry/',
        '/challenge/',
        '/accounts/login/two_factor',
        '/accounts/two_factor_authentication/',
      ];

      for (const pattern of verificationUrlPatterns) {
        if (url.includes(pattern)) {
          this.logger.info(`[detectVerificationPage] ✓ URL pattern matched: ${pattern}`);
          return { detected: true, type: 'url_pattern', url, pattern };
        }
      }

      this.logger.info('[detectVerificationPage] No URL pattern matched, checking page text...');

      // Check for verification-related text (case-insensitive)
      const verificationTexts = [
        'Check your WhatsApp messages',
        'check your whatsapp messages',
        'Enter the code',
        'enter the code',
        'verification code',
        'security code',
        'Enter your security code',
        'Two-factor authentication',
        'two-factor authentication',
        'Confirm your identity',
        'confirm your identity',
        'Enter the 6-digit code',
        'We sent a code',
        'we sent a code',
        'Code',
      ];

      for (const text of verificationTexts) {
        const count = await this.page.locator(`text="${text}"`).count();
        if (count > 0) {
          this.logger.info(`[detectVerificationPage] ✓ Text matched: "${text}" (count: ${count})`);
          return { detected: true, type: 'text_match', text, url };
        }
      }

      this.logger.info('[detectVerificationPage] No text matched, checking for code input fields...');

      // Check for code input fields (typically 6 digits)
      const codeInputSelectors = [
        'input[name*="code"]',
        'input[name*="Code"]',
        'input[placeholder*="code"]',
        'input[placeholder*="Code"]',
        'input[type="tel"]',
        'input[inputmode="numeric"]',
      ];

      for (const selector of codeInputSelectors) {
        const count = await this.page.locator(selector).count();
        if (count > 0) {
          this.logger.info(`[detectVerificationPage] ✓ Code input field found: ${selector} (count: ${count})`);
          return { detected: true, type: 'code_input_field', selector, url };
        }
      }

      this.logger.info('[detectVerificationPage] ✗ No verification indicators found');
      return { detected: false };
    } catch (e) {
      this.logger.error('[detectVerificationPage] Error during detection: ' + e.message);
      this.logger.error(e.stack);
      return { detected: false, error: e.message };
    }
  }

  /**
   * Waits for manual verification code entry
   */
  async waitForManualVerification() {
    const timeout = this.config.automation.manualVerificationTimeout;
    const timeoutSeconds = Math.floor(timeout / 1000);

    this.logger.warn('');
    this.logger.warn('═══════════════════════════════════════════════════════════');
    this.logger.warn('  🔐 VERIFICATION REQUIRED - MANUAL ACTION NEEDED 🔐');
    this.logger.warn('═══════════════════════════════════════════════════════════');
    this.logger.warn('');
    this.logger.info('📱 Instagram is requesting a verification code.');
    this.logger.info('👉 Please enter the code manually in the browser window.');
    this.logger.info(`⏱️  Waiting for you to complete verification... (timeout: ${timeoutSeconds} seconds)`);
    this.logger.warn('');
    this.logger.warn('═══════════════════════════════════════════════════════════');
    this.logger.warn('');

    const startTime = Date.now();
    const checkInterval = 3000; // Check every 3 seconds
    let checkCount = 0;

    while (Date.now() - startTime < timeout) {
      checkCount++;
      const elapsed = Math.floor((Date.now() - startTime) / 1000);
      const remaining = timeoutSeconds - elapsed;

      this.logger.info(`[Check ${checkCount}] Checking for login indicators... (${remaining}s remaining)`);

      // Check if verification was completed (login indicators appear)
      const indicators = {
        homeIcon: await this.page.locator('svg[aria-label="Home"], svg[aria-label="home"]').count(),
        searchIcon: await this.page.locator('svg[aria-label="Search"], svg[aria-label="search"]').count(),
        profileLink: await this.page.locator(`a[href="/${this.config.instagram.username}/"]`).count(),
        newPostIcon: await this.page.locator('svg[aria-label="New post"], svg[aria-label="New Post"]').count(),
        navBar: await this.page.locator('nav[role="navigation"]').count(),
        homeFeed: await this.page.locator('article[role="presentation"]').count(),
      };

      this.logger.info(`[Check ${checkCount}] Indicators: ${JSON.stringify(indicators)}`);

      const isLoggedIn = Object.values(indicators).some(count => count > 0);

      if (isLoggedIn) {
        this.logger.success('');
        this.logger.success('═══════════════════════════════════════════════════════════');
        this.logger.success('  ✓ VERIFICATION COMPLETED SUCCESSFULLY!');
        this.logger.success('═══════════════════════════════════════════════════════════');
        this.logger.success('');
        this.logger.info(`Login indicators found: ${JSON.stringify(indicators)}`);
        return true;
      }

      // Check if still on verification page
      const currentUrl = this.page.url();
      this.logger.info(`[Check ${checkCount}] Current URL: ${currentUrl}`);

      const verification = await this.detectVerificationPage();
      if (!verification.detected) {
        this.logger.info('[Check ${checkCount}] Not on verification page anymore, rechecking login...');
        // Not on verification page anymore, check if we're logged in
        await sleep(2000);
        const recheckIndicators = {
          homeIcon: await this.page.locator('svg[aria-label="Home"]').count(),
          searchIcon: await this.page.locator('svg[aria-label="Search"]').count(),
          navBar: await this.page.locator('nav[role="navigation"]').count(),
        };

        this.logger.info(`[Check ${checkCount}] Recheck indicators: ${JSON.stringify(recheckIndicators)}`);

        if (Object.values(recheckIndicators).some(count => count > 0)) {
          this.logger.success('');
          this.logger.success('═══════════════════════════════════════════════════════════');
          this.logger.success('  ✓ VERIFICATION COMPLETED! LOGIN SUCCESSFUL!');
          this.logger.success('═══════════════════════════════════════════════════════════');
          this.logger.success('');
          return true;
        }
      } else {
        this.logger.info(`[Check ${checkCount}] Still on verification page (${verification.type})`);
      }

      // Show progress
      this.logger.info(`⏳ Still waiting for verification... (${remaining} seconds remaining)`);
      this.logger.info('');

      await sleep(checkInterval);
    }

    // Timeout reached
    this.logger.error('');
    this.logger.error('═══════════════════════════════════════════════════════════');
    this.logger.error('  ✗ VERIFICATION TIMEOUT REACHED');
    this.logger.error('═══════════════════════════════════════════════════════════');
    this.logger.error('');
    this.logger.error('Manual verification was not completed in time.');
    this.logger.error(`Waited ${timeoutSeconds} seconds but no login indicators were detected.`);
    this.logger.error('');
    return false;
  }

  /**
   * Handles various post-login screens that Instagram may show
   */
  async handlePostLoginScreens() {
    this.logger.info('Verifying login and handling post-login screens...');

    // Give page time to load and potentially redirect
    await sleep(3000);

    // Try multiple times to verify login (Instagram may show intermediate screens)
    const maxAttempts = 5;
    let attempt = 0;

    while (attempt < maxAttempts) {
      attempt++;
      this.logger.info(`Login verification attempt ${attempt}/${maxAttempts}...`);

      // IMPORTANT: Check for verification page on EACH attempt (not just once at the start)
      // Instagram may redirect to verification page after a delay
      this.logger.info('Checking for verification page...');
      const currentUrl = this.page.url();
      this.logger.info(`Current URL: ${currentUrl}`);

      const verification = await this.detectVerificationPage();
      this.logger.info(`Verification detection result: ${JSON.stringify(verification)}`);

      if (verification.detected) {
        this.logger.warn('');
        this.logger.warn('═══════════════════════════════════════════════════════════');
        this.logger.warn('  🔐 VERIFICATION PAGE DETECTED!');
        this.logger.warn(`  Detection Type: ${verification.type}`);
        this.logger.warn('═══════════════════════════════════════════════════════════');
        this.logger.warn('');

        if (verification.url) {
          this.logger.info(`Verification URL: ${verification.url}`);
        }
        if (verification.text) {
          this.logger.info(`Verification text found: "${verification.text}"`);
        }

        // Log page state for debugging
        await this.logPageState();

        // Wait for manual verification
        this.logger.info('Calling waitForManualVerification()...');
        const verificationSuccess = await this.waitForManualVerification();

        if (!verificationSuccess) {
          this.logger.error('Manual verification failed or timed out');
          throw new Error('Manual verification timeout - verification code was not entered in time');
        }

        // Verification completed, continue with normal login verification
        this.logger.success('');
        this.logger.success('✓ Manual verification completed successfully!');
        this.logger.success('Proceeding with login verification after manual verification...');
        this.logger.success('');
        await sleep(2000);

        // Reset attempt counter to give fresh attempts after verification
        attempt = 0;
        continue;
      }

      // Log current page state for debugging
      if (attempt === 1 || attempt === maxAttempts) {
        await this.logPageState();
      }

      // Check for various post-login indicators with more flexible selectors
      const indicators = {
        homeIcon: await this.page.locator('svg[aria-label="Home"], svg[aria-label="home"]').count(),
        searchIcon: await this.page.locator('svg[aria-label="Search"], svg[aria-label="search"]').count(),
        profileLink: await this.page.locator(`a[href="/${this.config.instagram.username}/"]`).count(),
        // Additional indicators
        newPostIcon: await this.page.locator('svg[aria-label="New post"], svg[aria-label="New Post"]').count(),
        messagesIcon: await this.page.locator('svg[aria-label="Messenger"], svg[aria-label="Direct"]').count(),
        notificationsIcon: await this.page.locator('svg[aria-label="Notifications"]').count(),
        // Check for main navigation
        navBar: await this.page.locator('nav[role="navigation"]').count(),
        // Check if we're on the home feed
        homeFeed: await this.page.locator('article[role="presentation"]').count(),
      };

      this.logger.info(`Login indicators found: ${JSON.stringify(indicators)}`);

      // If we see any of these, we're logged in
      if (indicators.homeIcon > 0 || indicators.searchIcon > 0 || indicators.profileLink > 0 ||
          indicators.newPostIcon > 0 || indicators.messagesIcon > 0 || indicators.notificationsIcon > 0 ||
          indicators.navBar > 0 || indicators.homeFeed > 0) {
        this.logger.success('Login verified successfully');
        return;
      }

      // Check for "Save Your Login Info" screen (multiple variations)
      const saveLoginInfo = await this.page.locator(
        'button:has-text("Save Info"), button:has-text("Save info"), ' +
        'button:has-text("Save"), button:has-text("save")'
      ).count();
      if (saveLoginInfo > 0) {
        this.logger.info('Detected "Save Login Info" screen, clicking "Not Now"...');
        try {
          const notNowButton = await this.page.locator(
            'button:has-text("Not Now"), button:has-text("Not now"), ' +
            'button:has-text("not now"), button:has-text("Not Now")'
          ).first();
          await notNowButton.click({ timeout: 5000 });
          await randomSleep(2000, 3000);
          continue;
        } catch (e) {
          this.logger.warn('Could not click "Not Now" button: ' + e.message);
        }
      }

      // Check for "Turn on Notifications" screen
      const turnOnNotifications = await this.page.locator(
        'button:has-text("Turn On"), button:has-text("Turn on"), ' +
        'button:has-text("Enable"), button:has-text("enable")'
      ).count();
      if (turnOnNotifications > 0) {
        this.logger.info('Detected "Turn on Notifications" screen, clicking "Not Now"...');
        try {
          const notNowButton = await this.page.locator(
            'button:has-text("Not Now"), button:has-text("Not now"), ' +
            'button:has-text("not now"), button:has-text("Later")'
          ).first();
          await notNowButton.click({ timeout: 5000 });
          await randomSleep(2000, 3000);
          continue;
        } catch (e) {
          this.logger.warn('Could not click "Not Now" button: ' + e.message);
        }
      }

      // Check for suspicious login warning (multiple variations)
      const suspiciousLogin = await this.page.locator(
        'text="We Detected An Unusual Login Attempt", ' +
        'text="Suspicious Login Attempt", ' +
        'text="We detected an unusual login", ' +
        'text="unusual login"'
      ).count();
      if (suspiciousLogin > 0) {
        this.logger.warn('Instagram detected suspicious login attempt. Please verify manually.');
        await this.logPageState();
        throw new Error('Suspicious login detected - manual verification required');
      }

      // Check for incorrect password (multiple variations)
      const incorrectPassword = await this.page.locator(
        'text="Sorry, your password was incorrect", ' +
        'text="incorrect password", ' +
        'text="password was incorrect", ' +
        'text="Wrong password"'
      ).count();
      if (incorrectPassword > 0) {
        this.logger.error('Incorrect password detected');
        await this.logPageState();
        throw new Error('Login failed - incorrect password');
      }

      // Check for CAPTCHA or challenge (multiple variations)
      const challenge = await this.page.locator(
        'text="Security Challenge", text="Confirm Your Identity", ' +
        'text="Verify", text="verification", ' +
        'text="Confirm it\'s you", text="confirm it\'s you"'
      ).count();
      if (challenge > 0) {
        this.logger.warn('Instagram is showing a security challenge. Please complete it manually.');
        await this.logPageState();
        throw new Error('Security challenge detected - manual verification required');
      }

      // Check if we're still on the login page
      const stillOnLoginPage = await this.page.locator('input[name="username"]').count();
      if (stillOnLoginPage > 0) {
        this.logger.warn('Still on login page - credentials may be incorrect or login failed');
        await this.logPageState();
        throw new Error('Login failed - still on login page. Check credentials.');
      }

      // Wait a bit before next attempt
      await randomSleep(2000, 3000);
    }

    // If we get here, login verification failed
    this.logger.error('Could not verify login after multiple attempts');
    await this.logPageState();

    // Take a screenshot for debugging
    try {
      await this.page.screenshot({ path: 'login-failed-screenshot.png', fullPage: true });
      this.logger.info('Screenshot saved to login-failed-screenshot.png for debugging');
    } catch (e) {
      // Ignore screenshot errors
    }

    throw new Error('Login verification failed - could not find post-login elements. Check login-failed-screenshot.png for details.');
  }

  /**
   * Navigates to the user's profile
   */
  async navigateToProfile() {
    this.logger.info('');
    this.logger.info('═══════════════════════════════════════════════════════════');
    this.logger.info('  📍 STEP 3: NAVIGATING TO PROFILE');
    this.logger.info('═══════════════════════════════════════════════════════════');

    const profileUrl = `${this.config.urls.base}/${this.config.instagram.username}/`;
    this.logger.info(`Target URL: ${profileUrl}`);

    try {
      // Use a more flexible navigation approach - don't wait for networkidle
      this.logger.info('Loading profile page...');
      await Promise.race([
        this.page.goto(profileUrl, {
          waitUntil: 'domcontentloaded',
          timeout: 30000,
        }),
        sleep(15000), // Fallback: wait at least 15 seconds
      ]);

      this.logger.info('Page loaded, waiting for content to settle...');
      await randomSleep(3000, 5000);

      // Verify we're on the profile page
      const currentUrl = this.page.url();
      if (currentUrl.includes(this.config.instagram.username)) {
        this.logger.success(`✓ Successfully navigated to profile`);
        this.logger.info(`Current URL: ${currentUrl}`);
      } else {
        this.logger.warn(`⚠️  Warning: Expected profile URL but got: ${currentUrl}`);
      }
    } catch (error) {
      this.logger.error('Failed to navigate to profile', error);
      throw error;
    }
  }

  /**
   * Opens the following list dialog
   */
  async openFollowingList() {
    this.logger.info('');
    this.logger.info('═══════════════════════════════════════════════════════════');
    this.logger.info('  📋 STEP 4: OPENING FOLLOWING LIST');
    this.logger.info('═══════════════════════════════════════════════════════════');

    this.logger.info('Clicking on "Following" link...');
    // Click on the following link
    await this.page.click(this.config.selectors.followingLink);

    this.logger.info('Waiting for following list dialog to appear...');
    // Wait for the dialog to appear
    await this.page.waitForSelector(this.config.selectors.followingDialog, {
      timeout: this.config.timeouts.dialog,
    });

    await randomSleep(2000, 3000);
    this.logger.success('✓ Following list opened successfully');
    this.logger.info('');
  }

  /**
   * Scrolls the following list to load more users
   */
  async scrollFollowingList() {
    const dialog = await this.page.locator(this.config.selectors.followingDialog);
    await dialog.evaluate(node => {
      node.scrollTop = node.scrollHeight;
    });
    await sleep(this.config.automation.scrollDelayMs);
  }

  /**
   * Unfollows a single user
   * @param {import('playwright').Locator} followingButton - The following button element
   * @returns {Promise<boolean>} True if unfollow was successful
   */
  async unfollowUser(followingButton) {
    try {
      // Click the "Following" button
      await followingButton.click();
      await randomSleep(500, 1000);

      // Wait for and click the "Unfollow" button in the confirmation dialog
      const unfollowButton = await this.page.locator(this.config.selectors.dialogUnfollowButton);
      await unfollowButton.waitFor({ timeout: this.config.timeouts.dialog });
      await unfollowButton.click();
      
      await randomSleep(
        this.config.automation.minDelayMs,
        this.config.automation.maxDelayMs
      );

      return true;
    } catch (error) {
      this.logger.error('Failed to unfollow user', error);
      return false;
    }
  }

  /**
   * Main unfollow process
   */
  async startUnfollowing() {
    this.logger.info('');
    this.logger.info('═══════════════════════════════════════════════════════════');
    this.logger.info('  🔄 STEP 5: STARTING UNFOLLOW PROCESS');
    this.logger.info('═══════════════════════════════════════════════════════════');
    this.logger.info(`Target: Unfollow up to ${this.config.automation.maxUnfollows} users`);
    this.logger.info(`Delay between actions: ${this.config.automation.minDelayMs}-${this.config.automation.maxDelayMs}ms`);
    this.logger.info('');

    this.unfollowCount = 0;
    let consecutiveFailures = 0;
    const maxConsecutiveFailures = 5;

    while (this.unfollowCount < this.config.automation.maxUnfollows) {
      // Get all "Following" buttons currently visible
      const followingButtons = await this.page.locator(this.config.selectors.followingButton).all();

      if (followingButtons.length === 0) {
        this.logger.warn('⚠️  No more following buttons found');
        break;
      }

      // Try to unfollow the first user in the list
      const success = await this.unfollowUser(followingButtons[0]);

      if (success) {
        this.unfollowCount++;
        consecutiveFailures = 0;
        this.logger.success(`✓ Progress: ${this.unfollowCount}/${this.config.automation.maxUnfollows} users unfollowed`);
      } else {
        consecutiveFailures++;
        this.logger.warn(`⚠️  Failed to unfollow user (${consecutiveFailures}/${maxConsecutiveFailures} consecutive failures)`);
        if (consecutiveFailures >= maxConsecutiveFailures) {
          this.logger.error('❌ Too many consecutive failures, stopping...');
          break;
        }
      }

      // Scroll to load more users periodically
      if (this.unfollowCount % 5 === 0 && this.unfollowCount > 0) {
        this.logger.info('📜 Scrolling to load more users...');
        await this.scrollFollowingList();
      }
    }

    this.logger.info('');
    this.logger.success('═══════════════════════════════════════════════════════════');
    this.logger.success(`  ✓ UNFOLLOW PROCESS COMPLETE`);
    this.logger.success('═══════════════════════════════════════════════════════════');
    this.logger.success(`Total unfollowed: ${this.unfollowCount} users`);
    this.logger.info('');
  }

  /**
   * Navigate to own profile
   */
  async navigateToOwnProfile() {
    this.logger.info('');
    this.logger.info('═══════════════════════════════════════════════════════════');
    this.logger.info('  📍 NAVIGATING TO YOUR PROFILE');
    this.logger.info('═══════════════════════════════════════════════════════════');

    const profileUrl = `${this.config.urls.base}/${this.config.instagram.username}/`;
    this.logger.info(`Target URL: ${profileUrl}`);

    try {
      this.logger.info('Loading profile page...');
      await Promise.race([
        this.page.goto(profileUrl, {
          waitUntil: 'domcontentloaded',
          timeout: 30000,
        }),
        sleep(15000),
      ]);

      this.logger.info('Page loaded, waiting for content to settle...');
      await randomSleep(3000, 5000);

      const currentUrl = this.page.url();
      if (currentUrl.includes(this.config.instagram.username)) {
        this.logger.success(`✓ Successfully navigated to your profile`);
        this.logger.info(`Current URL: ${currentUrl}`);
      } else {
        this.logger.warn(`⚠️  Warning: Expected profile URL but got: ${currentUrl}`);
      }
    } catch (error) {
      this.logger.error('Failed to navigate to profile', error);
      throw error;
    }
  }

  /**
   * Get all post elements from the profile
   */
  async getPostElements() {
    try {
      this.logger.info('Looking for posts on profile...');

      // Try multiple selectors for posts
      const postSelectors = [
        'a[href*="/p/"]',  // Most common - any link with /p/ in href
        'article a[href*="/p/"]',  // Posts within article tags
        'div[role="button"] a[href*="/p/"]',  // Posts as buttons
      ];

      let postLinks = [];

      for (const selector of postSelectors) {
        try {
          this.logger.info(`Trying selector: "${selector}"`);
          await this.page.waitForSelector(selector, { timeout: 5000 });
          postLinks = await this.page.locator(selector).all();

          if (postLinks.length > 0) {
            this.logger.success(`✓ Found ${postLinks.length} posts using selector: "${selector}"`);
            break;
          }
        } catch (e) {
          this.logger.warn(`Selector "${selector}" did not find posts`);
        }
      }

      if (postLinks.length === 0) {
        this.logger.warn('No posts found with any selector');

        // Take screenshot for debugging
        await this.page.screenshot({ path: 'no-posts-found.png' });
        this.logger.info('Screenshot saved: no-posts-found.png');
      }

      return postLinks;
    } catch (error) {
      this.logger.error('Failed to get post elements', error);
      return [];
    }
  }

  /**
   * Delete a single post
   */
  async deletePost(postLink) {
    try {
      // Click on the post to open it
      await postLink.click();
      await randomSleep(2000, 3000);

      // Wait for post to open
      await sleep(2000);

      // Click the "More options" button (three dots)
      this.logger.info('Looking for "More options" button...');
      const moreButton = await this.page.locator(this.config.selectors.postMoreButton).first();
      await moreButton.click();
      await randomSleep(1000, 2000);

      // Click "Delete" button
      this.logger.info('Looking for "Delete" button...');
      const deleteButton = await this.page.locator(this.config.selectors.deleteButton).first();
      await deleteButton.click();
      await randomSleep(1000, 2000);

      // Confirm deletion
      this.logger.info('Confirming deletion...');
      const confirmButton = await this.page.locator(this.config.selectors.confirmDeleteButton).first();
      await confirmButton.click();

      // Wait for deletion to complete
      await randomSleep(2000, 3000);

      return true;
    } catch (error) {
      this.logger.error('Failed to delete post', error);

      // Try to close any open dialogs and return to profile
      try {
        await this.page.keyboard.press('Escape');
        await sleep(1000);
      } catch (e) {
        // Ignore
      }

      return false;
    }
  }

  /**
   * Main delete media process
   */
  async startDeletingMedia() {
    this.logger.info('');
    this.logger.info('═══════════════════════════════════════════════════════════');
    this.logger.info('  🗑️  STEP: STARTING DELETE MEDIA PROCESS');
    this.logger.info('═══════════════════════════════════════════════════════════');
    this.logger.info(`Target: Delete up to ${this.config.automation.maxPostsToDelete} posts`);
    this.logger.info(`Delay between deletions: ${this.config.automation.deleteDelayMinMs}-${this.config.automation.deleteDelayMaxMs}ms`);
    this.logger.info('');

    this.deleteCount = 0;
    let consecutiveFailures = 0;
    const maxConsecutiveFailures = 5;

    while (this.deleteCount < this.config.automation.maxPostsToDelete) {
      // Navigate to profile to get fresh post list
      await this.navigateToOwnProfile();

      // Get all posts
      const posts = await this.getPostElements();

      if (posts.length === 0) {
        this.logger.info('✓ No more posts found - all posts have been deleted!');
        break;
      }

      this.logger.info(`Found ${posts.length} posts on profile`);

      // Delete the first post
      this.logger.info(`Attempting to delete post ${this.deleteCount + 1}...`);
      const success = await this.deletePost(posts[0]);

      if (success) {
        this.deleteCount++;
        consecutiveFailures = 0;
        this.logger.success(`✓ Progress: ${this.deleteCount}/${this.config.automation.maxPostsToDelete} posts deleted`);
      } else {
        consecutiveFailures++;
        this.logger.warn(`⚠️  Failed to delete post (${consecutiveFailures}/${maxConsecutiveFailures} consecutive failures)`);
        if (consecutiveFailures >= maxConsecutiveFailures) {
          this.logger.error('❌ Too many consecutive failures, stopping...');
          break;
        }
      }

      // Random delay between deletions
      if (this.deleteCount < this.config.automation.maxPostsToDelete) {
        const delay = Math.floor(
          Math.random() * (this.config.automation.deleteDelayMaxMs - this.config.automation.deleteDelayMinMs) +
          this.config.automation.deleteDelayMinMs
        );
        this.logger.info(`⏳ Waiting ${Math.floor(delay / 1000)} seconds before next deletion...`);
        await sleep(delay);
      }
    }

    this.logger.info('');
    this.logger.success('═══════════════════════════════════════════════════════════');
    this.logger.success(`  ✓ DELETE MEDIA PROCESS COMPLETE`);
    this.logger.success('═══════════════════════════════════════════════════════════');
    this.logger.success(`Total deleted: ${this.deleteCount} posts`);
    this.logger.info('');
  }

  /**
   * Get all highlight elements from the profile
   */
  async getHighlightElements() {
    try {
      this.logger.info('Looking for highlights on profile...');

      // Try multiple selectors for highlights
      const highlightSelectors = [
        'a[role="link"][href*="/stories/highlights/"]',  // Highlight links
        'div[role="button"] canvas',  // Highlight circles with canvas
        'ul li a[href*="/stories/highlights/"]',  // Highlights in list
      ];

      let highlights = [];

      for (const selector of highlightSelectors) {
        try {
          this.logger.info(`Trying selector: "${selector}"`);
          await this.page.waitForSelector(selector, { timeout: 5000 });
          highlights = await this.page.locator(selector).all();

          if (highlights.length > 0) {
            this.logger.success(`✓ Found ${highlights.length} highlights using selector: "${selector}"`);
            break;
          }
        } catch (e) {
          this.logger.warn(`Selector "${selector}" did not find highlights`);
        }
      }

      if (highlights.length === 0) {
        this.logger.warn('No highlights found with any selector');

        // Take screenshot for debugging
        await this.page.screenshot({ path: 'no-highlights-found.png' });
        this.logger.info('Screenshot saved: no-highlights-found.png');
      }

      return highlights;
    } catch (error) {
      this.logger.error('Failed to get highlight elements', error);
      return [];
    }
  }

  /**
   * Delete a single highlight
   */
  async deleteHighlight(highlightElement) {
    try {
      // Click on the highlight to open it
      await highlightElement.click();
      await randomSleep(2000, 3000);

      // Wait for highlight to open
      await sleep(2000);

      // Click the "More options" button (three dots)
      this.logger.info('Looking for "More options" button...');
      const moreButton = await this.page.locator(this.config.selectors.highlightMoreButton).first();
      await moreButton.click();
      await randomSleep(1000, 2000);

      // Click "Delete Highlight" button
      this.logger.info('Looking for "Delete Highlight" button...');
      const deleteButton = await this.page.locator(this.config.selectors.deleteHighlightButton).first();
      await deleteButton.click();
      await randomSleep(1000, 2000);

      // Confirm deletion
      this.logger.info('Confirming deletion...');
      const confirmButton = await this.page.locator(this.config.selectors.confirmDeleteHighlightButton).first();
      await confirmButton.click();

      // Wait for deletion to complete
      await randomSleep(2000, 3000);

      return true;
    } catch (error) {
      this.logger.error('Failed to delete highlight', error);

      // Try to close any open dialogs and return to profile
      try {
        await this.page.keyboard.press('Escape');
        await sleep(1000);
        await this.page.keyboard.press('Escape');
        await sleep(1000);
      } catch (e) {
        // Ignore
      }

      return false;
    }
  }

  /**
   * Main delete highlights process
   */
  async startDeletingHighlights() {
    this.logger.info('');
    this.logger.info('═══════════════════════════════════════════════════════════');
    this.logger.info('  🗑️  STEP: STARTING DELETE HIGHLIGHTS PROCESS');
    this.logger.info('═══════════════════════════════════════════════════════════');
    this.logger.info(`Target: Delete up to ${this.config.automation.maxHighlightsToDelete} highlights`);
    this.logger.info(`Delay between deletions: ${this.config.automation.highlightDeleteDelayMinMs}-${this.config.automation.highlightDeleteDelayMaxMs}ms`);
    this.logger.info('');

    this.highlightDeleteCount = 0;
    let consecutiveFailures = 0;
    const maxConsecutiveFailures = 5;

    while (this.highlightDeleteCount < this.config.automation.maxHighlightsToDelete) {
      // Navigate to profile to get fresh highlight list
      await this.navigateToOwnProfile();

      // Get all highlights
      const highlights = await this.getHighlightElements();

      if (highlights.length === 0) {
        this.logger.info('✓ No more highlights found - all highlights have been deleted!');
        break;
      }

      this.logger.info(`Found ${highlights.length} highlights on profile`);

      // Delete the first highlight
      this.logger.info(`Attempting to delete highlight ${this.highlightDeleteCount + 1}...`);
      const success = await this.deleteHighlight(highlights[0]);

      if (success) {
        this.highlightDeleteCount++;
        consecutiveFailures = 0;
        this.logger.success(`✓ Progress: ${this.highlightDeleteCount}/${this.config.automation.maxHighlightsToDelete} highlights deleted`);
      } else {
        consecutiveFailures++;
        this.logger.warn(`⚠️  Failed to delete highlight (${consecutiveFailures}/${maxConsecutiveFailures} consecutive failures)`);
        if (consecutiveFailures >= maxConsecutiveFailures) {
          this.logger.error('❌ Too many consecutive failures, stopping...');
          break;
        }
      }

      // Random delay between deletions
      if (this.highlightDeleteCount < this.config.automation.maxHighlightsToDelete) {
        const delay = Math.floor(
          Math.random() * (this.config.automation.highlightDeleteDelayMaxMs - this.config.automation.highlightDeleteDelayMinMs) +
          this.config.automation.highlightDeleteDelayMinMs
        );
        this.logger.info(`⏳ Waiting ${Math.floor(delay / 1000)} seconds before next deletion...`);
        await sleep(delay);
      }
    }

    this.logger.info('');
    this.logger.success('═══════════════════════════════════════════════════════════');
    this.logger.success(`  ✓ DELETE HIGHLIGHTS PROCESS COMPLETE`);
    this.logger.success('═══════════════════════════════════════════════════════════');
    this.logger.success(`Total deleted: ${this.highlightDeleteCount} highlights`);
    this.logger.info('');
  }

  /**
   * Closes the browser
   */
  async close() {
    if (this.browser) {
      await this.browser.close();
      this.logger.info('Browser closed');
    }
  }

  /**
   * Takes a screenshot for debugging
   */
  async takeDebugScreenshot(filename = 'debug-screenshot.png') {
    try {
      if (this.page) {
        await this.page.screenshot({ path: filename, fullPage: true });
        this.logger.info(`Screenshot saved to ${filename}`);
      }
    } catch (e) {
      this.logger.warn('Could not take screenshot');
    }
  }

  /**
   * Main execution method
   * @param {string} operationMode - Operation mode
   */
  async run(operationMode = 'unfollow') {
    const startTime = Date.now();

    try {
      this.logger.info('');
      this.logger.info('╔═══════════════════════════════════════════════════════════╗');
      this.logger.info('║                                                           ║');
      this.logger.info('║       INSTAGRAM AUTOMATION TOOL STARTED                   ║');
      this.logger.info('║                                                           ║');
      this.logger.info('╚═══════════════════════════════════════════════════════════╝');
      this.logger.info('');

      // Display operation mode
      const modeDisplayMap = {
        'unfollow': 'Unfollow Users',
        'delete_media': 'Delete All Media',
        'delete_highlights': 'Delete All Highlights',
        'unfollow_and_delete_media': 'Unfollow Users + Delete All Media',
        'unfollow_and_delete_highlights': 'Unfollow Users + Delete All Highlights',
        'delete_media_and_highlights': 'Delete All Media + Delete All Highlights',
        'all_operations': 'Unfollow Users + Delete All Media + Delete All Highlights',
      };
      const modeDisplay = modeDisplayMap[operationMode] || operationMode;
      this.logger.info(`Operation Mode: ${modeDisplay}`);
      this.logger.info('');

      await this.initialize();
      await this.login();

      // Determine which operations to execute
      const shouldUnfollow = ['unfollow', 'unfollow_and_delete_media', 'unfollow_and_delete_highlights', 'all_operations'].includes(operationMode);
      const shouldDeleteMedia = ['delete_media', 'unfollow_and_delete_media', 'delete_media_and_highlights', 'all_operations'].includes(operationMode);
      const shouldDeleteHighlights = ['delete_highlights', 'unfollow_and_delete_highlights', 'delete_media_and_highlights', 'all_operations'].includes(operationMode);

      // Execute operations in order
      if (shouldUnfollow) {
        await this.navigateToProfile();
        await this.openFollowingList();
        await this.startUnfollowing();
      }

      if (shouldDeleteMedia) {
        await this.startDeletingMedia();
      }

      if (shouldDeleteHighlights) {
        await this.startDeletingHighlights();
      }

      const endTime = Date.now();
      const duration = Math.floor((endTime - startTime) / 1000);
      const minutes = Math.floor(duration / 60);
      const seconds = duration % 60;

      this.logger.info('');
      this.logger.success('╔═══════════════════════════════════════════════════════════╗');
      this.logger.success('║                                                           ║');
      this.logger.success('║       AUTOMATION COMPLETED SUCCESSFULLY! 🎉               ║');
      this.logger.success('║                                                           ║');
      this.logger.success('╚═══════════════════════════════════════════════════════════╝');
      this.logger.success('');

      // Display results based on operation mode
      if (shouldUnfollow) {
        this.logger.success(`✓ Total users unfollowed: ${this.unfollowCount}`);
      }
      if (shouldDeleteMedia) {
        this.logger.success(`✓ Total posts deleted: ${this.deleteCount}`);
      }
      if (shouldDeleteHighlights) {
        this.logger.success(`✓ Total highlights deleted: ${this.highlightDeleteCount}`);
      }

      this.logger.success(`✓ Total time: ${minutes}m ${seconds}s`);
      this.logger.info('');

    } catch (error) {
      this.logger.error('');
      this.logger.error('╔═══════════════════════════════════════════════════════════╗');
      this.logger.error('║                                                           ║');
      this.logger.error('║       ❌ ERROR OCCURRED DURING EXECUTION                  ║');
      this.logger.error('║                                                           ║');
      this.logger.error('╚═══════════════════════════════════════════════════════════╝');
      this.logger.error('');
      this.logger.error('Error details:', error);

      // Take a screenshot for debugging
      await this.takeDebugScreenshot(`error-${Date.now()}.png`);

      throw error;
    } finally {
      await this.close();
    }
  }
}

