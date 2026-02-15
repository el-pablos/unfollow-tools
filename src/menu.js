import readline from 'readline';

/**
 * Display menu and get user selection
 * @param {Logger} logger - Logger instance
 * @returns {Promise<string>} Selected operation mode
 */
export async function showMenu(logger) {
  logger.info('');
  logger.info('╔═══════════════════════════════════════════════════════════╗');
  logger.info('║                                                           ║');
  logger.info('║       INSTAGRAM AUTOMATION TOOL - OPERATION MENU          ║');
  logger.info('║                                                           ║');
  logger.info('╚═══════════════════════════════════════════════════════════╝');
  logger.info('');
  logger.info('Please select an operation:');
  logger.info('');
  logger.info('  SINGLE OPERATIONS:');
  logger.info('  ─────────────────');
  logger.info('  1️⃣  Unfollow Users');
  logger.info('      └─ Unfollow users from your following list');
  logger.info('');
  logger.info('  2️⃣  Delete All Media');
  logger.info('      └─ Delete all posts/photos from your profile');
  logger.info('');
  logger.info('  3️⃣  Delete All Highlights');
  logger.info('      └─ Delete all story highlights from your profile');
  logger.info('');
  logger.info('  COMBINATION OPERATIONS:');
  logger.info('  ──────────────────────');
  logger.info('  4️⃣  Unfollow + Delete Media');
  logger.info('      └─ Unfollow users AND delete all media');
  logger.info('');
  logger.info('  5️⃣  Unfollow + Delete Highlights');
  logger.info('      └─ Unfollow users AND delete all highlights');
  logger.info('');
  logger.info('  6️⃣  Delete Media + Delete Highlights');
  logger.info('      └─ Delete all media AND all highlights');
  logger.info('');
  logger.info('  7️⃣  All Operations');
  logger.info('      └─ Unfollow + Delete Media + Delete Highlights');
  logger.info('');
  logger.info('  8️⃣  Exit');
  logger.info('      └─ Cancel and exit the program');
  logger.info('');
  logger.info('═══════════════════════════════════════════════════════════');
  logger.info('');

  const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout,
  });

  return new Promise((resolve) => {
    rl.question('Enter your choice (1-8): ', (answer) => {
      rl.close();

      const choice = answer.trim();
      logger.info('');

      switch (choice) {
        case '1':
          logger.info('✓ Selected: Unfollow Users');
          logger.info('');
          resolve('unfollow');
          break;
        case '2':
          logger.info('✓ Selected: Delete All Media');
          logger.info('');
          resolve('delete_media');
          break;
        case '3':
          logger.info('✓ Selected: Delete All Highlights');
          logger.info('');
          resolve('delete_highlights');
          break;
        case '4':
          logger.info('✓ Selected: Unfollow + Delete Media');
          logger.info('');
          resolve('unfollow_and_delete_media');
          break;
        case '5':
          logger.info('✓ Selected: Unfollow + Delete Highlights');
          logger.info('');
          resolve('unfollow_and_delete_highlights');
          break;
        case '6':
          logger.info('✓ Selected: Delete Media + Delete Highlights');
          logger.info('');
          resolve('delete_media_and_highlights');
          break;
        case '7':
          logger.info('✓ Selected: All Operations');
          logger.info('');
          resolve('all_operations');
          break;
        case '8':
          logger.info('✓ Selected: Exit');
          logger.info('');
          resolve('exit');
          break;
        default:
          logger.warn(`⚠️  Invalid choice: "${choice}". Please run the program again and select 1-8.`);
          logger.info('');
          resolve('exit');
          break;
      }
    });
  });
}

/**
 * Show confirmation prompt for destructive operations
 * @param {Logger} logger - Logger instance
 * @param {string} operation - Operation name
 * @returns {Promise<boolean>} True if confirmed, false otherwise
 */
export async function confirmOperation(logger, operation) {
  logger.warn('');
  logger.warn('╔═══════════════════════════════════════════════════════════╗');
  logger.warn('║                                                           ║');
  logger.warn('║                    ⚠️  WARNING ⚠️                         ║');
  logger.warn('║                                                           ║');
  logger.warn('╚═══════════════════════════════════════════════════════════╝');
  logger.warn('');

  // Check for unfollow operation
  const hasUnfollow = ['unfollow', 'unfollow_and_delete_media', 'unfollow_and_delete_highlights', 'all_operations'].includes(operation);

  // Check for delete media operation
  const hasDeleteMedia = ['delete_media', 'unfollow_and_delete_media', 'delete_media_and_highlights', 'all_operations'].includes(operation);

  // Check for delete highlights operation
  const hasDeleteHighlights = ['delete_highlights', 'unfollow_and_delete_highlights', 'delete_media_and_highlights', 'all_operations'].includes(operation);

  if (hasDeleteMedia) {
    logger.warn('⚠️  DELETING MEDIA IS PERMANENT AND CANNOT BE UNDONE!');
    logger.warn('⚠️  All your posts/photos will be permanently deleted.');
    logger.warn('');
  }

  if (hasDeleteHighlights) {
    logger.warn('⚠️  DELETING HIGHLIGHTS IS PERMANENT AND CANNOT BE UNDONE!');
    logger.warn('⚠️  All your story highlights will be permanently deleted.');
    logger.warn('');
  }

  if (hasUnfollow) {
    logger.warn('⚠️  This will unfollow users from your following list.');
    logger.warn('');
  }

  logger.warn('═══════════════════════════════════════════════════════════');
  logger.warn('');

  const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout,
  });

  return new Promise((resolve) => {
    rl.question('Are you sure you want to continue? (yes/no): ', (answer) => {
      rl.close();

      const response = answer.trim().toLowerCase();
      logger.info('');

      if (response === 'yes' || response === 'y') {
        logger.success('✓ Confirmed. Starting operation...');
        logger.info('');
        resolve(true);
      } else {
        logger.info('✗ Operation cancelled by user.');
        logger.info('');
        resolve(false);
      }
    });
  });
}

