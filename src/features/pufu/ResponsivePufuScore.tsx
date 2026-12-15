import { useTrial } from '../trial/context';
import { ProjectScore, setScore } from '@goto-lab/pufu-editor';
import { useEffect, useLayoutEffect, useRef, useState, type ComponentProps } from 'react';

type Props = Omit<ComponentProps<typeof ProjectScore>, 'textSize' | 'mobile' | 'width'>;

export default function ResponsivePufuScore(props: Props) {
  const trial = useTrial();
  const ref = useRef<HTMLDivElement>(null);
  const [narrow, setNarrow] = useState(false);
  useLayoutEffect(() => {
    const container = ref.current!;
    // pufu-editorのミニマップと同じく、埋め込み先が900px未満なら切り替える。
    const measure = () => setNarrow(container.clientWidth < 900);
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(container);
    return () => observer.disconnect();
  }, []);
  useEffect(() => {
    if (!trial || !props.uniqueKey) return;
    const key = props.uniqueKey;
    const root = ref.current!;
    let framed = false;
    // The editor uses the generic name "textbox" and adds its scroll region after measuring.
    function syncFields() {
      for (const field of root.querySelectorAll('textarea')) {
        if (field.placeholder) field.setAttribute('aria-label', field.placeholder);
        field.autocomplete = 'off';
        if (!framed && field.matches('[role="region"] textarea[role="measure"]')) {
          field.scrollIntoView({ block: 'nearest', inline: 'center' });
          framed = true;
        }
      }
    }
    syncFields();
    const observer = new MutationObserver(syncFields);
    observer.observe(root, {
      childList: true,
      subtree: true,
      attributeFilter: ['role', 'placeholder'],
    });
    return () => {
      observer.disconnect();
      // The editor also keeps a module-level copy of the draft after unmount.
      setScore(key, JSON.stringify(trial.emptyDraft()));
    };
  }, [trial, props.uniqueKey]);
  return (
    <div
      className="pufu-editor-root"
      ref={ref}
      onFocusCapture={({ target }) => {
        if (trial && target instanceof HTMLTextAreaElement && target.closest('[role="region"]')) {
          target.scrollIntoView({ block: 'nearest', inline: 'nearest' });
        }
      }}
    >
      <ProjectScore {...props} textSize={narrow ? 'xsmall' : 'base'} />
    </div>
  );
}
