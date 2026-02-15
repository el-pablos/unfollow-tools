import { chromium } from 'playwright';
import { config } from './config.js';
import { Logger, sleep } from './utils.js';

/**
 * Diagnostic tool to inspect Instagram profile page structure
 * and find correct selectors for posts and highlights
 */
async function diagnoseSelectors() {
  const logger = new Logger('[Diagnose]');
  let browser = null;
  let page = null;

  try {
    logger.info('');
    logger.info('╔═══════════════════════════════════════════════════════════╗');
    logger.info('║                                                           ║');
    logger.info('║       INSTAGRAM SELECTOR DIAGNOSTIC TOOL                  ║');
    logger.info('║                                                           ║');
    logger.info('╚═══════════════════════════════════════════════════════════╝');
    logger.info('');

    // Launch browser
    logger.info('Launching browser...');
    browser = await chromium.launch({
      headless: false,
      args: ['--disable-blink-features=AutomationControlled'],
    });

    const context = await browser.newContext({
      viewport: { width: 1280, height: 720 },
      userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
    });

    page = await context.newPage();
    logger.success('✓ Browser launched');

    // Login
    logger.info('');
    logger.info('Logging in to Instagram...');
    await page.goto(config.urls.login);
    await sleep(3000);

    await page.fill(config.selectors.usernameInput, config.instagram.username);
    await page.fill(config.selectors.passwordInput, config.instagram.password);
    await page.click(config.selectors.loginButton);
    await sleep(5000);

    logger.success('✓ Login submitted');
    logger.warn('⚠️  If 2FA is required, please enter the code in the browser...');
    logger.info('Waiting 30 seconds for manual verification...');
    await sleep(30000);

    // Navigate to profile
    const profileUrl = `${config.urls.base}/${config.instagram.username}/`;
    logger.info('');
    logger.info(`Navigating to profile: ${profileUrl}`);
    await page.goto(profileUrl);
    await sleep(5000);
    logger.success('✓ Profile loaded');

    // Take screenshot
    await page.screenshot({ path: 'profile-diagnostic.png', fullPage: true });
    logger.info('✓ Screenshot saved: profile-diagnostic.png');

    logger.info('');
    logger.info('═══════════════════════════════════════════════════════════');
    logger.info('  TESTING POST SELECTORS');
    logger.info('═══════════════════════════════════════════════════════════');

    // Test various post selectors
    const postSelectors = [
      'article a[href*="/p/"]',
      'a[href*="/p/"]',
      'article div a[href*="/p/"]',
      'div[role="button"] a[href*="/p/"]',
      'a[role="link"][href*="/p/"]',
      'main article a',
      'article a',
    ];

    for (const selector of postSelectors) {
      try {
        const elements = await page.locator(selector).all();
        logger.info(`Selector: "${selector}" → Found ${elements.length} elements`);
        if (elements.length > 0) {
          logger.success(`  ✓ This selector works!`);
        }
      } catch (error) {
        logger.warn(`  ✗ Selector failed: ${error.message}`);
      }
    }

    logger.info('');
    logger.info('═══════════════════════════════════════════════════════════');
    logger.info('  TESTING HIGHLIGHT SELECTORS');
    logger.info('═══════════════════════════════════════════════════════════');

    // Test various highlight selectors
    const highlightSelectors = [
      'div[role="button"] canvas',
      'ul li[style*="padding"]',
      'canvas',
      'div[role="button"]',
      'ul li',
      'a[role="link"][href*="/stories/highlights/"]',
      'div[style*="border-radius"] canvas',
    ];

    for (const selector of highlightSelectors) {
      try {
        const elements = await page.locator(selector).all();
        logger.info(`Selector: "${selector}" → Found ${elements.length} elements`);
        if (elements.length > 0 && elements.length < 100) {
          logger.success(`  ✓ This selector might work!`);
        }
      } catch (error) {
        logger.warn(`  ✗ Selector failed: ${error.message}`);
      }
    }

    logger.info('');
    logger.info('═══════════════════════════════════════════════════════════');
    logger.info('  PAGE STRUCTURE ANALYSIS');
    logger.info('═══════════════════════════════════════════════════════════');

    // Get page structure
    const pageStructure = await page.evaluate(() => {
      const articles = document.querySelectorAll('article');
      const canvases = document.querySelectorAll('canvas');
      const links = document.querySelectorAll('a[href*="/p/"]');
      const highlightLinks = document.querySelectorAll('a[href*="/stories/highlights/"]');
      
      return {
        articles: articles.length,
        canvases: canvases.length,
        postLinks: links.length,
        highlightLinks: highlightLinks.length,
        firstPostLink: links[0]?.outerHTML || 'None',
        firstHighlightLink: highlightLinks[0]?.outerHTML || 'None',
      };
    });

    logger.info(`Articles found: ${pageStructure.articles}`);
    logger.info(`Canvas elements: ${pageStructure.canvases}`);
    logger.info(`Post links (/p/): ${pageStructure.postLinks}`);
    logger.info(`Highlight links: ${pageStructure.highlightLinks}`);
    logger.info('');
    logger.info('First post link HTML:');
    logger.info(pageStructure.firstPostLink);
    logger.info('');
    logger.info('First highlight link HTML:');
    logger.info(pageStructure.firstHighlightLink);

    logger.info('');
    logger.success('╔═══════════════════════════════════════════════════════════╗');
    logger.success('║                                                           ║');
    logger.success('║       DIAGNOSTIC COMPLETE!                                ║');
    logger.success('║                                                           ║');
    logger.success('╚═══════════════════════════════════════════════════════════╝');
    logger.info('');
    logger.info('Review the output above to find working selectors.');
    logger.info('Check profile-diagnostic.png for visual reference.');
    logger.info('');
    logger.info('Press Ctrl+C to close the browser...');
    
    // Keep browser open for manual inspection
    await sleep(60000);

  } catch (error) {
    logger.error('Error during diagnosis:', error);
  } finally {
    if (browser) {
      await browser.close();
    }
  }
}

// Run the diagnostic
diagnoseSelectors();

