/**
 * Utility functions for Instagram automation
 */

/**
 * Generates a random delay between min and max milliseconds
 * @param {number} min - Minimum delay in milliseconds
 * @param {number} max - Maximum delay in milliseconds
 * @returns {number} Random delay in milliseconds
 */
export function getRandomDelay(min, max) {
  if (min < 0 || max < 0) {
    throw new Error('Delay values must be non-negative');
  }
  if (min > max) {
    throw new Error('Min delay must be less than or equal to max delay');
  }
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

/**
 * Sleeps for a specified duration
 * @param {number} ms - Duration in milliseconds
 * @returns {Promise<void>}
 */
export function sleep(ms) {
  if (ms < 0) {
    throw new Error('Sleep duration must be non-negative');
  }
  return new Promise(resolve => setTimeout(resolve, ms));
}

/**
 * Sleeps for a random duration between min and max
 * @param {number} min - Minimum delay in milliseconds
 * @param {number} max - Maximum delay in milliseconds
 * @returns {Promise<void>}
 */
export async function randomSleep(min, max) {
  const delay = getRandomDelay(min, max);
  await sleep(delay);
}

/**
 * Logger utility for consistent logging with file output
 */
import fs from 'fs';

export class Logger {
  constructor(prefix = '[Instagram Bot]', logFile = 'instagram-bot.log') {
    this.prefix = prefix;
    this.logFile = logFile;
    this.logStream = null;

    // Initialize log file
    try {
      this.logStream = fs.createWriteStream(logFile, { flags: 'a' });
    } catch (error) {
      console.error('Failed to create log file:', error);
    }
  }

  _writeToFile(message) {
    if (this.logStream) {
      try {
        this.logStream.write(message + '\n');
      } catch (error) {
        // Silently fail if file write fails
      }
    }
  }

  _formatMessage(level, message) {
    return `${this.prefix} [${level}] ${new Date().toISOString()} - ${message}`;
  }

  info(message) {
    const formatted = this._formatMessage('INFO', message);
    console.log(formatted);
    this._writeToFile(formatted);
  }

  error(message, error = null) {
    const formatted = this._formatMessage('ERROR', message);
    console.error(formatted);
    this._writeToFile(formatted);
    if (error) {
      console.error(error);
      this._writeToFile(error.toString());
      if (error.stack) {
        this._writeToFile(error.stack);
      }
    }
  }

  warn(message) {
    const formatted = this._formatMessage('WARN', message);
    console.warn(formatted);
    this._writeToFile(formatted);
  }

  success(message) {
    const formatted = this._formatMessage('SUCCESS', message);
    console.log(formatted);
    this._writeToFile(formatted);
  }

  close() {
    if (this.logStream) {
      this.logStream.end();
    }
  }
}

/**
 * Retry a function with exponential backoff
 * @param {Function} fn - Function to retry
 * @param {number} maxRetries - Maximum number of retries
 * @param {number} baseDelay - Base delay in milliseconds
 * @returns {Promise<any>} Result of the function
 */
export async function retryWithBackoff(fn, maxRetries = 3, baseDelay = 1000) {
  let lastError;
  
  for (let i = 0; i < maxRetries; i++) {
    try {
      return await fn();
    } catch (error) {
      lastError = error;
      if (i < maxRetries - 1) {
        const delay = baseDelay * Math.pow(2, i);
        await sleep(delay);
      }
    }
  }
  
  throw lastError;
}

/**
 * Safely executes a function with error handling
 * @param {Function} fn - Function to execute
 * @param {string} errorMessage - Error message to display
 * @param {Logger} logger - Logger instance
 * @returns {Promise<any>} Result of the function or null on error
 */
export async function safeExecute(fn, errorMessage, logger) {
  try {
    return await fn();
  } catch (error) {
    logger.error(errorMessage, error);
    return null;
  }
}

