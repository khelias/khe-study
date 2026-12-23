import React from 'react';
import { pictureStyle, splitPictures, usePicturesReady } from './sheet';

interface PictureProps {
  /** The emoji the picture stands for. */
  of: string;
  /** Left out, the picture is as large as the text around it. */
  size?: number;
  className?: string;
}

/** One picture in place of its emoji, which stays as the text for a screen reader and a missing sheet. */
export const Picture: React.FC<PictureProps> = ({ of, size, className = '' }) => {
  const ready = usePicturesReady();
  const style = ready ? pictureStyle(of) : null;
  if (!style) {
    return (
      <span
        className={`emoji-font inline-block leading-none ${className}`}
        style={size ? { fontSize: size * 0.85 } : undefined}
      >
        {of}
      </span>
    );
  }
  const side = size ?? '1.2em';
  return (
    <span
      data-picture={of}
      className={`inline-block shrink-0 bg-no-repeat align-middle ${className}`}
      style={{ ...style, width: side, height: side }}
    >
      <span className="sr-only">{of}</span>
    </span>
  );
};

/** The streak's flame, beside its number. */
export const Flame: React.FC = () => (
  <span aria-hidden className="flex">
    <Picture of="🔥" size={26} /> {/* design-lint-allow emoji: names the picture */}
  </span>
);

/** A text whose emoji are shown as their pictures. */
export const PictureText: React.FC<{ children: string }> = ({ children }) => (
  <>
    {splitPictures(children).map((part, i) =>
      part.picture ? (
        <Picture key={i} of={part.text} />
      ) : (
        <React.Fragment key={i}>{part.text}</React.Fragment>
      ),
    )}
  </>
);
