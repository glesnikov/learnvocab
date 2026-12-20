# Smart Dictionary

A smart personalized dictionary that allows you to learn new vocabulary faster

## Installation

Install [Node.js](https://nodejs.org/) 22.12 or later and npm.

From the repository root, install the frontend dependencies and start the development server.

```sh
cd frontend
npm ci
npm run dev
```

Open the local URL printed by Vite in your browser, usually [http://localhost:5173](http://localhost:5173).

## LearnVocab frontend CI/CD

[The frontend workflow](.github/workflows/frontend.yml) checks pull requests into
`main` and pushes to `main` that touch `frontend/` or the workflow itself.
A backend-only change skips this workflow. Give a future NestJS service its
own workflow, lockfile, deployment directory and concurrency group. Revisit
both path filters if the projects start sharing code.

### 1. Understand the checks

GitHub starts a clean Ubuntu runner with Node 24. It caches npm downloads
using the frontend lockfile. To reproduce the checks locally from the repo root, run

```sh
cd frontend
npm ci
npm run lint
npm run build
```

`npm ci` enforces the lockfile. The build runs `tsc -b` across the app and
Vite config before generating `dist/`. On pushes, GitHub saves that directory
as a workflow artifact for seven days. Only the deployment job gets access to
the production environment. It downloads the same build without running npm.
Never place deployment secrets in Vite environment variables or public files.

### 2. Create a dedicated login key

A separate key lets you revoke CI access without breaking manual deployments.
Run these commands once on your Mac. If the key file exists, stop and check
which key it contains before proceeding. The empty passphrase allows unattended use.

```sh
key="$HOME/.ssh/learnvocab-actions"
ssh-keygen -t ed25519 -N '' -C learnvocab-actions -f "$key"
server=ubuntu@3.69.224.244
manual="$HOME/.ssh/smart-dictionary.pem"
printf 'restrict %s\n' "$(cat "$key.pub")" | ssh -i "$manual" -o StrictHostKeyChecking=yes "$server" \
  'umask 077; mkdir -p ~/.ssh && cat >> ~/.ssh/authorized_keys'
ssh -i "$key" -o StrictHostKeyChecking=yes -o IdentitiesOnly=yes -o BatchMode=yes "$server" \
  'command -v rsync && test -w /var/www/smart-dictionary/ && echo ready'
```

Expect an rsync path and `ready`. The `restrict` option disables forwarding and
PTY allocation. The key can still execute commands as `ubuntu`. Protect workflow
changes with review. Remove the learnvocab-actions line from authorized_keys
to revoke access.

### 3. Configure GitHub before merging

Open [repository environments](https://github.com/glesnikov/smart-dictionary/settings/environments).
Create `production`, restrict deployment branches to `main` and leave required
reviewers off for automatic deployments. Add three **environment secrets**.

| Name | Value |
| --- | --- |
| `DEPLOY_HOST` | `3.69.224.244` without a protocol or username |
| `DEPLOY_KEY` | Entire private key, including both boundary lines. Copy with `pbcopy < ~/.ssh/learnvocab-actions` |
| `DEPLOY_KNOWN_HOSTS` | One line from the command below, including the IP, key type and public key |

Use the already trusted manual SSH connection to obtain the server's public
host key. This lets the runner verify the server before uploading anything.

```sh
ssh -i ~/.ssh/smart-dictionary.pem -o StrictHostKeyChecking=yes ubuntu@3.69.224.244 \
  'printf "3.69.224.244 "; cat /etc/ssh/ssh_host_ed25519_key.pub' | pbcopy
```

Paste into the corresponding secret immediately after each copy.
Keep private keys outside Git. If host verification fails, verify the host
key through the Lightsail console before updating the secret. The runner
also needs network access to TCP port 22. Check Lightsail firewall rules
if GitHub times out while local SSH works.

### 4. Verify the first release

1. Open a pull request with the workflow. In [Actions](https://github.com/glesnikov/smart-dictionary/actions),
   confirm `check` passes and `deploy` is skipped.
2. Merge into `main` when ready to publish. Confirm both jobs succeed on the push.
3. Open [LearnVocab](https://learnvocab.app) and check that the new page loads.
   For a byte comparison, download and unzip the run's frontend-dist artifact,
   then run `curl -fsS https://learnvocab.app/ | diff - index.html` in the
   extracted directory. No output and exit status zero indicate a match.

The workflow serializes uploads and publishes index.html last. Old assets
remain available to open browser tabs and can accumulate over time. Avoid
rerunning an older deployment unless you intend to publish that revision.
Nginx, DNS and Certbot need no changes.

### Manual deployment and recovery

From `frontend/`, run `npm run deploy` with the original PEM key.
Wait for any active GitHub deployment to finish first. To roll back a bad
release, revert the offending frontend change through a pull request and
merge it to trigger a fresh deployment.
