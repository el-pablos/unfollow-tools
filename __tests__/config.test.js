import { config, validateConfig } from '../src/config.js';

describe('Config Module', () => {
  describe('config object', () => {
    test('should have instagram credentials', () => {
      expect(config.instagram).toBeDefined();
      expect(config.instagram).toHaveProperty('username');
      expect(config.instagram).toHaveProperty('password');
    });

    test('should have automation settings', () => {
      expect(config.automation).toBeDefined();
      expect(config.automation).toHaveProperty('maxUnfollows');
      expect(config.automation).toHaveProperty('minDelayMs');
      expect(config.automation).toHaveProperty('maxDelayMs');
      expect(config.automation).toHaveProperty('scrollDelayMs');
      expect(config.automation).toHaveProperty('headless');
    });

    test('should have selectors', () => {
      expect(config.selectors).toBeDefined();
      expect(config.selectors).toHaveProperty('usernameInput');
      expect(config.selectors).toHaveProperty('passwordInput');
      expect(config.selectors).toHaveProperty('loginButton');
      expect(config.selectors).toHaveProperty('followingLink');
      expect(config.selectors).toHaveProperty('followingButton');
      expect(config.selectors).toHaveProperty('unfollowButton');
    });

    test('should have URLs', () => {
      expect(config.urls).toBeDefined();
      expect(config.urls).toHaveProperty('login');
      expect(config.urls).toHaveProperty('base');
      expect(config.urls.login).toBe('https://www.instagram.com/');
      expect(config.urls.base).toBe('https://www.instagram.com');
    });

    test('should have timeouts', () => {
      expect(config.timeouts).toBeDefined();
      expect(config.timeouts).toHaveProperty('navigation');
      expect(config.timeouts).toHaveProperty('element');
      expect(config.timeouts).toHaveProperty('dialog');
    });

    test('automation settings should have valid default values', () => {
      expect(config.automation.maxUnfollows).toBeGreaterThan(0);
      expect(config.automation.minDelayMs).toBeGreaterThanOrEqual(0);
      expect(config.automation.maxDelayMs).toBeGreaterThanOrEqual(config.automation.minDelayMs);
      expect(config.automation.scrollDelayMs).toBeGreaterThanOrEqual(0);
      expect(typeof config.automation.headless).toBe('boolean');
    });
  });

  describe('validateConfig', () => {
    let originalConfig;

    beforeEach(() => {
      // Save original config
      originalConfig = {
        instagram: { ...config.instagram },
        automation: { ...config.automation },
      };
    });

    afterEach(() => {
      // Restore original config
      config.instagram = originalConfig.instagram;
      config.automation = originalConfig.automation;
    });

    test('should throw error when username is missing', () => {
      config.instagram.username = '';
      
      expect(() => validateConfig()).toThrow('INSTAGRAM_USERNAME is required');
    });

    test('should throw error when password is missing', () => {
      config.instagram.username = 'testuser';
      config.instagram.password = '';
      
      expect(() => validateConfig()).toThrow('INSTAGRAM_PASSWORD is required');
    });

    test('should throw error when maxUnfollows is zero or negative', () => {
      config.instagram.username = 'testuser';
      config.instagram.password = 'testpass';
      config.automation.maxUnfollows = 0;
      
      expect(() => validateConfig()).toThrow('MAX_UNFOLLOWS must be greater than 0');
    });

    test('should throw error when minDelayMs is negative', () => {
      config.instagram.username = 'testuser';
      config.instagram.password = 'testpass';
      config.automation.maxUnfollows = 10;
      config.automation.minDelayMs = -1;
      
      expect(() => validateConfig()).toThrow('MIN_DELAY_MS must be non-negative');
    });

    test('should throw error when maxDelayMs < minDelayMs', () => {
      config.instagram.username = 'testuser';
      config.instagram.password = 'testpass';
      config.automation.maxUnfollows = 10;
      config.automation.minDelayMs = 5000;
      config.automation.maxDelayMs = 2000;
      
      expect(() => validateConfig()).toThrow('MAX_DELAY_MS must be greater than or equal to MIN_DELAY_MS');
    });

    test('should return true for valid configuration', () => {
      config.instagram.username = 'testuser';
      config.instagram.password = 'testpass';
      config.automation.maxUnfollows = 10;
      config.automation.minDelayMs = 2000;
      config.automation.maxDelayMs = 5000;
      
      expect(validateConfig()).toBe(true);
    });

    test('should throw error with multiple validation failures', () => {
      config.instagram.username = '';
      config.instagram.password = '';
      config.automation.maxUnfollows = 0;
      
      expect(() => validateConfig()).toThrow('Configuration validation failed');
      expect(() => validateConfig()).toThrow('INSTAGRAM_USERNAME is required');
      expect(() => validateConfig()).toThrow('INSTAGRAM_PASSWORD is required');
      expect(() => validateConfig()).toThrow('MAX_UNFOLLOWS must be greater than 0');
    });
  });
});

