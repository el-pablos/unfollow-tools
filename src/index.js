import { InstagramBot } from './instagram-bot.js';
import { config, validateConfig } from './config.js';
import { Logger } from './utils.js';
import { showMenu, confirmOperation } from './menu.js';

// Create logger with file output
const logFileName = `instagram-bot-${new Date().toISOString().replace(/[:.]/g, '-')}.log`;
const logger = new Logger('[Main]', logFileName);

/**
 * Main entry point for the Instagram automation tool
 */
async function main() {
  try {
    logger.info('╔═══════════════════════════════════════════════════════════╗');
    logger.info('║                                                           ║');
    logger.info('║       INSTAGRAM AUTOMATION TOOL                           ║');
    logger.info('║       Version 2.0.0                                       ║');
    logger.info('║                                                           ║');
    logger.info('╚═══════════════════════════════════════════════════════════╝');
    logger.info('');
    logger.info(`Log file: ${logFileName}`);
    logger.info('');

    // Validate configuration
    logger.info('Validating configuration...');
    validateConfig();
    logger.success('✓ Configuration validated successfully');
    logger.info('');

    // Determine operation mode
    let operationMode = config.operation.mode;

    // If mode is 'menu', show interactive menu
    if (operationMode === 'menu') {
      operationMode = await showMenu(logger);

      // Exit if user chose to exit
      if (operationMode === 'exit') {
        logger.info('Exiting program...');
        logger.close();
        process.exit(0);
      }
    }

    // Show confirmation for destructive operations
    const confirmed = await confirmOperation(logger, operationMode);
    if (!confirmed) {
      logger.info('Operation cancelled. Exiting...');
      logger.close();
      process.exit(0);
    }

    // Create and run the bot with selected operation mode
    const bot = new InstagramBot();
    await bot.run(operationMode);

    logger.info('');
    logger.success('╔═══════════════════════════════════════════════════════════╗');
    logger.success('║                                                           ║');
    logger.success('║       PROCESS COMPLETED SUCCESSFULLY! 🎉                  ║');
    logger.success('║                                                           ║');
    logger.success('╚═══════════════════════════════════════════════════════════╝');
    logger.info('');
    logger.info(`Full log saved to: ${logFileName}`);
    logger.info('');

    logger.close();
    process.exit(0);
  } catch (error) {
    logger.error('');
    logger.error('╔═══════════════════════════════════════════════════════════╗');
    logger.error('║                                                           ║');
    logger.error('║       ❌ FATAL ERROR OCCURRED                             ║');
    logger.error('║                                                           ║');
    logger.error('╚═══════════════════════════════════════════════════════════╝');
    logger.error('');
    logger.error('Error details:', error);
    logger.error('');
    logger.info(`Full log saved to: ${logFileName}`);
    logger.info('');

    logger.close();
    process.exit(1);
  }
}

// Run the main function
main();

