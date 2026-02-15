# Delete Highlights Feature Documentation

## Overview

The Instagram Automation Tool now supports **deleting all story highlights** from your Instagram profile, in addition to the existing unfollow and delete media features. You can choose from multiple operation modes including single operations and combinations.

## Features

### Enhanced Menu System
The tool now offers **8 operation options**:

**Single Operations:**
1. **Unfollow Users** - Unfollow users from your following list
2. **Delete All Media** - Delete all posts/photos from your profile
3. **Delete All Highlights** - Delete all story highlights from your profile

**Combination Operations:**
4. **Unfollow + Delete Media** - Unfollow users AND delete all media
5. **Unfollow + Delete Highlights** - Unfollow users AND delete all highlights
6. **Delete Media + Delete Highlights** - Delete all media AND all highlights
7. **All Operations** - Unfollow + Delete Media + Delete Highlights
8. **Exit** - Cancel and exit the program

### Delete Highlights Functionality
- **Automatic Highlight Detection** - Finds all story highlights on your profile
- **Sequential Deletion** - Deletes highlights one by one
- **Random Delays** - Uses configurable delays between deletions (2-4 seconds default)
- **Progress Tracking** - Shows "Deleted X/Y highlights" progress indicators
- **Error Handling** - Continues with next highlight if one fails
- **Comprehensive Logging** - All actions logged with timestamps

### Safety Features
- **Confirmation Required** - Must confirm before starting destructive operations
- **Maximum Limit** - Configurable maximum highlights to delete per session
- **Consecutive Failure Detection** - Stops after 5 consecutive failures
- **Visual Warnings** - Clear warning messages for permanent operations

## Configuration

### Environment Variables

Add these to your `.env` file:

```env
# Operation Mode
# Options: menu, unfollow, delete_media, delete_highlights,
#          unfollow_and_delete_media, unfollow_and_delete_highlights,
#          delete_media_and_highlights, all_operations
OPERATION_MODE=menu

# Delete Highlights Settings
MAX_HIGHLIGHTS_TO_DELETE=50
HIGHLIGHT_DELETE_DELAY_MIN_MS=2000
HIGHLIGHT_DELETE_DELAY_MAX_MS=4000
```

### Configuration Options

| Variable | Description | Default |
|----------|-------------|---------|
| `OPERATION_MODE` | Operation mode (see options above) | `menu` |
| `MAX_HIGHLIGHTS_TO_DELETE` | Maximum highlights to delete in one session | `50` |
| `HIGHLIGHT_DELETE_DELAY_MIN_MS` | Minimum delay between deletions (ms) | `2000` |
| `HIGHLIGHT_DELETE_DELAY_MAX_MS` | Maximum delay between deletions (ms) | `4000` |

## Usage

### Interactive Menu Mode (Default)

1. Run the tool:
   ```bash
   npm start
   ```

2. Select an operation from the enhanced menu:
   ```
   Please select an operation:
   
     SINGLE OPERATIONS:
     ─────────────────
     1️⃣  Unfollow Users
         └─ Unfollow users from your following list
   
     2️⃣  Delete All Media
         └─ Delete all posts/photos from your profile
   
     3️⃣  Delete All Highlights
         └─ Delete all story highlights from your profile
   
     COMBINATION OPERATIONS:
     ──────────────────────
     4️⃣  Unfollow + Delete Media
         └─ Unfollow users AND delete all media
   
     5️⃣  Unfollow + Delete Highlights
         └─ Unfollow users AND delete all highlights
   
     6️⃣  Delete Media + Delete Highlights
         └─ Delete all media AND all highlights
   
     7️⃣  All Operations
         └─ Unfollow + Delete Media + Delete Highlights
   
     8️⃣  Exit
         └─ Cancel and exit the program
   
   Enter your choice (1-8):
   ```

3. Confirm the operation when prompted:
   ```
   ⚠️  WARNING ⚠️
   
   ⚠️  DELETING HIGHLIGHTS IS PERMANENT AND CANNOT BE UNDONE!
   ⚠️  All your story highlights will be permanently deleted.
   
   Are you sure you want to continue? (yes/no):
   ```

4. Enter your WhatsApp verification code when Instagram prompts (if 2FA is enabled)

5. Watch the progress as the tool executes

### Direct Mode (No Menu)

Set `OPERATION_MODE` in `.env` to skip the menu:

```env
# Skip menu and go directly to delete highlights
OPERATION_MODE=delete_highlights

# Or run all operations
OPERATION_MODE=all_operations
```

Then run:
```bash
npm start
```

## How It Works

### Delete Highlights Process

1. **Login** - Logs into Instagram with your credentials
2. **2FA Handling** - Detects and waits for manual verification code entry
3. **Navigate to Profile** - Goes to your Instagram profile
4. **Get Highlights** - Finds all highlight elements on the profile
5. **Delete Loop** - For each highlight:
   - Clicks on the highlight to open it
   - Clicks the "More options" button (three dots)
   - Clicks "Delete Highlight"
   - Confirms deletion
   - Waits random delay (2-4 seconds)
   - Refreshes profile to get updated highlight list
6. **Completion** - Shows summary with total highlights deleted

### Technical Details

**New Methods in `InstagramBot` class:**
- `getHighlightElements()` - Get all highlight elements from profile
- `deleteHighlight(highlightElement)` - Delete a single highlight
- `startDeletingHighlights()` - Main delete highlights loop

**New Selectors:**
- `profileHighlights` - Highlight circles on profile page
- `highlightContainer` - Individual highlight items
- `highlightMoreButton` - "More options" button on highlight
- `deleteHighlightButton` - "Delete Highlight" button in menu
- `confirmDeleteHighlightButton` - Confirmation button

## Example Output

```
═══════════════════════════════════════════════════════════
  🗑️  STEP: STARTING DELETE HIGHLIGHTS PROCESS
═══════════════════════════════════════════════════════════
Target: Delete up to 50 highlights
Delay between deletions: 2000-4000ms

Found 10 highlights on profile
Attempting to delete highlight 1...
Looking for "More options" button...
Looking for "Delete Highlight" button...
Confirming deletion...
✓ Progress: 1/50 highlights deleted
⏳ Waiting 3 seconds before next deletion...

Found 9 highlights on profile
Attempting to delete highlight 2...
✓ Progress: 2/50 highlights deleted
...

═══════════════════════════════════════════════════════════
  ✓ DELETE HIGHLIGHTS PROCESS COMPLETE
═══════════════════════════════════════════════════════════
Total deleted: 10 highlights
```

## Safety Considerations

⚠️ **IMPORTANT WARNINGS:**

1. **Permanent Deletion** - Deleted highlights CANNOT be recovered
2. **No Undo** - Once deleted, highlights are gone forever
3. **Backup First** - Download your Instagram data before using this feature
4. **Test Carefully** - Start with a small `MAX_HIGHLIGHTS_TO_DELETE` value
5. **Rate Limiting** - Instagram may block you if you delete too many highlights too quickly

## Troubleshooting

### Highlights Not Deleting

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
- Reduce `MAX_HIGHLIGHTS_TO_DELETE`
- Increase `HIGHLIGHT_DELETE_DELAY_MIN_MS` and `HIGHLIGHT_DELETE_DELAY_MAX_MS`
- Wait 24 hours before trying again

## Files Modified

- `src/config.js` - Added delete highlights configuration and selectors
- `src/instagram-bot.js` - Added delete highlights methods
- `src/menu.js` - Enhanced menu with 8 options and combination support
- `.env.example` - Added new configuration options
- `.env` - Updated with new settings

## Testing

All existing tests pass (35/35):
```bash
npm test
```

The new feature follows the same patterns as the existing features and maintains backward compatibility.

