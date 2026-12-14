"""Install pinned, hash-verified weights before accepting requests. No Kaggle credential needed."""
import hashlib
import json
import os
from pathlib import Path
import shutil
import time
import urllib.request

def digest(path):
    h = hashlib.sha256()
    with path.open('rb') as f:
        for block in iter(lambda: f.read(1024 * 1024), b''):
            h.update(block)
    return h.hexdigest()

def main():
    app = Path(__file__).resolve().parent.parent
    root = Path(os.environ.get('FRUITCOUNT_MODEL_ROOT', '/models'))
    templates = app / 'model-templates'
    if not templates.is_dir(): templates = app / 'backend FruitCount'
    root.mkdir(parents=True, exist_ok=True)
    records = json.loads((app / 'model-artifacts.json').read_text(encoding='utf-8-sig'))
    for record in records:
        model_id = record['id']
        if not model_id.replace('_', '').isalnum(): raise ValueError('Invalid model id')
        dest = root / model_id
        if templates.resolve() != root.resolve(): shutil.copytree(templates / model_id, dest, dirs_exist_ok=True)
        manifest = json.loads((dest / 'model.json').read_text(encoding='utf-8-sig'))
        weight = dest / manifest['weights']
        if weight.parent.resolve() != dest.resolve(): raise ValueError('Invalid weight path')
        if weight.is_file() and digest(weight) == record['sha256'].lower():
            print(f'{model_id}: checksum OK', flush=True)
            continue
        if shutil.disk_usage(root).free < int(record['bytes'] * 1.2) + 2 * 1024**3:
            raise RuntimeError('Not enough disk space for model download')
        temporary = weight.with_suffix(weight.suffix + '.partial')
        for attempt in range(3):
            try:
                with urllib.request.urlopen(record['url'], timeout=120) as response, temporary.open('wb') as f:
                    received = 0
                    for block in iter(lambda: response.read(1024 * 1024), b''):
                        received += len(block)
                        if received > record['bytes']: raise ValueError('Download exceeds expected size')
                        f.write(block)
                if temporary.stat().st_size != record['bytes'] or digest(temporary) != record['sha256'].lower():
                    raise ValueError('Model checksum or size mismatch')
                os.replace(temporary, weight)
                print(f'{model_id}: installed verified weight', flush=True)
                break
            except Exception:
                temporary.unlink(missing_ok=True)
                if attempt == 2: raise
                time.sleep(2 * (attempt + 1))

if __name__ == '__main__': main()
