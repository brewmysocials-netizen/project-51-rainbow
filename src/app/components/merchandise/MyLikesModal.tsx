'use client';

import React, { useMemo } from 'react';
import Image from '@/app/components/common/SiteImage';
import { MerchandiseItem } from '@/app/content/merchandise-data';
import { buildWhatsAppTextUrl } from '@/app/components/contact/whatsapp';
import SavedModal from '@/app/components/ui/SavedModal';
import savedStyles from '@/app/components/ui/SavedModal.module.css';
import { buildMerchEnquiryMessage } from './merchMessage';

export interface MyLikesModalProps {
  isOpen: boolean;
  likedItems: MerchandiseItem[];
  onClose: () => void;
  onRemoveLike: (id: number) => void;
}

export default function MyLikesModal({
  isOpen,
  likedItems,
  onClose,
  onRemoveLike,
}: MyLikesModalProps) {
  const whatsappUrl = useMemo(
    () => buildWhatsAppTextUrl(buildMerchEnquiryMessage(likedItems.map((item) => item.name))),
    [likedItems]
  );

  return (
    <SavedModal
      isOpen={isOpen}
      titleId="merch-my-likes-title"
      title={`My Likes (${likedItems.length})`}
      closeAriaLabel="Close My Likes list"
      onClose={onClose}
    >
      {likedItems.length > 0 ? (
        <>
          <ul className={savedStyles.list}>
            {likedItems.map((item) => (
              <li key={item.id} className={savedStyles.row}>
                <div className={savedStyles.itemStatic}>
                  <span className={savedStyles.thumbWrap} aria-hidden="true">
                    <Image
                      src={item.image}
                      alt=""
                      width={48}
                      height={48}
                      className={savedStyles.thumbImg}
                      sizes="48px"
                    />
                  </span>
                  <span className={savedStyles.meta}>
                    <span className={savedStyles.cat}>{item.category}</span>
                    <span className={savedStyles.name}>{item.name}</span>
                    <span className={savedStyles.price}>{item.price}</span>
                  </span>
                </div>

                <button
                  type="button"
                  className={savedStyles.removeBtn}
                  onClick={() => onRemoveLike(item.id)}
                  aria-label={`Remove ${item.name} from My Likes`}
                >
                  Remove
                </button>
              </li>
            ))}
          </ul>

          <div className={savedStyles.footer}>
            <a
              href={whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              className={savedStyles.primaryBtn}
            >
              Checkout on WhatsApp
            </a>
          </div>
        </>
      ) : (
        <div className={savedStyles.empty}>
          <p className={savedStyles.emptyText}>
            No likes yet. Tap the heart on a product to save it here.
          </p>
        </div>
      )}
    </SavedModal>
  );
}
