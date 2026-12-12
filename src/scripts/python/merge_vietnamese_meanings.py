import csv
import json
from pathlib import Path

root = Path(__file__).resolve().parent.parent
json_path = root / 'vocab.json'
csv_path = root / 'vietnamese meaning.txt'

with json_path.open('r', encoding='utf-8') as f:
    vocab = json.load(f)

with csv_path.open('r', encoding='utf-8') as f:
    reader = csv.DictReader(f)
    mapping = {row['word'].strip().lower(): row['vietnamese_meaning'].strip() for row in reader if row['word'].strip()}

count = 0
missing = []
for entry in vocab:
    if not isinstance(entry, dict):
        continue
    word = str(entry.get('word', '')).strip()
    if not word:
        continue
    key = word.lower()
    translation = mapping.get(key)
    if translation:
        entry['vietnamese_translation'] = translation
        entry['vietnamese'] = translation
        count += 1
    else:
        missing.append(word)

with json_path.open('w', encoding='utf-8') as f:
    json.dump(vocab, f, ensure_ascii=False, indent=2)

print(f'Merged {count} translations into vocab.json.')
print(f'Entries without translation: {len(missing)}')
if len(missing) <= 20:
    print('Missing samples:', missing)
