/** The shop: the learner's stars, and the grounds they buy. */

import React from 'react';
import { STAR_PURCHASE_AMOUNT, useGameStore } from '../../stores/gameStore';
import { useTranslation } from '../../i18n/useTranslation';
import { useProfileText } from '../../hooks/useProfileText';
import { useGameAudio } from '../../hooks/useGameAudio';
import { AppModal, AppModalHeader } from '../../components/shared';
import { Thing } from '../../components/pictures/Thing';
import { ThemeShopSection } from './ThemeShopSection';

interface ShopModalProps {
  onClose: () => void;
}

export const ShopModal: React.FC<ShopModalProps> = ({ onClose }) => {
  const t = useTranslation();
  const { formatText } = useProfileText();
  const stars = useGameStore((state) => state.activeLearnerProfile.meta.stars);
  const buyStars = useGameStore((state) => state.buyStars);
  const demoStarsEnabled = useGameStore((state) => state.demoStarsEnabled);
  const soundEnabled = useGameStore((state) => state.soundEnabled);
  const { playClick } = useGameAudio(soundEnabled);

  const handleBuyStars = () => {
    playClick();
    buyStars(STAR_PURCHASE_AMOUNT);
  };

  return (
    <AppModal
      labelledBy="shop-modal-title"
      onClose={() => {
        playClick();
        onClose();
      }}
      size="md"
    >
      <AppModalHeader
        title={formatText(t.shop.title)}
        titleId="shop-modal-title"
        subtitle={
          <span className="flex items-center gap-1 text-xl tabular-nums text-ink">
            <Thing name="star-gold" size={30} className="-ml-1" />
            {stars}
          </span>
        }
        onClose={() => {
          playClick();
          onClose();
        }}
        closeLabel={formatText(t.common.close)}
      />

      <div className="px-5 pb-5">
        <ThemeShopSection />
        {demoStarsEnabled && (
          <button type="button" onClick={handleBuyStars} className="ui-btn mt-4 w-full">
            <Thing name="star-gold" size={30} />
            {formatText(t.shop.buy50Stars).replace('{count}', String(STAR_PURCHASE_AMOUNT))}
          </button>
        )}
      </div>
    </AppModal>
  );
};
