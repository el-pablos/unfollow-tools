import { getRandomDelay, sleep, randomSleep, Logger, retryWithBackoff, safeExecute } from '../src/utils.js';

describe('Utils Module', () => {
  describe('getRandomDelay', () => {
    test('should return a number within the specified range', () => {
      const min = 100;
      const max = 500;
      const delay = getRandomDelay(min, max);
      
      expect(delay).toBeGreaterThanOrEqual(min);
      expect(delay).toBeLessThanOrEqual(max);
      expect(Number.isInteger(delay)).toBe(true);
    });

    test('should return min when min equals max', () => {
      const value = 100;
      const delay = getRandomDelay(value, value);
      expect(delay).toBe(value);
    });

    test('should throw error for negative values', () => {
      expect(() => getRandomDelay(-1, 100)).toThrow('Delay values must be non-negative');
      expect(() => getRandomDelay(100, -1)).toThrow('Delay values must be non-negative');
    });

    test('should throw error when min > max', () => {
      expect(() => getRandomDelay(500, 100)).toThrow('Min delay must be less than or equal to max delay');
    });
  });

  describe('sleep', () => {
    test('should sleep for the specified duration', async () => {
      const start = Date.now();
      const duration = 100;
      await sleep(duration);
      const elapsed = Date.now() - start;
      
      expect(elapsed).toBeGreaterThanOrEqual(duration);
      expect(elapsed).toBeLessThan(duration + 50); // Allow 50ms tolerance
    });

    test('should throw error for negative duration', () => {
      expect(() => sleep(-1)).toThrow('Sleep duration must be non-negative');
    });

    test('should resolve immediately for zero duration', async () => {
      const start = Date.now();
      await sleep(0);
      const elapsed = Date.now() - start;
      
      expect(elapsed).toBeLessThan(50);
    });
  });

  describe('randomSleep', () => {
    test('should sleep for a random duration within range', async () => {
      const min = 50;
      const max = 100;
      const start = Date.now();
      await randomSleep(min, max);
      const elapsed = Date.now() - start;
      
      expect(elapsed).toBeGreaterThanOrEqual(min);
      expect(elapsed).toBeLessThan(max + 50); // Allow 50ms tolerance
    });
  });

  describe('Logger', () => {
    let consoleSpy;
    let originalLog;
    let originalError;
    let originalWarn;

    beforeEach(() => {
      originalLog = console.log;
      originalError = console.error;
      originalWarn = console.warn;

      console.log = () => {};
      console.error = () => {};
      console.warn = () => {};
    });

    afterEach(() => {
      console.log = originalLog;
      console.error = originalError;
      console.warn = originalWarn;
    });

    test('should log info messages', () => {
      const logger = new Logger('[Test]');
      // Just verify it doesn't throw
      expect(() => logger.info('Test message')).not.toThrow();
    });

    test('should log error messages', () => {
      const logger = new Logger('[Test]');
      // Just verify it doesn't throw
      expect(() => logger.error('Error message')).not.toThrow();
    });

    test('should log error with error object', () => {
      const logger = new Logger('[Test]');
      const error = new Error('Test error');
      // Just verify it doesn't throw
      expect(() => logger.error('Error occurred', error)).not.toThrow();
    });

    test('should log warning messages', () => {
      const logger = new Logger('[Test]');
      // Just verify it doesn't throw
      expect(() => logger.warn('Warning message')).not.toThrow();
    });

    test('should log success messages', () => {
      const logger = new Logger('[Test]');
      // Just verify it doesn't throw
      expect(() => logger.success('Success message')).not.toThrow();
    });
  });

  describe('retryWithBackoff', () => {
    test('should succeed on first try', async () => {
      let callCount = 0;
      const fn = async () => {
        callCount++;
        return 'success';
      };
      const result = await retryWithBackoff(fn, 3, 100);

      expect(result).toBe('success');
      expect(callCount).toBe(1);
    });

    test('should retry on failure and eventually succeed', async () => {
      let callCount = 0;
      const fn = async () => {
        callCount++;
        if (callCount < 3) {
          throw new Error(`Fail ${callCount}`);
        }
        return 'success';
      };

      const result = await retryWithBackoff(fn, 3, 10);

      expect(result).toBe('success');
      expect(callCount).toBe(3);
    });

    test('should throw error after max retries', async () => {
      let callCount = 0;
      const error = new Error('Persistent failure');
      const fn = async () => {
        callCount++;
        throw error;
      };

      await expect(retryWithBackoff(fn, 3, 10)).rejects.toThrow('Persistent failure');
      expect(callCount).toBe(3);
    });
  });

  describe('safeExecute', () => {
    test('should return result on success', async () => {
      let callCount = 0;
      const fn = async () => {
        callCount++;
        return 'success';
      };
      const logger = new Logger('[Test]');

      const result = await safeExecute(fn, 'Error message', logger);

      expect(result).toBe('success');
      expect(callCount).toBe(1);
    });

    test('should return null and log error on failure', async () => {
      const error = new Error('Test error');
      const fn = async () => {
        throw error;
      };
      const logger = new Logger('[Test]');

      const result = await safeExecute(fn, 'Error message', logger);

      expect(result).toBeNull();
    });
  });
});

