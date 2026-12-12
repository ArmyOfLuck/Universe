import json
import re
from pathlib import Path

root = Path(__file__).resolve().parent.parent
json_path = root / 'vocab.json'
txt_path = root / 'new.txt'

# Load current vocab
with json_path.open('r', encoding='utf-8') as f:
    vocab = json.load(f)

# Create a set of existing words (lowercase for comparison)
existing_words = {entry['word'].lower() for entry in vocab if isinstance(entry, dict) and 'word' in entry}
print(f'Current vocab has {len(existing_words)} unique words')

# Parse new.txt
new_entries = []
updated_entries = 0
with txt_path.open('r', encoding='utf-8') as f:
    lines = f.readlines()

for line in lines:
    line = line.strip()
    if not line.startswith('- **'):
        continue
    # Match - **Word**: (pos) meaning
    match = re.match(r'- \*\*(.+?)\*\*: (.+)', line)
    if match:
        word = match.group(1).strip()
        vietnamese = match.group(2).strip()
        
        word_lower = word.lower()
        existing_entry = None
        for entry in vocab:
            if isinstance(entry, dict) and entry.get('word', '').lower() == word_lower:
                existing_entry = entry
                break
        
        if existing_entry:
            # Update if no vietnamese
            if not existing_entry.get('vietnamese_translation'):
                existing_entry['vietnamese_translation'] = vietnamese
                existing_entry['vietnamese'] = vietnamese
                updated_entries += 1
        else:
            # Create new entry
            new_entry = {
                'word': word,
                'definition': '',
                'example': '',
                'category': 'General',
                'vietnamese_translation': vietnamese,
                'vietnamese': vietnamese
            }
            vocab.append(new_entry)
            new_entries.append(new_entry)

# Write back
with json_path.open('w', encoding='utf-8') as f:
    json.dump(vocab, f, ensure_ascii=False, indent=2)

print(f'Added {len(new_entries)} new entries to vocab.json.')
print(f'Updated {updated_entries} existing entries with Vietnamese translations.')

# Write back
with json_path.open('w', encoding='utf-8') as f:
    json.dump(vocab, f, ensure_ascii=False, indent=2)

print(f'Added {len(new_entries)} new entries to vocab.json.')