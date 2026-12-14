from pathlib import Path
import json, re
import yaml

directory = Path('.github/workflows')
blocked = re.compile(r'(?:d1\s+(?:migrations|execute)|wrangler\s+deploy|workers/services/|secrets\.CLOUDFLARE_API_TOKEN)', re.I)
writes = []
for file in sorted(directory.glob('*.yml')):
    text = file.read_text()
    assert not blocked.search(text), f'{file.name} mixes Worker publication with a legacy privileged operation'
    if 'versions upload' not in text:
        assert 'MYTHBORN_WORKER_RELEASE_TOKEN' not in text, f'{file.name} has the release credential'
        continue
    writes.append(file.name)
    data = yaml.load(text, Loader=yaml.BaseLoader)
    trigger = data['on']
    assert set(trigger) == {'workflow_dispatch'}, f'{file.name} is not manual-only'
    assert len(data['jobs']) == 1
    job = next(iter(data['jobs'].values()))
    assert job['if'] == "github.ref == 'refs/heads/main'"
    assert job['environment'] == 'mythborn-worker-release'
    steps = [step for step in job['steps'] if 'env' in step]
    assert len(steps) == 1
    assert steps[0]['env']['CLOUDFLARE_API_TOKEN'] == '${{ secrets.MYTHBORN_WORKER_RELEASE_TOKEN }}'
    assert 'versions upload --config wrangler.interactive.json' in steps[0]['run']
assert writes == ['deploy.yml'], writes
cfg = json.loads(Path('wrangler.interactive.json').read_text())
assert cfg['name'] == 'mythborn'
assert cfg['assets']['binding'] == 'ASSETS'
assert not any(k in cfg for k in ('d1_databases','kv_namespaces','r2_buckets','vars','services','routes'))
print('Release boundary checks passed')
