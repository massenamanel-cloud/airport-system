import { jumpTo } from './Presenter';
import { Wordmark } from './Wordmark';

/** jump to one of the story's stops */
export const goTo = (id: string, at = 0) => jumpTo(id, at);

export function Nav() {
  return (
    <header className="nav">
      <button className="nav-brand" onClick={() => goTo('intro', 0)} aria-label="Aside — back to top">
        <Wordmark />
      </button>
      <nav className="nav-links">
        <button onClick={() => goTo('product', 0.5)}>Product</button>
        <button onClick={() => goTo('how', 0.12)}>How it works</button>
        <a className="nav-cta" href="/terminal.html">
          Airport software
        </a>
      </nav>
    </header>
  );
}
