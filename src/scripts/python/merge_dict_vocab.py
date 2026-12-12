import json
from pathlib import Path

root = Path.cwd()
if root.name == 'scripts':
    root = root.parent

vocab_path = root / 'vocab.json'
dict_path = root / 'english Dictionary.txt'

# Load current vocab
with vocab_path.open('r', encoding='utf-8') as f:
    current_vocab = json.load(f)

# Create a set of existing words (lowercase for comparison)
existing_words = {entry['word'].lower() for entry in current_vocab if isinstance(entry, dict) and 'word' in entry}
print(f'Current vocab has {len(existing_words)} unique words')

# Parse the dictionary file
new_entries = []
with dict_path.open('r', encoding='utf-8') as f:
    lines = f.readlines()
    
for i, line in enumerate(lines):
    if '\t' not in line:
        continue
    parts = line.rstrip('\n').split('\t')
    if len(parts) < 3:
        continue
    
    word = parts[0].strip()
    pos = parts[1].strip() if len(parts) > 1 else ''
    definition = parts[2].strip() if len(parts) > 2 else ''
    
    if not word or not definition:
        continue
    
    # Check if this word already exists (case-insensitive)
    if word.lower() in existing_words:
        continue
    
    # Create new entry
    new_entry = {
        'word': word,
        'definition': f'({pos}) {definition}' if pos else definition,
        'example': '',
        'category': 'General'
    }
    new_entries.append(new_entry)
    existing_words.add(word.lower())

print(f'Found {len(new_entries)} new words to add')

# Combine and save
combined_vocab = current_vocab + new_entries
with vocab_path.open('w', encoding='utf-8') as f:
    json.dump(combined_vocab, f, ensure_ascii=False, indent=2)

print(f'Updated vocab.json: {len(combined_vocab)} total entries')
print(f'Sample new entries:')
for entry in new_entries[:5]:
    print(f"  - {entry['word']}: {entry['definition'][:60]}...")
