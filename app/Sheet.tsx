import { useEffect, useRef, type ReactNode } from 'react';
import { X } from 'lucide-react';
export function Sheet({
  title,
  close,
  children,
  wide,
}: {
  title: string;
  close: () => void;
  children: ReactNode;
  wide?: boolean;
}) {
  const root = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const d = root.current!;
    d.showModal();
    return () => d.close();
  }, []);
  return (
    <dialog
      className={wide ? 'wide' : ''}
      ref={root}
      aria-label={title}
      onCancel={close}
      onClick={(e) => {
        if (e.target === root.current) close();
      }}
    >
      <div>
        <div className="sheet-head">
          <h2>{title}</h2>
          <button className="icon" aria-label="关闭" onClick={close}>
            <X />
          </button>
        </div>
        {children}
      </div>
    </dialog>
  );
}
