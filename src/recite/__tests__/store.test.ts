import { reciteStore } from "../store";

test("a locked position only notifies words whose flags can change", () => {
  reciteStore.dispatch({ type: "start", at: 0 });
  const first = jest.fn();
  const next = jest.fn();
  const elsewhere = jest.fn();
  const offFirst = reciteStore.subscribeWord(20, first);
  const offNext = reciteStore.subscribeWord(21, next);
  const offElsewhere = reciteStore.subscribeWord(100, elsewhere);
  try {
    reciteStore.dispatch({ type: "locked", g: 20, from: 20 });
    expect(first).toHaveBeenCalledTimes(1);
    expect(next).not.toHaveBeenCalled();
    expect(elsewhere).not.toHaveBeenCalled();

    first.mockClear();
    reciteStore.dispatch({ type: "locked", g: 21 });
    expect(first).toHaveBeenCalledTimes(1);
    expect(next).toHaveBeenCalledTimes(1);
    expect(elsewhere).not.toHaveBeenCalled();
  } finally {
    offFirst();
    offNext();
    offElsewhere();
  }
});
