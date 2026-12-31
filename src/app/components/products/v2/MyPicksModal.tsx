'use client';

import React from 'react';
import Image from '@/app/components/common/SiteImage';
import Link from 'next/link';
import { Product } from '@/data/products';
import SavedModal from '@/app/components/ui/SavedModal';
import savedStyles from '@/app/components/ui/SavedModal.module.css';
import styles from './ProductsV2.module.css';

export interface MyPicksModalProps {
  isOpen: boolean;
  picks: Product[];
  onClose: () => void;
  onRemovePick: (productId: string) => void;
  onInspectProduct: (product: Product) => void;
}

export default function MyPicksModal({
  isOpen,
  picks,
  onClose,
  onRemovePick,
  onInspectProduct,
}: MyPicksModalProps) {
  return (
    <SavedModal
      isOpen={isOpen}
      titleId="v2-my-picks-title"
      title={`My Picks (${picks.length})`}
      closeAriaLabel="Close My Picks list"
      onClose={onClose}
    >
      {picks.length > 0 ? (
        <>
          <ul className={savedStyles.list}>
            {picks.map((item) => (
              <li key={item.id} className={savedStyles.row}>
                <button
                  type="button"
                  className={savedStyles.itemBtn}
                  onClick={() => onInspectProduct(item)}
                >
                  <span className={savedStyles.thumbWrap} aria-hidden="true">
                    <Image
                      src={item.image}
                      alt=""
                      width={56}
                      height={56}
                      className={savedStyles.thumbImg}
                      sizes="56px"
                    />
                  </span>
                  <span className={savedStyles.meta}>
                    <span className={savedStyles.cat}>{item.categoryName}</span>
                    <span className={savedStyles.name}>{item.name}</span>
                  </span>
                </button>

                <button
                  type="button"
                  className={savedStyles.removeBtn}
                  onClick={() => onRemovePick(item.id)}
                  aria-label={`Remove ${item.name} from My Picks`}
                >
                  Remove
                </button>
              </li>
            ))}
          </ul>

          <div className={savedStyles.footer}>
            <Link href="/storelocator" className={styles.qvStoreBtn}>
              Find a store <span aria-hidden="true">→</span>
            </Link>
          </div>
        </>
      ) : (
        <div className={savedStyles.empty}>
          <p className={styles.qvDesc}>
            No treats saved yet. Tap the heart on any card to keep your favourite scoops and desserts handy.
          </p>
          <button type="button" onClick={onClose} className={styles.showToggleBtn}>
            Browse flavours
          </button>
        </div>
      )}
    </SavedModal>
  );
}
