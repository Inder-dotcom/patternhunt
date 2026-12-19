"""Deploy Patternhunt's own search (SearXNG) as a private, free Hugging Face Space.

Run by CI when the repo secret HF_TOKEN is set (a Hugging Face token with write access).
Creates the Space on the first run, uploads searxng/ on every run (no change: no rebuild),
waits until it answers, and prints `url=<space url>` for the next step.
"""
import os, secrets, sys, time, urllib.request

from huggingface_hub import HfApi

NAME = 'patternhunt-search'
token = os.environ['HF_TOKEN']
api = HfApi(token=token)
user = api.whoami()['name']
repo = f'{user}/{NAME}'
here = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'searxng')

if not api.repo_exists(repo, repo_type='space'):
    # The SearXNG secret is set once, at creation: setting it again would restart the Space.
    api.create_repo(repo, repo_type='space', space_sdk='docker', private=True,
                    space_secrets=[{'key': 'SEARXNG_SECRET', 'value': secrets.token_hex(32)}])
    print(f'Created the Space {repo}', file=sys.stderr)
api.upload_folder(folder_path=here, repo_id=repo, repo_type='space', commit_message='Update from Patternhunt CI')

info = api.space_info(repo)
host = getattr(info, 'host', None) or f"https://{user.lower().replace('_', '-').replace('.', '-')}-{NAME}.hf.space"
url = host.rstrip('/') + '/'
print(f'url={url}')

# A new or rebuilt Space takes a few minutes; the proxy falls back to Tavily until it answers.
probe = urllib.request.Request(url + 'search?q=command+palette&categories=images&format=json',
                               headers={'Authorization': f'Bearer {token}', 'Accept': 'application/json'})
last = 'no answer yet'
for _ in range(36):
    try:
        with urllib.request.urlopen(probe, timeout=20) as r:
            if r.status == 200 and b'"results"' in r.read():
                print(f'{url} answers JSON', file=sys.stderr)
                break
    except Exception as e:
        last = e
    time.sleep(10)
else:
    print(f'::warning::The search Space is not answering yet ({last}); the proxy uses Tavily until it does.', file=sys.stderr)
