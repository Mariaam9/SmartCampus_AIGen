"""Generate fresh local-only secrets without printing or overwriting existing files."""
from pathlib import Path
import os, secrets
infra = Path(__file__).resolve().parents[1]
backend = infra.parent / 'backend'
a, b = infra / '.env', backend / '.env'
if a.exists() and b.exists():
    print('Fichiers .env existants conservés.')
elif a.exists() or b.exists():
    raise SystemExit('Un seul fichier .env existe : vérifier la configuration existante, aucun écrasement.')
else:
    password, jwt, admin = (secrets.token_hex(24) for _ in range(3))
    url = f'postgresql://smartcampus:{password}@postgres:5432/smartcampus'
    contents = [(a, f'POSTGRES_DB=smartcampus\nPOSTGRES_USER=smartcampus\nPOSTGRES_PASSWORD={password}\nPOSTGRES_PORT=5434\nSMARTCAMPUS_DATABASE_URL={url}\n'), (b, f'DATABASE_URL={url}\nJWT_SECRET={jwt}\nADMIN_EMAIL=admin@smartcampus.tn\nADMIN_PASSWORD={admin}\nADMIN_NOM=Admin\nADMIN_PRENOM=SmartCampus\nAI_SERVICE_URL=http://localhost:8000\nAI_SERVICE_TIMEOUT_MS=330000\n')]
    # Un secret différent par compte de démonstration ; jamais affiché.
    responsable_env = ''.join(
        f'RESPONSABLE_{code}_PASSWORD={secrets.token_hex(24)}\n'
        for code in ('IIT', 'ISA', 'ISB')
    )
    contents[1] = (b, contents[1][1] + responsable_env)
    for path, text in contents:
        with os.fdopen(os.open(path, os.O_CREAT | os.O_EXCL | os.O_WRONLY, 0o600), 'w') as f: f.write(text)
    print('Configuration locale créée. Identifiants initiaux dans backend/.env (ne pas partager).')
