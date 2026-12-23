import { useEffect } from 'react';
import { onTick, sections, startEngine, view } from './lib/engine';
import { intro } from './lib/fx';
import { startStack } from './lib/stack';
import { Scene } from './three/Scene';
import { Nav } from './components/Nav';
import { Intro } from './sections/Intro';
import { Problem } from './sections/Problem';
import { Hero } from './sections/Hero';
import { Product } from './sections/Product';
import { How } from './sections/How';
import { Personal } from './sections/Personal';
import { Only } from './sections/Only';
import { Functions } from './sections/Functions';
import { Outcome } from './sections/Outcome';
import { Final } from './sections/Final';
import { Presenter } from './components/Presenter';

/**
 * The pitch, in the order it is told:
 * the airport from above → close your eyes → the problem → Aside →
 * the device → how you use it → personal → only what you need →
 * functions → the result → the end.
 */
export function App() {
  useEffect(() => {
    startEngine();
    const offStack = startStack();
    // navigation turns white while a dark slide sits under it
    const offTheme = onTick(() => {
      const over = (id: string) => {
        const p = sections[id];
        return !!p && view.y > p.top - 40 && view.y < p.top + p.height - 40;
      };
      const theme = over('problem') || intro.dark ? 'dark' : 'light';
      if (document.documentElement.dataset.theme !== theme) document.documentElement.dataset.theme = theme;
    });
    return () => {
      offStack();
      offTheme();
    };
  }, []);

  return (
    <>
      <Nav />
      <Presenter />
      <Scene />
      <main>
        <Intro />
        <Problem />
        <Hero />
        <Product />
        <How />
        <Personal />
        <Only />
        <Functions />
        <Outcome />
        <Final />
      </main>
    </>
  );
}
