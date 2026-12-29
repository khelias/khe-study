// Production builds for the offline specs, written by global-setup.ts. The server reads LIVE per
// request, so copying a build over it is a deploy.
const ROOT = 'node_modules/.cache/study-e2e';

export const OFFLINE_PORT = 4263;
export const LIVE = `${ROOT}/live`;
export const BUILD_A = `${ROOT}/a`;
export const BUILD_B = `${ROOT}/b`;
export const BUILD_KILLED = `${ROOT}/killed`;

// The move to lallipall.ee: build A serves as the new address and the old address's page has a port
// of its own, so they are two origins.
export const MOVE_PORT = 4264;
export const OLD_PORT = 4265;
export const NEW_ORIGIN = `http://127.0.0.1:${MOVE_PORT}`;
export const OLD_ORIGIN = `http://127.0.0.1:${OLD_PORT}`;
export const BUILD_HANDOVER = `${ROOT}/handover`;
