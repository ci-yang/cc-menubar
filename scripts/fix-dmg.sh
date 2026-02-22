#!/bin/bash
# Fix Tauri DMG: hide .VolumeIcon.icns which Tauri's bundle_dmg.sh doesn't properly hide
set -e

DMG_PATH="src-tauri/target/release/bundle/dmg"
DMG_FILE=$(ls "$DMG_PATH"/*.dmg 2>/dev/null | head -1)

if [ -z "$DMG_FILE" ]; then
    echo "No DMG found in $DMG_PATH"
    exit 1
fi

echo "Fixing DMG: $DMG_FILE"

# Convert to read-write (remove old temp file first)
RW_DMG="/tmp/cc-menubar-rw.dmg"
rm -f "$RW_DMG"
hdiutil convert "$DMG_FILE" -format UDRW -o "$RW_DMG" -quiet

# Mount (no -quiet: attach suppresses output we need for parsing)
MOUNT_DIR=$(hdiutil attach "$RW_DMG" -nobrowse | grep Apple_HFS | sed 's/.*\t//')
echo "Mounted at: $MOUNT_DIR"

if [ -z "$MOUNT_DIR" ]; then
    echo "ERROR: Failed to detect mount point"
    exit 1
fi

# Hide .VolumeIcon.icns
if [ -f "$MOUNT_DIR/.VolumeIcon.icns" ]; then
    chflags hidden "$MOUNT_DIR/.VolumeIcon.icns"
    echo "Hidden .VolumeIcon.icns"
fi

# Unmount
hdiutil detach "$MOUNT_DIR" -quiet

# Convert back to compressed read-only, replace original
rm -f "$DMG_FILE"
hdiutil convert "$RW_DMG" -format UDZO -o "$DMG_FILE" -quiet
rm -f "$RW_DMG"

echo "Fixed: $DMG_FILE"
