import { lazy } from 'react';
import { Text } from 'react-native';
import { act, create, type ReactTestRenderer } from 'react-test-renderer';

import { initI18n } from '@core/i18n';

import { GlassSkeleton } from '../GlassSkeleton';
import { LazyWidgetSlot } from '../LazyWidgetSlot';

beforeAll(() => {
  Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });
  initI18n('en');
});

const texts = (tree: ReactTestRenderer) =>
  tree.root.findAllByType(Text).map((node) => node.props.children);

describe('LazyWidgetSlot', () => {
  it('shows a skeleton until the widget module loads', async () => {
    let load: (module: { default: () => React.JSX.Element }) => void = () => undefined;
    const Widget = lazy(
      () => new Promise<{ default: () => React.JSX.Element }>((resolve) => (load = resolve)),
    );
    let tree!: ReactTestRenderer;
    await act(async () => {
      tree = create(
        <LazyWidgetSlot name="uv" height={96} ink="#FFFFFF">
          <Widget />
        </LazyWidgetSlot>,
      );
    });
    expect(tree.root.findAllByType(GlassSkeleton)).toHaveLength(1);

    await act(async () => load({ default: () => <Text>Ready</Text> }));
    expect(tree.root.findAllByType(GlassSkeleton)).toHaveLength(0);
    expect(texts(tree)).toEqual(['Ready']);
  });

  it('keeps a failure in its own slot, and a tap renders the widget again', async () => {
    jest.spyOn(console, 'error').mockImplementation(() => undefined);
    const warn = jest.spyOn(console, 'warn').mockImplementation(() => undefined);
    let broken = true;
    const Widget = () => {
      if (broken) throw new Error('bad data');
      return <Text>Ready</Text>;
    };
    let tree!: ReactTestRenderer;
    await act(async () => {
      tree = create(
        <>
          <LazyWidgetSlot name="uv" height={96} ink="#FFFFFF">
            <Widget />
          </LazyWidgetSlot>
          <Text>Neighbour</Text>
        </>,
      );
    });
    expect(texts(tree)).toEqual(['Try again', 'Neighbour']);
    expect(warn).toHaveBeenCalledWith('Render failed: uv', expect.any(Error));

    broken = false;
    await act(async () => tree.root.findByProps({ accessibilityRole: 'button' }).props.onPress());
    expect(texts(tree)).toEqual(['Ready', 'Neighbour']);
  });
});
