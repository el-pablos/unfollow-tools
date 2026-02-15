import { chromium } from 'playwright';
import dotenv from 'dotenv';

// Load environment variables
dotenv.config();

/**
 * Diagnostic script to help debug Instagram login issues
 * This script will:
 * 1. Open Instagram in a visible browser
 * 2. Fill in credentials
 * 3. Click login
 * 4. Wait and show you what elements are on the page
 * 5. Keep the browser open for manual inspection
 */

async function diagnoseLogin() {
  console.log('=== Instagram Login Diagnostic Tool ===\n');
  
  const username = process.env.INSTAGRAM_USERNAME;
  const password = process.env.INSTAGRAM_PASSWORD;
  
  if (!username || !password) {
    console.error('ERROR: Please set INSTAGRAM_USERNAME and INSTAGRAM_PASSWORD in your .env file');
    process.exit(1);
  }
  
  console.log(`Username: ${username}`);
  console.log('Password: ********\n');
  
  console.log('Launching browser...');
  const browser = await chromium.launch({
    headless: false,
    channel: 'chrome',
    slowMo: 500, // Slow down actions for visibility
  });
  
  const page = await browser.newPage();
  
  try {
    console.log('Navigating to Instagram...');
    await page.goto('https://www.instagram.com/', {
      waitUntil: 'domcontentloaded',
      timeout: 30000,
    });
    
    await page.waitForTimeout(3000);
    
    console.log('Filling in username...');
    await page.waitForSelector('input[name="username"]', { timeout: 10000 });
    await page.fill('input[name="username"]', username);
    
    await page.waitForTimeout(1000);
    
    console.log('Filling in password...');
    await page.fill('input[name="password"]', password);
    
    await page.waitForTimeout(1000);
    
    console.log('Clicking login button...');
    await page.click('button[type="submit"]');

    console.log('Waiting for page to load after login...');
    await page.waitForTimeout(5000);

    // Check for verification page
    console.log('\n=== CHECKING FOR VERIFICATION PAGE ===\n');

    const url = page.url();
    console.log(`Current URL: ${url}`);

    // Check if on verification page
    const verificationUrlPatterns = [
      '/auth_platform/codeentry/',
      '/challenge/',
      '/accounts/login/two_factor',
      '/accounts/two_factor_authentication/',
    ];

    const isVerificationUrl = verificationUrlPatterns.some(pattern => url.includes(pattern));

    if (isVerificationUrl) {
      console.log('\n⚠️  VERIFICATION PAGE DETECTED! ⚠️');
      console.log('Instagram is asking for a verification code (2FA/WhatsApp/SMS).');
      console.log('The tool will now wait for you to manually enter the code...\n');
    }

    // Check for verification text
    const verificationTexts = [
      'Check your WhatsApp messages',
      'Enter the code',
      'verification code',
      'security code',
    ];

    for (const text of verificationTexts) {
      const count = await page.locator(`text="${text}"`).count();
      if (count > 0) {
        console.log(`✓ Found verification text: "${text}"`);
      }
    }

    // If verification detected, wait longer for manual entry
    if (isVerificationUrl) {
      console.log('\nWaiting 60 seconds for you to enter the verification code...');
      console.log('Please enter the code in the browser window now.\n');

      const startTime = Date.now();
      const maxWait = 60000; // 60 seconds
      let verificationCompleted = false;

      while (Date.now() - startTime < maxWait) {
        await page.waitForTimeout(3000);

        // Check if verification was completed
        const currentUrl = page.url();
        const homeIcon = await page.locator('svg[aria-label="Home"]').count();
        const searchIcon = await page.locator('svg[aria-label="Search"]').count();

        if (homeIcon > 0 || searchIcon > 0 || !currentUrl.includes('codeentry')) {
          console.log('✓ Verification completed! Login successful.');
          verificationCompleted = true;
          break;
        }

        const elapsed = Math.floor((Date.now() - startTime) / 1000);
        console.log(`Still waiting... (${elapsed} seconds elapsed)`);
      }

      if (!verificationCompleted) {
        console.log('\n⚠️  Verification timeout reached. Continuing with analysis...\n');
      }

      await page.waitForTimeout(3000);
    } else {
      console.log('No verification page detected. Continuing...\n');
      await page.waitForTimeout(5000);
    }

    // Now let's inspect what's on the page
    console.log('\n=== PAGE ANALYSIS ===\n');

    const finalUrl = page.url();
    console.log(`Current URL: ${finalUrl}`);

    // Handle navigation errors when getting title
    const title = await Promise.race([
      page.title(),
      page.waitForTimeout(2000).then(() => 'Unable to get title (navigation in progress)')
    ]).catch(() => 'Unable to get title');

    console.log(`Page Title: ${title}`);
    
    // Check for various elements
    console.log('\n=== ELEMENT DETECTION ===\n');
    
    const checks = {
      'Home Icon (svg[aria-label="Home"])': await page.locator('svg[aria-label="Home"]').count(),
      'Search Icon (svg[aria-label="Search"])': await page.locator('svg[aria-label="Search"]').count(),
      'Profile Link': await page.locator(`a[href="/${username}/"]`).count(),
      'New Post Icon': await page.locator('svg[aria-label="New post"]').count(),
      'Messages Icon': await page.locator('svg[aria-label="Messenger"]').count(),
      'Navigation Bar': await page.locator('nav[role="navigation"]').count(),
      'Home Feed Articles': await page.locator('article[role="presentation"]').count(),
      'Username Input (still on login?)': await page.locator('input[name="username"]').count(),
      'Save Info Button': await page.locator('button:has-text("Save Info")').count(),
      'Not Now Button': await page.locator('button:has-text("Not Now")').count(),
      'Turn On Button': await page.locator('button:has-text("Turn On")').count(),
    };
    
    for (const [name, count] of Object.entries(checks)) {
      const status = count > 0 ? '✓ FOUND' : '✗ NOT FOUND';
      console.log(`${status} - ${name}: ${count}`);
    }
    
    // Get all button texts (with error handling)
    console.log('\n=== ALL BUTTONS ON PAGE ===\n');
    const buttons = await page.locator('button').allTextContents().catch(() => []);
    if (buttons.length > 0) {
      buttons.slice(0, 20).forEach((text, i) => {
        if (text.trim()) {
          console.log(`${i + 1}. "${text.trim()}"`);
        }
      });
    } else {
      console.log('No buttons found or unable to retrieve button texts.');
    }

    // Get page text (with error handling)
    console.log('\n=== PAGE TEXT (first 1000 chars) ===\n');
    const bodyText = await page.locator('body').textContent().catch(() => '');
    if (bodyText) {
      const cleanText = bodyText.replace(/\s+/g, ' ').trim();
      console.log(cleanText.substring(0, 1000));
    } else {
      console.log('Unable to retrieve page text (navigation in progress).');
    }
    
    // Take a screenshot
    console.log('\n=== SCREENSHOT ===\n');
    await page.screenshot({ path: 'diagnostic-screenshot.png', fullPage: true });
    console.log('Screenshot saved to: diagnostic-screenshot.png');
    
    console.log('\n=== DIAGNOSIS COMPLETE ===\n');
    console.log('The browser will remain open for 60 seconds for manual inspection.');
    console.log('You can interact with the page to see what happens.');
    console.log('Press Ctrl+C to close immediately.\n');
    
    // Wait for 60 seconds before closing
    await page.waitForTimeout(60000);
    
  } catch (error) {
    console.error('\n=== ERROR OCCURRED ===\n');
    console.error(error);
    
    // Take error screenshot
    try {
      await page.screenshot({ path: 'diagnostic-error-screenshot.png', fullPage: true });
      console.log('\nError screenshot saved to: diagnostic-error-screenshot.png');
    } catch (e) {
      // Ignore
    }
    
    console.log('\nBrowser will remain open for inspection. Press Ctrl+C to close.');
    await page.waitForTimeout(60000);
  } finally {
    await browser.close();
    console.log('\nBrowser closed. Diagnostic complete.');
  }
}

// Run the diagnostic
diagnoseLogin().catch(console.error);

