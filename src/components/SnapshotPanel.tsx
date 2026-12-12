import { useState, useEffect, useRef } from 'react';
import { sizes, type Size } from './snapshot';

export function SnapshotPanel({
  render,
  close,
}: {
  render: (size: Size) => Promise<Blob>;
  close: () => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [size, setSize] = useState<Size>(
    () => sizes.find((s) => s === new URLSearchParams(location.search).get('preview')) ?? 'view',
  );
  const [image, setImage] = useState('');
  const [error, fail] = useState('');
  useEffect(() => {
    const el = dialog.current!;
    el.showModal();
    return () => el.close();
  }, []);
  useEffect(() => {
    let cancelled = false,
      url = '';
    fail('');
    setImage('');
    render(size)
      .then((blob) => {
        if (!cancelled) {
          url = URL.createObjectURL(blob);
          setImage(url);
        }
      })
      .catch((e) => {
        if (!cancelled) fail(String(e));
      });
    return () => {
      cancelled = true;
      if (url) URL.revokeObjectURL(url);
    };
  }, [render, size]);
  return (
    <dialog ref={dialog} onCancel={close} className="snapshot" aria-label="Export map">
      <header>
        Map snapshot
        <button onClick={close} aria-label="Close snapshot">
          ×
        </button>
      </header>
      <nav>
        {sizes.map((s, i) => (
          <button key={s} onClick={() => setSize(s)} aria-pressed={s === size}>
            {['Current view', 'Centre crop', 'Full map'][i]}
          </button>
        ))}
      </nav>
      {image ? (
        <>
          <img id="map-preview" src={image} alt="Map preview" />
          <a download={'leonida-' + size + '.png'} href={image}>
            Download PNG
          </a>
        </>
      ) : (
        <p role="status">{error || 'Rendering map…'}</p>
      )}
      <small>
        {size === 'crop' ? 'Central 60% of this view. Pan and zoom before exporting. ' : ''}On
        iPhone, touch and hold the image to save or share.
      </small>
    </dialog>
  );
}
