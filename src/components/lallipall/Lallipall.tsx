/**
 * Lallipall, whose app this is (ADR 0009 point 8): in the child's camp, on the raft and at a round's
 * end, with the hat he was last given in his own game. He bounces, so his shadow is a piece by itself.
 */
import React, { useState } from 'react';
import type { Act } from '../../engine/alive';
import { useGameStore } from '../../stores/gameStore';
import { usePictures } from '../world/pictureSet';
import { Figure } from './Figure';
import { himUrl } from './pictures';
import './lallipall.css';

/** What he does now; every move but `waits` ends in it. */
type Move = 'arrives' | 'jumps' | 'waits';

interface LallipallProps {
  /** Where he touches the ground, in the units of what he is laid over. */
  x: number;
  y: number;
  size?: number;
  /** He bounces in from the right; else he is there already. */
  arrives?: boolean;
  /** He jumps for joy each time this changes to something. */
  cheers?: string | null;
  /** Glad, he laughs and jumps when he has come; sorry, he sits by quietly, and neither hops nor laughs. */
  mood?: 'glad' | 'sorry';
  /** Touching him makes him jump, and this is what is heard; without it he is only a picture. */
  onTouch?: () => void;
  label?: string;
}

export const Lallipall: React.FC<LallipallProps> = ({
  x,
  y,
  size = 1,
  arrives = false,
  cheers = null,
  mood,
  onTouch,
  label,
}) => {
  const hat = useGameStore((state) => state.activeLearnerProfile.ball.hat);
  /** He sets off only once his picture is there. */
  const drawn = usePictures([himUrl(hat)]);
  const [move, setMove] = useState<Move>(arrives ? 'arrives' : 'waits');
  /** One jump starts anew over another. */
  const [turn, setTurn] = useState(0);
  const [cheered, setCheered] = useState(cheers);

  const jump = () => {
    setMove('jumps');
    setTurn((before) => before + 1);
  };
  if (cheers !== cheered) {
    setCheered(cheers);
    if (cheers !== null) jump();
  }

  const sorry = mood === 'sorry';
  const act: Act = sorry
    ? 'sorry'
    : move === 'jumps' || (mood === 'glad' && turn > 0)
      ? 'sing'
      : 'idle';
  const settle = () => {
    if (move === 'arrives' && mood === 'glad') jump();
    else setMove('waits');
  };
  return (
    <span
      data-lallipall={sorry ? 'sorry' : move}
      className={drawn ? 'him' : 'him him-unseen'}
      style={{ left: x, top: y, scale: size }}
    >
      <span key={`shade-${turn}`} className="him-shade" />
      <span
        key={turn}
        className="him-body"
        onAnimationEnd={(event) => event.target === event.currentTarget && settle()}
      >
        <Figure hat={hat} act={act} />
      </span>
      {onTouch && (
        <button
          type="button"
          aria-label={label}
          className="him-touch"
          onClick={() => {
            jump();
            onTouch();
          }}
        />
      )}
    </span>
  );
};
