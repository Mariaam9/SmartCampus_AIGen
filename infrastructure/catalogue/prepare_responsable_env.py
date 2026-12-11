"""Add only missing local secrets for existing .env files, never print values."""
from pathlib import Path
import os
import re
import secrets
p = Path(__file__).resolve().parents[2] / 'backend/.env'
if not p.is_file():
    raise SystemExit('backend/.env absent : utiliser init_env.py pour une nouvelle installation.')
text = p.read_text()
keys = [f'RESPONSABLE_{code}_PASSWORD' for code in ('IIT','ISA','ISB')]
values = {}
for line in text.splitlines():
    m = re.match(r'^\s*(?:export\s+)?([A-Z_]+)\s*=\s*(.*?)\s*$', line)
    if m and m[1] in [*keys, 'ADMIN_PASSWORD']:
        if m[1] in values:
            raise SystemExit(f'Variable dupliquée : {m[1]}')
        values[m[1]] = m[2].strip('"\'')
for key in keys:
    if key in values and (len(values[key]) < 12 or len(values[key].encode()) > 72 or values[key].startswith('CHANGE_')):
        raise SystemExit(f'Valeur existante à corriger manuellement : {key}')
missing = {key:secrets.token_hex(24) for key in keys if key not in values}
values.update(missing)
if len(set(values.values())) != len(values):
    raise SystemExit('Les secrets doivent être distincts. Aucune modification.')
os.chmod(p, 0o600)
if missing:
    with p.open('a') as f:
        f.write(('\n' if text and not text.endswith('\n') else '') + ''.join(f'{key}={value}\n' for key,value in missing.items()))
print('Configuration locale Responsable vérifiée. Valeurs non affichées.')
