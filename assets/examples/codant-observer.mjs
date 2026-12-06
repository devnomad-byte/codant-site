import { spawn } from 'node:child_process';
import { createInterface } from 'node:readline';
import { setTimeout as delay } from 'node:timers/promises';

const protocolVersion = '0.1';
const requestTimeoutMs = 10_000;
const cursorTooOld = -32013;
const [program, ...prefix] = process.argv.slice(2);
const useWindowsShim = process.platform === 'win32' && program === undefined;
const command = useWindowsShim ? process.env.ComSpec || 'cmd.exe' : program ?? 'codant';
const args = useWindowsShim ? ['/d', '/s', '/c', 'codant bridge'] : [...prefix, 'bridge'];

class ObservationLost extends Error {}

async function observe(signal) {
  const bridge = spawn(command, args, {
    shell: false,
    stdio: ['pipe', 'pipe', 'inherit'],
    windowsHide: true,
  });
  const exited = new Promise(resolve => bridge.once('close', resolve));
  const lines = createInterface({ input: bridge.stdout, crlfDelay: Infinity });
  const finished = Promise.withResolvers();
  let connectionClosed = false;
  let pending;
  let nextId = 0;
  let cursor;

  function finishRequest(error, result) {
    if (pending === undefined) return;
    const request = pending;
    pending = undefined;
    clearTimeout(request.timeout);
    if (error) request.reject(error);
    else request.resolve(result);
  }

  function close(error) {
    if (connectionClosed) return;
    connectionClosed = true;
    finishRequest(error ?? new Error('Observation stopped'));
    finished.resolve(error);
  }

  function call(method, params) {
    if (connectionClosed) return Promise.reject(new ObservationLost('Bridge already closed'));
    return new Promise((resolve, reject) => {
      const id = String(++nextId);
      const timeout = setTimeout(() => {
        close(new ObservationLost(`Timed out waiting for ${method}`));
      }, requestTimeoutMs);
      pending = { id, method, timeout, resolve, reject };
      const request = JSON.stringify({ jsonrpc: '2.0', id, method, params });
      bridge.stdin.write(`${request}\n`);
    });
  }

  function notification(frame) {
    if (frame.method === 'bus/dropped') {
      throw new ObservationLost('Server dropped the subscription');
    }
    if (frame.method !== 'bus/event') return;
    const event = frame.params;
    if (cursor === undefined || !Number.isSafeInteger(event?.seq) ||
        event.seq < 1 || typeof event.kind !== 'string') {
      throw new Error('Invalid bus event');
    }
    if (event.seq <= cursor) return;
    if (event.seq !== cursor + 1) {
      throw new ObservationLost(`Event sequence skipped from ${cursor} to ${event.seq}`);
    }
    cursor = event.seq;
    const { seq, kind, taskId, status, signalType } = event;
    console.log(JSON.stringify({ type: 'event', seq, kind, taskId, status, signalType }));
  }

  const abort = () => close();
  signal.addEventListener('abort', abort, { once: true });
  bridge.on('error', error => close(error));
  bridge.stdin.on('error', () => close(new ObservationLost('Bridge input closed')));
  bridge.stdout.on('error', () => close(new ObservationLost('Bridge output failed')));
  lines.on('close', () => close(new ObservationLost('Bridge closed')));
  lines.on('line', line => {
    if (connectionClosed) return;
    try {
      const frame = JSON.parse(line);
      if (frame?.jsonrpc !== '2.0') throw new Error('Invalid JSON-RPC frame');
      if (typeof frame.method === 'string' && !Object.hasOwn(frame, 'id')) {
        notification(frame);
      } else if (pending !== undefined && frame.id === pending.id) {
        if (frame.error?.code === cursorTooOld && pending.method === 'bus/subscribe') {
          finishRequest(new ObservationLost('The event cursor has left the replay window'));
        } else if (frame.error) {
          finishRequest(new Error(`${pending.method} returned RPC code ${frame.error.code}`));
        } else {
          finishRequest(undefined, frame.result);
        }
      }
    } catch (error) {
      close(error);
    }
  });

  try {
    if (signal.aborted) return;
    const init = await call('daemon/initialize', { protocolVersion });
    if (init?.protocolVersion !== protocolVersion ||
        typeof init.instanceId !== 'string' || !init.instanceId ||
        !Array.isArray(init.capabilities) ||
        !['bus/state', 'bus/subscribe'].every(method => init.capabilities.includes(method))) {
      throw new Error('This connection does not provide the Codant bus methods');
    }

    const snapshot = await call('bus/state', {});
    if (!Number.isSafeInteger(snapshot?.lastSeq) || snapshot.lastSeq < 0 ||
        ![snapshot.tasks, snapshot.signals, snapshot.agents].every(Array.isArray)) {
      throw new Error('Invalid bus snapshot');
    }
    cursor = snapshot.lastSeq;
    console.log(JSON.stringify({
      type: 'snapshot',
      instanceId: init.instanceId,
      lastSeq: cursor,
      tasks: snapshot.tasks.length,
      signals: snapshot.signals.length,
      agents: snapshot.agents.length,
    }));

    const fromSeq = cursor + 1;
    const subscription = await call('bus/subscribe', { fromSeq });
    if (!Number.isSafeInteger(subscription?.lastSeq) || subscription.lastSeq < fromSeq - 1) {
      throw new Error('Invalid subscription receipt');
    }
    console.log(JSON.stringify({ type: 'subscribed', fromSeq, lastSeq: subscription.lastSeq }));

    const failure = await finished.promise;
    if (failure) throw failure;
  } finally {
    signal.removeEventListener('abort', abort);
    close();
    lines.close();
    bridge.stdin.end();
    const stop = setTimeout(() => bridge.kill(), 1_000);
    await exited;
    clearTimeout(stop);
  }
}

const controller = new AbortController();
const stop = () => controller.abort();
process.on('SIGINT', stop);
process.on('SIGTERM', stop);

try {
  try {
    await observe(controller.signal);
  } catch (error) {
    if (!(error instanceof ObservationLost) || controller.signal.aborted) throw error;
    console.error(`${error.message}. Reconnecting once for a fresh snapshot.`);
    await delay(500, undefined, { signal: controller.signal });
    await observe(controller.signal);
  }
} catch (error) {
  if (!controller.signal.aborted) {
    console.error(`Observer: ${error.message}`);
    process.exitCode = 1;
  }
} finally {
  process.off('SIGINT', stop);
  process.off('SIGTERM', stop);
}
