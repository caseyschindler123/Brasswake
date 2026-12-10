const { spawnSync } = require('node:child_process');
const { PUBLICATION } = require('./release-promotion');

const HASH = /^[a-f0-9]{64}$/;
const RUN = /^[1-9]\d*$/;
const PAYLOAD_HASHES = ['htmlSha256', 'manifestSha256', 'workerSha256'];
const REJECTED = new Set([400, 401, 403, 404, 405, 422, 429]);

function publicationNeeded(pkg, live, manifest) {
  if (!pkg) return false;
  if (manifest?.htmlSha256 !== live.htmlSha256 ||
    !PAYLOAD_HASHES.every(key => HASH.test(manifest?.[key] || '') && HASH.test(pkg[key] || '')))
    throw Error('Cannot establish the verified and live game contents before promotion.');
  return PAYLOAD_HASHES.some(key => manifest[key] !== pkg[key]);
}

function promotionState(promotion) {
  if (!promotion) return 'unsent';
  // An older boolean stamp cannot prove whether a request reached GitHub.
  if (promotion.dispatch) return promotion.dispatch.state || 'unknown';
  return promotion.dispatchStarted ? 'unknown' : 'unsent';
}

function dispatchOutcome(result, repo) {
  if (!result.pid && ['ENOENT', 'EACCES', 'EPERM'].includes(result.error?.code))
    return { state: 'unsent', detail: 'GitHub CLI could not start.' };
  const [head, ...body] = (result.stdout || '').split(/\r?\n\r?\n/);
  const status = Number(/^HTTP\/\S+\s+(\d{3})\b/.exec(head)?.[1]);
  if (!result.error && !result.signal && result.status === 0 && status === 200) {
    try {
      const answer = JSON.parse(body.join('\n\n'));
      const runId = String(answer.workflow_run_id);
      if (RUN.test(runId) && answer.html_url === 'https://github.com/' + repo + '/actions/runs/' + runId)
        return { state: 'accepted', runId, url: answer.html_url };
    } catch { /* An unreadable success body does not establish which run was accepted. */ }
  }
  // A proxy or a process exit message alone does not establish GitHub's decision.
  if (!result.error && !result.signal && REJECTED.has(status) && /^x-github-request-id:\s*\S+/im.test(head))
    return { state: 'unsent', detail: 'GitHub rejected the dispatch (HTTP ' + status + ').' };
  return { state: 'unknown', detail: 'GitHub acceptance could not be established. The dispatch will not be resent.' };
}

function dispatchPublication(repo, sha, promotion, spawn = spawnSync) {
  const result = spawn('gh', ['api', '--include', '--hostname', 'github.com',
    'repos/' + repo + '/actions/workflows/' + PUBLICATION + '/dispatches',
    '--method', 'POST', '--input', '-', '-H', 'X-GitHub-Api-Version: 2026-03-10'], {
    encoding: 'utf8', timeout: 60_000, windowsHide: true,
    input: JSON.stringify({ ref: 'main', inputs: { source: sha, verification_run: promotion.run,
      verification_attempt: promotion.attempt, package_sha256: promotion.packageSha256,
      ...(promotion.comparisonSha256 ? {repair_comparison_sha256:promotion.comparisonSha256} : {}) } }),
  });
  return dispatchOutcome(result, repo);
}

function requireSameApproval(previous, approved) {
  if (previous && !['run', 'attempt', 'approval', 'preflight', 'packageSha256', 'comparisonSha256'].every(key => previous[key] === approved[key]))
    throw Error('Promotion details changed. Review the existing dispatch before proceeding.');
}
function startPromotion(batch, promotion, { save, advance, submit, now = () => new Date().toISOString() }) {
  requireSameApproval(batch.promotion, promotion);
  if (promotionState(batch.promotion) !== 'unsent')
    throw Error('A promotion is already recorded. Inspect its dispatch state before proceeding.');
  const preparing = { ...promotion, dispatch: { state: 'preparing' } };
  // Keep the CAS cursor returned by this write. Rereading active would let a stale caller
  // advance someone else's reservation or send after recovery had revoked its own.
  const reserved = save(batch, preparing);
  try { advance(); }
  catch (error) {
    save(reserved, { ...promotion, dispatch: { state: 'unsent', detail: 'Main could not be confirmed before dispatch.' } });
    throw error;
  }
  if (!promotion.game) {
    const dispatch = { state: 'verification-only' };
    save(reserved, { ...promotion, dispatch });
    return dispatch;
  }

  const startedAt = now();
  const sending = save(reserved, { ...promotion, dispatch: { state: 'submitting', startedAt } });
  let result;
  try { result = submit(); }
  catch { result = { state: 'unknown', detail: 'The dispatch process ended without an acceptance response.' }; }
  if (!['unsent', 'unknown', 'accepted'].includes(result?.state) ||
    result.state === 'accepted' && !RUN.test(result.runId || ''))
    result = { state: 'unknown', detail: 'The dispatch returned an incomplete outcome.' };
  const dispatch = { ...result, startedAt };
  try { save(sending, { ...promotion, dispatch }); }
  catch (error) {
    if (dispatch.state === 'accepted')
      throw Error('GitHub accepted publication run ' + dispatch.runId + ' but its local stamp could not be saved. ' + error.message);
    throw error;
  }
  return dispatch;
}

function requireAcceptedRun(promotion, run) {
  const dispatch = promotion.dispatch;
  if (dispatch?.state !== 'accepted' || dispatch.runId !== String(run?.id))
    throw Error('Use the publication run returned by the approved dispatch.');
}

function recoverPreparation(batch, save) {
  const { promotion } = batch;
  if (promotionState(promotion) !== 'preparing')
    throw Error('Only a pre-dispatch reservation can be reopened. An unknown submission cannot be retried automatically.');
  const dispatch = { state: 'unsent', detail: 'The pre-dispatch reservation was cleared before a submission claim.' };
  save(batch, { ...promotion, dispatch });
  return dispatch;
}

module.exports = { publicationNeeded, promotionState, dispatchOutcome, dispatchPublication, requireSameApproval,
  startPromotion, recoverPreparation, requireAcceptedRun };
