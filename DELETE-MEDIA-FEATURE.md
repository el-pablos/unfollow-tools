# Delete Media Feature Documentation

## Overview

The Instagram Automation Tool now supports **deleting all media/posts** from your Instagram account, in addition to the existing unfollow functionality. You can choose between three operation modes:

1. **Unfollow Users** - Unfollow users from your following list
2. **Delete All Media** - Delete all posts/photos from your profile
3. **Both Operations** - Unfollow users AND delete all media

## Features

### Interactive Menu System
- User-friendly menu displayed at startup
- Clear operation descriptions
- Confirmation prompts for destructive operations
- Option to cancel before execution

### Delete Media Functionality
- **Automatic Post Detection** - Finds all posts on your profile
- **Sequential Deletion** - Deletes posts one by one
- **Random Delays** - Uses configurable delays between deletions (3-6 seconds default)
- **Progress Tracking** - Shows "Deleted X/Y posts" progress indicators
- **Error Handling** - Continues with next post if one fails
- **Comprehensive Logging** - All actions logged with timestamps

### Safety Features
- **Confirmation Required** - Must confirm before starting destructive operations
- **Maximum Limit** - Configurable maximum posts to delete per session
- **Consecutive Failure Detection** - Stops after 5 consecutive failures
- **Visual Warnings** - Clear warning messages for permanent operations

## Configuration

### Environment Variables

Add these to your `.env` file:

```env
# Operation Mode
# Options: menu, unfollow, delete_media, both
OPERATION_MODE=menu

# Delete Media Settings
MAX_POSTS_TO_DELETE=100
DELETE_DELAY_MIN_MS=3000
DELETE_DELAY_MAX_MS=6000
```

### Configuration Options

| Variable | Description | Default |
|----------|-------------|---------|
| `OPERATION_MODE` | Operation mode: `menu`, `unfollow`, `delete_media`, `both` | `menu` |
| `MAX_POSTS_TO_DELETE` | Maximum posts to delete in one session | `100` |
| `DELETE_DELAY_MIN_MS` | Minimum delay between deletions (ms) | `3000` |
| `DELETE_DELAY_MAX_MS` | Maximum delay between deletions (ms) | `6000` |

## Usage

### Interactive Menu Mode (Default)

1. Run the tool:
   ```bash
   npm start
   ```

2. Select an operation from the menu:
   ```
   Please select an operation:
   
     1️⃣  Unfollow Users
         └─ Unfollow users from your following list
   
     2️⃣  Delete All Media
         └─ Delete all posts/photos from your profile
   
     3️⃣  Both Operations
         └─ Unfollow users AND delete all media
   
     4️⃣  Exit
         └─ Cancel and exit the program
   
   Enter your choice (1-4):
   ```

3. Confirm the operation when prompted:
   ```
   ⚠️  WARNING ⚠️
   
   ⚠️  DELETING MEDIA IS PERMANENT AND CANNOT BE UNDONE!
   ⚠️  All your posts/photos will be permanently deleted.
   
   Are you sure you want to continue? (yes/no):
   ```

4. Enter your WhatsApp verification code when Instagram prompts (if 2FA is enabled)

5. Watch the progress as the tool executes

### Direct Mode (No Menu)

Set `OPERATION_MODE` in `.env` to skip the menu:

```env
# Skip menu and go directly to delete media
OPERATION_MODE=delete_media
```

Then run:
```bash
npm start
```

## How It Works

### Delete Media Process

1. **Login** - Logs into Instagram with your credentials
2. **2FA Handling** - Detects and waits for manual verification code entry
3. **Navigate to Profile** - Goes to your Instagram profile
4. **Get Posts** - Finds all post elements on the profile
5. **Delete Loop** - For each post:
   - Clicks on the post to open it
   - Clicks the "More options" button (three dots)
   - Clicks "Delete"
   - Confirms deletion
   - Waits random delay (3-6 seconds)
   - Refreshes profile to get updated post list
6. **Completion** - Shows summary with total posts deleted

### Technical Details

**New Methods in `InstagramBot` class:**
- `navigateToOwnProfile()` - Navigate to user's profile
- `getPostElements()` - Get all post links from profile
- `deletePost(postLink)` - Delete a single post
- `startDeletingMedia()` - Main delete media loop

**New Selectors:**
- `profilePosts` - Post links on profile page
- `postMoreButton` - "More options" button on post
- `deleteButton` - "Delete" button in menu
- `confirmDeleteButton` - Confirmation button

## Example Output

```
═══════════════════════════════════════════════════════════
  🗑️  STEP: STARTING DELETE MEDIA PROCESS
═══════════════════════════════════════════════════════════
Target: Delete up to 100 posts
Delay between deletions: 3000-6000ms

Found 50 posts on profile
Attempting to delete post 1...
Looking for "More options" button...
Looking for "Delete" button...
Confirming deletion...
✓ Progress: 1/100 posts deleted
⏳ Waiting 4 seconds before next deletion...

Found 49 posts on profile
Attempting to delete post 2...
✓ Progress: 2/100 posts deleted
...

═══════════════════════════════════════════════════════════
  ✓ DELETE MEDIA PROCESS COMPLETE
═══════════════════════════════════════════════════════════
Total deleted: 50 posts
```

## Safety Considerations

⚠️ **IMPORTANT WARNINGS:**

1. **Permanent Deletion** - Deleted posts CANNOT be recovered
2. **No Undo** - Once deleted, posts are gone forever
3. **Backup First** - Download your Instagram data before using this feature
4. **Test Carefully** - Start with a small `MAX_POSTS_TO_DELETE` value
5. **Rate Limiting** - Instagram may block you if you delete too many posts too quickly

## Troubleshooting

### Posts Not Deleting

**Problem:** Tool can't find delete button
**Solution:** Instagram may have changed their UI. Check selectors in `src/config.js`

### Too Many Failures

**Problem:** "Too many consecutive failures" error
**Solution:** 
- Check if you're logged in correctly
- Verify selectors are correct
- Increase delays between deletions

### Instagram Blocking

**Problem:** Instagram shows "Action Blocked" message
**Solution:**
- Reduce `MAX_POSTS_TO_DELETE`
- Increase `DELETE_DELAY_MIN_MS` and `DELETE_DELAY_MAX_MS`
- Wait 24 hours before trying again

## Files Modified

- `src/config.js` - Added delete media configuration and selectors
- `src/instagram-bot.js` - Added delete media methods
- `src/index.js` - Integrated menu system
- `src/menu.js` - New menu and confirmation utilities
- `.env.example` - Added new configuration options
- `.env` - Updated with new settings

## Testing

All existing tests pass (35/35):
```bash
npm test
```

The new feature follows the same patterns as the unfollow feature and maintains backward compatibility.

