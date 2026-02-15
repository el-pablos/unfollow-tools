import { InstagramBot } from '../src/instagram-bot.js';

describe('InstagramBot', () => {
  let bot;

  beforeEach(() => {
    // Create bot instance with test config
    bot = new InstagramBot({
      instagram: {
        username: 'testuser',
        password: 'testpass',
      },
      automation: {
        maxUnfollows: 5,
        minDelayMs: 10,
        maxDelayMs: 20,
        scrollDelayMs: 10,
        headless: true,
      },
    });
  });

  describe('constructor', () => {
    test('should create instance with default config', () => {
      expect(bot).toBeDefined();
      expect(bot.config).toBeDefined();
      expect(bot.logger).toBeDefined();
      expect(bot.unfollowCount).toBe(0);
    });

    test('should merge custom config with defaults', () => {
      expect(bot.config.instagram.username).toBe('testuser');
      expect(bot.config.instagram.password).toBe('testpass');
      expect(bot.config.automation.maxUnfollows).toBe(5);
      expect(bot.config.automation.minDelayMs).toBe(10);
      expect(bot.config.automation.maxDelayMs).toBe(20);
    });
  });

  describe('close', () => {
    test('should not throw if browser is not initialized', async () => {
      await expect(bot.close()).resolves.not.toThrow();
    });
  });

  describe('unfollowUser', () => {
    test('should return false on error', async () => {
      const mockFollowingButton = {
        click: async () => {
          throw new Error('Click failed');
        },
      };

      const result = await bot.unfollowUser(mockFollowingButton);

      expect(result).toBe(false);
    });
  });
});

