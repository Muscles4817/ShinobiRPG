// @vitest-environment jsdom
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import type { SaveStore } from '@/game';

import { App } from '../../App';

/** The editor: change a fighter, see it kept on the device, and put them back. */

function memoryStore(): SaveStore & { data: string | null } {
  const store: SaveStore & { data: string | null } = {
    data: null,
    load: () => store.data,
    save: (d: string) => {
      store.data = d;
    },
    clear: () => {
      store.data = null;
    },
  };
  return store;
}

describe('the editor', () => {
  it('changes a fighter’s stats and techniques, keeps them, and resets them', async () => {
    const user = userEvent.setup();
    const edits = memoryStore();
    render(<App store={memoryStore()} edits={edits} />);
    await user.click(screen.getByRole('button', { name: /^Editor/ }));
    await user.click(screen.getByLabelText('Search by name'));
    await user.paste('Kakashi Hatake');
    await user.click(screen.getByRole('button', { name: /^Kakashi Hatake,/ }));
    const sheet = screen.getByRole('article', { name: 'Editing Kakashi Hatake' });
    expect(within(sheet).getByText('As the world writes them.')).toBeInTheDocument();

    const speed = within(sheet).getByLabelText(/^Speed/);
    const was = Number(speed.getAttribute('value'));
    await user.click(within(sheet).getByRole('button', { name: 'Raise Speed' }));
    expect(within(sheet).getByText(`Written as ${was}`)).toBeInTheDocument();
    expect(edits.data).toContain('"person:kakashi"');

    await user.click(within(sheet).getAllByRole('button', { name: /^Add / })[0]!);
    expect(edits.data).toContain('techniqueIds');

    await user.click(within(sheet).getByRole('button', { name: 'Back to the list' }));
    expect(screen.getByRole('button', { name: /^Kakashi Hatake,.*edited$/ })).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /^Kakashi Hatake,/ }));
    await user.click(screen.getByRole('button', { name: 'Reset to the original' }));
    await user.click(screen.getByRole('button', { name: 'Reset Kakashi Hatake' }));
    expect(screen.getByText('As the world writes them.')).toBeInTheDocument();
    expect(edits.data).not.toContain('kakashi');
  });

  async function openKakashi() {
    const user = userEvent.setup();
    render(<App store={memoryStore()} edits={memoryStore()} />);
    await user.click(screen.getByRole('button', { name: /^Editor/ }));
    await user.click(screen.getByLabelText('Search by name'));
    await user.paste('Kakashi Hatake');
    await user.click(screen.getByRole('button', { name: /^Kakashi Hatake,/ }));
    return { user, sheet: screen.getByRole('article', { name: 'Editing Kakashi Hatake' }) };
  }

  it('finds techniques to add by kind, element and rank, a page at a time', async () => {
    const { user, sheet } = await openKakashi();
    const adds = () => within(sheet).getAllByRole('button', { name: /^Add / });
    const pages = within(sheet).getByRole('navigation', { name: 'Pages' });
    const firstPage = adds()[0]!.getAttribute('aria-label');
    await user.click(within(pages).getByRole('button', { name: 'Next' }));
    expect(adds()[0]!.getAttribute('aria-label')).not.toBe(firstPage);

    // Power-ups run past a page once every fighter's cloaks and gates are counted, so the
    // gate is looked for once the element and rank have narrowed the list too.
    await user.selectOptions(within(sheet).getByLabelText('Kind'), 'power-up');
    await user.selectOptions(within(sheet).getByLabelText('Element'), 'none');
    await user.selectOptions(within(sheet).getByLabelText('Rank'), 'C');
    expect(adds().map((b) => b.getAttribute('aria-label'))).toContain(
      'Add Eight Gates: Gate of Opening',
    );
    await user.click(within(sheet).getByRole('button', { name: 'Clear filters' }));
    expect(within(sheet).getByLabelText('Kind')).toHaveValue('all');
  });

  it('opens on a desk with a fighter on the sheet, beside the list', async () => {
    Object.defineProperty(window, 'matchMedia', {
      configurable: true,
      value: (query: string) => ({
        matches: query.includes('min-width'),
        media: query,
        addEventListener: () => undefined,
        removeEventListener: () => undefined,
      }),
    });
    try {
      const user = userEvent.setup();
      render(<App store={memoryStore()} edits={memoryStore()} />);
      await user.click(screen.getByRole('button', { name: /^Editor/ }));
      expect(screen.getByRole('region', { name: 'Fighters' })).toBeInTheDocument();
      expect(screen.getByRole('article', { name: /^Editing / })).toBeInTheDocument();
    } finally {
      Reflect.deleteProperty(window, 'matchMedia');
    }
  });

  it('makes a technique, gives it to a fighter, and drops it from them too', async () => {
    const user = userEvent.setup();
    const edits = memoryStore();
    render(<App store={memoryStore()} edits={edits} />);
    await user.click(screen.getByRole('button', { name: /^Editor/ }));
    await user.click(screen.getByRole('button', { name: 'Techniques' }));
    await user.click(screen.getByRole('button', { name: 'New technique' }));

    const form = screen.getByRole('form', { name: 'Make a technique' });
    const keep = () => screen.getByRole('button', { name: 'Keep technique' });
    expect(keep()).toBeDisabled();
    expect(screen.getByText('Give it a name.', { selector: 'li' })).toBeInTheDocument();
    await user.type(within(form).getByLabelText('Name'), 'Lantern Comet');
    await user.click(within(form).getByRole('radio', { name: 'Fire' }));
    await user.click(within(form).getByRole('button', { name: 'Add an effect' }));
    await user.selectOptions(within(form).getByLabelText('Effect 2'), 'knock');
    expect(keep()).toBeDisabled();
    await user.selectOptions(within(form).getByLabelText('Effect 2: Leaves them'), 'mid');
    expect(
      screen.getByText('Say how it reaches its target.', { selector: 'li' }),
    ).toBeInTheDocument();
    expect(keep()).toBeDisabled();
    await user.click(within(form).getByRole('radio', { name: 'Thrown across the gap' }));
    const preview = screen.getByRole('region', { name: 'How the game reads it' });
    expect(within(preview).getByText('Lantern Comet')).toBeInTheDocument();
    expect(within(preview).getByText(/^Nowhere/)).toBeInTheDocument();
    await user.click(within(form).getByLabelText(/^Taught in the home village/));
    expect(within(preview).getByText(/^On the academy’s rack/)).toBeInTheDocument();
    await user.click(keep());
    expect(edits.data).toContain('made-lantern-comet');
    expect(edits.data).toContain('"taught"');

    await user.click(screen.getByRole('button', { name: 'Fighters' }));
    await user.click(screen.getByLabelText('Search by name'));
    await user.paste('Kakashi Hatake');
    await user.click(screen.getByRole('button', { name: /^Kakashi Hatake,/ }));
    const sheet = screen.getByRole('article', { name: 'Editing Kakashi Hatake' });
    await user.click(within(sheet).getByRole('button', { name: 'Add Lantern Comet' }));
    expect(within(sheet).getByRole('button', { name: 'Remove Lantern Comet' })).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Techniques' }));
    await user.click(
      screen.getByRole('button', { name: /^Lantern Comet, Given to Kakashi Hatake/ }),
    );
    await user.click(screen.getByRole('button', { name: 'Drop this technique' }));
    await user.click(screen.getByRole('button', { name: 'Drop Lantern Comet' }));
    expect(edits.data).not.toContain('made-lantern-comet');
    expect(screen.getByText(/Nothing made yet/)).toBeInTheDocument();
  });

  it('opens a technique’s page from its card, and adds it from there', async () => {
    const { user, sheet } = await openKakashi();
    const read = within(sheet).getAllByRole('button', { name: /^Read / });
    const name = read
      .at(-1)!
      .getAttribute('aria-label')!
      .replace(/^Read /, '');
    await user.click(read.at(-1)!);
    const page = within(sheet).getByRole('region', { name: `Technique: ${name}` });
    expect(within(page).getByText('In Kakashi Hatake’s hands')).toBeInTheDocument();
    await user.click(within(page).getByRole('button', { name: `Add ${name}` }));
    // Now held: the page stays open under its card in the list they fight with, offering Remove.
    const held = within(sheet).getByRole('region', { name: `Technique: ${name}` });
    expect(within(held).getByRole('button', { name: `Remove ${name}` })).toBeInTheDocument();
    expect(within(sheet).getAllByRole('button', { name: `Remove ${name}` })).toHaveLength(2);
  });
});
