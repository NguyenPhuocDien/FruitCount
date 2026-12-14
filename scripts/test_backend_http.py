"""HTTP integration test against a running local production server."""
from pathlib import Path
import concurrent.futures
import json
import time
import requests

ROOT=Path(__file__).resolve().parent.parent
BASE='http://127.0.0.1:3100'
HEADERS={'Authorization':'Bearer local-test-backend-only'}
assert requests.get(BASE+'/api/local-models',timeout=10).status_code==401
r=requests.get(BASE+'/api/local-models',headers=HEADERS,timeout=10)
r.raise_for_status()
models=r.json()['models']
assert len(models)==7 and all(m['ready'] for m in models)
assert requests.get(BASE+'/auth/login',timeout=10).status_code==404
with (ROOT/'docs/image1.png').open('rb') as f:
    image=f.read()

def infer(model):
    start=time.monotonic()
    r=requests.post(BASE+'/api/inference',headers=HEADERS,data={'modelId':model,'confThreshold':'.4'},
        files={'imageFile':('image.png',image,'image/png')},timeout=290)
    j=r.json()
    assert r.status_code==200 and j.get('success'), (model,r.status_code,j)
    return {'model':model,'device':j.get('device'),'count':j.get('predicted_count'),
        'seconds':round(time.monotonic()-start,2)}

results=[]
with concurrent.futures.ThreadPoolExecutor(max_workers=1) as executor:
    pending=executor.submit(infer,'dino')
    time.sleep(1)
    r=requests.post(BASE+'/api/inference',headers=HEADERS,data={'modelId':'resnet'},timeout=10)
    assert r.status_code==429, r.text
    results.append(pending.result())
for model in ['resnet','csrnet','yolo8','yolo11','deimv2_m','ecdet_m']:
    results.append(infer(model))
    print(json.dumps(results[-1]),flush=True)
    (ROOT/'analysis_outputs').mkdir(exist_ok=True)
    (ROOT/'analysis_outputs/backend_http_test.json').write_text(json.dumps(results,indent=2))
r=requests.get(BASE+'/api/health',timeout=40)
assert r.status_code==200 and r.json()['readyModels']==7,r.text
print('PASS auth, model listing, demo auth disabled, overload429, CPU inference7/7, readiness',flush=True)
