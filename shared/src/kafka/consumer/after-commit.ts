import { AsyncLocalStorage } from "node:async_hooks";

type AfterCommitAction = () => void;

const pendingActions = new AsyncLocalStorage<AfterCommitAction[]>();

export function runAfterCommit(action: AfterCommitAction): void {
  const actions = pendingActions.getStore();
  if (!actions) {
    throw new Error("runAfterCommit works only inside an event handler");
  }
  actions.push(action);
}

export async function commitThenRunActions<Result>(
  commit: () => Promise<Result>,
): Promise<Result> {
  const actions: AfterCommitAction[] = [];
  const result = await pendingActions.run(actions, commit);
  for (const action of actions) action();
  return result;
}
