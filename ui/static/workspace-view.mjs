export const workspaceEpochKey = 'jobpilot.workspace.epoch';

export function resolveWorkspace(url, state, epoch, experiences) {
  const requested = url.searchParams.get('workspace');
  if (!Object.hasOwn(experiences, requested)) return '';
  return state?.jobpilotEpoch && state.jobpilotEpoch !== epoch ? '' : requested;
}

export function workspaceURL(current, workspace, route) {
  const url = new URL(current);
  if (workspace) url.searchParams.set('workspace', workspace);
  else url.searchParams.delete('workspace');
  if (route !== undefined) url.hash = route;
  return url;
}
