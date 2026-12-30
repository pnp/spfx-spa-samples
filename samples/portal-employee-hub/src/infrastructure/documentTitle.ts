export interface DocumentTitleBinding {
  setTitle: (title: string) => void;
  dispose: () => void;
}

export function bindDocumentTitle(document: Document): DocumentTitleBinding {
  let previous = document.title, applied: string | undefined, disposed = false;
  return {
    setTitle: title => {
      if (disposed) return;
      if (applied !== undefined && document.title !== applied) previous = document.title;
      document.title = title; applied = title;
    },
    dispose: () => {
      if (disposed) return;
      disposed = true;
      if (applied !== undefined && document.title === applied) document.title = previous;
    }
  };
}
