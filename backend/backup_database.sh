#!/bin/sh

# Configuration
DB_FILE="database.db"
BACKUP_DIR="./database_backups"
MAX_COPIES=5

# Ensure backup directory exists
mkdir -p "$BACKUP_DIR"

# Create a timestamped backup
TIMESTAMP=$(date +"%Y-%m-%d_%H-%M-%S")
BACKUP_FILE="$BACKUP_DIR/database_$TIMESTAMP.db"
cp "$DB_FILE" "$BACKUP_FILE"
echo "Backup created: $BACKUP_FILE"

# Check the number of backup files and delete the oldest if necessary
if [ "$MAX_COPIES" -gt 0 ]; then
    BACKUP_COUNT=$(ls -1t "$BACKUP_DIR" | wc -l)
    if [ "$BACKUP_COUNT" -gt "$MAX_COPIES" ]; then
        TO_DELETE=$((BACKUP_COUNT - MAX_COPIES))
        ls -1t "$BACKUP_DIR" | tail -n "$TO_DELETE" | while read -r FILE; do
            rm "$BACKUP_DIR/$FILE"
            echo "Deleted old backup: $BACKUP_DIR/$FILE"
        done
    fi
fi
