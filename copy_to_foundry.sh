#!/bin/sh
# Copy the system into Foundry's data folder (close Foundry first if the compendiums changed).
# packs/ and src/ are mirrored exactly, so stale LevelDB files and removed compendium entries don't linger.
DEST="$HOME/Library/Application Support/FoundryVTT/Data/systems/pentra-core-foundry-vtt"
mkdir -p "$DEST"
rsync -a --checksum --exclude node_modules --exclude .git --exclude packs --exclude src ./ "$DEST/"
rsync -a --checksum --delete packs/ "$DEST/packs/"
rsync -a --checksum --delete src/ "$DEST/src/"
